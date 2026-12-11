// Brain OS — la stack technique : les outils et abonnements de la personne, leur vrai logo, leur coût, l'audit.
//
// Tout vit dans le Brain : 02_partage/outils/stack.json, les logos dans 02_partage/outils/logos/.
// Rien n'est effacé : un outil retiré part dans les archives du fichier, un logo remplacé dans logos/archives/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DOSSIER_MOTEUR, dateLocale, ecrireJson, erreur, lireJson, slug } from './base.mjs';
import { listerDomaines } from './registre.mjs';

export const CATEGORIES = [
  ['ia', 'IA', '#a855f7'], ['llm', 'Modèles IA (API)', '#c084fc'], ['agent', 'Agents IA', '#d946ef'], ['site', 'Site & tunnel', '#6366f1'], ['design', 'Design', '#ec4899'],
  ['video', 'Vidéo & audio', '#f43f5e'], ['emailing', 'Emailing', '#f59e0b'], ['automatisation', 'Automatisation', '#14b8a6'], ['api', 'API & webhooks', '#06b6d4'],
  ['database', 'Bases de données', '#10b981'], ['infra', 'Hébergement & serveurs', '#64748b'], ['paiement', 'Paiement', '#22c55e'], ['organisation', 'Organisation', '#0ea5e9'],
  ['communication', 'Communication', '#3b82f6'], ['stockage', 'Stockage', '#78716c'], ['compta', 'Compta & admin', '#84cc16'], ['autre', 'Autre', '#94a3b8'],
].map(([id, nom, couleur]) => ({ id, nom, couleur }));
export const FORMULES = [['gratuit', 'Gratuit'], ['mensuel', 'Mensuel'], ['trimestriel', 'Trimestriel'], ['annuel', 'Annuel'], ['pack', 'Pack pluriannuel'], ['a-vie', 'Payé à vie']].map(([id, nom]) => ({ id, nom }));
export const USAGES = [['jour', 'Tous les jours'], ['semaine', 'Chaque semaine'], ['mois', 'Chaque mois'], ['rarement', 'Rarement']].map(([id, nom]) => ({ id, nom }));
export const STATUTS = [['actif', 'Actif'], ['pause', 'En pause'], ['resilie', 'Résilié']].map(([id, nom]) => ({ id, nom }));
export const TYPES = [['outil', 'Un outil tiers'], ['app', 'Une app que j\'ai créée']].map(([id, nom]) => ({ id, nom }));
const RECURRENTES = ['mensuel', 'trimestriel', 'annuel', 'pack'];
const PART_BUDGET = 0.10; const PART_ALERTE = 0.20;

const ids = (l) => l.map((x) => x.id);
const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const jourValable = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) ? String(v) : '');
const nombre = (v, max) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n * 100) / 100) : 0; };
export const normaliser = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ---------- Le rangement ----------
export const dossierStack = (brain) => path.join(brain, '02_partage', 'outils');
const fichier = (brain) => path.join(dossierStack(brain), 'stack.json');
export function lireStack(brain) {
  const s = lireJson(fichier(brain), null) || {};
  return { outils: Array.isArray(s.outils) ? s.outils : [], factures: Array.isArray(s.factures) ? s.factures : [], retires: Array.isArray(s.retires) ? s.retires : [], chiffre_affaires: Number(s.chiffre_affaires) || 0 };
}
export function ecrireStack(brain, s) { fs.mkdirSync(dossierStack(brain), { recursive: true }); ecrireJson(fichier(brain), s); }
const nouvelId = () => crypto.randomBytes(6).toString('hex');

// ---------- Le catalogue ----------
let memoire = null;
export function catalogue() {
  if (!memoire) {
    const c = lireJson(path.join(DOSSIER_MOTEUR, 'stack-catalogue.json'), null) || { outils: [], alias: {}, fonctions: {} };
    memoire = { outils: c.outils.map((o) => ({ ...o, slug: slug(o.nom), adresse: `https://${o.site}` })), alias: c.alias || {}, fonctions: c.fonctions || {} };
  }
  return memoire;
}
const hote = (adresse) => { try { return new URL(adresse).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
/** L'entrée du catalogue qui correspond à un outil : par son lien au catalogue, puis par son adresse, puis par son nom. */
export function duCatalogue(o) {
  const c = catalogue().outils;
  if (o.catalogue) { const t = c.find((x) => x.slug === o.catalogue); if (t) return t; }
  const net = (a) => String(a || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').toLowerCase();
  const a = net(o.site); let meilleur = null;
  if (a) for (const x of c) if ((a === x.site || a.startsWith(`${x.site}/`) || a.endsWith(`.${x.site}`) || a.includes(`.${x.site}/`)) && (!meilleur || x.site.length > meilleur.site.length)) meilleur = x;
  return meilleur || c.find((x) => normaliser(x.nom) === normaliser(o.nom)) || null;
}
export function chercherCatalogue(q = '') {
  const n = normaliser(q); const f = catalogue().fonctions;
  return catalogue().outils.filter((o) => !n || normaliser(`${o.nom} ${o.phrase} ${o.site} ${(o.fonctions || []).map((x) => f[x] || x).join(' ')}`).includes(n));
}

// ---------- Les coûts ----------
const anneesPack = (o) => Math.min(10, Math.max(2, Math.round(Number(o.annees_pack)) || 2));
const moisParPas = (o) => (o.formule === 'pack' ? 12 * anneesPack(o) : { mensuel: 1, trimestriel: 3, annuel: 12 }[o.formule] || 0);
const parMois = (o) => { const m = moisParPas(o); return m ? 1 / m : 0; };
export const estAbonnement = (o) => !o.archive && (o.statut || 'actif') === 'actif' && Number(o.montant) > 0 && parMois(o) > 0;
export const estAVie = (o) => !o.archive && o.formule === 'a-vie' && o.statut !== 'resilie';
/** Le prix d'une période à une date : la promo tant qu'elle court, sinon le dernier palier commencé, sinon le montant. */
export function prixAu(o, jour = dateLocale()) {
  const p = o.promo || {};
  if (Number(p.montant) >= 0 && p.jusqu_au && jour < p.jusqu_au && p.montant !== '' && p.montant !== undefined && p.montant !== null) return Number(p.montant);
  const paliers = (o.paliers || []).filter((x) => x.du && x.du <= jour).sort((a, b) => a.du.localeCompare(b.du));
  return paliers.length ? Number(paliers[paliers.length - 1].montant) || 0 : Number(o.montant) || 0;
}
export const coutMensuel = (o, jour) => (estAbonnement(o) ? prixAu(o, jour) * parMois(o) : 0);
const plusMois = (jour, n) => {
  const [a, m, j] = jour.split('-').map(Number); const total = (a * 12) + (m - 1) + n; const an = Math.floor(total / 12); const mo = total % 12;
  const dernier = new Date(Date.UTC(an, mo + 1, 0)).getUTCDate();
  return `${an}-${String(mo + 1).padStart(2, '0')}-${String(Math.min(j, dernier)).padStart(2, '0')}`;
};
/** Les prélèvements d'un abonnement entre deux jours (bornes comprises), calculés depuis une date de prélèvement connue. */
export function echeances(o, du, au) {
  const ancre = jourValable(o.prelevement) || jourValable(o.debut); const pas = moisParPas(o);
  if (!estAbonnement(o) || !ancre || !pas) return [];
  const l = []; const ecart = ((Number(du.slice(0, 4)) - Number(ancre.slice(0, 4))) * 12) + (Number(du.slice(5, 7)) - Number(ancre.slice(5, 7)));
  for (let k = Math.floor(ecart / pas) - 1; l.length < 200; k += 1) {
    const d = plusMois(ancre, k * pas);
    if (d > au) break;
    if (d < du || (o.debut && d < o.debut) || (o.fin && d >= o.fin)) continue;
    l.push({ date: d, montant: prixAu(o, d) });
  }
  return l;
}
const ecartJours = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
export function prochainPrelevement(o, jour = dateLocale()) {
  const e = echeances(o, jour, plusMois(jour, 13))[0];
  return e ? { ...e, jours: ecartJours(jour, e.date) } : null;
}
/** Ce que l'abonnement coûte sur les 12 prochains mois, promos et paliers compris. */
export function coutAnnuel(o, jour = dateLocale()) {
  if (!estAbonnement(o)) return 0;
  const ancre = jourValable(o.prelevement) || jourValable(o.debut);
  if (!ancre) return prixAu(o, jour) * 12 * parMois(o);
  return echeances(o, jour, plusMois(jour, 12)).filter((e) => e.date < plusMois(jour, 12)).reduce((s, e) => s + e.montant, 0);
}
const arrondi = (n) => Math.round(n * 100) / 100;
export function totaux(outils, jour = dateLocale()) {
  const tiers = outils.filter((o) => !o.archive);
  const mensuel = tiers.reduce((s, o) => s + coutMensuel(o, jour), 0);
  const prochains = tiers.map((o) => ({ o, p: prochainPrelevement(o, jour) })).filter((x) => x.p).sort((a, b) => a.p.date.localeCompare(b.p.date));
  return {
    mensuel: arrondi(mensuel), annuel: arrondi(mensuel * 12), sur_12_mois: arrondi(tiers.reduce((s, o) => s + coutAnnuel(o, jour), 0)),
    abonnements: tiers.filter(estAbonnement).length, a_vie: tiers.filter(estAVie).length, gratuits: tiers.filter((o) => o.formule === 'gratuit').length,
    a_renseigner: tiers.filter((o) => o.type !== 'app' && !o.formule).length, apps: tiers.filter((o) => o.type === 'app').length,
    paye_a_vie: arrondi(tiers.filter(estAVie).reduce((s, o) => s + (Number(o.montant) || 0), 0)),
    prochain: prochains.length ? { outil: prochains[0].o.nom, ...prochains[0].p } : null,
  };
}
export function parCategorie(outils, jour = dateLocale()) {
  const m = new Map();
  for (const o of outils) { const c = coutMensuel(o, jour); if (c > 0) m.set(o.categorie || 'autre', (m.get(o.categorie || 'autre') || 0) + c); }
  return [...m.entries()].map(([id, montant]) => ({ id, nom: (CATEGORIES.find((c) => c.id === id) || { nom: 'Non classé' }).nom, couleur: (CATEGORIES.find((c) => c.id === id) || { couleur: '#94a3b8' }).couleur, montant: arrondi(montant) })).sort((a, b) => b.montant - a.montant);
}
/** Les prélèvements des 12 prochains mois, mois en cours compris ; les abonnements sans date sont listés à part. */
export function previsionnel(outils, jour = dateLocale()) {
  const debut = `${jour.slice(0, 7)}-01`; const lignes = [];
  for (let i = 0; i < 12; i += 1) {
    const d = plusMois(debut, i); const fin = plusMois(d, 1); const postes = [];
    for (const o of outils) for (const e of echeances(o, d, fin)) if (e.date < fin) postes.push({ outil: o.nom, id: o.id, date: e.date, montant: e.montant });
    lignes.push({ periode: d.slice(0, 7), total: arrondi(postes.reduce((s, p) => s + p.montant, 0)), postes: postes.sort((a, b) => a.date.localeCompare(b.date)) });
  }
  const sans_date = outils.filter((o) => estAbonnement(o) && !jourValable(o.prelevement) && !jourValable(o.debut)).map((o) => ({ outil: o.nom, id: o.id, mensuel: arrondi(coutMensuel(o, jour)) }));
  return { lignes, sans_date, total: arrondi(lignes.reduce((s, l) => s + l.total, 0)) };
}
/** Les factures réelles des 12 derniers mois, à côté du coût prévu. */
export function depensesParMois(factures, outils, jour = dateLocale()) {
  const prevu = arrondi(outils.reduce((s, o) => s + coutMensuel(o, jour), 0)); const l = [];
  for (let i = 11; i >= 0; i -= 1) { const p = plusMois(`${jour.slice(0, 7)}-01`, -i).slice(0, 7); l.push({ periode: p, reel: arrondi(factures.filter((f) => f.periode === p).reduce((s, f) => s + (Number(f.montant) || 0), 0)), prevu }); }
  return l;
}

// ---------- L'audit ----------
function doublons(outils) {
  const par = new Map();
  for (const o of outils.filter((x) => !x.archive && x.statut !== 'resilie')) for (const f of (duCatalogue(o) || {}).fonctions || []) { if (!par.has(f)) par.set(f, []); par.get(f).push(o); }
  return [...par.entries()].filter(([, l]) => l.length > 1).map(([f, l]) => ({ fonction: catalogue().fonctions[f] || f, outils: l }));
}
export function audit(brain, jour = dateLocale()) {
  const s = lireStack(brain); const outils = s.outils.filter((o) => !o.archive); const ca = s.chiffre_affaires;
  const mensuel = outils.reduce((t, o) => t + coutMensuel(o, jour), 0); const constats = []; let score = 100;
  const dire = (niveau, titre, detail, penalite = 0) => { constats.push({ niveau, titre, detail }); score -= penalite; };
  if (ca > 0) {
    const part = mensuel / ca;
    if (part > PART_ALERTE) dire('alerte', `Ta stack pèse ${Math.round(part * 100)} % de ton chiffre d'affaires`, 'Au-delà de 20 %, les outils mangent ta marge : regarde ce que tu peux résilier.', 30);
    else if (part > PART_BUDGET) dire('surveiller', `Ta stack pèse ${Math.round(part * 100)} % de ton chiffre d'affaires`, 'Le repère est de 10 % au plus.', 15);
    else if (mensuel > 0) dire('bien', `Ta stack pèse ${Math.round(part * 100)} % de ton chiffre d'affaires`, 'Tu es sous le repère de 10 %.');
  } else dire('a-faire', 'Indique ton chiffre d\'affaires mensuel', 'L\'audit pourra dire si ta stack pèse trop lourd.');
  let economie = 0;
  for (const d of doublons(outils)) {
    const payants = d.outils.filter(estAbonnement).sort((a, b) => coutMensuel(b, jour) - coutMensuel(a, jour));
    if (payants.length > 1 || (payants.length === 1 && d.outils.length > 1)) {
      const gain = payants.slice(1).reduce((t, o) => t + coutMensuel(o, jour), 0); economie += gain;
      dire(payants.length > 1 ? 'economie' : 'info', `Doublon : ${d.fonction}`, `${d.outils.map((o) => o.nom).join(', ')} font la même chose.${gain ? ` En garder un seul économiserait ${arrondi(gain)} € par mois.` : ''}`, payants.length > 1 ? 8 : 0);
    }
  }
  for (const o of outils.filter(estAbonnement)) {
    const c = arrondi(coutMensuel(o, jour));
    if (o.usage === 'rarement') { economie += c; dire('economie', `${o.nom} : payé mais rarement utilisé`, `${c} € par mois. À résilier ou à mettre en pause ?`, 6); }
    else if (o.usage === 'mois') dire('surveiller', `${o.nom} : utilisé une fois par mois`, `${c} € par mois pour un usage ponctuel.`, 2);
    if (o.formule === 'mensuel' && ['jour', 'semaine'].includes(o.usage) && o.debut && ecartJours(o.debut, jour) > 180) dire('economie', `${o.nom} : passer à l'annuel ?`, 'Tu l\'utilises souvent depuis plus de six mois : le tarif annuel est souvent moins cher.');
    const p = prochainPrelevement(o, jour);
    if (p && p.jours <= 30 && ['trimestriel', 'annuel', 'pack'].includes(o.formule)) dire('info', `${o.nom} se renouvelle dans ${p.jours} j`, `${p.montant} € le ${p.date}. C'est le moment de décider si tu le gardes.`);
    if (!jourValable(o.prelevement) && !jourValable(o.debut)) dire('a-faire', `${o.nom} : date de prélèvement à renseigner`, 'Sans date, il manque au prévisionnel.');
  }
  const moisDernier = plusMois(`${jour.slice(0, 7)}-01`, -1).slice(0, 7);
  const sansFacture = outils.filter((o) => estAbonnement(o) && o.formule === 'mensuel' && (!o.debut || o.debut.slice(0, 7) <= moisDernier) && !s.factures.some((f) => f.outil === o.id && f.periode === moisDernier));
  if (sansFacture.length) dire('a-faire', `${sansFacture.length} facture(s) du mois dernier à récupérer`, sansFacture.map((o) => o.nom).join(', '), Math.min(10, sansFacture.length * 2));
  const aRenseigner = outils.filter((o) => o.type !== 'app' && !o.formule);
  if (aRenseigner.length) dire('a-faire', `${aRenseigner.length} outil(s) sans tarif`, aRenseigner.map((o) => o.nom).join(', '));
  if (!constats.some((c) => ['alerte', 'surveiller', 'economie'].includes(c.niveau)) && outils.length) dire('bien', 'Rien à signaler', 'Pas de doublon payant ni d\'outil payé pour rien.');
  const ordre = ['alerte', 'surveiller', 'economie', 'a-faire', 'info', 'bien'];
  return { score: Math.max(0, Math.min(100, Math.round(score))), constats: constats.sort((a, b) => ordre.indexOf(a.niveau) - ordre.indexOf(b.niveau)), mensuel: arrondi(mensuel), chiffre_affaires: ca, budget: arrondi(ca * PART_BUDGET), marge: arrondi((ca * PART_BUDGET) - mensuel), economie_possible: arrondi(economie) };
}
export function reglerChiffreAffaires(brain, montant) { const s = lireStack(brain); s.chiffre_affaires = nombre(montant, 100000000); ecrireStack(brain, s); return audit(brain); }

// ---------- Les logos ----------
const FORMATS = [
  ['png', 'image/png', (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['jpg', 'image/jpeg', (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['webp', 'image/webp', (b) => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
  ['gif', 'image/gif', (b) => b.length > 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString('latin1'))],
  ['ico', 'image/x-icon', (b) => b.length > 6 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0],
];
const LOGO_MAX = 400 * 1024;
const dossierLogos = (brain) => path.join(dossierStack(brain), 'logos');
function fichierLogo(brain, o) { if (!/^[a-f0-9]{12}\.(png|jpg|webp|gif|ico)$/.test(o.logo || '')) return ''; const f = path.join(dossierLogos(brain), o.logo); return fs.existsSync(f) ? f : ''; }
function logoEnLigne(brain, o) {
  const f = fichierLogo(brain, o); if (!f) return '';
  const b = fs.readFileSync(f); const format = FORMATS.find(([, , ok]) => ok(b));
  return format && b.length <= LOGO_MAX ? `data:${format[1]};base64,${b.toString('base64')}` : '';
}
function ecrireLogo(brain, o, b) {
  if (b.length > LOGO_MAX) erreur('Ce logo est trop lourd : 400 Ko au maximum.');
  const format = FORMATS.find(([, , ok]) => ok(b));
  if (!format) erreur('Le logo doit être une image PNG, JPEG, WebP, GIF ou ICO.');
  const d = dossierLogos(brain); fs.mkdirSync(d, { recursive: true });
  const ancien = fichierLogo(brain, o);
  if (ancien) { fs.mkdirSync(path.join(d, 'archives'), { recursive: true }); fs.renameSync(ancien, path.join(d, 'archives', `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${o.logo}`)); }
  o.logo = `${o.id}.${format[0]}`; fs.writeFileSync(path.join(d, o.logo), b);
}
// Le logo officiel vient du service d'icônes de Google, à partir du nom du site de l'outil. Seul ce nom de site lui est envoyé.
const SERVICE_LOGOS = () => process.env.BRAIN_OS_LOGOS_BASE || 'https://t2.gstatic.com/faviconV2';
async function telechargerLogo(site) {
  const h = hote(/^https?:\/\//i.test(site) ? site : `https://${site}`);
  if (!h || !h.includes('.') || /^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(h)) return null;
  const adresse = `${SERVICE_LOGOS()}?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(`https://${h}`)}&size=128`;
  try {
    const r = await fetch(adresse, { signal: AbortSignal.timeout(15000), redirect: 'follow' });
    if (!r.ok || !String(r.headers.get('content-type') || '').startsWith('image/')) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return b.length && b.length <= LOGO_MAX && FORMATS.some(([, , ok]) => ok(b)) ? b : null;
  } catch { return null; }
}

// ---------- Les outils ----------
const INTERDIT_RELEVE = /\b[A-Z]{2}\d{2}[ ]?(?:[A-Z0-9]{4}[ ]?){3,}|\b(?:\d[ -]?){13,19}\b/i;
function trouver(s, id) { return s.outils.find((o) => o.id === id) || erreur('Outil inconnu.'); }
function appliquer(brain, o, c) {
  const t = (k, n) => { if (c[k] !== undefined) o[k] = texte(c[k], n); };
  const parmi = (k, liste, vide = true) => { if (c[k] !== undefined) { const v = String(c[k] || ''); if (v && !liste.includes(v)) erreur(`Valeur refusée pour « ${k} ».`); if (v || vide) o[k] = v; } };
  const jour = (k) => { if (c[k] !== undefined) { const v = String(c[k] || ''); if (v && !jourValable(v)) erreur('Une date s\'écrit comme 2026-12-31.'); o[k] = v; } };
  const lien = (k) => { if (c[k] !== undefined) { const v = String(c[k] || '').trim(); if (!v) { o[k] = ''; return; } const complet = /^https?:\/\//i.test(v) ? v : `https://${v}`; try { const u = new URL(complet); if (!/^https?:$/.test(u.protocol)) throw new Error(); o[k] = u.href.replace(/\/$/, '').slice(0, 300); } catch { erreur('Cette adresse web n\'est pas valable.'); } } };
  t('nom', 80); t('phrase', 90); t('plan', 40); t('notes', 2000); lien('site'); lien('admin');
  if (c.releve !== undefined) { const v = texte(c.releve, 60); if (INTERDIT_RELEVE.test(v)) erreur('Pas de numéro de compte ni de carte ici : écris seulement l\'intitulé qui apparaît sur ton relevé.'); o.releve = v; }
  parmi('categorie', ids(CATEGORIES)); parmi('formule', ids(FORMULES)); parmi('usage', ids(USAGES)); parmi('statut', ids(STATUTS), false); parmi('type', ids(TYPES), false);
  jour('prelevement'); jour('debut'); jour('fin');
  if (c.montant !== undefined) o.montant = nombre(c.montant, 100000);
  if (c.annees_pack !== undefined) o.annees_pack = Math.min(10, Math.max(2, Math.round(Number(c.annees_pack)) || 2));
  if (c.favori !== undefined) o.favori = Boolean(c.favori);
  if (c.archive !== undefined) { o.archive = Boolean(c.archive); if (o.archive && !o.fin) o.fin = dateLocale(); }
  if (c.domaine !== undefined) { const d = String(c.domaine || ''); if (d && !listerDomaines(brain).some((x) => x.dossier === d)) erreur('Entreprise inconnue.'); o.domaine = d; }
  if (c.promo !== undefined) { const p = c.promo || {}; const j = String(p.jusqu_au || ''); if (j && !jourValable(j)) erreur('Une date s\'écrit comme 2026-12-31.'); o.promo = j && p.montant !== '' && p.montant !== undefined ? { montant: nombre(p.montant, 100000), jusqu_au: j, nom: texte(p.nom, 40) } : null; }
  if (c.paliers !== undefined) o.paliers = (Array.isArray(c.paliers) ? c.paliers : []).filter((x) => x && jourValable(x.du)).slice(0, 12).map((x) => ({ du: x.du, montant: nombre(x.montant, 100000) })).sort((a, b) => a.du.localeCompare(b.du));
  if (!o.nom) erreur('Un outil a besoin d\'un nom.');
  if (o.formule === 'gratuit') o.montant = 0;
}
function vue(brain, o, jour, { avecLogo = true } = {}) {
  const c = duCatalogue(o); const p = prochainPrelevement(o, jour); const cat = CATEGORIES.find((x) => x.id === o.categorie);
  return { ...o, hote: hote(o.site), logo: avecLogo ? logoEnLigne(brain, o) : '', a_un_logo: Boolean(fichierLogo(brain, o)), categorie_nom: cat ? cat.nom : 'Non classé', couleur: cat ? cat.couleur : '#94a3b8',
    mensuel: arrondi(coutMensuel(o, jour)), sur_12_mois: arrondi(coutAnnuel(o, jour)), prix: prixAu(o, jour), prochain: p, abonnement: estAbonnement(o), a_vie: estAVie(o), fonctions: c ? (c.fonctions || []).map((f) => catalogue().fonctions[f] || f) : [] };
}
/** Tout ce que la page Outils affiche. */
export function etatStack(brain, { avecLogo = true, jour = dateLocale() } = {}) {
  const s = lireStack(brain); const actifs = s.outils.filter((o) => !o.archive);
  return {
    outils: s.outils.map((o) => vue(brain, o, jour, { avecLogo })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
    totaux: totaux(s.outils, jour), par_categorie: parCategorie(actifs, jour), previsionnel: previsionnel(actifs, jour), depenses: depensesParMois(s.factures, actifs, jour),
    factures: s.factures.map((f) => ({ ...f, fichier: undefined, a_un_fichier: Boolean(f.fichier) })).sort((a, b) => (b.date || b.periode).localeCompare(a.date || a.periode)),
    sans_logo: actifs.filter((o) => o.site && !fichierLogo(brain, o)).length,
    listes: { categories: CATEGORIES, formules: FORMULES, usages: USAGES, statuts: STATUTS, types: TYPES, domaines: listerDomaines(brain).filter((d) => d.type === 'entreprise').map((d) => ({ id: d.dossier, nom: d.nom })) },
  };
}
/** Ajoute un outil. Avec `catalogue`, le nom, le site, la phrase et la catégorie viennent du catalogue. Le logo officiel est cherché ensuite, sans bloquer. */
export async function ajouterOutil(brain, c = {}, { logo = true } = {}) {
  const s = lireStack(brain); const o = { id: nouvelId(), type: 'outil', statut: 'actif', cree_le: new Date().toISOString() };
  const modele = c.catalogue ? catalogue().outils.find((x) => x.slug === String(c.catalogue)) : null;
  if (c.catalogue && !modele) erreur('Cet outil n\'est pas dans le catalogue.');
  const base = modele ? { nom: modele.nom, site: modele.adresse, phrase: modele.phrase, categorie: modele.categorie } : {};
  appliquer(brain, o, { ...base, ...c, catalogue: undefined });
  if (modele) o.catalogue = modele.slug; else { const t = duCatalogue(o); if (t) { o.catalogue = t.slug; if (!o.categorie) o.categorie = t.categorie; if (!o.phrase) o.phrase = t.phrase; } }
  const net = (a) => String(a || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '').toLowerCase();
  const double = s.outils.find((x) => !x.archive && ((o.catalogue && x.catalogue === o.catalogue) || (o.site && net(x.site) === net(o.site))));
  if (double) erreur(`${double.nom} est déjà dans ta stack.`);
  if (logo && o.site) { const b = await telechargerLogo(o.site); if (b) ecrireLogo(brain, o, b); }
  s.outils.push(o); ecrireStack(brain, s);
  return vue(brain, o, dateLocale());
}
export function modifierOutil(brain, id, c = {}) {
  const s = lireStack(brain); const o = trouver(s, String(id)); const avant = { montant: o.montant, formule: o.formule };
  appliquer(brain, o, c);
  // Un changement de tarif garde l'ancien : on sait ce qu'on payait avant.
  if (avant.formule && (avant.montant !== o.montant || avant.formule !== o.formule) && Number(avant.montant) > 0) o.anciens_tarifs = [...(o.anciens_tarifs || []), { montant: avant.montant, formule: avant.formule, jusqu_au: dateLocale() }].slice(-24);
  o.modifie_le = new Date().toISOString(); ecrireStack(brain, s);
  return vue(brain, o, dateLocale());
}
/** Retire un outil de la stack : il part dans les archives du fichier, ses factures restent. */
export function retirerOutil(brain, id) {
  const s = lireStack(brain); const o = trouver(s, String(id));
  s.outils = s.outils.filter((x) => x !== o); s.retires = [...s.retires, { ...o, retire_le: new Date().toISOString() }].slice(-200);
  for (const f of s.factures) if (f.outil === o.id) { f.outil = ''; f.outil_nom = o.nom; }
  ecrireStack(brain, s); return { retire: o.nom };
}
export function poserLogoOutil(brain, id, donnees) {
  const s = lireStack(brain); const o = trouver(s, String(id)); const brut = String(donnees || '').replace(/^data:[^,]*,/, '');
  if (!brut || !/^[A-Za-z0-9+/=\s]+$/.test(brut)) erreur('Image illisible.');
  ecrireLogo(brain, o, Buffer.from(brut, 'base64')); ecrireStack(brain, s); return vue(brain, o, dateLocale());
}
/** Va chercher le logo officiel d'un outil, ou de tous ceux qui n'en ont pas (30 au plus par passage). */
export async function recupererLogos(brain, id = '') {
  const s = lireStack(brain);
  const cibles = id ? [trouver(s, String(id))] : s.outils.filter((o) => !o.archive && o.site && !fichierLogo(brain, o)).slice(0, 30);
  let trouves = 0;
  for (const o of cibles) { if (!o.site) continue; const b = await telechargerLogo(o.site); if (b) { ecrireLogo(brain, o, b); trouves += 1; } }
  ecrireStack(brain, s);
  return { demandes: cibles.length, trouves };
}
