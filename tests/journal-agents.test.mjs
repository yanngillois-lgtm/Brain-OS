// Tests du journal par agent : chaque action porte l'agent et la mission qui l'ont faite, et la vue « qui a fait quoi ».
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-journal-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE; delete process.env.BRAIN_OS_AGENT; delete process.env.BRAIN_OS_MISSION;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine, creerCasquette } = await charger('squelette.mjs');
const { creerAgent, creerMission, listerMissions } = await charger('agents.mjs');
const { garde: controle, lireActions } = await charger('garde.mjs');
const at = await charger('attribution.mjs');
const ac = await charger('accords.mjs');
const mcp = await charger('mcp.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
try { creerCasquette(BRAIN, { domaine: 'entreprise-acme', id: 'marketing' }); } catch { /* déjà créée */ }
creerAgent(BRAIN, { nom: 'redaction', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Écrit les e-mails' });
creerAgent(BRAIN, { nom: 'veille', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Surveille les concurrents' });
const m1 = creerMission(BRAIN, { agent: 'redaction', titre: 'Newsletter' }).mission;

let n = 0;
function garde(outil, entree, { agent_type, env = {} } = {}) {
  Object.assign(process.env, env);
  try {
    const r = controle({ hook_event_name: 'PreToolUse', cwd: BRAIN, tool_name: outil, tool_input: entree, tool_use_id: `j${++n}`, ...(agent_type ? { agent_type } : {}) });
    return r ? r.hookSpecificOutput.permissionDecision : 'rien';
  } finally { for (const k of Object.keys(env)) delete process.env[k]; }
}
const derniere = () => lireActions(BRAIN, { jours: 1 })[0];

test('l\'agent lancé par Claude Code et sa mission ouverte sont notés sur l\'action', () => {
  assert.equal(garde('mcp__Gmail__send_message', { to: 'ana@acme.fr', subject: 'A' }, { agent_type: 'redaction' }), 'ask');
  const a = derniere();
  assert.equal(a.agent, 'redaction');
  assert.equal(a.mission, m1);
  garde('mcp__Gmail__send_message', { to: 'ana2@acme.fr' }, { agent_type: 'mon-plugin:redaction' });
  assert.equal(derniere().agent, 'redaction', 'un nom préfixé par un plugin');
  // Un agent qui n'est pas du Brain (un agent de Claude Code) n'est pas inventé.
  garde('mcp__Gmail__send_message', { to: 'bob@acme.fr' }, { agent_type: 'general-purpose' });
  assert.equal(derniere().agent, undefined);
  assert.equal(derniere().mission, undefined);
  // Sans agent : la ligne n'en porte pas.
  garde('mcp__Gmail__send_message', { to: 'zoe@acme.fr' });
  assert.equal(derniere().agent, undefined);
});

test('la mission : la plus récente ouverte, ou celle désignée par BRAIN_OS_MISSION ; un agent sans mission n\'en a pas', () => {
  garde('mcp__Slack__slack_send_message', { channel: 'veille', text: 'x' }, { agent_type: 'veille' });
  assert.equal(derniere().agent, 'veille');
  assert.equal(derniere().mission, undefined, 'veille n\'a pas de mission ouverte');
  const m2 = creerMission(BRAIN, { agent: 'redaction', titre: 'Relance devis' }).mission;
  garde('mcp__Gmail__send_message', { to: 'c@acme.fr' }, { agent_type: 'redaction' });
  assert.equal(derniere().mission, m2, 'la mission touchée le plus récemment');
  garde('mcp__Gmail__send_message', { to: 'd@acme.fr' }, { env: { BRAIN_OS_AGENT: 'redaction', BRAIN_OS_MISSION: path.basename(m1) } });
  assert.equal(derniere().agent, 'redaction');
  assert.equal(derniere().mission, m1);
  // Une mission désignée qui n'est pas à cet agent est ignorée.
  garde('mcp__Gmail__send_message', { to: 'e@acme.fr' }, { env: { BRAIN_OS_AGENT: 'veille', BRAIN_OS_MISSION: m1 } });
  assert.equal(derniere().agent, 'veille');
  assert.equal(derniere().mission, undefined);
});

test('routine : l\'action rangée dans la file des accords porte l\'agent et sa mission', () => {
  garde('mcp__Gmail__send_message', { to: 'f@acme.fr', subject: 'Offre' }, { agent_type: 'redaction', env: { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'routine', BRAIN_OS_MISSION: path.basename(m1) } });
  const a = ac.listerAccords(BRAIN, { statut: 'en-attente' })[0];
  assert.equal(a.origine, 'agent:redaction');
  assert.equal(a.mission, m1);
  assert.equal(a.pourquoi, `mission ${path.basename(m1)}`);
});

test('serveur MCP : ses écritures portent l\'agent et la mission ; le journal se filtre', () => {
  const etat = {};
  let k = 0;
  const outil = (name, args) => {
    const r = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: ++k, method: 'tools/call', params: { name, arguments: args } }, etat).result;
    return r.isError ? { erreur: r.content[0].text } : JSON.parse(r.content[0].text);
  };
  mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { clientInfo: { name: 'Robot' } } }, etat);
  const m3 = outil('creer_mission', { agent: 'veille', titre: 'Concurrents' }).mission;
  outil('noter_mission', { mission: path.basename(m3), texte: 'trois sites lus' });
  const internes = lireActions(BRAIN, { jours: 1 }).filter((x) => x.decision === 'interne');
  assert.equal(internes[0].agent, 'veille');
  assert.equal(internes[0].mission, m3);
  assert.equal(internes[1].agent, 'veille', 'la création de la mission aussi');
  const filtre = outil('lire_journal_actions', { agent: 'veille' });
  assert.ok(filtre.length >= 3);
  assert.ok(filtre.every((x) => x.agent === 'veille'));
  assert.ok(outil('lire_journal_actions', { mission: path.basename(m3) }).every((x) => x.mission === m3));
});

test('qui a fait quoi : une ligne par agent, ce qui a été fait sans agent, et le journal d\'un agent', () => {
  const q = at.quiAFaitQuoi(BRAIN, { jours: 30, lireActions });
  const r = q.agents.find((x) => x.agent === 'redaction');
  assert.ok(r.actions >= 4);
  assert.ok(r.sorties >= 4);
  assert.ok(r.refusees >= 1, 'l\'envoi refusé en routine');
  assert.ok(q.sans_agent >= 2);
  const j = at.journalAgent(BRAIN, 'redaction', { jours: 30, lireActions, listerAccords: ac.listerAccords, listerMissions });
  assert.equal(j.agent, 'redaction');
  assert.equal(j.resume.missions, 2);
  assert.equal(j.resume.accords, 1);
  assert.ok(j.actions.every((x) => x.agent === 'redaction' && !x.empreinte && !x.appel));
  assert.equal(j.actions.find((x) => x.mission).mission.includes('/'), false, 'la mission est montrée par son nom de dossier');
  assert.equal(at.journalAgent(BRAIN, 'inconnu', { lireActions, listerAccords: ac.listerAccords, listerMissions }), null);
});
