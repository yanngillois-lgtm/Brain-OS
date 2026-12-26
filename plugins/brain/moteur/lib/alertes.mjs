// Brain OS — les alertes : le moteur prévient la personne des événements de son Brain, sans IA et sans réseau.
// Les règles (le catalogue ci-dessous) se règlent dans 00_systeme/alertes.json : allumer, éteindre, délai, canal, niveau.
// L'évaluation tourne au battement des routines (toutes les 15 minutes) et quand l'interface est ouverte.
// Chaque alerte a une clé : une fois donnée, elle ne revient jamais. Pendant les heures calmes, rien ne part sur Telegram :
// l'alerte attend la fin des heures calmes (si elle compte encore), la cloche la garde.
// Aucune alerte ne part vers un tiers : seulement la cloche de l'interface, le brief du matin et le Telegram de la personne.
// Parties sensibles : une tâche d'un domaine sensible ne dit jamais son titre hors de l'interface ; les finances perso
// n'ont pas d'alerte (verrouillée tant que le consentement dit « seulement quand tu le demandes »).
import path from 'node:path';
import { avecVerrou, config, dateLocale, ecrireJson, erreur, etat, existe, heureLocale, lireJson, estSensible } from './base.mjs';
import { lister as listerTable } from './donnees.mjs';

const FICHIER_REGLAGES = '00_systeme/alertes.json';
const FICHIER_ALERTES = '04_espace-de-travail/alertes.json';
const GARDER = 300; // alertes gardées dans la cloche
const OUBLI_CLES = 90; // jours avant d'oublier une clé déjà donnée
const MAX_PAR_PASSAGE = 25;
const ATTENTE_TELEGRAM_H = 12; // une alerte retenue par les heures calmes part ensuite si elle a moins de 12 h
export const CANAUX = ['cloche', 'brief', 'telegram'];
export const NIVEAUX = ['info', 'important', 'urgent'];
export const GROUPES = [
  ['anniversaires', 'Anniversaires'], ['rendez-vous', 'Rendez-vous et réunions'], ['taches', 'Tâches et échéances'],
  ['relances', 'Relances clients'], ['annee', 'Mon année'], ['contenus', 'Contenus et publications'], ['tendances', 'Tendances'],
  ['budget', 'Budget et coûts'], ['accords', 'File d\'approbation'], ['missions', 'Missions d\'agents'], ['sante', 'Santé du Brain'],
  ['messages', 'Messages de l\'assistant'], ['rappels', 'Tes rappels'],
];

/**
 * Le catalogue. `valeur` : le réglage chiffré de la règle (jours, minutes, nombre), avec son libellé.
 * `evenement` : l'alerte est donnée par le moteur quand la chose arrive (pas calculée à chaque passage).
 * `dispo: false` : prévue, pas encore branchée (les chiffres n'arrivent pas encore dans le Brain).
 */
export const REGLES = [
  { id: 'anniv-avant', groupe: 'anniversaires', titre: 'Anniversaire bientôt', quoi: 'quelques jours avant, à 9 h', canaux: ['cloche', 'brief'], niveau: 'info', actif: true, valeur: { nom: 'jours avant', defaut: 7, min: 2, max: 30 } },
  { id: 'anniv-veille', groupe: 'anniversaires', titre: 'Anniversaire demain', quoi: 'la veille, à 18 h', canaux: ['cloche', 'telegram'], niveau: 'important', actif: true },
  { id: 'anniv-jour', groupe: 'anniversaires', titre: 'C\'est son anniversaire', quoi: 'le jour même, à 8 h', canaux: ['cloche', 'brief', 'telegram'], niveau: 'important', actif: true },
  { id: 'rdv-bientot', groupe: 'rendez-vous', titre: 'Rendez-vous dans 1 h', quoi: 'avant le début d\'un rendez-vous', canaux: ['cloche'], niveau: 'important', actif: true, valeur: { nom: 'minutes avant', defaut: 60, min: 20, max: 240 } },
  { id: 'rdv-imminent', groupe: 'rendez-vous', titre: 'Rendez-vous dans 15 min', quoi: 'juste avant le début', canaux: ['cloche', 'telegram'], niveau: 'urgent', actif: true, valeur: { nom: 'minutes avant', defaut: 15, min: 5, max: 30 } },
  { id: 'rdv-conflit', groupe: 'rendez-vous', titre: 'Conflit d\'agenda', quoi: 'deux rendez-vous qui se chevauchent aujourd\'hui ou demain', canaux: ['cloche', 'brief'], niveau: 'important', actif: true },
  { id: 'rdv-sans-lien', groupe: 'rendez-vous', titre: 'Visio sans lien', quoi: 'un rendez-vous des prochaines 24 h, avec des invités, sans lieu ni lien de visio', canaux: ['cloche'], niveau: 'important', actif: true },
  { id: 'rdv-journee-chargee', groupe: 'rendez-vous', titre: 'Journée chargée demain', quoi: 'plus de rendez-vous que d\'habitude demain, à 18 h', canaux: ['brief', 'cloche'], niveau: 'info', actif: false, valeur: { nom: 'rendez-vous', defaut: 5, min: 2, max: 15 } },
  { id: 'tache-jour', groupe: 'taches', titre: 'Tâche due aujourd\'hui', quoi: 'l\'échéance est aujourd\'hui, à 8 h', canaux: ['brief', 'cloche'], niveau: 'important', actif: true },
  { id: 'tache-retard', groupe: 'taches', titre: 'Tâche en retard', quoi: 'l\'échéance est passée (une fois par tâche)', canaux: ['cloche', 'brief'], niveau: 'important', actif: true },
  { id: 'tache-demain', groupe: 'taches', titre: 'Tâche due demain', quoi: 'la veille de l\'échéance, à 18 h', canaux: ['cloche'], niveau: 'info', actif: false },
  { id: 'tache-dort', groupe: 'taches', titre: 'Tâche prioritaire qui dort', quoi: 'une tâche haute qui n\'a pas bougé depuis quelques jours', canaux: ['brief'], niveau: 'info', actif: false, valeur: { nom: 'jours', defaut: 7, min: 2, max: 60 } },
  { id: 'relance-prete', groupe: 'relances', titre: 'Relance prête', quoi: 'une relance préparée attend ta réponse', canaux: ['cloche', 'telegram'], niveau: 'important', actif: true, evenement: true },
  { id: 'relance-contact', groupe: 'relances', titre: 'Contact sans nouvelles', quoi: 'un client sans échange depuis longtemps', canaux: ['brief'], niveau: 'info', actif: false, dispo: false },
  { id: 'annee-palier', groupe: 'annee', titre: 'Palier du mois en retard', quoi: 'après le 20, le résultat noté est sous 60 % du palier', canaux: ['brief', 'cloche'], niveau: 'important', actif: true },
  { id: 'annee-action', groupe: 'annee', titre: 'Action du planner aujourd\'hui', quoi: 'une action de Mon année prévue aujourd\'hui', canaux: ['brief'], niveau: 'info', actif: true },
  { id: 'annee-fin-mois', groupe: 'annee', titre: 'Fin de mois sans résultat', quoi: 'le dernier jour du mois, à 18 h, si le résultat n\'est pas noté', canaux: ['cloche'], niveau: 'info', actif: false },
  { id: 'publication-partie', groupe: 'contenus', titre: 'Publication partie', quoi: 'un contenu programmé est en ligne', canaux: ['cloche'], niveau: 'info', actif: true, evenement: true },
  { id: 'publication-ratee', groupe: 'contenus', titre: 'Publication ratée', quoi: 'un contenu programmé n\'a pas pu partir', canaux: ['cloche', 'telegram'], niveau: 'urgent', actif: true, evenement: true },
  { id: 'contenus-a-valider', groupe: 'contenus', titre: 'Contenus à valider', quoi: 'des contenus attendent ton oui', canaux: ['brief'], niveau: 'info', actif: false },
  { id: 'tendance-hausse', groupe: 'tendances', titre: 'Contenu qui surperforme', quoi: 'deux fois plus de vues que ta moyenne', canaux: ['cloche', 'brief'], niveau: 'info', actif: false, dispo: false },
  { id: 'tendance-baisse', groupe: 'tendances', titre: 'Baisse', quoi: 'la semaine fait moitié moins que la précédente', canaux: ['brief'], niveau: 'important', actif: false, dispo: false },
  { id: 'budget-80', groupe: 'budget', titre: 'Budget IA à 80 %', quoi: '80 % du budget du mois est dépensé', canaux: ['cloche', 'brief'], niveau: 'important', actif: true },
  { id: 'budget-100', groupe: 'budget', titre: 'Budget IA atteint', quoi: 'le budget du mois est atteint, les routines IA s\'arrêtent', canaux: ['cloche', 'telegram'], niveau: 'urgent', actif: true },
  { id: 'budget-agent', groupe: 'budget', titre: 'Budget d\'un agent', quoi: 'un agent ou une mission passe 80 % ou 100 % de son budget', canaux: ['cloche'], niveau: 'important', actif: true, evenement: true },
  { id: 'pub-arret', groupe: 'budget', titre: 'Arrêt d\'urgence de la publicité', quoi: 'la publicité a été coupée', canaux: ['cloche', 'telegram'], niveau: 'urgent', actif: true, evenement: true },
  { id: 'finances-perso', groupe: 'budget', titre: 'Finances perso', quoi: 'verrouillée : tes consentements disent « seulement quand tu le demandes »', canaux: [], niveau: 'info', actif: false, dispo: false, sensible: true },
  { id: 'accord-attente', groupe: 'accords', titre: 'Accord en attente', quoi: 'un agent attend ton oui', canaux: ['cloche', 'telegram'], niveau: 'important', actif: true },
  { id: 'accord-expire', groupe: 'accords', titre: 'Accord qui va expirer', quoi: 'une demande expire dans moins de 24 h', canaux: ['cloche'], niveau: 'important', actif: false },
  { id: 'mission-finie', groupe: 'missions', titre: 'Mission finie', quoi: 'une mission est terminée, son rapport est prêt', canaux: ['cloche'], niveau: 'info', actif: true },
  { id: 'mission-echec', groupe: 'missions', titre: 'Mission en échec', quoi: 'une étape d\'une mission en cours a échoué', canaux: ['cloche', 'telegram'], niveau: 'important', actif: true },
  { id: 'mission-bloquee', groupe: 'missions', titre: 'Mission bloquée', quoi: 'une mission en cours n\'a pas bougé depuis 3 jours', canaux: ['brief'], niveau: 'info', actif: false, dispo: false },
  { id: 'sauvegarde-ratee', groupe: 'sante', titre: 'Sauvegarde ratée', quoi: 'une sauvegarde a échoué (une fois par jour)', canaux: ['cloche', 'brief'], niveau: 'urgent', actif: true },
  { id: 'sauvegarde-absente', groupe: 'sante', titre: 'Pas de sauvegarde depuis 48 h', quoi: 'la dernière sauvegarde réussie est trop vieille', canaux: ['cloche', 'telegram'], niveau: 'urgent', actif: true, valeur: { nom: 'heures', defaut: 48, min: 12, max: 240 } },
  { id: 'routine-echec', groupe: 'sante', titre: 'Routine en échec', quoi: 'une routine a échoué', canaux: ['cloche'], niveau: 'important', actif: true },
  { id: 'maj-dispo', groupe: 'sante', titre: 'Mise à jour disponible', quoi: 'une nouvelle version de Brain OS attend', canaux: ['cloche'], niveau: 'info', actif: true },
  { id: 'routines-arretees', groupe: 'sante', titre: 'Routines arrêtées', quoi: 'le battement des routines n\'a pas tourné depuis 1 h (vu par l\'interface)', canaux: ['cloche'], niveau: 'important', actif: false },
  { id: 'outil-deconnecte', groupe: 'sante', titre: 'Outil déconnecté', quoi: 'un compte Google relié ne répond plus', canaux: ['cloche', 'brief'], niveau: 'important', actif: false },
  { id: 'message-assistant', groupe: 'messages', titre: 'Message de l\'assistant', quoi: 'ce qu\'une routine IA (pouls, brief…) a jugé utile de te dire', canaux: ['cloche'], niveau: 'info', actif: true, evenement: true },
];
const PAR_ID = new Map(REGLES.map((r) => [r.id, r]));

// ---------- Les réglages ----------
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const fichierReglages = (brain) => path.join(brain, FICHIER_REGLAGES);
function lireReglagesBruts(brain) {
  const r = lireJson(fichierReglages(brain), null) || {};
  return { regles: r.regles && typeof r.regles === 'object' ? r.regles : {}, rappels: Array.isArray(r.rappels) ? r.rappels : [] };
}

/** Une règle avec ce que la personne a changé par-dessus le catalogue. */
function effective(regle, change = {}) {
  const valeur = regle.valeur ? Math.min(regle.valeur.max, Math.max(regle.valeur.min, Number(change.valeur) || regle.valeur.defaut)) : undefined;
  const bloquee = regle.dispo === false;
  return {
    ...regle,
    actif: bloquee ? false : typeof change.actif === 'boolean' ? change.actif : regle.actif,
    canaux: Array.isArray(change.canaux) ? change.canaux.filter((c) => CANAUX.includes(c)) : regle.canaux,
    niveau: NIVEAUX.includes(change.niveau) ? change.niveau : regle.niveau,
    valeur: regle.valeur ? { ...regle.valeur, actuelle: valeur } : undefined,
    dispo: !bloquee, change: Boolean(Object.keys(change).length),
  };
}

/** Le catalogue réglé : chaque règle avec son état, rangé par groupe, et les rappels de la personne. */
export function catalogue(brain) {
  const r = lireReglagesBruts(brain);
  const regles = REGLES.map((x) => effective(x, r.regles[x.id]));
  return {
    groupes: GROUPES.map(([id, nom]) => ({ id, nom, regles: regles.filter((x) => x.groupe === id) })).filter((g) => g.regles.length || g.id === 'rappels'),
    rappels: r.rappels, canaux: CANAUX, niveaux: NIVEAUX, heures_calmes: config(brain).heures_calmes || ['21:30', '07:00'],
  };
}
function regleEffective(brain, id, bruts = lireReglagesBruts(brain)) { const x = PAR_ID.get(id); return x ? effective(x, bruts.regles[id]) : null; }

/** Change une règle : allumée ou non, canaux, niveau, valeur. Seulement par la personne (jamais par une routine). */
export function reglerAlerte(brain, id, { actif, canaux, niveau, valeur } = {}) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les alertes ne se règlent que par la personne.');
  const regle = PAR_ID.get(id);
  if (!regle) erreur(`Alerte inconnue : ${id}.`);
  if (regle.dispo === false) erreur(regle.sensible ? 'Cette alerte touche une partie sensible : elle reste coupée.' : 'Cette alerte n\'est pas encore disponible.');
  const f = fichierReglages(brain);
  return avecVerrou(f, () => {
    const r = lireReglagesBruts(brain);
    const c = { ...(r.regles[id] || {}) };
    if (actif !== undefined) c.actif = actif === true || actif === 'oui' || actif === 'true';
    if (canaux !== undefined) {
      const l = (Array.isArray(canaux) ? canaux : String(canaux).split(',')).map((x) => String(x).trim()).filter(Boolean);
      const faux = l.filter((x) => !CANAUX.includes(x));
      if (faux.length) erreur(`Canal inconnu : ${faux.join(', ')}. Canaux : ${CANAUX.join(', ')}.`);
      c.canaux = [...new Set(l)];
    }
    if (niveau !== undefined) { if (!NIVEAUX.includes(niveau)) erreur(`Niveau inconnu : ${niveau}. Niveaux : ${NIVEAUX.join(', ')}.`); c.niveau = niveau; }
    if (valeur !== undefined) {
      if (!regle.valeur) erreur('Cette alerte n\'a pas de réglage chiffré.');
      const n = Number(valeur);
      if (!Number.isFinite(n) || n < regle.valeur.min || n > regle.valeur.max) erreur(`La valeur doit aller de ${regle.valeur.min} à ${regle.valeur.max} (${regle.valeur.nom}).`);
      c.valeur = Math.round(n);
    }
    r.regles[id] = c;
    ecrireJson(f, r);
    return effective(regle, c);
  });
}

/** Revient au réglage d'origine d'une règle. */
export function reinitialiserAlerte(brain, id) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les alertes ne se règlent que par la personne.');
  if (!PAR_ID.has(id)) erreur(`Alerte inconnue : ${id}.`);
  const f = fichierReglages(brain);
  return avecVerrou(f, () => { const r = lireReglagesBruts(brain); delete r.regles[id]; ecrireJson(f, r); return effective(PAR_ID.get(id), {}); });
}

// ---------- Les rappels de la personne ----------
const RECURRENT = /^(chaque-jour|chaque-semaine|chaque-mois)\b/;
const PONCTUEL = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function quandValide(quand) {
  const q = texte(quand, 60).toLowerCase();
  if (PONCTUEL.test(q)) return q;
  const p = q.split(/\s+/);
  const heure = (h) => /^\d{2}:\d{2}$/.test(h || '');
  if (p[0] === 'chaque-jour' && heure(p[1])) return q;
  if (p[0] === 'chaque-semaine' && JOURS.includes(p[1]) && heure(p[2])) return q;
  if (p[0] === 'chaque-mois' && Number(p[1]) >= 1 && Number(p[1]) <= 28 && heure(p[2])) return q;
  return erreur('Quand ? Exemples : « 2027-01-15 09:00 », « chaque-jour 08:00 », « chaque-semaine lundi 08:00 », « chaque-mois 1 09:00 ».');
}
export function ajouterRappel(brain, { texte: t, quand, canaux = ['cloche'], niveau = 'important' } = {}) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les rappels ne se règlent que par la personne.');
  const message = texte(t, 240);
  if (!message) erreur('Écris le texte du rappel.');
  const q = quandValide(quand);
  const l = (Array.isArray(canaux) ? canaux : String(canaux).split(',')).map((x) => String(x).trim()).filter((x) => CANAUX.includes(x));
  const f = fichierReglages(brain);
  return avecVerrou(f, () => {
    const r = lireReglagesBruts(brain);
    const max = r.rappels.reduce((m, x) => Math.max(m, Number(String(x.id || '').split('-')[1]) || 0), 0);
    const rappel = { id: `r-${String(max + 1).padStart(3, '0')}`, texte: message, quand: q, canaux: l.length ? l : ['cloche'], niveau: NIVEAUX.includes(niveau) ? niveau : 'important', actif: true, cree: dateLocale() };
    r.rappels.push(rappel);
    ecrireJson(f, r);
    return rappel;
  });
}
export function retirerRappel(brain, id) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Les rappels ne se règlent que par la personne.');
  const f = fichierReglages(brain);
  return avecVerrou(f, () => {
    const r = lireReglagesBruts(brain);
    const i = r.rappels.findIndex((x) => x.id === id);
    if (i < 0) erreur(`Rappel introuvable : ${id}.`);
    const [parti] = r.rappels.splice(i, 1);
    ecrireJson(f, r);
    return { retire: parti.id, texte: parti.texte };
  });
}

// ---------- Le temps ----------
const deux = (n) => String(n).padStart(2, '0');
/** Un instant local : le jour « AAAA-MM-JJ » à l'heure « HH:MM ». */
function a(jour, heure = '00:00') { const [y, m, d] = jour.split('-').map(Number); const [h, mi] = heure.split(':').map(Number); return new Date(y, m - 1, d, h || 0, mi || 0, 0, 0); }
function plusJours(jour, n) { const d = a(jour); d.setDate(d.getDate() + n); return dateLocale(d); }
const finDuJour = (jour) => a(plusJours(jour, 1));
const minutes = (n) => n * 60000;
export function heuresCalmesA(brain, maintenant) {
  const [debut, fin] = config(brain).heures_calmes || ['21:30', '07:00'];
  const h = heureLocale(maintenant);
  return debut > fin ? (h >= debut || h < fin) : (h >= debut && h < fin);
}
/** « 1 h », « 1 h 30 », « 45 min ». */
function duree(min) { const n = Math.round(min); if (n < 60) return `${n} min`; const h = Math.floor(n / 60); const m = n % 60; return m < 3 ? `${h} h` : `${h} h ${deux(m)}`; }
function heureLisible(iso) { const d = new Date(iso); return `${d.getHours()} h ${deux(d.getMinutes())}`.replace(' h 00', ' h'); }

// ---------- Les candidates : ce que chaque règle voit, sans rien écrire ----------
// Chacune rend { cle, titre, texte, lien: { page }, quand (Date à partir de laquelle on prévient), expire (Date ou null), sensible }.
function sur(f) { try { return f() || []; } catch { return []; } }

async function sources() {
  // Chargées à la demande : un module qui manque (Brain très ancien) ne casse pas les autres alertes.
  const charge = async (m) => { try { return await import(m); } catch { return null; } };
  return {
    agenda: await charge('./agenda.mjs'), anniv: await charge('./anniversaires.mjs'), routines: await charge('./routines.mjs'),
    annee: await charge('./mon-annee.mjs'), accords: await charge('./accords.mjs'), agents: await charge('./agents.mjs'),
    missions: await charge('./missions.mjs'), donnees: await charge('./donnees.mjs'), semaine: await charge('./croissance/semaine.mjs'),
  };
}

function tacheSensible(t) { return ['vie-perso', 'finances-patrimoine'].includes(String(t.domaine || '')) || estSensible(t.chemin || ''); }

export async function candidates(brain, { maintenant = new Date(), interface: depuisInterface = false } = {}) {
  const S = await sources();
  const bruts = lireReglagesBruts(brain);
  const R = (id) => regleEffective(brain, id, bruts);
  const jour = dateLocale(maintenant);
  const demain = plusJours(jour, 1);
  const t = maintenant.getTime();
  const out = [];
  const pousser = (regle, c) => { const r = R(regle); if (r && r.actif) out.push({ regle, groupe: r.groupe, niveau: r.niveau, canaux: r.canaux, expire: null, sensible: false, lien: { page: 'aujourdhui' }, ...c }); };

  // Anniversaires (copie locale de Google Agenda).
  if (S.agenda && S.anniv) {
    const { liste } = sur(() => S.agenda.anniversairesCopies());
    const vus = sur(() => S.anniv.listerAnniversaires(liste || [], { maintenant }).anniversaires);
    const avant = R('anniv-avant').valeur.actuelle;
    for (const x of vus) {
      const qui = x.age ? `${x.nom} (${x.age} ans)` : x.nom;
      const fete = x.type === 'birthday' ? 'l\'anniversaire de' : `${String(x.type_nom || 'la fête').toLowerCase()} de`;
      if (x.jours === avant) pousser('anniv-avant', { cle: `anniv-avant|${x.cle}|${x.date}`, titre: `Dans ${avant} jours : ${fete} ${x.nom}`, texte: `Le ${x.date.split('-').reverse().slice(0, 2).join('/')}, c'est ${fete} ${qui}. De quoi prévoir un mot ou un cadeau.`, lien: { page: 'anniversaires' }, quand: a(jour, '09:00'), expire: finDuJour(jour) });
      if (x.jours === 1) pousser('anniv-veille', { cle: `anniv-veille|${x.cle}|${x.date}`, titre: `Demain : ${fete} ${x.nom}`, texte: `Demain, c'est ${fete} ${qui}.`, lien: { page: 'anniversaires' }, quand: a(jour, '18:00'), expire: finDuJour(jour) });
      if (x.jours === 0) pousser('anniv-jour', { cle: `anniv-jour|${x.cle}|${x.date}`, titre: `Aujourd'hui : ${fete} ${x.nom}`, texte: `C'est ${fete} ${qui} aujourd'hui. Un petit message ?`, lien: { page: 'anniversaires' }, quand: a(jour, '08:00'), expire: finDuJour(jour) });
    }
  }

  // Rendez-vous (copie locale des agendas reliés ; les copies des cockpits d'entreprise ne sonnent pas).
  if (S.agenda) {
    const evts = sur(() => S.agenda.evenements({ du: jour, au: plusJours(jour, 3) })).filter((e) => !e.cockpit && e.reponse !== 'declined');
    const fixes = evts.filter((e) => !e.journee);
    const bientot = R('rdv-bientot').valeur.actuelle; const imminent = R('rdv-imminent').valeur.actuelle;
    for (const e of fixes) {
      const debut = new Date(e.debut).getTime();
      if (debut <= t - minutes(5) || debut - t > minutes(bientot + 60)) continue;
      const base = { lien: { page: 'reunions' }, texte: `« ${e.titre} » à ${heureLisible(e.debut)}${e.visio ? ` · lien : ${e.visio}` : e.lieu ? ` · ${e.lieu}` : ''}.` };
      pousser('rdv-bientot', { ...base, cle: `rdv-bientot|${e.ical}|${e.debut}`, titre: `Dans ${duree(Math.min(bientot, Math.round((debut - t) / 60000)))} : ${e.titre}`, quand: new Date(debut - minutes(bientot)), expire: new Date(debut - minutes(imminent)) });
      pousser('rdv-imminent', { ...base, cle: `rdv-imminent|${e.ical}|${e.debut}`, titre: `${debut > t ? `Dans ${duree(Math.min(imminent, Math.max(1, Math.round((debut - t) / 60000))))}` : 'Maintenant'} : ${e.titre}`, quand: new Date(debut - minutes(imminent)), expire: new Date(debut + minutes(5)) });
    }
    const proches = evts.filter((e) => String(e.debut).slice(0, 10) <= demain);
    for (const c of sur(() => S.agenda.conflits(proches))) {
      pousser('rdv-conflit', { cle: `rdv-conflit|${c.a.ical}|${c.b.ical}|${c.a.debut}`, titre: `Conflit d'agenda ${String(c.a.debut).slice(0, 10) === jour ? 'aujourd\'hui' : 'demain'}`, texte: `« ${c.a.titre} » et « ${c.b.titre} » se chevauchent de ${c.minutes} min (à ${heureLisible(c.b.debut)}).`, lien: { page: 'agenda' }, quand: maintenant, expire: new Date(c.b.debut) });
    }
    const MOTS_VISIO = /\b(visio|zoom|meet|teams|call|appel vid[ée]o|en ligne|webinaire)\b/i;
    for (const e of fixes) {
      const debut = new Date(e.debut).getTime();
      if (debut <= t || debut - t > minutes(24 * 60) || e.visio || e.lieu) continue;
      if (!((e.invites || []).length || MOTS_VISIO.test(e.titre))) continue;
      pousser('rdv-sans-lien', { cle: `rdv-sans-lien|${e.ical}|${e.debut}`, titre: `Visio sans lien : ${e.titre}`, texte: `« ${e.titre} » (${heureLisible(e.debut)}) n'a ni lieu ni lien de visio. Ajoute-le avant que les invités le demandent.`, lien: { page: 'reunions' }, quand: maintenant, expire: new Date(debut) });
    }
    const n = fixes.filter((e) => String(e.debut).slice(0, 10) === demain).length;
    const seuil = R('rdv-journee-chargee').valeur.actuelle;
    if (n >= seuil) pousser('rdv-journee-chargee', { cle: `rdv-journee-chargee|${demain}`, titre: 'Journée chargée demain', texte: `${n} rendez-vous demain. Prévois des pauses.`, lien: { page: 'agenda' }, quand: a(jour, '18:00'), expire: finDuJour(jour) });
  }

  // Tâches.
  if (S.donnees) {
    const ouvertes = sur(() => S.donnees.lister(brain, 'taches', ['statut=ouvert']));
    const dort = R('tache-dort').valeur.actuelle;
    for (const x of ouvertes) {
      const ech = String(x.echeance || '').slice(0, 10);
      const sensible = tacheSensible(x);
      const lien = { page: x.origine === 'mon-annee' ? 'planner' : 'taches' };
      if (ech === jour) pousser('tache-jour', { cle: `tache-jour|${x.id}|${ech}`, titre: 'À faire aujourd\'hui', texte: `« ${x.titre} » est pour aujourd'hui.`, lien, quand: a(jour, '08:00'), expire: finDuJour(jour), sensible });
      if (/^\d{4}-\d{2}-\d{2}$/.test(ech) && ech < jour) pousser('tache-retard', { cle: `tache-retard|${x.id}|${ech}`, titre: 'Tâche en retard', texte: `« ${x.titre} » devait être faite le ${ech.split('-').reverse().join('/')}.`, lien, quand: maintenant, sensible });
      if (ech === demain) pousser('tache-demain', { cle: `tache-demain|${x.id}|${ech}`, titre: 'Pour demain', texte: `« ${x.titre} » est pour demain.`, lien, quand: a(jour, '18:00'), expire: finDuJour(jour), sensible });
      if (x.priorite === 'haute' && x.maj && x.maj <= plusJours(jour, -dort)) pousser('tache-dort', { cle: `tache-dort|${x.id}|${x.maj}`, titre: 'Tâche prioritaire qui dort', texte: `« ${x.titre} » (priorité haute) n'a pas bougé depuis le ${String(x.maj).split('-').reverse().join('/')}.`, lien, quand: a(jour, '08:00'), sensible });
    }
  }

  // Mon année.
  if (S.annee) {
    const an = sur(() => S.annee.lireAnnee(brain, maintenant.getFullYear()));
    const mois = maintenant.getMonth() + 1;
    const montant = Number(an && an.objectif && an.objectif.montant) || 0;
    if (montant && an.mois) {
      const m = an.mois[deux(mois)] || {};
      const unite = an.objectif.unite || '';
      if (maintenant.getDate() >= 20 && typeof m.resultat === 'number' && m.resultat < montant * 0.6) {
        pousser('annee-palier', { cle: `annee-palier|${jour.slice(0, 7)}`, titre: 'Palier du mois en retard', texte: `${an.objectif.titre || 'Ton objectif'} : ${m.resultat} ${unite} sur ${montant} ${unite} ce mois-ci (${Math.round((m.resultat / montant) * 100)} %). Il reste ${new Date(maintenant.getFullYear(), mois, 0).getDate() - maintenant.getDate() + 1} jours.`, lien: { page: 'objectif' }, quand: a(jour, '09:00') });
      }
      const dernier = new Date(maintenant.getFullYear(), mois, 0).getDate() === maintenant.getDate();
      if (dernier && typeof m.resultat !== 'number') pousser('annee-fin-mois', { cle: `annee-fin-mois|${jour.slice(0, 7)}`, titre: 'Note ton résultat du mois', texte: `Le mois se termine : note ton résultat pour « ${an.objectif.titre || 'ton objectif'} ».`, lien: { page: 'objectif' }, quand: a(jour, '18:00'), expire: finDuJour(jour) });
    }
    for (const o of sur(() => S.annee.lireActions(brain).flatMap((x) => S.annee.occurrences(x, jour, jour)))) {
      if (o.fait) continue;
      pousser('annee-action', { cle: `annee-action|${o.id}|${jour}`, titre: 'Au planner aujourd\'hui', texte: `« ${o.titre} »${o.vers_objectif ? ' (vers ton objectif)' : ''}.`, lien: { page: 'planner' }, quand: a(jour, '07:00'), expire: finDuJour(jour) });
    }
  }

  // Contenus à valider.
  if (S.semaine) {
    const n = sur(() => [S.semaine.vueEnsemble(brain).reduce((s, e) => s + (Number(e.a_valider) || 0), 0)])[0] || 0;
    if (n) pousser('contenus-a-valider', { cle: `contenus-a-valider|${jour}`, titre: 'Contenus à valider', texte: `${n} contenu${n > 1 ? 's attendent' : ' attend'} ton oui.`, lien: { page: 'croissance' }, quand: a(jour, '08:00'), expire: finDuJour(jour) });
  }

  // Budget IA du mois.
  if (S.donnees) {
    const b = sur(() => [S.donnees.budget(brain)])[0];
    if (b && b.plafond) {
      if (b.pourcent >= 100) pousser('budget-100', { cle: `budget-100|${b.mois}`, titre: 'Budget IA du mois atteint', texte: `${b.depense} € sur ${b.plafond} € : les routines IA sont en pause jusqu'au mois prochain, ou jusqu'à ce que tu relèves le plafond.`, lien: { page: 'routines' }, quand: maintenant });
      else if (b.pourcent >= 80) pousser('budget-80', { cle: `budget-80|${b.mois}`, titre: 'Budget IA à 80 %', texte: `${b.depense} € dépensés sur ${b.plafond} € ce mois-ci.`, lien: { page: 'routines' }, quand: maintenant });
    }
  }

  // File d'approbation.
  if (S.accords) {
    for (const x of sur(() => S.accords.listerAccords(brain, { statut: 'en-attente' }))) {
      const quoi = `${String(x.action || 'action').replace(/^./, (c) => c.toUpperCase())}${x.cible ? ` → ${x.cible}` : ''}`;
      pousser('accord-attente', { cle: `accord-attente|${x.id}`, titre: 'Un agent attend ton oui', texte: `${quoi}${x.pourquoi ? ` — ${x.pourquoi}` : ''}`.slice(0, 300), lien: { page: 'confiance' }, quand: maintenant });
      const age = t - new Date(x.cree).getTime();
      if (age > minutes(6 * 24 * 60)) pousser('accord-expire', { cle: `accord-expire|${x.id}`, titre: 'Une demande expire bientôt', texte: `La demande ${x.id} (${x.action}) expire dans moins de 24 h sans réponse.`, lien: { page: 'confiance' }, quand: maintenant });
    }
  }

  // Missions d'agents (jamais celles des parties sensibles).
  if (S.agents) {
    const hier = plusJours(jour, -1);
    for (const m of sur(() => S.agents.listerMissions(brain, { statut: 'terminee' }))) {
      if (!m.terminee || String(m.terminee).slice(0, 10) < hier) continue;
      pousser('mission-finie', { cle: `mission-finie|${m.chemin}`, titre: 'Mission finie', texte: `« ${m.titre} » (${m.agent}) est terminée : son rapport est prêt.`, lien: { page: 'missions' }, quand: maintenant });
    }
    if (S.missions) {
      for (const m of sur(() => S.agents.listerMissions(brain, { statut: 'en-cours' }))) {
        const p = sur(() => [S.missions.lirePlan(brain, m.chemin)])[0];
        const n = p && p.resume ? p.resume.en_echec : 0;
        if (n) pousser('mission-echec', { cle: `mission-echec|${m.chemin}|${n}`, titre: 'Mission en échec', texte: `« ${m.titre} » (${m.agent}) : ${n} étape${n > 1 ? 's' : ''} en échec.`, lien: { page: 'missions' }, quand: maintenant });
      }
    }
  }

  // Santé du Brain.
  if (S.routines) {
    const routines = sur(() => S.routines.listerRoutines(brain)).filter((r) => r.actif);
    for (const r of routines.filter((x) => x.dernier_statut === 'echec')) {
      const sauvegarde = /sauvegarde/.test(r.nom);
      pousser(sauvegarde ? 'sauvegarde-ratee' : 'routine-echec', sauvegarde
        ? { cle: `sauvegarde-ratee|${r.nom}|${jour}`, titre: 'Sauvegarde ratée', texte: `La routine « ${r.nom} » a échoué (${String(r.dernier).slice(0, 16).replace('T', ' à ')}). Ton Brain n'est peut-être plus sauvegardé.`, lien: { page: 'routines' }, quand: maintenant }
        : { cle: `routine-echec|${r.nom}|${r.dernier}`, titre: 'Routine en échec', texte: `La routine « ${r.nom} » a échoué à son dernier passage.`, lien: { page: 'routines' }, quand: maintenant });
    }
    const sauvegardes = routines.filter((r) => /^sauvegarde/.test(r.nom) && r.quand !== 'a-la-demande');
    if (sauvegardes.length && S.donnees) {
      const heures = R('sauvegarde-absente').valeur.actuelle;
      const ok = sur(() => S.donnees.lister(brain, 'executions', [])).filter((e) => /^sauvegarde/.test(e.routine) && e.statut === 'ok').map((e) => a(String(e.cree).slice(0, 10), e.heure || '00:00').getTime()).sort((x, y) => y - x)[0];
      const depuis = sauvegardes.map((r) => new Date(r.dernier || 0).getTime()).sort()[0];
      // Sans aucune réussite notée : on compte depuis la mise en place de la routine (pas d'alerte le premier jour).
      const reference = ok || depuis;
      if (reference && t - reference > minutes(heures * 60)) pousser('sauvegarde-absente', { cle: `sauvegarde-absente|${jour}`, titre: `Pas de sauvegarde depuis ${heures} h`, texte: ok ? `La dernière sauvegarde réussie date du ${dateLocale(new Date(ok))}. Lance « sauvegarde » ou regarde ce qui bloque.` : 'Aucune sauvegarde réussie n\'est notée. Lance « sauvegarde » ou regarde ce qui bloque.', lien: { page: 'routines' }, quand: maintenant });
    }
  }
  const e = etat(brain);
  const S_base = await import('./base.mjs');
  if (e.maj && e.maj.disponible && S_base.comparerVersions(e.maj.disponible, S_base.versionMoteur()) > 0 && !(e.maj.rappel && e.maj.rappel > jour)) {
    pousser('maj-dispo', { cle: `maj-dispo|${e.maj.disponible}`, titre: `Brain OS ${e.maj.disponible} est disponible`, texte: `Tu as la ${S_base.versionMoteur()}. Tes données ne sont pas touchées. Ouvre « Mises à jour » pour voir ce qui change.`, lien: { page: 'maj' }, quand: maintenant });
  }
  if (depuisInterface && e.tic && t - new Date(e.tic).getTime() > minutes(60)) {
    pousser('routines-arretees', { cle: `routines-arretees|${e.tic}`, titre: 'Les routines ne tournent plus', texte: `Le dernier battement date du ${String(e.tic).slice(0, 16).replace('T', ' à ')}. L'ordinateur était peut-être éteint ; sinon, relance la planification dans « Routines ».`, lien: { page: 'routines' }, quand: maintenant });
  }
  if (S.agenda) {
    for (const c of sur(() => S.agenda.etatAgendas()).filter((x) => x.statut && x.statut !== 'ok')) {
      pousser('outil-deconnecte', { cle: `outil-deconnecte|${c.email}|${jour}`, titre: 'Compte Google à reconnecter', texte: `Le compte ${c.email} ne répond plus (${c.statut}) : l'agenda et les anniversaires ne se mettent plus à jour.`, lien: { page: 'reglages' }, quand: maintenant });
    }
  }

  // Les rappels de la personne.
  for (const r of bruts.rappels.filter((x) => x.actif !== false)) {
    const base = { regle: 'rappel', groupe: 'rappels', niveau: r.niveau || 'important', canaux: r.canaux || ['cloche'], titre: r.texte, texte: 'Ton rappel.', lien: { page: 'aujourdhui' }, sensible: false };
    if (PONCTUEL.test(r.quand)) {
      const [d, h] = r.quand.split(' ');
      const q = a(d, h);
      out.push({ ...base, cle: `rappel|${r.id}`, quand: q, expire: new Date(q.getTime() + minutes(24 * 60)) });
    } else if (RECURRENT.test(r.quand) && S.routines) {
      const ech = S.routines.derniereEcheance(r.quand, maintenant);
      if (ech) out.push({ ...base, cle: `rappel|${r.id}|${ech.toISOString()}`, quand: ech, expire: new Date(ech.getTime() + minutes(12 * 60)) });
    }
  }
  return out;
}

// ---------- Le fichier des alertes ----------
const fichierAlertes = (brain) => path.join(brain, FICHIER_ALERTES);
function lireStock(brain) {
  const s = lireJson(fichierAlertes(brain), null) || {};
  return { alertes: Array.isArray(s.alertes) ? s.alertes : [], cles: s.cles && typeof s.cles === 'object' ? s.cles : {} };
}
function ranger(brain, s, jour) {
  const limite = plusJours(jour, -OUBLI_CLES);
  for (const [k, d] of Object.entries(s.cles)) if (d < limite) delete s.cles[k];
  s.alertes = s.alertes.slice(0, GARDER);
  ecrireJson(fichierAlertes(brain), s);
}
let compteur = 0;
const nouvelId = (maintenant) => `al-${maintenant.getTime().toString(36)}-${(compteur++).toString(36)}`;

/** Le texte qui part hors de l'interface (Telegram, brief) : une tâche sensible ne dit pas son titre. */
function texteDehors(x) { return x.sensible ? `${x.titre} (partie perso : ouvre ton interface pour le détail).` : `${x.titre}\n${x.texte}`; }

async function envoyer(brain, x, envoyerTelegram) {
  try {
    const tg = await import('./telegram.mjs');
    if (!tg.telegramConfigure()) return 'non-relie';
    await (envoyerTelegram || tg.envoyerTelegram)(texteDehors(x));
    return 'envoye';
  } catch { return 'echec'; }
}

/**
 * Le passage : calcule les candidates, garde celles qui sont dues et pas encore données, les range dans la cloche,
 * envoie sur Telegram (hors heures calmes), puis envoie ce que les heures calmes avaient retenu.
 * `envoyerTelegram` : remplaçable dans les essais. `sansEnvoi` (la synchro du Brain) : rien ne part ; ce qui irait sur Telegram
 * attend le prochain passage habituel, comme pendant les heures calmes. Rend { nouvelles, envoyees }.
 */
export async function evaluer(brain, { maintenant = new Date(), interface: depuisInterface = false, envoyerTelegram, sansEnvoi = false } = {}) {
  if (!existe(path.join(brain, '00_systeme'))) return { nouvelles: [], envoyees: 0 };
  const liste = await candidates(brain, { maintenant, interface: depuisInterface });
  const t = maintenant.getTime();
  const calme = sansEnvoi || heuresCalmesA(brain, maintenant);
  const jour = dateLocale(maintenant);
  const aEnvoyer = [];
  const nouvelles = avecVerrou(fichierAlertes(brain), () => {
    const s = lireStock(brain);
    const faites = [];
    for (const c of liste) {
      if (faites.length >= MAX_PAR_PASSAGE) break;
      if (s.cles[c.cle] || c.quand.getTime() > t || (c.expire && c.expire.getTime() <= t)) continue;
      s.cles[c.cle] = jour;
      if (!c.canaux.length) continue;
      const x = { id: nouvelId(maintenant), cle: c.cle, regle: c.regle, groupe: c.groupe, niveau: c.niveau, titre: texte(c.titre, 160), texte: texte(c.texte, 600), lien: c.lien, canaux: c.canaux, cree: maintenant.toISOString(), expire: c.expire ? c.expire.toISOString() : '', lu: !c.canaux.includes('cloche'), sensible: Boolean(c.sensible), telegram: '' };
      if (c.canaux.includes('telegram')) { x.telegram = calme ? 'attente' : 'a-envoyer'; if (!calme) aEnvoyer.push(x); }
      s.alertes.unshift(x);
      faites.push(x);
    }
    // Hors heures calmes : ce qui attendait part, s'il compte encore.
    if (!calme) {
      for (const x of s.alertes) {
        if (x.telegram !== 'attente') continue;
        const perime = (x.expire && new Date(x.expire).getTime() <= t) || t - new Date(x.cree).getTime() > minutes(ATTENTE_TELEGRAM_H * 60);
        if (perime) x.telegram = 'perime'; else { x.telegram = 'a-envoyer'; aEnvoyer.push(x); }
      }
    }
    ranger(brain, s, jour);
    return faites;
  });
  let envoyees = 0;
  const resultats = new Map();
  for (const x of aEnvoyer) { const r = await envoyer(brain, x, envoyerTelegram); resultats.set(x.id, r); if (r === 'envoye') envoyees += 1; }
  if (resultats.size) {
    avecVerrou(fichierAlertes(brain), () => {
      const s = lireStock(brain);
      for (const x of s.alertes) if (resultats.has(x.id)) x.telegram = resultats.get(x.id);
      ecrireJson(fichierAlertes(brain), s);
    });
  }
  return { nouvelles, envoyees };
}

/**
 * Une alerte donnée par le moteur au moment où la chose arrive (publication partie, relance prête, budget d'agent…).
 * Respecte les réglages de la règle et l'anti-doublon. N'envoie pas Telegram elle-même : le prochain passage s'en charge
 * (sauf `telegram: false` quand l'appelant l'a déjà fait).
 */
export function signaler(brain, regle, { cle, titre, texte: t, lien, maintenant = new Date(), telegramDeja = false } = {}) {
  const r = regleEffective(brain, regle);
  if (!r || !r.actif || !r.canaux.length || !existe(path.join(brain, '00_systeme'))) return null;
  const jour = dateLocale(maintenant);
  const k = `${regle}|${cle || `${titre}|${t}`}`.slice(0, 300);
  return avecVerrou(fichierAlertes(brain), () => {
    const s = lireStock(brain);
    if (s.cles[k]) return null;
    s.cles[k] = jour;
    const x = { id: nouvelId(maintenant), cle: k, regle, groupe: r.groupe, niveau: r.niveau, titre: texte(titre || r.titre, 160), texte: texte(t, 600), lien: lien || { page: 'aujourdhui' }, canaux: r.canaux, cree: maintenant.toISOString(), expire: '', lu: !r.canaux.includes('cloche'), sensible: false, telegram: r.canaux.includes('telegram') && !telegramDeja ? 'attente' : '' };
    s.alertes.unshift(x);
    ranger(brain, s, jour);
    return x;
  });
}

// ---------- La cloche ----------
/** Les alertes de la cloche, les plus récentes d'abord. */
export function listerAlertes(brain, { nonLues = false, max = 60, groupe } = {}) {
  const s = lireStock(brain);
  const cloche = s.alertes.filter((x) => (x.canaux || []).includes('cloche'));
  let l = cloche;
  if (nonLues) l = l.filter((x) => !x.lu);
  if (groupe) l = l.filter((x) => x.groupe === groupe);
  return {
    alertes: l.slice(0, Math.max(1, Math.min(300, Number(max) || 60))),
    non_lues: cloche.filter((x) => !x.lu).length,
    urgentes: cloche.filter((x) => !x.lu && x.niveau === 'urgent').length,
  };
}

/** Marque des alertes comme lues (une liste d'identifiants, ou « tout »). `lu: false` les remet en non lues. */
export function marquerLues(brain, ids, { lu = true } = {}) {
  const tout = ids === 'tout' || (Array.isArray(ids) && ids.includes('tout'));
  const voulu = new Set(Array.isArray(ids) ? ids.map(String) : [String(ids)]);
  return avecVerrou(fichierAlertes(brain), () => {
    const s = lireStock(brain);
    let n = 0;
    for (const x of s.alertes) if ((tout || voulu.has(x.id)) && x.lu !== lu) { x.lu = lu; n += 1; }
    ecrireJson(fichierAlertes(brain), s);
    return { changees: n, non_lues: s.alertes.filter((x) => (x.canaux || []).includes('cloche') && !x.lu).length };
  });
}

/**
 * Pour le brief du matin : les alertes « brief » des dernières 24 h, plus ce qui est vrai ce matin même pour les règles
 * « brief » (tâches du jour, actions du planner, anniversaires) même si l'alerte n'est pas encore tombée.
 */
export async function pourBrief(brain, { maintenant = new Date() } = {}) {
  const t = maintenant.getTime();
  const s = lireStock(brain);
  const recentes = s.alertes.filter((x) => (x.canaux || []).includes('brief') && t - new Date(x.cree).getTime() < minutes(24 * 60));
  const deja = new Set(recentes.map((x) => x.cle));
  const finJour = finDuJour(dateLocale(maintenant)).getTime();
  const aVenir = (await candidates(brain, { maintenant })).filter((c) => c.canaux.includes('brief') && !deja.has(c.cle) && c.quand.getTime() < finJour && !(c.expire && c.expire.getTime() <= t));
  const lignes = [...recentes, ...aVenir].map((x) => ({ niveau: x.niveau, groupe: x.groupe, titre: x.titre, texte: x.sensible ? 'Partie perso : le détail est dans ton interface.' : x.texte }));
  const ordre = { urgent: 0, important: 1, info: 2 };
  return { alertes: lignes.sort((x, y) => ordre[x.niveau] - ordre[y.niveau]) };
}
