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
import { trouverVisio } from './reunions.mjs';
import { extraireAnniversaires } from './anniversaires.mjs';

const fichier = (email) => path.join(dossierPrive(), 'agenda', `${cleCompte(email)}.json`);
// 30 jours en arrière : assez pour revoir les réunions du mois passé (espace Réunions) sans rappeler Google.
const JOURS_AVANT = 30;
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
  const planning = (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.brain_planning) || '';
  const r = {
    id: e.id, ical: e.iCalUID || e.id, calendrier: cal.id, calendrier_nom: cal.nom, couleur: cal.couleur, compte: email,
    titre: String(e.summary || '(sans titre)').slice(0, 300), debut: (e.start && (e.start.dateTime || e.start.date)) || '', fin: (e.end && (e.end.dateTime || e.end.date)) || '',
    journee, type, lieu: lienSur(e.location) ? '' : String(e.location || '').slice(0, 300), visio: /^https:\/\//.test(visio) ? visio : '', lien: /^https:\/\//.test(e.htmlLink || '') ? e.htmlLink : '',
    reponse: moi ? moi.responseStatus : '', occupe: e.transparency !== 'transparent', participants: (e.attendees || []).length,
    // La description telle que la personne l'a écrite (sans l'en-tête que Brain OS pose sur un webinaire), et les invités avec leur réponse.
    description: String(e.description || '').replace(ENTETE_WEBINAIRE, '').slice(0, 4000),
    invites: (e.attendees || []).filter((a) => a.email && !a.self).slice(0, INVITES_MAX).map((a) => ({ email: String(a.email).slice(0, 254), nom: String(a.displayName || '').slice(0, 120), reponse: String(a.responseStatus || '') })),
    organisateur: (e.organizer && e.organizer.email) || '', moi_organisateur: Boolean(e.organizer && e.organizer.self) || !(e.attendees || []).length,
    planning: String(planning).slice(0, 40), recurrent: Boolean(e.recurringEventId), modifiable: ['owner', 'writer'].includes(cal.acces), maj: e.updated || '',
  };
  // Une visio Zoom, Teams… dont le lien est écrit dans le lieu ou la description : reconnue par règles, sans IA.
  const v = trouverVisio(r);
  if (v) { r.visio = v.lien; r.visio_outil = v.outil; }
  return r;
}

/** Recopie sur cet ordinateur les agendas suivis d'un compte, de 30 jours avant à 90 jours après aujourd'hui. */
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
  // Chaque agenda se lit à part : un agenda abonné qui ne répond pas (calendrier importé, jours fériés…) ne bloque plus
  // la copie des autres. Il garde ses rendez-vous de la copie d'avant, et le souci est signalé.
  const suivis = calendriers.filter((c) => c.suivi);
  const echecs = [];
  for (const cal of suivis) {
    const lus = [];
    try {
      let p;
      do {
        const r = await appelGoogle(email, 'GET', `${URLS.agenda}/calendars/${encodeURIComponent(cal.id)}/events`, {
          params: { timeMin: debut.toISOString(), timeMax: fin.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: 250, pageToken: p },
        });
        for (const e of r.items || []) if (e.status !== 'cancelled' && e.start) lus.push(normaliser(e, cal, email));
        p = r.nextPageToken;
      } while (p);
      evenements.push(...lus);
    } catch (e) {
      // Un accès Google refusé ou périmé concerne tout le compte : on s'arrête là, comme avant.
      if (e.statut === 401 || e.statut === 0) throw e;
      echecs.push({ calendrier: cal.id, nom: cal.nom, erreur: String(e.message || e).slice(0, 300), le: new Date().toISOString() });
      evenements.push(...(ancien.evenements || []).filter((x) => x.calendrier === cal.id));
    }
  }
  if (suivis.length && echecs.length === suivis.length) erreur(`Google Agenda n'a rendu aucun de tes agendas : ${echecs[0].erreur}`);
  // Les anniversaires des contacts Google, sur 12 mois, dans l'agenda principal (lecture seule, permission déjà donnée).
  // Si cette lecture échoue, on garde l'ancienne copie.
  let anniversaires = ancien.anniversaires || [];
  let anniversairesLe = ancien.anniversaires_le || '';
  const principal = calendriers.find((c) => c.principal);
  // Une fois par jour suffit : les anniversaires bougent peu.
  const frais = anniversairesLe && Date.now() - new Date(anniversairesLe).getTime() < 20 * 3600000;
  if (principal && !frais) {
    try {
      const items = [];
      const deb = new Date(maintenant); deb.setHours(0, 0, 0, 0);
      const an = new Date(deb); an.setDate(an.getDate() + 366);
      let p;
      do {
        const r = await appelGoogle(email, 'GET', `${URLS.agenda}/calendars/${encodeURIComponent(principal.id)}/events`, {
          params: { timeMin: deb.toISOString(), timeMax: an.toISOString(), eventTypes: 'birthday', singleEvents: 'true', orderBy: 'startTime', maxResults: 250, pageToken: p },
        });
        items.push(...(r.items || []));
        p = r.nextPageToken;
      } while (p && items.length < 5000);
      anniversaires = extraireAnniversaires(items);
      anniversairesLe = new Date().toISOString();
    } catch { /* on garde la copie d'avant */ }
  }
  enDirect.clear();
  ecrirePrive(fichier(email), { email, calendriers, choix, evenements, anniversaires, anniversaires_le: anniversairesLe, echecs, fenetre: { debut: debut.toISOString(), fin: fin.toISOString() }, derniere: new Date().toISOString() });
  return { email, calendriers: calendriers.length, suivis: calendriers.filter((c) => c.suivi).length, evenements: evenements.length, anniversaires: anniversaires.length, echecs };
}

export async function synchroniserTousLesAgendas() {
  const faits = []; const erreurs = [];
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    try {
      const r = await synchroniserAgenda(c.email);
      faits.push(r);
      for (const x of r.echecs || []) erreurs.push({ email: c.email, erreur: `L'agenda « ${x.nom} » n'a pas pu être relu (${x.erreur}) : ses rendez-vous restent ceux de la copie d'avant.` });
    } catch (e) { erreurs.push({ email: c.email, erreur: e.message }); }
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

/** Les anniversaires recopiés de tous les comptes reliés, et la date de la copie la plus ancienne. */
export function anniversairesCopies() {
  const liste = []; const dates = [];
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    const d = lireJson(fichier(c.email), null);
    if (!d) continue;
    liste.push(...(d.anniversaires || []));
    if (d.anniversaires_le) dates.push(d.anniversaires_le);
  }
  return { liste, releve_le: dates.sort()[0] || '' };
}

/** Les rendez-vous de tous les comptes entre deux instants, triés, sans doublon d'identifiant. */
export function evenements({ du, au } = {}) {
  const a = du ? local(du) : new Date(new Date().setHours(0, 0, 0, 0));
  const b = au ? local(au) : new Date(a.getTime() + 86400000);
  return fusionner(a, b, (c) => { const d = lireJson(fichier(c.email), null); return (d && d.evenements) || []; });
}
function fusionner(a, b, source) {
  const vus = new Map();
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    for (const e of source(c)) {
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

const enDirect = new Map(); // « compte|du|au » → { quand, liste } : une lecture en direct est gardée 5 minutes, en mémoire seulement
const DUREE_DIRECT = 5 * 60 * 1000;
/**
 * Les rendez-vous d'une période quelconque (un mois de l'an prochain, par exemple).
 * La copie locale ne couvre que 30 jours avant et 90 jours après aujourd'hui : au-delà, on lit Google en direct, sans rien écrire.
 * Rend { evenements, incomplet } : « incomplet » liste les comptes que Google n'a pas pu donner (hors ligne, accès expiré).
 */
export async function evenementsPeriode({ du, au }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(du || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(au || '')) || au <= du) erreur('Période invalide.');
  const a = local(du); const b = local(au);
  if ((b - a) / 86400000 > 62) erreur('Pas plus de deux mois à la fois.');
  const listes = new Map(); const incomplet = [];
  for (const c of listerComptes().filter((x) => sert(x, 'agenda'))) {
    const d = lireJson(fichier(c.email), null);
    if (!d) { listes.set(c.email, []); continue; }
    const couvert = d.fenetre && new Date(d.fenetre.debut) <= a && new Date(d.fenetre.fin) >= b;
    if (couvert) { listes.set(c.email, d.evenements || []); continue; }
    const cle = `${c.email}|${du}|${au}`; const garde = enDirect.get(cle);
    if (garde && Date.now() - garde.quand < DUREE_DIRECT) { listes.set(c.email, garde.liste); continue; }
    try {
      const liste = [];
      for (const cal of (d.calendriers || []).filter((x) => x.suivi)) {
        let p;
        do {
          const r = await appelGoogle(c.email, 'GET', `${URLS.agenda}/calendars/${encodeURIComponent(cal.id)}/events`, {
            params: { timeMin: a.toISOString(), timeMax: b.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: 250, pageToken: p },
          });
          for (const e of r.items || []) if (e.status !== 'cancelled' && e.start) liste.push(normaliser(e, cal, c.email));
          p = r.nextPageToken;
        } while (p);
      }
      enDirect.set(cle, { quand: Date.now(), liste }); listes.set(c.email, liste);
    } catch (e) {
      // Google ne répond pas : on montre ce que la copie locale contient, et on le dit.
      incomplet.push({ email: c.email, erreur: e.message }); listes.set(c.email, d.evenements || []);
    }
  }
  return { evenements: fusionner(a, b, (c) => listes.get(c.email) || []), incomplet };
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

/** Limite d'invités par rendez-vous posée par Brain OS (Google en accepte davantage). */
const INVITES_MAX = 100;
const ENTETE_WEBINAIRE = /^Webinaire\nLien de connexion : \S+(?:\n\n)?/;

/**
 * Lit une liste d'invités : un tableau ou un texte (« a@x.fr, b@y.fr » ou une adresse par ligne).
 * Rend des adresses en minuscules, sans doublon. Une adresse mal écrite arrête tout : rien n'est envoyé à moitié.
 */
export function lireInvites(valeur) {
  const brut = Array.isArray(valeur) ? valeur : String(valeur || '').split(/[\s,;]+/);
  const vus = new Set();
  for (const x of brut) {
    const a = String(x || '').trim().replace(/^<|>$/g, '').toLowerCase();
    if (!a) continue;
    if (a.length > 254 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/.test(a)) erreur(`« ${a.slice(0, 80)} » n'est pas une adresse mail.`);
    vus.add(a);
  }
  if (vus.size > INVITES_MAX) erreur(`Pas plus de ${INVITES_MAX} invités par rendez-vous.`);
  return [...vus];
}
/** Envoyer une invitation, c'est écrire à quelqu'un au nom de la personne : seulement quand elle est là. */
export function envoiPermis(quoi) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur(`${quoi} seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.`);
}
function corpsWebinaire(lien, description) {
  const adresse = String(lien || '').trim();
  if (!adresse) erreur('Donne le lien de connexion du webinaire.');
  if (!lienSur(adresse)) erreur('Le lien de connexion doit être une adresse complète qui commence par https://');
  const texte = String(description || '').trim();
  return { location: adresse, description: ('Webinaire\nLien de connexion : ' + adresse + (texte ? '\n\n' + texte : '')).slice(0, 4000) };
}

/**
 * Ajoute un rendez-vous. Trois types :
 * - « rendez-vous » : un rendez-vous simple ;
 * - « meet » : Google crée une salle Google Meet et rend son lien ;
 * - « webinaire » : un événement en ligne avec TON lien de connexion (Zoom, Livestorm, YouTube…), rangé dans le lieu et la description.
 * Des invités peuvent être ajoutés. Google ne leur écrit que si « inviter » est vrai : c'est la personne qui le décide, à chaque fois.
 */
export async function creerEvenement(email, calendrier, { titre, debut, fin, lieu = '', description = '', type = 'rendez-vous', lien = '', invites = [], inviter = false }) {
  calendrierModifiable(email, calendrier);
  const d = horaire(debut, 'Début'); const f = horaire(fin, 'Fin');
  if (f <= d) erreur('La fin doit venir après le début.');
  if (!String(titre || '').trim()) erreur(type === 'webinaire' ? 'Donne un titre au webinaire.' : 'Donne un titre au rendez-vous.');
  if (!TYPES_RENDEZ_VOUS.includes(type)) erreur('Type de rendez-vous inconnu : « ' + type + ' ». Choisis ' + TYPES_RENDEZ_VOUS.join(', ') + '.');
  const liste = lireInvites(invites);
  const envoyer = Boolean(inviter) && liste.length > 0;
  if (envoyer) envoiPermis('Une invitation s\'envoie');
  const corps = { summary: String(titre).slice(0, 300), location: String(lieu).slice(0, 300), description: String(description).slice(0, 4000), start: { dateTime: d }, end: { dateTime: f } };
  if (liste.length) corps.attendees = liste.map((a) => ({ email: a }));
  const params = { sendUpdates: envoyer ? 'all' : 'none' };
  if (type === 'meet') {
    // Google crée la salle ; le numéro de demande évite d'en créer deux si l'envoi est rejoué.
    corps.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
    params.conferenceDataVersion = 1;
  }
  if (type === 'webinaire') {
    Object.assign(corps, corpsWebinaire(lien, description));
    corps.extendedProperties = { private: { brain_type: 'webinaire' } };
  }
  const e = await appelGoogle(email, 'POST', URLS.agenda + '/calendars/' + encodeURIComponent(calendrier) + '/events', { params, corps });
  await synchroniserAgenda(email);
  const visio = type === 'webinaire' ? corps.location : lienSur(e.hangoutLink) ? e.hangoutLink : '';
  const r = { cree: e.id, titre: e.summary, type, visio, invites: liste.length, invitations_envoyees: envoyer ? liste.length : 0 };
  // Google peut refuser de créer la salle (compte sans Meet) : le rendez-vous existe quand même, et on le dit.
  if (type === 'meet' && !visio) r.attention = 'Le rendez-vous est créé, mais Google n\'a pas rendu de lien Meet. Ouvre-le dans Google Agenda pour l\'ajouter.';
  return r;
}

/**
 * Change un rendez-vous : titre, horaires, lieu (ou lien d'un webinaire), description, invités.
 * Seul ce qui est donné change. Les invités gardés conservent leur réponse ; ceux retirés de la liste sont retirés du rendez-vous.
 * « prevenir » : Google écrit aux invités (nouveaux, retirés et restants). Faux : personne ne reçoit rien.
 */
export async function modifierEvenement(email, calendrier, id, { titre, debut, fin, lieu, lien, description, invites, prevenir = false } = {}) {
  calendrierModifiable(email, calendrier);
  if (!String(id || '').trim()) erreur('Quel rendez-vous ? Donne son identifiant.');
  const adresse = `${URLS.agenda}/calendars/${encodeURIComponent(calendrier)}/events/${encodeURIComponent(id)}`;
  const actuel = await appelGoogle(email, 'GET', adresse);
  const webinaire = Boolean(actuel.extendedProperties && actuel.extendedProperties.private && actuel.extendedProperties.private.brain_type === 'webinaire');
  const corps = {};
  if (titre !== undefined) { if (!String(titre).trim()) erreur('Le titre ne peut pas être vide.'); corps.summary = String(titre).slice(0, 300); }
  if (debut !== undefined || fin !== undefined) {
    if (!(actuel.start && actuel.start.dateTime) && (debut === undefined || fin === undefined)) erreur('Pour un rendez-vous sur la journée, donne le début et la fin.');
    const d = horaire(debut !== undefined ? debut : actuel.start.dateTime, 'Début'); const f = horaire(fin !== undefined ? fin : actuel.end.dateTime, 'Fin');
    if (f <= d) erreur('La fin doit venir après le début.');
    corps.start = { dateTime: d }; corps.end = { dateTime: f };
  }
  if (webinaire) {
    if (lien !== undefined || description !== undefined) {
      const ancienne = String(actuel.description || '').replace(ENTETE_WEBINAIRE, '');
      Object.assign(corps, corpsWebinaire(lien !== undefined ? lien : actuel.location, description !== undefined ? description : ancienne));
    }
  } else {
    if (lieu !== undefined) corps.location = String(lieu).slice(0, 300);
    if (description !== undefined) corps.description = String(description).slice(0, 4000);
  }
  let ajoutes = 0; let retires = 0;
  if (invites !== undefined) {
    const liste = lireInvites(invites);
    const avant = (actuel.attendees || []).filter((a) => a.email);
    const garde = new Map(avant.map((a) => [String(a.email).toLowerCase(), a]));
    // Celui qui possède l'agenda reste dans la liste s'il y était : Google l'y met quand il y a des invités.
    const moi = avant.filter((a) => a.self || a.organizer).filter((a) => !liste.includes(String(a.email).toLowerCase()));
    corps.attendees = liste.length ? [...moi, ...liste.map((a) => garde.get(a) || { email: a })] : [];
    ajoutes = liste.filter((a) => !garde.has(a)).length;
    retires = avant.filter((a) => !a.self && !a.organizer && !liste.includes(String(a.email).toLowerCase())).length;
  }
  if (!Object.keys(corps).length) erreur('Rien à changer.');
  const restants = (corps.attendees || actuel.attendees || []).filter((a) => !a.self).length;
  const envoyer = Boolean(prevenir) && (restants > 0 || retires > 0);
  if (envoyer) envoiPermis('Les invités ne sont prévenus');
  const e = await appelGoogle(email, 'PATCH', adresse, { params: { sendUpdates: envoyer ? 'all' : 'none' }, corps });
  await synchroniserAgenda(email);
  return { modifie: e.id, titre: e.summary, invites: restants, ajoutes, retires, prevenus: envoyer };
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

// ---------- Le planning stratégique : des repères sur la journée, sans invité, qui n'occupent pas ----------

/**
 * Pose un repère « toute la journée » (un jour ou plusieurs) : `debut` inclus, `fin` exclue, au format AAAA-MM-JJ.
 * Il est marqué « libre » (il ne bloque aucun créneau) et porte la marque du planning d'où il vient.
 * Ne resynchronise pas : celui qui en pose plusieurs resynchronise une fois à la fin.
 */
export async function poserRepere(email, calendrier, { titre, debut, fin, description = '', planning = '', cle = '' }) {
  calendrierModifiable(email, calendrier);
  const jour = /^\d{4}-\d{2}-\d{2}$/;
  if (!jour.test(String(debut || '')) || !jour.test(String(fin || '')) || fin <= debut) erreur('Dates du repère invalides.');
  if (!String(titre || '').trim()) erreur('Donne un titre au repère.');
  const e = await appelGoogle(email, 'POST', URLS.agenda + '/calendars/' + encodeURIComponent(calendrier) + '/events', {
    params: { sendUpdates: 'none' },
    corps: { summary: String(titre).slice(0, 300), description: String(description).slice(0, 4000), start: { date: debut }, end: { date: fin }, transparency: 'transparent',
      extendedProperties: { private: { brain_planning: String(planning).slice(0, 40), brain_cle: String(cle).slice(0, 120) } } },
  });
  return { cree: e.id, titre: e.summary };
}
/** Retire un repère posé par le planning. S'il a déjà disparu de Google, ce n'est pas une erreur. */
export async function retirerRepere(email, calendrier, id) {
  calendrierModifiable(email, calendrier);
  try {
    await appelGoogle(email, 'DELETE', `${URLS.agenda}/calendars/${encodeURIComponent(calendrier)}/events/${encodeURIComponent(id)}`, { params: { sendUpdates: 'none' } });
  } catch (e) { if (e.statut !== 404 && e.statut !== 410) throw e; return { supprime: id, deja: true }; }
  return { supprime: id };
}
/** Les agendas où la personne peut écrire, tous comptes confondus. */
export function agendasModifiables() {
  return etatAgendas().filter((c) => c.statut !== 'a-reconnecter').flatMap((c) => c.calendriers.filter((x) => ['owner', 'writer'].includes(x.acces)).map((x) => ({ compte: c.email, id: x.id, nom: x.nom, principal: Boolean(x.principal) })));
}
