// Brain OS — les comptes Google (Agenda et Gmail), reliés depuis cet ordinateur.
//
// Sécurité, par construction :
// - la connexion se fait dans le navigateur de la personne, sur la page de Google : l'assistant ne voit jamais son mot de passe ;
// - le jeton de Google reste dans le dossier privé de la machine (~/.brain-os/google), jamais dans le Brain ni sur GitHub ;
// - la réponse de Google arrive sur une adresse de cet ordinateur seulement (127.0.0.1), protégée par un code à usage unique (PKCE) ;
// - les droits demandés : lire l'agenda, gérer ses rendez-vous, lire et ranger les mails (jamais d'effacement définitif).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { ErreurBrain, dossierPrive, ecrireJson, erreur, lireJson } from './base.mjs';

// Pour les tests : un faux Google local remplace toutes les adresses.
const BASE = process.env.BRAIN_OS_GOOGLE_BASE || '';
export const URLS = BASE
  ? { auth: `${BASE}/auth`, jeton: `${BASE}/token`, revoquer: `${BASE}/revoke`, profil: `${BASE}/userinfo`, agenda: `${BASE}/calendar/v3`, gmail: `${BASE}/gmail/v1` }
  : {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth',
    jeton: 'https://oauth2.googleapis.com/token',
    revoquer: 'https://oauth2.googleapis.com/revoke',
    profil: 'https://openidconnect.googleapis.com/v1/userinfo',
    agenda: 'https://www.googleapis.com/calendar/v3',
    gmail: 'https://gmail.googleapis.com/gmail/v1',
  };
export const DROITS = [
  'openid', 'email',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.modify',
];
export const SERVICES = ['agenda', 'mails'];

const dossier = () => path.join(dossierPrive(), 'google');
const fichierClient = () => path.join(dossier(), 'client.json');
const fichierComptes = () => path.join(dossier(), 'comptes.json');

/** Écrit un fichier lisible par cette session Windows / cet utilisateur seulement. */
export function ecrirePrive(f, objet) {
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  ecrireJson(f, objet);
  try { fs.chmodSync(f, 0o600); } catch { /* Windows : le dossier personnel est déjà réservé à l'utilisateur */ }
}
/** Le nom de fichier d'un compte : une empreinte, pour ne pas écrire l'adresse mail en clair dans les noms. */
export const cleCompte = (email) => crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex').slice(0, 16);
const b64url = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- L'application Google de la personne (créée une fois dans Google Cloud) ----------

export function clientConfigure() {
  const c = lireJson(fichierClient(), null);
  return Boolean(c && c.client_id && c.client_secret);
}
function lireClient() {
  const c = lireJson(fichierClient(), null);
  if (!c || !c.client_id) erreur('L\'accès Google n\'est pas encore préparé. Suis le pas-à-pas « Relier Google » (page Agenda de ton interface), puis donne le fichier téléchargé.');
  return c;
}
/** Range le fichier « client OAuth » téléchargé depuis Google Cloud (type « Application de bureau »). */
export function enregistrerClient(texte) {
  let j;
  try { j = JSON.parse(String(texte || '').trim()); } catch { erreur('Ce n\'est pas le bon fichier : il doit s\'agir du fichier JSON téléchargé depuis Google Cloud (Identifiants → ID client OAuth).'); }
  const c = j.installed || j;
  if (j.web) erreur('Cet identifiant est de type « Application Web ». Crée un ID client de type « Application de bureau », puis télécharge son fichier.');
  if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(String(c.client_id || '')) || !/^[\w-]{10,100}$/.test(String(c.client_secret || ''))) {
    erreur('Le fichier ne contient pas d\'identifiant client Google valable.');
  }
  ecrirePrive(fichierClient(), { client_id: c.client_id, client_secret: c.client_secret, projet: c.project_id || '' });
  return { enregistre: true, projet: c.project_id || '' };
}

// ---------- Les comptes ----------

export function lireComptes() {
  const l = lireJson(fichierComptes(), []);
  return Array.isArray(l) ? l : [];
}
function ecrireComptes(l) { ecrirePrive(fichierComptes(), l); }
/** Ce que l'interface et l'assistant peuvent voir d'un compte : jamais le jeton. */
export function listerComptes() {
  return lireComptes().map(({ jeton, ...c }) => ({ ...c, services: Array.isArray(c.services) ? c.services : SERVICES }));
}
export function trouverCompte(email) {
  const c = lireComptes().find((x) => x.email.toLowerCase() === String(email || '').toLowerCase());
  if (!c) erreur(`Aucun compte Google relié pour ${email}.`);
  return c;
}
export function reglerCompte(email, { domaine, services } = {}) {
  const l = lireComptes(); const c = l.find((x) => x.email.toLowerCase() === String(email || '').toLowerCase());
  if (!c) erreur(`Aucun compte Google relié pour ${email}.`);
  if (typeof domaine === 'string') c.domaine = domaine.replace(/[^\w-]/g, '').slice(0, 80);
  if (Array.isArray(services)) c.services = SERVICES.filter((s) => services.includes(s));
  ecrireComptes(l);
  return listerComptes().find((x) => x.email === c.email);
}
export const sert = (compte, service) => !Array.isArray(compte.services) || compte.services.includes(service);

/** Retire un compte : Google oublie l'accès, et la copie locale de son agenda et de ses mails est effacée de cet ordinateur. */
export async function deconnecter(email) {
  const c = trouverCompte(email);
  try { await fetch(URLS.revoquer, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: c.jeton }), signal: AbortSignal.timeout(10000) }); } catch { /* hors ligne : l'accès reste révocable depuis le compte Google */ }
  ecrireComptes(lireComptes().filter((x) => x.email !== c.email));
  for (const d of ['agenda', 'courrier']) fs.rmSync(path.join(dossierPrive(), d, `${cleCompte(c.email)}.json`), { force: true });
  for (const f of ['inventaire', 'dernier-geste']) fs.rmSync(path.join(dossierPrive(), 'courrier', `${cleCompte(c.email)}-${f}.json`), { force: true });
  acces.delete(c.email);
  return { retire: c.email };
}

// ---------- Relier un compte : la page de Google s'ouvre dans le navigateur ----------

async function demanderJeton(corps) {
  let r;
  try {
    r = await fetch(URLS.jeton, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(corps), signal: AbortSignal.timeout(20000) });
  } catch (e) {
    const x = new ErreurBrain(`Google ne répond pas (connexion internet ?) : ${e.message}`); x.statut = 0; throw x;
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new ErreurBrain(`Google a refusé : ${j.error_description || j.error || r.status}`); e.code = j.error; throw e; }
  return j;
}

/**
 * Prépare la connexion d'un compte. Rend { url, fin } : `url` est la page de Google à ouvrir, `fin` se résout avec le
 * compte relié quand la personne a dit oui (ou échoue au bout de 10 minutes).
 */
export function demarrerConnexion({ domaine = '', delai = 10 * 60 * 1000 } = {}) {
  const client = lireClient();
  const verifieur = b64url(crypto.randomBytes(32));
  const defi = b64url(crypto.createHash('sha256').update(verifieur).digest());
  const etatOauth = b64url(crypto.randomBytes(18));
  const serveur = http.createServer();
  return new Promise((pret, rate) => {
    serveur.on('error', rate);
    serveur.listen(0, '127.0.0.1', () => {
      const retour = `http://127.0.0.1:${serveur.address().port}/`;
      const url = `${URLS.auth}?${new URLSearchParams({
        client_id: client.client_id, redirect_uri: retour, response_type: 'code', scope: DROITS.join(' '), access_type: 'offline', prompt: 'consent',
        code_challenge: defi, code_challenge_method: 'S256', state: etatOauth, include_granted_scopes: 'true',
      })}`;
      const fin = new Promise((ok, ko) => {
        const minuteur = setTimeout(() => { serveur.close(); ko(new ErreurBrain('Connexion abandonnée : la page de Google est restée sans réponse 10 minutes.')); }, delai);
        minuteur.unref();
        serveur.on('request', async (req, res) => {
          const u = new URL(req.url, retour);
          const page = (titre, texte) => {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'cache-control': 'no-store' });
            res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Brain OS</title><body style="font-family:system-ui,sans-serif;background:#020617;color:#f8fafc;padding:4em;line-height:1.5"><h1>${echapper(titre)}</h1><p>${echapper(texte)}</p></body></html>`);
          };
          if (u.pathname !== '/' || u.searchParams.get('state') !== etatOauth) { res.writeHead(404); res.end(); return; }
          clearTimeout(minuteur); serveur.close();
          if (u.searchParams.get('error') || !u.searchParams.get('code')) { page('Connexion annulée', 'Rien n\'a été relié. Tu peux fermer cet onglet.'); ko(new ErreurBrain('Connexion annulée sur la page de Google.')); return; }
          try {
            const compte = await terminerConnexion(client, u.searchParams.get('code'), verifieur, retour, domaine);
            page('C\'est relié', `${compte.email} est relié à ton assistant. Tu peux fermer cet onglet.`);
            ok(compte);
          } catch (e) { page('La connexion a échoué', e.message); ko(e); }
        });
      });
      fin.catch(() => {});
      pret({ url, fin });
    });
  });
}

async function terminerConnexion(client, code, verifieur, retour, domaine) {
  const j = await demanderJeton({ grant_type: 'authorization_code', code, code_verifier: verifieur, client_id: client.client_id, client_secret: client.client_secret, redirect_uri: retour });
  if (!j.refresh_token) erreur('Google n\'a pas donné d\'accès durable. Retire l\'accès de « Brain OS » dans ton compte Google (Sécurité → Applications tierces), puis recommence.');
  const accordes = String(j.scope || '').split(/\s+/);
  const r = await fetch(URLS.profil, { headers: { authorization: `Bearer ${j.access_token}` }, signal: AbortSignal.timeout(15000) });
  const profil = await r.json().catch(() => ({}));
  if (!profil.email) erreur('Google n\'a pas donné l\'adresse du compte.');
  const services = [
    accordes.some((s) => s.includes('calendar')) ? 'agenda' : null,
    accordes.some((s) => s.includes('gmail')) ? 'mails' : null,
  ].filter(Boolean);
  const l = lireComptes(); const ancien = l.find((x) => x.email.toLowerCase() === profil.email.toLowerCase());
  const compte = {
    fournisseur: 'google', email: profil.email, domaine: (ancien && ancien.domaine) || String(domaine || '').replace(/[^\w-]/g, '').slice(0, 80),
    services, // se reconnecter, c'est redonner ses droits : les services suivent ce que Google vient d'accorder
    droits: accordes, ajoute: (ancien && ancien.ajoute) || new Date().toISOString(), statut: 'ok', jeton: j.refresh_token,
  };
  ecrireComptes([...l.filter((x) => x !== ancien), compte]);
  acces.set(compte.email, { jeton: j.access_token, fin: Date.now() + (Number(j.expires_in) || 3000) * 1000 - 60000 });
  const { jeton, ...visible } = compte;
  return visible;
}

/** Ouvre une adresse dans le navigateur par défaut (comme le lancement de l'interface). */
export function ouvrirNavigateur(url) {
  const [commande, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(commande, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); return true; } catch { return false; }
}

// ---------- Les appels à Google ----------

const acces = new Map(); // email → { jeton, fin } : en mémoire seulement
async function jetonAcces(email) {
  const deja = acces.get(email);
  if (deja && deja.fin > Date.now()) return deja.jeton;
  const c = trouverCompte(email); const client = lireClient();
  try {
    const j = await demanderJeton({ grant_type: 'refresh_token', refresh_token: c.jeton, client_id: client.client_id, client_secret: client.client_secret });
    acces.set(c.email, { jeton: j.access_token, fin: Date.now() + (Number(j.expires_in) || 3000) * 1000 - 60000 });
    if (c.statut !== 'ok') marquer(c.email, 'ok');
    return j.access_token;
  } catch (e) {
    if (e.code === 'invalid_grant') { marquer(c.email, 'a-reconnecter'); erreur(`L'accès à ${c.email} a expiré ou a été retiré. Reconnecte ce compte (page Agenda).`); }
    throw e;
  }
}
function marquer(email, statut) {
  const l = lireComptes(); const c = l.find((x) => x.email === email);
  if (c) { c.statut = statut; ecrireComptes(l); }
}

/**
 * Un appel à une API Google pour un compte. Rend le JSON de la réponse.
 * `params` : objet (un tableau donne plusieurs fois le même paramètre). Les erreurs portent `statut`.
 */
export async function appelGoogle(email, methode, url, { params, corps, essai = 0 } = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === '') continue;
    for (const x of Array.isArray(v) ? v : [v]) q.append(k, String(x));
  }
  const adresse = q.toString() ? `${url}?${q}` : url;
  const jeton = await jetonAcces(email);
  let r;
  try {
    r = await fetch(adresse, {
      method: methode, headers: { authorization: `Bearer ${jeton}`, ...(corps ? { 'content-type': 'application/json' } : {}) },
      body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(30000),
    });
  } catch (e) {
    if (essai < 1) return appelGoogle(email, methode, url, { params, corps, essai: essai + 1 });
    const x = new ErreurBrain(`Google ne répond pas (connexion internet ?) : ${e.message}`); x.statut = 0; throw x;
  }
  if (r.status === 401 && essai < 1) { acces.delete(email); return appelGoogle(email, methode, url, { params, corps, essai: essai + 1 }); }
  if ((r.status === 429 || r.status >= 500) && essai < 2) {
    await new Promise((ok) => { setTimeout(ok, 1000 * (essai + 1)); });
    return appelGoogle(email, methode, url, { params, corps, essai: essai + 1 });
  }
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  // Trop de demandes d'un coup : Google répond 403 « Quota exceeded » ou « Rate limit ». On patiente, puis on reprend.
  const message = String((j.error && j.error.message) || '');
  if (r.status === 403 && /quota|rate ?limit/i.test(message) && essai < 4) {
    await new Promise((ok) => { setTimeout(ok, (Number(process.env.BRAIN_OS_GOOGLE_PAUSE) || 5000) * 2 ** essai); });
    return appelGoogle(email, methode, url, { params, corps, essai: essai + 1 });
  }
  if (!r.ok) {
    const x = new ErreurBrain(`Google a refusé (${r.status}) : ${(j.error && (j.error.message || j.error)) || 'erreur inconnue'}`);
    x.statut = r.status; throw x;
  }
  return j;
}
