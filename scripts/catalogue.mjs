#!/usr/bin/env node
// Brain OS — fabrique le catalogue des packs (plugins/brain/moteur/packs.json) à partir des skills du dépôt.
// Lancer après avoir ajouté, retiré ou renommé un skill d'un pack : node scripts/catalogue.mjs
// (le vérificateur signale un catalogue qui n'est plus à jour ; --verifier compare sans écrire).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIBLE = path.join(RACINE, 'plugins/brain/moteur/packs.json');
// La bibliothèque des compétences (l'espace « Compétences ») : chaque skill de chaque plugin, rangé.
const CIBLE_COMPETENCES = path.join(RACINE, 'plugins/brain/moteur/competences.json');

// Les rayons de la bibliothèque : le grand usage de chaque skill.
const CATEGORIES = [
  { id: 'organiser', titre: 'S\'organiser', aide: 'Tâches, idées, journées, routines, objectifs.' },
  { id: 'memoire', titre: 'Mémoire & savoir', aide: 'Ce que ton assistant retient, range et retrouve.' },
  { id: 'entreprise', titre: 'Entreprise & clients', aide: 'Tes activités, leurs rôles, ton réseau, tes offres.' },
  { id: 'contenu', titre: 'Contenu & croissance', aide: 'Idées de contenu, vidéos, publication, ce qui marche.' },
  { id: 'gestion', titre: 'Gestion & argent', aide: 'Chiffres, ventes, factures, coûts de l\'assistant.' },
  { id: 'vie', titre: 'Vie perso', aide: 'Budget, patrimoine, papiers, santé, apprentissage. Chaque partie demande ton accord.' },
  { id: 'securite', titre: 'Sécurité & technique', aide: 'Sauvegarde, coffre, mises à jour, serveur, outils connectés.' },
  { id: 'assistant', titre: 'Ton assistant', aide: 'Son installation, sa personnalité, ses règles, ses packs.' },
];
// Le rôle d'un skill dans une mission : il agit (outil), il sait (connaissance), ou il enchaîne d'autres skills (process).
const TYPES = [
  { id: 'outil', titre: 'Outil', aide: 'Il agit : il crée, range, envoie ou règle quelque chose.' },
  { id: 'connaissance', titre: 'Connaissance', aide: 'Il sait : une méthode, un savoir, ce qu\'il faut retrouver.' },
  { id: 'process', titre: 'Process', aide: 'Il enchaîne plusieurs étapes, comme une mission.' },
];
// [rayon, type, nom lisible] pour chaque skill. Un skill ajouté au dépôt doit être rangé ici : le vérificateur le rappelle.
const CLASSEMENT = {
  'a-faire': ['organiser', 'outil', 'À faire'], 'atelier-agents': ['assistant', 'outil', 'Atelier des agents'], 'auto-amelioration': ['assistant', 'connaissance', 'Auto-amélioration'],
  'bibliotheque-skills': ['assistant', 'outil', 'Bibliothèque de skills'], 'brief-du-matin': ['organiser', 'process', 'Brief du matin'], capturer: ['memoire', 'outil', 'Capturer'],
  check: ['securite', 'outil', 'Check du Brain'], 'cockpit-entreprise': ['entreprise', 'outil', 'Cockpit d\'entreprise'], 'coffre-fort': ['securite', 'outil', 'Coffre-fort'],
  connaissances: ['memoire', 'connaissance', 'Connaissances'], 'connecter-outil': ['securite', 'outil', 'Connecter un outil'], consentements: ['assistant', 'outil', 'Consentements'],
  'creer-entreprise': ['entreprise', 'outil', 'Créer une entreprise'], 'creer-projet': ['organiser', 'outil', 'Créer un projet'], decisions: ['memoire', 'connaissance', 'Décisions'],
  desinstaller: ['securite', 'outil', 'Désinstaller'], diagnostic: ['securite', 'outil', 'Diagnostic'], 'garde-budget': ['gestion', 'outil', 'Garde-budget'],
  'gerer-skills': ['assistant', 'outil', 'Gérer les skills'], idees: ['organiser', 'outil', 'Idées'], 'installer-jarvis': ['assistant', 'process', 'Installer l\'assistant'],
  'interface-vocale': ['assistant', 'outil', 'Interface et voix'], jarvis: ['assistant', 'process', 'Point d\'entrée'], journal: ['memoire', 'process', 'Journal de session'],
  'journal-des-actions': ['securite', 'connaissance', 'Journal des actions'], 'ma-voix': ['contenu', 'connaissance', 'Ma voix'], memoire: ['memoire', 'connaissance', 'Mémoire'],
  'mes-regles': ['assistant', 'outil', 'Mes règles'], 'mesure-valeur': ['gestion', 'connaissance', 'Mesure de la valeur'], 'mettre-a-jour': ['securite', 'process', 'Mettre à jour'],
  missions: ['organiser', 'process', 'Missions'], 'agents-ia': ['organiser', 'outil', 'Agents IA'], 'mode-prof': ['assistant', 'outil', 'Mode prof'], nettoyage: ['memoire', 'outil', 'Nettoyage'],
  objectifs: ['organiser', 'connaissance', 'Objectifs'], packs: ['assistant', 'outil', 'Packs'], 'personnaliser-jarvis': ['assistant', 'outil', 'Personnaliser l\'assistant'],
  pouls: ['organiser', 'process', 'Pouls'], 'premiere-semaine': ['assistant', 'process', 'Première semaine'], 'profil-dirigeant': ['memoire', 'connaissance', 'Profil du dirigeant'],
  relances: ['organiser', 'outil', 'Relances'], retrospective: ['organiser', 'connaissance', 'Rétrospective'], routines: ['organiser', 'outil', 'Routines'],
  'sauvegarde-chiffree': ['securite', 'outil', 'Sauvegarde chiffrée'], synchroniser: ['securite', 'outil', 'Synchroniser'],
  'canal-messagerie': ['assistant', 'outil', 'Canal de messagerie'], 'deployer-vps': ['securite', 'process', 'Déployer sur un serveur'],
  'ce-qui-marche': ['contenu', 'connaissance', 'Ce qui marche'], 'demarrer-croissance': ['contenu', 'process', 'Démarrer Croissance'], 'idee-en-campagne': ['contenu', 'process', 'Idée en campagne'],
  'plan-de-la-semaine': ['contenu', 'outil', 'Plan de la semaine'], publicite: ['contenu', 'outil', 'Publicité'], publier: ['contenu', 'outil', 'Publier'], studio: ['contenu', 'outil', 'Studio de Croissance'],
  archiver: ['entreprise', 'outil', 'Archiver'], 'charte-graphique': ['entreprise', 'connaissance', 'Charte graphique'], 'creer-casquette': ['entreprise', 'outil', 'Créer une casquette'],
  'ecosysteme-ia': ['entreprise', 'connaissance', 'Écosystème IA'], 'enfiler-casquette': ['entreprise', 'connaissance', 'Enfiler une casquette'], 'notes-appel': ['entreprise', 'process', 'Notes d\'appel'],
  reseau: ['entreprise', 'connaissance', 'Réseau'], 'tableau-de-bord': ['gestion', 'outil', 'Tableau de bord'],
  'donnees-erp': ['gestion', 'outil', 'Données de gestion'], 'facturation-electronique': ['gestion', 'connaissance', 'Facturation électronique'], 'registre-applis': ['entreprise', 'connaissance', 'Registre des applis'],
  'rgpd-clients': ['securite', 'connaissance', 'RGPD des clients'], 'vibe-coder': ['entreprise', 'process', 'Vibe coder une appli'], vues: ['gestion', 'outil', 'Vues'],
  mediatheque: ['contenu', 'outil', 'Médiathèque'], 'studio-video': ['contenu', 'process', 'Studio vidéo'],
  'acces-urgence': ['vie', 'connaissance', 'Accès d\'urgence'], 'admin-impots': ['vie', 'outil', 'Administratif et impôts'], apprentissage: ['vie', 'connaissance', 'Apprentissage'],
  'bilan-patrimoine': ['vie', 'connaissance', 'Bilan patrimonial'], 'budget-perso': ['vie', 'outil', 'Budget perso'], immobilier: ['vie', 'outil', 'Immobilier'],
  introspection: ['vie', 'connaissance', 'Introspection'], 'sante-energie': ['vie', 'outil', 'Santé et énergie'], 'vie-perso': ['vie', 'connaissance', 'Vie perso'],
  'installer-webinaire': ['entreprise', 'process', 'Installer le webinaire'], webinaire: ['entreprise', 'process', 'Webinaire'],
};

// Ce que l'élève lit dans l'espace « Packs » : à qui sert le pack, et la première phrase à essayer.
const PACKS = [
  { id: 'entreprise', icone: '🏢', titre: 'Entreprise+', pour_qui: 'Tu as une activité qui tourne et tu veux la piloter par rôles : marketing, ventes, finances.', essayer: 'Enfile la casquette marketing' },
  { id: 'erp', icone: '📊', titre: 'ERP', pour_qui: 'Tu veux suivre tes clients, tes ventes et tes applis dans des vues sur mesure, comme un petit ERP à toi.', essayer: 'Fais-moi une vue de mon pipeline de ventes' },
  // « a_part » : ce pack ne fait pas qu'ajouter des savoir-faire, il sort l'assistant de l'ordinateur (téléphone, serveur).
  // L'interface lui donne son propre onglet, « 24 h sur 24 », hors de la grille des packs.
  { id: '24h', icone: '📱', titre: '24 h sur 24', a_part: true, pour_qui: 'Tu veux ton assistant sur ton téléphone, et des routines qui tournent même ordinateur éteint.', essayer: 'Je veux te parler depuis mon téléphone' },
  { id: 'studio', icone: '🎬', titre: 'Studio', pour_qui: 'Tu crées des vidéos et des visuels, et tu veux les retrouver rangés par entreprise et par projet.', essayer: 'Fais un réel sur ma dernière idée de contenu' },
  { id: 'croissance', icone: '📈', titre: 'Croissance', pour_qui: 'Tu veux publier régulièrement pour une ou plusieurs entreprises, sans repartir de zéro chaque semaine.', essayer: 'Je commence avec Croissance' },
  { id: 'webinaire', icone: '🎥', titre: 'Webinaire', pour_qui: 'Tu veux réunir du monde autour d\'un webinaire, en direct ou automatisé, sur ton propre serveur et sans abonnement à un logiciel de webinaire.', essayer: 'Installe mon serveur de webinaire' },
  { id: 'vie', icone: '🌿', titre: 'Patrimoine & Vie', pour_qui: 'Tu veux aussi ranger ta vie hors du travail : budget, patrimoine, administratif, énergie, projets perso. Chaque partie demande ton accord.', essayer: 'Fais mon bilan patrimonial' },
];

const lire = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const marche = JSON.parse(lire(path.join(RACINE, '.claude-plugin/marketplace.json')));
const packs = PACKS.map((p) => {
  const plugin = `brain-${p.id}`;
  const dossier = path.join(RACINE, 'plugins', plugin, 'skills');
  const skills = fs.readdirSync(dossier).sort().map((nom) => {
    const description = (/^description:\s*(.+)$/m.exec(lire(path.join(dossier, nom, 'SKILL.md'))) || [])[1] || '';
    // La première phrase dit ce que fait le skill ; la suite (« À utiliser pour… ») est pour l'assistant.
    return { nom, resume: description.split(/\s+À utiliser/)[0].trim().replace(/\s*[—-]\s*$/, '') };
  });
  const fiche = marche.plugins.find((x) => x.name === plugin) || {};
  return { ...p, plugin, resume: String(fiche.description || '').replace(/^Brain OS — pack [^:]+:\s*/, '').replace(/^./, (c) => c.toUpperCase()), skills };
});
const texte = `${JSON.stringify({ packs }, null, 2)}\n`;

// La bibliothèque : tous les plugins, le socle compris. Le texte vient de l'en-tête de chaque SKILL.md ;
// la phrase d'essai est la première que la description cite entre guillemets après « À utiliser pour ».
// La phrase d'essai : la première phrase complète citée (sans « … » au bout), sinon la première.
const phraseEssai = (quand) => { const l = [...String(quand).matchAll(/«\s*([^»]+?)\s*»/g)].map((m) => m[1]); return l.find((p) => !/[…:]$/.test(p) && !/^\W+$/u.test(p.replace(/…/g, ''))) || l[0] || ''; };
const manquants = [];
const competences = marche.plugins.flatMap((pl) => {
  const dossier = path.join(RACINE, 'plugins', pl.name, 'skills');
  const pack = pl.name === 'brain' ? 'essentiel' : pl.name.replace(/^brain-/, '');
  return fs.readdirSync(dossier).sort().map((nom) => {
    const description = (/^description:\s*(.+)$/m.exec(lire(path.join(dossier, nom, 'SKILL.md'))) || [])[1] || '';
    const i = description.search(/\s+À utiliser/);
    const quand = i < 0 ? '' : description.slice(i).trim();
    const c = CLASSEMENT[nom];
    if (!c) manquants.push(nom);
    const [categorie, type, titre] = c || ['assistant', 'outil', nom];
    return { nom, titre, plugin: pl.name, pack, categorie, type,
      resume: (i < 0 ? description : description.slice(0, i)).trim().replace(/\s*[—-]\s*$/, ''), quand, essayer: phraseEssai(quand) };
  });
});
const texteCompetences = `${JSON.stringify({ categories: CATEGORIES, types: TYPES, competences }, null, 2)}\n`;

if (process.argv.includes('--verifier')) {
  const actuel = fs.existsSync(CIBLE) ? lire(CIBLE) : '';
  if (actuel !== texte) { process.stderr.write('✗ plugins/brain/moteur/packs.json n\'est plus à jour : lance « node scripts/catalogue.mjs ».\n'); process.exit(1); }
  if (manquants.length) { process.stderr.write(`✗ Skills sans rayon dans scripts/catalogue.mjs (CLASSEMENT) : ${manquants.join(', ')}.\n`); process.exit(1); }
  const actuelles = fs.existsSync(CIBLE_COMPETENCES) ? lire(CIBLE_COMPETENCES) : '';
  if (actuelles !== texteCompetences) { process.stderr.write('✗ plugins/brain/moteur/competences.json n\'est plus à jour : lance « node scripts/catalogue.mjs ».\n'); process.exit(1); }
  process.exit(0);
}
if (manquants.length) process.stderr.write(`! Skills sans rayon (rangés dans « Ton assistant » en attendant) : ${manquants.join(', ')}.\n`);
fs.writeFileSync(CIBLE, texte);
fs.writeFileSync(CIBLE_COMPETENCES, texteCompetences);
process.stdout.write(`✓ Catalogue écrit : ${packs.length} packs, ${packs.reduce((n, p) => n + p.skills.length, 0)} skills ; bibliothèque : ${competences.length} compétences.\n`);
