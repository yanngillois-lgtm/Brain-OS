#!/usr/bin/env node
// Brain OS — pack Webinaire : le serveur de webinaire, à poser sur un petit serveur (VPS).
//
// Il sert les pages publiques (inscription, salle, replay) et une régie protégée par une clé, que Jarvis pilote à distance.
// Il ne dépend que de Node, et il ne connaît rien du Brain : seuls les webinaires, leurs inscrits et leur chat vivent ici.
//
//   node serveur.mjs            démarre le serveur (derrière un proxy HTTPS : voir le skill installer-webinaire)
//   node serveur.mjs cle        crée la clé de la régie et l'affiche une seule fois
//   node serveur.mjs courrier   range la clé du service d'envoi de mails (saisie cachée)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as d from './donnees.mjs';
import { courrierPret, envoyer, fournisseur, FOURNISSEURS, mailRappel, oublierCle, rangerCle } from './courrier.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ICI, 'public');
const VERSION = (() => { try { return fs.readFileSync(path.join(ICI, '..', 'VERSION'), 'utf8').trim(); } catch { return ''; } })();
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const SECURITE = {
  'content-security-policy': "default-src 'self'; frame-src https://www.youtube-nocookie.com; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

// ---------- Limites : pas plus de tant de demandes par adresse et par minute ----------
const compteurs = new Map();
function limite(cle, max, fenetreMs) {
  const t = Date.now(); const c = compteurs.get(cle);
  if (!c || t - c.t > fenetreMs) { compteurs.set(cle, { n: 1, t }); return true; }
  c.n += 1; return c.n <= max;
}
const menage = setInterval(() => { const t = Date.now(); for (const [k, c] of compteurs) if (t - c.t > 15 * 60000) compteurs.delete(k); }, 60000); menage.unref();
function adresseDe(req) {
  if (process.env.BRAIN_WEBINAIRE_PROXY === '1') { const x = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean).pop(); if (x) return x; }
  return req.socket.remoteAddress || '?';
}

function repondre(res, statut, corps, entetes = {}) {
  const texte = typeof corps === 'string' ? corps : JSON.stringify(corps);
  res.writeHead(statut, { 'content-type': typeof corps === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SECURITE, ...entetes });
  res.end(texte);
}
function fichier(res, nom) {
  const f = path.join(PUBLIC, nom);
  if (!f.startsWith(PUBLIC + path.sep) || !fs.existsSync(f)) return repondre(res, 404, 'Page introuvable.');
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': nom.endsWith('.html') ? 'no-store' : 'public, max-age=300', ...SECURITE });
  fs.createReadStream(f).pipe(res);
}
function lireCorps(req) {
  return new Promise((ok, non) => {
    let taille = 0; const morceaux = [];
    req.on('data', (m) => { taille += m.length; if (taille > 32768) { non(new d.Refus('Demande trop grosse.', 413)); req.destroy(); } else morceaux.push(m); });
    req.on('end', () => { if (!morceaux.length) return ok({}); try { const o = JSON.parse(Buffer.concat(morceaux).toString('utf8')); ok(o && typeof o === 'object' && !Array.isArray(o) ? o : {}); } catch { non(new d.Refus('Demande illisible.')); } });
    req.on('error', () => non(new d.Refus('Demande interrompue.')));
  });
}

// ---------- Ce que le public voit d'un webinaire ----------
function fichePublique(w) {
  return { slug: w.slug, titre: w.titre, sous_titre: w.sous_titre, description: w.description, animateur: w.animateur, mode: w.mode, debut: w.debut, duree_min: w.duree_min, fuseau: w.fuseau,
    seances: d.prochainesSeances(w, new Date(), 6), couleurs: w.couleurs || {}, demander_telephone: w.demander_telephone, phase: w.mode === 'direct' ? w.etat.phase : '', replay: w.replay };
}
function vueSalle(w, inscrit, depuis) {
  const maintenant = new Date(); const s = d.situation(w, inscrit, maintenant);
  if (s.phase === 'direct') d.noterPresence(w.slug, inscrit, maintenant);
  const replay = s.phase === 'termine' && w.replay;
  const video = s.phase === 'direct' ? w.video : replay ? (w.replay_video || w.video) : '';
  const v = { titre: w.titre, animateur: w.animateur, mode: w.mode, phase: s.phase, debut: s.debut, duree_min: w.duree_min, maintenant: maintenant.toISOString(), video, position: s.position, replay: Boolean(replay),
    chat: w.chat && !inscrit.banni, epingle: w.etat.epingle || '', sondage: s.phase === 'direct' ? d.sondagePublic(w, inscrit) : null,
    offre: s.offre ? { titre: w.offre.titre, texte: w.offre.texte, bouton: w.offre.bouton } : null, couleurs: w.couleurs || {}, moi: { prenom: inscrit.prenom },
    messages: s.phase === 'avant' && w.mode === 'automatise' ? [] : d.messagesDepuis(w.slug, depuis, { seance: inscrit.seance || '' }), masques: d.messagesMasques(w.slug) };
  if (w.montrer_presents && s.phase === 'direct') v.presents = d.presents(w.slug, inscrit.seance || '', maintenant);
  return v;
}

// ---------- La régie (Jarvis) ----------
function ficheRegie(w) {
  const sd = w.etat.sondage; const resultats = sd ? sd.choix.map((_, k) => Object.values(sd.votes).filter((x) => x === k).length) : [];
  const sondage = sd ? { id: sd.id, question: sd.question, choix: sd.choix, ouvert: sd.ouvert, resultats, total: resultats.reduce((a, b) => a + b, 0) } : null;
  return { ...w, etat: { ...w.etat, sondage },
    bilan: d.bilan(w.slug), presents: d.presents(w.slug), prochaines: d.prochainesSeances(w, new Date(), 4) };
}
async function regie(req, res, url, morceaux) {
  const ip = adresseDe(req);
  const echecs = compteurs.get(`adm-ko:${ip}`);
  if (echecs && echecs.n > 10 && Date.now() - echecs.t < 10 * 60000) return repondre(res, 429, { erreur: 'Trop d\'essais. Réessaie dans dix minutes.' });
  if (!d.cleValable(req.headers['x-cle-webinaire'])) { limite(`adm-ko:${ip}`, 10, 10 * 60000); return repondre(res, 401, { erreur: 'Clé de régie refusée.' }); }
  const corps = req.method === 'POST' ? await lireCorps(req) : {};
  const [, , , quoi, slug, action] = morceaux; // /api/admin/<quoi>/<slug>/<action>
  const R = d.reglages();
  if (quoi === 'etat' && req.method === 'GET') return repondre(res, 200, { version: VERSION, reglages: R, courrier: { pret: courrierPret(), service: FOURNISSEURS[fournisseur()] || '' }, webinaires: d.listerWebinaires().map(ficheRegie) });
  if (quoi === 'reglages' && req.method === 'POST') return repondre(res, 200, { reglages: d.reglerServeur(corps) });
  if (quoi === 'essai-mail' && req.method === 'POST') {
    const a = d.mailPropre(corps.a); if (!a) throw new d.Refus('Donne l\'adresse qui reçoit le mail d\'essai.');
    return repondre(res, 200, await envoyer({ a, sujet: 'Essai de ton serveur de webinaire', texte: 'Ce mail confirme que ton serveur de webinaire sait envoyer des mails.', html: '<p>Ce mail confirme que ton serveur de webinaire sait envoyer des mails.</p>', expediteur_nom: R.expediteur_nom, expediteur_mail: R.expediteur_mail }));
  }
  if (quoi !== 'webinaires') return repondre(res, 404, { erreur: 'Demande inconnue.' });
  if (!slug && req.method === 'POST') return repondre(res, 200, { webinaire: ficheRegie(d.creerWebinaire(corps)) });
  if (!slug) return repondre(res, 404, { erreur: 'Demande inconnue.' });
  if (req.method === 'GET') {
    if (action === 'inscrits') return repondre(res, 200, { inscrits: d.fichesInscrits(slug), bilan: d.bilan(slug) });
    if (action === 'direct') { const w = d.webinaire(slug); return repondre(res, 200, { webinaire: ficheRegie(w), messages: d.messagesDepuis(slug, Number(url.searchParams.get('depuis')) || 0, { tout: true }) }); }
    if (!action) return repondre(res, 200, { webinaire: ficheRegie(d.webinaire(slug)) });
  } else {
    if (!action) return repondre(res, 200, { webinaire: ficheRegie(d.modifierWebinaire(slug, corps)) });
    if (action === 'archiver') return repondre(res, 200, d.archiverWebinaire(slug));
    if (action === 'effacer') return repondre(res, 200, d.effacerDonnees(slug));
    if (action === 'retirer-inscrit') return repondre(res, 200, d.retirerInscrit(slug, String(corps.id || '')));
    if (action === 'regie') { const { commande, ...reste } = corps; const r = d.regie(slug, String(commande || ''), reste); return repondre(res, 200, { ...r, webinaire: ficheRegie(d.webinaire(slug)) }); }
  }
  return repondre(res, 404, { erreur: 'Demande inconnue.' });
}

async function traiter(req, res) {
  const url = new URL(req.url, 'http://local'); const chemin = decodeURIComponent(url.pathname); const morceaux = chemin.split('/');
  const ip = adresseDe(req);
  if (!['GET', 'POST'].includes(req.method)) return repondre(res, 405, 'Méthode refusée.');
  if (!limite(`tout:${ip}`, 1500, 60000)) return repondre(res, 429, { erreur: 'Trop de demandes. Patiente un instant.' });
  if (chemin === '/sante') return repondre(res, 200, { ok: true });
  if (req.method === 'GET' && (chemin === '/webinaire.css' || chemin === '/webinaire.js')) return fichier(res, chemin.slice(1));
  if (req.method === 'GET' && chemin === '/') return fichier(res, 'page.html');
  if (req.method === 'GET' && /^\/w\/[a-z0-9-]{1,70}(\/(salle|desinscription))?\/?$/.test(chemin)) return fichier(res, 'page.html');
  if (chemin.startsWith('/api/admin/')) return regie(req, res, url, morceaux);
  if (morceaux[1] === 'api' && morceaux[2] === 'w' && morceaux[3]) {
    const slug = morceaux[3]; const action = morceaux[4] || ''; const w = d.webinaire(slug);
    if (req.method === 'GET' && !action) return repondre(res, 200, { webinaire: fichePublique(w) });
    if (req.method === 'POST' && action === 'inscription') {
      if (!limite(`ins:${ip}`, 20, 10 * 60000)) return repondre(res, 429, { erreur: 'Trop d\'inscriptions depuis cette connexion. Réessaie dans quelques minutes.' });
      const corps = await lireCorps(req);
      if (corps.site) return repondre(res, 200, { jeton: '' }); // champ piège : un robot l'a rempli
      const i = d.inscrire(slug, corps);
      return repondre(res, 200, { jeton: i.jeton, prenom: i.prenom, seance: i.seance });
    }
    const inscrit = d.inscritParJeton(slug, req.headers['x-jeton']);
    if (!inscrit) return repondre(res, 401, { erreur: 'Lien d\'accès inconnu. Inscris-toi pour entrer dans la salle.' });
    if (req.method === 'GET' && action === 'salle') return repondre(res, 200, vueSalle(w, inscrit, Number(url.searchParams.get('depuis')) || 0));
    if (req.method === 'POST') {
      const corps = await lireCorps(req);
      if (action === 'message') { const s = d.situation(w, inscrit); if (s.phase !== 'direct') throw new d.Refus('Le chat ouvre avec le direct.', 409); return repondre(res, 200, { message: d.ecrireMessage(slug, { inscrit, contenu: corps.texte }).id }); }
      if (action === 'vote') return repondre(res, 200, d.voter(slug, inscrit, String(corps.sondage || ''), corps.choix));
      if (action === 'clic') { const s = d.situation(w, inscrit); if (!s.offre) throw new d.Refus('Cette offre n\'est pas ouverte.', 409); d.noterClic(slug, inscrit); return repondre(res, 200, { url: w.offre.url }); }
      if (action === 'desinscription') return repondre(res, 200, { desinscrit: d.desinscrire(slug, inscrit.jeton) });
    }
  }
  return repondre(res, 404, { erreur: 'Page introuvable.' });
}

// ---------- Les rappels par mail : un tour par minute ----------
let tourEnCours = false;
export async function tourDesRappels(maintenant = new Date()) {
  const R = d.reglages();
  if (tourEnCours || !courrierPret() || !R.expediteur_mail || !R.adresse) return { envoyes: 0 };
  tourEnCours = true; let envoyes = 0;
  try {
    for (const { webinaire: w, inscrit, quoi } of d.rappelsDus(maintenant, 40)) {
      try { await envoyer({ a: inscrit.email, nom: inscrit.prenom, ...mailRappel(w, inscrit, quoi, R.adresse), expediteur_nom: R.expediteur_nom, expediteur_mail: R.expediteur_mail }); envoyes += 1; } catch { d.rappelRate(w.slug, inscrit, quoi); break; }
    }
  } finally { tourEnCours = false; }
  return { envoyes };
}

export function demarrer({ port = Number(process.env.BRAIN_WEBINAIRE_PORT) || 4180, hote = process.env.BRAIN_WEBINAIRE_HOTE || '127.0.0.1', rappels = true } = {}) {
  const serveur = http.createServer((req, res) => {
    traiter(req, res).catch((e) => { if (res.headersSent) return res.end(); repondre(res, e instanceof d.Refus ? e.statut : 500, { erreur: e instanceof d.Refus ? e.message : 'Le serveur a eu un souci. Réessaie.' }); });
  });
  serveur.requestTimeout = 15000; serveur.headersTimeout = 10000;
  const minuteur = rappels ? setInterval(() => { tourDesRappels().catch(() => {}); }, 60000) : null; if (minuteur) minuteur.unref();
  serveur.on('close', () => { clearInterval(minuteur); d.sauver(); });
  return new Promise((ok) => serveur.listen(port, hote, () => ok(serveur)));
}

// ---------- Lancé à la main ----------
function saisieCachee(question) {
  return new Promise((ok) => {
    process.stdout.write(question); const e = process.stdin; let v = '';
    if (!e.isTTY) { e.setEncoding('utf8'); e.once('data', (t) => ok(String(t).split(/\r?\n/)[0])); return; }
    e.setRawMode(true); e.resume(); e.setEncoding('utf8');
    const lire = (c) => { for (const k of c) { if (k === '\r' || k === '\n') { e.setRawMode(false); e.pause(); e.off('data', lire); process.stdout.write('\n'); return ok(v); } if (k === '\u0003') { e.setRawMode(false); process.exit(1); } if (k === '\u007f' || k === '\b') v = v.slice(0, -1); else v += k; } };
    e.on('data', lire);
  });
}
async function principal() {
  const [commande, arg] = process.argv.slice(2);
  if (commande === 'cle') {
    process.stdout.write(`Clé de la régie (notée nulle part ailleurs, à coller une seule fois dans Jarvis › Webinaires) :\n\n  ${d.creerCle()}\n\nUne nouvelle clé remplace l'ancienne.\n`); return;
  }
  if (commande === 'courrier') {
    if (arg === 'oublier') { oublierCle(); process.stdout.write('Clé d\'envoi oubliée : plus aucun mail ne part.\n'); return; }
    const nom = arg || 'brevo';
    rangerCle(nom, await saisieCachee(`Colle la clé ${FOURNISSEURS[nom] || nom} (elle ne s'affiche pas), puis Entrée : `));
    process.stdout.write('Clé rangée sur ce serveur. Règle l\'adresse d\'expédition depuis Jarvis › Webinaires.\n'); return;
  }
  if (commande && commande !== 'demarrer') { process.stdout.write('Commandes : (rien) pour démarrer · cle · courrier [brevo|resend|oublier]\n'); return; }
  if (!d.cleExiste()) process.stdout.write('Aucune clé de régie : lance « node serveur.mjs cle » pour que Jarvis puisse piloter ce serveur.\n');
  const s = await demarrer();
  process.stdout.write(`Serveur de webinaire ${VERSION} à l'écoute sur ${s.address().address}:${s.address().port}\n`);
  const arret = () => { d.sauver(); s.close(() => process.exit(0)); setTimeout(() => process.exit(0), 2000).unref(); };
  process.on('SIGTERM', arret); process.on('SIGINT', arret);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal().catch((e) => { process.stderr.write(`${e.message}\n`); process.exit(1); });
