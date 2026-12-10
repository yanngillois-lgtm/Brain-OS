// Brain OS — pack Webinaire : les mails du serveur de webinaire (confirmation, rappels, replay).
//
// Les mails partent par un service d'envoi (Brevo ou Resend), avec une clé rangée sur le serveur, jamais dans le Brain.
// Rien ne part tant que la personne n'a pas choisi, webinaire par webinaire, quels mails sont envoyés.
import fs from 'node:fs';
import path from 'node:path';
import { dossier, Refus } from './donnees.mjs';

const FICHIER = () => path.join(dossier(), 'courrier.json');
export const FOURNISSEURS = { brevo: 'Brevo', resend: 'Resend' };
const lireReglage = () => { try { return JSON.parse(fs.readFileSync(FICHIER(), 'utf8')); } catch { return {}; } };
export function courrierPret() { const c = lireReglage(); return Boolean(FOURNISSEURS[c.fournisseur] && c.cle); }
export function fournisseur() { const c = lireReglage(); return FOURNISSEURS[c.fournisseur] ? c.fournisseur : ''; }
export function rangerCle(nom, cle) {
  if (!FOURNISSEURS[nom]) throw new Refus(`Service d'envoi inconnu. Possibles : ${Object.keys(FOURNISSEURS).join(', ')}.`);
  const c = String(cle || '').trim();
  if (c.length < 10 || c.length > 300 || /\s/.test(c)) throw new Refus('Cette clé ne ressemble pas à une clé d\'envoi.');
  fs.mkdirSync(dossier(), { recursive: true, mode: 0o700 });
  fs.writeFileSync(FICHIER(), JSON.stringify({ fournisseur: nom, cle: c, range_le: new Date().toISOString() }), { mode: 0o600 });
}
export function oublierCle() { try { fs.unlinkSync(FICHIER()); } catch { /* rien à oublier */ } }

const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function quand(iso, fuseau) {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', { timeZone: fuseau || 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(d).replace(':', ' h ');
}

/** Le mail d'un rappel : son objet, son texte et sa version mise en page. */
export function mailRappel(w, inscrit, quoi, adresse) {
  const debut = w.mode === 'automatise' ? inscrit.seance : w.debut; const date = quand(debut, w.fuseau);
  const salle = `${adresse}/w/${w.slug}/salle#${inscrit.jeton}`; const stop = `${adresse}/w/${w.slug}/desinscription#${inscrit.jeton}`;
  const qui = w.animateur ? `\n\n${w.animateur}` : '';
  const modeles = {
    confirmation: [`Ton inscription : ${w.titre}`, `Bonjour ${inscrit.prenom},\n\nTon inscription est bien notée : « ${w.titre} », ${date}.\n\nLe jour venu, tu rejoins la salle avec ton lien personnel :`, 'Rejoindre la salle'],
    veille: [`C'est demain : ${w.titre}`, `Bonjour ${inscrit.prenom},\n\nPetit rappel : « ${w.titre} », c'est ${date}.\n\nTon lien personnel pour rejoindre la salle :`, 'Rejoindre la salle'],
    heure: [`Dans une heure : ${w.titre}`, `Bonjour ${inscrit.prenom},\n\n« ${w.titre} » commence dans une heure (${date}).\n\nTon lien personnel :`, 'Rejoindre la salle'],
    debut: [`Ça commence : ${w.titre}`, `Bonjour ${inscrit.prenom},\n\n« ${w.titre} » commence. La salle est ouverte :`, 'Entrer dans la salle'],
    replay: [`Le replay : ${w.titre}`, `Bonjour ${inscrit.prenom},\n\nLe replay de « ${w.titre} » est disponible avec ton lien personnel :`, 'Voir le replay'],
  };
  const [sujet, corps, bouton] = modeles[quoi] || modeles.confirmation;
  const texte = `${corps}\n${salle}${qui}\n\n—\nTu reçois ce mail parce que tu t'es inscrit à ce webinaire. Ne plus recevoir ces mails : ${stop}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1c1c28;max-width:520px;margin:0 auto;padding:24px">`
    + `${echapper(corps).replace(/\n/g, '<br>')}<p style="margin:24px 0"><a href="${echapper(salle)}" style="background:#6d4aff;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;display:inline-block;font-weight:bold">${echapper(bouton)}</a></p>`
    + `${w.animateur ? `<p>${echapper(w.animateur)}</p>` : ''}<p style="font-size:12px;color:#77778a;border-top:1px solid #e4e4ee;padding-top:12px">Tu reçois ce mail parce que tu t'es inscrit à ce webinaire. <a href="${echapper(stop)}" style="color:#77778a">Ne plus recevoir ces mails</a>.</p></div>`;
  return { sujet, texte, html };
}

/** Envoie un mail par le service choisi. Lève une erreur claire si le service refuse. */
export async function envoyer({ a, nom = '', sujet, texte, html, expediteur_nom, expediteur_mail }) {
  const c = lireReglage();
  if (!FOURNISSEURS[c.fournisseur] || !c.cle) throw new Refus('Aucun service d\'envoi de mails n\'est réglé sur le serveur.', 409);
  if (!expediteur_mail) throw new Refus('Indique d\'abord l\'adresse d\'expédition dans les réglages du serveur de webinaire.', 409);
  const brevo = c.fournisseur === 'brevo';
  const url = brevo ? (process.env.BRAIN_WEBINAIRE_BREVO || 'https://api.brevo.com/v3/smtp/email') : (process.env.BRAIN_WEBINAIRE_RESEND || 'https://api.resend.com/emails');
  const entetes = { 'content-type': 'application/json', accept: 'application/json', ...(brevo ? { 'api-key': c.cle } : { authorization: `Bearer ${c.cle}` }) };
  const corps = brevo
    ? { sender: { name: expediteur_nom || expediteur_mail, email: expediteur_mail }, to: [{ email: a, ...(nom ? { name: nom } : {}) }], subject: sujet, textContent: texte, htmlContent: html }
    : { from: expediteur_nom ? `${expediteur_nom.replace(/[<>"]/g, '')} <${expediteur_mail}>` : expediteur_mail, to: [a], subject: sujet, text: texte, html };
  let r;
  try { r = await fetch(url, { method: 'POST', headers: entetes, body: JSON.stringify(corps), signal: AbortSignal.timeout(15000) }); } catch { throw new Refus('Le service d\'envoi ne répond pas.', 502); }
  if (!r.ok) throw new Refus(`Le service d'envoi a refusé le mail (code ${r.status}). Vérifie la clé et l'adresse d'expédition.`, 502);
  return { envoye: a };
}
