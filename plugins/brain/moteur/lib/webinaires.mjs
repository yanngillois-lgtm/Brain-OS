// Brain OS — pack Webinaire : Jarvis pilote, à distance, le serveur de webinaire posé sur le serveur (VPS) de la personne.
//
// Le Brain ne garde rien des webinaires : leurs pages, leurs inscrits et leur chat vivent sur le serveur de webinaire.
// Ici on garde seulement, dans le dossier privé de l'ordinateur (hors du Brain), son adresse et la clé de sa régie.
import fs from 'node:fs';
import path from 'node:path';
import { dossierPrive, ecrireJson, erreur, lireJson } from './base.mjs';
import { ajouterContact } from './contacts.mjs';

const fichier = () => path.join(dossierPrive(), 'webinaire.json');
const lien = () => lireJson(fichier(), null) || {};
function present(quoi) { if (process.env.BRAIN_OS_AUTOMATIQUE) erreur(`${quoi} seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.`); }
function adressePropre(a) {
  const t = String(a || '').trim().replace(/\/+$/, '');
  if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(t) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(t)) return t;
  return erreur('L\'adresse du serveur de webinaire doit ressembler à https://webinaire.mon-site.fr');
}

async function appeler(adresse, cle, methode, chemin, corps) {
  let r;
  try { r = await fetch(`${adresse}/api/admin/${chemin}`, { method: methode, headers: { 'x-cle-webinaire': cle, ...(corps ? { 'content-type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(15000), redirect: 'error' }); }
  catch { return erreur('Le serveur de webinaire ne répond pas. Vérifie qu\'il tourne et que son adresse est la bonne.'); }
  let d = {}; try { d = await r.json(); } catch { /* réponse vide */ }
  if (r.status === 401) erreur('Le serveur de webinaire refuse la clé de régie. Relie-le de nouveau avec une clé neuve.');
  if (!r.ok) erreur(String(d.erreur || `Le serveur de webinaire a répondu une erreur (code ${r.status}).`).slice(0, 300));
  return d;
}
function serveur(methode, chemin, corps) {
  const l = lien();
  if (!l.adresse || !l.cle) erreur('Aucun serveur de webinaire n\'est relié. Relie-le dans la page Webinaires.');
  return appeler(l.adresse, l.cle, methode, chemin, corps);
}

/** Où en est le lien avec le serveur. La clé n'est jamais rendue. */
export function lienWebinaire() { const l = lien(); return { relie: Boolean(l.adresse && l.cle), adresse: l.adresse || '', relie_le: l.relie_le || '' }; }
export async function relierWebinaire(adresse, cle) {
  present('Un serveur de webinaire se relie');
  const a = adressePropre(adresse); const c = String(cle || '').trim();
  if (c.length < 20 || c.length > 200 || /\s/.test(c)) erreur('Colle la clé de régie affichée par le serveur (elle commence par « wbn_ »).');
  const e = await appeler(a, c, 'GET', 'etat');
  fs.mkdirSync(dossierPrive(), { recursive: true });
  ecrireJson(fichier(), { adresse: a, cle: c, relie_le: new Date().toISOString() });
  try { fs.chmodSync(fichier(), 0o600); } catch { /* Windows */ }
  // Le serveur a besoin de connaître son adresse publique pour écrire les liens des mails.
  if (!e.reglages.adresse && a.startsWith('https://')) await appeler(a, c, 'POST', 'reglages', { adresse: a });
  return { relie: true, adresse: a, version: e.version };
}
export function delierWebinaire() {
  present('Un serveur de webinaire se délie');
  try { fs.unlinkSync(fichier()); } catch { /* déjà délié */ }
  return { relie: false };
}

/** Tout ce que la page Webinaires affiche. Un serveur injoignable ne casse pas la page : l'erreur est rendue à côté. */
export async function etatWebinaires() {
  const l = lienWebinaire();
  if (!l.relie) return { lien: l, webinaires: [] };
  try { return { lien: l, ...(await serveur('GET', 'etat')) }; } catch (e) { return { lien: l, webinaires: [], erreur: e.message }; }
}
export async function creerWebinaire(c) { present('Un webinaire se met en ligne'); return serveur('POST', 'webinaires', c); }
export async function modifierWebinaire(slug, c) { present('Un webinaire se modifie'); return serveur('POST', `webinaires/${encodeURIComponent(slug)}`, c); }
export async function archiverWebinaire(slug) { present('Un webinaire se retire'); return serveur('POST', `webinaires/${encodeURIComponent(slug)}/archiver`, {}); }
export async function effacerDonneesWebinaire(slug) { present('Des données s\'effacent'); return serveur('POST', `webinaires/${encodeURIComponent(slug)}/effacer`, {}); }
export async function regieWebinaire(slug, commande, donnees = {}) { present('La régie d\'un webinaire se pilote'); return serveur('POST', `webinaires/${encodeURIComponent(slug)}/regie`, { ...donnees, commande }); }
export async function directWebinaire(slug, depuis = 0) { return serveur('GET', `webinaires/${encodeURIComponent(slug)}/direct?depuis=${Number(depuis) || 0}`); }
export async function inscritsWebinaire(slug) { return serveur('GET', `webinaires/${encodeURIComponent(slug)}/inscrits`); }
export async function retirerInscritWebinaire(slug, id) { present('Un inscrit se retire'); return serveur('POST', `webinaires/${encodeURIComponent(slug)}/retirer-inscrit`, { id }); }
export async function reglerWebinaire(r) { present('Le serveur de webinaire se règle'); return serveur('POST', 'reglages', r); }
export async function essaiMailWebinaire(a) { present('Un mail d\'essai s\'envoie'); return serveur('POST', 'essai-mail', { a }); }

/** Verse les inscrits d'un webinaire dans les contacts du Brain. Ceux qui y sont déjà ne sont pas doublés. */
export async function verserInscrits(brain, slug, { domaine = '', presentsSeulement = false } = {}) {
  present('Des contacts s\'ajoutent');
  const [{ inscrits }, { webinaire }] = await Promise.all([inscritsWebinaire(slug), serveur('GET', `webinaires/${encodeURIComponent(slug)}`)]);
  let ajoutes = 0; let deja = 0; let ecartes = 0;
  for (const i of inscrits) {
    if (i.desinscrit || (presentsSeulement && !i.present)) { ecartes += 1; continue; }
    try { ajouterContact(brain, { nom: [i.prenom, i.nom].filter(Boolean).join(' '), email: i.email, telephone: i.telephone, domaine: domaine || webinaire.domaine || '', note: `Webinaire « ${webinaire.titre} »${i.present ? ` · présent ${i.minutes} min` : ' · inscrit'}` }); ajoutes += 1; }
    catch (e) { if (/déjà dans tes contacts/.test(e.message)) deja += 1; else throw e; }
  }
  return { ajoutes, deja, ecartes };
}
