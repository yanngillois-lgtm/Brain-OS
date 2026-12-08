// Brain OS — Croissance : le connecteur Instagram (API officielle « Instagram avec connexion Instagram », graph.instagram.com).
// Règles relues dans la documentation de Meta le 2026-12-08 (version v27.0). Chaque personne utilise SA propre application
// Meta : pour son propre compte professionnel, aucun examen de Meta n'est nécessaire.
// Limites connues, dites telles quelles : un reel part d'un fichier de l'ordinateur par envoi direct à Meta ; une image ou
// un carrousel demande une adresse publique, ce que Brain OS ne fournit pas encore.
import fs from 'node:fs';
import { ErreurBrain } from '../../base.mjs';

export const NOM = 'Instagram';
export const VERSION = 'v27.0';
export const FORME_JETON = /^[A-Za-z0-9_\-.]{40,600}$/;
export const DUREE_JETON = 60 * 86400;
export const CAPACITES = { publier: ['reel'], programmer: 'par Brain OS, à l\'heure dite, ordinateur allumé', mesures: true, a_la_main: ['carrousel', 'story', 'post'] };
export const ETAPES = [
  'Ton compte Instagram doit être professionnel (Créateur ou Entreprise) : dans Instagram → Paramètres → Type de compte.',
  'Va sur developers.facebook.com → Mes applications → Créer une application, type « Entreprise ». C\'est gratuit.',
  'Dans l\'application : ajoute le produit « Instagram », puis ouvre « Configuration de l\'API avec connexion Instagram ».',
  'Ajoute ton compte Instagram, puis clique « Générer un jeton » à côté de lui et accepte les autorisations.',
  'Copie le jeton et colle-le ici. Il reste sur ton ordinateur ; Brain OS le prolonge tout seul.',
];
export const LIMITES = { formats: ['.mp4', '.mov'], poids: 300 * 1024 * 1024, duree_min: 3, duree_max: 15 * 60, legende: 2200 };

const api = () => (process.env.BRAIN_OS_INSTAGRAM_API || 'https://graph.instagram.com').replace(/\/$/, '');
const attendre = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

function panne(message, { reconnecter = false, definitif = false } = {}) { const e = new ErreurBrain(message); e.reconnecter = reconnecter; e.definitif = definitif || reconnecter; return e; }
/** Traduit une erreur de Meta en une phrase. Le jeton n'apparaît jamais dans un message. */
function traduire(statut, j) {
  const e = (j && j.error) || {}; const code = Number(e.code) || 0; const sous = Number(e.error_subcode) || 0;
  if (code === 190 || statut === 401 || [2207005, 2207006].includes(sous)) return panne('Instagram refuse l\'accès : le jeton a expiré ou une autorisation manque. Relie de nouveau le compte.', { reconnecter: true });
  if (code === 10 || code === 200 || statut === 403) return panne('Instagram refuse cette action : il manque une autorisation à ton application (publication de contenu ou statistiques).', { reconnecter: true });
  if (sous === 2207042 || code === 9) return panne('Instagram a atteint sa limite de publications pour aujourd\'hui. Réessaie demain.', { definitif: true });
  if (code === 4 || code === 17 || code === 32 || statut === 429) return panne('Instagram demande de ralentir. Nouvel essai un peu plus tard.');
  const texte = String(e.error_user_msg || e.message || '').replace(/access_token=[^&\s]+/g, '').slice(0, 200);
  return panne(`Instagram a refusé${texte ? ` : ${texte}` : ` (erreur ${statut}).`}`, { definitif: statut >= 400 && statut < 500 && !e.is_transient });
}
async function appel(jeton, methode, chemin, params = {}) {
  const url = new URL(`${api()}/${chemin.replace(/^\//, '')}`);
  const options = { method: methode, headers: {}, signal: AbortSignal.timeout(60000) };
  if (methode === 'GET') { for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v); url.searchParams.set('access_token', jeton); } else { options.body = new URLSearchParams({ ...params, access_token: jeton }); }
  let r;
  try { r = await fetch(url, options); } catch { throw panne('Instagram ne répond pas (connexion coupée ?).'); }
  let j = null; try { j = await r.json(); } catch { /* réponse vide */ }
  if (!r.ok || (j && j.error)) throw traduire(r.status, j);
  return j || {};
}
const un = (j) => (j && Array.isArray(j.data) ? j.data[0] || {} : j || {});

/** Vérifie un jeton et rend le profil du compte. */
export async function verifier(jeton) {
  const p = un(await appel(jeton, 'GET', `${VERSION}/me`, { fields: 'user_id,username,account_type,followers_count,media_count' }));
  const identifiant = String(p.user_id || p.id || '');
  if (!identifiant || !p.username) throw panne('Instagram n\'a pas rendu le profil du compte. Vérifie que le compte est professionnel.', { definitif: true });
  return { identifiant, compte: String(p.username), type: String(p.account_type || ''), abonnes: Number.isFinite(Number(p.followers_count)) ? Number(p.followers_count) : null, contenus: Number(p.media_count) || 0 };
}
export async function rafraichir(jeton) {
  const j = await appel(jeton, 'GET', 'refresh_access_token', { grant_type: 'ig_refresh_token' });
  if (!j.access_token) throw panne('Instagram n\'a pas prolongé l\'accès.');
  return { jeton: String(j.access_token), duree: Number(j.expires_in) || DUREE_JETON };
}

/** Ce que ce connecteur accepte de publier, vérifié AVANT de programmer : mieux vaut un refus clair qu'un échec à l'heure dite. */
export function controler({ format, fichier, media, legende }) {
  if (!CAPACITES.publier.includes(format)) return `Brain OS ne sait pas encore envoyer ce format sur Instagram (seulement les reels). Publie-le toi-même, puis marque-le « Publié ».`;
  if (!fichier) return 'Ce contenu n\'a pas de vidéo rattachée : rattache un montage depuis le Studio.';
  if (!LIMITES.formats.some((x) => fichier.toLowerCase().endsWith(x))) return 'Instagram demande une vidéo MP4 ou MOV.';
  if (media && media.poids > LIMITES.poids) return 'Cette vidéo dépasse 300 Mo, la limite d\'Instagram.';
  if (media && media.duree && (media.duree < LIMITES.duree_min || media.duree > LIMITES.duree_max)) return 'Un reel dure entre 3 secondes et 15 minutes.';
  if (String(legende || '').length > LIMITES.legende) return 'La légende dépasse 2 200 caractères.';
  return '';
}

/**
 * Publie un reel à partir d'un fichier de l'ordinateur. Chaque étape franchie est notée (`noter`) : si le programme est
 * coupé ou si la réponse se perd, la reprise repart de l'étape notée et ne publie jamais deux fois.
 */
export async function publier({ compte, fichier, legende = '', etapes = {}, noter = () => {}, pause = 5000, patience = 60 }) {
  const jeton = compte.jeton; const e = { ...etapes };
  if (e.media) return e;
  if (!e.conteneur) {
    const j = await appel(jeton, 'POST', `${VERSION}/${compte.identifiant}/media`, { media_type: 'REELS', upload_type: 'resumable', caption: legende, share_to_feed: 'true' });
    if (!j.id || !j.uri) throw panne('Instagram n\'a pas ouvert l\'envoi de la vidéo. Il se peut que ton application n\'ait pas le droit d\'envoyer un fichier directement.', { definitif: true });
    e.conteneur = String(j.id); e.envoi = String(j.uri); e.debut = new Date().toISOString(); noter(e);
  }
  if (!e.envoye) {
    const cible = process.env.BRAIN_OS_INSTAGRAM_ENVOI ? e.envoi.replace(/^https:\/\/rupload\.facebook\.com/, process.env.BRAIN_OS_INSTAGRAM_ENVOI.replace(/\/$/, '')) : e.envoi;
    if (!/^https:\/\/rupload\.facebook\.com\//.test(e.envoi)) throw panne('L\'adresse d\'envoi rendue par Instagram est inattendue : je n\'y envoie pas ta vidéo.', { definitif: true });
    const taille = fs.statSync(fichier).size;
    let r;
    try { r = await fetch(cible, { method: 'POST', headers: { Authorization: `OAuth ${jeton}`, offset: '0', file_size: String(taille), 'Content-Type': 'application/octet-stream' }, body: await fs.openAsBlob(fichier), signal: AbortSignal.timeout(20 * 60 * 1000) }); } catch { throw panne('L\'envoi de la vidéo à Instagram a été coupé.'); }
    let j = null; try { j = await r.json(); } catch { /* vide */ }
    if (!r.ok || !j || j.success !== true) { if (j && j.error) throw traduire(r.status, j); throw panne(`Instagram n'a pas accepté la vidéo${j && j.debug_info && j.debug_info.message ? ` : ${String(j.debug_info.message).slice(0, 160)}` : '.'}`, { definitif: Boolean(j && j.debug_info && j.debug_info.retriable === false) }); }
    e.envoye = true; noter(e);
  }
  // Instagram prépare la vidéo : on attend « FINISHED ». « PUBLISHED » veut dire qu'un essai précédent a déjà publié.
  let etat = '';
  for (let i = 0; i < patience; i += 1) {
    const j = await appel(jeton, 'GET', `${VERSION}/${e.conteneur}`, { fields: 'status_code,status' });
    etat = String(j.status_code || '');
    if (['FINISHED', 'PUBLISHED'].includes(etat)) break;
    if (etat === 'ERROR') throw panne(`Instagram n'a pas pu préparer la vidéo${j.status ? ` (${String(j.status).slice(0, 120)})` : ''}. Vérifie son format : MP4, 9:16, son AAC.`, { definitif: true });
    if (etat === 'EXPIRED') throw panne('L\'envoi a expiré chez Instagram (plus de 24 h). Reprogramme ce contenu.', { definitif: true });
    await attendre(pause);
  }
  if (etat === 'FINISHED') {
    const j = await appel(jeton, 'POST', `${VERSION}/${compte.identifiant}/media_publish`, { creation_id: e.conteneur });
    if (!j.id) throw panne('Instagram n\'a pas confirmé la publication.');
    e.media = String(j.id); noter(e);
  } else if (etat === 'PUBLISHED') {
    // Déjà publié lors d'un essai dont la réponse s'est perdue : on retrouve le contenu au lieu d'en créer un second.
    const j = await appel(jeton, 'GET', `${VERSION}/${compte.identifiant}/media`, { fields: 'id,permalink,timestamp', limit: '10' });
    const depuis = new Date(e.debut || 0).getTime() - 120000;
    const trouve = (j.data || []).filter((m) => new Date(m.timestamp).getTime() >= depuis).sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))[0];
    e.media = trouve ? String(trouve.id) : 'inconnu'; if (trouve && trouve.permalink) e.lien = String(trouve.permalink); noter(e);
  } else throw panne('Instagram prépare encore la vidéo. Nouvel essai dans un instant.');
  if (!e.lien && e.media !== 'inconnu') { try { const j = await appel(jeton, 'GET', `${VERSION}/${e.media}`, { fields: 'permalink' }); if (j.permalink) { e.lien = String(j.permalink); noter(e); } } catch { /* le lien n'est pas indispensable */ } }
  return e;
}

const METRIQUES = ['views', 'reach', 'likes', 'comments', 'saved', 'shares', 'total_interactions', 'ig_reels_avg_watch_time'];
const NOMS = { views: 'vues', reach: 'comptes_touches', likes: 'jaime', comments: 'commentaires', saved: 'enregistrements', shares: 'partages', total_interactions: 'interactions', ig_reels_avg_watch_time: 'duree_moyenne_ms' };
/** Les mesures d'un contenu publié. Une mesure absente reste absente (jamais remplacée par zéro). */
export async function mesuresContenu(compte, mediaId) {
  const j = await appel(compte.jeton, 'GET', `${VERSION}/${mediaId}/insights`, { metric: METRIQUES.join(',') });
  const m = {};
  for (const x of j.data || []) { const v = x.total_value && Number.isFinite(Number(x.total_value.value)) ? Number(x.total_value.value) : x.values && x.values[0] && Number.isFinite(Number(x.values[0].value)) ? Number(x.values[0].value) : null; if (NOMS[x.name] && v !== null) m[NOMS[x.name]] = v; }
  return m;
}
export async function mesuresCompte(compte) { const p = await verifier(compte.jeton); return { abonnes: p.abonnes, contenus: p.contenus }; }
