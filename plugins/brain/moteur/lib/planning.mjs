// Brain OS — le planning stratégique : l'année (ou un lancement) vue d'en haut, cycle par cycle.
//
// Une grille : les colonnes sont des jours, des semaines, des mois ou des années, chaque ligne est un cycle (une saison commerciale,
// un challenge, un webinaire, un lancement de produit…), chaque case porte un mot court.
//
// Règles :
// - un planning vit dans le tableau « plannings » du Brain (02_partage/donnees/plannings.jsonl) ;
// - il reste un brouillon tant que la personne ne l'a pas validé ; validé, sa grille est figée (on le repasse en brouillon pour le changer) ;
// - seul un planning validé peut partir dans Google Agenda, et seulement d'un clic de la personne, après avoir vu la liste exacte ;
// - dans Google, ce sont des repères « toute la journée », marqués libres, sans invité : ils n'occupent aucun créneau et n'écrivent à personne ;
// - Brain OS retient ce qu'il a posé : renvoyer un planning ne crée pas de doublon, et ne retire que ses propres repères.
import crypto from 'node:crypto';
import { dateLocale, erreur } from './base.mjs';
import { ajouter, lireTable, modifier, retirer } from './donnees.mjs';
import { agendasModifiables, envoiPermis, poserRepere, retirerRepere, synchroniserAgenda } from './agenda.mjs';

const TABLE = 'plannings';
export const PAS = ['jour', 'semaine', 'mois', 'annee'];
export const FORMES = ['bandeau', 'repere', 'non'];
/** Les couleurs proposées pour un cycle (lisibles en mode clair comme en mode sombre). */
export const COULEURS = ['#f97316', '#8b5cf6', '#3b82f6', '#10b981', '#ec4899', '#eab308', '#06b6d4', '#94a3b8'];
const LIMITES = { jour: [1, 92, 14], semaine: [1, 53, 12], mois: [1, 36, 12], annee: [1, 20, 5] };
const UNITES = { jour: 'jours', semaine: 'semaines', mois: 'mois', annee: 'années' };
const JOURS_COURTS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const CYCLES_MAX = 20;
const MOIS_COURTS = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// ---------- Les dates (calculées en temps universel : pas de surprise au changement d'heure) ----------

const iso = (d) => d.toISOString().slice(0, 10);
const jourUtc = (texte) => new Date(`${texte}T00:00:00Z`);
function plusJours(texte, n) { const d = jourUtc(texte); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
function lundiDe(texte) { const d = jourUtc(texte); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return iso(d); }
function numeroSemaine(texte) {
  const d = jourUtc(texte); d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const premier = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - premier) / 86400000 - 3 + ((premier.getUTCDay() + 6) % 7)) / 7);
}
const jourLisible = (texte) => { const d = jourUtc(texte); return `${d.getUTCDate()}${d.getUTCDate() === 1 ? 'er' : ''} ${MOIS_LONGS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

/** Le début d'un planning, remis d'équerre : « AAAA » pour des années, « AAAA-MM » pour des mois, le lundi pour des semaines, le jour même pour des jours. */
function lireDebut(pas, valeur) {
  const v = String(valeur || '').trim();
  if (pas === 'annee') {
    const m = /^(\d{4})(?:-\d{2}(?:-\d{2})?)?$/.exec(v);
    if (!m || Number(m[1]) < 2000 || Number(m[1]) > 2100) erreur('Choisis l\'année de départ du planning.');
    return m[1];
  }
  if (pas === 'mois') {
    const m = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(v);
    if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[1]) < 2000 || Number(m[1]) > 2100) erreur('Choisis le mois de départ du planning.');
    return `${m[1]}-${m[2]}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(jourUtc(v).getTime()) || iso(jourUtc(v)) !== v || Number(v.slice(0, 4)) < 2000 || Number(v.slice(0, 4)) > 2100) erreur('Choisis la date de départ du planning.');
  return pas === 'jour' ? v : lundiDe(v);
}
function lireLongueur(pas, valeur) {
  const [min, max, defaut] = LIMITES[pas];
  if (valeur === undefined || valeur === null || valeur === '') return defaut;
  const n = Number(valeur);
  if (!Number.isInteger(n) || n < min || n > max) erreur(`Un planning par ${pas === 'annee' ? 'année' : pas} couvre de ${min} à ${max} ${UNITES[pas]}.`);
  return n;
}

/** Les colonnes d'un planning : pour chacune son nom court, son nom complet, son premier jour et le lendemain de son dernier jour. */
export function colonnes(p) {
  const liste = [];
  for (let i = 0; i < p.longueur; i += 1) {
    if (p.pas === 'annee') {
      const an = Number(p.debut.slice(0, 4)) + i;
      liste.push({ i, court: String(an), nom: `année ${an}`, sous: '', debut: `${an}-01-01`, fin: `${an + 1}-01-01` });
    } else if (p.pas === 'jour') {
      const debut = plusJours(p.debut, i); const d = jourUtc(debut);
      liste.push({ i, court: `${JOURS_COURTS[d.getUTCDay()]} ${d.getUTCDate()}`, nom: `${JOURS_LONGS[d.getUTCDay()]} ${jourLisible(debut)}`, sous: d.getUTCDate() === 1 || i === 0 ? MOIS_COURTS[d.getUTCMonth()].toLowerCase() : '', repos: d.getUTCDay() === 0 || d.getUTCDay() === 6, debut, fin: plusJours(debut, 1) });
    } else if (p.pas === 'mois') {
      const an = Number(p.debut.slice(0, 4)); const m = Number(p.debut.slice(5, 7)) - 1 + i;
      const debut = iso(new Date(Date.UTC(an, m, 1))); const fin = iso(new Date(Date.UTC(an, m + 1, 1)));
      const annee = Number(debut.slice(0, 4)); const mois = Number(debut.slice(5, 7)) - 1;
      liste.push({ i, court: MOIS_COURTS[mois], nom: `${MOIS_LONGS[mois]} ${annee}`, sous: mois === 0 || i === 0 ? String(annee) : '', debut, fin });
    } else {
      const debut = plusJours(p.debut, 7 * i); const d = jourUtc(debut);
      liste.push({ i, court: `S${numeroSemaine(debut)}`, nom: `semaine du ${jourLisible(debut)}`, sous: `${d.getUTCDate()} ${MOIS_COURTS[d.getUTCMonth()].toLowerCase()}`, debut, fin: plusJours(debut, 7) });
    }
  }
  return liste;
}

// ---------- Lire ----------

const texte = (v, max) => String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
function trouver(brain, id) {
  const p = lireTable(brain, TABLE).find((x) => x.id === String(id || ''));
  if (!p) erreur('Ce planning n\'existe pas (ou plus).');
  return { ...p, cycles: Array.isArray(p.cycles) ? p.cycles : [] };
}
const poses = (p) => ((p.google && Array.isArray(p.google.elements)) ? p.google.elements : []);
function resume(p) {
  const cols = colonnes(p);
  return { id: p.id, nom: p.nom, pas: p.pas, debut: p.debut, longueur: p.longueur, statut: p.statut, domaine: p.domaine || '', cycles: (p.cycles || []).length,
    du: cols[0].debut, au: cols[cols.length - 1].fin, dans_google: poses(p).length, maj: p.maj || '' };
}
export function listerPlannings(brain) {
  return lireTable(brain, TABLE).map((p) => resume({ ...p, cycles: Array.isArray(p.cycles) ? p.cycles : [] })).sort((a, b) => String(b.maj).localeCompare(String(a.maj)) || b.id.localeCompare(a.id));
}
/** Un planning complet, avec ses colonnes calculées. Rien de Google n'en sort, sauf le nom de l'agenda et le nombre de repères posés. */
export function lirePlanning(brain, id) {
  const p = trouver(brain, id);
  const g = p.google || null;
  return { ...resume(p), valide_le: p.valide_le || '', colonnes: colonnes(p), cycles: p.cycles,
    google: g ? { compte: g.compte, agenda: g.agenda, agenda_nom: g.agenda_nom || '', envoye_le: g.envoye_le || '', elements: poses(p).length } : null,
    couleurs: COULEURS, a_envoyer: elementsGoogle(p).length };
}

// ---------- Écrire (toujours sur un brouillon) ----------

function enregistrer(brain, p, changement) {
  modifier(brain, TABLE, p.id, changement);
  return lirePlanning(brain, p.id);
}
function brouillon(p) {
  if (p.statut === 'valide') erreur('Ce planning est validé : repasse-le en brouillon pour le modifier.');
}
const EXEMPLE = [
  ['Saison commerciale', 'quand tes clients achètent', '#f97316', { 0: 'Fort', 1: 'Fort', 2: 'Fort', 3: '-Creux', 4: '-Creux', 5: '-Creux', 6: '-Creux', 7: 'Fort', 8: 'Fort', 9: 'Fort', 10: '-Été', 11: '-Été' }],
  ['Challenge 5 jours', 'les deux plus gros pics', '#8b5cf6', { 0: '5 j', 7: '5 j' }],
  ['Challenge 3 jours', 'la relance du pic', '#ec4899', { 1: '3 j', 8: '3 j' }],
  ['Webinaire', 'le fil continu', '#3b82f6', Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, 'Web.']))],
  ['Événement phare', 'le grand rendez-vous de l\'année', '#10b981', { 0: 'Lancement', 1: 'Inscriptions', 2: 'Inscriptions', 3: 'Date limite', 4: '-Préparation', 5: '-Préparation', 6: '-Clôture' }],
];
/**
 * Crée un planning. `pas` : « jour », « semaine », « mois » ou « annee ». `debut` : le jour, un jour de la première semaine, le mois (AAAA-MM) ou l'année (AAAA).
 * `exemple` : part d'une année type (saison commerciale, challenges, webinaire mensuel, événement phare), à adapter.
 */
export function creerPlanning(brain, { nom, pas = 'mois', debut, longueur, domaine = '', exemple = false } = {}) {
  if (!PAS.includes(pas)) erreur('Un planning se découpe par jour, par semaine, par mois ou par année.');
  const titre = texte(nom, 80);
  if (!titre) erreur('Donne un nom à ton planning.');
  const depart = lireDebut(pas, debut);
  const n = lireLongueur(pas, exemple && pas === 'mois' ? 12 : longueur);
  const cycles = exemple && pas === 'mois'
    ? EXEMPLE.map(([c, detail, couleur, cases], i) => ({ id: `c${i + 1}`, nom: c, detail, couleur, forme: 'bandeau', cases: Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.startsWith('-') ? { t: v.slice(1), d: true } : { t: v }])) }))
    : [];
  const r = ajouter(brain, TABLE, { nom: titre, pas, debut: depart, longueur: n, statut: 'brouillon', ...(texte(domaine, 80) ? { domaine: texte(domaine, 80).replace(/[^\w-]/g, '') } : {}), cycles });
  return lirePlanning(brain, r.ajoutees[0].id);
}
/** Change le nom, le départ ou la longueur. Les cases gardent leur rang : décaler le départ décale tout le planning. */
export function reglerPlanning(brain, id, { nom, debut, longueur } = {}) {
  const p = trouver(brain, id); const c = {};
  if (nom !== undefined) { const t = texte(nom, 80); if (!t) erreur('Le nom ne peut pas être vide.'); c.nom = t; }
  if (debut !== undefined || longueur !== undefined) {
    brouillon(p);
    if (debut !== undefined) c.debut = lireDebut(p.pas, debut);
    if (longueur !== undefined) {
      c.longueur = lireLongueur(p.pas, longueur);
      // Raccourcir ne jette rien en silence : les cases au-delà de la fin doivent être vidées d'abord.
      const perdues = p.cycles.some((x) => Object.keys(x.cases || {}).some((k) => Number(k) >= c.longueur));
      if (perdues) erreur('Des cases sont remplies au-delà de cette longueur : vide-les d\'abord.');
    }
  }
  if (!Object.keys(c).length) erreur('Rien à changer.');
  return enregistrer(brain, p, c);
}
function lireCouleur(v, defaut) { return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v).toLowerCase() : defaut; }

export function ajouterCycle(brain, id, { nom, detail = '', couleur } = {}) {
  const p = trouver(brain, id); brouillon(p);
  const titre = texte(nom, 60);
  if (!titre) erreur('Donne un nom au cycle (par exemple « Lancement de la formation »).');
  if (p.cycles.length >= CYCLES_MAX) erreur(`Pas plus de ${CYCLES_MAX} cycles par planning.`);
  const numero = p.cycles.reduce((m, c) => Math.max(m, Number(String(c.id).slice(1)) || 0), 0) + 1;
  const cycle = { id: `c${numero}`, nom: titre, detail: texte(detail, 120), couleur: lireCouleur(couleur, COULEURS[p.cycles.length % COULEURS.length]), forme: 'bandeau', cases: {} };
  return enregistrer(brain, p, { cycles: [...p.cycles, cycle] });
}
/**
 * Change un cycle : nom, détail, couleur, place dans la grille (`rang`, à partir de 0).
 * `forme` dit comment il part dans Google : « bandeau » (toute la période), « repere » (le premier jour de chaque case) ou « non ».
 * La forme se règle aussi sur un planning validé : elle ne change pas la grille.
 */
export function modifierCycle(brain, id, cycleId, { nom, detail, couleur, forme, rang } = {}) {
  const p = trouver(brain, id);
  const i = p.cycles.findIndex((c) => c.id === String(cycleId || ''));
  if (i < 0) erreur('Ce cycle n\'existe pas (ou plus).');
  const c = { ...p.cycles[i] };
  if (forme !== undefined) { if (!FORMES.includes(forme)) erreur('Forme inconnue : choisis « bandeau », « repere » ou « non ».'); c.forme = forme; }
  if (nom !== undefined || detail !== undefined || couleur !== undefined || rang !== undefined) brouillon(p);
  if (nom !== undefined) { const t = texte(nom, 60); if (!t) erreur('Le nom du cycle ne peut pas être vide.'); c.nom = t; }
  if (detail !== undefined) c.detail = texte(detail, 120);
  if (couleur !== undefined) c.couleur = lireCouleur(couleur, c.couleur);
  const cycles = [...p.cycles]; cycles[i] = c;
  if (rang !== undefined) {
    const r = Number(rang);
    if (!Number.isInteger(r) || r < 0 || r >= cycles.length) erreur('Place invalide.');
    cycles.splice(i, 1); cycles.splice(r, 0, c);
  }
  return enregistrer(brain, p, { cycles });
}
export function retirerCycle(brain, id, cycleId) {
  const p = trouver(brain, id); brouillon(p);
  if (!p.cycles.some((c) => c.id === String(cycleId || ''))) erreur('Ce cycle n\'existe pas (ou plus).');
  return enregistrer(brain, p, { cycles: p.cycles.filter((c) => c.id !== cycleId) });
}
/**
 * Remplit une case : un mot court (« Fort », « 5 j », « Inscriptions »…). Un texte vide vide la case.
 * `retrait` : une case en retrait est une période creuse, affichée en demi-teinte et jamais envoyée dans l'agenda.
 */
export function poserCase(brain, id, cycleId, colonne, { texte: mot = '', retrait = false } = {}) {
  const p = trouver(brain, id); brouillon(p);
  const i = p.cycles.findIndex((c) => c.id === String(cycleId || ''));
  if (i < 0) erreur('Ce cycle n\'existe pas (ou plus).');
  const col = Number(colonne);
  if (!Number.isInteger(col) || col < 0 || col >= p.longueur) erreur('Cette case est hors du planning.');
  const t = texte(mot, 24);
  const cases = { ...(p.cycles[i].cases || {}) };
  if (t) cases[col] = retrait ? { t, d: true } : { t }; else delete cases[col];
  const cycles = [...p.cycles]; cycles[i] = { ...cycles[i], cases };
  return enregistrer(brain, p, { cycles });
}

/** Valider : la personne dit « c'est mon planning ». La grille est figée, et l'envoi vers Google devient possible. */
export function validerPlanning(brain, id) {
  const p = trouver(brain, id);
  if (p.statut === 'valide') return lirePlanning(brain, id);
  if (!p.cycles.some((c) => Object.keys(c.cases || {}).length)) erreur('Ce planning est vide : remplis au moins une case avant de le valider.');
  return enregistrer(brain, p, { statut: 'valide', valide_le: dateLocale() });
}
export function rouvrirPlanning(brain, id) {
  const p = trouver(brain, id);
  return enregistrer(brain, p, { statut: 'brouillon', valide_le: null });
}
/** Retire un planning (il part dans la corbeille du tableau). Refusé tant que des repères à lui sont dans Google. */
export function retirerPlanning(brain, id) {
  const p = trouver(brain, id);
  if (poses(p).length) erreur('Ce planning a des repères dans Google Agenda : retire-les d\'abord (bouton « Retirer de Google Agenda »).');
  retirer(brain, TABLE, p.id);
  return { retire: p.id };
}

// ---------- Vers Google Agenda ----------

/**
 * Ce qu'un planning donnerait dans un agenda : une liste de repères « toute la journée ».
 * - « bandeau » : les cases voisines qui portent le même mot deviennent un seul repère, du premier au dernier jour ;
 * - « repere » : chaque case donne un repère d'une journée, le premier jour de sa période ;
 * - les cases en retrait et les cycles réglés sur « non » ne donnent rien.
 */
export function elementsGoogle(p) {
  const cols = colonnes(p); const liste = [];
  for (const c of p.cycles || []) {
    const forme = FORMES.includes(c.forme) ? c.forme : 'bandeau';
    if (forme === 'non') continue;
    const nomTitre = (mot) => (mot.toLowerCase() === c.nom.toLowerCase() ? c.nom : `${c.nom} · ${mot}`);
    const note = [c.detail, `Planning stratégique « ${p.nom} » (Brain OS)`].filter(Boolean).join('\n');
    let courant = null;
    const fermer = () => { if (courant) { liste.push(courant); courant = null; } };
    for (const col of cols) {
      const k = (c.cases || {})[col.i];
      if (!k || !k.t || k.d) { fermer(); continue; }
      if (forme === 'repere') { liste.push({ cycle: c.id, cycle_nom: c.nom, titre: nomTitre(k.t), debut: col.debut, fin: plusJours(col.debut, 1), description: note }); continue; }
      if (courant && courant.mot === k.t.toLowerCase()) { courant.fin = col.fin; continue; }
      fermer();
      courant = { cycle: c.id, cycle_nom: c.nom, titre: nomTitre(k.t), debut: col.debut, fin: col.fin, description: note, mot: k.t.toLowerCase() };
    }
    fermer();
  }
  return liste.map(({ mot, ...e }) => ({ ...e, signature: crypto.createHash('sha256').update([e.cycle, e.titre, e.debut, e.fin].join('|')).digest('hex').slice(0, 20) }));
}

function choisirAgenda(p, compte, agenda) {
  const possibles = agendasModifiables();
  const g = p.google && poses(p).length ? p.google : null;
  // Une fois des repères posés, on reste dans le même agenda : sinon le planning s'éparpille.
  const voulu = g ? { compte: g.compte, id: g.agenda } : { compte: String(compte || ''), id: String(agenda || '') };
  const choisi = possibles.find((x) => x.compte === voulu.compte && x.id === voulu.id) || (!g && !voulu.id ? (possibles.find((x) => x.principal) || possibles[0]) : null) || null;
  return { possibles, choisi, fige: Boolean(g) };
}
/**
 * L'aperçu avant l'envoi : ce qui sera créé, ce qui sera retiré, ce qui est déjà en place. Ne touche à rien.
 * `empreinte` résume cet aperçu : l'envoi la redemande, pour ne jamais faire autre chose que ce qui a été montré.
 */
export function apercuEnvoi(brain, id, { compte = '', agenda = '' } = {}) {
  const p = trouver(brain, id);
  const { possibles, choisi, fige } = choisirAgenda(p, compte, agenda);
  const voulus = elementsGoogle(p); const deja = poses(p);
  const a_creer = voulus.filter((e) => !deja.some((d) => d.signature === e.signature));
  const a_retirer = deja.filter((d) => !voulus.some((e) => e.signature === d.signature));
  const en_place = deja.filter((d) => voulus.some((e) => e.signature === d.signature));
  const empreinte = crypto.createHash('sha256').update(JSON.stringify([p.id, choisi && choisi.compte, choisi && choisi.id, a_creer.map((e) => e.signature), a_retirer.map((e) => e.id)])).digest('hex').slice(0, 24);
  const montrer = (e) => ({ titre: e.titre, debut: e.debut, dernier: plusJours(e.fin, -1), jours: Math.round((jourUtc(e.fin) - jourUtc(e.debut)) / 86400000), cycle: e.cycle });
  return { id: p.id, nom: p.nom, statut: p.statut, agendas: possibles, agenda: choisi, agenda_fige: fige,
    cycles: p.cycles.map((c) => ({ id: c.id, nom: c.nom, couleur: c.couleur, forme: FORMES.includes(c.forme) ? c.forme : 'bandeau' })),
    a_creer: a_creer.map(montrer), a_retirer: a_retirer.map(montrer), en_place: en_place.length, empreinte };
}
/**
 * Envoie un planning validé dans Google Agenda : crée ce qui manque, retire ce qui n'est plus dans le planning.
 * Toujours d'un clic de la personne, avec l'empreinte de l'aperçu qu'elle vient de voir.
 * Si Google lâche en route, ce qui est déjà posé est retenu : recommencer reprend où ça s'est arrêté, sans doublon.
 */
export async function envoyerPlanning(brain, id, { compte = '', agenda = '', empreinte = '' } = {}) {
  envoiPermis('Un planning part dans Google Agenda');
  const p = trouver(brain, id);
  if (p.statut !== 'valide') erreur('Valide d\'abord ton planning : un brouillon ne part pas dans l\'agenda.');
  const apercu = apercuEnvoi(brain, id, { compte, agenda });
  if (!apercu.agenda) erreur('Choisis l\'agenda Google où poser ton planning (relie d\'abord ton compte dans l\'espace Agenda).');
  if (!empreinte || empreinte !== apercu.empreinte) erreur('Le planning a changé depuis l\'aperçu : regarde de nouveau ce qui va partir, puis confirme.');
  const { compte: email, id: calendrier, nom } = apercu.agenda;
  const voulus = elementsGoogle(p);
  let elements = [...poses(p)]; let crees = 0; let retires = 0; let panne = null;
  const noter = () => modifier(brain, TABLE, p.id, { google: { compte: email, agenda: calendrier, agenda_nom: nom, envoye_le: dateLocale(), elements } });
  try {
    for (const d of poses(p).filter((x) => !voulus.some((e) => e.signature === x.signature))) {
      await retirerRepere(email, calendrier, d.id);
      elements = elements.filter((x) => x !== d); retires += 1; noter();
    }
    for (const e of voulus.filter((x) => !elements.some((d) => d.signature === x.signature))) {
      const r = await poserRepere(email, calendrier, { titre: e.titre, debut: e.debut, fin: e.fin, description: e.description, planning: p.id, cle: e.signature });
      elements.push({ signature: e.signature, id: r.cree, titre: e.titre, debut: e.debut, fin: e.fin, cycle: e.cycle }); crees += 1; noter();
    }
  } catch (e) { panne = e.message; }
  if (!crees && !retires && !panne) noter();
  try { await synchroniserAgenda(email); } catch { /* la copie locale se rattrapera à la prochaine synchronisation */ }
  return { ...lirePlanning(brain, p.id), crees, retires, agenda_nom: nom, ...(panne ? { panne: `Google s'est arrêté en route : ${panne} Ce qui est posé est retenu : relance l'envoi pour finir.` } : {}) };
}
/** Retire de Google Agenda tous les repères posés par ce planning (et seulement ceux-là). Le planning, lui, reste. */
export async function retirerDeGoogle(brain, id) {
  envoiPermis('Un planning se retire de Google Agenda');
  const p = trouver(brain, id);
  const g = p.google;
  if (!g || !poses(p).length) erreur('Ce planning n\'a rien dans Google Agenda.');
  let elements = [...poses(p)]; let retires = 0; let panne = null;
  try {
    for (const d of poses(p)) {
      await retirerRepere(g.compte, g.agenda, d.id);
      elements = elements.filter((x) => x !== d); retires += 1;
      modifier(brain, TABLE, p.id, { google: elements.length ? { ...g, elements } : null });
    }
  } catch (e) { panne = e.message; }
  try { await synchroniserAgenda(g.compte); } catch { /* idem */ }
  return { ...lirePlanning(brain, p.id), retires, ...(panne ? { panne: `Google s'est arrêté en route : ${panne} Relance pour finir.` } : {}) };
}
