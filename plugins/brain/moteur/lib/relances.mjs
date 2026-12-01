// Brain OS — les relances préparées.
//
// L'idée vient de Nod (n8n, Apache-2.0) : l'assistant ne dérange pas pour dire « regarde ça ». Il prépare d'abord le
// travail en privé (un brouillon, un point, une réponse prête), puis il signale une seule fois : ce qui a changé,
// ce qui est prêt, et une question courte. Une même affaire n'est jamais signalée deux fois, sauf si elle change.
// La personne répond avec ses mots : montre, envoie, rappelle-moi ce soir, c'est fait, pas intéressé.
import fs from 'node:fs';
import path from 'node:path';
import { dateLocale, ecrire, erreur, etat, existe, lire, sauverEtat, slug } from './base.mjs';
import { ajouter, lireTable, modifier } from './donnees.mjs';

const TABLE = 'relances';
const OUVERTES = ['preparee', 'signalee', 'reportee'];
const DOSSIER = '04_espace-de-travail/preparations';
const court = (v, n) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, n) : '');
const canal = () => (!process.env.BRAIN_OS_AUTOMATIQUE ? 'session' : (['telephone', 'interface'].includes(process.env.BRAIN_OS_CANAL) ? process.env.BRAIN_OS_CANAL : 'routine'));
const fichierBrouillon = (brain, id) => path.join(brain, DOSSIER, `${id}.md`);

function ecrireBrouillon(brain, r, texte, incertain) {
  const corps = `---\ntype: preparation\nrelance: ${r.id}\ntitre: ${JSON.stringify(r.titre)}\nmaj: ${dateLocale()}\n---\n\n${String(texte).trim()}\n${incertain ? `\n## Ce que je n'ai pas pu vérifier\n\n${incertain}\n` : ''}`;
  ecrire(fichierBrouillon(brain, r.id), corps, { ecraser: true });
}

export function enPause(brain) { return Boolean((etat(brain).preparation || {}).pause); }
export function regler(brain, { pause }) {
  if (canal() === 'routine') erreur('Seule la personne peut mettre les relances en pause ou les reprendre.');
  const e = etat(brain);
  e.preparation = { ...(e.preparation || {}), pause: Boolean(pause), depuis: dateLocale() };
  sauverEtat(brain, e);
  return { pause: Boolean(pause) };
}

// Enregistre un travail préparé. Une affaire = une clé stable : un signal qui se répète n'ouvre pas une deuxième affaire.
export function preparer(brain, o) {
  const cle = slug(o.cle || '');
  if (!o.cle || cle === 'sans-nom') erreur('Il manque --cle : un nom court et stable pour cette affaire (par exemple « avoir-juniper-480 »), le même à chaque passage.');
  const titre = court(o.titre, 120); const constat = court(o.constat, 400);
  if (!titre || !constat) erreur('Il faut --titre et --constat (ce qui a changé et ce qui est prêt, en une ou deux phrases).');
  if (canal() === 'routine' && enPause(brain)) return { ignoree: true, raison: 'Les relances sont en pause : rien n\'est préparé tant que la personne ne les a pas reprises.' };
  const question = court(o.question, 160); const incertain = court(o.incertain, 400); const change = court(o.change, 300);
  const existante = lireTable(brain, TABLE).find((r) => r.cle === cle);
  // Un champ non fourni garde sa valeur d'avant : une mise à jour n'efface pas la question déjà posée.
  const champs = { titre, constat, ...(question ? { question } : {}), ...(incertain ? { incertain } : {}), ...(o.domaine ? { domaine: court(o.domaine, 80) } : {}), ...(o.source ? { source: court(o.source, 160) } : {}), ...(o.echeance ? { echeance: court(o.echeance, 20) } : {}) };

  if (existante && !OUVERTES.includes(existante.statut) && !change) {
    return { ignoree: true, id: existante.id, raison: `Cette affaire est close (${existante.statut === 'ecartee' ? 'la personne n\'en veut pas' : 'elle est réglée'}). Elle ne revient que si quelque chose change vraiment : dans ce cas, dis-le avec --change.` };
  }
  let relance; let nouvelle = false; let resignalee = false;
  if (!existante) {
    relance = ajouter(brain, TABLE, { cle, question: '', incertain: '', ...champs, statut: 'preparee', origine: canal() }).ajoutees[0];
    nouvelle = true;
  } else {
    // Même affaire : on met le travail à jour sans la signaler de nouveau, sauf vrai changement.
    resignalee = Boolean(change) && existante.statut !== 'preparee';
    relance = modifier(brain, TABLE, existante.id, { ...champs, ...(change ? { statut: 'preparee', changement: change, rappel: '' } : {}) });
  }
  if (typeof o.brouillon === 'string' && o.brouillon.trim()) {
    ecrireBrouillon(brain, relance, o.brouillon, relance.incertain || '');
    modifier(brain, TABLE, relance.id, { brouillon: `${DOSSIER}/${relance.id}.md` });
  }
  return { id: relance.id, nouvelle, mise_a_jour: !nouvelle, sera_signalee: nouvelle || resignalee };
}

function trouver(brain, id) {
  const lignes = lireTable(brain, TABLE);
  if (id) {
    const r = lignes.find((x) => x.id === id || x.cle === slug(id));
    if (!r) erreur(`Aucune relance ne porte ce numéro : ${id}.`);
    return r;
  }
  // Sans numéro : la dernière relance signalée encore ouverte (« montre-moi », « c'est fait »…).
  const r = lignes.filter((x) => OUVERTES.includes(x.statut)).sort((a, b) => String(b.signalee_le || b.cree).localeCompare(String(a.signalee_le || a.cree)))[0];
  if (!r) erreur('Aucune relance n\'est ouverte.');
  return r;
}
function rappelLe(jusqua, maintenant = new Date()) {
  const d = new Date(maintenant);
  const a = (h, m = 0) => { d.setHours(h, m, 0, 0); return d; };
  const v = slug(String(jusqua || 'demain'));
  if (v === 'ce-soir') { if (maintenant.getHours() >= 18) d.setTime(maintenant.getTime() + 3 * 3600000); else a(18, 30); return d; }
  if (v === 'demain') { d.setDate(d.getDate() + 1); return a(9); }
  if (v === 'semaine' || v === 'la-semaine-prochaine' || v === 'lundi') { d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return a(9); }
  const m = /^(\d+)\s*(h|heures?|j|jours?)$/.exec(String(jusqua).trim());
  if (m) { d.setTime(maintenant.getTime() + Number(m[1]) * (m[2].startsWith('h') ? 3600000 : 86400000)); return d; }
  const date = new Date(String(jusqua).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) erreur('Je n\'ai pas compris quand la rappeler. Écris : ce-soir, demain, semaine, 3h, 2j, ou une date comme 2026-12-05 09:00.');
  return date;
}

// La réponse de la personne à une relance. Seuls ses propres mots ferment, écartent ou reportent une relance.
export function repondre(brain, id, reponse, { jusqua, maintenant = new Date() } = {}) {
  if (canal() === 'routine') erreur('Seule la personne peut répondre à une relance : une routine ne peut ni la fermer, ni l\'écarter, ni la reporter.');
  const r = trouver(brain, id);
  const v = slug(String(reponse || ''));
  if (v === 'montrer') {
    const f = fichierBrouillon(brain, r.id);
    modifier(brain, TABLE, r.id, { vue_le: dateLocale() });
    return { id: r.id, titre: r.titre, constat: r.constat, question: r.question || '', incertain: r.incertain || '', brouillon: existe(f) ? lire(f).replace(/^---[\s\S]*?---\s*/, '').trim() : '', rappel: 'Envoyer ce brouillon est une nouvelle demande : elle passe par le contrôle des actions, comme toute action sortante.' };
  }
  if (v === 'reporter') {
    const quand = rappelLe(jusqua, maintenant);
    modifier(brain, TABLE, r.id, { statut: 'reportee', rappel: quand.toISOString() });
    return { id: r.id, statut: 'reportee', rappel: quand.toISOString() };
  }
  if (v === 'faite' || v === 'ecartee') {
    modifier(brain, TABLE, r.id, { statut: v, close_le: dateLocale(), rappel: '' });
    return { id: r.id, statut: v };
  }
  if (v === 'utile' || v === 'pas-utile') {
    modifier(brain, TABLE, r.id, { avis: v });
    return { id: r.id, avis: v, note: 'L\'avis est gardé pour les prochains choix. La relance reste ouverte.' };
  }
  erreur('Réponses possibles : montrer, reporter (--jusqua ce-soir|demain|semaine|3h|date), faite, ecartee, utile, pas-utile.');
  return null;
}

export function lister(brain, { toutes = false } = {}) {
  const lignes = lireTable(brain, TABLE);
  const avis = lignes.filter((r) => r.avis);
  return {
    pause: enPause(brain),
    relances: lignes.filter((r) => toutes || OUVERTES.includes(r.statut)).sort((a, b) => String(b.maj).localeCompare(String(a.maj))),
    // De quoi doser les prochaines relances : ce qu'elle a trouvé utile ou non, et ce qu'elle a écarté.
    avis: { utile: avis.filter((r) => r.avis === 'utile').length, pas_utile: avis.filter((r) => r.avis === 'pas-utile').map((r) => r.titre).slice(-10), ecartees: lignes.filter((r) => r.statut === 'ecartee').map((r) => r.titre).slice(-10) },
  };
}

// Appelé à chaque battement des routines, sans IA : signale ce qui est prêt, une seule fois par affaire.
export function signaler(brain, { maintenant = new Date(), calme = false, notifier } = {}) {
  const lignes = lireTable(brain, TABLE);
  // Le ménage : le brouillon d'une relance close depuis plus de 30 jours est supprimé ; la ligne reste, pour qu'elle ne revienne pas.
  const limite = dateLocale(new Date(maintenant.getTime() - 30 * 86400000));
  for (const r of lignes) {
    if (!OUVERTES.includes(r.statut) && r.brouillon && r.close_le && r.close_le < limite) {
      fs.rmSync(fichierBrouillon(brain, r.id), { force: true });
      modifier(brain, TABLE, r.id, { brouillon: '' });
    }
  }
  if (enPause(brain) || calme) return { signalees: [], attente: lignes.filter((r) => r.statut === 'preparee').length };
  const dues = lignes.filter((r) => r.statut === 'preparee' || (r.statut === 'reportee' && r.rappel && new Date(r.rappel) <= maintenant))
    .sort((a, b) => String(a.cree).localeCompare(String(b.cree))).slice(0, 3);
  if (!dues.length) return { signalees: [] };
  const e = etat(brain);
  const premiere = !(e.preparation && e.preparation.annonce);
  const signalees = [];
  dues.forEach((r, i) => {
    let texte = `${r.changement ? `Du nouveau : ${r.changement} ` : ''}${r.constat}${r.question ? ` ${r.question}` : ''} [${r.id}]`;
    if (premiere && i === 0) texte += ' — Je te signalerai ce genre de chose quand ça compte. Dis « moins de relances » ou « mets les relances en pause » si c\'est trop.';
    if (notifier) notifier(r.titre, texte);
    modifier(brain, TABLE, r.id, { statut: 'signalee', signalee_le: maintenant.toISOString(), rappel: '', changement: '' });
    signalees.push(r.id);
  });
  if (premiere) { const f = etat(brain); f.preparation = { ...(f.preparation || {}), annonce: true }; sauverEtat(brain, f); }
  return { signalees };
}
