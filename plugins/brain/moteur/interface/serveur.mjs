#!/usr/bin/env node
// Brain OS — l'interface locale : le tableau de bord et la voix de l'assistant, dans le navigateur.
//
// Sécurité, par construction :
// - le serveur n'écoute que sur 127.0.0.1 : il est invisible depuis le réseau et depuis internet ;
// - chaque appel aux données demande le code d'accès tiré au hasard à chaque démarrage ;
// - l'en-tête Host est vérifié (contre les attaques par changement d'adresse DNS), l'origine aussi ;
// - depuis l'interface, l'assistant lit le Brain et range une idée ou une tâche, rien de plus (reglages/voix.json) ;
// - la vue « cerveau » laisse le dirigeant lire et modifier ses fichiers Markdown : chaque chemin est vérifié (lib/cerveau.mjs) ;
// - les parties sensibles du Brain ne sont jamais servies ici ;
// - aucune ressource n'est chargée depuis internet (police et scripts embarqués).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  ErreurBrain, comparerVersions, config, dateLocale, dossierPrive, enTete, etat, existe, heureLocale, lire, lireArgs, lireJson, slug, trouverBrain, versionMoteur,
} from '../lib/base.mjs';
import { ajouter, budget, lister, modifier, tables } from '../lib/donnees.mjs';
import { RACINE_PLANNING, ecrirePlannings, lirePlannings } from './routes/planning.mjs';
import { RACINE_REUNIONS, ecrireReunions, lireReunions } from './routes/reunions.mjs';
import { RACINE_ALERTES, ecrireAlertes, lireAlertes, passageAlertes } from './routes/alertes.mjs';
import { listerAlertes } from '../lib/alertes.mjs';
import { RACINE_ANNIVERSAIRES, ecrireAnniversaires, lireAnniversaires } from './routes/anniversaires.mjs';
import { RACINE_ANNEE, ecrireAnnee, lireAnnee } from './routes/mon-annee.mjs';
import { DEPOT_PIECE, TAILLE_DEPOT, deposerPiece, RACINE_IDEES, ecrireIdees, lireIdees, resumeIdees } from './routes/idees.mjs';
import { RACINE_CERVEAU, ecrireCerveau, lireCerveau } from './routes/cerveau.mjs';
import { RACINE_COMPETENCES, ecrireCompetences, lireCompetences } from './routes/competences.mjs';
import { APERCU_TUNNEL, RACINE_TUNNELS, apercuAEnvoyer, ecrireTunnels, lireTunnels } from './routes/tunnels.mjs';
import { DEPOT_MEDIA, FICHIER_MEDIA, MINIATURE_MEDIA, RACINE_MEDIATHEQUE, TAILLE_MINIATURE, deposerMedia, deposerMiniature, ecrireMediatheque, fichierAEnvoyer, lireMediatheque } from './routes/mediatheque.mjs';
import { listerAgents, listerCasquettes, listerDomaines, listerOutils, listerProjets } from '../lib/registre.mjs';
import { lancerClaudeAsync, listerRoutines } from '../lib/routines.mjs';
import { associer, enregistrerJeton, envoyerTelegram, telegramConfigure, telegramExiste } from '../lib/telegram.mjs';
import { lireActions, lireRegles } from '../lib/garde.mjs';
import { listerAccords, repondreAccord, apercu as apercuAccord } from '../lib/accords.mjs';
import { budgetsAgents, reglerBudgetAgent } from '../lib/budgets.mjs';
import { journalAgent, quiAFaitQuoi } from '../lib/attribution.mjs';
import { listerEquipes, installerEquipe, retirerEquipe } from '../lib/equipes.mjs';
import { listerMissions } from '../lib/agents.mjs';
import { comptesPastilles } from '../lib/pastilles.mjs';
import { instruments } from '../lib/instruments.mjs';
import { prochainesReunions } from '../lib/reunions.mjs';
import { ajouterElement, appliquer as appliquerMaj, etatMaj, mettreAJourPlugins, reporter as reporterMaj, revenir as revenirMaj, verifier as verifierMaj } from '../lib/maj.mjs';
import { catalogue, claudeDisponible, commandesPlugins, installerPack, listerPacks } from '../lib/kit.mjs';
import { lister as listerRelances, regler as reglerRelances, repondre as repondreRelance } from '../lib/relances.mjs';
import { archiverWebinaire, creerWebinaire, delierWebinaire, directWebinaire, effacerDonneesWebinaire, essaiMailWebinaire, etatWebinaires, inscritsWebinaire, lienWebinaire, modifierWebinaire, regieWebinaire, reglerWebinaire, relierWebinaire, retirerInscritWebinaire, verserInscrits } from '../lib/webinaires.mjs';
import { ajouterContact, etatContacts, listerContacts, modifierContact, rendezVousDuContact, retirerContact, synchroniserContactsCockpits } from '../lib/contacts.mjs';
import { poserLogo, reglerIdentite, retirerLogo } from '../lib/identites.mjs';
import { CATEGORIES as CATEGORIES_STACK, ajouterOutil, audit as auditStack, chercherCatalogue, etatStack, lireStack, modifierOutil, poserLogoOutil, recupererLogos, reglerChiffreAffaires, retirerOutil } from '../lib/stack.mjs';
import { chercherFactures, deposerFacture, fichierFacture, modifierFacture, recupererFactures, retirerFacture } from '../lib/stack-factures.mjs';
import { ajouterCockpit, etatCockpits, listerCockpits, retirerCockpit, synchroniserAgendasCockpits, vueDirigeant } from '../lib/cockpits.mjs';
import { clientConfigure, deconnecter as deconnecterGoogle, demarrerConnexion, enregistrerClient, listerComptes, reglerCompte } from '../lib/google.mjs';
import { annulerEvenement, conflits, creerEvenement, modifierEvenement, creneaux, deplacerEvenement, etatAgendas, evenements, evenementsPeriode, suivreCalendrier, synchroniserTousLesAgendas } from '../lib/agenda.mjs';
import {
  ACTIONS as GESTES_COURRIER, VUES as VUES_COURRIER, agirCourrier, analyserCourrier, creerBrouillon, listerCourrier, lireMessage, propositions, proposerReponse,
  reglagesCourrier, reglerCourrier, resumeCourrier, synchroniserTousLesCourriers,
} from '../lib/courrier.mjs';
import { agirTri, annulerTri, compterTri, etatTri, inventorier } from '../lib/grand-tri.mjs';
import { OBJECTIFS, PLATEFORMES, RUBRIQUES, SOURCES_PUB, ecrireMarque, entreprises as entreprisesCroissance, lireMarque, lireReglages, reglerEntreprise } from '../lib/croissance/entreprises.mjs';
import { FORMATS, NOMS_STATUTS, STATUTS, STATUTS_A_COTE, changerStatut, creerCampagne, decliner, dupliquer, ecrireScript, listerCampagnes, valider as validerContenu } from '../lib/croissance/campagnes.mjs';
import { ideesDisponibles, planifier, proposerPlan, retirerDuPlan, semaine as semaineContenu, vueEnsemble } from '../lib/croissance/semaine.mjs';
import { deposer as deposerTravail, lancerOuvrier, listerTravaux, relancer as relancerTravail } from '../lib/croissance/travaux.mjs';
import { outils as outilsStudio } from '../lib/croissance/outillage.mjs';
import { DROITS, EXTENSIONS, TYPES_MIME, archiverMedia, cheminMedia, listerMedias, modifierMedia, recevoir as recevoirMedia, trouverMedia } from '../lib/croissance/medias.mjs';
import { corrigerPhrase, lireTranscription } from '../lib/croissance/transcription.mjs';
import { CADRES, attacher as attacherMontage, commenter, couleurStudio, creerMontage, listerCommentaires, listerMontages, modifierMontage, reglerStudio, revenirVersion, traiterCommentaire, trouverMontage } from '../lib/croissance/montage.mjs';
import { ecarterClip, listerClips, retenirClip } from '../lib/croissance/clips.mjs';
import { catalogue as catalogueComptes, delier as delierCompte, listerComptes as comptesRelies, relier as relierCompte } from '../lib/croissance/comptes.mjs';
import { annulerProgrammation, battement, programmer } from '../lib/croissance/publication.mjs';
import { bilan as bilanOrganique } from '../lib/croissance/mesures.mjs';
import { adapter as adapterRepere, ajouterConcurrent, ajouterRepere, releverConcurrent, retirerConcurrent, veille } from '../lib/croissance/concurrents.mjs';
import * as pub from '../lib/croissance/publicite.mjs';
import * as intel from '../lib/croissance/intelligence.mjs';
import { demarrage, reglerMode } from '../lib/croissance/demarrage.mjs';
import { apparence, reglerApparence, remettreApparence } from '../lib/apparence.mjs';
import { effacerPresence, noterDemarrage, noterPresence } from '../lib/demarrage.mjs';
import { activer as activerTreg, delier as delierTreg, diagnostic as diagnosticTreg, etat as etatTreg, reglerPlafonds, relier as relierTreg } from '../lib/croissance/passerelle.mjs';
import { MODELES as MODELES_MINIATURE, creerMiniature, variantes as variantesMiniature } from '../lib/croissance/miniatures.mjs';
import { derniereSynchro, synchroniserBrain } from '../lib/synchro.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ICI, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const FICHIERS = new Set(['/index.html', '/style.css', '/cerveau.css', '/portail.css', '/competences.css', '/medias.css', '/idees.js', '/medias.js', '/planning.js', '/reunions.js', '/anniversaires.js', '/alertes.js', '/alertes.css', '/synchro.js', '/synchro.css', '/mon-annee.js', '/mon-annee.css', '/cerveau.js', '/cerveau-scene.js', '/portail.js', '/competences.js', '/tunnels.js', '/tunnels.css', '/vendor/three.min.js', '/app.js', '/icone.svg', '/polices/plus-jakarta-sans.woff2']);
const COULEUR = /^#[0-9a-fA-F]{6}$/;

const { opt } = lireArgs(process.argv.slice(2));
const brain = trouverBrain(opt.brain !== true ? opt.brain : undefined);
const port = Number(opt.port) || 4173;
// Après une mise à jour, l'interface se relance toute seule avec le même code d'accès : la page ouverte reste valable.
// Ce code ne doit pas traîner dans l'environnement des programmes lancés ensuite (l'assistant, la voix).
const codeTransmis = process.env.BRAIN_OS_INTERFACE_CODE || '';
delete process.env.BRAIN_OS_INTERFACE_CODE;
const code = /^[0-9a-f]{48}$/.test(codeTransmis) ? codeTransmis : crypto.randomBytes(24).toString('hex');
// Relancée par une interface plus ancienne : si celle-ci disparaît (fenêtre fermée), on s'arrête aussi.
const parent = Number(process.env.BRAIN_OS_INTERFACE_PARENT) || 0;
delete process.env.BRAIN_OS_INTERFACE_PARENT;
if (parent) setInterval(() => { try { process.kill(parent, 0); } catch (e) { if (e.code === 'ESRCH') process.exit(0); } }, 2000).unref();
const LANCEMENT = `${process.pid}-${Date.now()}`;
// Le jeton local : rangé dans le dossier privé, il permet à « demarrage lancer » de dire à cette interface « ouvre ta page »
// ou « arrête-toi ». Il ne donne accès à aucune donnée : le code d'accès, lui, ne sort jamais de ce programme.
const jetonLocal = crypto.randomBytes(18).toString('hex');
const lanceParSession = process.env.BRAIN_OS_DEMARRAGE === 'session';
delete process.env.BRAIN_OS_DEMARRAGE;
const hotes = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const origines = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);

const ENTETES = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'Permissions-Policy': 'microphone=(self), camera=(self), display-capture=(self), geolocation=()',
};

function repondre(res, statut, corps, type = 'application/json; charset=utf-8') {
  const donnees = Buffer.isBuffer(corps) ? corps : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps));
  res.writeHead(statut, { ...ENTETES, 'Content-Type': type, 'Content-Length': donnees.length });
  res.end(donnees);
}
const refuser = (res, statut, message) => repondre(res, statut, { erreur: message });
/** Envoie un fichier lourd par morceaux (le lecteur vidéo demande des tranches pour se déplacer dans la vidéo). */
function envoyerFichier(req, res, fichier, type, plus = {}) {
  const taille = fs.statSync(fichier).size;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
  let debut = 0; let fin = taille - 1; let statut = 200;
  if (m && (m[1] || m[2])) {
    debut = m[1] ? Number(m[1]) : Math.max(0, taille - Number(m[2])); fin = m[1] && m[2] ? Math.min(Number(m[2]), taille - 1) : taille - 1; statut = 206;
    if (debut > fin || debut >= taille) { res.writeHead(416, { ...ENTETES, 'Content-Range': `bytes */${taille}` }); return res.end(); }
  }
  res.writeHead(statut, { ...ENTETES, ...plus, 'Content-Type': type, 'Content-Length': fin - debut + 1, 'Accept-Ranges': 'bytes', ...(statut === 206 ? { 'Content-Range': `bytes ${debut}-${fin}/${taille}` } : {}) });
  const flux = fs.createReadStream(fichier, { start: debut, end: fin });
  flux.on('error', () => res.destroy());
  return flux.pipe(res);
}

function meme(recu, attendu) {
  const a = Buffer.from(String(recu || '')); const b = Buffer.from(attendu);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const memeCode = (recu) => meme(recu, code);
function ouvrirPage() {
  const adresse = `http://127.0.0.1:${port}/?code=${code}`;
  const [commande, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', adresse]] : process.platform === 'darwin' ? ['open', [adresse]] : ['xdg-open', [adresse]];
  try { spawn(commande, args, { stdio: 'ignore', detached: true, windowsHide: true }).on('error', () => {}).unref(); } catch { /* le lien est affiché, cela suffit */ }
}
// Les demandes locales (« demarrage lancer », « demarrage arreter ») : jamais depuis une page web (un navigateur envoie
// toujours une origine ou Sec-Fetch-Site), toujours avec le jeton du dossier privé. Elles ne servent aucune donnée.
let derniereOuverture = 0;
function local(req, res, chemin) {
  if (req.method !== 'POST' || req.headers.origin || req.headers['sec-fetch-site']) return refuser(res, 403, 'Demande locale refusée.');
  if (!meme(req.headers['x-brain-local'], jetonLocal)) return refuser(res, 403, 'Jeton local manquant ou périmé.');
  const moi = { brain_os: true, brain, version: versionMoteur(), lancement: LANCEMENT };
  if (chemin === '/api/local/etat') return repondre(res, 200, moi);
  if (chemin === '/api/local/ouvrir') {
    // Pas plus d'une ouverture toutes les 2 secondes : un double-clic n'ouvre pas deux onglets.
    if (!process.env.BRAIN_OS_AUTOMATIQUE && Date.now() - derniereOuverture > 2000) { derniereOuverture = Date.now(); ouvrirPage(); }
    return repondre(res, 200, moi);
  }
  if (chemin === '/api/local/arreter') { repondre(res, 200, moi); return setTimeout(() => process.exit(0), 150); }
  return refuser(res, 404, 'Adresse inconnue.');
}
function lireCorps(req, limite) {
  return new Promise((ok, ko) => {
    const morceaux = []; let taille = 0;
    req.on('data', (d) => { taille += d.length; if (taille > limite) { ko(new ErreurBrain('Envoi trop volumineux.')); req.destroy(); } else morceaux.push(d); });
    req.on('end', () => ok(Buffer.concat(morceaux)));
    req.on('error', ko);
  });
}
async function lireJsonCorps(req) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new ErreurBrain('Le corps doit être du JSON.');
  const brut = await lireCorps(req, 1024 * 1024);
  try { return JSON.parse(brut.toString('utf8') || '{}'); } catch { throw new ErreurBrain('JSON invalide.'); }
}

// ---------- Ce que l'interface affiche ----------

function notifications() {
  const f = path.join(brain, '04_espace-de-travail/notifications.md');
  if (!existe(f)) return [];
  const liste = [];
  for (const l of lire(f).split(/\r?\n/)) {
    const m = /^- (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) · \*\*(.+?)\*\* — (.*)$/.exec(l);
    if (m) liste.push({ date: m[1], heure: m[2], titre: m[3], texte: m[4] });
    if (liste.length >= 20) break;
  }
  return liste;
}
function brief() {
  const f = path.join(brain, '04_espace-de-travail/brief.md');
  if (!existe(f)) return null;
  return { texte: enTete(lire(f)).corps.trim().slice(0, 6000), date: dateLocale(fs.statSync(f).mtime) };
}
function voixLocale() {
  const v = lireJson(path.join(dossierPrive(), 'voix.json'), {}) || {};
  return { ecoute: Boolean(v.whisper && v.whisper.commande && v.whisper.modele), parole: Boolean(v.piper && v.piper.commande && v.piper.modele), reglages: v };
}
function ordrePriorite(t) { return ({ haute: 0, moyenne: 1, basse: 2 })[t.priorite] ?? 1; }

function etatGeneral() {
  const c = config(brain); const e = etat(brain);
  const taches = lister(brain, 'taches', ['statut=ouvert']);
  const aujourdhui = dateLocale();
  const v = voixLocale();
  const hab = apparence(brain);
  const jour = journee();
  const maj = (e.maj && e.maj.disponible && comparerVersions(e.maj.disponible, versionMoteur()) > 0 && !(e.maj.rappel && e.maj.rappel > aujourdhui)) ? e.maj.disponible : '';
  return {
    version: versionMoteur(), lancement: LANCEMENT, assistant: hab.noms.assistant || c.assistant || 'Jarvis', prenom: c.prenom || '', date: aujourdhui,
    theme: { couleurs: hab.couleurs }, apparence: hab, budget: budget(brain), notifications: notifications(), brief: brief(),
    idees: resumeIdees(brain),
    compteurs: {
      idees: lister(brain, 'idees', ['statut=nouvelle']).length,
      taches: taches.length,
      en_retard: taches.filter((t) => t.echeance && t.echeance < aujourdhui).length,
      contenus: lister(brain, 'contenus', ['statut=idee']).length,
      agents: listerAgents(brain).filter((a) => a.statut !== 'archive').length,
      routines: listerRoutines(brain).filter((r) => r.actif && r.quand !== 'a-la-demande').length,
    },
    relances: (() => { const r = listerRelances(brain); return { pause: r.pause, liste: r.relances.map((x) => ({ id: x.id, titre: x.titre, constat: x.constat, question: x.question || '', statut: x.statut, rappel: x.rappel || '', brouillon: Boolean(x.brouillon) })) }; })(),
    actions_incertaines: lireActions(brain, { jours: 30 }).filter((x) => x.statut === 'incertain').length,
    priorites: taches.sort((a, b) => ordrePriorite(a) - ordrePriorite(b) || String(a.echeance || '9').localeCompare(String(b.echeance || '9'))).slice(0, 6),
    sauvegarde: { derniere: (e.sauvegarde && e.sauvegarde.derniere) || '', test: (e.sauvegarde && e.sauvegarde.test) || null },
    mise_a_jour: maj,
    // Les pastilles du menu : un chiffre par espace qui a quelque chose à traiter, calculé ici, sans IA ni réseau.
    pastilles: comptesPastilles(brain, { journee: jour, miseAJour: maj, aujourdhui }),
    // Les instruments de l'accueil : le prochain pas, la semaine, le rythme du budget, le mois, ce qui demande une décision.
    instruments: instruments(brain, { sauvegarde: (e.sauvegarde && e.sauvegarde.derniere) || '', aujourdhui }),
    telegram: { jeton: telegramExiste(), associe: telegramConfigure() },
    // La cloche : les alertes du moteur (non lues d'abord comptées), relues à chaque passage de l'interface.
    alertes: (() => { try { const a = listerAlertes(brain, { max: 40 }); return { non_lues: a.non_lues, urgentes: a.urgentes, liste: a.alertes }; } catch { return { non_lues: 0, urgentes: 0, liste: [] }; } })(),
    serveur: existe(path.join(brain, '00_systeme/outils/serveur.md')),
    voix: { ecoute_locale: v.ecoute, parole_locale: v.parole },
    journee: jour,
    entreprises: entreprisesAccueil(),
  };
}

// Les entreprises du Brain et leurs projets ouverts, pour l'accueil.
function entreprisesAccueil() {
  const projets = listerProjets(brain).filter((p) => !/^(archiv|termin|clos|abandon)/i.test(p.statut));
  return listerDomaines(brain).filter((d) => d.type === 'entreprise').map((d) => ({ dossier: d.dossier, nom: d.nom, resume: d.resume, projets: projets.filter((p) => p.domaine === d.dossier).map((p) => p.nom) }));
}

// ---------- La journée : rendez-vous et mails, lus dans la copie locale (aucun appel réseau ici) ----------

const jourPlus = (j, n) => { const d = new Date(`${j}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
function journee() {
  const comptes = listerComptes();
  if (!comptes.length) return { relie: false, client: clientConfigure() };
  const aujourdhui = dateLocale();
  const rdv = evenements({ du: aujourdhui, au: jourPlus(aujourdhui, 1) });
  const c = resumeCourrier(brain);
  // Le prochain webinaire inscrit à l'agenda dans les 90 jours, pour le décompte de l'accueil.
  const maintenant = Date.now();
  const w = evenements({ du: aujourdhui, au: jourPlus(aujourdhui, 90) }).filter((e) => e.type === 'webinaire' && new Date(e.fin).getTime() > maintenant).sort((x, y) => new Date(x.debut) - new Date(y.debut))[0];
  return {
    relie: true, client: true, synchro: synchro.etat,
    prochain_webinaire: w ? { titre: w.titre, debut: w.debut } : null,
    rendez_vous: rdv, conflits: conflits(rdv).length,
    // Les réunions qui restent aujourd'hui, en tête de l'accueil : visio reconnue, participants, minutes avant le début.
    reunions: prochainesReunions(rdv, { max: 12 }),
    // De quand date la copie de l'agenda Google (la plus ancienne des comptes reliés) : le pop-up le dit si elle a vieilli.
    agenda_relu: etatAgendas().map((x) => x.derniere).filter(Boolean).sort()[0] || '',
    courrier: { a_traiter: c.a_traiter, non_lus: c.non_lus, suspects: c.suspects, importants: c.importants, mode: c.reglages.mode },
    comptes: comptes.map((x) => ({ email: x.email, statut: x.statut || 'ok', services: x.services })),
  };
}

// La synchronisation tourne dans l'interface : au lancement, puis toutes les 10 minutes. Un seul passage à la fois.
const synchro = { enCours: null, etat: { derniere: '', erreurs: [] } };
function synchroniserTout({ analyser = true } = {}) {
  if (synchro.enCours) return synchro.enCours;
  synchro.enCours = (async () => {
    const erreurs = [];
    try {
      // L'agenda des cockpits d'entreprise passe aussi par ici, même sans compte Google.
      if (listerCockpits(brain).length) {
        try { const k = await synchroniserAgendasCockpits(brain); erreurs.push(...k.erreurs.map((x) => ({ email: `cockpit ${x.cockpit}`, erreur: x.erreur }))); } catch (e) { erreurs.push({ email: 'cockpits', erreur: e.message }); }
        // Les contacts des cockpits suivent, sans bruit : la page Contacts dit ce qui manque.
        try { await synchroniserContactsCockpits(brain); } catch { /* la copie d'avant reste */ }
      }
      if (!listerComptes().length) { synchro.etat = { derniere: erreurs.length ? synchro.etat.derniere : new Date().toISOString(), tentative: new Date().toISOString(), erreurs }; return synchro.etat; }
      const a = await synchroniserTousLesAgendas(); erreurs.push(...a.erreurs);
      const m = await synchroniserTousLesCourriers(brain); erreurs.push(...m.erreurs);
      if (analyser && reglagesCourrier(brain).analyse_auto) {
        try { await analyserCourrier(brain); } catch (e) { erreurs.push({ email: 'analyse', erreur: e.message }); }
      }
      // « Synchronisé » ne s'affiche qu'après une synchronisation entièrement réussie ; sinon on garde la précédente et on montre le souci.
      synchro.etat = { derniere: erreurs.length ? synchro.etat.derniere : new Date().toISOString(), tentative: new Date().toISOString(), erreurs };
    } catch (e) {
      synchro.etat = { ...synchro.etat, erreurs: [{ email: '', erreur: e.message }] };
    } finally { synchro.enCours = null; }
    return synchro.etat;
  })();
  return synchro.enCours;
}
// Le bouton « Synchroniser » : tout le Brain d'un geste (lib/synchro.mjs). Il tourne en fond ; la page relit son avancement.
// Il attend la synchro des 10 minutes si elle tourne, et la bloque pendant qu'il travaille : jamais deux lectures de Google en même temps.
const manuelle = { enCours: null, debut: '', elements: [], resultat: null };
function etatSynchroBrain() {
  const d = derniereSynchro(brain);
  return { ...d, en_cours: Boolean(manuelle.enCours) || d.en_cours, debut: manuelle.enCours ? manuelle.debut : '', avancement: manuelle.enCours ? manuelle.elements : [], derniere: manuelle.resultat || d.derniere };
}
function lancerSynchroBrain() {
  if (manuelle.enCours) return manuelle.enCours;
  manuelle.debut = new Date().toISOString(); manuelle.elements = [];
  manuelle.enCours = (async () => {
    if (synchro.enCours) { try { await synchro.enCours; } catch { /* elle a fini, bien ou mal */ } }
    let liberer = () => {};
    synchro.enCours = new Promise((ok) => { liberer = ok; });
    try {
      const r = await synchroniserBrain(brain, {
        depuisInterface: true,
        surEtape: (x) => { const i = manuelle.elements.findIndex((y) => y.id === x.id); if (i >= 0) manuelle.elements[i] = x; else manuelle.elements.push(x); },
      });
      if (!r.deja) {
        manuelle.resultat = r;
        // L'accueil garde son « synchronisé à … » : il suit la partie Google et cockpits de cette synchro.
        const lus = r.elements.filter((x) => ['cockpits', 'agenda', 'mails'].includes(x.id));
        const erreurs = lus.filter((x) => x.statut === 'echec').map((x) => ({ email: x.nom, erreur: x.raison }));
        if (lus.some((x) => x.statut === 'ok')) synchro.etat = { derniere: erreurs.length ? synchro.etat.derniere : r.fin, tentative: r.fin, erreurs };
      }
      return r;
    } finally {
      synchro.enCours = null; liberer(synchro.etat);
      manuelle.enCours = null;
    }
  })();
  manuelle.enCours.catch(() => {});
  return manuelle.enCours;
}
// Une connexion Google en attente du « oui » de la personne sur la page de Google.
const connexion = { etat: 'aucune', email: '', erreur: '' };

function lireVues() {
  const d = path.join(brain, '02_partage/vues');
  if (!existe(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const v = lireJson(path.join(d, f), null);
    return v && v.tableau ? { ...v, nom: slug(v.nom || f.replace(/\.json$/, '')) } : null;
  }).filter(Boolean);
}
function calculerVue(v) {
  let lignes = lister(brain, v.tableau, Array.isArray(v.filtres) ? v.filtres.map(String) : []);
  if (typeof v.tri === 'string' && v.tri) {
    const desc = v.tri.startsWith('-'); const k = v.tri.replace(/^-/, '');
    lignes = [...lignes].sort((a, b) => {
      const x = a[k]; const y = b[k];
      const r = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'fr', { numeric: true });
      return desc ? -r : r;
    });
  }
  const chiffres = (Array.isArray(v.chiffres) ? v.chiffres : []).map((c) => {
    const valeurs = lignes.map((l) => Number(l[c.champ])).filter(Number.isFinite);
    const somme = valeurs.reduce((s, x) => s + x, 0);
    const valeur = c.calcul === 'somme' ? somme : c.calcul === 'moyenne' ? (valeurs.length ? somme / valeurs.length : 0) : lignes.length;
    return { titre: String(c.titre || ''), valeur: Math.round(valeur * 100) / 100, unite: String(c.unite || '') };
  });
  return { vue: v, lignes, chiffres };
}
function lireApplis() {
  const d = path.join(brain, '02_partage/applis');
  if (!existe(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.md') && f !== '_index.md').sort().map((f) => {
    const { donnees } = enTete(lire(path.join(d, f)));
    const lien = (u) => (/^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : '');
    return {
      nom: donnees.nom || f.replace(/\.md$/, ''), titre: donnees.titre || donnees.nom || f, plateforme: donnees.plateforme || '',
      domaine: donnees.domaine || '', statut: donnees.statut || '', adresse: lien(donnees.adresse), cout_mensuel: Number(donnees.cout_mensuel) || 0, maj: donnees.maj || '',
    };
  });
}

// ---------- Les mises à jour et les packs ----------

// Savoir si la commande « claude » répond coûte un lancement de programme : on garde la réponse cinq minutes.
let claudeVu = { quand: 0, oui: false };
function claudeLa() {
  if (Date.now() - claudeVu.quand > 300000) claudeVu = { quand: Date.now(), oui: claudeDisponible() };
  return claudeVu.oui;
}
function pageMaj() {
  const m = etatMaj(brain);
  const packs = catalogue();
  const titre = (nom) => (nom === 'brain' ? 'Le socle (essentiel)' : `Pack ${(packs.find((p) => p.plugin === nom) || { titre: nom.replace(/^brain-/, '') }).titre}`);
  return { ...m, plugins: m.plugins && m.plugins.map((p) => ({ ...p, titre: titre(p.nom) })), claude: claudeLa(), commandes: commandesPlugins((m.plugins || [{ nom: 'brain' }]).map((p) => p.nom), (m.plugins || []).filter((p) => p.retire).map((p) => p.nom)) };
}
// Après un changement de moteur, ce programme tourne encore avec l'ancien. Il libère le port, relance l'interface avec
// le moteur du Brain (le nouveau), au même endroit et avec le même code, puis ne fait plus qu'attendre la fin de celle-ci.
let relance = false;
function relancerBientot() {
  if (relance) return;
  relance = true;
  setTimeout(() => {
    serveur.close();
    if (serveur.closeAllConnections) serveur.closeAllConnections();
    const enfant = spawn(process.execPath, [path.join(brain, '00_systeme/moteur/brain.mjs'), 'interface', '--brain', brain, '--port', String(port), '--sans-ouvrir'],
      { stdio: 'inherit', env: { ...process.env, BRAIN_OS_INTERFACE_CODE: code, BRAIN_OS_INTERFACE_PARENT: String(process.pid) } });
    enfant.on('error', () => process.exit(1));
    enfant.on('exit', (c) => process.exit(c ?? 0));
    for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { try { enfant.kill(s); } catch { /* déjà arrêtée */ } });
  }, 700);
}

// ---------- Parler à l'assistant ----------

const CONSIGNE = `Message du dirigeant, envoyé depuis son interface locale. Il est souvent dicté à la voix : tolère les fautes de transcription.
Réponds en quelques phrases courtes, faites pour être lues à voix haute : pas de tableau, pas de titre, pas de lien, pas de liste longue.
Tu peux lire le Brain, ranger une idée ou une tâche avec le moteur, et prendre sa réponse à une relance (skill relances). Tu ne modifies rien d'autre, tu n'envoies rien, tu ne paies rien et tu ne supprimes rien : si la demande l'exige, dis-lui de la faire dans Claude Code.
N'aborde aucune partie sensible (santé, vie perso, finances, patrimoine, introspection) depuis cette interface.

Message : `;
let occupe = false;
async function demander(texte, session) {
  if (occupe) throw new ErreurBrain('Je réponds déjà à une demande. Attends la fin, puis redemande.');
  const b = budget(brain);
  if (b.bloque) throw new ErreurBrain('Le budget IA du mois est atteint. Relève le plafond avec ton assistant dans Claude Code, ou attends le mois prochain.');
  occupe = true;
  try {
    const x = await lancerClaudeAsync(brain, CONSIGNE + texte, { reglages: 'voix', budgetMax: 0.5, reprendre: /^[\w-]{8,64}$/.test(session || '') ? session : undefined });
    if (x.cout) ajouter(brain, 'executions', { routine: 'interface', statut: x.ok ? 'ok' : 'echec', cout: Number(x.cout.toFixed(4)), heure: heureLocale() });
    if (!x.ok) throw new ErreurBrain(x.erreur ? `Je n'ai pas réussi à répondre : ${x.erreur.slice(0, 300)}` : 'Je n\'ai pas réussi à répondre. Vérifie que Claude Code est installé et connecté.');
    return { texte: x.texte || 'C\'est fait.', session: x.session || '' };
  } finally { occupe = false; }
}

// ---------- La voix locale (option) : Piper pour parler, Whisper pour écouter ----------

function executer(commande, args, entree) {
  return new Promise((ok, ko) => {
    const enfant = spawn(commande, args, { shell: false });
    let sortie = ''; let erreurs = '';
    const minuteur = setTimeout(() => { enfant.kill(); ko(new ErreurBrain('L\'outil de voix a mis trop de temps.')); }, 120000);
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.stderr.on('data', (d) => { erreurs += d; });
    enfant.on('error', (e) => { clearTimeout(minuteur); ko(new ErreurBrain(`Impossible de lancer l'outil de voix : ${e.message}`)); });
    enfant.on('close', (statut) => { clearTimeout(minuteur); if (statut === 0) ok(sortie); else ko(new ErreurBrain(`L'outil de voix a échoué : ${erreurs.slice(0, 200)}`)); });
    enfant.stdin.on('error', () => {});
    enfant.stdin.end(entree || '');
  });
}
const remplacer = (args, valeurs) => args.map((a) => String(a).replace(/\{(\w+)\}/g, (_, k) => valeurs[k] ?? ''));
async function dire(texte) {
  const { reglages: v, parole } = voixLocale();
  if (!parole) throw new ErreurBrain('La voix locale n\'est pas installée.');
  const sortie = path.join(os.tmpdir(), `brain-voix-${crypto.randomBytes(6).toString('hex')}.wav`);
  try {
    const args = remplacer(Array.isArray(v.piper.arguments) ? v.piper.arguments : ['--model', '{modele}', '--output_file', '{sortie}'], { modele: v.piper.modele, sortie });
    await executer(v.piper.commande, args, String(texte).slice(0, 4000));
    return fs.readFileSync(sortie);
  } finally { fs.rmSync(sortie, { force: true }); }
}
async function ecouter(son) {
  const { reglages: v, ecoute } = voixLocale();
  if (!ecoute) throw new ErreurBrain('L\'écoute locale n\'est pas installée.');
  if (son.length < 44 || son.subarray(0, 4).toString('latin1') !== 'RIFF') throw new ErreurBrain('Le son reçu n\'est pas un fichier WAV.');
  const fichier = path.join(os.tmpdir(), `brain-ecoute-${crypto.randomBytes(6).toString('hex')}.wav`);
  try {
    fs.writeFileSync(fichier, son, { mode: 0o600 });
    const args = remplacer(Array.isArray(v.whisper.arguments) ? v.whisper.arguments : ['-m', '{modele}', '-f', '{fichier}', '-l', 'fr', '-nt', '-np'], { modele: v.whisper.modele, fichier });
    return (await executer(v.whisper.commande, args)).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  } finally { fs.rmSync(fichier, { force: true }); }
}

// ---------- Les routes ----------

const TABLE = /^[a-z0-9-]{1,40}$/;
const triErreurs = {};
async function api(req, res, url) {
  const chemin = url.pathname;
  if (req.method === 'GET') {
    if (chemin === '/api/etat') { await passageAlertes(brain); return repondre(res, 200, etatGeneral()); }
    if (chemin.startsWith(RACINE_ALERTES)) { const r = await lireAlertes(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_IDEES)) { const r = lireIdees(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_ANNIVERSAIRES)) { const r = lireAnniversaires(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_ANNEE)) { const r = lireAnnee(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_REUNIONS)) { const r = lireReunions(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_PLANNING)) { const r = lirePlannings(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_CERVEAU)) { const r = lireCerveau(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_COMPETENCES)) { const r = lireCompetences(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    // Un média ou sa miniature : envoyé par morceaux, jamais comme une page (un fichier déposé ne peut rien lancer ici).
    if (chemin === FICHIER_MEDIA || chemin === MINIATURE_MEDIA) {
      const f = fichierAEnvoyer(brain, chemin, url.searchParams);
      return envoyerFichier(req, res, f.fichier, f.type, {
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        ...(f.miniature ? { 'Cache-Control': 'private, max-age=31536000, immutable' } : { 'Cache-Control': 'private, no-cache' }),
        ...(f.telecharger ? { 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.nom)}` } : {}),
      });
    }
    // L'aperçu d'une page de tunnel : une image, envoyée comme un fichier, jamais comme une page.
    if (chemin === APERCU_TUNNEL) {
      const f = apercuAEnvoyer(brain, url.searchParams);
      return envoyerFichier(req, res, f.fichier, f.type, { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", 'Cache-Control': 'private, max-age=31536000, immutable' });
    }
    if (chemin.startsWith(RACINE_TUNNELS)) { const r = lireTunnels(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin.startsWith(RACINE_MEDIATHEQUE)) { const r = lireMediatheque(brain, chemin, url.searchParams); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
    if (chemin === '/api/tables') return repondre(res, 200, tables(brain));
    if (chemin === '/api/table') {
      const nom = url.searchParams.get('nom') || '';
      if (!TABLE.test(nom)) throw new ErreurBrain('Nom de tableau invalide.');
      return repondre(res, 200, lister(brain, nom, url.searchParams.getAll('filtre')));
    }
    if (chemin === '/api/registre') {
      return repondre(res, 200, {
        domaines: listerDomaines(brain), casquettes: listerCasquettes(brain), agents: listerAgents(brain),
        budgets: (() => { try { return budgetsAgents(brain); } catch { return []; } })(),
        projets: listerProjets(brain), outils: listerOutils(brain),
        routines: listerRoutines(brain).map(({ demande, ...r }) => ({ ...r, resume: demande.slice(0, 160) })),
      });
    }
    if (chemin === '/api/vues') return repondre(res, 200, lireVues().map((v) => ({ nom: v.nom, titre: v.titre || v.nom, icone: v.icone || '', type: v.type || 'tableau', tableau: v.tableau })));
    if (chemin === '/api/vue') {
      const v = lireVues().find((x) => x.nom === slug(url.searchParams.get('nom') || ''));
      if (!v) throw new ErreurBrain('Vue introuvable.');
      return repondre(res, 200, calculerVue(v));
    }
    // La stack technique : outils, coûts, factures, audit.
    if (chemin === '/api/stack') return repondre(res, 200, etatStack(brain));
    if (chemin === '/api/stack/audit') return repondre(res, 200, auditStack(brain));
    if (chemin === '/api/stack/catalogue') {
      const miens = lireStack(brain).outils.filter((o) => !o.archive);
      return repondre(res, 200, { outils: chercherCatalogue(url.searchParams.get('q') || '').map((c) => ({ ...c, couleur: (CATEGORIES_STACK.find((x) => x.id === c.categorie) || { couleur: '#94a3b8' }).couleur, dans_la_stack: miens.some((o) => o.catalogue === c.slug) })) });
    }
    if (chemin === '/api/stack/factures/chercher') return repondre(res, 200, await chercherFactures(brain));
    if (chemin === '/api/stack/facture') { const f = fichierFacture(brain, url.searchParams.get('id') || ''); return envoyerFichier(req, res, f.chemin, f.type); }
    if (chemin === '/api/applis') return repondre(res, 200, lireApplis());
    if (chemin === '/api/maj') return repondre(res, 200, pageMaj());
    if (chemin === '/api/synchro-brain') return repondre(res, 200, etatSynchroBrain());
    if (chemin === '/api/packs') return repondre(res, 200, listerPacks(brain));
    // La vue dirigeant : le dernier relevé de chaque cockpit, sans appel réseau ; jamais une clé.
    // La base de contacts générale : les contacts des cockpits (copie locale) et les contacts directs du Brain.
    if (chemin === '/api/contacts') return repondre(res, 200, { contacts: listerContacts(brain, { q: url.searchParams.get('q') || '', domaine: url.searchParams.get('domaine') || '', source: url.searchParams.get('source') || '', accord: url.searchParams.get('accord') || '' }), etat: etatContacts(brain) });
    if (chemin === '/api/contacts/rendez-vous') return repondre(res, 200, { rendez_vous: rendezVousDuContact(url.searchParams.get('email') || '', evenements({})).slice(0, 50) });
    // Les webinaires : Jarvis pilote le serveur de webinaire de la personne ; rien n'en est gardé dans le Brain.
    if (chemin === '/api/webinaires') return repondre(res, 200, await etatWebinaires());
    if (chemin === '/api/webinaires/direct') return repondre(res, 200, await directWebinaire(url.searchParams.get('slug') || '', url.searchParams.get('depuis') || 0));
    if (chemin === '/api/webinaires/inscrits') return repondre(res, 200, await inscritsWebinaire(url.searchParams.get('slug') || ''));
    if (chemin === '/api/dirigeant') return repondre(res, 200, { ...vueDirigeant(brain), cockpits: listerCockpits(brain) });
    if (chemin === '/api/google') return repondre(res, 200, { client: clientConfigure(), comptes: listerComptes(), connexion, synchro: synchro.etat, agendas: etatAgendas(), courrier: reglagesCourrier(brain) });
    if (chemin === '/api/agenda') {
      const du = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('du') || '') ? url.searchParams.get('du') : dateLocale();
      const jours = Math.min(42, Math.max(1, Number(url.searchParams.get('jours')) || 7));
      const l = evenements({ du, au: jourPlus(du, jours) });
      return repondre(res, 200, { du, au: jourPlus(du, jours), evenements: l, conflits: conflits(l), agendas: etatAgendas(), synchro: synchro.etat });
    }
    // La vue par mois : la grille va du lundi de la première semaine au dimanche de la dernière.
    if (chemin === '/api/agenda/mois') {
      const voulu = /^\d{4}-\d{2}$/.test(url.searchParams.get('mois') || '') ? url.searchParams.get('mois') : dateLocale().slice(0, 7);
      const an = Number(voulu.slice(0, 4)); const m = Number(voulu.slice(5, 7));
      if (an < 2000 || an > 2100 || m < 1 || m > 12) return refuser(res, 400, 'Mois invalide.');
      const premier = `${voulu}-01`; const decalage = (new Date(`${premier}T12:00:00`).getDay() + 6) % 7;
      const jours = Math.ceil((decalage + new Date(an, m, 0).getDate()) / 7) * 7;
      const du = jourPlus(premier, -decalage); const au = jourPlus(du, jours);
      const r = await evenementsPeriode({ du, au });
      return repondre(res, 200, { mois: voulu, du, au, jours, aujourdhui: dateLocale(), evenements: r.evenements, incomplet: r.incomplet, agendas: etatAgendas(), synchro: synchro.etat });
    }
    if (chemin === '/api/agenda/creneaux') return repondre(res, 200, creneaux({ date: url.searchParams.get('date') || dateLocale(), duree: Number(url.searchParams.get('duree')) || 30 }));
    if (chemin === '/api/courrier') {
      return repondre(res, 200, {
        ...resumeCourrier(brain), vues: Object.entries(VUES_COURRIER).map(([id, v]) => ({ id, titre: v.titre })), gestes: GESTES_COURRIER, synchro: synchro.etat,
        messages: listerCourrier({ vue: url.searchParams.get('vue') || 'prioritaires', compte: url.searchParams.get('compte') || '', recherche: url.searchParams.get('recherche') || '' }),
        propositions: propositions(brain).map((p) => ({ ...p, nombre: p.cibles.length })),
      });
    }
    // Croissance : la liste des entreprises ne porte que des compteurs ; le détail se demande entreprise par entreprise.
    if (chemin === '/api/croissance') {
      return repondre(res, 200, {
        entreprises: entreprisesCroissance(brain), ensemble: vueEnsemble(brain, { du: url.searchParams.get('du') || undefined }),
        formats: Object.entries(FORMATS).map(([id, x]) => ({ id, nom: x.nom, plateforme: x.plateforme, pole: x.pole })),
        plateformes: PLATEFORMES, objectifs: OBJECTIFS, sources_pub: SOURCES_PUB, rubriques: RUBRIQUES.map(([id, nom, aide]) => ({ id, nom, aide })),
        statuts: [...STATUTS, ...STATUTS_A_COTE].map((id) => ({ id, nom: NOMS_STATUTS[id] })),
      });
    }
    if (chemin === '/api/croissance/entreprise') {
      const ent = url.searchParams.get('id') || '';
      return repondre(res, 200, {
        marque: lireMarque(brain, ent), reglages: lireReglages(brain, ent), semaine: semaineContenu(brain, ent, { du: url.searchParams.get('du') || undefined }),
        campagnes: listerCampagnes(brain, ent), idees: ideesDisponibles(brain, ent), travaux: listerTravaux(brain, { entreprise: ent, jours: 2 }),
      });
    }
    if (chemin === '/api/croissance/demarrage') return repondre(res, 200, demarrage(brain, url.searchParams.get('id') || undefined));
    if (chemin === '/api/croissance/intelligence') return repondre(res, 200, intel.analyser(brain, url.searchParams.get('id') || ''));
    if (chemin === '/api/croissance/intelligence/contenu') return repondre(res, 200, intel.bilanContenu(brain, url.searchParams.get('id') || '', url.searchParams.get('contenu') || ''));
    if (chemin === '/api/croissance/publicite') return repondre(res, 200, pub.etat(brain, url.searchParams.get('id') || ''));
    if (chemin === '/api/croissance/treg/diagnostic') return repondre(res, 200, await diagnosticTreg(brain));
    // L'Organique : comptes reliés (jamais le jeton), résultats et concurrents d'UNE entreprise.
    if (chemin === '/api/croissance/organique') {
      const ent = url.searchParams.get('id') || '';
      return repondre(res, 200, { comptes: comptesRelies(brain, ent), plateformes: catalogueComptes(), bilan: bilanOrganique(brain, ent), veille: veille(brain, ent), treg: etatTreg(brain), travaux: listerTravaux(brain, { entreprise: ent, jours: 2 }).filter((t) => ['publication', 'mesures'].includes(t.type)) });
    }
    // Le Studio : médias, montages, passages et miniatures d'UNE entreprise.
    if (chemin === '/api/croissance/studio') {
      const ent = url.searchParams.get('id') || '';
      const montages = listerMontages(brain, ent);
      return repondre(res, 200, {
        outils: (({ video, transcription, atelier }) => ({ video: { pret: video.pret, aide: video.aide }, transcription: { pret: transcription.pret, aide: transcription.aide }, atelier }))(outilsStudio()),
        medias: listerMedias(brain, ent), montages: montages.map((m) => ({ ...m, commentaires: listerCommentaires(brain, ent, m.id) })), clips: listerClips(brain, ent),
        cadres: Object.entries(CADRES).map(([id, c]) => ({ id, nom: c.nom })), modeles: Object.entries(MODELES_MINIATURE).map(([id, c]) => ({ id, nom: c.nom })), droits: DROITS,
        couleur: couleurStudio(brain, ent), travaux: listerTravaux(brain, { entreprise: ent, jours: 2 }), extensions: Object.keys(EXTENSIONS),
      });
    }
    if (chemin === '/api/croissance/studio/transcription') {
      const t = lireTranscription(brain, url.searchParams.get('id') || '', url.searchParams.get('media') || '');
      return repondre(res, 200, t ? { langue: t.langue, phrases: t.phrases, texte: t.texte } : { phrases: [], texte: '' });
    }
    if (chemin === '/api/croissance/media') {
      const ent = url.searchParams.get('entreprise') || '';
      const media = trouverMedia(brain, ent, url.searchParams.get('id') || '');
      const fichier = cheminMedia(brain, ent, media);
      return envoyerFichier(req, res, fichier, TYPES_MIME[path.extname(fichier).toLowerCase()] || 'application/octet-stream');
    }
    if (chemin === '/api/tri') return repondre(res, 200, { comptes: etatTri({ recherche: url.searchParams.get('recherche') || '', max: Number(url.searchParams.get('max')) || 300 }), erreurs: triErreurs });
    if (chemin === '/api/courrier/message') return repondre(res, 200, await lireMessage(url.searchParams.get('compte') || '', url.searchParams.get('id') || ''));
    if (chemin === '/api/relance') return repondre(res, 200, repondreRelance(brain, url.searchParams.get('id') || '', 'montrer'));
    if (chemin === '/api/equipes') return repondre(res, 200, listerEquipes(brain));
    if (chemin === '/api/agents/journal') {
      const nom = String(url.searchParams.get('agent') || '');
      if (!nom) return repondre(res, 200, quiAFaitQuoi(brain, { jours: 30, lireActions }));
      const j = journalAgent(brain, nom, { jours: 30, lireActions, listerAccords, listerMissions });
      return j ? repondre(res, 200, j) : refuser(res, 404, 'Agent introuvable.');
    }
    if (chemin === '/api/confiance') {
      const r = lireRegles(brain);
      return repondre(res, 200, { ...r, pause: listerRelances(brain).pause, accords: listerAccords(brain).slice(0, 40).map(apercuAccord), actions: lireActions(brain, { jours: 14 }).slice(0, 60).map(({ empreinte, appel, ...a }) => a) });
    }
    return refuser(res, 404, 'Adresse inconnue.');
  }
  if (req.method !== 'POST') return refuser(res, 405, 'Méthode refusée.');

  if (chemin === '/api/voix/ecouter') {
    const son = await lireCorps(req, 20 * 1024 * 1024);
    return repondre(res, 200, { texte: await ecouter(son) });
  }
  // Un fichier envoyé par le navigateur (import ou prise de l'enregistreur) : écrit sur le disque au fil de l'eau.
  if (chemin === '/api/croissance/studio/televerser') {
    const p = url.searchParams;
    const m = await recevoirMedia(brain, p.get('entreprise') || '', req, { nom: String(p.get('nom') || 'media').slice(0, 160), ext: String(p.get('ext') || '').toLowerCase(), origine: p.get('origine') === 'enregistrement' ? 'enregistrement' : 'import', taille: Number(req.headers['content-length']) || 0, declinaison: /^dc-\d+$/.test(p.get('contenu') || '') ? p.get('contenu') : '' });
    return repondre(res, 200, m);
  }
  // Une facture déposée à la main : un PDF ou une image, 10 Mo au plus.
  // Un média déposé dans la médiathèque : écrit au fil de l'eau (jamais en entier en mémoire). Sa miniature suit, toute petite.
  if (chemin === DEPOT_MEDIA) return repondre(res, 200, await deposerMedia(brain, url.searchParams, req, Number(req.headers['content-length']) || 0));
  if (chemin === MINIATURE_MEDIA) return repondre(res, 200, deposerMiniature(brain, url.searchParams, await lireCorps(req, TAILLE_MINIATURE)));
  if (chemin === DEPOT_PIECE) return repondre(res, 200, deposerPiece(brain, url.searchParams, await lireCorps(req, TAILLE_DEPOT)));
  if (chemin === '/api/stack/factures/deposer') {
    const p = url.searchParams;
    return repondre(res, 200, deposerFacture(brain, await lireCorps(req, 10 * 1024 * 1024), { nom: String(p.get('nom') || 'facture').slice(0, 200), outil: p.get('outil') || '', periode: p.get('periode') || undefined, montant: p.get('montant') || 0 }));
  }
  const corps = await lireJsonCorps(req);
  if (chemin.startsWith(RACINE_IDEES)) { const r = await ecrireIdees(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_ALERTES)) { const r = await ecrireAlertes(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_ANNIVERSAIRES)) { const r = ecrireAnniversaires(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_ANNEE)) { const r = ecrireAnnee(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_REUNIONS)) { const r = ecrireReunions(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_PLANNING)) { const r = await ecrirePlannings(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_CERVEAU)) { const r = ecrireCerveau(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_COMPETENCES)) { const r = ecrireCompetences(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_TUNNELS)) { const r = await ecrireTunnels(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin.startsWith(RACINE_MEDIATHEQUE)) { const r = await ecrireMediatheque(brain, chemin, corps); return r === undefined ? refuser(res, 404, 'Adresse inconnue.') : repondre(res, 200, r); }
  if (chemin === '/api/demande') {
    const texte = String(corps.texte || '').trim();
    if (!texte) throw new ErreurBrain('Le message est vide.');
    return repondre(res, 200, await demander(texte.slice(0, 4000), corps.session));
  }
  if (chemin === '/api/table/ajouter') {
    if (!TABLE.test(corps.table || '') || !corps.ligne || typeof corps.ligne !== 'object' || Array.isArray(corps.ligne)) throw new ErreurBrain('Demande invalide.');
    return repondre(res, 200, ajouter(brain, corps.table, corps.ligne));
  }
  if (chemin === '/api/table/modifier') {
    if (!TABLE.test(corps.table || '') || typeof corps.id !== 'string' || !corps.changement || typeof corps.changement !== 'object') throw new ErreurBrain('Demande invalide.');
    return repondre(res, 200, modifier(brain, corps.table, corps.id, corps.changement));
  }
  // Les réponses à une relance viennent d'un clic de la personne dans sa propre interface.
  if (chemin === '/api/relance/repondre') {
    if (typeof corps.id !== 'string' || !['reporter', 'faite', 'ecartee', 'utile', 'pas-utile'].includes(corps.reponse)) throw new ErreurBrain('Demande invalide.');
    return repondre(res, 200, repondreRelance(brain, corps.id, corps.reponse, { jusqua: typeof corps.jusqua === 'string' ? corps.jusqua.slice(0, 30) : undefined }));
  }
  // Les mises à jour : chaque étape part d'un clic de la personne dans sa propre interface.
  if (chemin === '/api/maj/verifier') { verifierMaj(brain); return repondre(res, 200, pageMaj()); }
  if (chemin === '/api/maj/reporter') return repondre(res, 200, reporterMaj(brain, { jours: Number(corps.jours) || 7 }));
  if (chemin === '/api/maj/ajouter') return repondre(res, 200, ajouterElement(brain, String(corps.element || '')));
  if (chemin === '/api/maj/plugins') { const r = mettreAJourPlugins(brain); claudeVu.quand = 0; return repondre(res, 200, r); }
  if (chemin === '/api/maj/appliquer') {
    const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,80}$/.test(x)) : []);
    const fait = appliquerMaj(brain, { elements: ids(corps.elements), refuses: ids(corps.refuses), jamais: ids(corps.jamais) });
    let plugins; try { plugins = mettreAJourPlugins(brain); } catch (e) { plugins = { cli: false, commandes: commandesPlugins(['brain']), raison: e.message }; }
    relancerBientot();
    return repondre(res, 200, { ...fait, plugins, relancer: true });
  }
  if (chemin === '/api/maj/revenir') { const r = revenirMaj(brain); relancerBientot(); return repondre(res, 200, { ...r, relancer: true }); }
  // Une équipe d'agents ne s'installe que d'un clic de la personne (jamais depuis une routine).
  if (chemin === '/api/equipes/installer') return repondre(res, 200, installerEquipe(brain, { id: String(corps.id || ''), parLaPersonne: true }));
  if (chemin === '/api/equipes/retirer') return repondre(res, 200, retirerEquipe(brain, { id: String(corps.id || ''), parLaPersonne: true }));
  if (chemin === '/api/packs/installer') {
    return repondre(res, 200, installerPack(brain, String(corps.pack || '')));
  }
  // Les cockpits : chaque geste part d'un clic de la personne ; la clé est collée ici, jamais dans la conversation.
  if (chemin === '/api/dirigeant/actualiser') { await etatCockpits(brain, {}); return repondre(res, 200, { ...vueDirigeant(brain), cockpits: listerCockpits(brain) }); }
  // La stack technique.
  if (chemin === '/api/stack/ajouter') return repondre(res, 200, await ajouterOutil(brain, corps));
  if (chemin === '/api/stack/modifier') return repondre(res, 200, modifierOutil(brain, String(corps.id || ''), corps));
  if (chemin === '/api/stack/retirer') return repondre(res, 200, retirerOutil(brain, String(corps.id || '')));
  if (chemin === '/api/stack/logo') return repondre(res, 200, poserLogoOutil(brain, String(corps.id || ''), String(corps.image || '')));
  if (chemin === '/api/stack/logos') return repondre(res, 200, await recupererLogos(brain, String(corps.id || '')));
  if (chemin === '/api/stack/chiffre-affaires') return repondre(res, 200, reglerChiffreAffaires(brain, corps.montant));
  if (chemin === '/api/stack/factures/recuperer') return repondre(res, 200, await recupererFactures(brain, corps.choix));
  if (chemin === '/api/stack/factures/modifier') return repondre(res, 200, modifierFacture(brain, String(corps.id || ''), corps));
  if (chemin === '/api/stack/factures/retirer') return repondre(res, 200, retirerFacture(brain, String(corps.id || '')));
  // L'identité d'une entreprise (logo, couleur, sigle, phrase, site) : elle vit dans sa charte.
  if (chemin === '/api/entreprises/identite') { const c = {}; for (const k of ['couleur', 'sigle', 'phrase', 'site']) if (typeof corps[k] === 'string') c[k] = corps[k]; return repondre(res, 200, reglerIdentite(brain, String(corps.domaine || ''), c)); }
  if (chemin === '/api/entreprises/logo') return repondre(res, 200, poserLogo(brain, String(corps.domaine || ''), String(corps.image || '')));
  if (chemin === '/api/entreprises/logo/retirer') return repondre(res, 200, retirerLogo(brain, String(corps.domaine || '')));
  if (chemin === '/api/cockpits/ajouter') return repondre(res, 200, await ajouterCockpit(brain, { domaine: String(corps.domaine || ''), url: String(corps.url || ''), cle: String(corps.cle || '') }));
  if (chemin === '/api/cockpits/retirer') return repondre(res, 200, retirerCockpit(brain, String(corps.id || '')));
  // Agenda et mails : chaque geste part d'un clic de la personne dans sa propre interface.
  if (chemin === '/api/google/client') return repondre(res, 200, enregistrerClient(String(corps.texte || '')));
  if (chemin === '/api/google/connecter') {
    const { url: page, fin } = await demarrerConnexion({ domaine: String(corps.domaine || '') });
    Object.assign(connexion, { etat: 'en-attente', email: '', erreur: '' });
    fin.then((c) => { Object.assign(connexion, { etat: 'reliee', email: c.email }); synchroniserTout(); })
      .catch((e) => { Object.assign(connexion, { etat: 'echec', erreur: e.message }); });
    return repondre(res, 200, { url: page });
  }
  if (chemin === '/api/google/compte') return repondre(res, 200, reglerCompte(String(corps.email || ''), { domaine: typeof corps.domaine === 'string' ? corps.domaine : undefined, services: Array.isArray(corps.services) ? corps.services : undefined }));
  if (chemin === '/api/google/deconnecter') return repondre(res, 200, await deconnecterGoogle(String(corps.email || '')));
  if (chemin === '/api/synchroniser') return repondre(res, 200, await synchroniserTout({ analyser: corps.analyser !== false }));
  // Lance la synchro de tout le Brain et répond tout de suite ; un deuxième clic rejoint celle qui tourne.
  if (chemin === '/api/synchro-brain') { lancerSynchroBrain(); return repondre(res, 200, etatSynchroBrain()); }
  if (chemin.startsWith('/api/webinaires/')) {
    const s = String(corps.slug || ''); const { slug: _s, ...reste } = corps;
    switch (chemin.slice(16)) {
      case 'relier': return repondre(res, 200, await relierWebinaire(corps.adresse, corps.cle));
      case 'delier': return repondre(res, 200, delierWebinaire());
      case 'creer': return repondre(res, 200, await creerWebinaire(reste));
      case 'modifier': return repondre(res, 200, await modifierWebinaire(s, reste));
      case 'archiver': return repondre(res, 200, await archiverWebinaire(s));
      case 'effacer': return repondre(res, 200, await effacerDonneesWebinaire(s));
      case 'regie': { const { commande, ...donnees } = reste; return repondre(res, 200, await regieWebinaire(s, String(commande || ''), donnees)); }
      case 'retirer-inscrit': return repondre(res, 200, await retirerInscritWebinaire(s, String(corps.id || '')));
      case 'regler': return repondre(res, 200, await reglerWebinaire(reste));
      case 'essai-mail': return repondre(res, 200, await essaiMailWebinaire(String(corps.a || '')));
      case 'contacts': return repondre(res, 200, await verserInscrits(brain, s, { domaine: String(corps.domaine || ''), presentsSeulement: corps.presents === true }));
      default: return repondre(res, 404, { erreur: 'Demande inconnue.' });
    }
  }
  if (chemin === '/api/contacts/ajouter') return repondre(res, 200, ajouterContact(brain, corps));
  if (chemin === '/api/contacts/modifier') { const { id, ...reste } = corps; return repondre(res, 200, modifierContact(brain, String(id || ''), reste)); }
  if (chemin === '/api/contacts/retirer') return repondre(res, 200, retirerContact(brain, String(corps.id || '')));
  if (chemin === '/api/contacts/synchroniser') return repondre(res, 200, { ...(await synchroniserContactsCockpits(brain)), etat: etatContacts(brain) });
  if (chemin === '/api/agenda/suivre') return repondre(res, 200, suivreCalendrier(String(corps.email || ''), String(corps.id || ''), Boolean(corps.suivi)));
  if (chemin === '/api/agenda/creer') return repondre(res, 200, await creerEvenement(String(corps.compte || ''), String(corps.agenda || ''), { titre: corps.titre, debut: corps.debut, fin: corps.fin, lieu: String(corps.lieu || ''), description: String(corps.description || ''), type: String(corps.type || 'rendez-vous'), lien: String(corps.lien || ''), invites: Array.isArray(corps.invites) ? corps.invites.map(String) : String(corps.invites || ''), inviter: corps.inviter === true }));
  if (chemin === '/api/agenda/modifier') {
    // Seul ce que le formulaire envoie change : un champ absent reste comme il est.
    const texte = (v) => (v === undefined || v === null ? undefined : String(v));
    return repondre(res, 200, await modifierEvenement(String(corps.compte || ''), String(corps.agenda || ''), String(corps.id || ''), { titre: texte(corps.titre), debut: texte(corps.debut), fin: texte(corps.fin), lieu: texte(corps.lieu), lien: texte(corps.lien), description: texte(corps.description), invites: corps.invites === undefined || corps.invites === null ? undefined : (Array.isArray(corps.invites) ? corps.invites.map(String) : String(corps.invites)), prevenir: corps.prevenir === true }));
  }
  if (chemin === '/api/agenda/deplacer') return repondre(res, 200, await deplacerEvenement(String(corps.compte || ''), String(corps.agenda || ''), String(corps.id || ''), { debut: corps.debut, fin: corps.fin }));
  if (chemin === '/api/agenda/annuler') return repondre(res, 200, await annulerEvenement(String(corps.compte || ''), String(corps.agenda || ''), String(corps.id || '')));
  // Le grand tri : l'inventaire tourne en fond ; chaque geste en masse part d'un clic, après le nombre exact.
  if (chemin === '/api/tri/inventaire') {
    const email = String(corps.compte || '');
    delete triErreurs[email];
    inventorier(email).catch((e) => { triErreurs[email] = e.message; });
    await new Promise((ok) => { setTimeout(ok, 300); });
    if (triErreurs[email]) throw new ErreurBrain(triErreurs[email]);
    return repondre(res, 200, { lance: true });
  }
  const cibleTri = () => ({ compte: String(corps.compte || ''), expediteur: typeof corps.expediteur === 'string' ? corps.expediteur : undefined, paquet: typeof corps.paquet === 'string' ? corps.paquet : undefined, action: String(corps.action || '') });
  if (chemin === '/api/tri/compter') return repondre(res, 200, await compterTri(cibleTri()));
  if (chemin === '/api/tri/agir') return repondre(res, 200, await agirTri(brain, { ...cibleTri(), attendu: Number.isFinite(corps.attendu) ? corps.attendu : undefined }));
  if (chemin === '/api/tri/annuler') return repondre(res, 200, await annulerTri(brain, String(corps.compte || '')));
  // Croissance : chaque écriture part d'un clic de la personne ; l'entreprise est vérifiée par le moteur à chaque appel.
  if (chemin.startsWith('/api/croissance/')) {
    const ent = String(corps.entreprise || '');
    const id = String(corps.id || '');
    if (chemin === '/api/croissance/mode') return repondre(res, 200, reglerMode(brain, String(corps.mode || '')));
    const scripts = (campagne, titre) => { const t = deposerTravail(brain, { type: 'scripts', entreprise: ent, titre: `Scripts : ${titre}`, entree: { campagne } }); lancerOuvrier(brain); return t; };
    if (chemin === '/api/croissance/marque') return repondre(res, 200, ecrireMarque(brain, ent, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
    if (chemin === '/api/croissance/regler') return repondre(res, 200, reglerEntreprise(brain, ent, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
    if (chemin === '/api/croissance/campagne') {
      const r = creerCampagne(brain, ent, { idee: typeof corps.idee === 'string' ? corps.idee : undefined, titre: corps.titre, objectif: corps.objectif, pilier: corps.pilier, offre: corps.offre, formats: corps.formats });
      return repondre(res, 200, { ...r, travail: corps.ecrire ? scripts(r.campagne.id, r.campagne.titre) : null });
    }
    if (chemin === '/api/croissance/scripts') { const c = listerCampagnes(brain, ent).find((x) => x.id === String(corps.campagne || '')); if (!c) throw new ErreurBrain('Campagne inconnue.'); return repondre(res, 200, scripts(c.id, c.titre)); }
    if (chemin === '/api/croissance/script') return repondre(res, 200, ecrireScript(brain, ent, id, { script: corps.script, accroches: corps.accroches, titre: corps.titre }));
    if (chemin === '/api/croissance/valider') return repondre(res, 200, validerContenu(brain, ent, { objet: id, type: corps.type, decision: corps.decision, note: corps.note }));
    if (chemin === '/api/croissance/statut') return repondre(res, 200, changerStatut(brain, ent, id, String(corps.statut || '')));
    if (chemin === '/api/croissance/decliner') return repondre(res, 200, decliner(brain, ent, id, String(corps.format || '')));
    if (chemin === '/api/croissance/dupliquer') return repondre(res, 200, dupliquer(brain, ent, id));
    if (chemin === '/api/croissance/planifier') return repondre(res, 200, planifier(brain, ent, id, { date: corps.date, heure: corps.heure || undefined }));
    if (chemin === '/api/croissance/retirer') return repondre(res, 200, retirerDuPlan(brain, ent, id));
    if (chemin === '/api/croissance/plan') return repondre(res, 200, proposerPlan(brain, ent, { du: corps.du || undefined, appliquer: Boolean(corps.appliquer) }));
    if (chemin === '/api/croissance/travail/relancer') { const t = relancerTravail(brain, id); lancerOuvrier(brain); return repondre(res, 200, t); }
    // Le jeton d'accès arrive ici depuis le champ de la page, part dans le dossier privé, et ne revient jamais.
    if (chemin === '/api/croissance/compte/relier') return repondre(res, 200, await relierCompte(brain, ent, String(corps.plateforme || ''), String(corps.jeton || '').trim()));
    if (chemin === '/api/croissance/compte/retirer') return repondre(res, 200, delierCompte(brain, ent, String(corps.plateforme || '')));
    if (chemin === '/api/croissance/programmer') { const p = programmer(brain, ent, id, { date: corps.date, heure: corps.heure, legende: corps.legende, maintenant: corps.maintenant === true }); if (corps.maintenant === true) battement(brain).catch(() => {}); return repondre(res, 200, p); }
    if (chemin === '/api/croissance/annuler') return repondre(res, 200, annulerProgrammation(brain, ent, id));
    if (chemin === '/api/croissance/mesures') { const t = deposerTravail(brain, { type: 'mesures', entreprise: ent, titre: 'Relever les résultats', entree: { essai: Date.now() } }); lancerOuvrier(brain); return repondre(res, 200, t); }
    if (chemin === '/api/croissance/concurrent') return repondre(res, 200, ajouterConcurrent(brain, ent, { nom: corps.nom, plateforme: corps.plateforme || 'instagram', lien: corps.lien || '', abonnes: corps.abonnes, note: corps.note || '' }));
    if (chemin === '/api/croissance/concurrent/retirer') return repondre(res, 200, retirerConcurrent(brain, ent, id));
    if (chemin === '/api/croissance/repere') return repondre(res, 200, ajouterRepere(brain, ent, { concurrent: id, lien: corps.lien || '', vues: corps.vues, date: corps.date || '', accroche: corps.accroche || '', mecanisme: corps.mecanisme || '' }));
    // La publicité : chaque route vient d'un clic de la personne (accord), et le moteur revérifie les garde-fous à chaque fois.
    // Ce qui marche : des essais, des résultats notés à la main, des recommandations suivies ou écartées. Rien ne part à l'extérieur.
    if (chemin.startsWith('/api/croissance/intelligence/')) {
      const action = chemin.slice('/api/croissance/intelligence/'.length);
      if (action === 'essai') return repondre(res, 200, intel.creerEssai(brain, ent, { hypothese: corps.hypothese, variable: String(corps.variable || ''), a: String(corps.a || ''), b: String(corps.b || ''), indicateur: String(corps.indicateur || 'vues'), jours: Number(corps.jours || 7), ecart_min: Number(corps.ecart_min || 20) }));
      if (action === 'essai-arreter') return repondre(res, 200, intel.arreterEssai(brain, ent, id));
      if (action === 'suivre') return repondre(res, 200, intel.suivre(brain, ent, String(corps.cle || '')));
      if (action === 'ecarter') return repondre(res, 200, intel.ecarter(brain, ent, String(corps.cle || '')));
      if (action === 'resultat') return repondre(res, 200, intel.noterResultat(brain, ent, id, { date: String(corps.date || ''), heure: String(corps.heure || '12:00'), lien: String(corps.lien || ''), vues: corps.vues, comptes_touches: corps.comptes_touches, enregistrements: corps.enregistrements, partages: corps.partages, commentaires: corps.commentaires }));
    }
    if (chemin.startsWith('/api/croissance/pub/')) {
      const action = chemin.slice('/api/croissance/pub/'.length);
      if (action === 'relier') return repondre(res, 200, await pub.relier(brain, ent, String(corps.jeton || '').trim(), String(corps.compte || '')));
      if (action === 'retirer') return repondre(res, 200, pub.delier(brain, ent));
      if (action === 'garde-fous') return repondre(res, 200, pub.reglerGardeFous(brain, ent, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
      if (action === 'relever') return repondre(res, 200, await pub.relever(brain, ent, { periode: String(corps.periode || '7j') }));
      const apres = async (r) => { try { await pub.relever(brain, ent, { periode: (pub.etat(brain, ent).releve || {}).periode || '7j' }); } catch { /* la photo se refera */ } return repondre(res, 200, r); };
      if (action === 'pause') return apres(await pub.mettreEnPause(brain, ent, id, { accord: true }));
      if (action === 'budget') return apres(await pub.changerBudget(brain, ent, id, corps.montant, { accord: true }));
      if (action === 'preparer') return apres(await pub.preparerCampagne(brain, ent, { declinaison: id, objectif: String(corps.objectif || ''), budget_jour: corps.budget_jour, accord: true }));
      if (action === 'approuver') return apres(await pub.approuver(brain, ent, id));
      if (action === 'ecarter') return repondre(res, 200, pub.ecarter(brain, ent, id));
      if (action === 'arret') return apres(await pub.arretUrgence(brain, ent));
      if (action === 'lever') return repondre(res, 200, pub.leverArret(brain, ent));
    }
    // La passerelle Treg : la clé arrive du champ de la page et ne revient jamais ; un appel au-dessus du seuil demande un clic.
    if (chemin === '/api/croissance/treg/relier') return repondre(res, 200, await relierTreg(brain, String(corps.jeton || '').trim()));
    if (chemin === '/api/croissance/treg/retirer') return repondre(res, 200, delierTreg(brain));
    if (chemin === '/api/croissance/treg/activer') return repondre(res, 200, activerTreg(brain, corps.actif === true));
    if (chemin === '/api/croissance/treg/plafonds') return repondre(res, 200, reglerPlafonds(brain, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
    if (chemin === '/api/croissance/concurrent/relever') {
      try { return repondre(res, 200, await releverConcurrent(brain, ent, id, { accord: corps.accord === true })); } catch (e) { if (e instanceof ErreurBrain && e.accord) return repondre(res, 200, { accord_requis: e.accord }); throw e; }
    }
    if (chemin === '/api/croissance/adapter') return repondre(res, 200, adapterRepere(brain, ent, id, { angle: corps.angle || '' }));
    if (chemin.startsWith('/api/croissance/studio/')) {
      const action = chemin.slice('/api/croissance/studio/'.length);
      const travail = (type, titre, entree) => { const t = deposerTravail(brain, { type, entreprise: ent, titre, entree }); lancerOuvrier(brain); return repondre(res, 200, t); };
      const nombre = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? undefined : Number(v));
      if (action === 'installer-transcription') return travail('installer-transcription', 'Installer la transcription', {});
      if (action === 'media') return repondre(res, 200, modifierMedia(brain, ent, id, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
      if (action === 'archiver') return repondre(res, 200, archiverMedia(brain, ent, id));
      if (action === 'transcrire') { const m = trouverMedia(brain, ent, id); if (!outilsStudio().transcription.pret) throw new ErreurBrain(outilsStudio().transcription.aide); return travail('transcription', `Transcrire : ${m.nom}`, { media: m.id, langue: /^[a-z]{2}$/.test(corps.langue || '') ? corps.langue : 'fr' }); }
      if (action === 'phrase') return repondre(res, 200, corrigerPhrase(brain, ent, id, Number(corps.index), corps.texte));
      if (action === 'montage') return repondre(res, 200, await creerMontage(brain, ent, { media: id, titre: corps.titre, cadre: corps.cadre || 'vertical', de: nombre(corps.de), a: nombre(corps.a), accroche: corps.accroche, couper_silences: corps.couper_silences !== false, declinaison: typeof corps.contenu === 'string' ? corps.contenu : '' }));
      if (action === 'modifier') return repondre(res, 200, modifierMontage(brain, ent, id, corps.changement && typeof corps.changement === 'object' ? corps.changement : {}));
      if (action === 'revenir') return repondre(res, 200, revenirVersion(brain, ent, id, corps.version));
      if (action === 'rendre') { const m = trouverMontage(brain, ent, id); return travail('rendu', `Rendu : ${m.titre} (v${m.version})`, { montage: m.id, version: m.version }); }
      if (action === 'consigne') { const m = trouverMontage(brain, ent, id); const texte = String(corps.texte || '').trim().slice(0, 1000); if (!texte) throw new ErreurBrain('Dis ce que tu veux changer.'); return travail('consigne', `Retouche : ${m.titre}`, { montage: m.id, consigne: texte, version: m.version }); }
      if (action === 'clips') { const m = trouverMedia(brain, ent, id); if (!m.transcrit) throw new ErreurBrain('Transcris d\'abord cette vidéo.'); return travail('clips', `Chercher les passages : ${m.nom}`, { media: m.id, nombre: nombre(corps.nombre) || 6, essai: Date.now() }); }
      if (action === 'clip-retenir') return repondre(res, 200, await retenirClip(brain, ent, id, { cadre: corps.cadre || 'vertical' }));
      if (action === 'clip-ecarter') return repondre(res, 200, ecarterClip(brain, ent, id));
      if (action === 'miniature') { const o = { media: id, t: nombre(corps.t), texte: corps.texte, couleur: corps.couleur }; return repondre(res, 200, corps.variantes ? await variantesMiniature(brain, ent, o) : [await creerMiniature(brain, ent, { ...o, modele: corps.modele || 'bandeau' })]); }
      if (action === 'commenter') return repondre(res, 200, commenter(brain, ent, id, { t: nombre(corps.t) || 0, texte: corps.texte }));
      if (action === 'commentaire') return repondre(res, 200, traiterCommentaire(brain, ent, id, corps.traite !== false));
      if (action === 'attacher') return repondre(res, 200, attacherMontage(brain, ent, id, String(corps.contenu || '')));
      if (action === 'couleur') return repondre(res, 200, reglerStudio(brain, ent, { couleur: corps.couleur }));
    }
  }
  if (chemin === '/api/courrier/reglages') return repondre(res, 200, reglerCourrier(brain, { mode: corps.mode, analyse_auto: corps.analyse_auto }));
  if (chemin === '/api/courrier/analyser') return repondre(res, 200, await analyserCourrier(brain, { max: 25 }));
  if (chemin === '/api/courrier/agir') return repondre(res, 200, await agirCourrier(brain, String(corps.action || ''), Array.isArray(corps.cibles) ? corps.cibles : []));
  if (chemin === '/api/courrier/proposer-reponse') return repondre(res, 200, await proposerReponse(brain, String(corps.compte || ''), String(corps.id || ''), String(corps.consigne || '')));
  if (chemin === '/api/courrier/brouillon') return repondre(res, 200, await creerBrouillon(String(corps.compte || ''), String(corps.id || ''), String(corps.texte || '')));
  // Le budget d'un agent : seule la personne le règle, depuis la page Équipe (code d'accès + clic).
  if (chemin === '/api/budgets/agent') return repondre(res, 200, reglerBudgetAgent(brain, String(corps.agent || ''), { parMission: corps.mission === undefined || corps.mission === '' ? undefined : corps.mission, mois: corps.mois === undefined || corps.mois === '' ? undefined : corps.mois, parLaPersonne: true }));
  // La file des accords : seule la personne, depuis cette page (code d'accès + clic), répond oui ou non.
  if (chemin === '/api/accords/repondre') return repondre(res, 200, apercuAccord(repondreAccord(brain, String(corps.id || ''), { oui: corps.oui === true ? true : corps.oui === false ? false : undefined, note: corps.note, parLaPersonne: true })));
  if (chemin === '/api/relances/pause') return repondre(res, 200, reglerRelances(brain, { pause: Boolean(corps.pause) }));
  if (chemin === '/api/voix/dire') return repondre(res, 200, await dire(corps.texte || ''), 'audio/wav');
  if (chemin === '/api/apparence') return repondre(res, 200, reglerApparence(brain, corps));
  if (chemin === '/api/apparence/remettre') return repondre(res, 200, remettreApparence(brain));
  if (chemin === '/api/reglages/telegram') return repondre(res, 200, enregistrerJeton(String(corps.jeton || '')));
  if (chemin === '/api/reglages/telegram/associer') return repondre(res, 200, await associer());
  if (chemin === '/api/reglages/telegram/tester') return repondre(res, 200, await envoyerTelegram('Test : ton assistant est bien relié à ton téléphone.'));
  return refuser(res, 404, 'Adresse inconnue.');
}

const serveur = http.createServer(async (req, res) => {
  try {
    if (!hotes.has(String(req.headers.host || ''))) return refuser(res, 403, 'Hôte refusé.');
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (url.pathname.startsWith('/api/local/')) return local(req, res, url.pathname);
    if (url.pathname.startsWith('/api/')) {
      if (req.headers.origin && !origines.has(req.headers.origin)) return refuser(res, 403, 'Origine refusée.');
      const lecture = req.method === 'GET' && ['/api/croissance/media', '/api/stack/facture', FICHIER_MEDIA, MINIATURE_MEDIA, APERCU_TUNNEL].includes(url.pathname) && memeCode(url.searchParams.get('code'));
      if (!lecture && !memeCode(req.headers['x-brain-code'])) return refuser(res, 401, 'Code d\'accès manquant ou périmé. Rouvre le lien affiché au lancement de l\'interface.');
      return await api(req, res, url);
    }
    if (req.method !== 'GET') return refuser(res, 405, 'Méthode refusée.');
    const chemin = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!FICHIERS.has(chemin)) return refuser(res, 404, 'Page inconnue.');
    return repondre(res, 200, fs.readFileSync(path.join(PUBLIC, chemin)), TYPES[path.extname(chemin)] || 'application/octet-stream');
  } catch (e) {
    if (e instanceof ErreurBrain) return refuser(res, 400, e.message);
    process.stderr.write(`Erreur de l'interface : ${e.stack || e}\n`);
    return refuser(res, 500, 'Erreur inattendue de l\'interface.');
  }
});

serveur.on('error', (e) => {
  process.stderr.write(e.code === 'EADDRINUSE'
    ? `✗ Le port ${port} est déjà pris : l'interface tourne peut-être déjà. Sinon relance avec --port ${port + 1}.\n`
    : `✗ L'interface n'a pas pu démarrer : ${e.message}\n`);
  process.exit(1);
});
serveur.listen(port, '127.0.0.1', () => {
  const adresse = `http://127.0.0.1:${port}/?code=${code}`;
  noterPresence(port, { pid: process.pid, port, jeton: jetonLocal, brain, lancement: LANCEMENT });
  process.on('exit', () => effacerPresence(port, process.pid));
  if (lanceParSession) noterDemarrage(brain, { pret_ms: Math.round(process.uptime() * 1000) });
  process.stdout.write(`\n  ${config(brain).assistant || 'Ton assistant'} t'attend ici :\n\n    ${adresse}\n\n  Cette page n'est visible que depuis cet ordinateur.\n  Garde cette fenêtre ouverte ; Ctrl+C pour arrêter l'interface.\n\n`);
  setTimeout(() => { synchroniserTout(); }, 4000).unref();
  setInterval(() => { synchroniserTout(); }, 10 * 60 * 1000).unref();
  // Chaque minute : les publications dont l'heure est venue partent, les résultats se relèvent une fois par jour.
  const battre = () => { battement(brain).catch((e) => process.stderr.write(`Publication : ${e.message}\n`)); };
  setTimeout(battre, 8000).unref(); setInterval(battre, 60 * 1000).unref();
  if (opt['sans-ouvrir'] || process.env.BRAIN_OS_AUTOMATIQUE) return;
  ouvrirPage();
});
// Un arrêt demandé par le système (fermeture de session, Ctrl+C) passe par la sortie normale, qui efface la note de présence.
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (!relance) process.exit(0); });
