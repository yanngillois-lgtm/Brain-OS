// Jarvis pilote le serveur de webinaire (pack Webinaire). Un vrai serveur de webinaire tourne sur 127.0.0.1, sur un dossier jetable.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-webinaires-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
process.env.BRAIN_WEBINAIRE_DONNEES = path.join(TMP, 'serveur');
const charger = (f) => import(pathToFileURL(path.join(MOTEUR, f)).href);

const d = await charger('webinaire/donnees.mjs');
const { demarrer } = await charger('webinaire/serveur.mjs');
const W = await charger('lib/webinaires.mjs');
const C = await charger('lib/contacts.mjs');
const cle = d.creerCle();
const serveur = await demarrer({ port: 0, rappels: false });
const adresse = `http://127.0.0.1:${serveur.address().port}`;
const cli = (...a) => spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...a], { encoding: 'utf8', env: { ...process.env } });
// La commande parle au serveur d'essai, qui vit dans ce même programme : elle est donc lancée sans bloquer.
const cliLibre = (...a) => new Promise((ok) => { const p = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...a], { env: { ...process.env } }); let stdout = ''; let stderr = ''; p.stdout.on('data', (x) => { stdout += x; }); p.stderr.on('data', (x) => { stderr += x; }); p.on('close', (status) => ok({ status, stdout, stderr })); });
test.before(() => { const r = cli('installer', BRAIN, '--prenom', 'Camille', '--assistant', 'Jarvis', '--entreprise', 'Jardin Essai', '--sans-git'); assert.equal(r.status, 0, r.stderr); });
test.after(() => { serveur.close(); fs.rmSync(TMP, { recursive: true, force: true }); });
const demain = new Date(Date.now() + 864e5).toISOString();

test('relier le serveur : la clé est vérifiée, gardée hors du Brain, et jamais rendue', async () => {
  assert.deepEqual(W.lienWebinaire(), { relie: false, adresse: '', relie_le: '' });
  assert.deepEqual((await W.etatWebinaires()).webinaires, []);
  await assert.rejects(W.relierWebinaire('ftp://exemple.fr', cle), /doit ressembler/);
  await assert.rejects(W.relierWebinaire(adresse, 'wbn_mauvaise-cle-mauvaise-cle-xx'), /refuse la clé/);
  assert.equal(W.lienWebinaire().relie, false, 'une clé refusée n\'est pas gardée');
  const r = await W.relierWebinaire(`${adresse}/`, cle);
  assert.equal(r.relie, true); assert.equal(r.adresse, adresse);
  assert.equal(JSON.stringify(W.lienWebinaire()).includes(cle), false);
  assert.ok(fs.existsSync(path.join(TMP, 'prive', 'webinaire.json')));
  const dansLeBrain = spawnSync('grep', ['-rl', cle, BRAIN], { encoding: 'utf8' }).stdout.trim();
  assert.equal(dansLeBrain, '', 'la clé n\'est écrite nulle part dans le Brain');
});

test('créer, piloter la régie, lire les inscrits, puis les verser dans les contacts', async () => {
  const { webinaire } = await W.creerWebinaire({ titre: 'Mon premier webinaire', debut: demain, video: 'abcdefghijk', animateur: 'Camille', offre: { url: 'https://exemple.fr/offre' } });
  const slug = webinaire.slug;
  const lea = d.inscrire(slug, { prenom: 'Léa', nom: 'Durand', email: 'lea@exemple.fr', accord: true });
  d.inscrire(slug, { prenom: 'Paul', email: 'paul@exemple.fr', accord: true });
  const stop = d.inscrire(slug, { prenom: 'Zoé', email: 'zoe@exemple.fr', accord: true }); d.desinscrire(slug, stop.jeton);
  assert.equal((await W.regieWebinaire(slug, 'demarrer')).etat.phase, 'direct');
  await fetch(`${adresse}/api/w/${slug}/salle`, { headers: { 'x-jeton': lea.jeton } });
  await W.regieWebinaire(slug, 'message', { texte: 'Bienvenue' });
  const direct = await W.directWebinaire(slug, 0);
  assert.equal(direct.webinaire.presents, 1); assert.deepEqual(direct.messages.map((m) => m.texte), ['Bienvenue']);
  const e = await W.etatWebinaires();
  assert.equal(e.webinaires[0].bilan.inscrits, 3); assert.equal(e.erreur, undefined);
  await assert.rejects(W.regieWebinaire(slug, 'inconnue'), /Commande de régie inconnue/);

  const v = await W.verserInscrits(BRAIN, slug, {});
  assert.deepEqual(v, { ajoutes: 2, deja: 0, ecartes: 1 }, 'une personne désinscrite n\'est pas versée');
  const contacts = C.listerContacts(BRAIN, {});
  const fiche = contacts.find((c) => c.email === 'lea@exemple.fr');
  assert.equal(fiche.nom, 'Léa Durand'); assert.match(fiche.note, /Webinaire « Mon premier webinaire » · présent/);
  assert.deepEqual(await W.verserInscrits(BRAIN, slug, {}), { ajoutes: 0, deja: 2, ecartes: 1 }, 'pas de doublon au deuxième versement');
  assert.deepEqual(await W.verserInscrits(BRAIN, slug, { presentsSeulement: true }), { ajoutes: 0, deja: 1, ecartes: 2 });

  const etat = await cliLibre('webinaire', 'etat', '--brain', BRAIN);
  assert.equal(etat.status, 0, etat.stderr); assert.equal(JSON.parse(etat.stdout).webinaires[0].titre, 'Mon premier webinaire'); assert.equal(etat.stdout.includes(cle), false);
});

test('rien ne part tout seul : une routine ne met rien en ligne et ne pilote pas la régie', async () => {
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try {
    await assert.rejects(W.creerWebinaire({ titre: 'Automatique', debut: demain }), /seulement quand tu es là/);
    await assert.rejects(W.regieWebinaire('mon-premier-webinaire', 'offre', { visible: true }), /seulement quand tu es là/);
    await assert.rejects(W.verserInscrits(BRAIN, 'mon-premier-webinaire', {}), /seulement quand tu es là/);
    await assert.rejects(W.relierWebinaire(adresse, cle), /seulement quand tu es là/);
    assert.equal((await W.etatWebinaires()).webinaires.length, 1, 'lire reste permis');
  } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
});

test('un serveur éteint ne casse pas la page, et délier oublie la clé', async () => {
  await new Promise((ok) => serveur.close(ok));
  const e = await W.etatWebinaires();
  assert.equal(e.lien.relie, true); assert.match(e.erreur, /ne répond pas/); assert.deepEqual(e.webinaires, []);
  assert.deepEqual(W.delierWebinaire(), { relie: false });
  assert.equal(fs.existsSync(path.join(TMP, 'prive', 'webinaire.json')), false);
});
