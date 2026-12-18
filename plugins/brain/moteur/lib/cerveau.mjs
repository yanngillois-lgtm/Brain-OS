// Brain OS — le cerveau : la carte des fichiers Markdown du Brain, vus comme des neurones rangés par zones.
// Lobes et zones sont ceux du « second cerveau » de l'incubateur ; on peut ajouter ses propres zones.
//
// Écrire dans le Brain depuis le navigateur est sensible. Les règles, toutes vérifiées ici :
// - un chemin ne sort jamais du dossier du Brain (ni « .. », ni lien, ni jonction, ni nom court de Windows) ;
// - jamais le moteur, les archives, les sauvegardes, les dossiers cachés, ni autre chose qu'un fichier .md ;
// - les parties sensibles (vie perso, finances, introspection…) ne sont ni listées, ni lues, ni écrites ;
// - le registre et la fiche des consentements se lisent mais ne s'écrivent que par le moteur ;
// - « retirer » déplace dans archives/, rien n'est effacé ;
// - un fichier changé entre la lecture et l'enregistrement n'est pas écrasé.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { avecVerrou, dateLocale, ecrireEntier, ecrireJson, enTete, erreur, existe, lire, lireJson, parcourir, slug } from './base.mjs';
import { cheminSensible, creerCasquette, creerProjet } from './squelette.mjs';
import { archiverAgent, creerAgent } from './agents.mjs';
import { listerCasquettes, listerDomaines, regenererRegistre } from './registre.mjs';

export const LOBES = [
  { id: 'fondations', nom: 'Fondations', couleur: '#a78bfa' },
  { id: 'offre', nom: 'Offre', couleur: '#34d399' },
  { id: 'clients', nom: 'Clients & marché', couleur: '#f472b6' },
  { id: 'marketing', nom: 'Marketing', couleur: '#fbbf24' },
  { id: 'operations', nom: 'Vente & opérations', couleur: '#38bdf8' },
  { id: 'gestion', nom: 'Pilotage & gestion', couleur: '#f87171' },
];

const z = (id, lobe, nom, couleur, aide, suggestions = []) => ({ id, lobe, nom, couleur, aide, suggestions });
// L'ordre est celui de l'affichage. `suggestions` : les neurones proposés tant qu'ils n'existent pas.
export const ZONES = [
  z('identite', 'fondations', 'Identité & histoire', '#818cf8', 'Qui tu es, ton parcours, ta mission, tes valeurs.', ['Mon histoire', 'Ma mission', 'Mes valeurs', 'Ma bio courte']),
  z('niche', 'fondations', 'Niche & positionnement', '#a78bfa', 'Marché, cible, promesse, ce qui te rend unique.', ['Ma niche', 'Mon positionnement', 'Ma promesse']),
  z('marque', 'fondations', 'Marque & ton', '#c084fc', 'Couleurs, typographies, ton de voix, mots à éviter.', ['Charte graphique', 'Ton de voix', 'Mots à éviter']),
  z('objectifs', 'fondations', 'Objectifs & vision', '#e879f9', 'Objectifs chiffrés, échéances, vision à 3 ans.', ['Objectif à 90 jours', 'Objectif annuel', 'Vision à 3 ans']),

  z('offres', 'offre', 'Offres', '#34d399', 'Échelle de valeur, prix, promesse et contenu de chaque offre.', ['Offre d’appel', 'Offre principale', 'Offre premium']),
  z('produits', 'offre', 'Produits', '#2dd4bf', 'Formations, ebooks, services, abonnements.', ['Ma formation phare', 'Mon aimant à prospects', 'Mon abonnement']),
  z('prix', 'offre', 'Tarifs & modèle économique', '#a3e635', 'Grille tarifaire, modèle de revenus, facilités de paiement, remises.', ['Grille tarifaire', 'Modèle économique', 'Politique de remise']),
  z('preuves', 'offre', 'Preuves & études de cas', '#4ade80', 'Résultats obtenus, témoignages, chiffres qui rassurent.', ['Étude de cas n°1', 'Meilleurs témoignages', 'Chiffres clés']),

  z('clients', 'clients', 'Clients & personas', '#f472b6', 'Avatar client, problèmes, désirs, objections, témoignages.', ['Client idéal', 'Problème n°1 de ma cible', 'Parcours d’achat']),
  z('concurrence', 'clients', 'Concurrents & marché', '#fb7185', 'Qui d’autre répond au même besoin, leurs forces, ta différence.', ['Concurrent principal', 'Alternatives de ma cible', 'Ma différence']),
  z('faq', 'clients', 'FAQ & objections', '#f9a8d4', 'Les questions qui reviennent et tes meilleures réponses.', ['Questions fréquentes', 'Objection « trop cher »', 'Objection « pas le temps »']),
  z('experience', 'clients', 'Parcours & expérience client', '#fda4af', 'Accueil, support, suivi et fidélisation après l’achat.', ['Onboarding client', 'Support & délais', 'Fidélisation']),

  z('contenu', 'marketing', 'Stratégie de contenu', '#fbbf24', 'Réseaux, piliers éditoriaux, formats, fréquence.', ['Piliers éditoriaux', 'Calendrier de publication', 'Formats qui marchent']),
  z('acquisition', 'marketing', 'Acquisition & publicité', '#fb923c', 'Canaux d’acquisition, campagnes, budgets, partenariats.', ['Canal principal', 'Campagne publicitaire', 'Partenariats & affiliation']),
  z('tunnels', 'marketing', 'Tunnels de vente', '#facc15', 'Étapes, pages, aimants à prospects, conversions.', ['Tunnel principal', 'Aimant à prospects', 'Page de vente']),
  z('emailing', 'marketing', 'Emailing & séquences', '#fdba74', 'Liste, newsletter, séquences automatiques, style des emails.', ['Séquence de bienvenue', 'Newsletter', 'Séquence de vente']),
  z('site', 'marketing', 'Site web', '#f97316', 'Pages, structure, URL, design, fonctionnalités voulues.', ['Structure du site', 'Page d’accueil', 'Page À propos']),
  z('lancement', 'marketing', 'Lancements & calendrier', '#fde047', 'Lancements passés et à venir, temps forts de l’année.', ['Prochain lancement', 'Calendrier de l’année', 'Bilan du dernier lancement']),

  z('vente', 'operations', 'Process de vente', '#38bdf8', 'Étapes de vente, scripts d’appel, qualification, relances.', ['Script d’appel découverte', 'Process de vente', 'Relances']),
  z('process', 'operations', 'Process & routines', '#22d3ee', 'Tes façons de faire, étape par étape, pour les répéter ou les déléguer.', ['Routine hebdomadaire', 'Création de contenu', 'Livraison client']),
  z('equipe', 'operations', 'Équipe & partenaires', '#60a5fa', 'Rôles, missions, prestataires et partenaires (sans coordonnées personnelles).', ['Mon organisation', 'Prestataires', 'Partenaires']),
  z('outils', 'operations', 'Outils & stack technique', '#7dd3fc', 'Plateformes, paiements, emailing, automatisations.', ['Stack principale', 'Automatisations', 'Abonnements & coûts']),
  z('ia', 'operations', 'Agents IA & prompts', '#67e8f9', 'Tes assistants, tes prompts favoris et les règles que l’IA doit suivre.', ['Mon assistant principal', 'Prompts favoris', 'Règles pour l’IA']),

  z('finances', 'gestion', 'Chiffres & finances', '#f87171', 'Chiffres de ton entreprise : chiffre d’affaires, charges, marge (pas de numéro de compte).', ['Chiffres du mois', 'Charges fixes', 'Objectifs financiers']),
  z('juridique', 'gestion', 'Juridique & administratif', '#94a3b8', 'Statut, régime, documents en place, obligations (pas de numéro d’identité ni bancaire).', ['Statut & régime', 'CGV & mentions légales', 'Obligations à suivre']),
  z('ressources', 'gestion', 'Ressources & veille', '#cbd5e1', 'Livres, formations, sources et idées clés que tu veux garder.', ['Livres de référence', 'Veille & sources', 'Formations suivies']),
  z('autre', 'gestion', 'Autre', '#a1a1aa', 'Tout ce qui ne rentre pas ailleurs.'),
];

// Comment les zones d'une activité se nourrissent entre elles.
export const LIENS_ZONES = [
  ['identite', 'niche'], ['identite', 'marque'], ['identite', 'objectifs'], ['niche', 'clients'],
  ['niche', 'offres'], ['niche', 'concurrence'], ['offres', 'produits'], ['offres', 'prix'], ['offres', 'tunnels'],
  ['offres', 'preuves'], ['prix', 'finances'], ['preuves', 'faq'], ['clients', 'contenu'], ['clients', 'faq'],
  ['clients', 'experience'], ['clients', 'tunnels'], ['concurrence', 'prix'], ['faq', 'vente'],
  ['experience', 'process'], ['contenu', 'marque'], ['contenu', 'acquisition'], ['contenu', 'emailing'],
  ['acquisition', 'tunnels'], ['tunnels', 'emailing'], ['tunnels', 'vente'], ['site', 'tunnels'], ['site', 'marque'],
  ['lancement', 'offres'], ['lancement', 'emailing'], ['lancement', 'objectifs'], ['vente', 'process'],
  ['process', 'equipe'], ['process', 'outils'], ['outils', 'site'], ['outils', 'ia'], ['ia', 'contenu'],
  ['ia', 'ressources'], ['finances', 'objectifs'], ['finances', 'juridique'], ['juridique', 'equipe'],
  ['ressources', 'identite'], ['autre', 'ressources'],
];

// Où range-t-on un fichier dont l'en-tête ne dit pas la zone ? D'après sa place dans le Brain (première règle qui convient).
const REGLES = [
  [/^00_systeme\/moi\/(vision|objectifs)/, 'objectifs'],
  [/^00_systeme\/moi\/ma-voix\//, 'marque'],
  [/^00_systeme\/moi\//, 'identite'],
  [/^00_systeme\/routines\//, 'process'],
  [/^00_systeme\/outils\//, 'outils'],
  [/^00_systeme\//, 'ia'],
  [/^(agents|claude)\.md$/, 'ia'],
  [/\/agents\//, 'ia'],
  [/\/casquettes\//, 'equipe'],
  [/\/projets\//, 'lancement'],
  [/\/departements\/(clients?|crm|relation-client)\//, 'clients'],
  [/\/departements\/(offres?)\//, 'offres'],
  [/\/departements\/(produits?|services?)\//, 'produits'],
  [/\/departements\/(gestion|finances?|comptabilite)\//, 'finances'],
  [/\/departements\/(juridique|administratif|administration)\//, 'juridique'],
  [/\/departements\/(direction|strategie|pilotage)\//, 'objectifs'],
  [/\/departements\/(marketing|contenus?|communication)\//, 'contenu'],
  [/\/departements\/(ventes?|commercial)\//, 'vente'],
  [/\/departements\/(operations?|production|process)\//, 'process'],
  [/\/departements\/(equipe|rh|ressources-humaines)\//, 'equipe'],
  [/\/departements\/(outils|tech|technique)\//, 'outils'],
  [/\/decisions\.md$/, 'objectifs'],
  [/\/domaine\.md$/, 'identite'],
  [/^02_partage\/reseau\//, 'equipe'],
  [/^02_partage\//, 'ressources'],
  [/\/memoire\.md$/, 'ressources'],
  [/^03_skills\//, 'ia'],
];

const INTERDITS = ['00_systeme/moteur', 'archives', 'sauvegardes', 'node_modules'];
const LECTURE_SEULE = ['05_registre', '00_systeme/moi/consentements.md'];
// Les fichiers que la structure du Brain attend : on les lit et on les modifie, on ne les retire pas.
const PILIERS = new Set(['domaine.md', 'role.md', 'projet.md', 'contexte.md', 'exemples.md', 'memoire.md', 'decisions.md', 'feuille-de-route.md', '_index.md']);
const GENRES = { 'agent.md': 'agent', 'role.md': 'casquette', 'projet.md': 'projet', 'domaine.md': 'entreprise', 'memoire.md': 'memoire', 'decisions.md': 'decisions' };
const TITRES = { 'agent.md': 'Agent', 'role.md': 'Casquette', 'projet.md': 'Projet', 'memoire.md': 'Mémoire', 'decisions.md': 'Décisions', 'contexte.md': 'Contexte', 'exemples.md': 'Exemples', 'feuille-de-route.md': 'Feuille de route' };
// Où l'on peut poser une nouvelle note.
const RACINES_NOTES = ['01_domaines', '02_partage', '00_systeme/moi', '04_espace-de-travail/boite-de-reception'];
export const LIMITE_NEURONES = 1500;
export const TAILLE_MAX = 400 * 1024;
const MAX_LIENS = 600;
const MAX_ZONES = 60;

const sous = (rel, liste) => liste.some((p) => rel === p || rel.startsWith(`${p}/`));
const empreinte = (texte) => crypto.createHash('sha256').update(texte).digest('hex').slice(0, 20);
const fichierZones = (brain) => path.join(brain, '00_systeme', 'cerveau.json');

/** Vérifie la forme d'un chemin relatif, sans toucher au disque. Rend le chemin en minuscules (Windows ne distingue pas la casse). */
function formeSure(rel, { dossier = false } = {}) {
  if (typeof rel !== 'string' || !rel || rel.length > 300) erreur('Chemin invalide.');
  if (/[\\\0:*?"<>|~]/.test(rel) || rel.startsWith('/')) erreur('Chemin invalide.');
  const morceaux = rel.split('/');
  if (morceaux.length > 14) erreur('Chemin invalide.');
  for (const m of morceaux) {
    if (!m || m === '.' || m === '..' || m.startsWith('.') || /[. ]$/.test(m) || m !== m.trim()) erreur('Chemin invalide.');
  }
  if (!dossier && !/\.md$/i.test(rel)) erreur('Seuls les fichiers Markdown (.md) s\'ouvrent ici.');
  const bas = rel.toLowerCase();
  if (sous(bas, INTERDITS)) erreur('Cette partie du Brain ne s\'ouvre pas depuis l\'interface.');
  if (cheminSensible(bas)) erreur('Cette partie du Brain est sensible : elle ne s\'ouvre pas depuis l\'interface.');
  return bas;
}

/** Le vrai chemin sur le disque (liens et jonctions suivis) doit rester dans le Brain, et hors des parties fermées. */
function surLeDisque(brain, abs) {
  const racine = fs.realpathSync.native(brain);
  // Le fichier n'existe pas forcément encore : on remonte jusqu'au premier dossier qui existe.
  let pied = abs; const reste = [];
  while (!existe(pied)) { reste.unshift(path.basename(pied)); const haut = path.dirname(pied); if (haut === pied) erreur('Chemin invalide.'); pied = haut; }
  const vrai = path.join(fs.realpathSync.native(pied), ...reste);
  const relatif = path.relative(racine, vrai);
  if (!relatif || relatif.startsWith('..') || path.isAbsolute(relatif)) erreur('Ce chemin sort du Brain.');
  const bas = relatif.split(path.sep).join('/').toLowerCase();
  if (sous(bas, INTERDITS) || bas.split('/').some((m) => m.startsWith('.'))) erreur('Cette partie du Brain ne s\'ouvre pas depuis l\'interface.');
  if (cheminSensible(bas)) erreur('Cette partie du Brain est sensible : elle ne s\'ouvre pas depuis l\'interface.');
  return vrai;
}

/** Un chemin relatif donné par le navigateur → le chemin absolu, après toutes les vérifications. */
export function cheminSur(brain, rel, { ecriture = false, dossier = false } = {}) {
  const bas = formeSure(rel, { dossier });
  if (ecriture && sous(bas, LECTURE_SEULE)) erreur('Ce fichier est tenu par le moteur : il se lit ici, mais ne se modifie pas à la main.');
  const abs = path.resolve(brain, ...rel.split('/'));
  surLeDisque(brain, abs);
  return abs;
}

// ---------- Les zones ----------

function zonesPerso(brain) {
  const v = lireJson(fichierZones(brain), {}) || {};
  const lobes = new Set(LOBES.map((l) => l.id)); const base = new Set(ZONES.map((x) => x.id));
  return (Array.isArray(v.zones) ? v.zones : []).filter((x) => x && typeof x.id === 'string' && /^[a-z0-9-]{1,60}$/.test(x.id) && !base.has(x.id) && lobes.has(x.lobe) && typeof x.nom === 'string')
    .slice(0, MAX_ZONES).map((x) => ({ id: x.id, lobe: x.lobe, nom: x.nom.slice(0, 60), couleur: /^#[0-9a-fA-F]{6}$/.test(x.couleur) ? x.couleur : LOBES.find((l) => l.id === x.lobe).couleur, aide: String(x.aide || '').slice(0, 200), suggestions: [], perso: true }));
}
export function listerZones(brain) { return [...ZONES, ...zonesPerso(brain)]; }

export function ajouterZone(brain, { nom, lobe, aide } = {}) {
  const propre = String(nom || '').trim().replace(/\s+/g, ' ');
  if (propre.length < 2 || propre.length > 60) erreur('Donne un nom à la zone (2 à 60 caractères).');
  const l = LOBES.find((x) => x.id === lobe);
  if (!l) erreur('Choisis le lobe où ranger cette zone.');
  const id = slug(propre);
  return avecVerrou(fichierZones(brain), () => {
    const toutes = listerZones(brain);
    if (id === 'sans-nom' || toutes.some((x) => x.id === id || x.nom.toLowerCase() === propre.toLowerCase())) erreur('Une zone porte déjà ce nom.');
    const perso = zonesPerso(brain);
    if (perso.length >= MAX_ZONES) erreur(`Tu as déjà ${MAX_ZONES} zones à toi : retires-en une avant d'en ajouter.`);
    const zone = { id, lobe: l.id, nom: propre, couleur: l.couleur, aide: String(aide || '').trim().slice(0, 200) };
    ecrireJson(fichierZones(brain), { zones: [...perso.map(({ suggestions, perso: p, ...x }) => x), zone] });
    return { ...zone, suggestions: [], perso: true };
  });
}

export function retirerZone(brain, id) {
  return avecVerrou(fichierZones(brain), () => {
    const perso = zonesPerso(brain);
    if (!perso.some((x) => x.id === id)) erreur('Seules les zones que tu as ajoutées se retirent.');
    ecrireJson(fichierZones(brain), { zones: perso.filter((x) => x.id !== id).map(({ suggestions, perso: p, ...x }) => x) });
    // Les neurones de cette zone ne bougent pas : ils retournent dans la zone que leur place indique.
    return { retiree: id };
  });
}

function zoneDe(rel, donnees, valides) {
  const voulue = typeof donnees.zone === 'string' ? donnees.zone.trim().toLowerCase() : '';
  if (voulue && valides.has(voulue)) return voulue;
  const bas = rel.toLowerCase();
  for (const [motif, zone] of REGLES) if (motif.test(bas)) return zone;
  return 'autre';
}

// ---------- La carte ----------

const lisible = (nom) => { const s = nom.replace(/\.md$/i, '').replace(/^entreprise-/, '').replace(/[-_]+/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : nom; };
function titreDe(rel, donnees, corps) {
  const base = path.posix.basename(rel).toLowerCase();
  const parent = lisible(path.posix.basename(path.posix.dirname(rel)));
  if (base === 'domaine.md') return String(donnees.nom || parent).slice(0, 120);
  if (TITRES[base]) return `${TITRES[base]} · ${base === 'role.md' || base === 'projet.md' ? String(donnees.nom || parent) : parent}`.slice(0, 120);
  const t = donnees.titre || donnees.title || donnees.nom || (/^#\s+(.+)$/m.exec(corps) || [])[1];
  return String(t || lisible(path.posix.basename(rel))).trim().slice(0, 120);
}
// Dans 00_systeme, seules les notes nées dans le cerveau (en-tête « origine: cerveau ») se retirent : le reste est le socle.
const retirable = (rel, donnees = {}) => {
  const bas = rel.toLowerCase(); const base = path.posix.basename(bas);
  if (!bas.includes('/') || sous(bas, LECTURE_SEULE) || PILIERS.has(base)) return false;
  return !bas.startsWith('00_systeme/') || donnees.origine === 'cerveau';
};
const visible = (rel) => { const bas = rel.toLowerCase(); return !sous(bas, INTERDITS) && !cheminSensible(bas) && !bas.split('/').some((m) => m.startsWith('.')); };

function* fichiersMd(brain) {
  for (const e of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', '.brouillons', '.claude', 'archives', 'sauvegardes', 'moteur']), profondeurMax: 12 })) {
    if (e.dossier || !/\.md$/i.test(e.rel) || !visible(e.rel) || path.posix.basename(e.rel) === '_index.md') continue;
    yield e;
  }
}

function fiche(rel, texte, valides) {
  const { donnees, corps } = enTete(texte);
  const base = path.posix.basename(rel).toLowerCase();
  return {
    id: rel, titre: titreDe(rel, donnees, corps), zone: zoneDe(rel, donnees, valides), dossier: path.posix.dirname(rel) === '.' ? '' : path.posix.dirname(rel),
    genre: GENRES[base] || 'note', lecture_seule: sous(rel.toLowerCase(), LECTURE_SEULE), retirable: retirable(rel, donnees),
  };
}

/** Les liens écrits dans un fichier vers d'autres fichiers du Brain : `[texte](chemin.md)` et `[[nom]]`. */
function liensDe(rel, texte, parChemin, parNom) {
  const trouves = new Set(); const dossier = path.posix.dirname(rel);
  // Un chemin entre accents graves (`dossier/fichier.md`) est la façon dont le Brain cite ses fichiers.
  for (const m of texte.matchAll(/\]\(\s*<?([^)\s>#]+\.md)(?:#[^)\s>]*)?>?\s*\)|`([^`\s]+\.md)`/gi)) {
    let cible; try { cible = decodeURIComponent(m[1] || m[2]); } catch { cible = m[1] || m[2]; }
    if (/^[a-z][a-z0-9+.-]*:/i.test(cible)) continue;
    for (const essai of [path.posix.normalize(path.posix.join(dossier, cible)), path.posix.normalize(cible.replace(/^\/+/, ''))]) {
      const vrai = parChemin.get(essai.toLowerCase());
      if (vrai && vrai !== rel) { trouves.add(vrai); break; }
    }
  }
  for (const m of texte.matchAll(/\[\[([^\]|#\n]{2,120})(?:[|#][^\]\n]*)?\]\]/g)) {
    const vrai = parNom.get(slug(m[1].replace(/\.md$/i, '')));
    if (vrai && vrai !== rel) trouves.add(vrai);
  }
  return [...trouves];
}

/** Toute la carte : lobes, zones, neurones (sans leur contenu), liens entre neurones, et où poser un nouveau neurone. */
export function carte(brain) {
  const zones = listerZones(brain); const valides = new Set(zones.map((x) => x.id));
  const neurones = []; const textes = new Map(); let total = 0;
  for (const e of fichiersMd(brain)) {
    total += 1;
    if (neurones.length >= LIMITE_NEURONES) continue;
    let texte = '';
    try { if (fs.statSync(e.abs).size <= TAILLE_MAX) texte = lire(e.abs); } catch { continue; }
    const f = fiche(e.rel, texte, valides);
    try { f.modifie = dateLocale(fs.statSync(e.abs).mtime); } catch { f.modifie = ''; }
    neurones.push(f); textes.set(e.rel, texte);
  }
  const parChemin = new Map(neurones.map((n) => [n.id.toLowerCase(), n.id]));
  const parNom = new Map();
  for (const n of neurones) { for (const cle of [slug(path.posix.basename(n.id).replace(/\.md$/i, '')), slug(n.titre)]) if (!parNom.has(cle)) parNom.set(cle, n.id); }
  const liens = []; const vus = new Set();
  for (const n of neurones) {
    if (liens.length >= MAX_LIENS) break;
    for (const cible of liensDe(n.id, textes.get(n.id), parChemin, parNom)) {
      const cle = [n.id, cible].sort().join('|');
      if (!vus.has(cle) && liens.length < MAX_LIENS) { vus.add(cle); liens.push([n.id, cible]); }
    }
  }
  const domaines = listerDomaines(brain).filter((d) => visible(d.chemin));
  return {
    lobes: LOBES, zones, liens_zones: LIENS_ZONES, neurones, liens, total, limite: LIMITE_NEURONES,
    brain: path.basename(path.resolve(brain)),
    dossiers: dossiersDeNotes(brain),
    domaines: domaines.map((d) => ({ id: d.dossier, nom: d.nom })),
    casquettes: listerCasquettes(brain).filter((c) => visible(c.chemin)).map((c) => ({ id: c.id, nom: c.nom, domaine: c.domaine })),
  };
}

/** Les dossiers où une note peut se poser : entreprises, partage, profil, boîte de réception (jamais dans un agent ni une mission). */
function dossiersDeNotes(brain) {
  const liste = [];
  for (const racine of RACINES_NOTES) {
    if (!existe(path.join(brain, racine)) || !visible(racine)) continue;
    if (racine !== '01_domaines') liste.push(racine);
    for (const e of parcourir(path.join(brain, racine), { profondeurMax: 5 })) {
      const rel = `${racine}/${e.rel}`;
      if (!e.dossier || !visible(rel) || /\/(agents|missions|casquettes)(\/|$)/.test(rel) || /\.verrou$/.test(rel)) continue;
      if (racine === '01_domaines' && !rel.slice(racine.length + 1).includes('/')) continue; // pas à la racine d'une entreprise
      liste.push(rel);
      if (liste.length >= 400) return liste;
    }
  }
  return liste;
}

// ---------- Lire, écrire, créer, retirer ----------

export function lireNeurone(brain, rel) {
  const abs = cheminSur(brain, rel);
  if (!existe(abs) || !fs.statSync(abs).isFile()) erreur('Ce neurone n\'existe plus : le fichier a été déplacé ou archivé.');
  if (fs.statSync(abs).size > TAILLE_MAX) erreur('Ce fichier est trop gros pour s\'ouvrir ici.');
  const texte = lire(abs);
  const valides = new Set(listerZones(brain).map((x) => x.id));
  return { ...fiche(rel, texte, valides), contenu: texte, empreinte: empreinte(texte), modifie: dateLocale(fs.statSync(abs).mtime) };
}

/** Pose ou change la ligne `zone:` de l'en-tête, sans toucher au reste du fichier. */
export function avecZone(texte, zone) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(texte);
  if (!m) return `---\nzone: ${zone}\n---\n\n${texte.replace(/^\n+/, '')}`;
  const fin = m[0].includes('\r\n') ? '\r\n' : '\n';
  const lignes = m[1].split(/\r?\n/);
  const i = lignes.findIndex((l) => /^zone\s*:/.test(l));
  if (i >= 0) lignes[i] = `zone: ${zone}`; else lignes.push(`zone: ${zone}`);
  return `---${fin}${lignes.join(fin)}${fin}---${m[2]}${texte.slice(m[0].length)}`;
}

export function ecrireNeurone(brain, rel, { contenu, empreinte: vue, zone } = {}) {
  const abs = cheminSur(brain, rel, { ecriture: true });
  if (contenu !== undefined && (typeof contenu !== 'string' || Buffer.byteLength(contenu) > TAILLE_MAX || contenu.includes('\0'))) erreur('Ce texte est trop long ou illisible.');
  if (zone !== undefined && !listerZones(brain).some((x) => x.id === zone)) erreur('Zone inconnue.');
  if (contenu === undefined && zone === undefined) erreur('Rien à enregistrer.');
  return avecVerrou(abs, () => {
    if (!existe(abs) || !fs.statSync(abs).isFile()) erreur('Ce neurone n\'existe plus : le fichier a été déplacé ou archivé.');
    const actuel = lire(abs);
    if (typeof vue !== 'string' || vue !== empreinte(actuel)) erreur('Ce fichier a changé depuis que tu l\'as ouvert (ton assistant y a peut-être écrit). Rouvre-le, puis refais ta modification.');
    let texte = contenu === undefined ? actuel : contenu;
    if (zone !== undefined) texte = avecZone(texte, zone);
    if (texte !== actuel) ecrireEntier(abs, texte);
    // Le registre lit les fiches des entreprises, casquettes, agents et projets : on le tient à jour.
    if (texte !== actuel && rel.startsWith('01_domaines/') && GENRES[path.posix.basename(rel).toLowerCase()]) regenererRegistre(brain);
    return lireNeurone(brain, rel);
  });
}

const propre = (v, max) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
/** Des noms de dossier que le moteur tient lui-même : on n'en crée pas à la main. */
const DOSSIERS_RESERVES = new Set(['agents', 'missions', 'casquettes', 'archives', 'sauvegardes', 'moteur', 'node-modules']);
function domaineOuvert(brain, id) {
  const d = listerDomaines(brain).find((x) => x.dossier === id);
  if (!d || !visible(d.chemin)) erreur('Entreprise inconnue.');
  return d.dossier;
}

/** Crée un neurone. Une note est un fichier Markdown ; un agent, un projet ou une casquette passent par le moteur. */
export function creerNeurone(brain, o = {}) {
  const genre = o.genre || 'note';
  const zones = listerZones(brain);
  if (genre === 'agent') {
    const domaine = domaineOuvert(brain, o.domaine);
    const nom = propre(o.nom, 60); const role = propre(o.role, 300);
    if (!nom || !role) erreur('Donne un nom et un rôle à l\'agent.');
    // Un agent créé ici ne peut ni envoyer, ni payer, ni supprimer : cela se décide avec l'assistant, pas d'un clic.
    const r = creerAgent(brain, { nom, casquette: propre(o.casquette, 60), role, domaine });
    return { cree: `${r.chemin}/agent.md`, genre };
  }
  if (genre === 'projet') {
    const nom = propre(o.nom, 80);
    if (!nom) erreur('Donne un nom au projet.');
    return { cree: `${creerProjet(brain, { domaine: domaineOuvert(brain, o.domaine), nom }).dossier}/projet.md`, genre };
  }
  if (genre === 'casquette') {
    const nom = propre(o.nom, 60);
    if (!nom) erreur('Donne un nom à la casquette.');
    return { cree: `${creerCasquette(brain, { domaine: domaineOuvert(brain, o.domaine), id: nom, nom }).dossier}/role.md`, genre };
  }
  if (genre !== 'note') erreur('Genre de neurone inconnu.');
  const titre = propre(o.titre, 120);
  if (titre.length < 2) erreur('Donne un titre au neurone.');
  const zone = zones.find((x) => x.id === o.zone);
  if (!zone) erreur('Choisis la zone du cerveau où ranger ce neurone.');
  const parent = String(o.dossier || '');
  if (!dossiersDeNotes(brain).includes(parent)) erreur('Choisis un dossier du Brain où poser ce neurone.');
  // Un nouveau sous-dossier, si la personne en demande un : un seul niveau, sous un dossier permis, jamais un nom réservé au moteur.
  const voulu = propre(o.sous_dossier, 60);
  const nouveau = voulu ? slug(voulu) : '';
  if (voulu && (nouveau === 'sans-nom' || /[\/\\]/.test(voulu))) erreur('Donne un nom simple au nouveau dossier (des lettres ou des chiffres, sans « / »).');
  if (DOSSIERS_RESERVES.has(nouveau)) erreur(`Le nom « ${nouveau} » est réservé au Brain : choisis-en un autre pour ton dossier.`);
  const dossier = nouveau ? `${parent}/${nouveau}` : parent;
  const nomFichier = slug(titre);
  if (nomFichier === 'sans-nom') erreur('Ce titre ne donne pas de nom de fichier : utilise des lettres ou des chiffres.');
  const rel = `${dossier}/${nomFichier}.md`;
  const abs = cheminSur(brain, rel, { ecriture: true });
  const corps = typeof o.contenu === 'string' ? o.contenu.replace(/\r\n/g, '\n').trim() : '';
  if (Buffer.byteLength(corps) > TAILLE_MAX || corps.includes('\0')) erreur('Ce texte est trop long ou illisible.');
  const dossierCree = Boolean(nouveau) && !existe(path.dirname(abs));
  return avecVerrou(abs, () => {
    if (existe(abs)) erreur(`Un fichier « ${nomFichier}.md » existe déjà dans ce dossier : ouvre-le, ou change le titre.`);
    if (nouveau) fs.mkdirSync(path.dirname(abs), { recursive: true });
    ecrireEntier(abs, `---\nzone: ${zone.id}\norigine: cerveau\ncree: ${dateLocale()}\n---\n\n# ${titre}\n\n${corps ? `${corps}\n` : ''}`);
    return { cree: rel, genre, ...(dossierCree ? { dossier_cree: dossier } : {}) };
  });
}

/** Retire un neurone : le fichier part dans archives/ (un agent part entier, par le moteur). Rien n'est effacé. */
export function archiverNeurone(brain, rel) {
  const abs = cheminSur(brain, rel, { ecriture: true });
  if (!existe(abs) || !fs.statSync(abs).isFile()) erreur('Ce neurone n\'existe plus : le fichier a déjà été déplacé ou archivé.');
  const base = path.posix.basename(rel).toLowerCase();
  if (base === 'agent.md' && /\/agents\/[^/]+\/agent\.md$/i.test(rel)) {
    const r = archiverAgent(brain, { nom: path.posix.basename(path.posix.dirname(rel)) });
    return { archive: r.archive, agent: r.nom };
  }
  if (!retirable(rel, enTete(lire(abs)).donnees)) erreur('Ce fichier fait partie de la structure du Brain : il se modifie, mais ne se retire pas d\'ici. Pour archiver une entreprise, un projet ou une casquette, demande à ton assistant.');
  const pied = `archives/cerveau/${dateLocale()}`;
  let cible = `${pied}/${rel}`;
  if (existe(path.join(brain, cible))) cible = `${pied}/${rel.replace(/\.md$/i, '')}-${Date.now()}.md`;
  const versAbs = path.join(brain, ...cible.split('/'));
  fs.mkdirSync(path.dirname(versAbs), { recursive: true });
  fs.renameSync(abs, versAbs);
  return { archive: cible };
}
