// Tests de la file des accords : une action qui sort, préparée sans la personne, attend son oui ; un oui la laisse passer
// exactement une fois ; un paiement redemande toujours ; personne ne répond à sa place.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-accords-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine, creerCasquette } = await charger('squelette.mjs');
const { creerAgent, lireMission } = await charger('agents.mjs');
const ac = await charger('accords.mjs');
const { garde: controle, lireActions } = await charger('garde.mjs');
const mi = await charger('missions.mjs');
const mcp = await charger('mcp.mjs');
const { comptesPastilles } = await charger('pastilles.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
try { creerCasquette(BRAIN, { domaine: 'entreprise-acme', id: 'marketing' }); } catch { /* déjà créée */ }
creerAgent(BRAIN, { nom: 'lancement', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Prépare une campagne' });
const refuse = (f, motif) => assert.throws(f, (e) => motif.test(e.message), String(motif));

let n = 0;
function garde(outil, entree, { routine = false } = {}) {
  if (routine) { process.env.BRAIN_OS_AUTOMATIQUE = '1'; process.env.BRAIN_OS_CANAL = 'routine'; }
  try {
    const r = controle({ hook_event_name: 'PreToolUse', cwd: BRAIN, tool_name: outil, tool_input: entree, tool_use_id: `t${++n}` });
    return r ? { decision: r.hookSpecificOutput.permissionDecision, raison: r.hookSpecificOutput.permissionDecisionReason } : { decision: 'rien' };
  } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; delete process.env.BRAIN_OS_CANAL; }
}
const fin = (id) => controle({ hook_event_name: 'PostToolUse', cwd: BRAIN, tool_name: 'mcp__Gmail__send_message', tool_input: {}, tool_use_id: id });
const MAIL = { to: 'ana@acme.fr', subject: 'Lancement', body: 'Bonjour Ana' };

test('file : seules les actions qui sortent y vont, sans doublon, sans paramètres énormes', () => {
  refuse(() => ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__search_threads', entree: { query: 'x' } }), /ne demande pas d'accord/);
  refuse(() => ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__create_draft', entree: { to: 'a@b.fr' } }), /ne demande pas d'accord/);
  refuse(() => ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { body: 'x'.repeat(70000) } }), /64 Ko/);
  refuse(() => ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: [1] }), /objet JSON/);
  const a = ac.mettreEnFile(BRAIN, { outil: 'mcp__Slack__slack_send_message', entree: { channel: 'general', text: 'Salut' }, pourquoi: 'annonce' });
  assert.equal(a.statut, 'en-attente');
  assert.equal(a.action, 'envoyer');
  assert.equal(a.cible, 'general');
  assert.equal(ac.mettreEnFile(BRAIN, { outil: 'mcp__Slack__slack_send_message', entree: { text: 'Salut', channel: 'general' } }).deja, true, 'mêmes paramètres, même dans un autre ordre');
  assert.equal(ac.listerAccords(BRAIN, { statut: 'en-attente' }).length, 1);
  assert.equal(ac.apercu(a).empreinte, undefined);
  assert.match(ac.apercu(a).apercu, /Salut/);
  ac.repondreAccord(BRAIN, a.id, { oui: false, note: 'pas maintenant' });
  refuse(() => ac.repondreAccord(BRAIN, a.id, { oui: true }), /n'attend plus/);
});

test('routine : l\'envoi refusé est rangé dans la file ; un oui le laisse passer une seule fois', () => {
  const avant = garde('mcp__Gmail__send_message', MAIL, { routine: true });
  assert.equal(avant.decision, 'deny');
  const [a] = ac.listerAccords(BRAIN, { statut: 'en-attente' });
  assert.match(avant.raison, new RegExp(`file de ses accords \\(${a.id}\\)`));
  assert.equal(a.origine, 'routine');
  assert.equal(a.cible, 'ana@acme.fr');
  assert.equal(garde('mcp__Gmail__send_message', MAIL, { routine: true }).decision, 'deny');
  assert.equal(ac.listerAccords(BRAIN, { statut: 'en-attente' }).length, 1, 'une seule demande, même tentée deux fois');

  // Personne ne répond à sa place.
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => ac.repondreAccord(BRAIN, a.id, { oui: true }), /Seule la personne/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  refuse(() => ac.repondreAccord(BRAIN, a.id, {}), /oui ou non/);
  ac.repondreAccord(BRAIN, a.id, { oui: true });

  assert.equal(garde('mcp__Gmail__send_message', { ...MAIL, body: 'Bonjour Ana !' }, { routine: true }).decision, 'deny', 'd\'autres paramètres : pas couverts');
  const passe = garde('mcp__Gmail__send_message', MAIL, { routine: true });
  assert.equal(passe.decision, 'allow');
  assert.match(passe.raison, new RegExp(a.id));
  assert.equal(ac.lireAccord(BRAIN, a.id).statut, 'utilise');
  fin(`t${n}`);
  const journal = lireActions(BRAIN, { jours: 1 }).find((x) => x.par === `accord ${a.id}`);
  assert.equal(journal.statut, 'fait');
  // Le oui est consommé : un nouvel essai est refusé, et n'est pas redemandé (déjà parti aujourd'hui).
  assert.equal(garde('mcp__Gmail__send_message', MAIL, { routine: true }).decision, 'deny');
  assert.equal(ac.listerAccords(BRAIN, { statut: 'en-attente' }).filter((x) => x.empreinte === a.empreinte).length, 0);
});

test('session : un oui de la file évite de redemander ; un paiement redemande toujours', () => {
  const mail = { to: 'bob@acme.fr', subject: 'Devis' };
  const a = ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: mail, pourquoi: 'devis', origine: 'session' });
  assert.equal(garde('mcp__Gmail__send_message', mail).decision, 'ask', 'sans réponse : on demande comme d\'habitude');
  ac.repondreAccord(BRAIN, a.id, { oui: true });
  assert.equal(garde('mcp__Gmail__send_message', mail).decision, 'allow');

  const paiement = { amount: 12, currency: 'eur', to: 'fournisseur' };
  const p = ac.mettreEnFile(BRAIN, { outil: 'mcp__stripe__create_payment', entree: paiement, pourquoi: 'abonnement' });
  assert.equal(p.action, 'payer');
  ac.repondreAccord(BRAIN, p.id, { oui: true });
  const seul = garde('mcp__stripe__create_payment', paiement, { routine: true });
  assert.equal(seul.decision, 'deny');
  assert.match(seul.raison, /ne part jamais sans toi/);
  const la = garde('mcp__stripe__create_payment', paiement);
  assert.equal(la.decision, 'ask');
  assert.match(la.raison, /Confirme une dernière fois/);
});

test('les délais : 7 jours sans réponse, 48 heures pour servir un oui', () => {
  const x = ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { to: 'vieux@acme.fr' } });
  const y = ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { to: 'tard@acme.fr' } });
  ac.repondreAccord(BRAIN, y.id, { oui: true });
  const f = path.join(BRAIN, ac.FICHIER_ACCORDS);
  const donnees = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const a of donnees.accords) {
    if (a.id === x.id) a.cree = new Date(Date.now() - 8 * 86400000).toISOString();
    if (a.id === y.id) a.decide = new Date(Date.now() - 49 * 3600000).toISOString();
  }
  fs.writeFileSync(f, JSON.stringify(donnees));
  assert.equal(ac.lireAccord(BRAIN, x.id).statut, 'expire');
  assert.equal(ac.lireAccord(BRAIN, y.id).statut, 'expire');
  assert.equal(garde('mcp__Gmail__send_message', { to: 'tard@acme.fr' }, { routine: true }).decision, 'deny');
});

test('personne ne répond à sa place : le fichier et la commande sont protégés', () => {
  assert.equal(garde('Write', { file_path: path.join(BRAIN, '04_espace-de-travail/accords.json'), content: '{}' }).decision, 'deny');
  assert.equal(garde('Bash', { command: 'node 00_systeme/moteur/brain.mjs accords repondre a-0001 --oui' }).decision, 'ask');
  assert.equal(garde('Bash', { command: 'node 00_systeme/moteur/brain.mjs accords repondre a-0001 --oui' }, { routine: true }).decision, 'deny');
  assert.equal(garde('Bash', { command: 'curl -X POST http://127.0.0.1:4173/api/accords/repondre -d "{}"' }, { routine: true }).decision, 'deny');
  assert.equal(garde('Bash', { command: 'cat 04_espace-de-travail/accords.json' }).decision, 'rien', 'lire la file reste libre');
  // L'interface : la personne a cliqué, même si l'interface a été lancée par une routine.
  const z = ac.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { to: 'zoe@acme.fr' } });
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { assert.equal(ac.repondreAccord(BRAIN, z.id, { oui: false, parLaPersonne: true }).statut, 'refuse'); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
});

test('agents : proposer une action par le serveur MCP, la mission et le rapport la montrent, la pastille la compte', () => {
  const etat = {};
  let k = 0;
  const outil = (name, args) => {
    const r = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: ++k, method: 'tools/call', params: { name, arguments: args } }, etat).result;
    return r.isError ? { erreur: r.content[0].text } : JSON.parse(r.content[0].text);
  };
  mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { clientInfo: { name: 'Agent Lancement' } } }, etat);
  const m = path.basename(outil('creer_mission', { agent: 'lancement', titre: 'Campagne', demande: 'Prépare et envoie' }).mission);
  mi.planifier(BRAIN, m, { etapes: [{ titre: 'Écrire l\'email' }], critere: 'email prêt' });
  assert.match(outil('proposer_action', { outil: 'mcp__Gmail__search_threads', parametres: {}, pourquoi: 'x' }).erreur, /ne demande pas d'accord/);
  const p = outil('proposer_action', { outil: 'mcp__Gmail__send_message', parametres: { to: 'lea@acme.fr', subject: 'Lancement' }, pourquoi: 'Annoncer le lancement à Léa', mission: m });
  assert.equal(p.statut, 'en-attente');
  assert.equal(p.origine, 'mcp:agent-lancement');
  assert.equal(p.empreinte, undefined, 'l\'empreinte ne sort pas');
  assert.ok(outil('lister_accords', { statut: 'en-attente' }).some((a) => a.id === p.id));
  assert.equal(outil('lister_accords', { mission: m }).length, 1);
  assert.match(lireMission(BRAIN, m).texte, new RegExp(`Action proposée, en attente de ton accord \\(${p.id}\\) : envoyer → lea@acme.fr`));
  const r = mi.rapport(BRAIN, m);
  assert.deepEqual(r.accords_en_attente.map((a) => a.id), [p.id]);
  const c = mi.cloturer(BRAIN, m, { resultat: 'Email prêt, en attente de ton oui.', abandonnee: true });
  assert.match(lireMission(BRAIN, m).texte, new RegExp(`- Ton accord pour envoyer → lea@acme.fr \\(${p.id}, page Confiance\\) : Annoncer le lancement à Léa`));
  assert.equal(c.statut, 'abandonnee');
  const pastille = comptesPastilles(BRAIN).espaces.find((e) => e.id === 'confiance');
  assert.ok(pastille.n >= 1);
  assert.match(pastille.texte, /à approuver ou à vérifier/);
});

test('la file reste sur l\'ordinateur : jamais envoyée sur GitHub', async () => {
  const { protegerGit } = await charger('coffre.mjs');
  protegerGit(BRAIN);
  const lignes = fs.readFileSync(path.join(BRAIN, '.gitignore'), 'utf8').split(/\r?\n/);
  assert.ok(lignes.includes('/04_espace-de-travail/accords.json'));
  assert.equal(lignes.filter((l) => l === '/04_espace-de-travail/accords.json').length, 1, 'une seule fois');
  protegerGit(BRAIN);
  assert.equal(fs.readFileSync(path.join(BRAIN, '.gitignore'), 'utf8').split(/\r?\n/).filter((l) => l === '/04_espace-de-travail/accords.json').length, 1, 'pas de doublon au deuxième passage');
});
