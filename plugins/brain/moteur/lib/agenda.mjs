// Brain OS — l'agenda universel : tous les agendas reliés, dans une seule vue, copiés sur cet ordinateur.
//
// Règles :
// - la copie locale vit dans le dossier privé (~/.brain-os/agenda), jamais dans le Brain ni sur GitHub ;
// - la source de vérité reste l'agenda d'origine : on affiche la date de la dernière synchronisation confirmée ;
// - un même rendez-vous présent dans deux agendas n'est montré qu'une fois s'il porte le même identifiant (iCalUID) ;
//   une simple ressemblance (titre, heure) ne fusionne ni ne supprime jamais rien ;
// - un chevauchement est signalé, jamais corrigé tout seul ;
// - créer, déplacer ou supprimer un rendez-vous part d'un clic de la personne (ou d'une demande validée dans Claude Code).
import crypto from 'node:crypto';
import path from 'node:path';
import { dossierPrive, erreur, lireJson } from './base.mjs';
import { URLS, appelGoogle, cleCompte, ecrirePrive, listerComptes, sert } from './google.mjs';
import { evenementsCockpits } from './cockpits.mjs';

const fichier = (email) => path.join(dossierPrive(), 'agenda', `${cleCompte(email)}.json`);
const JOURS_AVANT = 7;
const JOURS_APRES = 90;

const local = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso));
const jourDe = (d) => d.toLocaleDateString('sv-SE');

/** Les types de rendez-vous que Brain OS sait créer. */
export const TYPES_RENDEZ_VOUS = ['rendez-vous', 'meet', 'webinaire'];
/** Un lien que l'on peut ouvrir sans risque : une adresse https complète, sans espace, et rien d'autre. */
function lienSur(v) {
  const t = String(v || '').trim();
  if (!/^https:\/\/[^\s<>"']+$/.test(t) || t.length > 500) return false;
  try { return new URL(t).protocol === 'https:'; } catch { return false; }
}

function normaliser(e, cal, email) {
  const journee = Boolean(e.start && e.start.date && !e.start.dateTime);
  const moi = (e.attendees || []).find((a) => a.self);
  const visio = e.hangoutLink || ((e.conferenceData && e.conferenceData.entryPoints) || []).map((p) => p.uri).find((u) => /^https:\/\//.test(u || '')) || (lienSur(e.location) ? String(e.location).trim() : '');
  // Le lien pour se connecter : celui de Google Meet, sinon le lien rangé dans le lieu (un webinaire, un Zoom…).
  const marque = (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.brain_type) || '';
  const type = marque === 'webinaire' ? 'webinaire' : e.hangoutLink ? 'meet' : 'rendez-vous';
  return {
    id: e.id, ical: e.iCalUID || e.id, calendrier: cal.id, calendrier_nom: cal.nom, couleur: cal.couleur, compte: email,
    titre: String(e.summary || '(sans titre)').slice(0, 300), debut: (e.start && (e.start.dateTime || e.start.date)) || '', fin: (e.end && (e.end.dateTime || e.end.date)) || '',
    journee, type, lieu: lienSur(e.location) ? '' : String(e.location || '').slice(0, 300), visio: /^https:\/\//.test(visio) ? visio : '', lien: /^https:\/\//.test(e.htmlLink || '') ? e.htmlLink : '',
    reponse: moi ? moi.responseStatus : '', occupe: e.transparency !== 'transparent', participants: (e.attendees || []).length,
    organisateur: (e.organizer && e.organizer.email) || '', moi_organisateur: Boolean(e.organizer && e.organizer.self) || !(e.attendees || []).length,
    recurrent: Boolean(e.recurringEventId), modifiable: ['owner', 'writer'].includes(cal.acces), maj: e.updated || '',
  };
}

/** Recopie sur cet ordinateur les agendas suivis d'un compte, de 7 jours avant à 90 jours après aujourd'hui. */
export async function synchroniserAgenda(email, { maintenant = new Date() } = {}) {
  const ancien = lireJson(fichier(email), {}) || {};
  const choix = ancien.choix || {};
  const calendriers = [];
  let page;
  do {
    const r = await appelGoogle(email, 'GET', `${URLS.agenda}/users/me/calendarList`, { params: { maxResults: 250, pageToken: page } });
    for (const c of r.items || []) {
      if (c.deleted) continue;
      calendriers.push({ id: c.id, nom: String(c.summaryOverride || c.summary || c.id).slice(0, 120), couleur: /^#[0-9a-fA-F]{6}$/.test(c.backgroundColor || '') ? c.backgroundColor : '', principal: Boolean(c.primary), acces: c.accessRole || 'reader', suivi: choix[c.id] ?? Boolean(c.primary || c.selected) });
    }
    page = r.nextPageToken;
  } while (page);
  const debut = new Date(maintenant); debut.setDate(debut.getDate() - JOURS_AVANT); debut.setHours(0, 0, 0, 0);
  const fin = new Date(maintenant); fin.setDate(fin.getDate() + JOURS_APRES); fin.setHours(0, 0, 0, 0);
  const evenements = [];
  for (const cal of calendriers.filter((c) => c.suivi)) {
    let p;
    do {
      const r = await appelGoogle(email, 'GET', `${URLS.agenda}/calendars/${encodeURIComponent(cal.id)}/events`, {
        params: { timeMin: debut.toISOString(), timeMax: fin.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: 250, pageToken: p },
      });
      for (const e of r.items || []) if (e.status !== 'cancelled' && e.start) evenements.push(normaliser(e, cal, email));
      p = r.nextPageToken;
    } while (p);
  }
  ecrirePrive(fichier(email), { email, calendriers, choix, evenements, fenetre: { debut: debut.toISOString(), fin: fin.toISOString() }, derniere: new Date().toISOString() });
  return { email, calendriers: calendriers.length, suivis: calendriers.filter((c) => c.suivi).length, evenements: evenements.length };
}

export async function synchroniserTousLesAgendas() {
  const faits = []; const erreurs = [];
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    try { faits.push(await synchroniserAgenda(c.email)); } catch (e) { erreurs.push({ email: c.email, erreur: e.message }); }
  }
  return { faits, erreurs };
}

/** Choisir les agendas d'un compte à suivre (ceux d'un collègue, d'une salle, des jours fériés…). */
export function suivreCalendrier(email, id, suivi) {
  const c = lireJson(fichier(email), null);
  if (!c) erreur('Synchronise d\'abord cet agenda.');
  c.choix = { ...(c.choix || {}), [id]: Boolean(suivi) };
  c.calendriers = (c.calendriers || []).map((x) => (x.id === id ? { ...x, suivi: Boolean(suivi) } : x));
  ecrirePrive(fichier(email), c);
  return { email, id, suivi: Boolean(suivi) };
}

/** L'état de chaque compte : agendas, dernière synchronisation confirmée. */
export function etatAgendas() {
  return listerComptes().filter((x) => sert(x, 'agenda')).map((c) => {
    const d = lireJson(fichier(c.email), null);
    return { email: c.email, domaine: c.domaine || '', statut: c.statut || 'ok', derniere: (d && d.derniere) || '', calendriers: (d && d.calendriers) || [] };
  });
}

/** Les rendez-vous de tous les comptes entre deux instants, triés, sans doublon d'identifiant. */
export function evenements({ du, au } = {}) {
  const a = du ? local(du) : new Date(new Date().setHours(0, 0, 0, 0));
  const b = au ? local(au) : new Date(a.getTime() + 86400000);
  const vus = new Map();
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    const d = lireJson(fichier(c.email), null);
    for (const e of (d && d.evenements) || []) {
      if (!(local(e.debut) < b && local(e.fin) > a)) continue;
      const cle = `${e.ical}|${e.debut}`;
      const deja = vus.get(cle);
      if (deja) { if (!deja.aussi.includes(`${e.compte} · ${e.calendrier_nom}`)) deja.aussi.push(`${e.compte} · ${e.calendrier_nom}`); continue; }
      vus.set(cle, { ...e, domaine: c.domaine || '', aussi: [] });
    }
  }
  // Les agendas des cockpits d'entreprise (lecture seule), recopiés par synchroniserAgendasCockpits.
  for (const e of evenementsCockpits()) if (local(e.debut) < b && local(e.fin) > a && !vus.has(e.ical)) vus.set(e.ical, { ...e, aussi: [] });
  return [...vus.values()].sort((x, y) => local(x.debut) - local(y.debut) || Number(y.journee) - Number(x.journee));
}

/** Les chevauchements : deux rendez-vous à heure fixe, où je suis occupé et que je n'ai pas refusés, qui se recouvrent. */
export function conflits(liste) {
  const pris = liste.filter((e) => !e.journee && e.occupe && e.reponse !== 'declined').sort((x, y) => local(x.debut) - local(y.debut));
  const trouves = [];
  for (let i = 0; i < pris.length; i += 1) {
    for (let j = i + 1; j < pris.length && local(pris[j].debut) < local(pris[i].fin); j += 1) {
      const minutes = Math.round((Math.min(local(pris[i].fin), local(pris[j].fin)) - local(pris[j].debut)) / 60000);
      if (minutes > 0) trouves.push({ a: pris[i], b: pris[j], minutes, comptes: [...new Set([pris[i].compte, pris[j].compte])] });
    }
  }
  return trouves;
}

/** Les créneaux libres d'une journée, dans les heures de travail, d'au moins `duree` minutes. */
export function creneaux({ date, duree = 30, debutJour = '09:00', finJour = '18:00' } = {}) {
  const jour = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : jourDe(new Date());
  const ouverture = new Date(`${jour}T${debutJour}:00`); const fermeture = new Date(`${jour}T${finJour}:00`);
  if (Number.isNaN(ouverture.getTime()) || Number.isNaN(fermeture.getTime()) || fermeture <= ouverture) erreur('Heures de travail invalides.');
  const pris = evenements({ du: jour, au: jourDe(new Date(ouverture.getTime() + 86400000)) })
    .filter((e) => !e.journee && e.occupe && e.reponse !== 'declined')
    .map((e) => [local(e.debut), local(e.fin)]).sort((x, y) => x[0] - y[0]);
  const libres = []; let curseur = new Date(Math.max(ouverture, jour === jourDe(new Date()) ? Date.now() : 0));
  curseur = new Date(Math.ceil(curseur.getTime() / 900000) * 900000); // au quart d'heure
  for (const [d, f] of [...pris, [fermeture, fermeture]]) {
    const borne = new Date(Math.min(d, fermeture));
    if ((borne - curseur) / 60000 >= Number(duree)) libres.push({ debut: curseur.toISOString(), fin: borne.toISOString(), minutes: Math.round((borne - curseur) / 60000) });
    if (f > curseur) curseur = new Date(f);
    if (curseur >= fermeture) break;
  }
  return { date: jour, duree: Number(duree), libres };
}

// ---------- Les gestes (toujours à la demande de la personne) ----------

function calendrierModifiable(email, calendrier) {
  const d = lireJson(fichier(email), null);
  const cal = ((d && d.calendriers) || []).find((c) => c.id === calendrier);
  if (!cal) erreur('Agenda introuvable : synchronise d\'abord ce compte.');
  if (!['owner', 'writer'].includes(cal.acces)) erreur(`Tu n'as pas le droit d'écrire dans l'agenda « ${cal.nom} ».`);
  return cal;
}
function horaire(valeur, nom) {
  const d = new Date(String(valeur || ''));
  if (Number.isNaN(d.getTime())) erreur(`${nom} invalide.`);
  return d.toISOString();
}

/**
 * Ajoute un rendez-vous. Trois types :
 * - « rendez-vous » : un rendez-vous simple ;
 * - « meet » : Google crée une salle Google Meet et rend son lien ;
 * - « webinaire » : un événement en ligne avec TON lien de connexion (Zoom, Livestorm, YouTube…), rangé dans le lieu et la description.
 * Aucune invitation n'est envoyée.
 */
export async function creerEvenement(email, calendrier, { titre, debut, fin, lieu = '', description = '', type = 'rendez-vous', lien = '' }) {
  calendrierModifiable(email, calendrier);
  const d = horaire(debut, 'Début'); const f = horaire(fin, 'Fin');
  if (f <= d) erreur('La fin doit venir après le début.');
  if (!String(titre || '').trim()) erreur(type === 'webinaire' ? 'Donne un titre au webinaire.' : 'Donne un titre au rendez-vous.');
  if (!TYPES_RENDEZ_VOUS.includes(type)) erreur('Type de rendez-vous inconnu : « ' + type + ' ». Choisis ' + TYPES_RENDEZ_VOUS.join(', ') + '.');
  const corps = { summary: String(titre).slice(0, 300), location: String(lieu).slice(0, 300), description: String(description).slice(0, 4000), start: { dateTime: d }, end: { dateTime: f } };
  const params = { sendUpdates: 'none' };
  if (type === 'meet') {
    // Google crée la salle ; le numéro de demande évite d'en créer deux si l'envoi est rejoué.
    corps.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
    params.conferenceDataVersion = 1;
  }
  if (type === 'webinaire') {
    const adresse = String(lien || '').trim();
    if (!adresse) erreur('Donne le lien de connexion du webinaire.');
    if (!lienSur(adresse)) erreur('Le lien de connexion doit être une adresse complète qui commence par https://');
    corps.location = adresse;
    corps.description = ('Webinaire\nLien de connexion : ' + adresse + (String(description).trim() ? '\n\n' + String(description).trim() : '')).slice(0, 4000);
    corps.extendedProperties = { private: { brain_type: 'webinaire' } };
  }
  const e = await appelGoogle(email, 'POST', URLS.agenda + '/calendars/' + encodeURIComponent(calendrier) + '/events', { params, corps });
  await synchroniserAgenda(email);
  const visio = type === 'webinaire' ? corps.location : lienSur(e.hangoutLink) ? e.hangoutLink : '';
  const r = { cree: e.id, titre: e.summary, type, visio };
  // Google peut refuser de créer la salle (compte sans Meet) : le rendez-vous existe quand même, et on le dit.
  if (type === 'meet' && !visio) r.attention = 'Le rendez-vous est créé, mais Google n\'a pas rendu de lien Meet. Ouvre-le dans Google Agenda pour l\'ajouter.';
  return r;
}

/** Déplace un rendez-vous. S'il a des invités, Google les prévient (la personne l'a vu dans la confirmation). */
export async function deplacerEvenement(email, calendrier, id, { debut, fin }) {
  calendrierModifiable(email, calendrier);
  const d = horaire(debut, 'Début'); const f = horaire(fin, 'Fin');
  if (f <= d) erreur('La fin doit venir après le début.');
  const e = await appelGoogle(email, 'PATCH', `${URLS.agenda}/calendars/${encodeURIComponent(calendrier)}/events/${encodeURIComponent(id)}`, {
    params: { sendUpdates: 'all' }, corps: { start: { dateTime: d }, end: { dateTime: f } },
  });
  await synchroniserAgenda(email);
  return { deplace: e.id, debut: d, fin: f };
}

/** Supprime un rendez-vous de l'agenda (Google le garde 30 jours dans sa corbeille). Les invités sont prévenus. */
export async function annulerEvenement(email, calendrier, id) {
  calendrierModifiable(email, calendrier);
  await appelGoogle(email, 'DELETE', `${URLS.agenda}/calendars/${encodeURIComponent(calendrier)}/events/${encodeURIComponent(id)}`, { params: { sendUpdates: 'all' } });
  await synchroniserAgenda(email);
  return { supprime: id };
}
