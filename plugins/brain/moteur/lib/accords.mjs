// Brain OS — la file des accords : les actions qui sortent (envoyer, publier, payer, supprimer) préparées sans la personne,
// et qui attendent son oui.
//
// Deux façons d'arriver dans la file :
// - une routine (ou un agent lancé seul) tente l'action : le contrôle des actions la refuse, et la range ici au lieu de la perdre ;
// - un agent la propose lui-même (`accords proposer`, outil MCP `proposer_action`) avec ce qu'il veut faire et pourquoi.
// La personne répond oui ou non, dans l'interface (page Confiance) ou dans une session où elle est là.
// Un oui laisse passer **exactement cette action, une seule fois** : même outil, mêmes paramètres (empreinte), dans les
// 48 heures. Un paiement approuvé demande encore une confirmation au moment de partir, et ne part jamais tout seul.
// Ni l'assistant ni une routine ne peuvent répondre à sa place : le contrôle des actions traite toute réponse à la file
// comme un changement de règles.
import path from 'node:path';
import { avecVerrou, dateLocale, ecrireEntier, erreur, existe, lire } from './base.mjs';
import { classer, empreinte } from './garde.mjs';

export const FICHIER_ACCORDS = '04_espace-de-travail/accords.json';
export const STATUTS_ACCORD = ['en-attente', 'approuve', 'refuse', 'utilise', 'expire'];
const SORTANTES = new Set(['envoyer', 'publier', 'payer', 'supprimer']);
const ATTENTE_MAX = 7 * 86400000; // une demande sans réponse depuis 7 jours n'est plus d'actualité
const VALIDITE_OUI = 48 * 3600000; // un oui sert dans les 48 heures, pas des mois plus tard
const GARDES = 300; // les réponses les plus anciennes au-delà de ce nombre sont oubliées (le journal des actions garde la trace)
const TAILLE_ENTREE = 64 * 1024;

const fichier = (brain) => path.join(brain, FICHIER_ACCORDS);
function lireTout(brain) {
  const f = fichier(brain);
  if (!existe(f)) return [];
  try { const x = JSON.parse(lire(f)); return Array.isArray(x.accords) ? x.accords : []; } catch { return []; }
}
function ecrireTout(brain, liste) {
  const ouverts = liste.filter((a) => ['en-attente', 'approuve'].includes(a.statut));
  const fermes = liste.filter((a) => !['en-attente', 'approuve'].includes(a.statut)).slice(-GARDES);
  const tout = [...liste.filter((a) => ouverts.includes(a) || fermes.includes(a))];
  ecrireEntier(fichier(brain), `${JSON.stringify({ accords: tout }, null, 2)}\n`);
}
// Les délais passent sans que personne ne réécrive le fichier : on les applique à la lecture.
function aJour(a, maintenant = Date.now()) {
  if (a.statut === 'en-attente' && maintenant - new Date(a.cree).getTime() > ATTENTE_MAX) return { ...a, statut: 'expire', expire: 'sans réponse depuis 7 jours' };
  if (a.statut === 'approuve' && maintenant - new Date(a.decide).getTime() > VALIDITE_OUI) return { ...a, statut: 'expire', expire: 'oui pas utilisé dans les 48 heures' };
  return a;
}
function prochainId(liste) {
  const max = liste.reduce((m, a) => Math.max(m, Number(String(a.id || '').split('-')[1]) || 0), 0);
  return `a-${String(max + 1).padStart(4, '0')}`;
}
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Range une action sortante dans la file. Une action identique déjà en attente (ou approuvée) n'est pas doublée. */
export function mettreEnFile(brain, { outil, entree = {}, pourquoi = '', mission = '', origine = 'routine' }) {
  const nom = texte(outil, 160);
  if (!nom) erreur('Il faut l\'outil de l\'action (par exemple mcp__Gmail__send_message).');
  const e = entree && typeof entree === 'object' && !Array.isArray(entree) ? entree : erreur('Les paramètres de l\'action doivent être un objet JSON.');
  if (Buffer.byteLength(JSON.stringify(e)) > TAILLE_ENTREE) erreur('Les paramètres de l\'action dépassent 64 Ko : mets le contenu lourd dans un fichier de la mission.');
  const c = classer(nom, e);
  if (!c || !SORTANTES.has(c.action)) erreur(`Cette action (${c ? c.action : 'hors des applications'}) ne demande pas d'accord : seules envoyer, publier, payer et supprimer passent par la file.`);
  const marque = empreinte(nom, e);
  return avecVerrou(fichier(brain), () => {
    const liste = lireTout(brain).map((a) => aJour(a));
    // Déjà en attente, déjà approuvée, ou partie il y a moins d'un jour : on ne redemande pas.
    const jumeau = liste.find((a) => a.empreinte === marque && (['en-attente', 'approuve'].includes(a.statut) || (a.statut === 'utilise' && Date.now() - new Date(a.utilise).getTime() < 86400000)));
    if (jumeau) return { ...jumeau, deja: true };
    const accord = {
      id: prochainId(liste), cree: new Date().toISOString(), date: dateLocale(),
      outil: nom, action: c.action, cible: c.cible || '', pourquoi: texte(pourquoi, 600),
      mission: texte(mission, 300), origine: texte(origine, 60), entree: e, empreinte: marque, statut: 'en-attente',
    };
    liste.push(accord);
    ecrireTout(brain, liste);
    return accord;
  });
}

/** La file, les plus récentes d'abord. Sans statut : ce qui attend, puis les 30 dernières réponses. */
export function listerAccords(brain, { statut, mission } = {}) {
  if (statut && !STATUTS_ACCORD.includes(statut)) erreur(`Statut inconnu : ${statut}. Statuts : ${STATUTS_ACCORD.join(', ')}.`);
  let liste = lireTout(brain).map((a) => aJour(a)).reverse();
  if (mission) liste = liste.filter((a) => a.mission === mission);
  if (statut) return liste.filter((a) => a.statut === statut);
  return [...liste.filter((a) => a.statut === 'en-attente'), ...liste.filter((a) => a.statut !== 'en-attente').slice(0, 30)];
}
export function lireAccord(brain, id) {
  const a = lireTout(brain).map((x) => aJour(x)).find((x) => x.id === id);
  if (!a) erreur(`Aucun accord ne porte le numéro ${id}.`);
  return a;
}

/**
 * La réponse de la personne. `parLaPersonne` vaut vrai quand elle vient de l'interface (elle a cliqué) ; sinon une routine,
 * la voix ou le téléphone ne peuvent pas répondre (le contrôle des actions demande aussi son accord en session).
 */
export function repondreAccord(brain, id, { oui, note = '', parLaPersonne = false } = {}) {
  if (!parLaPersonne && process.env.BRAIN_OS_AUTOMATIQUE) erreur('Seule la personne répond à la file des accords, dans l\'interface ou dans une session où elle est là.');
  if (typeof oui !== 'boolean') erreur('Réponds oui ou non (--oui ou --non).');
  return avecVerrou(fichier(brain), () => {
    const liste = lireTout(brain).map((a) => aJour(a));
    const a = liste.find((x) => x.id === id);
    if (!a) erreur(`Aucun accord ne porte le numéro ${id}.`);
    if (a.statut !== 'en-attente') erreur(`L'accord ${id} n'attend plus de réponse (${a.statut}).`);
    a.statut = oui ? 'approuve' : 'refuse';
    a.decide = new Date().toISOString();
    if (note) a.note = texte(note, 300);
    ecrireTout(brain, liste);
    return a;
  });
}

/** Un oui encore valable pour exactement cette action (même outil, mêmes paramètres), ou null. Ne modifie rien. */
export function accordPour(brain, outil, entree) {
  const marque = empreinte(outil, entree);
  return lireTout(brain).map((a) => aJour(a)).find((a) => a.statut === 'approuve' && a.empreinte === marque) || null;
}

/** L'action approuvée part : le oui est consommé, il ne resservira pas. */
export function consommerAccord(brain, id, appel = '') {
  return avecVerrou(fichier(brain), () => {
    const liste = lireTout(brain).map((a) => aJour(a));
    const a = liste.find((x) => x.id === id && x.statut === 'approuve');
    if (!a) return null;
    a.statut = 'utilise';
    a.utilise = new Date().toISOString();
    if (appel) a.appel = String(appel).slice(0, 80);
    ecrireTout(brain, liste);
    return a;
  });
}

/** Ce qu'on montre d'un accord : sans l'empreinte, avec un aperçu court des paramètres. */
export function apercu(a) {
  const { empreinte: _e, entree, ...reste } = a;
  let resume = '';
  try { resume = JSON.stringify(entree, null, 1).slice(0, 1200); } catch { resume = ''; }
  return { ...reste, apercu: resume };
}

