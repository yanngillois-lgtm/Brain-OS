// Brain OS — les anniversaires : ceux que Google Agenda montre (les contacts Google qui ont une date d'anniversaire),
// recopiés sur cet ordinateur pour 12 mois, et triés par prochaine date.
//
// Règles :
// - lecture seule : rien ne se crée, ne se modifie ni ne s'envoie dans Google ;
// - la copie vit dans le dossier privé, avec celle de l'agenda (aucun appel à Google à l'affichage) ;
// - Google Agenda ne donne pas l'année de naissance : l'âge ne s'affiche que si la personne a noté l'année elle-même
//   (tableau « anniversaires » du Brain). Rien ne s'invente ;
// - ce sont des données sur d'autres personnes : elles ne vont ni dans un journal, ni dans un message.
import { dateLocale, erreur } from './base.mjs';
import { ajouter, lireTable, modifier } from './donnees.mjs';

export const TABLE_ANNIVERSAIRES = 'anniversaires';
const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = { birthday: 'Anniversaire', anniversary: 'Anniversaire de mariage', custom: 'Date à fêter', other: 'Date à fêter', self: 'Ton anniversaire' };

/** Le prénom et nom de la personne, tirés du titre que Google donne (« Anniversaire de Claire », « Claire's birthday »…). */
export function nomAnniversaire(titre) {
  const t = texte(titre, 200);
  const n = t
    .replace(/^(joyeux\s+)?anniversaire\s+(de\s+|d['’]\s*)/i, '')
    .replace(/^(happy\s+)?birthday\s*[-–:]?\s*/i, '')
    .replace(/['’]s\s+birthday$/i, '')
    .replace(/\s*[-–:]\s*(anniversaire|birthday)$/i, '')
    .replace(/\s+\(anniversaire\)$/i, '')
    .trim();
  return n || t;
}

/** La clé stable d'une personne : son contact Google s'il est donné, sinon son nom. */
export const cleAnniversaire = (a) => (a.contact ? a.contact : `nom:${String(a.nom || '').toLowerCase()}`);

/**
 * Garde, parmi des événements Google, ceux qui sont des anniversaires (type « birthday »), un par personne :
 * la prochaine occurrence. Rend [{ nom, titre, date (AAAA-MM-JJ), type, contact, lien }].
 */
export function extraireAnniversaires(items = []) {
  const parCle = new Map();
  for (const e of items || []) {
    if (!e || e.status === 'cancelled' || e.eventType !== 'birthday' || !e.start) continue;
    const date = String(e.start.date || e.start.dateTime || '').slice(0, 10);
    if (!JOUR.test(date)) continue;
    const p = e.birthdayProperties || {};
    const contact = /^people\/[A-Za-z0-9_-]{1,80}$/.test(p.contact || '') ? p.contact : '';
    const titre = texte(e.summary, 200);
    const a = { nom: texte(nomAnniversaire(titre), 120) || '(sans nom)', titre, date, type: TYPES[p.type] ? p.type : 'birthday', type_nom: p.type === 'custom' && p.customTypeName ? texte(p.customTypeName, 60) : '', contact, lien: /^https:\/\//.test(e.htmlLink || '') ? e.htmlLink : '' };
    const cle = `${a.type}|${cleAnniversaire(a)}`;
    const deja = parCle.get(cle);
    if (!deja || a.date < deja.date) parCle.set(cle, a);
  }
  return [...parCle.values()].sort((x, y) => x.date.localeCompare(y.date));
}

const jourLocal = (iso) => new Date(`${iso}T00:00:00`);
const jourIso = (d) => d.toLocaleDateString('sv-SE');
/** La prochaine fois que tombe ce jour et ce mois, à partir d'aujourd'hui (un 29 février tombe le 28 les autres années). */
export function prochaineDate(date, maintenant = new Date()) {
  const [, m, j] = date.split('-').map(Number);
  const aujourdhui = new Date(maintenant); aujourdhui.setHours(0, 0, 0, 0);
  const pour = (an) => { const d = new Date(an, m - 1, j); return d.getMonth() === m - 1 ? d : new Date(an, m - 1, 28); };
  let d = pour(aujourdhui.getFullYear());
  if (d < aujourdhui) d = pour(aujourdhui.getFullYear() + 1);
  return d;
}

/**
 * La vue : chaque anniversaire avec sa prochaine date, le nombre de jours, et l'âge qu'aura la personne si son année
 * de naissance est notée dans le Brain. `annees` : les lignes du tableau « anniversaires ».
 */
export function listerAnniversaires(liste = [], { annees = [], recherche = '', maintenant = new Date() } = {}) {
  const parCle = new Map((annees || []).filter((x) => x && x.cle).map((x) => [x.cle, x]));
  const aujourdhui = new Date(maintenant); aujourdhui.setHours(0, 0, 0, 0);
  const mots = String(recherche || '').toLowerCase().trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const vus = new Set();
  const tous = [];
  for (const a of liste || []) {
    if (!a || !JOUR.test(a.date || '')) continue;
    const cle = cleAnniversaire(a);
    const unique = `${a.type || 'birthday'}|${cle}`;
    if (vus.has(unique)) continue;
    vus.add(unique);
    const d = prochaineDate(a.date, maintenant);
    const note = parCle.get(cle);
    const annee = note && Number.isInteger(note.annee) ? note.annee : null;
    const age = annee && (a.type || 'birthday') === 'birthday' ? d.getFullYear() - annee : null;
    tous.push({ cle, nom: a.nom, titre: a.titre || '', type: a.type || 'birthday', type_nom: a.type_nom || TYPES[a.type] || TYPES.birthday, contact: a.contact || '', lien: a.lien || '',
      date: jourIso(d), jours: Math.round((d - aujourdhui) / 86400000), annee, age: age !== null && age >= 0 && age < 130 ? age : null });
  }
  tous.sort((x, y) => x.jours - y.jours || x.nom.localeCompare(y.nom, 'fr'));
  const garde = mots.length ? tous.filter((x) => mots.every((m) => `${x.nom} ${x.titre}`.toLowerCase().includes(m))) : tous;
  return {
    anniversaires: garde,
    compte: { total: tous.length, aujourdhui: tous.filter((x) => x.jours === 0).length, semaine: tous.filter((x) => x.jours < 7).length, mois: tous.filter((x) => x.jours < 31).length },
  };
}

/** Note (ou efface, avec une année vide) l'année de naissance d'une personne, pour afficher son âge. Seulement dans le Brain. */
export function noterAnnee(brain, { cle, nom, annee } = {}) {
  const c = texte(cle, 200);
  if (!/^(people\/[A-Za-z0-9_-]{1,80}|nom:.{1,120})$/.test(c)) erreur('Quelle personne ? Sa clé est invalide.');
  const vide = annee === '' || annee === null || annee === undefined;
  const n = vide ? null : Number(annee);
  const max = new Date().getFullYear();
  if (!vide && !(Number.isInteger(n) && n >= 1900 && n <= max)) erreur(`Année de naissance invalide : écris une année entre 1900 et ${max}.`);
  const existante = lireTable(brain, TABLE_ANNIVERSAIRES).find((x) => x.cle === c);
  if (existante) return { annee: modifier(brain, TABLE_ANNIVERSAIRES, existante.id, { annee: n, nom: texte(nom, 120) || existante.nom }).annee ?? null };
  if (vide) return { annee: null };
  ajouter(brain, TABLE_ANNIVERSAIRES, { cle: c, nom: texte(nom, 120), annee: n, note_le: dateLocale() });
  return { annee: n };
}
