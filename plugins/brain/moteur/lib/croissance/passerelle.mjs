// Brain OS — Croissance : la passerelle Treg (treg.to), un service extérieur facultatif qui donne accès à des outils payants
// (par exemple : lire les reels publics d'un compte). Brain OS n'embarque rien de Treg : il appelle le service avec le compte
// de la personne. Le jeton reste dans le dossier privé de l'ordinateur.
// La règle des appels payants : prix lu AVANT l'appel ; prix inconnu → refus ; au-dessus du plafond → refus ;
// au-dessus du seuil « sans demander » → accord demandé ; prix annoncé et prix réel notés à chaque fois.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ErreurBrain, dossierPrive, erreur, lireJson } from '../base.mjs';
import { dossierCroissance, journaliser } from './stockage.mjs';

export const NOM = 'Treg';
export const FORME_JETON = /^[A-Za-z0-9_\-.:=+/]{20,600}$/;
export const PLAFONDS_DEFAUT = { appel: 0.05, mois: 5, sans_demander: 0.01 };
export const LIMITES = { appel: 5, mois: 500 };
export const ETAPES = [
  'Va sur treg.to et crée ton compte (GitHub, Google ou un code reçu par mail). C\'est un service extérieur, indépendant de Brain OS.',
  'Dans ton espace Treg, crée une clé d\'API pour ton équipe et copie-la.',
  'Colle-la ici. Elle reste sur ton ordinateur ; Brain OS ne dépense rien au-delà des plafonds que tu règles juste en dessous.',
  'Les outils payants de Treg se paient sur ton solde Treg : tu le recharges chez eux, jamais ici.',
];

const api = () => (process.env.BRAIN_OS_TREG_API || 'https://treg.to').replace(/\/$/, '');
const cleBrain = (brain) => crypto.createHash('sha256').update(path.resolve(brain)).digest('hex').slice(0, 12);
const dossier = () => path.join(dossierPrive(), 'croissance', 'treg');
const fichier = (brain) => path.join(dossier(), `${cleBrain(brain)}.json`);
const registre = (brain) => path.join(dossier(), `${cleBrain(brain)}-depenses.jsonl`);
const cache = () => path.join(dossier(), 'catalogue.json');
const arrondi = (n) => Math.round(n * 1e6) / 1e6;

function lireFiche(brain) { return lireJson(fichier(brain), null) || {}; }
function ecrirePrive(f, texte) {
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  fs.writeFileSync(`${f}.tmp`, texte, { mode: 0o600 });
  fs.renameSync(`${f}.tmp`, f);
}
const ecrireFiche = (brain, fiche) => ecrirePrive(fichier(brain), JSON.stringify(fiche, null, 2));
const plafondsDe = (fiche) => ({ ...PLAFONDS_DEFAUT, ...(fiche.plafonds || {}) });

/** Les dépenses notées (prix annoncé et prix réel de chaque appel). */
export function depenses(brain, { mois = new Date().toISOString().slice(0, 7), entreprise } = {}) {
  let lignes = [];
  try { lignes = fs.readFileSync(registre(brain), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { /* aucun appel encore */ }
  const duMois = lignes.filter((l) => String(l.quand).startsWith(mois) && (!entreprise || l.entreprise === entreprise));
  // Un appel dont Treg n'a pas dit le prix réel compte pour son prix annoncé : on ne sous-estime jamais.
  const total = duMois.reduce((s, l) => s + (l.issue === 'refuse' ? 0 : Number.isFinite(l.reel) ? l.reel : l.annonce || 0), 0);
  return { mois, total: arrondi(total), appels: duMois.length, derniers: duMois.slice(-15).reverse() };
}
function noterDepense(brain, ligne) {
  fs.mkdirSync(dossier(), { recursive: true, mode: 0o700 });
  fs.appendFileSync(registre(brain), `${JSON.stringify(ligne)}\n`, { mode: 0o600 });
}

/** L'état de la passerelle, sans réseau et sans jeton : non-relie · relie · desactive · a-reconnecter. */
export function etat(brain) {
  const f = lireFiche(brain);
  const e = !f.jeton ? 'non-relie' : f.etat === 'a-reconnecter' ? 'a-reconnecter' : f.actif === false ? 'desactive' : 'relie';
  const d = depenses(brain);
  return { etat: e, nom: NOM, relie_le: f.relie_le || '', souci: f.souci || '', plafonds: plafondsDe(f), depense_mois: d.total, appels_mois: d.appels, derniers: d.derniers, etapes: ETAPES };
}

function panne(message, plus = {}) { return Object.assign(new ErreurBrain(message), plus); }
async function requete(jeton, methode, chemin, { corps, entetes = {}, delai = 60000 } = {}) {
  const options = { method: methode, headers: { accept: 'application/json', ...entetes }, signal: AbortSignal.timeout(delai) };
  if (jeton) options.headers['X-Treg-Token'] = jeton;
  if (corps !== undefined) { options.headers['content-type'] = 'application/json'; options.body = JSON.stringify(corps); }
  let r;
  try { r = await fetch(`${api()}${chemin}`, options); } catch { throw panne('Treg ne répond pas (connexion coupée, ou service en panne). Tu peux continuer à la main.', { injoignable: true }); }
  let j = null; try { j = await r.json(); } catch { /* réponse vide ou non JSON */ }
  return { statut: r.status, json: j, entetes: r.headers };
}
/** Cherche un nombre sous un nom donné, où qu'il soit dans la réponse (la forme exacte n'est pas documentée). */
function trouverNombre(objet, nom, profondeur = 0) {
  if (!objet || typeof objet !== 'object' || profondeur > 4) return null;
  if (Number.isFinite(objet[nom])) return objet[nom];
  for (const v of Object.values(objet)) { const n = trouverNombre(v, nom, profondeur + 1); if (n !== null) return n; }
  return null;
}

/** Relie Treg : le jeton est vérifié auprès de Treg avant d'être gardé. Jamais depuis une routine. */
export async function relier(brain, jeton) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Relier Treg se fait seulement quand tu es là.');
  const j = String(jeton || '').trim();
  if (!FORME_JETON.test(j)) erreur('Cette clé ne ressemble pas à une clé Treg. Copie-la en entier, sans espace.');
  const r = await requete(j, 'GET', '/auth/me');
  if (r.statut === 401 || r.statut === 403) erreur('Treg refuse cette clé. Vérifie que tu as copié la bonne, ou crées-en une nouvelle.');
  if (r.statut < 200 || r.statut >= 300) erreur(`Treg a répondu une erreur (${r.statut}). Réessaie dans un moment.`);
  const avant = lireFiche(brain);
  ecrireFiche(brain, { jeton: j, etat: 'relie', actif: true, relie_le: new Date().toISOString(), plafonds: plafondsDe(avant), souci: '' });
  journaliser(brain, '', 'treg-relie', {});
  return etat(brain);
}
export function delier(brain) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Retirer Treg se fait seulement quand tu es là.');
  const f = lireFiche(brain);
  if (!f.jeton) erreur('Treg n\'est pas relié.');
  ecrireFiche(brain, { plafonds: plafondsDe(f) });
  journaliser(brain, '', 'treg-retire', {});
  return etat(brain);
}
/** Désactiver ne supprime rien : la clé et les réglages restent, plus aucun appel ne part. */
export function activer(brain, actif) {
  const f = lireFiche(brain);
  if (!f.jeton) erreur('Treg n\'est pas relié.');
  if (actif && process.env.BRAIN_OS_AUTOMATIQUE) erreur('Réactiver Treg se fait seulement quand tu es là.');
  ecrireFiche(brain, { ...f, actif: Boolean(actif) });
  journaliser(brain, '', actif ? 'treg-active' : 'treg-desactive', {});
  return etat(brain);
}
export function reglerPlafonds(brain, changement = {}) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les plafonds de dépense se règlent seulement quand tu es là.');
  const f = lireFiche(brain); const p = plafondsDe(f);
  for (const cle of ['appel', 'mois', 'sans_demander']) {
    if (changement[cle] === undefined || changement[cle] === '') continue;
    const n = Number(String(changement[cle]).replace(',', '.'));
    if (!Number.isFinite(n) || n < 0) erreur('Un plafond est un montant en dollars, par exemple 0,05.');
    p[cle] = arrondi(n);
  }
  if (p.appel > LIMITES.appel) erreur(`Le plafond par appel ne dépasse pas ${LIMITES.appel} $.`);
  if (p.mois > LIMITES.mois) erreur(`Le plafond par mois ne dépasse pas ${LIMITES.mois} $.`);
  if (p.sans_demander > p.appel) erreur('Le seuil « sans demander » ne peut pas dépasser le plafond par appel.');
  ecrireFiche(brain, { ...f, plafonds: p });
  journaliser(brain, '', 'treg-plafonds', p);
  return etat(brain);
}

/** Le diagnostic : l'état, si Treg répond, et le solde quand Treg le donne. */
export async function diagnostic(brain) {
  const e = etat(brain); const f = lireFiche(brain);
  const d = { ...e, joignable: null, solde: null, message: '' };
  if (e.etat === 'non-relie') { d.message = 'Treg n\'est pas relié. Tout le reste de Brain OS marche sans lui.'; return d; }
  try {
    const moi = await requete(f.jeton, 'GET', '/auth/me', { delai: 20000 });
    d.joignable = true;
    if (moi.statut === 401 || moi.statut === 403) { ecrireFiche(brain, { ...f, etat: 'a-reconnecter', souci: 'Treg refuse la clé.' }); return { ...d, etat: 'a-reconnecter', message: 'Treg refuse la clé : colle-en une nouvelle.' }; }
    if (f.etat === 'a-reconnecter' && moi.statut < 300) ecrireFiche(brain, { ...f, etat: 'relie', souci: '' });
    const solde = await requete(f.jeton, 'GET', '/billing', { delai: 20000 });
    const micro = solde.statut < 300 ? trouverNombre(solde.json, 'balance_micro') : null;
    d.solde = micro === null ? null : arrondi(micro / 1e6);
    d.message = e.etat === 'desactive' ? 'Treg est relié mais désactivé : aucun appel ne part.' : d.solde === null ? 'Treg répond. Il n\'a pas donné ton solde : regarde-le sur treg.to.' : `Treg répond. Solde : ${String(d.solde).replace('.', ',')} $.`;
    return { ...d, etat: f.etat === 'a-reconnecter' ? (f.actif === false ? 'desactive' : 'relie') : e.etat };
  } catch (x) {
    if (!(x instanceof ErreurBrain)) throw x;
    return { ...d, joignable: false, message: x.message };
  }
}

/** Le prix d'un outil, lu dans le catalogue public de Treg (gardé une journée). gratuit · payant · inconnu. */
export async function prix(id, { maintenant = Date.now() } = {}) {
  if (!/^[a-z0-9][a-z0-9._-]{2,120}$/i.test(String(id || ''))) erreur('Nom d\'outil Treg invalide.');
  const tout = lireJson(cache(), {}) || {};
  let fiche = tout[id] && maintenant - tout[id].quand < 86400000 ? tout[id].fiche : null;
  if (!fiche) {
    const r = await requete('', 'GET', `/catalog/endpoints/${encodeURIComponent(id)}`, { delai: 20000 });
    if (r.statut === 404) erreur(`Treg ne connaît pas (ou plus) l'outil « ${id} ».`);
    const e = r.json && r.json.endpoint;
    if (r.statut >= 300 || !e) throw panne('Le catalogue de Treg ne répond pas : impossible de connaître le prix, donc pas d\'appel.', { injoignable: true });
    const c = e.cost || {};
    fiche = { id: e.id || id, nom: String(e.summary || e.name || id).slice(0, 200), methode: ['GET', 'POST'].includes(e.method) ? e.method : 'POST', type: String(c.type || ''), usd: Number.isFinite(c.usd) ? c.usd : null, varie: Boolean(c.varies) || !['free', 'per_call', 'per_success'].includes(String(c.type || '')), note: String(c.note || '').slice(0, 300) };
    tout[id] = { quand: maintenant, fiche };
    ecrirePrive(cache(), JSON.stringify(tout));
  }
  const etatPrix = fiche.usd === null || fiche.usd < 0 ? 'inconnu' : fiche.usd === 0 && fiche.type === 'free' ? 'gratuit' : fiche.usd > 0 ? 'payant' : 'inconnu';
  return { ...fiche, etat: etatPrix };
}

/** Ce que coûterait un appel, et s'il passerait : sans rien appeler de payant. */
export async function devis(brain, id) {
  const e = etat(brain); const p = await prix(id); const pl = e.plafonds;
  let refus = '';
  if (e.etat !== 'relie') refus = e.etat === 'desactive' ? 'Treg est désactivé.' : e.etat === 'a-reconnecter' ? 'Treg est à relier de nouveau.' : 'Treg n\'est pas relié.';
  else if (p.etat === 'inconnu') refus = 'Le prix de cet outil est inconnu : Brain OS ne l\'appelle pas.';
  else if (p.usd > pl.appel) refus = `Cet outil coûte environ ${p.usd} $ par appel : c'est au-dessus de ton plafond par appel (${pl.appel} $).`;
  else if (e.depense_mois + p.usd > pl.mois) refus = `Ton plafond du mois (${pl.mois} $) serait dépassé : ${e.depense_mois} $ déjà dépensés.`;
  return { outil: p.id, nom: p.nom, prix: p.etat, environ: p.usd, varie: p.varie, au_plus: p.varie ? pl.appel : p.usd, accord_requis: !refus && p.usd > pl.sans_demander, refus };
}

/**
 * Appelle un outil Treg pour UNE entreprise. `accord` vient d'un clic de la personne ; depuis une routine il ne compte pas.
 * Sans accord, l'appel est plafonné au seuil « sans demander » : Treg le refuse lui-même (sans rien facturer) s'il coûterait plus.
 */
export async function appeler(brain, entreprise, id, { corps, accord = false } = {}) {
  dossierCroissance(brain, entreprise);
  const f = lireFiche(brain); const d = await devis(brain, id);
  if (d.refus) throw panne(d.refus, { treg: 'refus' });
  const consent = Boolean(accord) && !process.env.BRAIN_OS_AUTOMATIQUE;
  if (d.accord_requis && !consent) throw panne(`Cet appel coûte environ ${d.environ} $ : il faut ton accord, dans l'interface (Croissance → Concurrents).`, { accord: { outil: d.outil, nom: d.nom, environ: d.environ, au_plus: d.au_plus } });
  const pl = plafondsDe(f);
  const reste = Math.max(0, pl.mois - depenses(brain).total);
  const plafond = arrondi(Math.min(consent ? pl.appel : pl.sans_demander, reste));
  const p = await prix(id);
  const base = { quand: new Date().toISOString(), entreprise, outil: d.outil, annonce: d.environ, plafond };
  let r;
  try { r = await requete(f.jeton, p.methode, `/call/${d.outil}`, { corps: p.methode === 'POST' ? corps || {} : undefined, entetes: p.etat === 'gratuit' ? {} : { 'X-Treg-Route-Max-Cost': String(plafond) }, delai: 90000 }); } catch (x) {
    // Coupure pendant l'appel : Treg a peut-être facturé. On compte le prix annoncé, par prudence.
    noterDepense(brain, { ...base, reel: null, issue: 'incertain' });
    journaliser(brain, entreprise, 'treg-appel', { outil: d.outil, annonce: d.environ, reel: null, issue: 'incertain' });
    throw x;
  }
  const micro = Number(r.entetes.get('x-treg-cost-micro'));
  const reel = r.entetes.get('x-treg-cost-micro') !== null && Number.isFinite(micro) ? arrondi(micro / 1e6) : null;
  const noter = (issue, cout) => { noterDepense(brain, { ...base, reel: cout, issue, appel: String(r.entetes.get('x-treg-call-id') || '').slice(0, 80) }); journaliser(brain, entreprise, 'treg-appel', { outil: d.outil, annonce: d.environ, reel: cout, issue }); };
  if (r.statut === 401 || r.statut === 403) { ecrireFiche(brain, { ...f, etat: 'a-reconnecter', souci: 'Treg refuse la clé.' }); noter('refuse', 0); throw panne('Treg refuse la clé : relie-le de nouveau.', { treg: 'refus' }); }
  if (r.statut === 402) {
    noter('refuse', 0);
    const code = String((r.json && (r.json.error || (r.json.detail && r.json.detail.error))) || '');
    if (code === 'route_max_cost') throw panne(`Cet appel coûterait plus que ${plafond} $ : Treg ne l'a pas fait et n'a rien facturé.${consent ? '' : ' Un prix plus haut s\'accepte dans l\'interface (Croissance → Concurrents).'}`, consent ? { treg: 'refus' } : { accord: { outil: d.outil, nom: d.nom, environ: d.environ, au_plus: pl.appel } });
    const solde = trouverNombre(r.json, 'balance_micro');
    throw panne(`Ton solde Treg est insuffisant${solde !== null ? ` (${arrondi(solde / 1e6)} $ restants)` : ''}. Recharge-le sur treg.to : rien n'a été facturé.`, { treg: 'solde' });
  }
  if (r.statut < 200 || r.statut >= 300) { noter('echec', reel ?? 0); throw panne(`Treg n'a pas pu faire cet appel (erreur ${r.statut}).${reel ? ` Facturé : ${reel} $.` : ' Rien n\'a été facturé.'}`); }
  // Succès : si Treg ne dit pas le prix réel d'un outil payant, on retient le prix annoncé.
  noter('fait', p.etat === 'gratuit' ? 0 : reel);
  return { donnees: r.json, annonce: d.environ, cout: p.etat === 'gratuit' ? 0 : reel };
}
