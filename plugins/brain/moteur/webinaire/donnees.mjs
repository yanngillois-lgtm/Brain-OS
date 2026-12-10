// Brain OS — pack Webinaire : les données du serveur de webinaire et ses règles, sans réseau.
//
// Ce fichier ne dépend que de Node : le serveur de webinaire se pose seul sur un petit serveur (VPS), sans le Brain.
// Tout est gardé dans un dossier privé du serveur (par défaut ~/.brain-os/webinaire-serveur), en fichiers JSON.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export class Refus extends Error { constructor(message, statut = 400) { super(message); this.statut = statut; } }
const refus = (message, statut) => { throw new Refus(message, statut); };

export const dossier = () => process.env.BRAIN_WEBINAIRE_DONNEES || path.join(os.homedir(), '.brain-os', 'webinaire-serveur');
const chemin = (nom) => path.join(dossier(), nom);
function lireJson(nom, defaut) { try { return JSON.parse(fs.readFileSync(chemin(nom), 'utf8')); } catch { return defaut; } }
function ecrireJson(nom, valeur) {
  fs.mkdirSync(dossier(), { recursive: true, mode: 0o700 });
  const f = chemin(nom); const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(valeur), { mode: 0o600 }); fs.renameSync(tmp, f);
}

// ---------- Petits outils ----------
export const texte = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const paragraphe = (v, n = 4000) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/\r\n/g, '\n').trim().slice(0, n);
const MAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/;
export const mailPropre = (v) => { const a = texte(v, 254).toLowerCase(); return MAIL.test(a) ? a : ''; };
const COULEUR = /^#[0-9a-fA-F]{6}$/;
export function lienHttps(v) {
  const t = String(v || '').trim();
  if (!t || t.length > 500 || !/^https:\/\/[^\s<>"']+$/.test(t)) return '';
  try { return new URL(t).protocol === 'https:' ? t : ''; } catch { return ''; }
}
/** L'identifiant d'une vidéo YouTube, à partir de son lien (direct, vidéo, youtu.be, /live/, /embed/) ou de l'identifiant seul. */
export function videoYoutube(v) {
  const t = String(v || '').trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  let u; try { u = new URL(t); } catch { return ''; }
  if (!/(^|\.)youtube(-nocookie)?\.com$|^youtu\.be$/.test(u.hostname)) return '';
  const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : (u.searchParams.get('v') || (/^\/(?:live|embed|shorts)\/([\w-]{11})/.exec(u.pathname) || [])[1] || '');
  return /^[\w-]{11}$/.test(id) ? id : '';
}
export function slug(v) {
  return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}
const jeton = (n = 24) => crypto.randomBytes(n).toString('base64url');
const empreinte = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

// ---------- La clé d'administration : créée sur le serveur, montrée une seule fois, gardée en empreinte ----------
export function creerCle() {
  const cle = `wbn_${jeton(30)}`;
  ecrireJson('cle.json', { empreinte: empreinte(cle), creee_le: new Date().toISOString() });
  return cle;
}
export function cleValable(cle) {
  const c = lireJson('cle.json', null);
  if (!c || !c.empreinte || typeof cle !== 'string' || cle.length < 20 || cle.length > 200) return false;
  const a = Buffer.from(empreinte(cle)); const b = Buffer.from(c.empreinte);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const cleExiste = () => Boolean((lireJson('cle.json', null) || {}).empreinte);

// ---------- L'état en mémoire, écrit sur le disque peu après chaque changement ----------
const etat = { charge: false, webinaires: {}, reglages: {}, inscrits: {}, messages: {}, sale: new Set(), minuteur: null };
function charger() {
  if (etat.charge) return;
  etat.webinaires = lireJson('webinaires.json', {}) || {};
  etat.reglages = lireJson('reglages.json', {}) || {};
  etat.charge = true;
}
function inscritsDe(s) { charger(); if (!etat.inscrits[s]) etat.inscrits[s] = lireJson(`inscrits-${s}.json`, []) || []; return etat.inscrits[s]; }
function messagesDe(s) { charger(); if (!etat.messages[s]) etat.messages[s] = lireJson(`messages-${s}.json`, { suivant: 1, liste: [] }) || { suivant: 1, liste: [] }; return etat.messages[s]; }
function salir(nom) {
  etat.sale.add(nom);
  if (!etat.minuteur) { etat.minuteur = setTimeout(sauver, 1500); if (etat.minuteur.unref) etat.minuteur.unref(); }
}
/** Écrit sur le disque tout ce qui a changé. Appelé tout seul, et à l'arrêt du serveur. */
export function sauver() {
  clearTimeout(etat.minuteur); etat.minuteur = null;
  for (const nom of etat.sale) {
    if (nom === 'webinaires') ecrireJson('webinaires.json', etat.webinaires);
    else if (nom === 'reglages') ecrireJson('reglages.json', etat.reglages);
    else if (nom.startsWith('inscrits-')) ecrireJson(`${nom}.json`, etat.inscrits[nom.slice(9)] || []);
    else if (nom.startsWith('messages-')) ecrireJson(`${nom}.json`, etat.messages[nom.slice(9)] || { suivant: 1, liste: [] });
  }
  etat.sale.clear();
}
/** Pour les tests : oublie tout ce qui est en mémoire. */
export function oublier() { sauver(); Object.assign(etat, { charge: false, webinaires: {}, reglages: {}, inscrits: {}, messages: {} }); }

// ---------- Les réglages du serveur ----------
export function reglages() { charger(); return { adresse: '', expediteur_nom: '', expediteur_mail: '', mots_bannis: [], ...etat.reglages }; }
export function reglerServeur(r = {}) {
  charger(); const n = { ...etat.reglages };
  if (r.adresse !== undefined) { const a = String(r.adresse || '').trim().replace(/\/+$/, ''); if (a && !/^https:\/\/[^\s/]+$/.test(a) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(a)) refus('L\'adresse publique doit ressembler à https://webinaire.mon-site.fr'); n.adresse = a; }
  if (r.expediteur_nom !== undefined) n.expediteur_nom = texte(r.expediteur_nom, 80);
  if (r.expediteur_mail !== undefined) { const m = texte(r.expediteur_mail, 254); if (m && !mailPropre(m)) refus('L\'adresse d\'expédition n\'est pas une adresse mail.'); n.expediteur_mail = mailPropre(m); }
  if (r.mots_bannis !== undefined) n.mots_bannis = (Array.isArray(r.mots_bannis) ? r.mots_bannis : String(r.mots_bannis || '').split(/[,\n]/)).map((m) => texte(m, 40).toLowerCase()).filter(Boolean).slice(0, 200);
  etat.reglages = n; salir('reglages');
  return reglages();
}

// ---------- Les webinaires ----------
const JOURS = [0, 1, 2, 3, 4, 5, 6];
const RAPPELS = ['confirmation', 'veille', 'heure', 'debut', 'replay'];
function decalageFuseau(instant, fuseau) {
  // Combien de minutes ce fuseau a d'avance sur l'heure universelle, à cet instant.
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(instant).map((x) => [x.type, x.value]));
  return (Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second)) - instant.getTime()) / 60000;
}
function fuseauValable(f) { try { new Intl.DateTimeFormat('fr-FR', { timeZone: f }); return true; } catch { return false; } }
/** Les prochaines séances d'un webinaire automatisé (heures données dans le fuseau du webinaire). */
export function prochainesSeances(w, depuis = new Date(), combien = 6) {
  if (w.mode !== 'automatise') return [];
  const s = w.seances || {}; const jours = Array.isArray(s.jours) && s.jours.length ? s.jours : JOURS; const heures = Array.isArray(s.heures) ? s.heures : [];
  const fuseau = w.fuseau || 'Europe/Paris'; const trouvees = [];
  for (let j = 0; j < 21 && trouvees.length < combien; j += 1) {
    const base = new Date(depuis.getTime() + j * 864e5);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(base).map((x) => [x.type, x.value]));
    const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    if (!jours.includes(jour)) continue;
    for (const h of heures) {
      const [hh, mm] = h.split(':').map(Number);
      const naif = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), hh, mm);
      const instant = new Date(naif - decalageFuseau(new Date(naif), fuseau) * 60000);
      if (instant.getTime() > depuis.getTime() - 5 * 60000) trouvees.push(instant.toISOString());
    }
  }
  return trouvees.sort().slice(0, combien);
}

function webinairePropre(entree, avant) {
  const w = avant ? { ...avant } : { cree_le: new Date().toISOString(), etat: { phase: 'avant', offre_visible: false, epingle: '', sondage: null, demarre_le: '', termine_le: '' }, archive: false };
  const a = (cle) => entree[cle] !== undefined;
  if (!avant || a('titre')) { w.titre = texte(entree.titre, 140); if (!w.titre) refus('Donne un titre au webinaire.'); }
  if (a('sous_titre') || !avant) w.sous_titre = texte(entree.sous_titre, 200);
  if (a('description') || !avant) w.description = paragraphe(entree.description, 4000);
  if (a('animateur') || !avant) w.animateur = texte(entree.animateur, 100);
  if (a('domaine') || !avant) w.domaine = texte(entree.domaine, 120);
  if (a('mode') || !avant) { w.mode = entree.mode === 'automatise' ? 'automatise' : 'direct'; }
  if (a('fuseau') || !avant) { const f = texte(entree.fuseau, 60) || 'Europe/Paris'; if (!fuseauValable(f)) refus('Fuseau horaire inconnu.'); w.fuseau = f; }
  if (a('duree_min') || !avant) { const d = Math.round(Number(entree.duree_min) || 60); if (d < 5 || d > 720) refus('La durée va de 5 minutes à 12 heures.'); w.duree_min = d; }
  if (a('debut') || !avant) {
    if (w.mode === 'direct') { const d = new Date(String(entree.debut || '')); if (Number.isNaN(d.getTime())) refus('Donne la date et l\'heure du webinaire.'); w.debut = d.toISOString(); } else w.debut = '';
  }
  if (a('seances') || (!avant && w.mode === 'automatise')) {
    const s = entree.seances || {};
    const heures = [...new Set((Array.isArray(s.heures) ? s.heures : []).map((h) => texte(h, 5)).filter((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h)))].sort().slice(0, 12);
    const jours = [...new Set((Array.isArray(s.jours) ? s.jours : []).map(Number).filter((j) => JOURS.includes(j)))].sort();
    if (w.mode === 'automatise' && !heures.length) refus('Un webinaire automatisé a besoin d\'au moins une heure de séance (par exemple 20:00).');
    w.seances = { jours, heures };
  }
  if (a('video') || !avant) { const brut = String(entree.video || '').trim(); w.video = videoYoutube(brut); if (brut && !w.video) refus('Je ne reconnais pas ce lien YouTube. Colle le lien du direct ou de la vidéo.'); }
  if (w.mode === 'automatise' && !w.video) refus('Un webinaire automatisé a besoin de sa vidéo YouTube enregistrée.');
  if (a('replay') || !avant) w.replay = entree.replay !== false;
  if (a('replay_video') || !avant) { const brut = String(entree.replay_video || '').trim(); w.replay_video = videoYoutube(brut); if (brut && !w.replay_video) refus('Je ne reconnais pas le lien YouTube du replay.'); }
  if (a('couleurs') || !avant) { const c = entree.couleurs || {}; w.couleurs = {}; for (const k of ['debut', 'milieu', 'fin']) if (COULEUR.test(c[k] || '')) w.couleurs[k] = c[k].toLowerCase(); }
  if (a('demander_telephone') || !avant) w.demander_telephone = entree.demander_telephone === true;
  if (a('montrer_presents') || !avant) w.montrer_presents = entree.montrer_presents === true;
  if (a('chat') || !avant) w.chat = entree.chat !== false;
  if (a('offre') || !avant) {
    const o = entree.offre || {}; const url = String(o.url || '').trim();
    if (url && !lienHttps(url)) refus('Le lien de l\'offre doit être une adresse complète qui commence par https://');
    w.offre = { titre: texte(o.titre, 120), texte: paragraphe(o.texte, 600), bouton: texte(o.bouton, 40) || 'J\'en profite', url: lienHttps(url), minute: Math.max(0, Math.min(720, Math.round(Number(o.minute) || 0))) };
  }
  if (a('rappels') || !avant) { const r = entree.rappels || {}; w.rappels = Object.fromEntries(RAPPELS.map((k) => [k, r[k] === true])); }
  return w;
}
export function listerWebinaires({ archives = false } = {}) { charger(); return Object.values(etat.webinaires).filter((w) => archives || !w.archive).sort((a, b) => String(b.cree_le).localeCompare(String(a.cree_le))); }
export function webinaire(s) { charger(); const w = etat.webinaires[String(s || '')]; if (!w || w.archive) refus('Ce webinaire n\'existe pas ou n\'est plus en ligne.', 404); return w; }
export function creerWebinaire(entree = {}) {
  charger(); const w = webinairePropre(entree);
  let base = slug(entree.slug || w.titre) || 'webinaire'; let s = base; let n = 2;
  while (etat.webinaires[s]) s = `${base}-${n++}`;
  w.slug = s; etat.webinaires[s] = w; salir('webinaires');
  return w;
}
export function modifierWebinaire(s, entree = {}) { const avant = webinaire(s); const w = webinairePropre(entree, avant); w.slug = avant.slug; etat.webinaires[avant.slug] = w; salir('webinaires'); return w; }
/** Retire un webinaire de la mise en ligne. Ses données restent sur le serveur tant qu'on ne les efface pas. */
export function archiverWebinaire(s) { const w = webinaire(s); w.archive = true; w.archive_le = new Date().toISOString(); salir('webinaires'); return { archive: w.slug }; }
/** Efface pour de bon les inscrits et les messages d'un webinaire archivé (demande d'effacement, fin de conservation). */
export function effacerDonnees(s) {
  charger(); const w = etat.webinaires[String(s || '')]; if (!w) refus('Webinaire inconnu.', 404);
  if (!w.archive) refus('Archive d\'abord ce webinaire : on n\'efface pas les données d\'un webinaire en ligne.');
  const n = inscritsDe(w.slug).length; etat.inscrits[w.slug] = []; etat.messages[w.slug] = { suivant: 1, liste: [] };
  salir(`inscrits-${w.slug}`); salir(`messages-${w.slug}`);
  return { efface: w.slug, inscrits: n };
}

// ---------- La phase d'un webinaire, pour une personne donnée ----------
/** Où en est le webinaire : avant, direct ou termine. Pour un webinaire automatisé, c'est l'horloge de la séance qui décide. */
export function situation(w, inscrit, maintenant = new Date()) {
  if (w.mode === 'automatise') {
    const debut = inscrit && inscrit.seance ? new Date(inscrit.seance) : null;
    if (!debut || Number.isNaN(debut.getTime())) return { phase: 'avant', debut: '', position: 0, offre: false };
    const ecoule = (maintenant.getTime() - debut.getTime()) / 1000;
    const phase = ecoule < 0 ? 'avant' : ecoule < w.duree_min * 60 ? 'direct' : 'termine';
    return { phase, debut: debut.toISOString(), position: Math.max(0, Math.floor(ecoule)), offre: Boolean(w.offre && w.offre.url) && phase !== 'avant' && ecoule >= (w.offre.minute || 0) * 60 };
  }
  const e = w.etat || {};
  return { phase: e.phase || 'avant', debut: w.debut, position: 0, offre: Boolean(w.offre && w.offre.url && e.offre_visible) };
}

// ---------- Les inscrits ----------
const INSCRITS_MAX = 20000;
export function inscrire(s, entree = {}, maintenant = new Date()) {
  const w = webinaire(s);
  const email = mailPropre(entree.email); const prenom = texte(entree.prenom, 60);
  if (!prenom) refus('Indique ton prénom.');
  if (!email) refus('Indique une adresse mail valable.');
  if (entree.accord !== true) refus('Coche la case pour accepter de recevoir les informations de ce webinaire.');
  let seance = '';
  if (w.mode === 'automatise') {
    const possibles = prochainesSeances(w, maintenant, 12);
    seance = possibles.includes(entree.seance) ? entree.seance : possibles[0] || '';
    if (!seance) refus('Aucune séance n\'est prévue pour l\'instant.');
  }
  const liste = inscritsDe(w.slug);
  let i = liste.find((x) => x.email === email);
  const telephone = w.demander_telephone ? texte(entree.telephone, 30) : '';
  if (i) {
    // Une personne déjà inscrite garde son lien ; ses coordonnées et sa séance sont mises à jour.
    Object.assign(i, { prenom, nom: texte(entree.nom, 80), telephone: telephone || i.telephone, desinscrit: false });
    if (seance && seance !== i.seance) { i.seance = seance; i.rappels = (i.rappels || []).filter((r) => r === 'confirmation'); }
  } else {
    if (liste.length >= INSCRITS_MAX) refus('Ce webinaire est complet.', 409);
    i = { id: jeton(9), jeton: jeton(24), prenom, nom: texte(entree.nom, 80), email, telephone, seance, inscrit_le: maintenant.toISOString(), source: texte(entree.source, 60),
      entree_le: '', vu_le: '', secondes: 0, clics: 0, messages: 0, votes: 0, rappels: [], banni: false, desinscrit: false };
    liste.push(i);
  }
  salir(`inscrits-${w.slug}`);
  return i;
}
export function inscritParJeton(s, t) { const j = String(t || ''); if (j.length < 20 || j.length > 80) return null; return inscritsDe(s).find((x) => x.jeton === j) || null; }
export function desinscrire(s, t) { const i = inscritParJeton(s, t); if (!i) return false; i.desinscrit = true; salir(`inscrits-${s}`); return true; }
export function retirerInscrit(s, id) {
  const w = webinaire(s); const liste = inscritsDe(w.slug); const i = liste.findIndex((x) => x.id === id);
  if (i < 0) refus('Inscrit introuvable.', 404);
  const [retire] = liste.splice(i, 1);
  const m = messagesDe(w.slug); m.liste = m.liste.filter((x) => x.inscrit !== retire.id); salir(`messages-${w.slug}`); salir(`inscrits-${w.slug}`);
  return { retire: retire.id };
}
/** Compte la présence : chaque passage de la page ajoute le temps écoulé depuis le précédent, s'il est court. */
export function noterPresence(s, i, maintenant = new Date()) {
  const dernier = i.vu_le ? new Date(i.vu_le).getTime() : 0; const ecart = (maintenant.getTime() - dernier) / 1000;
  if (!i.entree_le) i.entree_le = maintenant.toISOString();
  if (dernier && ecart > 0 && ecart <= 20) i.secondes = Math.round((i.secondes + ecart) * 10) / 10;
  i.vu_le = maintenant.toISOString(); salir(`inscrits-${s}`);
}
export function presents(s, seance = '', maintenant = new Date()) { const limite = maintenant.getTime() - 15000; return inscritsDe(s).filter((i) => i.vu_le && new Date(i.vu_le).getTime() >= limite && (!seance || i.seance === seance)).length; }
export function noterClic(s, i) { i.clics += 1; i.clic_le = new Date().toISOString(); salir(`inscrits-${s}`); }
/** Un score d'engagement de 0 à 100 : la part vue compte le plus, puis le clic sur l'offre, les messages et les votes. */
export function score(w, i) { const part = Math.min(1, i.secondes / Math.max(60, w.duree_min * 60)); return Math.min(100, Math.round(part * 60 + (i.clics ? 25 : 0) + Math.min(i.messages, 5) * 2 + (i.votes ? 5 : 0))); }
export function fichesInscrits(s) {
  const w = webinaire(s);
  return inscritsDe(w.slug).map((i) => ({ id: i.id, prenom: i.prenom, nom: i.nom, email: i.email, telephone: i.telephone, seance: i.seance, inscrit_le: i.inscrit_le, source: i.source || '',
    present: Boolean(i.entree_le), entree_le: i.entree_le, minutes: Math.round(i.secondes / 60), part_vue: Math.min(100, Math.round((i.secondes / Math.max(60, w.duree_min * 60)) * 100)),
    clics: i.clics, messages: i.messages, votes: i.votes, score: score(w, i), banni: i.banni, desinscrit: i.desinscrit, rappels: i.rappels }));
}
export function bilan(s) {
  const f = fichesInscrits(s); const la = f.filter((x) => x.present);
  return { inscrits: f.length, presents: la.length, taux_presence: f.length ? Math.round((la.length / f.length) * 100) : 0, minutes_moyennes: la.length ? Math.round(la.reduce((t, x) => t + x.minutes, 0) / la.length) : 0,
    clics_offre: f.filter((x) => x.clics).length, taux_clic: la.length ? Math.round((f.filter((x) => x.clics).length / la.length) * 100) : 0, messages: f.reduce((t, x) => t + x.messages, 0) };
}

// ---------- Le chat ----------
const MESSAGES_MAX = 3000;
export function ecrireMessage(s, { inscrit = null, animateur = false, contenu, seance = '' }, maintenant = new Date()) {
  const w = webinaire(s);
  const t = texte(contenu, 400);
  if (!t) refus('Message vide.');
  if (!animateur) {
    if (!w.chat) refus('Le chat est fermé pour ce webinaire.', 403);
    if (inscrit.banni) refus('Tu ne peux plus écrire dans ce chat.', 403);
    const dernier = inscrit.message_le ? new Date(inscrit.message_le).getTime() : 0;
    if (maintenant.getTime() - dernier < 2000) refus('Doucement : un message toutes les deux secondes.', 429);
    const bas = t.toLowerCase();
    if (reglages().mots_bannis.some((m) => bas.includes(m))) refus('Ce message contient un mot qui n\'est pas accepté ici.', 422);
    inscrit.message_le = maintenant.toISOString(); inscrit.messages += 1; salir(`inscrits-${w.slug}`);
  }
  const m = messagesDe(w.slug);
  const message = { id: m.suivant++, de: animateur ? (w.animateur || 'Animateur') : inscrit.prenom, inscrit: animateur ? '' : inscrit.id, animateur, texte: t, heure: maintenant.toISOString(), seance: animateur ? seance : (inscrit.seance || ''), masque: false };
  m.liste.push(message);
  if (m.liste.length > MESSAGES_MAX) m.liste.splice(0, m.liste.length - MESSAGES_MAX);
  salir(`messages-${w.slug}`);
  return message;
}
export function messagesDepuis(s, depuis = 0, { seance = '', tout = false } = {}) {
  return messagesDe(s).liste.filter((m) => m.id > depuis && (tout || !m.masque) && (tout || (m.seance || '') === (seance || '') || (m.animateur && !m.seance))).slice(-200)
    .map((m) => ({ id: m.id, de: m.de, animateur: m.animateur, texte: m.texte, heure: m.heure, ...(tout ? { inscrit: m.inscrit, masque: m.masque, seance: m.seance } : {}) }));
}
/** Les identifiants des messages masqués par l'animateur, pour que les salles les retirent. */
export function messagesMasques(s) { return messagesDe(s).liste.filter((m) => m.masque).map((m) => m.id).slice(-200); }

// ---------- La régie : ce que l'animateur commande pendant le direct ----------
export function regie(s, commande, donnees = {}, maintenant = new Date()) {
  const w = webinaire(s); const e = w.etat;
  const directSeulement = () => { if (w.mode !== 'direct') refus('Un webinaire automatisé se déroule tout seul : il n\'y a pas de régie.'); };
  switch (commande) {
    case 'demarrer': directSeulement(); if (!w.video) refus('Colle d\'abord le lien YouTube du direct dans le webinaire.'); e.phase = 'direct'; e.demarre_le = maintenant.toISOString(); e.termine_le = ''; break;
    case 'terminer': directSeulement(); e.phase = 'termine'; e.termine_le = maintenant.toISOString(); e.offre_visible = false; if (e.sondage) e.sondage.ouvert = false; break;
    case 'rouvrir': directSeulement(); e.phase = 'avant'; e.demarre_le = ''; e.termine_le = ''; break;
    case 'offre': directSeulement(); if (donnees.visible && !(w.offre && w.offre.url)) refus('Ce webinaire n\'a pas encore d\'offre avec son lien.'); e.offre_visible = Boolean(donnees.visible); break;
    case 'epingler': e.epingle = texte(donnees.texte, 300); break;
    case 'sondage': {
      const question = texte(donnees.question, 200); const choix = (Array.isArray(donnees.choix) ? donnees.choix : []).map((c) => texte(c, 80)).filter(Boolean).slice(0, 6);
      if (!question || choix.length < 2) refus('Un sondage a besoin d\'une question et d\'au moins deux réponses.');
      e.sondage = { id: jeton(6), question, choix, votes: {}, ouvert: true, lance_le: maintenant.toISOString() }; break;
    }
    case 'fermer-sondage': if (e.sondage) e.sondage.ouvert = false; break;
    case 'retirer-sondage': e.sondage = null; break;
    case 'masquer': { const m = messagesDe(w.slug).liste.find((x) => x.id === Number(donnees.message)); if (!m) refus('Message introuvable.', 404); m.masque = donnees.masque !== false; salir(`messages-${w.slug}`); break; }
    case 'bannir': { const i = inscritsDe(w.slug).find((x) => x.id === donnees.inscrit); if (!i) refus('Inscrit introuvable.', 404); i.banni = donnees.banni !== false; if (i.banni) for (const m of messagesDe(w.slug).liste) if (m.inscrit === i.id) m.masque = true; salir(`inscrits-${w.slug}`); salir(`messages-${w.slug}`); break; }
    case 'message': return { message: ecrireMessage(w.slug, { animateur: true, contenu: donnees.texte, seance: texte(donnees.seance, 40) }, maintenant) };
    default: refus('Commande de régie inconnue.');
  }
  salir('webinaires');
  return { etat: e };
}
export function voter(s, inscrit, sondage, choix) {
  const w = webinaire(s); const sd = w.etat.sondage;
  if (!sd || sd.id !== sondage || !sd.ouvert) refus('Ce sondage est fermé.', 409);
  const n = Number(choix); if (!Number.isInteger(n) || n < 0 || n >= sd.choix.length) refus('Réponse inconnue.');
  if (sd.votes[inscrit.id] === undefined) { inscrit.votes += 1; salir(`inscrits-${w.slug}`); }
  sd.votes[inscrit.id] = n; salir('webinaires');
  return { vote: n };
}
export function sondagePublic(w, inscrit) {
  const sd = w.etat && w.etat.sondage; if (!sd) return null;
  const comptes = sd.choix.map((_, k) => Object.values(sd.votes).filter((v) => v === k).length);
  const monVote = inscrit && sd.votes[inscrit.id] !== undefined ? sd.votes[inscrit.id] : null;
  // Les résultats se voient après avoir voté, ou quand le sondage est fermé.
  return { id: sd.id, question: sd.question, choix: sd.choix, ouvert: sd.ouvert, mon_vote: monVote, resultats: monVote !== null || !sd.ouvert ? comptes : null, total: comptes.reduce((a, b) => a + b, 0) };
}

// ---------- Les rappels par mail : qui doit recevoir quoi, maintenant ----------
/** Les mails à envoyer à cet instant. Chaque mail n'est proposé qu'une fois : il est noté dès qu'il est rendu ici. */
export function rappelsDus(maintenant = new Date(), plafond = 40) {
  const dus = [];
  for (const w of listerWebinaires()) {
    const r = w.rappels || {}; if (!RAPPELS.some((k) => r[k])) continue;
    for (const i of inscritsDe(w.slug)) {
      if (dus.length >= plafond) return dus;
      if (i.desinscrit) continue;
      const debut = new Date(w.mode === 'automatise' ? i.seance : w.debut).getTime(); if (!debut) continue;
      const avant = (debut - maintenant.getTime()) / 60000; const fin = debut + w.duree_min * 60000;
      const deja = (k) => (i.rappels || []).includes(k);
      let quoi = '';
      if (r.confirmation && !deja('confirmation')) quoi = 'confirmation';
      else if (r.debut && !deja('debut') && avant <= 5 && avant > -30) quoi = 'debut';
      else if (r.heure && !deja('heure') && avant <= 60 && avant > 10) quoi = 'heure';
      else if (r.veille && !deja('veille') && avant <= 24 * 60 && avant > 3 * 60) quoi = 'veille';
      else if (r.replay && w.replay && !deja('replay') && maintenant.getTime() > fin + 30 * 60000 && maintenant.getTime() < fin + 72 * 3600000 && (w.mode === 'automatise' || w.etat.phase === 'termine')) quoi = 'replay';
      if (!quoi) continue;
      i.rappels = [...(i.rappels || []), quoi]; salir(`inscrits-${w.slug}`);
      dus.push({ webinaire: w, inscrit: i, quoi });
    }
  }
  return dus;
}
/** Si l'envoi a échoué, le rappel pourra être proposé de nouveau. */
export function rappelRate(s, i, quoi) { i.rappels = (i.rappels || []).filter((r) => r !== quoi); salir(`inscrits-${s}`); }
