// Brain OS — Croissance : la publicité (Meta Ads), sous garde-fous.
// Trois niveaux d'autonomie par entreprise : 1 analyse (lecture seule, par défaut) · 2 assistance (la personne approuve
// chaque action) · 3 autonomie encadrée (l'assistant fait seul uniquement ce qu'elle a coché, dans les plafonds).
// Les garde-fous sont vérifiés ICI, avant chaque écriture, et pas seulement dans la page : plafond par jour, par mois,
// par campagne, hausse maximale par modification, arrêt d'urgence. Toute campagne est créée en pause.
// Brain OS ne lance jamais une campagne : la mise en route se fait dans le Gestionnaire de publicités de Meta, par la personne.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ErreurBrain, dossierPrive, erreur, lireJson } from '../base.mjs';
import { alerter } from '../routines.mjs';
import { ajouterLigne, dossierCroissance, ecrireReglage, journaliser, lireLignes, lireReglage, modifierLigne, trouverLigne } from './stockage.mjs';
import * as meta from './connecteurs/meta-ads.mjs';

export const NIVEAUX = { 1: 'Analyse : lecture seule', 2: 'Assistance : tu approuves chaque action', 3: 'Autonomie encadrée : ton assistant fait seul ce que tu coches' };
export const ACTIONS_AUTO = { pause: 'Mettre une campagne en pause', baisser: 'Baisser un budget', augmenter: 'Augmenter un budget (dans les plafonds)' };
export const GARDE_DEFAUT = { niveau: 1, plafond_jour: 0, plafond_mois: 0, plafond_campagne: 0, variation_max_pct: 20, actions_auto: [], arret_urgence: false };
const MAX = 100000;

// ---------- Le compte publicitaire (jeton hors du Brain) ----------
const cleBrain = (brain) => crypto.createHash('sha256').update(path.resolve(brain)).digest('hex').slice(0, 12);
const fichier = (brain) => path.join(dossierPrive(), 'croissance', 'pubs', `${cleBrain(brain)}.json`);
const lireTout = (brain) => lireJson(fichier(brain), {}) || {};
function ecrireTout(brain, tout) {
  const f = fichier(brain);
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  fs.writeFileSync(`${f}.tmp`, JSON.stringify(tout, null, 2), { mode: 0o600 });
  fs.renameSync(`${f}.tmp`, f);
}
const publicDe = (c) => ({ identifiant: c.compte, nom: c.nom, devise: c.devise, actif: c.actif !== false, minimum_jour: c.minimum_jour ?? null, relie_le: c.relie_le, etat: c.etat || 'relie', souci: c.souci || '' });
/** Le compte publicitaire d'une entreprise, sans le jeton (ou null). */
export function compte(brain, entreprise) { dossierCroissance(brain, entreprise); const c = lireTout(brain)[entreprise]; return c ? publicDe(c) : null; }
function compteComplet(brain, entreprise) {
  const c = lireTout(brain)[entreprise];
  if (!c) erreur('Aucun compte publicitaire n\'est relié à cette entreprise.');
  if (c.etat === 'a-reconnecter') erreur('Le compte publicitaire est à relier de nouveau.');
  return c;
}
function marquerSouci(brain, entreprise, souci) { const tout = lireTout(brain); if (!tout[entreprise]) return; tout[entreprise] = { ...tout[entreprise], etat: 'a-reconnecter', souci: String(souci).slice(0, 200) }; ecrireTout(brain, tout); }
/** Lance un appel à Meta ; si Meta refuse le jeton, le compte passe « à relier de nouveau ». */
async function avecMeta(brain, entreprise, f) {
  try { return await f(); } catch (e) { if (e instanceof ErreurBrain && e.reconnecter) marquerSouci(brain, entreprise, e.message); throw e; }
}

export async function relier(brain, entreprise, jeton, numero) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Relier un compte publicitaire se fait seulement quand tu es là.');
  dossierCroissance(brain, entreprise);
  const j = String(jeton || '').trim(); const id = meta.normaliserCompte(numero);
  if (!meta.FORME_JETON.test(j)) erreur('Ce jeton ne ressemble pas à un jeton Meta. Copie-le en entier, sans espace.');
  if (!id) erreur('Donne le numéro du compte publicitaire (des chiffres, avec ou sans « act_ » devant).');
  const tout = lireTout(brain);
  if (Object.entries(tout).some(([e, c]) => e !== entreprise && c.compte === id)) erreur('Ce compte publicitaire est déjà relié à une autre entreprise de ce Brain. Un compte publicitaire, une entreprise.');
  const fiche = await meta.verifier(j, id);
  tout[entreprise] = { jeton: j, compte: id, nom: fiche.nom, devise: fiche.devise, actif: fiche.actif, minimum_jour: fiche.minimum_jour, relie_le: new Date().toISOString(), etat: 'relie', souci: '' };
  ecrireTout(brain, tout);
  journaliser(brain, entreprise, 'pub-compte-relie', { compte: id, devise: fiche.devise });
  return publicDe(tout[entreprise]);
}
export function delier(brain, entreprise) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Retirer un compte publicitaire se fait seulement quand tu es là.');
  const tout = lireTout(brain);
  if (!tout[entreprise]) erreur('Aucun compte publicitaire n\'est relié à cette entreprise.');
  const id = tout[entreprise].compte; delete tout[entreprise]; ecrireTout(brain, tout);
  journaliser(brain, entreprise, 'pub-compte-retire', { compte: id });
  return { retire: true };
}

// ---------- Les garde-fous ----------
export function gardeFous(brain, entreprise) {
  const g = { ...GARDE_DEFAUT, ...(lireReglage(brain, entreprise, 'budget', {}) || {}) };
  return { ...g, niveau: [1, 2, 3].includes(g.niveau) ? g.niveau : 1, actions_auto: (g.actions_auto || []).filter((a) => ACTIONS_AUTO[a]), arret_urgence: Boolean(g.arret_urgence) };
}
export function reglerGardeFous(brain, entreprise, changement = {}) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les garde-fous de la publicité se règlent seulement quand tu es là.');
  const g = gardeFous(brain, entreprise);
  if (changement.niveau !== undefined) { const n = Number(changement.niveau); if (![1, 2, 3].includes(n)) erreur('Le niveau d\'autonomie est 1, 2 ou 3.'); g.niveau = n; }
  for (const cle of ['plafond_jour', 'plafond_mois', 'plafond_campagne']) {
    if (changement[cle] === undefined || changement[cle] === '') continue;
    const n = Number(String(changement[cle]).replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > MAX) erreur('Un plafond est un montant, par exemple 15.');
    g[cle] = Math.round(n * 100) / 100;
  }
  if (changement.variation_max_pct !== undefined && changement.variation_max_pct !== '') { const n = Number(changement.variation_max_pct); if (!Number.isFinite(n) || n < 1 || n > 100) erreur('La hausse maximale par modification va de 1 à 100 %.'); g.variation_max_pct = Math.round(n); }
  if (changement.actions_auto !== undefined) { if (!Array.isArray(changement.actions_auto) || changement.actions_auto.some((a) => !ACTIONS_AUTO[a])) erreur('Action automatique inconnue.'); g.actions_auto = [...new Set(changement.actions_auto)]; }
  if (g.plafond_campagne > g.plafond_jour && g.plafond_jour > 0) erreur('Le plafond par campagne ne peut pas dépasser le plafond par jour.');
  const { arret_urgence: _a, ...sansArret } = g;
  ecrireReglage(brain, entreprise, 'budget', { ...sansArret, arret_urgence: gardeFous(brain, entreprise).arret_urgence });
  journaliser(brain, entreprise, 'pub-garde-fous', sansArret);
  return gardeFous(brain, entreprise);
}
function refuser(brain, entreprise, action, motif, plus = {}) {
  journaliser(brain, entreprise, 'pub-refus', { tentative: action, motif: motif.slice(0, 200) });
  throw Object.assign(new ErreurBrain(motif), plus);
}
const sousAccord = (accord) => Boolean(accord) && !process.env.BRAIN_OS_AUTOMATIQUE;
/** Ce qui se vérifie sans rien demander à Meta. Si ça refuse, aucun appel ne part. */
function controleAvant(brain, entreprise, g, c, action, { montant } = {}) {
  if (action !== 'pause' && g.arret_urgence) refuser(brain, entreprise, action, 'L\'arrêt d\'urgence est actif : aucune modification ne part tant que tu ne l\'as pas levé.');
  if (g.niveau === 1) refuser(brain, entreprise, action, 'La publicité de cette entreprise est en lecture seule (niveau 1). Change le niveau d\'autonomie pour agir depuis Brain OS.');
  if (action === 'pause') return;
  if (!meta.DEVISES.includes(c.devise)) refuser(brain, entreprise, action, `Brain OS ne modifie pas encore un budget en ${c.devise || 'cette devise'}.`);
  if (!(g.plafond_jour > 0 && g.plafond_mois > 0 && g.plafond_campagne > 0)) refuser(brain, entreprise, action, 'Règle d\'abord tes trois plafonds (par jour, par mois, par campagne) : sans eux, Brain OS ne touche à aucun budget.');
  if (!Number.isFinite(montant) || montant <= 0) refuser(brain, entreprise, action, 'Donne un budget par jour, par exemple 10.');
  if (montant > g.plafond_campagne) refuser(brain, entreprise, action, `${montant} ${c.devise} par jour dépasse ton plafond par campagne (${g.plafond_campagne} ${c.devise}).`);
  if (Number.isFinite(c.minimum_jour) && montant < c.minimum_jour) refuser(brain, entreprise, action, `Meta demande au moins ${c.minimum_jour} ${c.devise} par jour sur ce compte.`);
}
/** Qui a le droit : un clic de la personne, ou l'assistant seul si elle a coché cette action au niveau 3. */
function controleDroit(brain, entreprise, g, genre, accord) {
  if (sousAccord(accord)) return 'dirigeant';
  if (g.niveau === 3 && genre !== 'creer' && g.actions_auto.includes(genre)) return 'assistant';
  return refuser(brain, entreprise, genre, 'Cette action demande ton accord, dans l\'interface (Croissance → Publicité).', { a_approuver: true });
}

// ---------- Lire ----------
/** Relève le compte chez Meta (campagnes, mesures, dépenses) et garde la photo pour la page. */
export async function relever(brain, entreprise, { periode = '7j' } = {}) {
  const c = compteComplet(brain, entreprise);
  if (!meta.PERIODES[periode] || periode === 'jour') erreur('Période inconnue : 7j, 30j ou mois.');
  const [liste, parCampagne, depense] = await avecMeta(brain, entreprise, async () => [await meta.campagnes(c), await meta.mesures(c, periode), await meta.depenses(c)]);
  const actives = liste.filter((x) => x.etat === 'ACTIVE');
  const photo = {
    quand: new Date().toISOString(), periode, devise: c.devise, depense,
    campagnes: liste.map((x) => ({ ...x, mesures: parCampagne[x.id] || null })),
    budgets_actifs: Math.round(actives.reduce((s, x) => s + (x.budget_jour || 0), 0) * 100) / 100,
    budgets_inconnus: actives.filter((x) => x.budget_jour === null).length,
  };
  ecrireReglage(brain, entreprise, 'pub-releve', photo);
  return photo;
}
/** Tout ce que la page affiche, sans rien demander à Meta. */
export function etat(brain, entreprise) {
  dossierCroissance(brain, entreprise);
  const dec = lireLignes(brain, entreprise, 'declinaisons');
  const locales = lireLignes(brain, entreprise, 'pubs');
  return {
    compte: compte(brain, entreprise), garde: gardeFous(brain, entreprise), releve: lireReglage(brain, entreprise, 'pub-releve', null),
    niveaux: NIVEAUX, actions: ACTIONS_AUTO, objectifs: meta.OBJECTIFS, etapes: meta.ETAPES,
    propositions: lireLignes(brain, entreprise, 'propositions').slice(-20).reverse(),
    preparees: locales.slice(-20).reverse(),
    contenus: dec.filter((d) => ['approuve', 'programme', 'publie'].includes(d.statut) && !locales.some((l) => l.declinaison === d.id && l.id_meta)).map((d) => ({ id: d.id, titre: d.titre, format: d.format })),
  };
}

// ---------- Écrire, sous garde-fous ----------
export async function mettreEnPause(brain, entreprise, campagneId, { accord = false } = {}) {
  const c = compteComplet(brain, entreprise); const g = gardeFous(brain, entreprise);
  const id = String(campagneId || ''); if (!/^\d{5,25}$/.test(id)) erreur('Campagne inconnue.');
  controleAvant(brain, entreprise, g, c, 'pause');
  const par = controleDroit(brain, entreprise, g, 'pause', accord);
  await avecMeta(brain, entreprise, () => meta.mettreEnPause(c, id));
  journaliser(brain, entreprise, 'pub-pause', { campagne: id, par });
  return { campagne: id, en_pause: true, par };
}
export async function changerBudget(brain, entreprise, campagneId, montant, { accord = false } = {}) {
  const c = compteComplet(brain, entreprise); const g = gardeFous(brain, entreprise);
  const id = String(campagneId || ''); if (!/^\d{5,25}$/.test(id)) erreur('Campagne inconnue.');
  const nouveau = Math.round(Number(String(montant).replace(',', '.')) * 100) / 100;
  controleAvant(brain, entreprise, g, c, 'budget', { montant: nouveau });
  // On relit chez Meta le budget actuel et la dépense : on ne se fie pas à une photo ancienne pour autoriser une hausse.
  const [camp, liste, depense] = await avecMeta(brain, entreprise, async () => [await meta.lireCampagne(c, id), await meta.campagnes(c), await meta.depenses(c)]);
  if (camp.budget_jour === null) refuser(brain, entreprise, 'budget', 'Le budget de cette campagne se règle par ensemble d\'annonces : Brain OS ne sait pas encore le modifier. Fais-le dans le Gestionnaire de publicités.');
  const genre = nouveau > camp.budget_jour ? 'augmenter' : 'baisser';
  if (nouveau === camp.budget_jour) erreur('C\'est déjà le budget de cette campagne.');
  if (genre === 'augmenter') {
    const hausse = ((nouveau - camp.budget_jour) / camp.budget_jour) * 100;
    if (hausse > g.variation_max_pct + 1e-9) refuser(brain, entreprise, 'augmenter', `Passer de ${camp.budget_jour} à ${nouveau} ${c.devise} est une hausse de ${Math.round(hausse)} % : ta limite est ${g.variation_max_pct} % par modification.`);
    const total = liste.filter((x) => x.etat === 'ACTIVE' && x.id !== id).reduce((s, x) => s + (x.budget_jour || 0), 0) + nouveau;
    if (total > g.plafond_jour + 1e-9) refuser(brain, entreprise, 'augmenter', `Avec cette hausse, tes campagnes actives totaliseraient ${Math.round(total * 100) / 100} ${c.devise} par jour : ton plafond est ${g.plafond_jour} ${c.devise}.`);
    if (depense.mois >= g.plafond_mois) refuser(brain, entreprise, 'augmenter', `Tu as déjà dépensé ${depense.mois} ${c.devise} ce mois-ci : ton plafond du mois (${g.plafond_mois} ${c.devise}) est atteint.`);
  }
  const par = controleDroit(brain, entreprise, g, genre, accord);
  await avecMeta(brain, entreprise, () => meta.changerBudget(c, id, nouveau));
  if (par === 'dirigeant' && genre === 'augmenter') ajouterLigne(brain, entreprise, 'validations', { objet: id, type: 'budget-pub', decision: 'approuve', note: `${camp.budget_jour} → ${nouveau} ${c.devise} par jour`, par: 'dirigeant', le: new Date().toISOString() });
  journaliser(brain, entreprise, 'pub-budget', { campagne: id, de: camp.budget_jour, a: nouveau, devise: c.devise, par });
  return { campagne: id, nom: camp.nom, de: camp.budget_jour, a: nouveau, devise: c.devise, par };
}
/**
 * Prépare une campagne à partir d'un contenu approuvé : elle est créée EN PAUSE chez Meta, avec son budget par jour.
 * Toujours sur un clic de la personne. Elle ne diffuse rien tant que la personne n'y a pas mis une annonce et ne l'a pas lancée chez Meta.
 * Jamais deux fois : la campagne porte un repère dans son nom ; après une coupure, on la retrouve au lieu de la recréer.
 */
export async function preparerCampagne(brain, entreprise, { declinaison, objectif, budget_jour, accord = false } = {}) {
  const c = compteComplet(brain, entreprise); const g = gardeFous(brain, entreprise);
  const d = trouverLigne(brain, entreprise, 'declinaisons', declinaison);
  if (!['approuve', 'programme', 'publie'].includes(d.statut)) erreur('Seul un contenu approuvé peut devenir une publicité.');
  if (!meta.OBJECTIFS[objectif]) erreur('Choisis l\'objectif de la campagne.');
  const montant = Math.round(Number(String(budget_jour).replace(',', '.')) * 100) / 100;
  controleAvant(brain, entreprise, g, c, 'creer', { montant });
  if (!sousAccord(accord)) refuser(brain, entreprise, 'creer', 'Créer une campagne demande toujours ton accord, dans l\'interface (Croissance → Publicité).', { a_approuver: true });
  const locales = lireLignes(brain, entreprise, 'pubs');
  if (locales.some((l) => l.declinaison === d.id && l.id_meta)) erreur('Une campagne existe déjà pour ce contenu.');
  let ligne = locales.find((l) => l.declinaison === d.id && !l.id_meta);
  if (!ligne) ligne = ajouterLigne(brain, entreprise, 'pubs', { niveau: 'campagne', declinaison: d.id, nom: '', objectif, budget_jour: montant, devise: c.devise, etat: 'a-creer', id_meta: '' });
  const nom = `${String(d.titre).slice(0, 120)} [${ligne.id}]`;
  modifierLigne(brain, entreprise, 'pubs', ligne.id, { nom, objectif, budget_jour: montant });
  let id = '';
  try {
    await avecMeta(brain, entreprise, async () => {
      const depense = await meta.depenses(c);
      if (depense.mois >= g.plafond_mois) refuser(brain, entreprise, 'creer', `Ton plafond du mois (${g.plafond_mois} ${c.devise}) est atteint : pas de nouvelle campagne.`);
      const deja = ligne.etat === 'incertain' ? (await meta.campagnes(c)).find((x) => x.nom === nom) : null;
      id = deja ? deja.id : await meta.creerCampagne(c, { nom, objectif, budget_jour: montant });
    });
  } catch (e) {
    if (e instanceof ErreurBrain && e.coupure) modifierLigne(brain, entreprise, 'pubs', ligne.id, { etat: 'incertain' });
    throw e;
  }
  const maj = modifierLigne(brain, entreprise, 'pubs', ligne.id, { etat: 'en-pause', id_meta: id, creee_le: new Date().toISOString() });
  ajouterLigne(brain, entreprise, 'validations', { objet: d.id, type: 'campagne-pub', decision: 'approuve', note: `${nom} · ${montant} ${c.devise} par jour · créée en pause`, par: 'dirigeant', le: new Date().toISOString() });
  journaliser(brain, entreprise, 'pub-campagne-creee', { declinaison: d.id, campagne: id, budget_jour: montant, devise: c.devise, en_pause: true });
  return maj;
}

// ---------- L'arrêt d'urgence ----------
/** Bloque d'abord toute écriture, puis met en pause chaque campagne active. Marche à tous les niveaux, même depuis une routine. */
export async function arretUrgence(brain, entreprise) {
  dossierCroissance(brain, entreprise);
  ecrireReglage(brain, entreprise, 'budget', { ...gardeFous(brain, entreprise), arret_urgence: true });
  journaliser(brain, entreprise, 'pub-arret-urgence', {});
  const bilan = { arret: true, mises_en_pause: [], echecs: [], message: '' };
  const c = lireTout(brain)[entreprise];
  if (!c || c.etat === 'a-reconnecter') { bilan.message = c ? 'Le compte publicitaire est à relier : Brain OS n\'a rien pu mettre en pause. Fais-le dans le Gestionnaire de publicités.' : 'Aucun compte publicitaire relié : rien à mettre en pause.'; return bilan; }
  try {
    const actives = (await avecMeta(brain, entreprise, () => meta.campagnes(c))).filter((x) => x.etat === 'ACTIVE' || x.reglee === 'ACTIVE');
    for (const x of actives) { try { await meta.mettreEnPause(c, x.id); bilan.mises_en_pause.push(x.nom); journaliser(brain, entreprise, 'pub-pause', { campagne: x.id, par: 'arret-urgence' }); } catch { bilan.echecs.push(x.nom); } }
    bilan.message = bilan.echecs.length ? `${bilan.echecs.length} campagne(s) n'ont pas pu être mises en pause : vérifie tout de suite dans le Gestionnaire de publicités.` : `${bilan.mises_en_pause.length} campagne(s) mise(s) en pause.`;
  } catch (e) {
    if (!(e instanceof ErreurBrain)) throw e;
    bilan.message = `Les modifications sont bloquées, mais Brain OS n'a pas pu joindre Meta (${e.message}) : mets tes campagnes en pause dans le Gestionnaire de publicités.`;
  }
  try { alerter(brain, 'pub-arret', { titre: 'Arrêt d\'urgence de la publicité', texte: bilan.message, cle: new Date().toISOString().slice(0, 16), lien: { page: 'croissance' } }); } catch { /* pas vital */ }
  return bilan;
}
/** Lever l'arrêt ne relance rien : les campagnes restent en pause. */
export function leverArret(brain, entreprise) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Lever l\'arrêt d\'urgence se fait seulement quand tu es là.');
  ecrireReglage(brain, entreprise, 'budget', { ...gardeFous(brain, entreprise), arret_urgence: false });
  journaliser(brain, entreprise, 'pub-arret-leve', {});
  return gardeFous(brain, entreprise);
}

// ---------- Ce que l'assistant propose (niveau 2) ou fait seul (niveau 3, actions cochées) ----------
export async function proposer(brain, entreprise, { action, campagne, nom = '', valeur, raison = '' } = {}) {
  const g = gardeFous(brain, entreprise);
  if (!['pause', 'budget'].includes(action)) erreur('Action inconnue : pause ou budget.');
  if (!/^\d{5,25}$/.test(String(campagne || ''))) erreur('Campagne inconnue.');
  if (g.niveau === 1) erreur('La publicité est en lecture seule (niveau 1) : donne ta recommandation à la personne, elle agira chez Meta.');
  if (g.arret_urgence && action !== 'pause') erreur('L\'arrêt d\'urgence est actif.');
  const montant = action === 'budget' ? Math.round(Number(String(valeur).replace(',', '.')) * 100) / 100 : null;
  if (action === 'budget' && !(montant > 0)) erreur('Donne le nouveau budget par jour.');
  const base = { action, campagne: String(campagne), campagne_nom: String(nom).slice(0, 200), valeur: montant, raison: String(raison).replace(/\s+/g, ' ').trim().slice(0, 500) };
  try {
    const r = action === 'pause' ? await mettreEnPause(brain, entreprise, campagne) : await changerBudget(brain, entreprise, campagne, montant);
    return ajouterLigne(brain, entreprise, 'propositions', { ...base, campagne_nom: base.campagne_nom || r.nom || '', etat: 'faite', par: 'assistant', faite_le: new Date().toISOString() });
  } catch (e) {
    if (!(e instanceof ErreurBrain) || !e.a_approuver) throw e;
  }
  const deja = lireLignes(brain, entreprise, 'propositions').find((p) => p.etat === 'a-approuver' && p.action === action && p.campagne === base.campagne && p.valeur === montant);
  if (deja) return { ...deja, deja: true };
  const p = ajouterLigne(brain, entreprise, 'propositions', { ...base, etat: 'a-approuver', par: 'assistant' });
  journaliser(brain, entreprise, 'pub-proposition', { proposition: p.id, quoi: action, campagne: base.campagne });
  return p;
}
export async function approuver(brain, entreprise, propositionId) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Approuver une action publicitaire se fait seulement quand tu es là.');
  const p = trouverLigne(brain, entreprise, 'propositions', propositionId);
  if (p.etat !== 'a-approuver') erreur('Cette proposition n\'attend plus de réponse.');
  try {
    if (p.action === 'pause') await mettreEnPause(brain, entreprise, p.campagne, { accord: true }); else await changerBudget(brain, entreprise, p.campagne, p.valeur, { accord: true });
  } catch (e) {
    if (e instanceof ErreurBrain) modifierLigne(brain, entreprise, 'propositions', p.id, { erreur: e.message.slice(0, 300) });
    throw e;
  }
  return modifierLigne(brain, entreprise, 'propositions', p.id, { etat: 'faite', par: 'dirigeant', faite_le: new Date().toISOString(), erreur: '' });
}
export function ecarter(brain, entreprise, propositionId) {
  const p = trouverLigne(brain, entreprise, 'propositions', propositionId);
  if (p.etat !== 'a-approuver') erreur('Cette proposition n\'attend plus de réponse.');
  return modifierLigne(brain, entreprise, 'propositions', p.id, { etat: 'ecartee' });
}
