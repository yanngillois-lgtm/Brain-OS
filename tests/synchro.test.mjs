// Tests de la synchro de tout le Brain (bouton « Synchroniser », commande « brain synchro ») : chaque élément isolé,
// un état par élément, jamais deux synchros à la fois, aucun secret rendu, rien d'envoyé. Sans réseau. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-synchro-'));
const BRAIN = path.join(TMP, 'Mon Brain');
const PRIVE = path.join(TMP, 'prive');
process.env.BRAIN_OS_PRIVE = PRIVE;
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const Y = await charger('synchro.mjs');
const A = await charger('alertes.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

// Les éléments qui iraient sur le réseau (GitHub, dépôt des mises à jour) sont remplacés.
const horsReseau = { maj: async () => ({ statut: 'ok', detail: 'À jour.' }), sauvegarde: async () => ({ statut: 'ok', detail: 'Rien de nouveau.' }) };

test('synchro : tous les éléments, dans l\'ordre, un état chacun ; un échec n\'arrête pas les autres', async () => {
  const vus = [];
  const r = await Y.synchroniserBrain(BRAIN, {
    remplacer: { ...horsReseau, agenda: async () => { throw new Error('Google ne répond pas'); } },
    surEtape: (x) => { if (x.statut !== 'en-cours') vus.push(x.id); },
  });
  assert.deepEqual(r.elements.map((x) => x.id), Y.ELEMENTS.map((x) => x.id));
  assert.deepEqual(vus, Y.ELEMENTS.map((x) => x.id));
  const parId = Object.fromEntries(r.elements.map((x) => [x.id, x]));
  assert.equal(parId.agenda.statut, 'echec');
  assert.match(parId.agenda.raison, /Google ne répond pas/);
  // Ce qui vient après l'échec a tourné quand même.
  assert.equal(parId.registre.statut, 'ok');
  assert.equal(parId.alertes.statut, 'ok');
  // Sans compte relié : ignoré, avec la raison.
  assert.equal(parId.mails.statut, 'ignore');
  assert.ok(parId.mails.raison);
  // L'IA payante n'est jamais lancée sans le demander.
  assert.equal(parId.analyse.statut, 'ignore');
  assert.match(parId.analyse.raison, /IA/);
  assert.equal(r.bilan.ok + r.bilan.echec + r.bilan.ignore, Y.ELEMENTS.length);
  assert.equal(r.bilan.echec, 1);
  // Le résultat est gardé pour le bouton (heure de la dernière synchro).
  const d = Y.derniereSynchro(BRAIN);
  assert.equal(d.en_cours, false);
  assert.equal(d.derniere.fin, r.fin);
  assert.equal(d.elements.length, Y.ELEMENTS.length);
});

test('synchro : --seulement ne lance que ce qui est demandé', async () => {
  let lance = 0;
  const r = await Y.synchroniserBrain(BRAIN, { seulement: ['registre'], remplacer: { ...horsReseau, agenda: async () => { lance += 1; return { statut: 'ok' }; } } });
  assert.equal(lance, 0);
  assert.equal(r.elements.find((x) => x.id === 'registre').statut, 'ok');
  assert.equal(r.bilan.ok, 1);
});

test('synchro : jamais deux à la fois (anti double-clic)', async () => {
  let liberer;
  const bloque = new Promise((ok) => { liberer = ok; });
  const premiere = Y.synchroniserBrain(BRAIN, { remplacer: { ...horsReseau, connexions: async () => { await bloque; return { statut: 'ok', detail: '' }; } } });
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(Y.synchroEnCours(BRAIN), true);
  const seconde = await Y.synchroniserBrain(BRAIN, { remplacer: horsReseau });
  assert.equal(seconde.deja, true);
  liberer();
  const r = await premiere;
  assert.ok(r.elements);
  assert.equal(Y.synchroEnCours(BRAIN), false);
  // Le verrou n'est pas dans le Brain : la sauvegarde git ne l'emporte pas.
  assert.equal(fs.readdirSync(path.join(BRAIN, '04_espace-de-travail')).some((f) => /synchro/.test(f)), false);
});

test('synchro : aucun secret dans les raisons rendues', async () => {
  const jeton = 'ghp_' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
  const r = await Y.synchroniserBrain(BRAIN, { seulement: ['agenda'], remplacer: { agenda: async () => { throw new Error(`refusé : token=${jeton} sur https://moi:${jeton}@github.com/x.git, Bearer ya29.a0AfH6SMBabcdefghijklmnopqrstu.vwxyz123456`); } } });
  const texte = JSON.stringify(r);
  assert.equal(texte.includes(jeton), false);
  assert.equal(texte.includes('ya29.a0AfH6SMB'), false);
  assert.match(texte, /•••/);
  // Une adresse e-mail ou une phrase ordinaire restent lisibles.
  assert.equal(Y.masquer('Le compte Google yann@exemple.fr est à relier de nouveau'), 'Le compte Google yann@exemple.fr est à relier de nouveau');
});

test('alertes : la synchro calcule sans rien envoyer sur Telegram', async () => {
  fs.mkdirSync(PRIVE, { recursive: true });
  fs.writeFileSync(path.join(PRIVE, 'telegram.json'), JSON.stringify({ jeton: 'faux', discussion: '1' }));
  const avant = new Date(Date.now() - 60000);
  const quand = `${avant.toLocaleDateString('sv-SE')} ${avant.toTimeString().slice(0, 5)}`;
  A.ajouterRappel(BRAIN, { texte: 'Appeler le comptable', quand, canaux: ['cloche', 'telegram'] });
  const envoyes = [];
  // Hors heures calmes, pour que l'envoi aurait lieu sans « sansEnvoi ».
  const midi = new Date(); midi.setHours(12, 0, 0, 0);
  const maintenant = midi > avant ? midi : new Date();
  const r = await A.evaluer(BRAIN, { maintenant, sansEnvoi: true, envoyerTelegram: async (t) => { envoyes.push(t); } });
  assert.equal(envoyes.length, 0);
  assert.equal(r.envoyees, 0);
  const rappel = r.nouvelles.find((x) => /comptable/.test(x.titre + x.texte));
  if (rappel) assert.equal(rappel.telegram, 'attente');
});
