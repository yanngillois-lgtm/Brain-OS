// Tests du budget des agents : par mission (fixé à la création), par mois, alertes à 80 %, arrêt à 100 %,
// et seule la personne relève un budget.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-budgets-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine, creerCasquette } = await charger('squelette.mjs');
const { creerAgent, creerMission, lireMission } = await charger('agents.mjs');
const bu = await charger('budgets.mjs');
const mi = await charger('missions.mjs');
const mcp = await charger('mcp.mjs');
const { garde: controle } = await charger('garde.mjs');
const { carteAgent } = await charger('cartes.mjs');
const { trouverAgent } = await charger('registre.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
try { creerCasquette(BRAIN, { domaine: 'entreprise-acme', id: 'ventes' }); } catch { /* déjà créée */ }
creerAgent(BRAIN, { nom: 'prospection', casquette: 'ventes', domaine: 'entreprise-acme', role: 'Trouve des prospects', budget: '1' });
creerAgent(BRAIN, { nom: 'relance', casquette: 'ventes', domaine: 'entreprise-acme', role: 'Relance les devis' });
const refuse = (f, motif) => assert.throws(f, (e) => motif.test(e.message), String(motif));
const notifications = () => { const f = path.join(BRAIN, '04_espace-de-travail/notifications.md'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
const ETAPES = [{ titre: 'Chercher' }, { titre: 'Trier' }, { titre: 'Écrire' }];

test('par mission : le budget de l\'agent est gardé à la création ; à 80 % une alerte, à 100 % plus d\'étape qui démarre', () => {
  const m = creerMission(BRAIN, { agent: 'prospection', titre: 'Prospects avril' });
  assert.equal(m.budget, 1);
  assert.equal(lireMission(BRAIN, m.mission).budget, '1');
  bu.reglerBudgetAgent(BRAIN, 'prospection', { parMission: 2 });
  assert.equal(bu.budgetMission(BRAIN, m.mission).budget, 1, 'changer la fiche ne change pas une mission déjà ouverte');
  mi.planifier(BRAIN, m.mission, { etapes: ETAPES });
  mi.avancerEtape(BRAIN, m.mission, 'e1', { statut: 'en-cours' });
  let r = mi.avancerEtape(BRAIN, m.mission, 'e1', { statut: 'fait', resultat: '40 sites', cout: 0.5 });
  assert.equal(r.budget.mission.pourcent, 50);
  assert.deepEqual(r.budget.alertes, []);
  r = mi.avancerEtape(BRAIN, m.mission, 'e2', { statut: 'en-cours', cout: 0.35 });
  assert.equal(r.budget.mission.alerte, true);
  assert.match(r.budget.alertes[0], /85 % de son budget/);
  assert.match(notifications(), /Budget d'agent.*85 %/);
  assert.match(lireMission(BRAIN, m.mission).texte, /85 % de son budget/);
  // Finir une étape commencée reste possible, et son coût se note même au-delà du budget.
  r = mi.avancerEtape(BRAIN, m.mission, 'e2', { statut: 'fait', resultat: 'triés', cout: 0.3 });
  assert.equal(r.budget.mission.atteint, true);
  assert.equal(r.budget.mission.depense, 1.15);
  assert.match(r.budget.alertes[0], /a atteint son budget/);
  refuse(() => mi.avancerEtape(BRAIN, m.mission, 'e3', { statut: 'en-cours' }), /budget de cette mission est atteint \(1\.15 € sur 1 €\)/);
  refuse(() => mi.ajouterEtape(BRAIN, m.mission, { titre: 'Encore' }), /budget de cette mission est atteint/);
  // Sauter ou clore reste possible ; le rapport dit le dépassement.
  mi.avancerEtape(BRAIN, m.mission, 'e3', { statut: 'saute', resultat: 'budget atteint' });
  const c = mi.cloturer(BRAIN, m.mission, { resultat: 'Arrêtée au budget.', abandonnee: true });
  assert.equal(c.statut, 'abandonnee');
  assert.match(lireMission(BRAIN, m.mission).texte, /\*\*Coût\*\* : 1\.15 € .* sur un budget de 1 € : \*\*budget dépassé\*\*/);
});

test('relever le budget d\'une mission : seulement la personne, seulement une mission ouverte', () => {
  const m = creerMission(BRAIN, { agent: 'prospection', titre: 'Prospects mai' });
  assert.equal(m.budget, 2);
  mi.planifier(BRAIN, m.mission, { etapes: ETAPES });
  mi.avancerEtape(BRAIN, m.mission, 'e1', { statut: 'fait', resultat: 'ok', cout: 2 });
  refuse(() => mi.avancerEtape(BRAIN, m.mission, 'e2', { statut: 'en-cours' }), /atteint/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => bu.reglerBudgetMission(BRAIN, m.mission, 5), /Seul le dirigeant/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  refuse(() => bu.reglerBudgetMission(BRAIN, m.mission, 0), /supérieur à 0/);
  refuse(() => bu.reglerBudgetMission(BRAIN, m.mission, 'beaucoup'), /entre 0 et/);
  assert.equal(bu.reglerBudgetMission(BRAIN, m.mission, 5).budget, 5);
  assert.equal(mi.avancerEtape(BRAIN, m.mission, 'e2', { statut: 'en-cours' }).etape.statut, 'en-cours');
});

test('par mois : à 100 % l\'agent n\'ouvre plus de mission ; 0 retire le plafond', () => {
  const avant = bu.budgetAgent(BRAIN, 'prospection');
  assert.equal(avant.budget, null, 'pas de plafond du mois par défaut');
  assert.equal(avant.depense, 3.15);
  assert.equal(avant.missions, 2);
  refuse(() => bu.reglerBudgetAgent(BRAIN, 'prospection', {}), /Dis quoi régler/);
  const b = bu.reglerBudgetAgent(BRAIN, 'prospection', { mois: 3 });
  assert.equal(b.budget, 3);
  assert.equal(b.atteint, true);
  refuse(() => creerMission(BRAIN, { agent: 'prospection', titre: 'Encore une' }), /budget du mois de l'agent prospection est atteint \(3\.15 € sur 3 €\)/);
  assert.equal(bu.budgetsAgents(BRAIN).find((x) => x.agent === 'relance').atteint, false, 'les autres agents ne sont pas touchés');
  assert.ok(creerMission(BRAIN, { agent: 'relance', titre: 'Devis en attente' }).mission);
  // La carte d'agent dit les deux budgets.
  const carte = carteAgent(BRAIN, trouverAgent(BRAIN, 'prospection'));
  assert.equal(carte['x-brain-os'].budget_par_mission_eur, 2);
  assert.equal(carte['x-brain-os'].budget_par_mois_eur, 3);
  // Depuis l'interface (la personne a cliqué) même si l'interface a été lancée par une routine.
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try {
    refuse(() => bu.reglerBudgetAgent(BRAIN, 'prospection', { mois: 0 }), /Seul le dirigeant/);
    assert.equal(bu.reglerBudgetAgent(BRAIN, 'prospection', { mois: 0, parLaPersonne: true }).budget, null);
  } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.ok(creerMission(BRAIN, { agent: 'prospection', titre: 'Encore une' }).mission);
});

test('agents IA : lire_budget, et le serveur MCP respecte le plafond du mois', () => {
  const etat = {};
  let k = 0;
  const outil = (name, args) => {
    const r = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: ++k, method: 'tools/call', params: { name, arguments: args } }, etat).result;
    return r.isError ? { erreur: r.content[0].text } : JSON.parse(r.content[0].text);
  };
  mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { clientInfo: { name: 'Agent' } } }, etat);
  const noms = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 99, method: 'tools/list' }, etat).result.tools.map((t) => t.name);
  assert.ok(noms.includes('lire_budget'));
  assert.ok(!noms.some((n) => /regler|relever/.test(n)), 'aucun outil pour relever un budget');
  assert.equal(outil('lire_budget', { agent: 'relance' }).agent, 'relance');
  assert.match(outil('lire_budget', {}).erreur, /agent ou une mission/);
  const m = outil('creer_mission', { agent: 'relance', titre: 'Relances juin' });
  assert.equal(outil('lire_budget', { mission: path.basename(m.mission) }).budget, 0.5, 'le budget par défaut d\'un agent');
  assert.equal(outil('lire_mission', { mission: path.basename(m.mission) }).budget.budget, 0.5);
  bu.reglerBudgetAgent(BRAIN, 'relance', { mois: 0.01 });
  outil('planifier_mission', { mission: path.basename(m.mission), etapes: [{ titre: 'Lister' }] });
  outil('avancer_etape', { mission: path.basename(m.mission), etape: 'e1', statut: 'fait', resultat: 'liste', cout: 0.02 });
  assert.match(outil('creer_mission', { agent: 'relance', titre: 'Encore' }).erreur, /budget du mois de l'agent relance est atteint/);
});

test('le contrôle des actions : relever un budget se demande en session, se refuse en routine', () => {
  const g = (command, env = {}) => {
    Object.assign(process.env, env);
    try { const r = controle({ hook_event_name: 'PreToolUse', cwd: BRAIN, tool_name: 'Bash', tool_input: { command }, tool_use_id: `b${Math.random()}` }); return r ? r.hookSpecificOutput.permissionDecision : 'rien'; } finally { for (const k of Object.keys(env)) delete process.env[k]; }
  };
  assert.equal(g('node 00_systeme/moteur/brain.mjs agent budget prospection --mois 50'), 'ask');
  assert.equal(g('node 00_systeme/moteur/brain.mjs mission budget --mission x --montant 9'), 'ask');
  assert.equal(g('node 00_systeme/moteur/brain.mjs agent budget prospection --mois 50', { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'routine' }), 'deny');
  assert.equal(g('node 00_systeme/moteur/brain.mjs agent budget prospection'), 'rien', 'regarder reste libre');
  assert.equal(g('node 00_systeme/moteur/brain.mjs mission budget --mission x'), 'rien');
});
