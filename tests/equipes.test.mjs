// Tests des équipes d'agents : un écosystème (casquettes, agents, process, règles) qui s'installe en une commande.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-equipes-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
const q = await charger('equipes.mjs');
const { trouverAgent } = await charger('registre.mjs');
const { lireRegles, classer, decider } = await charger('garde.mjs');
const { budgetAgent } = await charger('budgets.mjs');
const { listerProcess } = await charger('process.mjs');
const { creerAgent } = await charger('agents.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
const ID = 'lancement-de-campagne';

test('le kit propose l\'équipe Lancement de campagne, avec ses cinq agents', () => {
  const l = q.listerEquipes(BRAIN);
  const e = l.find((x) => x.id === ID);
  assert.ok(e);
  assert.equal(e.installee, null);
  assert.deepEqual(e.agents.map((a) => a.nom), ['campagne-prospects', 'campagne-mails', 'campagne-publications', 'campagne-crm', 'campagne-rapport']);
  assert.equal(e.process.length, 1);
  assert.ok(e.regles.length >= 1);
});

test('installer : casquettes, agents (fiche, lanceur, budget), process et règles, en une commande', () => {
  const r = q.installerEquipe(BRAIN, { id: ID, domaine: 'entreprise-acme' });
  assert.equal(r.domaine, 'entreprise-acme');
  assert.deepEqual(r.installe.agents.length, 5);
  for (const c of ['ventes', 'marketing']) assert.ok(r.installe.casquettes.includes(c) || r.deja_la.casquettes.includes(c), c);
  const a = trouverAgent(BRAIN, 'campagne-mails');
  assert.ok(a);
  const fiche = fs.readFileSync(path.join(BRAIN, a.chemin, 'agent.md'), 'utf8');
  assert.match(fiche, /equipe: lancement-de-campagne/);
  assert.match(fiche, /file des accords/);
  assert.match(fiche, /Peut envoyer, publier, payer ou supprimer : oui/);
  assert.ok(fs.existsSync(path.join(BRAIN, '.claude/agents/campagne-mails.md')), 'le lanceur Claude Code');
  assert.equal(budgetAgent(BRAIN, 'campagne-mails').budget, 10);
  assert.equal(budgetAgent(BRAIN, 'campagne-mails').par_mission, 1);
  assert.ok(listerProcess(BRAIN).some((p) => p.nom === 'Lancement de campagne' && p.etapes === 8));
  const regles = lireRegles(BRAIN).regles.filter((x) => x.equipe === ID);
  assert.equal(regles.length, r.installe.regles.length);
  assert.ok(regles.every((x) => x.effet === 'demander'));
  assert.equal(q.listerEquipes(BRAIN).find((x) => x.id === ID).installee.domaine, 'entreprise-acme');
  assert.throws(() => q.installerEquipe(BRAIN, { id: ID }), /déjà installée/);
});

test('une règle d\'équipe rend l\'assistant plus prudent, jamais moins', () => {
  // Même une adresse que la personne a autorisée ailleurs reste demandée pour un envoi : la règle « demander » de l'équipe s'applique.
  const d = decider(BRAIN, 'mcp__Gmail__send_message', { to: 'ana@client.fr' }, { automatique: false, canal: 'session' });
  assert.equal(d.decision, 'demander');
});

test('retirer : agents et process archivés, règles retirées, rien d\'effacé ; puis on peut réinstaller', () => {
  const r = q.retirerEquipe(BRAIN, { id: ID });
  assert.equal(r.archive.agents.length, 5);
  assert.equal(trouverAgent(BRAIN, 'campagne-mails'), null);
  assert.ok(fs.readdirSync(path.join(BRAIN, 'archives/agents')).some((d) => d.endsWith('campagne-mails')));
  assert.equal(lireRegles(BRAIN).regles.filter((x) => x.equipe === ID).length, 0);
  assert.equal(q.listerEquipes(BRAIN).find((x) => x.id === ID).installee, null);
  assert.ok(fs.existsSync(path.join(BRAIN, '01_domaines/entreprise-acme/casquettes/ventes/role.md')), 'les casquettes restent');
  // Un agent du même nom déjà là est gardé.
  creerAgent(BRAIN, { nom: 'campagne-rapport', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Le mien' });
  const x = q.installerEquipe(BRAIN, { id: ID, domaine: 'entreprise-acme' });
  assert.deepEqual(x.deja_la.agents, ['campagne-rapport']);
  assert.equal(x.installe.agents.length, 4);
  assert.deepEqual(x.deja_la.casquettes.sort(), ['marketing', 'ventes']);
  q.retirerEquipe(BRAIN, { id: ID });
  assert.ok(trouverAgent(BRAIN, 'campagne-rapport'), 'retirer ne touche pas à l\'agent qui était là avant');
});

test('une équipe reçue en fichier : vérifiée, et refusée si elle veut autoriser une action d\'avance', () => {
  const f = path.join(TMP, 'equipe.json');
  const base = { id: 'support-client', titre: 'Support client', casquettes: [{ id: 'relation-client' }], agents: [{ nom: 'tri-tickets', casquette: 'relation-client', role: 'Trie les demandes' }] };
  fs.writeFileSync(f, JSON.stringify({ ...base, regles: [{ effet: 'autoriser', action: 'envoyer', outil: 'gmail', cible: '@x.fr', texte: 'ok' }] }));
  assert.throws(() => q.voirEquipe(BRAIN, { fichier: f }), /toujours me demander/);
  fs.writeFileSync(f, JSON.stringify({ ...base, agents: [{ nom: 'x', casquette: 'inconnue', role: 'y' }] }));
  assert.throws(() => q.voirEquipe(BRAIN, { fichier: f }), /casquette que l'équipe ne crée pas/);
  fs.writeFileSync(f, JSON.stringify(base));
  assert.equal(q.voirEquipe(BRAIN, { fichier: f }).agents[0].nom, 'tri-tickets');
  const r = q.installerEquipe(BRAIN, { fichier: f, domaine: 'entreprise-acme' });
  assert.deepEqual(r.installe.agents, ['tri-tickets']);
  assert.ok(q.listerEquipes(BRAIN).some((x) => x.id === 'support-client' && x.hors_kit));
});

test('seule la personne installe ou retire une équipe : jamais une routine', () => {
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try {
    assert.throws(() => q.installerEquipe(BRAIN, { id: ID }), /par la personne/);
    assert.throws(() => q.retirerEquipe(BRAIN, { id: 'support-client' }), /par la personne/);
  } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.equal(classer('Bash', { command: 'node 00_systeme/moteur/brain.mjs equipes installer lancement-de-campagne' }).action, 'regles');
  assert.equal(classer('Bash', { command: 'curl -X POST http://127.0.0.1:4173/api/equipes/installer' }).action, 'regles');
  assert.equal(classer('Bash', { command: 'node 00_systeme/moteur/brain.mjs equipes lister' }), null);
});
