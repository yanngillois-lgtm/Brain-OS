// Brain OS — l'apparence de l'interface.
// Chacun habille son interface comme il veut : mode clair ou sombre, couleurs, nom de l'assistant, nom de chaque espace,
// espaces affichés ou non. Tout est gardé dans `00_systeme/interface.json` : l'apparence voyage avec le Brain.
// Rien d'autre ne change : renommer un espace ne touche ni aux dossiers, ni aux commandes, ni aux skills.
import fs from 'node:fs';
import path from 'node:path';
import { ecrireJson, erreur, lireJson } from './base.mjs';

/** Les espaces du menu, dans l'ordre, avec leur nom d'origine. La même liste vit dans l'interface (app.js). */
export const ESPACES = [
  ['aujourdhui', 'Aujourd\'hui'], ['agenda', 'Agenda'], ['reunions', 'Réunions'], ['anniversaires', 'Anniversaires'], ['strategie', 'Planning stratégique'], ['annee', 'Mon année'], ['objectif', 'Mon objectif'], ['planner', 'Planner'], ['vision', 'Tableau de vision'], ['contacts', 'Contacts'], ['webinaires', 'Webinaires'], ['mails', 'Mails'], ['dirigeant', 'Dirigeant'], ['parler', 'Parler'], ['idees', 'Idées'], ['taches', 'Tâches'], ['croissance', 'Croissance'], ['mediatheque', 'Médiathèque'], ['tunnels', 'Tunnels concurrents'], ['vues', 'Vues'],
  ['alertes', 'Alertes'], ['equipe', 'Équipe'], ['routines', 'Routines'], ['outils', 'Outils'], ['confiance', 'Confiance'],
  ['packs', 'Packs'], ['h24', '24 h sur 24'], ['maj', 'Mises à jour'], ['reglages', 'Réglages'],
  ['projets', 'Projets'], ['life', 'Life'], ['skools', 'Skools'], ['coaching', 'Coaching'],
  ['competences', 'Compétences'], ['missions', 'Missions'],
];
/** Les univers du menu du haut ; chacun a ses espaces dans le menu de gauche. « Système » s'ouvre par le rond des réglages. */
export const AXES = [['dashboard', 'Dashboard'], ['life', 'Life'], ['work', 'Work'], ['projects', 'Projects'], ['gestion', 'Gestion'], ['offers', 'Offers'], ['content', 'Content'], ['clients', 'Clients'], ['skools', 'Skools'], ['ideas', 'Ideas'], ['planning', 'Planning'], ['annee', 'Mon année'], ['coaching', 'Coaching'], ['assistant', 'Bras droit'], ['systeme', 'Système']];
export const MODES = ['sombre', 'clair', 'auto'];
/** Des jeux de couleurs tout prêts. « origine » est celui de Brain OS. */
export const PALETTES = [
  { id: 'origine', nom: 'Aurore', debut: '#f97316', milieu: '#ec4899', fin: '#9333ea' },
  { id: 'ocean', nom: 'Océan', debut: '#06b6d4', milieu: '#3b82f6', fin: '#6366f1' },
  { id: 'foret', nom: 'Forêt', debut: '#84cc16', milieu: '#10b981', fin: '#0d9488' },
  { id: 'soleil', nom: 'Soleil', debut: '#facc15', milieu: '#fb923c', fin: '#ef4444' },
  { id: 'lavande', nom: 'Lavande', debut: '#a78bfa', milieu: '#8b5cf6', fin: '#d946ef' },
  { id: 'ardoise', nom: 'Ardoise', debut: '#94a3b8', milieu: '#64748b', fin: '#475569' },
];
const COULEUR = /^#[0-9a-fA-F]{6}$/;
const TEINTES = ['debut', 'milieu', 'fin', 'fond', 'fond2', 'fond3', 'texte'];
/** Les espaces qu'on ne peut pas masquer : sans Réglages, on ne pourrait plus rien réafficher. */
export const TOUJOURS_LA = ['reglages'];
const LONGUEUR_NOM = 28;

const fichier = (brain) => path.join(brain, '00_systeme', 'interface.json');
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
/** Un nom saisi par la personne : une ligne de texte courte, sans balise ni caractère de commande. */
function nomPropre(v, quoi) {
  if (typeof v !== 'string') erreur(`${quoi} : il faut un texte.`);
  const t = v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > LONGUEUR_NOM) erreur(`${quoi} : ${LONGUEUR_NOM} caractères au plus.`);
  return t;
}
function nomsConnus(brut, connus) {
  const propres = {};
  for (const [id] of connus) { const v = objet(brut)[id]; if (typeof v === 'string' && v.trim()) propres[id] = v.trim().slice(0, LONGUEUR_NOM); }
  return propres;
}

/** L'apparence telle qu'elle est réglée, nettoyée : un fichier modifié à la main ne peut rien casser. */
export function lireApparence(brain) {
  const t = objet(lireJson(fichier(brain), {}));
  const couleurs = {};
  for (const k of TEINTES) if (COULEUR.test(objet(t.couleurs)[k] || '')) couleurs[k] = t.couleurs[k].toLowerCase();
  const noms = objet(t.noms);
  const ids = ESPACES.map(([id]) => id);
  const palette = PALETTES.find((p) => ['debut', 'milieu', 'fin'].every((k) => (couleurs[k] || PALETTES[0][k]) === p[k]));
  return {
    mode: MODES.includes(t.mode) ? t.mode : 'sombre',
    couleurs,
    palette: palette ? palette.id : 'perso',
    noms: {
      assistant: typeof noms.assistant === 'string' ? noms.assistant.trim().slice(0, LONGUEUR_NOM) : '',
      sous_titre: typeof noms.sous_titre === 'string' ? noms.sous_titre.trim().slice(0, LONGUEUR_NOM) : '',
      espaces: nomsConnus(noms.espaces, ESPACES),
      axes: nomsConnus(noms.axes, AXES),
    },
    masques: Array.isArray(t.masques) ? [...new Set(t.masques.filter((id) => ids.includes(id) && !TOUJOURS_LA.includes(id)))] : [],
    // Les pastilles chiffrées du menu : allumées d'origine ; on peut tout couper, ou couper espace par espace.
    pastilles: { actif: objet(t.pastilles).actif !== false, sans: Array.isArray(objet(t.pastilles).sans) ? [...new Set(t.pastilles.sans.filter((id) => ids.includes(id)))] : [] },
  };
}

/** Ce que l'interface reçoit : les réglages, plus les listes dont la page Réglages a besoin. */
export function apparence(brain) {
  return { ...lireApparence(brain), palettes: PALETTES, espaces: ESPACES.map(([id, nom]) => ({ id, nom })), axes: AXES.map(([id, nom]) => ({ id, nom })), toujours_la: TOUJOURS_LA, longueur_nom: LONGUEUR_NOM };
}

/**
 * Change une partie de l'apparence. Seul ce qui est donné change ; un nom vide revient au nom d'origine.
 * `changement` : { mode, palette, couleurs: {debut…}, noms: { assistant, sous_titre, espaces: {id: nom}, axes: {id: nom} }, masques: [id…], pastilles: { actif, sans: [id…] } }
 */
export function reglerApparence(brain, changement) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('L\'apparence se règle seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.');
  const ch = objet(changement);
  const brut = objet(lireJson(fichier(brain), {}));
  const actuel = lireApparence(brain);
  const suite = { ...brut, mode: actuel.mode, couleurs: { ...actuel.couleurs }, noms: { assistant: actuel.noms.assistant, sous_titre: actuel.noms.sous_titre, espaces: { ...actuel.noms.espaces }, axes: { ...actuel.noms.axes } }, masques: [...actuel.masques], pastilles: { actif: actuel.pastilles.actif, sans: [...actuel.pastilles.sans] } };

  if (ch.mode !== undefined) { if (!MODES.includes(ch.mode)) erreur(`Mode inconnu : « ${ch.mode} ». Choisis ${MODES.join(', ')}.`); suite.mode = ch.mode; }
  if (ch.palette !== undefined) {
    const p = PALETTES.find((x) => x.id === ch.palette);
    if (!p) erreur(`Jeu de couleurs inconnu : « ${ch.palette} ».`);
    for (const k of ['debut', 'milieu', 'fin']) { if (p.id === 'origine') delete suite.couleurs[k]; else suite.couleurs[k] = p[k]; }
  }
  if (ch.couleurs !== undefined) {
    for (const [k, v] of Object.entries(objet(ch.couleurs))) {
      if (!TEINTES.includes(k)) erreur(`Couleur inconnue : « ${k} ».`);
      if (v === '' || v === null) { delete suite.couleurs[k]; continue; }
      if (!COULEUR.test(String(v))) erreur(`La couleur « ${k} » doit s'écrire comme #a1b2c3.`);
      suite.couleurs[k] = String(v).toLowerCase();
    }
  }
  if (ch.noms !== undefined) {
    const n = objet(ch.noms);
    if (n.assistant !== undefined) suite.noms.assistant = nomPropre(n.assistant, 'Le nom de l\'assistant');
    if (n.sous_titre !== undefined) suite.noms.sous_titre = nomPropre(n.sous_titre, 'La ligne sous le nom');
    for (const [cle, connus, quoi] of [['espaces', ESPACES, 'espace'], ['axes', AXES, 'axe']]) {
      for (const [id, v] of Object.entries(objet(n[cle]))) {
        const origine = connus.find((x) => x[0] === id);
        if (!origine) erreur(`Je ne connais pas l'${quoi} « ${id} ».`);
        const nom = nomPropre(v, `Le nom de « ${origine[1]} »`);
        if (!nom || nom === origine[1]) delete suite.noms[cle][id]; else suite.noms[cle][id] = nom;
      }
    }
  }
  if (ch.masques !== undefined) {
    if (!Array.isArray(ch.masques)) erreur('Les espaces masqués se donnent en liste.');
    const ids = ESPACES.map(([id]) => id);
    for (const id of ch.masques) {
      if (!ids.includes(id)) erreur(`Je ne connais pas l'espace « ${id} ».`);
      if (TOUJOURS_LA.includes(id)) erreur('L\'espace Réglages reste toujours affiché : c\'est lui qui permet de tout réafficher.');
    }
    suite.masques = [...new Set(ch.masques)];
  }
  if (ch.pastilles !== undefined) {
    const p = objet(ch.pastilles);
    if (p.actif !== undefined) { if (typeof p.actif !== 'boolean') erreur('Les pastilles s\'allument ou se coupent : oui ou non.'); suite.pastilles.actif = p.actif; }
    if (p.sans !== undefined) {
      if (!Array.isArray(p.sans)) erreur('Les espaces sans pastille se donnent en liste.');
      const ids = ESPACES.map(([id]) => id);
      for (const id of p.sans) if (!ids.includes(id)) erreur(`Je ne connais pas l'espace « ${id} ».`);
      suite.pastilles.sans = [...new Set(p.sans)];
    }
  }
  // Le fichier reste court : on n'écrit que ce qui s'écarte de l'origine.
  for (const cle of ['assistant', 'sous_titre']) if (!suite.noms[cle]) delete suite.noms[cle];
  for (const cle of ['espaces', 'axes']) if (!Object.keys(suite.noms[cle]).length) delete suite.noms[cle];
  for (const cle of ['couleurs', 'noms']) if (!Object.keys(suite[cle]).length) delete suite[cle];
  if (!suite.masques.length) delete suite.masques;
  if (suite.pastilles.actif) delete suite.pastilles.actif;
  if (!suite.pastilles.sans.length) delete suite.pastilles.sans;
  if (!Object.keys(suite.pastilles).length) delete suite.pastilles;
  if (suite.mode === 'sombre') delete suite.mode;
  ecrireJson(fichier(brain), suite);
  return apparence(brain);
}

/** Revient à l'apparence d'origine. L'ancienne est gardée à côté (`interface.avant.json`) : rien n'est perdu. */
export function remettreApparence(brain) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('L\'apparence se règle seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.');
  const f = fichier(brain);
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(path.dirname(f), 'interface.avant.json'));
  const brut = objet(lireJson(f, {}));
  for (const cle of ['mode', 'couleurs', 'noms', 'masques', 'pastilles']) delete brut[cle];
  ecrireJson(f, brut);
  return apparence(brain);
}
