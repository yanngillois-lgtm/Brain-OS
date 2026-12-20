// Tests du lancement automatique de l'interface. Lancer : node --test tests/
// Un faux planificateur répond à la place du système : aucune tâche n'est créée sur l'ordinateur.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-demarrage-'));
const PRIVE = path.join(TMP, 'privé');
const BRAIN = path.join(TMP, 'Mon Brain d\'été'); // un espace, une apostrophe et un accent : les vrais dossiers en ont
const ENV = { BRAIN_OS_PRIVE: PRIVE, BRAIN_OS_PLANIFICATEUR: path.join(RACINE, 'tests/faux-planificateur.mjs'), BRAIN_OS_AUTOMATIQUE: '', BRAIN_OS_CLAUDE: 'node -e 0' };
Object.assign(process.env, ENV);
const JOURNAL = path.join(PRIVE, 'faux-planificateur', 'journal.txt');
const journal = () => (fs.existsSync(JOURNAL) ? fs.readFileSync(JOURNAL, 'utf8') : '');
const utf16 = (f) => { const b = fs.readFileSync(f); assert.deepEqual([b[0], b[1]], [0xff, 0xfe], `${path.basename(f)} doit être en UTF-16 (Windows lit ainsi les accents)`); return b.subarray(2).toString('utf16le'); };

function brain(args, env = {}) {
  const r = spawnSync(process.execPath, [MOTEUR, ...args, '--brain', BRAIN], { cwd: TMP, encoding: 'utf8', env: { ...process.env, ...ENV, ...env } });
  let json = null; try { json = JSON.parse(r.stdout); } catch { /* texte */ }
  return { code: r.status, sortie: r.stdout, erreur: r.stderr, json };
}
const lireEtat = () => JSON.parse(fs.readFileSync(path.join(BRAIN, '00_systeme/etat.json'), 'utf8'));

spawnSync(process.execPath, [MOTEUR, 'installer', BRAIN], { cwd: TMP, encoding: 'utf8', env: { ...process.env, ...ENV } });
const LOCAL = path.join(BRAIN, '00_systeme/moteur/brain.mjs');
const d = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/lib/demarrage.mjs')).href);
const { check } = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/lib/check.mjs')).href);
const constatsInterface = () => check(BRAIN, { rapide: true }).constats.filter((k) => k.categorie === 'interface');

test('Windows : une tâche à l\'ouverture de session, sans fenêtre, en priorité normale, qui vise le moteur du Brain', () => {
  const win = { plateforme: 'win32', node: 'C:\\Program Files\\nodejs\\node.exe' };
  assert.equal(d.etatDemarrage(BRAIN, win).actif, false);
  const r = d.installer(BRAIN, { port: 4173 }, win);
  assert.equal(r.installe, true, JSON.stringify(r.resultats));
  const vbs = utf16(path.join(PRIVE, 'lancer-interface.vbs'));
  assert.ok(vbs.includes(LOCAL), 'le lanceur vise le moteur rangé dans le Brain : une mise à jour le remplace sur place');
  assert.match(vbs, /demarrage lancer --brain ""[^"]*Mon Brain d'été"" --port 4173 --session/);
  assert.match(vbs, /, 0, False/, 'fenêtre cachée, sans attendre');
  assert.match(vbs, /If Not f\.FileExists\(n\) Then n = "node"/, 'si Node a changé de place, on prend celui du système');
  assert.ok(vbs.includes(`("BRAIN_OS_PRIVE") = "${PRIVE}"`), 'un dossier privé choisi à la main reste le même au démarrage');
  const xml = utf16(path.join(PRIVE, 'tache-interface.xml'));
  assert.match(xml, /<LogonTrigger><Enabled>true<\/Enabled><UserId>ORDI-ESSAI\\léa<\/UserId>/, 'à l\'ouverture de session de cette personne');
  assert.match(xml, /<Priority>4<\/Priority>/, 'priorité normale : la priorité basse par défaut ralentit le démarrage');
  assert.match(xml, /<ExecutionTimeLimit>PT0S<\/ExecutionTimeLimit>/, 'jamais arrêtée par le planificateur');
  assert.match(xml, /<DisallowStartIfOnBatteries>false</, 'se lance aussi sur batterie');
  assert.match(xml, /<RunLevel>LeastPrivilege</, 'sans droits d\'administrateur');
  assert.match(journal(), /schtasks \/Create \/F \/TN BrainOS-interface \/XML/);
  const e = d.etatDemarrage(BRAIN, win);
  assert.equal(e.actif, true); assert.equal(e.port, 4173); assert.equal(e.ouvre_la_page, true);
  assert.equal(lireEtat().demarrage.systeme, 'win32');
  assert.ok(!JSON.stringify(lireEtat().demarrage).match(/code|jeton/), 'aucun code dans le Brain');

  // En arrière-plan, sur un autre port
  d.installer(BRAIN, { port: 4200, ouvrir: false }, win);
  assert.match(utf16(path.join(PRIVE, 'lancer-interface.vbs')), /--port 4200 --session --sans-ouvrir/);
  assert.equal(d.etatDemarrage(BRAIN, win).ouvre_la_page, false);
  assert.throws(() => d.installer(BRAIN, { port: 80 }, win), /port/);

  const s = d.retirer(BRAIN, win);
  assert.equal(s.retire, true);
  assert.ok(!fs.existsSync(path.join(PRIVE, 'lancer-interface.vbs')) && !fs.existsSync(path.join(PRIVE, 'faux-planificateur', 'BrainOS-interface.tache')));
  assert.equal(lireEtat().demarrage, undefined);
  assert.equal(d.retirer(BRAIN, win).retire, true, 'retirer deux fois ne plante pas');
});

test('Windows : si le système refuse, rien n\'est noté comme installé', () => {
  process.env.FAUX_PLANIFICATEUR_REFUSE = '1';
  try {
    const r = d.installer(BRAIN, {}, { plateforme: 'win32' });
    assert.equal(r.installe, false);
    assert.match(r.resultats[0].erreur, /refus/i);
    assert.equal(lireEtat().demarrage, undefined);
  } finally { delete process.env.FAUX_PLANIFICATEUR_REFUSE; d.retirer(BRAIN, { plateforme: 'win32' }); }
});

test('macOS : un agent de lancement, avec le chemin des programmes d\'aujourd\'hui', () => {
  const maison = path.join(TMP, 'maison-mac');
  const mac = { plateforme: 'darwin', maison, node: '/opt/homebrew/bin/node', env: { PATH: '/opt/homebrew/bin:/usr/bin:/bin' } };
  const r = d.installer(BRAIN, {}, mac);
  assert.equal(r.installe, true);
  const f = path.join(maison, 'Library/LaunchAgents/os.brain.interface.plist');
  const p = fs.readFileSync(f, 'utf8');
  assert.match(p, /<key>RunAtLoad<\/key><true\/>/);
  assert.match(p, /<string>\/opt\/homebrew\/bin\/node<\/string><string>[^<]*brain\.mjs<\/string><string>demarrage<\/string><string>lancer<\/string>/);
  assert.match(p, /<key>PATH<\/key><string>\/opt\/homebrew\/bin:/, 'sans PATH, l\'interface ne trouverait pas Claude Code');
  assert.match(journal(), /launchctl load -w .*os\.brain\.interface\.plist/);
  assert.equal(d.etatDemarrage(BRAIN, mac).actif, true);
  assert.equal(d.retirer(BRAIN, mac).retire, true);
  assert.match(journal(), /launchctl unload -w/);
  assert.ok(!fs.existsSync(f));
});

test('Linux : un fichier de démarrage automatique du bureau, bien échappé', () => {
  const maison = path.join(TMP, 'maison-linux');
  const lin = { plateforme: 'linux', maison, node: '/usr/bin/node', env: {} };
  const avant = journal();
  assert.equal(d.installer(BRAIN, { ouvrir: false }, lin).installe, true);
  const f = path.join(maison, '.config/autostart/brain-os-interface.desktop');
  const t = fs.readFileSync(f, 'utf8');
  assert.match(t, /^Type=Application$/m);
  assert.match(t, /^Exec="\/usr\/bin\/node" "[^"]*brain\.mjs" "demarrage" "lancer" "--brain" "[^"]*Mon Brain d'été" "--port" "4173" "--session" "--sans-ouvrir"$/m);
  // Un $ et un % dans le chemin restent inoffensifs.
  const piege = path.join(TMP, 'Brain $1 100%');
  fs.mkdirSync(path.join(piege, '00_systeme/moteur'), { recursive: true }); fs.writeFileSync(path.join(piege, '00_systeme/moteur/brain.mjs'), '');
  const lin2 = { ...lin, maison: path.join(TMP, 'maison-linux-2') };
  d.installer(piege, {}, lin2);
  assert.match(fs.readFileSync(path.join(lin2.maison, '.config/autostart/brain-os-interface.desktop'), 'utf8'), /Brain \\\$1 100%%/);
  assert.equal(d.etatDemarrage(piege, lin2).actif, true);
  assert.equal(journal(), avant, 'aucune commande du système : un fichier suffit');
  assert.equal(d.etatDemarrage(BRAIN, lin).actif, true);
  assert.equal(d.retirer(BRAIN, lin).retire, true);
  assert.ok(!fs.existsSync(f));
});

test('le contrôle de santé signale un lancement automatique attendu mais absent', () => {
  // On installe pour le système de cette machine (le check lit le vrai système, ici le faux planificateur).
  assert.equal(brain(['demarrage', 'installer']).json.installe, true);
  assert.equal(brain(['demarrage']).json.actif, true);
  assert.deepEqual(constatsInterface(), [], 'tout va bien : rien à signaler');
  // La tâche (ou le fichier) disparaît sans que la personne l'ait demandé.
  const maison = path.join(PRIVE, 'maison');
  if (process.platform === 'win32') fs.rmSync(path.join(PRIVE, 'faux-planificateur', 'BrainOS-interface.tache'));
  else if (process.platform === 'darwin') fs.rmSync(path.join(maison, 'Library/LaunchAgents/os.brain.interface.plist'));
  else fs.rmSync(path.join(maison, '.config/autostart/brain-os-interface.desktop'));
  const etat = brain(['demarrage']).json;
  assert.equal(etat.actif, false); assert.equal(etat.demande, true); assert.ok(etat.probleme);
  const k = constatsInterface();
  assert.equal(k.length, 1); assert.equal(k[0].gravite, 'orange');
  assert.match(k[0].message, /ne se lance plus toute seule/);
  assert.match(k[0].correction, /demarrage installer/);
  // La remettre répare, la retirer fait taire le contrôle.
  brain(['demarrage', 'installer']);
  assert.deepEqual(constatsInterface(), []);
  assert.equal(brain(['demarrage', 'retirer']).json.retire, true);
  assert.deepEqual(constatsInterface(), [], 'retirée à la demande : plus rien n\'est attendu');
});

const demande = (port, chemin, entetes = {}) => new Promise((ok) => {
  const req = http.request({ host: '127.0.0.1', port, path: chemin, method: 'POST', headers: { 'content-length': 0, ...entetes } }, (res) => { let s = ''; res.on('data', (x) => { s += x; }); res.on('end', () => ok({ statut: res.statusCode, texte: s })); });
  req.on('error', () => ok({ statut: 0, texte: '' })); req.end();
});

test('un seul exemplaire : le deuxième lancement ne plante pas, n\'en ouvre pas une autre, et le code ne sort jamais', async () => {
  const port = 4700 + Math.floor(Math.random() * 200);
  brain(['demarrage', 'installer', '--port', String(port)]);
  const env = { ...process.env, ...ENV, BRAIN_OS_AUTOMATIQUE: '1' }; // jamais de navigateur pendant les tests
  const serveur = spawn(process.execPath, [LOCAL, 'demarrage', 'lancer', '--brain', BRAIN, '--port', String(port), '--session'], { cwd: TMP, env });
  const fini = new Promise((ok) => serveur.on('exit', ok));
  try {
    const code = await new Promise((ok, ko) => {
      let s = ''; const t = setTimeout(() => ko(new Error(`l'interface n'a pas démarré : ${s}`)), 10000);
      const lu = (x) => { s += x; const m = /code=([a-f0-9]+)/.exec(s); if (m) { clearTimeout(t); ok(m[1]); } };
      serveur.stdout.on('data', lu); serveur.stderr.on('data', lu);
    });
    const presence = JSON.parse(fs.readFileSync(path.join(PRIVE, `interface-${port}.json`), 'utf8'));
    assert.equal(presence.pid, serveur.pid);
    assert.ok(!fs.readFileSync(path.join(PRIVE, `interface-${port}.json`), 'utf8').includes(code), 'le code d\'accès n\'est écrit nulle part');
    assert.notEqual(presence.jeton, code);

    // Le jeton local n'ouvre aucune donnée, et le code d'accès ne pilote pas l'interface.
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/etat`, { headers: { 'x-brain-code': presence.jeton } })).status, 401);
    assert.equal((await demande(port, '/api/local/etat', { 'x-brain-local': code })).statut, 403);
    assert.equal((await demande(port, '/api/local/etat')).statut, 403, 'sans jeton : refusé');
    assert.equal((await demande(port, '/api/local/arreter', { 'x-brain-local': 'faux' })).statut, 403);
    // Une page web ne peut pas s'en servir, même avec le jeton.
    assert.equal((await demande(port, '/api/local/ouvrir', { 'x-brain-local': presence.jeton, origin: `http://127.0.0.1:${port}` })).statut, 403);
    assert.equal((await demande(port, '/api/local/ouvrir', { 'x-brain-local': presence.jeton, 'sec-fetch-site': 'same-origin' })).statut, 403);
    const moi = await demande(port, '/api/local/etat', { 'x-brain-local': presence.jeton });
    assert.equal(moi.statut, 200);
    assert.ok(!moi.texte.includes(code), 'la réponse locale ne contient pas le code');

    // Deuxième lancement, comme le ferait l'ouverture de session ou le raccourci du bureau.
    const deux = brain(['demarrage', 'lancer', '--port', String(port)], { BRAIN_OS_AUTOMATIQUE: '' });
    assert.equal(deux.code, 0, deux.erreur);
    assert.equal(deux.json.deja, true);
    assert.equal(deux.json.ouvert, true, 'l\'interface en marche ouvre elle-même sa page');
    assert.ok(!deux.sortie.includes(code));
    assert.equal(serveur.exitCode, null, 'la première tourne toujours');
    assert.equal(brain(['demarrage', '--port', String(port)]).json.en_marche, true);
    // Un autre Brain sur le même port : on ne le pilote pas.
    const autre = await d.lancer(path.join(TMP, 'Autre Brain'), { port });
    assert.equal(autre.deja, true); assert.equal(autre.ouvert, false); assert.match(autre.message, /autre Brain/);
    assert.equal((await d.arreter(path.join(TMP, 'Autre Brain'), { port })).arretee, false);

    // La mesure du démarrage est notée (lancée par la session).
    assert.ok(lireEtat().demarrage.dernier.moteur_pret_ms > 0);

    assert.equal(brain(['demarrage', 'arreter', '--port', String(port)]).json.arretee, true);
    await fini;
    assert.ok(!fs.existsSync(path.join(PRIVE, `interface-${port}.json`)), 'la note de présence part avec l\'interface');
    assert.equal(brain(['demarrage', '--port', String(port)]).json.en_marche, false);
    assert.equal(brain(['demarrage', 'arreter', '--port', String(port)]).json.arretee, false, 'arrêter quand rien ne tourne ne plante pas');
  } finally { serveur.kill(); brain(['demarrage', 'retirer']); }
});

test('un autre programme sur le port : on le dit, sans planter', async () => {
  const autre = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<p>autre chose</p>'); });
  await new Promise((ok) => autre.listen(0, '127.0.0.1', ok));
  try {
    const r = await d.lancer(BRAIN, { port: autre.address().port });
    assert.equal(r.deja, true); assert.equal(r.ouvert, false); assert.match(r.message, /autre programme/);
  } finally { autre.close(); }
});

test('aucun test n\'a touché au vrai planificateur', () => {
  // Toutes les commandes du système sont passées par le faux : il les a toutes notées.
  assert.match(journal(), /schtasks|launchctl/);
});

test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
