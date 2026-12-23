// Brain OS — « Mon année » : un seul objectif chiffré pour l'année, découpé en paliers mois par mois, les actions qui
// y mènent (dans le planner du mois et de la semaine), un tableau de vision et une plante qui grandit avec l'avancée.
//
// Règles :
// - l'objectif, les mois (thème, résultat, priorité, prochaine action) et le tableau de vision vivent dans le tableau
//   « mon-annee » (une ligne par année) ;
// - les actions sont des tâches du Brain (tableau « taches », origine « mon-annee ») : une seule liste de choses à faire ;
// - une action peut revenir chaque semaine jusqu'à une date : elle reste une seule ligne, et chaque semaine cochée est notée ;
// - aucun chiffre ne s'invente : sans résultat noté, la plante ne pousse qu'avec les actions faites, et on le dit ;
// - le tableau de vision montre des images de la médiathèque : retirer une image du tableau ne la supprime jamais.
import path from 'node:path';
import { avecVerrou, dateLocale, ecrireEntier, erreur } from './base.mjs';
import { lireTable, modifier } from './donnees.mjs';

export const TABLE_ANNEE = 'mon-annee';
const TABLE_TACHES = 'taches';
const DOSSIER = '02_partage/donnees';
export const ORIGINE = 'mon-annee';
export const TYPES_ACTION = [['tache', 'Tâche'], ['preparation', 'Préparation'], ['lancement', 'Lancement'], ['vente', 'Vente'], ['rendez-vous', 'Rendez-vous']];
const TYPES = TYPES_ACTION.map((t) => t[0]);
export const NOMS_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ELEMENTS = 80;
const MAX_OCCURRENCES = 60;

const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, n);
const borne = (v, min, max) => Math.min(max, Math.max(min, v));
const deux = (n) => String(n).padStart(2, '0');

// ---------- Les dates (en jours, sans fuseau) ----------
function jourValide(v, nom = 'La date') {
  const t = String(v || '');
  if (!JOUR.test(t)) erreur(`${nom} doit s'écrire AAAA-MM-JJ.`);
  const d = new Date(`${t}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) erreur(`${nom} n'existe pas : ${t}.`);
  return t;
}
const versDate = (j) => new Date(`${j}T00:00:00Z`);
const versJour = (d) => d.toISOString().slice(0, 10);
export function ajouterJours(j, n) { const d = versDate(j); d.setUTCDate(d.getUTCDate() + n); return versJour(d); }
const ecart = (a, b) => Math.round((versDate(b) - versDate(a)) / 86400000);
/** Le lundi de la semaine d'un jour. */
export function lundi(j) { const d = versDate(j); const n = (d.getUTCDay() + 6) % 7; return ajouterJours(j, -n); }
const finDuMois = (annee, mois) => versJour(new Date(Date.UTC(annee, mois, 0)));
function anneeValide(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 2000 || n > 2100) erreur('L\'année doit être un nombre entre 2000 et 2100.');
  return n;
}
function moisValide(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 12) erreur('Le mois doit être un nombre de 1 à 12.');
  return n;
}
/** L'année que l'on prépare par défaut : celle en cours, sauf en décembre où l'on prépare déjà la suivante. */
export function anneeParDefaut(maintenant = new Date()) { return maintenant.getMonth() === 11 ? maintenant.getFullYear() + 1 : maintenant.getFullYear(); }

// ---------- L'année (objectif, mois, tableau de vision) ----------
const fichierAnnee = (brain) => path.join(brain, DOSSIER, `${TABLE_ANNEE}.jsonl`);
function vierge(annee) { return { annee, objectif: { titre: '', montant: 0, unite: '€' }, mois: {}, tableau: [] }; }
/** L'année telle qu'elle est notée, ou une année vierge (rien n'est écrit tant qu'on ne règle rien). */
export function lireAnnee(brain, annee) {
  const a = anneeValide(annee);
  const l = lireTable(brain, TABLE_ANNEE).find((x) => Number(x.annee) === a);
  if (!l) return vierge(a);
  return { ...vierge(a), ...l, objectif: { ...vierge(a).objectif, ...(l.objectif || {}) }, mois: l.mois && typeof l.mois === 'object' ? l.mois : {}, tableau: Array.isArray(l.tableau) ? l.tableau : [] };
}
/** Change l'année sous verrou : `change(ligne)` modifie la ligne, qui est créée si besoin. */
function changerAnnee(brain, annee, change) {
  const a = anneeValide(annee);
  const f = fichierAnnee(brain);
  return avecVerrou(f, () => {
    const lignes = lireTable(brain, TABLE_ANNEE);
    let l = lignes.find((x) => Number(x.annee) === a);
    if (!l) {
      const max = lignes.reduce((m, x) => Math.max(m, Number(String(x.id || '').split('-')[1]) || 0), 0);
      l = { id: `m-${String(max + 1).padStart(4, '0')}`, ...vierge(a), cree: dateLocale() };
      lignes.push(l);
    }
    l.mois = l.mois && typeof l.mois === 'object' ? l.mois : {};
    l.tableau = Array.isArray(l.tableau) ? l.tableau : [];
    l.objectif = { ...vierge(a).objectif, ...(l.objectif || {}) };
    const r = change(l);
    l.maj = dateLocale();
    ecrireEntier(f, lignes.map((x) => JSON.stringify(x)).join('\n') + '\n');
    return r === undefined ? l : r;
  });
}

/** Règle l'objectif de l'année : un titre, un montant par mois (le palier), une unité. */
export function reglerObjectif(brain, annee, { titre, montant, unite } = {}) {
  return changerAnnee(brain, annee, (l) => {
    if (titre !== undefined) l.objectif.titre = texte(titre, 120);
    if (montant !== undefined) {
      const m = Number(String(montant).replace(/\s/g, '').replace(',', '.'));
      if (!Number.isFinite(m) || m <= 0 || m > 1e9) erreur('Le montant par mois doit être un nombre plus grand que zéro.');
      l.objectif.montant = Math.round(m * 100) / 100;
    }
    if (unite !== undefined) l.objectif.unite = texte(unite, 12) || '€';
    if (!l.objectif.titre) erreur('Donne un nom à ton objectif, par exemple « Chiffre d\'affaires ».');
  });
}

/** Règle un mois : thème, résultat (le chiffre réel ; vide pour l'effacer), priorité, prochaine action. */
export function reglerMois(brain, annee, mois, champs = {}) {
  const m = deux(moisValide(mois));
  return changerAnnee(brain, annee, (l) => {
    const x = { ...(l.mois[m] || {}) };
    if (champs.theme !== undefined) x.theme = texte(champs.theme, 120);
    if (champs.priorite !== undefined) x.priorite = texte(champs.priorite, 200);
    if (champs.prochaine_action !== undefined) x.prochaine_action = texte(champs.prochaine_action, 200);
    if (champs.resultat !== undefined) {
      const brut = String(champs.resultat ?? '').replace(/\s/g, '').replace(',', '.');
      if (brut === '') delete x.resultat;
      else {
        const r = Number(brut);
        if (!Number.isFinite(r) || r < 0 || r > 1e10) erreur('Le résultat doit être un nombre (0 ou plus).');
        x.resultat = Math.round(r * 100) / 100;
      }
    }
    l.mois[m] = x;
    return { annee: l.annee, mois: m, ...x };
  });
}

// ---------- La plante ----------
/** Le stade de la plante (0 : graine, 5 : en fleur) pour une avancée de 0 à 1 (ou plus). */
export function stadePlante(ratio) {
  const r = Number(ratio) || 0;
  if (r <= 0) return 0;
  if (r >= 1) return 5;
  return 1 + Math.floor(r * 4);
}

// ---------- Les paliers ----------
/** Les 12 paliers : la cible du mois, la cible cumulée, le résultat noté, le cumul réel, l'avancée et la plante. */
export function paliers(an) {
  const montant = Number(an.objectif && an.objectif.montant) || 0;
  let cumul = 0;
  return NOMS_MOIS.map((nom, i) => {
    const m = deux(i + 1);
    const x = an.mois[m] || {};
    const note = typeof x.resultat === 'number';
    if (note) cumul += x.resultat;
    const ratio = montant && note ? x.resultat / montant : 0;
    return {
      mois: m, nom, cible_mois: montant, cible_cumul: Math.round(montant * (i + 1) * 100) / 100,
      resultat: note ? x.resultat : null, cumul_reel: Math.round(cumul * 100) / 100, ratio: Math.round(ratio * 1000) / 1000,
      atteint: Boolean(montant && note && x.resultat >= montant), stade: note ? stadePlante(ratio) : 0, theme: x.theme || '',
    };
  });
}

// ---------- Les actions (des tâches du Brain) ----------
const fichierTaches = (brain) => path.join(brain, DOSSIER, `${TABLE_TACHES}.jsonl`);
/** Les actions de « Mon année » : les tâches d'origine « mon-annee ». */
export function lireActions(brain) { return lireTable(brain, TABLE_TACHES).filter((t) => t.origine === ORIGINE); }

function champsAction(c, actuelle = {}) {
  const x = {};
  if (c.titre !== undefined) { x.titre = texte(c.titre, 160); if (!x.titre) erreur('Dis en quelques mots ce qu\'il faut faire.'); }
  if (c.type !== undefined) { if (!TYPES.includes(c.type)) erreur(`Type inconnu. Choisis : ${TYPES.join(', ')}.`); x.type_action = c.type; }
  if (c.lieu !== undefined) x.lieu = texte(c.lieu, 160);
  if (c.note !== undefined) x.note = texte(c.note, 2000);
  if (c.du !== undefined) x.du = jourValide(c.du, 'Le premier jour');
  if (c.au !== undefined && c.au !== '') x.au = jourValide(c.au, 'Le dernier jour');
  if (c.vers_objectif !== undefined) x.vers_objectif = Boolean(c.vers_objectif);
  if (c.hebdo !== undefined) x.hebdo = Boolean(c.hebdo);
  if (c.jusqu_au !== undefined && c.jusqu_au !== '') x.jusqu_au = jourValide(c.jusqu_au, 'La date de fin de la répétition');
  const du = x.du || actuelle.du;
  // Seul le premier jour change : l'action garde sa durée.
  const decale = c.du !== undefined && x.au === undefined && JOUR.test(actuelle.du || '') && JOUR.test(actuelle.au || '') ? ajouterJours(du, ecart(actuelle.du, actuelle.au)) : '';
  const au = x.au || decale || (c.du !== undefined ? du : actuelle.au) || du;
  if (!du) erreur('Quel jour ? Donne au moins le premier jour.');
  if (au < du) erreur('Le dernier jour ne peut pas être avant le premier.');
  if (ecart(du, au) > 92) erreur('Une action dure au plus trois mois. Découpe-la, ou fais-en un objectif du mois.');
  x.du = du; x.au = au;
  const hebdo = x.hebdo !== undefined ? x.hebdo : Boolean(actuelle.hebdo);
  if (hebdo) {
    const fin = x.jusqu_au || actuelle.jusqu_au || `${du.slice(0, 4)}-12-31`;
    if (fin < du) erreur('La répétition ne peut pas finir avant le premier jour.');
    if (ecart(du, fin) > 7 * MAX_OCCURRENCES) erreur('Une action qui revient chaque semaine dure au plus un an.');
    if (ecart(du, au) >= 7) erreur('Une action qui revient chaque semaine dure moins d\'une semaine.');
    x.jusqu_au = fin;
  }
  const vers = x.vers_objectif !== undefined ? x.vers_objectif : Boolean(actuelle.vers_objectif);
  x.priorite = vers ? 'haute' : (actuelle.priorite && actuelle.priorite !== 'haute' ? actuelle.priorite : 'moyenne');
  // L'échéance d'une tâche : le dernier jour (ou la fin de la répétition), pour qu'elle se range avec les autres tâches.
  x.echeance = hebdo ? x.jusqu_au : au;
  return x;
}

/** Ajoute une action : une tâche du Brain, avec ses dates, son type et ses options. */
export function ajouterAction(brain, c = {}) {
  if (c.titre === undefined) erreur('Dis en quelques mots ce qu\'il faut faire.');
  const x = champsAction({ type: 'tache', ...c });
  const f = fichierTaches(brain);
  return avecVerrou(f, () => {
    const lignes = lireTable(brain, TABLE_TACHES);
    // Deux actions de même nom à des dates différentes sont deux actions : pas de fusion des doublons ici.
    const max = lignes.reduce((m, l) => Math.max(m, Number(String(l.id || '').split('-')[1]) || 0), 0);
    const ligne = { id: `t-${String(max + 1).padStart(4, '0')}`, ...x, statut: c.fait ? 'fait' : 'ouvert', etape: c.fait ? 'fait' : 'a-faire', origine: ORIGINE, faits: [], cree: dateLocale(), maj: dateLocale() };
    lignes.push(ligne);
    ecrireEntier(f, lignes.map((l) => JSON.stringify(l)).join('\n') + '\n');
    return ligne;
  });
}
function trouverAction(brain, id) {
  const a = lireActions(brain).find((t) => t.id === String(id || ''));
  if (!a) erreur('Je ne trouve pas cette action dans « Mon année ».');
  return a;
}
/** Modifie une action (seuls les champs donnés changent). */
export function modifierAction(brain, id, c = {}) {
  const a = trouverAction(brain, id);
  const x = champsAction(c, a);
  if (c.hebdo === false) x.jusqu_au = null;
  return modifier(brain, TABLE_TACHES, a.id, x);
}
/**
 * Coche ou décoche une action. Pour une action qui revient chaque semaine, `date` désigne la semaine
 * (le premier jour de l'occurrence) ; sinon, c'est toute l'action.
 */
export function cocherAction(brain, id, { fait = true, date } = {}) {
  const a = trouverAction(brain, id);
  if (!a.hebdo) return modifier(brain, TABLE_TACHES, a.id, { statut: fait ? 'fait' : 'ouvert', etape: fait ? 'fait' : 'a-faire' });
  const j = jourValide(date, 'La semaine');
  if (!occurrences(a, a.du, a.jusqu_au).some((o) => o.du === j)) erreur('Cette action ne revient pas ce jour-là.');
  const faits = new Set(Array.isArray(a.faits) ? a.faits : []);
  if (fait) faits.add(j); else faits.delete(j);
  return modifier(brain, TABLE_TACHES, a.id, { faits: [...faits].sort() });
}

/** Les fois où une action a lieu entre deux jours (inclus) : une seule, ou une par semaine si elle revient. */
export function occurrences(a, du, au) {
  if (!a || !JOUR.test(a.du || '')) return [];
  const duree = JOUR.test(a.au || '') ? Math.max(0, ecart(a.du, a.au)) : 0;
  const faits = new Set(Array.isArray(a.faits) ? a.faits : []);
  const base = { id: a.id, titre: a.titre, type: a.type_action || 'tache', lieu: a.lieu || '', note: a.note || '', vers_objectif: Boolean(a.vers_objectif), hebdo: Boolean(a.hebdo), jusqu_au: a.jusqu_au || '', debut_action: a.du, fin_action: a.au || a.du };
  const sortie = [];
  const fin = a.hebdo && JOUR.test(a.jusqu_au || '') ? a.jusqu_au : a.du;
  for (let k = 0, debut = a.du; debut <= fin && k < MAX_OCCURRENCES; k += 1, debut = ajouterJours(a.du, 7 * k)) {
    const dernier = ajouterJours(debut, duree);
    if (dernier >= du && debut <= au) sortie.push({ ...base, du: debut, au: dernier, fait: a.hebdo ? faits.has(debut) : a.statut === 'fait' });
    if (!a.hebdo) break;
  }
  return sortie;
}
function occurrencesEntre(brain, du, au) {
  return lireActions(brain).flatMap((a) => occurrences(a, du, au)).sort((x, y) => x.du.localeCompare(y.du) || Number(y.vers_objectif) - Number(x.vers_objectif) || x.titre.localeCompare(y.titre));
}

// ---------- Les vues ----------
/** Les points de chaque semaine d'un mois (1–7, 8–14, 15–21, 22–28, 29–fin) : ce qui était prévu vers l'objectif, et fait. */
function pointsSemaine(occ, annee, mois) {
  const fin = Number(finDuMois(annee, mois).slice(8));
  const tranches = [[1, 7], [8, 14], [15, 21], [22, 28]];
  if (fin > 28) tranches.push([29, fin]);
  return tranches.map(([a, b]) => {
    const du = `${annee}-${deux(mois)}-${deux(a)}`; const au = `${annee}-${deux(mois)}-${deux(b)}`;
    const vers = occ.filter((o) => o.vers_objectif && o.du <= au && o.au >= du);
    return { du, au, prevues: vers.length, faites: vers.filter((o) => o.fait).length, titres: vers.slice(0, 4).map((o) => o.titre) };
  });
}

/** Le mois dans le planner : la grille (lundi en premier), le thème, les actions de chaque jour. */
export function vueMois(brain, annee, mois) {
  const a = anneeValide(annee); const m = moisValide(mois);
  const premier = `${a}-${deux(m)}-01`; const dernier = finDuMois(a, m);
  const debut = lundi(premier); const fin = ajouterJours(lundi(dernier), 6);
  const occ = occurrencesEntre(brain, debut, fin);
  const jours = [];
  for (let j = debut; j <= fin; j = ajouterJours(j, 1)) jours.push({ jour: j, dans_le_mois: j.slice(0, 7) === premier.slice(0, 7), actions: occ.filter((o) => o.du <= j && o.au >= j) });
  const an = lireAnnee(brain, a);
  const x = an.mois[deux(m)] || {};
  return { annee: a, mois: deux(m), nom: NOMS_MOIS[m - 1], theme: x.theme || '', jours, total: occ.filter((o) => o.au >= premier && o.du <= dernier).length };
}

/** La semaine (du lundi au dimanche) qui contient `date`. */
export function vueSemaine(brain, date) {
  const debut = lundi(jourValide(date));
  const fin = ajouterJours(debut, 6);
  const occ = occurrencesEntre(brain, debut, fin);
  const jours = [];
  for (let j = debut; j <= fin; j = ajouterJours(j, 1)) jours.push({ jour: j, actions: occ.filter((o) => o.du <= j && o.au >= j) });
  const vers = occ.filter((o) => o.vers_objectif);
  return { du: debut, au: fin, jours, vers_objectif: { prevues: vers.length, faites: vers.filter((o) => o.fait).length } };
}

/** L'avancée d'un mois : le résultat noté s'il existe, sinon les actions vers l'objectif faites (et on le dit). */
function avancee(an, m, occ) {
  const montant = Number(an.objectif.montant) || 0;
  const x = an.mois[m] || {};
  const vers = occ.filter((o) => o.vers_objectif);
  const faites = vers.filter((o) => o.fait).length;
  if (montant && typeof x.resultat === 'number') return { ratio: x.resultat / montant, selon: 'resultat' };
  if (vers.length) return { ratio: (faites / vers.length) * 0.5, selon: 'actions' };
  return { ratio: 0, selon: 'rien' };
}

/** « Mon objectif » pour un mois : le palier, le résultat, la priorité, la prochaine action, la plante, les points de chaque semaine. */
export function vueObjectif(brain, annee, mois) {
  const a = anneeValide(annee); const m = deux(moisValide(mois));
  const an = lireAnnee(brain, a);
  const premier = `${a}-${m}-01`; const dernier = finDuMois(a, Number(m));
  const occ = occurrencesEntre(brain, premier, dernier);
  const p = paliers(an)[Number(m) - 1];
  const av = avancee(an, m, occ);
  const x = an.mois[m] || {};
  return {
    annee: a, mois: m, nom: NOMS_MOIS[Number(m) - 1], objectif: an.objectif, palier: p,
    theme: x.theme || '', resultat: typeof x.resultat === 'number' ? x.resultat : null, priorite: x.priorite || '', prochaine_action: x.prochaine_action || '',
    plante: { stade: stadePlante(av.ratio), fleurit: av.ratio >= 1, selon: av.selon, ratio: Math.round(av.ratio * 1000) / 1000 },
    points: pointsSemaine(occ, a, Number(m)),
    actions_vers_objectif: occ.filter((o) => o.vers_objectif).length,
  };
}

/** « Mon année » : l'objectif, les 12 paliers, le cumul et la plante de l'année. */
export function vueAnnee(brain, annee) {
  const an = lireAnnee(brain, annee);
  const ps = paliers(an);
  const montant = Number(an.objectif.montant) || 0;
  const cumul = ps.reduce((s, p) => s + (p.resultat || 0), 0);
  const notes = ps.filter((p) => p.resultat !== null).length;
  const ratio = montant ? cumul / (montant * 12) : 0;
  const actions = lireActions(brain).filter((t) => String(t.du || '').startsWith(String(an.annee)));
  return {
    annee: an.annee, objectif: an.objectif, defini: Boolean(an.objectif.titre && montant), paliers: ps,
    cible_annee: Math.round(montant * 12 * 100) / 100, cumul: Math.round(cumul * 100) / 100, mois_notes: notes, mois_atteints: ps.filter((p) => p.atteint).length,
    plante: { stade: stadePlante(ratio), fleurit: ratio >= 1, ratio: Math.round(ratio * 1000) / 1000 },
    actions: { total: actions.length, vers_objectif: actions.filter((t) => t.vers_objectif).length },
    images: an.tableau.filter((e) => e.type === 'image').length,
  };
}

/** La phrase pour préparer un mois avec l'assistant : tout ce qu'il faut, et rien n'est fait sans accord. */
export function phrasePreparer(v) {
  const n = (x) => new Intl.NumberFormat('fr-FR').format(x);
  const u = v.objectif.unite || '';
  const lignes = [
    `Prépare avec moi le mois de ${v.nom} ${v.annee} de « Mon année ».`,
    v.objectif.titre ? `Mon objectif : ${v.objectif.titre}, ${n(v.objectif.montant)} ${u} par mois (palier cumulé de ${v.nom} : ${n(v.palier.cible_cumul)} ${u}).` : 'Je n\'ai pas encore fixé mon objectif de l\'année : aide-moi d\'abord à le fixer (un chiffre par mois).',
    v.theme ? `Le thème du mois : ${v.theme}.` : '',
    v.priorite ? `Ma priorité du mois : ${v.priorite}.` : '',
    v.prochaine_action ? `Ma prochaine action : ${v.prochaine_action}.` : '',
    `Il y a ${v.actions_vers_objectif} action(s) prévue(s) vers l'objectif ce mois-ci.`,
    'Propose-moi 3 à 5 actions datées qui me rapprochent de l\'objectif, réparties dans les semaines. N\'ajoute rien à mon planner sans mon accord ; quand je dis oui, ajoute-les avec « brain.mjs annee action ajouter … --objectif ».',
  ];
  return lignes.filter(Boolean).join(' ');
}

// ---------- Le tableau de vision ----------
const TYPES_ELEMENT = ['image', 'titre', 'note'];
function placeElement(c, actuel = {}) {
  const x = {};
  for (const [k, min, max] of [['x', 0, 95], ['y', 0, 95], ['largeur', 8, 60], ['rotation', -15, 15]]) {
    if (c[k] === undefined) continue;
    const v = Number(c[k]);
    if (!Number.isFinite(v)) erreur(`« ${k} » doit être un nombre.`);
    x[k] = Math.round(borne(v, min, max) * 10) / 10;
  }
  if (c.texte !== undefined) x.texte = texte(c.texte, actuel.type === 'titre' || c.type === 'titre' ? 60 : 280);
  return x;
}
/** Pose un élément sur le tableau de vision : une image de la médiathèque, un titre ou une note. */
export function poserElement(brain, annee, c = {}, { images = null } = {}) {
  if (!TYPES_ELEMENT.includes(c.type)) erreur('Un élément du tableau est une image, un titre ou une note.');
  const x = { type: c.type, x: 10, y: 10, largeur: c.type === 'image' ? 22 : 26, rotation: 0, ...placeElement(c, { type: c.type }) };
  if (c.type === 'image') {
    const chemin = texte(c.chemin, 1500);
    if (!chemin) erreur('Quelle image ? Choisis-la dans ta médiathèque.');
    if (images && !images.has(chemin)) erreur('Cette image n\'est pas dans ta médiathèque.');
    x.chemin = chemin;
  } else if (!x.texte) erreur(c.type === 'titre' ? 'Écris le titre.' : 'Écris la note.');
  return changerAnnee(brain, annee, (l) => {
    if (l.tableau.length >= MAX_ELEMENTS) erreur(`Le tableau a déjà ${MAX_ELEMENTS} éléments : retires-en un avant d'en ajouter.`);
    if (x.type === 'image' && l.tableau.some((e) => e.type === 'image' && e.chemin === x.chemin)) erreur('Cette image est déjà sur le tableau.');
    const max = l.tableau.reduce((m, e) => Math.max(m, Number(String(e.id || '').split('-')[1]) || 0), 0);
    const e = { id: `e-${max + 1}`, ...x };
    l.tableau.push(e);
    return e;
  });
}
/** Déplace, agrandit, tourne ou réécrit un élément du tableau. */
export function bougerElement(brain, annee, id, c = {}) {
  return changerAnnee(brain, annee, (l) => {
    const e = l.tableau.find((x) => x.id === String(id || ''));
    if (!e) erreur('Cet élément n\'est plus sur le tableau.');
    const x = placeElement(c, e);
    if (x.texte !== undefined && e.type === 'image') delete x.texte;
    if (x.texte === '' && e.type !== 'image') erreur('Un titre ou une note ne peut pas être vide.');
    Object.assign(e, x);
    // Le dernier élément touché passe devant les autres.
    l.tableau = [...l.tableau.filter((y) => y !== e), e];
    return e;
  });
}
/** Retire un élément du tableau. L'image reste dans la médiathèque. */
export function retirerElement(brain, annee, id) {
  return changerAnnee(brain, annee, (l) => {
    const e = l.tableau.find((x) => x.id === String(id || ''));
    if (!e) erreur('Cet élément n\'est plus sur le tableau.');
    l.tableau = l.tableau.filter((x) => x !== e);
    return { retire: e.id, image_gardee: e.type === 'image' };
  });
}
/** Range le tableau en vrac : les éléments répartis sur une grille, un peu tournés, comme des photos posées. */
export function rangerEnVrac(brain, annee) {
  return changerAnnee(brain, annee, (l) => {
    const n = l.tableau.length;
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.6)));
    const lignes = Math.max(1, Math.ceil(n / cols));
    l.tableau.forEach((e, i) => {
      const c = i % cols; const r = Math.floor(i / cols);
      const larg = borne(Math.round(88 / cols), 12, 30);
      e.largeur = e.type === 'image' ? larg : borne(larg + 4, 14, 34);
      e.x = Math.round(borne(3 + c * (94 / cols) + ((i * 7) % 5) - 2, 0, 95) * 10) / 10;
      e.y = Math.round(borne(3 + r * (90 / lignes) + ((i * 11) % 5) - 2, 0, 95) * 10) / 10;
      e.rotation = [-4, 3, -2, 5, -5, 2, 0, -3][i % 8];
    });
    return { tableau: l.tableau };
  });
}
/** Le tableau de vision d'une année, avec ce qu'il faut pour montrer chaque image. */
export function vueTableau(brain, annee, { images = null } = {}) {
  const an = lireAnnee(brain, annee);
  return { annee: an.annee, elements: an.tableau.map((e) => ({ ...e, manquante: e.type === 'image' && images ? !images.has(e.chemin) : false })) };
}
