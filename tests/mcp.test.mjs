// Tests du serveur MCP du Brain et des cartes d'agent (A2A) : le protocole, les missions menées par un agent, les limites
// (pas de partie sensible, pas de chemin hors du Brain, seulement les tableaux permis), le journal, le vrai programme en stdio.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-mcp-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine, creerCasquette } = await charger('squelette.mjs');
const { creerAgent, archiverAgent } = await charger('agents.mjs');
const { regenererRegistre } = await charger('registre.mjs');
const { lireTable, ajouter } = await charger('donnees.mjs');
const { lireActions, classer } = await charger('garde.mjs');
const mcp = await charger('mcp.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
try { creerCasquette(BRAIN, { domaine: 'entreprise-acme', id: 'marketing' }); } catch { /* déjà créée avec le domaine */ }
creerAgent(BRAIN, { nom: 'prospection', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Trouve et qualifie des prospects', declencheurs: 'prospects, leads' });
creerAgent(BRAIN, { nom: 'redaction', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Écrit les emails de la campagne' });
// Un agent dans une partie sensible : il ne doit jamais sortir du Brain.
const SENSIBLE = path.join(BRAIN, '01_domaines/vie-perso/casquettes/sante/agents/suivi-sante');
fs.mkdirSync(path.join(SENSIBLE, 'missions/2026-12-01-bilan'), { recursive: true });
fs.writeFileSync(path.join(BRAIN, '01_domaines/vie-perso/casquettes/sante/role.md'), '---\nnom: Santé\n---\n');
fs.writeFileSync(path.join(SENSIBLE, 'agent.md'), '---\ntype: agent\nrole: Suit la santé\n---\n');
fs.writeFileSync(path.join(SENSIBLE, 'missions/2026-12-01-bilan/mission.md'), '---\ntitre: Bilan\nstatut: en-cours\n---\nSecret\n');
regenererRegistre(BRAIN);

let n = 0;
const etat = {};
const appeler = (method, params) => mcp.traiter(BRAIN, { jsonrpc: '2.0', id: ++n, method, params }, etat);
const outil = (name, args = {}) => {
  const r = appeler('tools/call', { name, arguments: args }).result;
  return { ...r, donnees: r.isError ? null : JSON.parse(r.content[0].text), texte: r.content[0].text };
};

test('cartes d\'agent : une par agent, au format A2A, sans les parties sensibles', () => {
  const dossier = path.join(BRAIN, '05_registre/cartes');
  assert.deepEqual(fs.readdirSync(dossier).sort(), ['prospection.json', 'redaction.json']);
  const c = JSON.parse(fs.readFileSync(path.join(dossier, 'prospection.json'), 'utf8'));
  for (const champ of ['protocolVersion', 'name', 'description', 'url', 'version', 'capabilities', 'defaultInputModes', 'defaultOutputModes', 'skills']) assert.ok(champ in c, champ);
  assert.equal(c.name, 'prospection');
  assert.match(c.url, /^local:\/\//, 'aucune adresse réseau');
  assert.deepEqual(c.skills[0].examples, ['prospects', 'leads']);
  assert.equal(c['x-brain-os'].peut_agir_dehors, false);
  assert.equal(c['x-brain-os'].budget_par_mission_eur, 0.5);
  archiverAgent(BRAIN, { nom: 'redaction' });
  assert.deepEqual(fs.readdirSync(dossier), ['prospection.json'], 'la carte d\'un agent archivé disparaît');
  creerAgent(BRAIN, { nom: 'redaction', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Écrit les emails de la campagne' });
});

test('mcp : poignée de main, liste des outils, méthodes inconnues', () => {
  const init = appeler('initialize', { protocolVersion: '2025-06-18', clientInfo: { name: 'Agent Essai' }, capabilities: {} }).result;
  assert.equal(init.protocolVersion, '2025-06-18');
  assert.equal(init.serverInfo.name, 'brain-os');
  assert.ok(init.capabilities.tools && init.capabilities.resources);
  assert.equal(appeler('initialize', { protocolVersion: '1999-01-01' }).result.protocolVersion, mcp.VERSIONS_PROTOCOLE[0]);
  appeler('initialize', { protocolVersion: '2025-06-18', clientInfo: { name: 'Agent Essai' } });
  assert.equal(mcp.traiter(BRAIN, { jsonrpc: '2.0', method: 'notifications/initialized' }), null, 'une notification n\'a pas de réponse');
  const noms = appeler('tools/list').result.tools.map((t) => t.name);
  for (const nom of noms) assert.doesNotMatch(nom, /send|envoy|publi|pay|suppr|delete/, `aucun outil sortant : ${nom}`);
  assert.ok(noms.includes('creer_mission') && noms.includes('lister_agents'));
  assert.equal(appeler('inexistant').error.code, -32601);
  assert.equal(mcp.traiter(BRAIN, { pas: 'du json-rpc' }).error.code, -32600);
  assert.equal(appeler('tools/call', { name: 'inconnu' }).error.code, -32602);
  assert.deepEqual(appeler('ping').result, {});
});

test('mcp : lire les agents et les cartes, jamais les parties sensibles', () => {
  const agents = outil('lister_agents').donnees;
  assert.deepEqual(agents.map((a) => a.nom).sort(), ['prospection', 'redaction']);
  assert.equal(outil('lire_carte_agent', { agent: 'prospection' }).donnees.name, 'prospection');
  const refus = outil('lire_carte_agent', { agent: 'suivi-sante' });
  assert.equal(refus.isError, true);
  const res = appeler('resources/list').result.resources.map((r) => r.uri);
  assert.ok(res.includes('brain://cartes/prospection') && !res.some((u) => u.includes('sante')));
  assert.equal(JSON.parse(appeler('resources/read', { uri: 'brain://cartes/prospection' }).result.contents[0].text).name, 'prospection');
  assert.ok(appeler('resources/read', { uri: 'brain://cartes/suivi-sante' }).error);
  assert.ok(appeler('resources/read', { uri: 'file:///etc/passwd' }).error);
  assert.equal(outil('lister_missions').donnees.some((m) => m.agent === 'suivi-sante'), false);
  assert.equal(outil('lire_mission', { mission: '01_domaines/vie-perso/casquettes/sante/agents/suivi-sante/missions/2026-12-01-bilan' }).isError, true);
});

test('mcp : une mission de bout en bout, notée dans le journal', () => {
  const m = outil('creer_mission', { agent: 'prospection', titre: 'Campagne de lancement\nstatut: terminee', demande: 'Identifie 10 prospects', livrable: 'Un tableau CSV', avec: ['redaction'] }).donnees;
  assert.match(m.mission, /missions\/\d{4}-\d\d-\d\d-campagne-de-lancement/);
  const id = path.basename(m.mission);
  assert.equal(outil('lire_mission', { mission: id }).donnees.statut, 'en-cours', 'un titre ne peut pas changer l\'en-tête');
  assert.equal(outil('noter_mission', { mission: id, texte: 'Étape 1 : 10 prospects trouvés' }).isError, false);
  outil('noter_mission', { mission: id, texte: 'Étape 2 : vérifiés' });
  const fichier = outil('deposer_fichier', { mission: id, nom: 'prospects.csv', contenu: 'nom,site\nA,a.fr\n' });
  assert.equal(fichier.isError, false);
  assert.equal(outil('deposer_fichier', { mission: id, nom: 'prospects.csv', contenu: 'autre' }).isError, true, 'jamais d\'écrasement');
  for (const nom of ['../x.md', 'script.sh', 'a b.md', '.cache.json']) assert.equal(outil('deposer_fichier', { mission: id, nom, contenu: 'x' }).isError, true, nom);
  const lue = outil('lire_mission', { mission: id }).donnees;
  assert.deepEqual(lue.travail, ['prospects.csv']);
  assert.match(lue.texte, /## Avancement\n- .* · agent-essai · Étape 1 : 10 prospects trouvés\n- .* · Étape 2 : vérifiés/);
  assert.equal(outil('terminer_mission', { mission: id, resultat: 'Fait : 10 prospects. À décider : lesquels contacter.', cout: 0.12 }).donnees.statut, 'terminee');
  assert.equal(outil('noter_mission', { mission: id, texte: 'trop tard' }).isError, true, 'une mission close ne bouge plus');
  assert.equal(outil('lister_missions', { statut: 'terminee' }).donnees[0].cout, '0.12');
  const journal = lireActions(BRAIN, { jours: 1 }).filter((a) => a.decision === 'interne');
  assert.ok(journal.length >= 5);
  assert.ok(journal.every((a) => a.statut === 'fait' && a.origine === 'mcp:agent-essai' && a.outil.startsWith('brain:')));
  assert.ok(outil('lire_journal_actions').donnees.length >= 5);
});

test('mcp : aucun chemin ne sort du Brain', () => {
  for (const mission of ['../../../etc', 'C:/Windows', '/etc/passwd', '..', '00_systeme']) {
    assert.equal(outil('lire_mission', { mission }).isError, true, mission);
    assert.equal(outil('noter_mission', { mission, texte: 'x' }).isError, true, mission);
  }
});

test('mcp : seulement les tableaux permis, et des lignes propres', () => {
  ajouter(BRAIN, 'contacts', { nom: 'Ana', email: 'ana@exemple.fr' });
  assert.equal(outil('lister_tableau', { tableau: 'contacts' }).isError, true, 'les contacts ne sortent pas');
  assert.equal(outil('ajouter_ligne', { tableau: 'contenus', ligne: { titre: 'x' } }).isError, true);
  assert.equal(outil('ajouter_ligne', { tableau: 'taches', ligne: { titre: 'x', id: 't-9999' } }).isError, true, 'pas de champ libre');
  assert.equal(outil('ajouter_ligne', { tableau: 'taches', ligne: { titre: 'x', domaine: 'vie-perso' } }).isError, true);
  const r = outil('ajouter_ligne', { tableau: 'taches', ligne: { titre: 'Relancer le prospect A', priorite: 'haute' } });
  assert.equal(r.isError, false);
  const t = lireTable(BRAIN, 'taches').find((x) => x.titre === 'Relancer le prospect A');
  assert.equal(t.origine, 'agent:agent-essai');
  const lues = outil('lister_tableau', { tableau: 'taches', q: 'prospect' }).donnees;
  assert.equal(lues.length, 1);
});

test('contrôle des actions : le serveur du Brain n\'est pas compté deux fois', () => {
  assert.equal(classer('mcp__brain__creer_mission', {}), null);
  assert.equal(classer('mcp__Gmail__send_message', { to: 'a@b.fr' }).action, 'envoyer', 'les autres outils restent contrôlés');
});

test('mcp installer / retirer : le .mcp.json du Brain, sans toucher aux autres serveurs', () => {
  fs.writeFileSync(path.join(BRAIN, '.mcp.json'), JSON.stringify({ mcpServers: { autre: { command: 'x' } } }));
  const r = mcp.installer(BRAIN);
  assert.equal(r.installe, true);
  const f = JSON.parse(fs.readFileSync(path.join(BRAIN, '.mcp.json'), 'utf8'));
  assert.ok(f.mcpServers.autre, 'l\'autre serveur reste');
  assert.deepEqual(f.mcpServers.brain.args.slice(1, 3), ['mcp', '--brain']);
  assert.equal(mcp.etatMcp(BRAIN).declare, true);
  mcp.retirer(BRAIN);
  assert.equal(mcp.etatMcp(BRAIN).declare, false);
  assert.ok(JSON.parse(fs.readFileSync(path.join(BRAIN, '.mcp.json'), 'utf8')).mcpServers.autre);
});

test('mcp : le vrai programme, en stdio, ne parle qu\'en JSON-RPC', async () => {
  const p = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'mcp', '--brain', BRAIN], { stdio: ['pipe', 'pipe', 'pipe'] });
  let sortie = '';
  p.stdout.on('data', (d) => { sortie += d; });
  p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', clientInfo: { name: 'x' } } })}\n`);
  p.stdin.write('pas du json\n');
  p.stdin.end(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lister_agents', arguments: {} } })}\n`);
  await new Promise((r) => p.on('close', r));
  const lignes = sortie.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lignes.length, 3);
  assert.equal(lignes[0].result.serverInfo.name, 'brain-os');
  assert.equal(lignes[1].error.code, -32700);
  assert.equal(JSON.parse(lignes[2].result.content[0].text).length, 2);
});
