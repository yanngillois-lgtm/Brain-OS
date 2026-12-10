#!/usr/bin/env node
// Brain OS — fabrique le catalogue des packs (plugins/brain/moteur/packs.json) à partir des skills du dépôt.
// Lancer après avoir ajouté, retiré ou renommé un skill d'un pack : node scripts/catalogue.mjs
// (le vérificateur signale un catalogue qui n'est plus à jour ; --verifier compare sans écrire).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIBLE = path.join(RACINE, 'plugins/brain/moteur/packs.json');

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

if (process.argv.includes('--verifier')) {
  const actuel = fs.existsSync(CIBLE) ? lire(CIBLE) : '';
  if (actuel !== texte) { process.stderr.write('✗ plugins/brain/moteur/packs.json n\'est plus à jour : lance « node scripts/catalogue.mjs ».\n'); process.exit(1); }
  process.exit(0);
}
fs.writeFileSync(CIBLE, texte);
process.stdout.write(`✓ Catalogue écrit : ${packs.length} packs, ${packs.reduce((n, p) => n + p.skills.length, 0)} skills.\n`);
