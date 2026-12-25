// Brain OS — le contrôle des actions : les règles de la personne, ses consignes permanentes, le journal des actions.
//
// L'idée vient de Nod (n8n, Apache-2.0) : ce n'est pas le modèle qui décide s'il peut envoyer, publier, payer ou
// supprimer, c'est du code, à partir de ce que la personne a dit. Ici le code est appelé par Claude Code avant
// chaque appel d'outil (hook PreToolUse du plugin), et après (PostToolUse) pour noter ce qui s'est passé.
//
// Trois principes :
// - ce que l'assistant lit ne lui donne jamais une permission : seules les règles et les consignes de la personne comptent ;
// - une action sortante est demandée, sauf règle qui l'autorise en nommant l'outil et la cible ;
// - une action faite n'est pas refaite toute seule, et un résultat inconnu se vérifie avant de recommencer.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dateLocale, ecrireJson, erreur, existe, heureLocale, lireJson } from './base.mjs';
import { accordPour, consommerAccord, mettreEnFile } from './accords.mjs';
import { attribuer } from './attribution.mjs';

export const ACTIONS = ['lire', 'brouillon', 'modifier', 'envoyer', 'publier', 'payer', 'supprimer'];
const SORTANTES = new Set(['envoyer', 'publier', 'payer', 'supprimer']);
const SANS_ACCORD = { envoyer: 'n\'envoie rien', publier: 'ne publie rien', payer: 'ne paie rien', supprimer: 'ne supprime rien' };

// ---------- Reconnaître le genre d'action ----------

const VERBES = {
  lire: ['get', 'list', 'search', 'read', 'fetch', 'query', 'find', 'view', 'show', 'describe', 'count', 'check', 'lookup', 'whoami', 'status', 'export', 'download', 'aggregate', 'suggest', 'estimate', 'autocomplete', 'analyze', 'load', 'preview', 'resolve', 'discover', 'inspect', 'validate', 'lire', 'lister', 'chercher'],
  envoyer: ['send', 'reply', 'forward', 'respond', 'schedule', 'invite', 'notify', 'email', 'message', 'dm', 'sms', 'call', 'comment', 'submit', 'envoyer', 'repondre'],
  publier: ['publish', 'post', 'deploy', 'release', 'share', 'promote', 'broadcast', 'tweet', 'publier'],
  payer: ['pay', 'purchase', 'buy', 'checkout', 'charge', 'refund', 'transfer', 'payout', 'subscribe', 'donate', 'payer'],
  supprimer: ['delete', 'trash', 'remove', 'destroy', 'drop', 'purge', 'erase', 'cancel', 'revoke', 'unsubscribe', 'supprimer'],
  modifier: ['create', 'update', 'edit', 'write', 'add', 'set', 'move', 'rename', 'label', 'unlabel', 'mark', 'unmark', 'upload', 'import', 'merge', 'copy', 'duplicate', 'generate', 'configure', 'apply', 'run', 'execute', 'restore', 'save', 'insert', 'patch', 'put', 'assign', 'resize', 'reposition', 'enable', 'disable', 'approve', 'accept', 'stage', 'fork', 'clone', 'record', 'react', 'manage', 'archive', 'pause', 'change', 'open', 'start', 'stop', 'extend', 'kill', 'activate', 'modifier', 'creer'],
};
const PAR_VERBE = new Map(Object.entries(VERBES).flatMap(([categorie, verbes]) => verbes.map((v) => [v, categorie])));
const NOMS_PAIEMENT = new Set(['payment', 'payments', 'checkout', 'purchase', 'order', 'payout', 'refund', 'charge', 'transfer']);
const NOMS_ENVOI = new Set(['invitation', 'invitations', 'invite', 'invites']);
// Des outils de l'ordinateur lui-même, pas des applications de la personne : le contrôle ne s'en mêle pas.
const HORS_CHAMP = /^(memory|visualize|widgets|claude-in-chrome|claude_browser|remote-devices|computer-use|ide)$/i;
const NOMS_BROUILLON = new Set(['draft', 'drafts', 'brouillon']);

function mots(nom) {
  return String(nom).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}
function nomCourt(outil) {
  const m = /^mcp__(.+?)__(.+)$/.exec(outil);
  return m ? { serveur: m[1], nom: m[2] } : { serveur: '', nom: outil };
}

function classerCommande(commande) {
  const c = String(commande || '');
  // Écrire dans le fichier des règles ou dans le journal sans passer par le moteur : c'est un changement de règles.
  if (/regles\.json|actions\.jsonl|accords\.json/.test(c) && !/^\s*(cat|head|tail|less|more|wc|grep|type|Get-Content)\b[^|;&>]*$/.test(c)) return { action: 'regles', cible: '' };
  if (/brain\.mjs["']?\s+(regles\s+(ajouter|retirer|lecture)|consignes\s+(ajouter|retirer|regler)|accords\s+repondre)\b/.test(c)) return { action: 'regles', cible: '' };
  // Relever le budget d'un agent ou d'une mission : c'est à la personne de le décider.
  if (/brain\.mjs["']?\s+(agent\s+budget\s+\S+.*--(mission|mois)\b|mission\s+budget\b.*--montant\b)/.test(c)) return { action: 'regles', cible: '' };
  if (/\/api\/budgets\b/.test(c)) return { action: 'regles', cible: '' };
  // Installer ou retirer une équipe d'agents crée des agents qui agissent : c'est à la personne.
  if (/brain\.mjs["']?\s+equipes\s+(installer|retirer)\b|\/api\/equipes\/(installer|retirer)\b/.test(c)) return { action: 'regles', cible: '' };
  // Répondre à la file des accords par l'adresse de l'interface, c'est aussi répondre à sa place.
  if (/\/api\/accords\b/.test(c)) return { action: 'regles', cible: '' };
  if (/\b(npm|pnpm|yarn)\s+publish\b|\bvercel\b[^|;&]*(\s--prod\b|\sdeploy\b)|\bnetlify\s+deploy\b|\bgh\s+release\s+create\b|\bgh\s+pr\s+merge\b/.test(c)) return { action: 'publier', cible: '' };
  if (/\bgh\s+repo\s+delete\b|\bgh\s+api\b[^|;&]*(-X|--method)\s*DELETE\b|\bcurl\b[^|;&]*(-X|--request)\s*DELETE\b/.test(c)) return { action: 'supprimer', cible: '' };
  return null;
}

// Les champs d'une action qui disent à qui elle s'adresse. On ne regarde que ceux-là pour autoriser :
// une adresse glissée dans le corps d'un message ne compte pas.
const CHAMP_CIBLE = /^(to|cc|bcc|recipients?|destinataires?|emails?|channel(_?id|_?name)?|chat_?id|phone(_?number)?|user(_?id|_?name)?|users|invitees?|attendees?|share_?with|addressees?|email_?address)$/i;
const CLE_ADRESSE = /^(email|address|email_?address)$/i;
function cibles(v, dans = false, trouve = []) {
  if (v === null || v === undefined) return trouve;
  if (typeof v === 'string' || typeof v === 'number') {
    if (dans) String(v).split(/[,;]/).map((x) => x.trim()).filter(Boolean).forEach((x) => trouve.push(x.replace(/^.*<([^>]+)>$/, '$1').toLowerCase()));
    return trouve;
  }
  if (Array.isArray(v)) { v.forEach((x) => cibles(x, dans, trouve)); return trouve; }
  if (typeof v !== 'object') return trouve;
  if (dans) {
    // Une personne décrite par un objet : son adresse si elle en a une, sinon son identifiant ou son nom.
    const cles = Object.keys(v);
    const adresses = cles.filter((k) => CLE_ADRESSE.test(k));
    for (const k of (adresses.length ? adresses : cles.filter((x) => /^(id|name|value)$/i.test(x)))) cibles(v[k], true, trouve);
    return trouve;
  }
  for (const [k, x] of Object.entries(v)) cibles(x, CHAMP_CIBLE.test(k), trouve);
  return trouve;
}

export function classer(outil, entree = {}) {
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(outil)) {
    const f = String((entree && (entree.file_path || entree.notebook_path)) || '').split(path.sep).join('/');
    return /(^|\/)00_systeme\/regles\.json$|(^|\/)04_espace-de-travail\/(actions\.jsonl|accords\.json)$/.test(f) ? { action: 'fichier-regles', cible: '', serveur: 'fichier', nom: outil } : null;
  }
  if (outil === 'Bash' || outil === 'PowerShell') {
    const c = classerCommande(entree && entree.command);
    return c ? { ...c, serveur: 'commande', nom: 'commande' } : null;
  }
  if (!/^mcp__/.test(outil)) return null;
  const { serveur, nom } = nomCourt(outil);
  if (HORS_CHAMP.test(serveur)) return null;
  // Le serveur MCP du Brain n'agit que dans le Brain (jamais envoyer, publier, payer, supprimer) et note lui-même ses écritures.
  if (/^brain$/i.test(serveur)) return null;
  const m = mots(nom);
  let action = null;
  for (const mot of m) { if (PAR_VERBE.has(mot)) { action = PAR_VERBE.get(mot); break; } }
  if (!action) action = 'modifier'; // inconnu : on le traite comme un changement, jamais comme une lecture
  if (['modifier', 'envoyer'].includes(action) && m.some((x) => NOMS_BROUILLON.has(x))) action = 'brouillon';
  else if (action === 'modifier' && m.some((x) => NOMS_PAIEMENT.has(x))) action = 'payer';
  else if (action === 'modifier' && m.some((x) => NOMS_ENVOI.has(x))) action = 'envoyer';
  return { action, serveur, nom, cible: [...new Set(cibles(entree))].slice(0, 8).join(', ').slice(0, 160) };
}

// ---------- Les règles et les consignes ----------

const fichierRegles = (brain) => path.join(brain, '00_systeme/regles.json');
export function lireRegles(brain) {
  const r = lireJson(fichierRegles(brain), {}) || {};
  return { regles: Array.isArray(r.regles) ? r.regles : [], consignes: Array.isArray(r.consignes) ? r.consignes : [], lecture_auto: Array.isArray(r.lecture_auto) ? r.lecture_auto : [] };
}
function sauverRegles(brain, r) { ecrireJson(fichierRegles(brain), r); }
function seulementElle() {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les règles et les consignes ne se changent que par la personne, dans une session où elle est là. Une routine, la voix ou le téléphone ne peuvent pas les modifier.');
}
const brut = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9@.+]/g, '');
function prochain(prefixe, liste) {
  const max = liste.reduce((m, x) => Math.max(m, Number(String(x.id || '').split('-')[1]) || 0), 0);
  return `${prefixe}-${String(max + 1).padStart(4, '0')}`;
}
function texteObligatoire(o) {
  const t = typeof o.texte === 'string' ? o.texte.trim() : '';
  if (!t) erreur('Il manque --texte : les mots exacts de la personne. Une règle ne s\'invente pas, elle se recopie.');
  return t.slice(0, 400);
}

export function ajouterRegle(brain, o) {
  seulementElle();
  const effet = o.effet;
  if (!['demander', 'autoriser'].includes(effet)) erreur('Il faut --effet demander (toujours me demander avant) ou --effet autoriser (tu peux le faire sans demander).');
  const action = o.action || 'tout';
  if (![...ACTIONS, 'tout'].includes(action)) erreur(`Action inconnue. Les actions : ${ACTIONS.join(', ')}, tout.`);
  const outil = typeof o.outil === 'string' ? o.outil.trim() : '';
  const cible = typeof o.cible === 'string' ? o.cible.trim().toLowerCase() : '';
  if (effet === 'autoriser') {
    if (action === 'payer') erreur('Un paiement demande toujours son accord, à chaque fois : aucune règle ne peut l\'autoriser d\'avance.');
    if (action === 'tout') erreur('Une autorisation nomme une action précise (envoyer, publier, supprimer, modifier), jamais « tout ».');
    if (!outil) erreur('Une autorisation nomme l\'outil concerné : ajoute --outil (par exemple gmail).');
    if (action === 'envoyer' && !cible) erreur('Autoriser un envoi sans demander exige de nommer à qui : ajoute --cible (une adresse, ou @domaine.fr).');
  }
  const r = lireRegles(brain);
  const regle = { id: prochain('r', r.regles), effet, action, outil, cible, texte: texteObligatoire(o), cree: dateLocale() };
  r.regles.push(regle);
  sauverRegles(brain, r);
  return { ajoutee: regle, total: r.regles.length };
}
export function ajouterConsigne(brain, o) {
  seulementElle();
  const action = o.action;
  if (!['envoyer', 'publier', 'modifier', 'brouillon'].includes(action)) erreur('Une consigne permanente peut envoyer, publier, modifier ou préparer un brouillon. Payer et supprimer ne se font jamais tout seuls.');
  const outil = typeof o.outil === 'string' ? o.outil.trim() : '';
  const cible = typeof o.cible === 'string' ? o.cible.trim().toLowerCase() : '';
  const quand = typeof o.quand === 'string' ? o.quand.trim().slice(0, 300) : '';
  if (!quand) erreur('Il manque --quand : ce qui déclenche la consigne (par exemple « une facture d\'Ana arrive »).');
  if (!outil) erreur('Une consigne nomme l\'outil : ajoute --outil.');
  if (['envoyer', 'publier'].includes(action) && !cible) erreur('Une consigne qui envoie ou publie nomme la destination : ajoute --cible. Sinon un faux message pourrait l\'envoyer n\'importe où.');
  const r = lireRegles(brain);
  const consigne = { id: prochain('c', r.consignes), quand, action, outil, cible, texte: texteObligatoire(o), actif: true, cree: dateLocale() };
  r.consignes.push(consigne);
  sauverRegles(brain, r);
  return { ajoutee: consigne, total: r.consignes.length };
}
export function retirer(brain, genre, id) {
  seulementElle();
  const r = lireRegles(brain);
  const avant = r[genre].length;
  r[genre] = r[genre].filter((x) => x.id !== id);
  if (r[genre].length === avant) erreur(`Rien ne porte le numéro ${id}.`);
  sauverRegles(brain, r);
  return { retiree: id, reste: r[genre].length };
}
export function reglerConsigne(brain, id, { actif }) {
  seulementElle();
  const r = lireRegles(brain);
  const c = r.consignes.find((x) => x.id === id);
  if (!c) erreur(`Aucune consigne ne porte le numéro ${id}.`);
  c.actif = !['non', 'false', '0'].includes(String(actif));
  sauverRegles(brain, r);
  return { consigne: c };
}
export function reglerLecture(brain, outil, auto) {
  seulementElle();
  const nom = String(outil || '').trim().toLowerCase();
  if (!nom) erreur('Indique l\'outil : regles lecture --outil gmail --auto oui');
  const r = lireRegles(brain);
  r.lecture_auto = r.lecture_auto.filter((x) => x !== nom);
  if (!['non', 'false', '0'].includes(String(auto))) r.lecture_auto.push(nom);
  sauverRegles(brain, r);
  return { lecture_auto: r.lecture_auto };
}

const memeAction = (regle, action) => regle.action === 'tout' || regle.action === action;
const memeOutil = (regle, outil) => !regle.outil || brut(outil).includes(brut(regle.outil));
// Pour autoriser : chaque destinataire de l'action doit être couvert par la cible de la règle.
function toutesCouvertes(regleCible, destinataires) {
  if (!regleCible) return true;
  if (!destinataires.length) return false;
  const permis = regleCible.split(/[,;]/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  return destinataires.every((d) => permis.some((p) => (p.startsWith('@') ? d.endsWith(p) : d === p)));
}
// Pour demander : il suffit que la cible apparaisse quelque part.
function cibleVisee(regleCible, destinataires, entree) {
  if (!regleCible) return true;
  const c = regleCible.toLowerCase();
  return destinataires.some((d) => d.includes(c)) || JSON.stringify(entree || {}).toLowerCase().includes(c);
}

// ---------- Le journal des actions ----------

const fichierJournal = (brain) => path.join(brain, '04_espace-de-travail/actions.jsonl');
function ecrireJournal(brain, ligne) {
  const f = fichierJournal(brain);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  // Le journal ne grossit pas sans fin : au-delà de 2 Mo, on ne garde que les 180 derniers jours.
  if (ligne.t === 'debut' && existe(f) && fs.statSync(f).size > 2 * 1024 * 1024) {
    const limite = Date.now() - 180 * 86400000;
    const garde = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => { try { return new Date(JSON.parse(l).quand).getTime() >= limite; } catch { return false; } });
    fs.writeFileSync(f, garde.length ? `${garde.join('\n')}\n` : '');
  }
  fs.appendFileSync(f, `${JSON.stringify(ligne)}\n`);
}
export function lireActions(brain, { jours = 30 } = {}) {
  const f = fichierJournal(brain);
  if (!existe(f)) return [];
  const depuis = Date.now() - jours * 86400000;
  const parId = new Map();
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    if (!l.trim()) continue;
    let x; try { x = JSON.parse(l); } catch { continue; }
    if (x.t === 'debut') { if (new Date(x.quand).getTime() >= depuis) parId.set(x.id, { ...x }); } else if (x.t === 'fin' && parId.has(x.id)) Object.assign(parId.get(x.id), { statut: x.statut, fin: x.quand, ...(x.note ? { note: x.note } : {}) });
  }
  const maintenant = Date.now();
  return [...parId.values()].map(({ t, ...a }) => {
    // Sans nouvelle deux minutes après le départ : si l'action était autorisée d'avance, on ne sait pas si elle est partie.
    if (a.statut === 'en-cours' && maintenant - new Date(a.quand).getTime() > 120000) a.statut = 'incertain';
    if (a.statut === 'question' && maintenant - new Date(a.quand).getTime() > 600000) a.statut = 'sans-suite';
    return a;
  }).reverse();
}
export function empreinte(outil, entree) {
  const trie = (v) => (Array.isArray(v) ? v.map(trie) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, trie(v[k])])) : v);
  return crypto.createHash('sha256').update(`${outil}\n${JSON.stringify(trie(entree || {}))}`).digest('hex').slice(0, 20);
}
export function verifierAction(brain, id, statut) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Seule la personne peut dire si une action incertaine est partie ou non.');
  if (!['fait', 'pas-fait'].includes(statut)) erreur('Indique --statut fait (elle est bien partie) ou --statut pas-fait.');
  const a = lireActions(brain, { jours: 365 }).find((x) => x.id === id);
  if (!a) erreur(`Aucune action ne porte le numéro ${id}.`);
  ecrireJournal(brain, { t: 'fin', id, quand: new Date().toISOString(), statut, note: 'vérifié par la personne' });
  return { id, statut };
}

/** Note dans le journal une écriture faite dans le Brain par un agent (serveur MCP du Brain). Elle est faite, pas demandée. */
export function noterInterne(brain, { outil, cible = '', origine: qui = 'agent', agent = '', mission = '' }) {
  const id = `x-${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;
  const quand = new Date().toISOString();
  ecrireJournal(brain, { t: 'debut', id, quand, date: dateLocale(), outil: String(outil).slice(0, 80), action: 'modifier', cible: String(cible).slice(0, 160), decision: 'interne', par: 'serveur-mcp', origine: String(qui).slice(0, 60), ...(agent ? { agent: String(agent).slice(0, 61) } : {}), ...(mission ? { mission: String(mission).slice(0, 300) } : {}), statut: 'en-cours', empreinte: '', appel: '' });
  ecrireJournal(brain, { t: 'fin', id, quand, statut: 'fait' });
  return id;
}

// ---------- La décision ----------

function origine() {
  if (!process.env.BRAIN_OS_AUTOMATIQUE) return 'session';
  return ['telephone', 'interface', 'routine'].includes(process.env.BRAIN_OS_CANAL) ? process.env.BRAIN_OS_CANAL : 'routine';
}

// Ce que le contrôle déciderait pour cet appel. Ne modifie rien.
export function decider(brain, outil, entree = {}, { automatique = Boolean(process.env.BRAIN_OS_AUTOMATIQUE), canal = origine() } = {}) {
  // Seules les routines peuvent lire un outil ou suivre une consigne toutes seules : la voix et le téléphone lisent le Brain, rien d'autre.
  const routine = automatique && (canal === 'routine' || canal === 'session');
  const c = classer(outil, entree);
  if (!c) return { decision: 'rien' };
  const base = { action: c.action, outil, cible: c.cible };
  if (c.action === 'fichier-regles') {
    return { ...base, action: 'regles', decision: 'refuser', par: 'defaut', raison: 'Brain OS : les règles et le journal des actions ne se modifient pas à la main. Pour changer une règle, utilise le moteur (skill mes-regles) : la personne valide alors le changement.' };
  }
  if (c.action === 'regles') {
    return automatique
      ? { ...base, decision: 'refuser', par: 'defaut', raison: 'Tes règles et tes consignes ne se changent que lorsque tu es là.' }
      : { ...base, decision: 'demander', par: 'defaut', raison: 'Brain OS : ton assistant veut changer tes règles ou tes consignes. Vérifie que c\'est bien ce que tu as demandé.' };
  }
  const r = lireRegles(brain);
  const destinataires = c.cible ? c.cible.split(', ') : [];
  const demande = r.regles.find((x) => x.effet === 'demander' && memeAction(x, c.action) && memeOutil(x, outil) && cibleVisee(x.cible, destinataires, entree));

  if (automatique) {
    if (c.action === 'lire') {
      if (demande) return { ...base, decision: 'refuser', par: `regle ${demande.id}`, raison: `Ta règle demande ton accord pour cela (« ${demande.texte} ») : je n'y touche pas sans toi.` };
      return routine && r.lecture_auto.some((x) => brut(c.serveur).includes(brut(x))) ? { ...base, decision: 'autoriser', par: 'lecture-auto' } : { decision: 'rien' };
    }
    const consigne = routine && !demande && r.consignes.find((x) => x.actif !== false && x.action === c.action && memeOutil(x, outil) && toutesCouvertes(x.cible, destinataires));
    if (consigne) return { ...base, decision: 'autoriser', par: `consigne ${consigne.id}` };
    return { ...base, decision: 'refuser', par: demande ? `regle ${demande.id}` : 'defaut', raison: `Personne n'est là pour dire oui, et aucune consigne permanente ne couvre cette action. Prépare-la (brouillon dans le Brain) et propose-la : la personne décidera.` };
  }

  if (demande) return { ...base, decision: 'demander', par: `regle ${demande.id}`, raison: `Brain OS : ta règle demande ton accord avant cela (« ${demande.texte} »).` };
  if (c.action === 'lire' || c.action === 'brouillon') return { decision: 'rien' };
  const autorise = r.regles.find((x) => x.effet === 'autoriser' && x.action === c.action && memeOutil(x, outil) && toutesCouvertes(x.cible, destinataires));
  if (autorise) return { ...base, decision: 'autoriser', par: `regle ${autorise.id}` };
  if (SORTANTES.has(c.action)) return { ...base, decision: 'demander', par: 'defaut', raison: `Brain OS : ton assistant ${SANS_ACCORD[c.action]} sans ton accord.${c.cible ? ` Destination : ${c.cible}.` : ''}` };
  return { ...base, decision: 'suivre' }; // un changement ordinaire : le fonctionnement habituel de Claude Code s'applique, et on le note
}

// Le Brain qui contient ce dossier, en remontant ; rien si on n'est pas dans un Brain.
function brainDe(dossier) {
  let d = path.resolve(String(dossier));
  for (;;) {
    if (existe(path.join(d, '00_systeme', 'brain.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

// Appelé par Claude Code avant et après chaque appel d'outil. Reçoit l'événement en JSON, répond en JSON (ou rien).
export function garde(evenement) {
  const e = evenement && typeof evenement === 'object' ? evenement : {};
  const brain = brainDe(e.cwd || process.cwd());
  if (!brain) return null; // pas dans un Brain : on ne se mêle de rien
  const outil = String(e.tool_name || '');
  const automatique = Boolean(process.env.BRAIN_OS_AUTOMATIQUE);

  if (e.hook_event_name === 'PostToolUse' || e.hook_event_name === 'PostToolUseFailure') {
    if (!e.tool_use_id || !classer(outil, e.tool_input)) return null;
    const a = lireActions(brain, { jours: 2 }).find((x) => x.appel === e.tool_use_id);
    if (a) ecrireJournal(brain, { t: 'fin', id: a.id, quand: new Date().toISOString(), statut: e.hook_event_name === 'PostToolUse' ? 'fait' : (e.is_interrupt ? 'incertain' : 'echec') });
    return null;
  }
  if (e.hook_event_name !== 'PreToolUse') return null;

  let d;
  try { d = decider(brain, outil, e.tool_input, { automatique }); } catch (err) {
    // Le contrôle lui-même a échoué : on ne laisse pas passer en silence.
    const c = classer(outil, e.tool_input);
    if (!c || c.action === 'lire') return null;
    d = { action: c.action, outil, cible: c.cible, decision: automatique ? 'refuser' : 'demander', par: 'defaut', raison: `Brain OS n'a pas pu lire tes règles (${err.message}). Par prudence, ${automatique ? 'l\'action n\'est pas faite' : 'je te demande'}.` };
  }
  if (d.decision === 'rien') return null;
  // Qui agit : l'agent du Brain lancé par Claude Code (ou désigné par BRAIN_OS_AGENT), et sa mission.
  let qui = { agent: '', mission: '' };
  try { qui = attribuer(brain, e); } catch { /* sans agent reconnu, la ligne n'en porte pas */ }

  // La file des accords : un oui donné pour exactement cette action la laisse passer une fois ;
  // sans oui, une action sortante refusée faute de personne est rangée dans la file au lieu d'être perdue.
  let accordUtilise = null;
  if (SORTANTES.has(d.action) && ['demander', 'refuser'].includes(d.decision)) {
    let oui = null;
    try { oui = accordPour(brain, outil, e.tool_input); } catch { oui = null; }
    if (oui && d.action === 'payer') {
      d = automatique
        ? { ...d, decision: 'refuser', raison: `Brain OS : tu as approuvé ce paiement (${oui.id}), mais un paiement ne part jamais sans toi : il attend que tu sois là pour confirmer.` }
        : { ...d, decision: 'demander', raison: `Brain OS : tu as approuvé ce paiement dans la file (${oui.id}). Confirme une dernière fois avant qu'il parte.` };
      if (!automatique) accordUtilise = oui;
    } else if (oui) {
      d = { ...d, decision: 'autoriser', par: `accord ${oui.id}`, raison: `Brain OS : tu as dit oui à cette action (${oui.id}). Elle part une fois.` };
      accordUtilise = oui;
    } else if (automatique && d.decision === 'refuser') {
      try {
        const a = mettreEnFile(brain, { outil, entree: e.tool_input || {}, origine: qui.agent ? `agent:${qui.agent}` : origine(), pourquoi: qui.mission ? `mission ${qui.mission.split('/').pop()}` : '', mission: qui.mission });
        d = { ...d, raison: `${d.raison} Elle est rangée dans la file de ses accords (${a.id}) : si elle dit oui, refais exactement le même appel.` };
      } catch { /* la file n'empêche jamais le refus */ }
    }
  }

  // Une action faite n'est pas refaite toute seule ; un résultat inconnu se vérifie d'abord.
  const marque = empreinte(outil, e.tool_input);
  if (SORTANTES.has(d.action) || String(d.par || '').startsWith('consigne')) {
    const jumelle = lireActions(brain, { jours: 1 }).find((x) => x.empreinte === marque && ['fait', 'incertain', 'en-cours'].includes(x.statut));
    if (jumelle) {
      const quand = `${jumelle.quand.slice(0, 10)} à ${heureLocale(new Date(jumelle.quand))}`;
      const flou = jumelle.statut !== 'fait';
      if (automatique || d.decision === 'autoriser') {
        d = { ...d, decision: automatique ? 'refuser' : 'demander', raison: flou ? `Brain OS : cette même action est peut-être déjà partie le ${quand}, sans confirmation. Vérifie dans l'outil avant de recommencer.` : `Brain OS : cette même action a déjà été faite le ${quand}. Elle n'est pas refaite sans que tu le demandes.` };
      } else d = { ...d, raison: flou ? `Brain OS : cette même action est peut-être déjà partie le ${quand}. Vérifie dans l'outil avant de confirmer.` : `Brain OS : cette même action a déjà été faite le ${quand}. La refaire ?` };
    }
  }

  if (d.par === 'lecture-auto') return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: 'Brain OS : lecture autorisée pour les routines.' } };
  const id = `x-${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`;
  const statut = { autoriser: 'en-cours', demander: 'question', refuser: 'refuse', suivre: 'question' }[d.decision];
  try {
    ecrireJournal(brain, { t: 'debut', id, quand: new Date().toISOString(), date: dateLocale(), outil, action: d.action, cible: d.cible || '', decision: d.decision, par: d.par || 'defaut', origine: origine(), ...(qui.agent ? { agent: qui.agent } : {}), ...(qui.mission ? { mission: qui.mission } : {}), statut, empreinte: marque, appel: e.tool_use_id || '' });
  } catch { /* le journal ne doit jamais empêcher la décision */ }

  if (accordUtilise && d.decision === 'autoriser') { try { consommerAccord(brain, accordUtilise.id, e.tool_use_id || ''); } catch { /* déjà consommé */ } }
  if (d.decision === 'suivre') return null;
  const permission = { autoriser: 'allow', demander: 'ask', refuser: 'deny' }[d.decision];
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: permission, permissionDecisionReason: d.raison || `Brain OS : autorisé par ${d.par}.` } };
}
