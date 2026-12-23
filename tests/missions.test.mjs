// Tests des missions de bout en bout : le plan, les étapes suivies, la vérification, le rapport final, par le moteur et
// par le serveur MCP du Brain.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-missions-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine, creerCasquette } = await charger('squelette.mjs');
const { creerAgent, creerMission, lireMission } = await charger('agents.mjs');
const mi = await charger('missions.mjs');
const mcp = await charger('mcp.mjs');

installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Acme' });
try { creerCasquette(BRAIN, { domaine: 'entreprise-acme', id: 'marketing' }); } catch { /* déjà créée avec le domaine */ }
creerAgent(BRAIN, { nom: 'lancement', casquette: 'marketing', domaine: 'entreprise-acme', role: 'Prépare une campagne de lancement' });
const refuse = (f, motif) => assert.throws(f, (e) => motif.test(e.message), String(motif));
const nouvelle = (titre) => path.basename(creerMission(BRAIN, { agent: 'lancement', titre }).mission);
const ETAPES = [
  { titre: 'Identifier 10 prospects', outil: 'clay', verification: '10 lignes avec un site' },
  { titre: 'Écrire les emails', outil: 'ma-voix', verification: 'un email par prospect' },
  { titre: 'Mettre à jour le CRM', outil: 'hubspot' },
];

test('plan : posé, recopié dans mission.md, refusé s\'il est mal formé', () => {
  const m = nouvelle('Campagne de lancement');
  refuse(() => mi.planifier(BRAIN, m, { etapes: [] }), /liste d'étapes/);
  refuse(() => mi.planifier(BRAIN, m, { etapes: [{ outil: 'x' }] }), /titre de l'étape e1/);
  refuse(() => mi.planifier(BRAIN, m, { etapes: Array.from({ length: 21 }, (_, i) => ({ titre: `t${i}` })) }), /20 étapes au plus/);
  const p = mi.planifier(BRAIN, m, { etapes: ETAPES, critere: '10 prospects contactables et le CRM à jour' });
  assert.deepEqual(p.etapes.map((e) => e.id), ['e1', 'e2', 'e3']);
  assert.ok(p.etapes.every((e) => e.statut === 'a-faire'));
  const texte = lireMission(BRAIN, m).texte;
  assert.match(texte, /^progression: 0\/3$/m);
  assert.match(texte, /## Plan\nRéussi quand : 10 prospects contactables et le CRM à jour/);
  assert.match(texte, /- \[ \] \*\*e1\*\* Identifier 10 prospects — à faire\n {2}outil : clay · vérifier : 10 lignes avec un site/);
  assert.ok(texte.indexOf('## Plan') < texte.indexOf('## Le travail'), 'le plan vient avant le travail');
  // Un plan pas commencé peut être remplacé ; une seule section Plan reste.
  mi.planifier(BRAIN, m, { etapes: ETAPES.slice(0, 2), critere: 'x' });
  mi.planifier(BRAIN, m, { etapes: ETAPES, critere: '10 prospects contactables et le CRM à jour' });
  assert.equal(lireMission(BRAIN, m).texte.split('## Plan').length, 2);
});

test('une mission de bout en bout : étapes, coût, vérification, rapport, clôture', () => {
  const m = nouvelle('Lancement printemps');
  mi.planifier(BRAIN, m, { etapes: ETAPES, critere: 'emails prêts et CRM à jour' });
  refuse(() => mi.avancerEtape(BRAIN, m, 'e9', { statut: 'fait', resultat: 'x' }), /Étape inconnue/);
  refuse(() => mi.avancerEtape(BRAIN, m, 'e1', { statut: 'fait' }), /Il manque le résultat/);
  refuse(() => mi.avancerEtape(BRAIN, m, 'e1', { statut: 'fini', resultat: 'x' }), /Statut d'étape/);
  refuse(() => mi.avancerEtape(BRAIN, m, 'e1', { statut: 'fait', resultat: 'x', cout: -1 }), /coût/);
  mi.avancerEtape(BRAIN, m, 'e1', { statut: 'en-cours' });
  mi.avancerEtape(BRAIN, m, 'e1', { statut: 'fait', resultat: '10 prospects dans prospects.csv', cout: 0.2 });
  refuse(() => mi.avancerEtape(BRAIN, m, 'e1', { statut: 'echec', resultat: 'x' }), /ne bouge plus/);
  refuse(() => mi.verifier(BRAIN, m, { etape: 'e2', ok: true, preuve: 'vu' }), /n'est pas faite/);
  refuse(() => mi.verifier(BRAIN, m, { etape: 'e1', ok: true }), /Il manque la preuve/);
  refuse(() => mi.verifier(BRAIN, m, { etape: 'e1', preuve: 'vu' }), /ok vrai ou faux/);
  mi.verifier(BRAIN, m, { etape: 'e1', ok: true, preuve: '10 lignes, chacune avec un site' });
  mi.avancerEtape(BRAIN, m, 'e2', { statut: 'fait', resultat: '10 emails', cout: 0.1 });
  // Une vérification ratée remet l'étape en échec ; elle peut repartir.
  assert.equal(mi.verifier(BRAIN, m, { etape: 'e2', ok: false, preuve: 'deux emails sans prénom' }).etape.statut, 'echec');
  mi.avancerEtape(BRAIN, m, 'e2', { statut: 'fait', resultat: '10 emails corrigés', cout: 0.05 });
  mi.verifier(BRAIN, m, { etape: 'e2', ok: true, preuve: 'les 10 ont un prénom' });
  refuse(() => mi.verifier(BRAIN, m, { ok: true, preuve: 'tout' }), /pas finies \(e3\)/);
  refuse(() => mi.cloturer(BRAIN, m, { resultat: 'fini' }), /Pas terminée : e3 \(à faire\)/);
  mi.avancerEtape(BRAIN, m, 'e3', { statut: 'saute', resultat: 'pas de CRM connecté' });
  refuse(() => mi.cloturer(BRAIN, m, { resultat: 'fini' }), /pas été vérifié/);
  mi.verifier(BRAIN, m, { ok: true, preuve: 'emails relus, prospects joignables' });
  // Un changement du plan remet la vérification finale à zéro.
  mi.ajouterEtape(BRAIN, m, { titre: 'Programmer les publications', outil: 'treg' });
  assert.equal(mi.lirePlan(BRAIN, m).verification_finale, null);
  mi.avancerEtape(BRAIN, m, 'e4', { statut: 'saute', resultat: 'reporté à la semaine prochaine' });
  mi.verifier(BRAIN, m, { ok: true, preuve: 'emails relus, prospects joignables' });

  const avant = mi.rapport(BRAIN, m);
  assert.deepEqual(avant.fait.map((e) => e.id), ['e1', 'e2']);
  assert.deepEqual(avant.pas_fait.map((e) => [e.id, e.statut]), [['e3', 'saute'], ['e4', 'saute']]);
  assert.equal(avant.cout.etapes, 0.35);

  const fin = mi.cloturer(BRAIN, m, { resultat: 'Campagne prête.', decisions: 'Envoyer les emails mardi ?|Relier le CRM ?', cout: 0.15 });
  assert.equal(fin.statut, 'terminee');
  assert.deepEqual(fin.rapport.a_decider, ['Envoyer les emails mardi ?', 'Relier le CRM ?']);
  assert.equal(fin.rapport.cout.total, 0.5);
  const texte = lireMission(BRAIN, m).texte;
  assert.match(texte, /^cout: 0\.5$/m);
  assert.match(texte, /^progression: 4\/4$/m);
  assert.match(texte, /\*\*Fait\*\*\n- e1 Identifier 10 prospects : 10 prospects dans prospects.csv \(vérifié\)/);
  assert.match(texte, /\*\*Pas fait\*\*\n- e3 Mettre à jour le CRM — sautée : pas de CRM connecté/);
  assert.match(texte, /\*\*À décider par toi\*\*\n- Envoyer les emails mardi \?\n- Relier le CRM \?/);
  assert.match(texte, /\*\*Coût\*\* : 0\.5 €/);
  assert.match(texte, /## Avancement[\s\S]*e2 en échec|Vérification de e2 ratée/);
  refuse(() => mi.avancerEtape(BRAIN, m, 'e1', { statut: 'fait', resultat: 'x' }), /close/);
  refuse(() => mi.planifier(BRAIN, m, { etapes: ETAPES }), /close/);
});

test('abandonner une mission : le rapport dit ce qui manque ; une mission sans plan se clôt comme avant', () => {
  const m = nouvelle('Essai abandonné');
  mi.planifier(BRAIN, m, { etapes: ETAPES, critere: 'x' });
  mi.avancerEtape(BRAIN, m, 'e1', { statut: 'echec', resultat: 'outil Clay pas connecté', cout: 0.01 });
  const r = mi.cloturer(BRAIN, m, { resultat: 'Bloqué', abandonnee: true, decisions: ['Connecter Clay ?'] });
  assert.equal(r.statut, 'abandonnee');
  assert.equal(r.rapport.pas_fait.length, 3);
  assert.match(lireMission(BRAIN, m).texte, /Vérification\*\* : pas faite/);

  const s = nouvelle('Sans plan');
  const sp = mi.cloturer(BRAIN, s, { resultat: 'Fait à la main', cout: 0.12 });
  assert.equal(sp.statut, 'terminee');
  assert.match(lireMission(BRAIN, s).texte, /Mission sans plan/);
});

test('mission par le serveur MCP : planifier, avancer, vérifier, rapport, terminer', () => {
  const etat = {};
  let n = 0;
  const outil = (name, args) => {
    const r = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: ++n, method: 'tools/call', params: { name, arguments: args } }, etat).result;
    return r.isError ? { erreur: r.content[0].text } : JSON.parse(r.content[0].text);
  };
  mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { clientInfo: { name: 'Agent Lancement' } } }, etat);
  const noms = mcp.traiter(BRAIN, { jsonrpc: '2.0', id: 99, method: 'tools/list' }, etat).result.tools.map((t) => t.name);
  for (const t of ['planifier_mission', 'ajouter_etape', 'avancer_etape', 'verifier_mission', 'rapport_mission', 'terminer_mission']) assert.ok(noms.includes(t), t);
  const m = path.basename(outil('creer_mission', { agent: 'lancement', titre: 'Par MCP', demande: 'Prépare ma campagne' }).mission);
  assert.equal(outil('planifier_mission', { mission: m, critere: 'prêt', etapes: [{ titre: 'Un' }, { titre: 'Deux' }] }).etapes.length, 2);
  outil('avancer_etape', { mission: m, etape: 'e1', statut: 'fait', resultat: 'ok', cout: 0.02 });
  outil('verifier_mission', { mission: m, etape: 'e1', ok: true, preuve: 'relu' });
  assert.match(outil('terminer_mission', { mission: m, resultat: 'fini' }).erreur, /Pas terminée : e2/);
  outil('avancer_etape', { mission: m, etape: 'e2', statut: 'fait', resultat: 'ok' });
  outil('verifier_mission', { mission: m, ok: true, preuve: 'tout relu' });
  assert.equal(outil('rapport_mission', { mission: m }).fait.length, 2);
  assert.equal(outil('lire_mission', { mission: m }).plan.resume.finies, 2);
  const fin = outil('terminer_mission', { mission: m, resultat: 'Prêt.', decisions: ['Lancer lundi ?'] });
  assert.equal(fin.statut, 'terminee');
  assert.equal(fin.rapport.cout.total, 0.02);
  assert.match(lireMission(BRAIN, m).texte, /· agent-lancement · e1 faite : ok \(0\.02 €\)/);
});

test('mission par la ligne de commande', () => {
  const moteur = (...args) => spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...args, '--brain', BRAIN], { encoding: 'utf8' });
  const m = path.basename(JSON.parse(moteur('mission', 'creer', '--agent', 'lancement', '--titre', 'En ligne').stdout).mission);
  const f = path.join(TMP, 'etapes.json');
  fs.writeFileSync(f, JSON.stringify([{ titre: 'Seule étape', verification: 'relire' }]));
  assert.equal(moteur('mission', 'plan', '--mission', m, '--etapes', `@${f}`, '--critere', 'relu').status, 0);
  assert.equal(moteur('mission', 'etape', '--mission', m, '--etape', 'e1', '--statut', 'fait', '--resultat', 'fait', '--cout', '0.03').status, 0);
  assert.match(moteur('mission', 'verifier', '--mission', m, '--ok', 'peut-etre', '--preuve', 'x').stderr, /ok vrai ou faux/);
  assert.equal(moteur('mission', 'verifier', '--mission', m, '--ok', 'oui', '--preuve', 'relu').status, 0);
  const fin = JSON.parse(moteur('mission', 'terminer', '--mission', m, '--decisions', 'Publier ?').stdout);
  assert.equal(fin.statut, 'terminee');
  assert.deepEqual(fin.rapport.a_decider, ['Publier ?']);
});
