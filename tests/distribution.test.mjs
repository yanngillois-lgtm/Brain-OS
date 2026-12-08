// Tests de la distribution (Croissance, lot 7) : ce qu'un élève reçoit ne contient rien de l'auteur (AC-16), un Brain neuf
// démarre vide et sans compte, la page « Démarrer » dit vrai, une seule machine publie, et un Brain d'une version
// d'avant continue de marcher. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const LIB = path.join(MOTEUR, 'lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-distribution-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
const { ErreurBrain } = await charger('base.mjs');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
/** Tous les fichiers livrés à un élève : les plugins, le catalogue, les notices. */
function livres() {
  const liste = [];
  (function parcourir(d) {
    for (const e of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) {
      if (['.git', 'node_modules'].includes(e.name)) continue;
      const f = `${d}/${e.name}`;
      if (e.isDirectory()) parcourir(f); else liste.push(f);
    }
  })('plugins');
  return [...liste, '.claude-plugin/marketplace.json', 'README.md', 'INSTALLATION.md', 'CHANGELOG.md', 'NOTICES.md', 'docs/croissance/GUIDE.md'];
}

// Le Brain d'essai se crée avant le premier test : sinon le ménage de fin passe pendant qu'on l'installe.
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
for (const nom of ['Alpha Conseil', 'Beta Jardin']) creerDomaine(BRAIN, { nom, resume: `Entreprise ${nom}` }, { silencieux: true });
const A = 'entreprise-alpha-conseil'; const B = 'entreprise-beta-jardin';
const dm = await charger('croissance/demarrage.mjs');
const en = await charger('croissance/entreprises.mjs');
const ca = await charger('croissance/campagnes.mjs');
const st = await charger('croissance/stockage.mjs');

test('AC-16 : ce qui est livré ne contient aucun jeton, aucune clé, aucune donnée de l\'auteur', () => {
  const fichiers = livres();
  assert.ok(fichiers.length > 100, 'la liste des fichiers livrés est bien lue');
  const SECRETS = [
    ['clé Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/], ['jeton GitHub', /gh[pousr]_[A-Za-z0-9]{30,}/], ['jeton Meta', /\bEAA[A-Za-z0-9]{40,}/], ['jeton Instagram', /\bIGAA[A-Za-z0-9_-]{40,}/],
    ['clé Google', /\bAIza[0-9A-Za-z_-]{35}\b/], ['jeton Google', /\bya29\.[0-9A-Za-z_-]{20,}/], ['jeton Telegram', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/], ['clé privée', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
    ['clé Stripe', /\b[sr]k_live_[A-Za-z0-9]{20,}/], ['jeton Slack', /\bxox[baprs]-[A-Za-z0-9-]{20,}/],
  ];
  // Des traces de l'ordinateur de l'auteur : son dossier personnel, une adresse de messagerie privée.
  const PERSONNEL = [['dossier personnel Windows', /[A-Za-z]:[\\/]+Users[\\/]+(?!<|toi\b|ton-nom\b|Public\b|\$|%|\{)[A-Za-z0-9._-]+/i], ['dossier personnel macOS ou Linux', /(?:^|[\s"'`(])\/(?:Users|home)\/(?!<|toi\b|ton-nom\b|brain\b|\$|\{)[a-z][a-z0-9._-]+\//m], ['adresse de messagerie privée', /[A-Za-z0-9._%+-]+@(?:gmail|hotmail|outlook|yahoo|icloud|orange|free|wanadoo|laposte)\.[a-z]{2,}/i]];
  const DONNEES = /\.(jsonl|sqlite|db|coffre|pem|key|p12|env)$/i;
  const soucis = [];
  for (const f of fichiers) {
    if (DONNEES.test(f) || /(^|\/)\.env/.test(f)) { soucis.push(`${f} : un fichier de données ou de secrets est livré`); continue; }
    if (!/\.(md|mjs|js|cjs|json|txt|html|css|yml|cmd|sh|ps1|svg)$/i.test(f)) continue;
    const t = lire(f);
    for (const [nom, motif] of [...SECRETS, ...PERSONNEL]) { const m = motif.exec(t); if (m) soucis.push(`${f} : ${nom} (« ${m[0].slice(0, 12)}… »)`); }
  }
  assert.deepEqual(soucis, []);
  // Aucun contenu, aucun compte, aucune entreprise de l'auteur dans le moteur.
  assert.ok(!fs.existsSync(path.join(MOTEUR, '01_domaines')) && !fs.existsSync(path.join(MOTEUR, 'croissance')));
});

test('le pack est cohérent : mêmes versions partout, skills annoncés présents, commandes citées connues', () => {
  const version = lire('plugins/brain/moteur/VERSION').trim();
  const marche = JSON.parse(lire('.claude-plugin/marketplace.json'));
  for (const p of marche.plugins) assert.equal(JSON.parse(lire(`plugins/${p.name}/.claude-plugin/plugin.json`)).version, version, `${p.name} à la version du moteur`);
  assert.equal(JSON.parse(lire('plugins/brain/moteur/nouveautes.json'))[0].version, version, 'les nouveautés annoncent la version en cours');
  assert.match(lire('CHANGELOG.md'), new RegExp(`^## ${version.replace(/\./g, '\\.')} `, 'm'));
  const pack = JSON.parse(lire('plugins/brain/moteur/packs.json')).packs.find((p) => p.id === 'croissance');
  const dossiers = fs.readdirSync(path.join(RACINE, 'plugins/brain-croissance/skills')).sort();
  assert.deepEqual(pack.skills.map((s) => s.nom).sort(), dossiers, 'le catalogue annonce exactement les skills livrés');
  for (const s of ['demarrer-croissance', 'idee-en-campagne', 'plan-de-la-semaine', 'studio', 'publier', 'publicite', 'ce-qui-marche']) assert.ok(dossiers.includes(s), `skill ${s}`);
  // Chaque « brain croissance <commande> » cité dans un skill du pack existe dans le moteur.
  const aide = spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'aide'], { encoding: 'utf8' }).stdout;
  const connues = new Set([...aide.matchAll(/croissance ([a-z-]+)|\| ([a-z-]+)\b/g)].map((m) => m[1] || m[2]));
  for (const s of dossiers) {
    for (const m of lire(`plugins/brain-croissance/skills/${s}/SKILL.md`).matchAll(/`brain croissance ([a-z-]+)/g)) assert.ok(connues.has(m[1]), `${s} cite « croissance ${m[1]} », inconnue du moteur`);
  }
  // Le guide de l'élève parle de la version livrée et de ce qui n'a pas été essayé.
  const guide = lire('docs/croissance/GUIDE.md');
  assert.ok(guide.includes(version)); assert.match(guide, /pas encore été essayés/); assert.match(guide, /Rien n'est partagé avec l'auteur/);
});

test('un Brain neuf : aucune donnée, aucun compte, et « Démarrer » montre tout à faire', async () => {
  const it = await charger('croissance/intelligence.mjs'); const pb = await charger('croissance/publicite.mjs'); const co = await charger('croissance/comptes.mjs');
  assert.equal(it.analyser(BRAIN, A).publies, 0); assert.equal(pb.compte(BRAIN, A), null); assert.deepEqual(co.listerComptes(BRAIN, A), []);
  assert.ok(!fs.existsSync(path.join(process.env.BRAIN_OS_PRIVE, 'croissance', 'comptes')), 'aucun compte dans le dossier privé');
  const d = dm.demarrage(BRAIN);
  assert.deepEqual(d.entreprises.map((e) => e.id).sort(), [A, B]);
  const a = d.entreprises.find((e) => e.id === A);
  assert.equal(a.faites <= 1, true, 'au plus l\'outil vidéo, s\'il est déjà sur l\'ordinateur'); assert.equal(a.suivante.id, 'reglages'); assert.equal(a.termine, false);
  assert.deepEqual(a.etapes.map((e) => e.id), ['reglages', 'marque', 'campagne', 'script', 'video', 'transcription', 'compte', 'publication', 'mesures', 'treg', 'publicite']);
  for (const e of a.etapes) assert.ok(e.titre && e.aide && e.ou && ['fait', 'a-faire', 'facultatif'].includes(e.etat), `étape ${e.id} complète`);
  assert.equal(a.etapes.find((e) => e.id === 'treg').etat, 'facultatif'); assert.equal(a.etapes.find((e) => e.id === 'publicite').etat, 'facultatif');
  assert.equal(d.a_savoir.length, 3);
  refuse(() => dm.demarrage(BRAIN, 'entreprise-inconnue'), /Je ne trouve pas/);
});

test('les capacités de l\'ordinateur : des chiffres vrais, un profil, et ce qui manque dit simplement', async () => {
  const ou = await charger('croissance/outillage.mjs');
  const c = dm.capacites(BRAIN); const o = ou.outils();
  assert.ok(['Windows', 'macOS', 'Linux'].includes(c.systeme)); assert.equal(c.node, process.versions.node); assert.equal(c.node_ok, true);
  assert.ok(Math.abs(c.memoire_go - os.totalmem() / 2 ** 30) < 0.1); assert.equal(c.coeurs, os.cpus().length || 1);
  assert.equal(c.profil, c.memoire_go < 10 ? 'leger' : c.memoire_go < 20 ? 'standard' : 'confortable');
  assert.equal(c.conseils.some((x) => /un seul montage à la fois/.test(x)), c.profil === 'leger');
  assert.equal(c.outils.video, o.video.pret); assert.equal(c.possible[1].pret, o.video.pret); assert.equal(c.possible[1].manque, o.video.pret ? '' : 'ffmpeg');
  assert.equal(c.conseils.some((x) => /ffmpeg/.test(x)), !o.video.pret, 'il ne dit qu\'il manque ffmpeg que s\'il manque');
  assert.equal(c.possible[0].pret, true, 'les idées et les scripts marchent sans rien installer');
});

test('le parcours avance avec ce qui est vraiment fait, entreprise par entreprise', () => {
  en.reglerEntreprise(BRAIN, A, { plateformes: ['instagram'], rythme: { instagram: 3 } });
  let a = dm.parcours(BRAIN, A);
  assert.equal(a.etapes.find((e) => e.id === 'reglages').etat, 'fait'); assert.equal(a.suivante.id, 'marque');
  const rubriques = en.RUBRIQUES.map(([cle]) => cle);
  en.ecrireMarque(BRAIN, A, Object.fromEntries(rubriques.slice(0, Math.ceil(rubriques.length / 2)).map((r) => [r, 'Rempli'])));
  a = dm.parcours(BRAIN, A); assert.equal(a.etapes.find((e) => e.id === 'marque').etat, 'fait'); assert.equal(a.suivante.id, 'campagne');
  const { declinaisons: [d] } = ca.creerCampagne(BRAIN, A, { titre: 'Premier contenu', formats: ['carrousel'] });
  a = dm.parcours(BRAIN, A); assert.equal(a.suivante.id, 'script');
  st.modifierLigne(BRAIN, A, 'declinaisons', d.id, { statut: 'approuve' });
  a = dm.parcours(BRAIN, A); assert.equal(a.etapes.find((e) => e.id === 'script').etat, 'fait');
  assert.equal(a.etapes.find((e) => e.id === 'compte').etat, 'a-faire', 'Instagram choisi : le compte est à relier');
  assert.equal(dm.parcours(BRAIN, B).suivante.id, 'reglages', 'l\'autre entreprise n\'a pas bougé');
  assert.equal(dm.parcours(BRAIN, B).etapes.find((e) => e.id === 'compte').etat, 'facultatif', 'pas d\'Instagram choisi : rien à relier');
});

test('une seule machine publie : l\'ordinateur en local, le serveur en hybride, jamais les deux', async () => {
  const pu = await charger('croissance/publication.mjs'); const sm = await charger('croissance/semaine.mjs'); const tr = await charger('croissance/travaux.mjs');
  let m = dm.mode(BRAIN);
  assert.deepEqual({ mode: m.mode, poste: m.poste, publie: m.publie }, { mode: 'local', poste: 'ordinateur', publie: true });
  refuse(() => dm.reglerMode(BRAIN, 'nuage'), /Mode inconnu/); refuse(() => dm.reglerPoste('telephone'), /Rôle inconnu/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => dm.reglerMode(BRAIN, 'hybride'), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  m = dm.reglerMode(BRAIN, 'hybride');
  assert.deepEqual({ mode: m.mode, publie: m.publie }, { mode: 'hybride', publie: false }); assert.match(m.explication, /jamais deux fois/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(BRAIN, '00_systeme/croissance.json'), 'utf8')).mode, 'hybride', 'le mode voyage avec le Brain');
  // Une publication due : en hybride, l'ordinateur ne dépose aucun envoi.
  const d = st.lireLignes(BRAIN, A, 'declinaisons')[0];
  const hier = new Date(Date.now() - 86400000).toLocaleDateString('sv-SE');
  const p = sm.planifier(BRAIN, A, d.id, { date: hier, heure: '09:00' });
  st.modifierLigne(BRAIN, A, 'publications', p.id, { envoi: 'programmee' });
  assert.equal(pu.dues(BRAIN).length, 1);
  const b = await pu.battement(BRAIN);
  assert.equal(b.publications, 0); assert.match(b.attente, /ne publie pas/);
  assert.equal(tr.listerTravaux(BRAIN, {}).filter((t) => t.type === 'publication').length, 0, 'aucun envoi déposé sur l\'ordinateur');
  // Le rôle de la machine reste sur la machine, hors du Brain.
  assert.equal(dm.reglerPoste('serveur').poste, 'serveur');
  assert.ok(fs.existsSync(path.join(process.env.BRAIN_OS_PRIVE, 'croissance', 'poste.json'))); assert.ok(!fs.readFileSync(path.join(BRAIN, '00_systeme/croissance.json'), 'utf8').includes('serveur'));
  assert.equal(dm.mode(BRAIN).publie, true, 'le serveur publie en hybride');
  dm.reglerMode(BRAIN, 'local'); assert.equal(dm.mode(BRAIN).publie, false, 'en local, le serveur ne publie pas');
  dm.reglerPoste('ordinateur'); assert.equal(dm.doitPublier(BRAIN), true);
  st.modifierLigne(BRAIN, A, 'publications', p.id, { envoi: '', statut: 'retiree' });
});

test('un Brain d\'une version d\'avant : les tableaux qui n\'existaient pas ne cassent rien, les données restent', async () => {
  const it = await charger('croissance/intelligence.mjs'); const pb = await charger('croissance/publicite.mjs'); const cc = await charger('croissance/concurrents.mjs'); const ms = await charger('croissance/mesures.mjs');
  const dossier = st.dossierCroissance(BRAIN, B);
  ca.creerCampagne(BRAIN, B, { titre: 'Contenu d\'avant la mise à jour', formats: ['reel'] });
  // Comme en 1.6.0 : seuls les campagnes et les déclinaisons existent.
  for (const f of fs.readdirSync(dossier)) if (!/^(campagnes|declinaisons)\.jsonl$/.test(f) && fs.statSync(path.join(dossier, f)).isFile()) fs.rmSync(path.join(dossier, f));
  const avant = fs.readFileSync(path.join(dossier, 'declinaisons.jsonl'), 'utf8');
  assert.equal(it.analyser(BRAIN, B).publies, 0); assert.equal(pb.etat(BRAIN, B).compte, null); assert.equal(ms.bilan(BRAIN, B).contenus.length, 0);
  assert.ok(Array.isArray(cc.veille(BRAIN, B).concurrents)); assert.equal(dm.parcours(BRAIN, B).etapes.find((e) => e.id === 'campagne').etat, 'fait');
  assert.equal(fs.readFileSync(path.join(dossier, 'declinaisons.jsonl'), 'utf8'), avant, 'lire ne réécrit rien');
});

test('par l\'interface et la ligne de commande : la page Démarrer avec le code, le mode se règle, le poste se déclare', async () => {
  const code = 'c'.repeat(48); const port = 4404; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  const interfaceJarvis = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, texte, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel(`/api/croissance/demarrage?id=${A}`, undefined, 'z'.repeat(48))).statut, 401);
    const vue = await appel(`/api/croissance/demarrage?id=${A}`);
    assert.deepEqual(vue.json.entreprises.map((e) => e.id), [A]); assert.equal(vue.json.publication.mode, 'local'); assert.ok(vue.json.ordinateur.memoire_go > 0);
    assert.equal((await appel('/api/croissance/demarrage?id=entreprise-inconnue')).statut, 400);
    assert.equal((await appel('/api/croissance/mode', { mode: 'hybride' })).json.publie, false);
    assert.equal((await appel('/api/croissance/mode', { mode: 'nuage' })).statut, 400);
    assert.equal((await appel('/api/croissance/mode', { mode: 'local' })).json.publie, true);
    const cli = (...args) => spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...args, '--brain', BRAIN], { env, encoding: 'utf8' });
    assert.equal(JSON.parse(cli('croissance', 'demarrer').stdout).entreprises.length, 2);
    assert.equal(JSON.parse(cli('croissance', 'demarrer', B).stdout).entreprises[0].id, B);
    assert.equal(JSON.parse(cli('croissance', 'capacites').stdout).node_ok, true);
    assert.equal(JSON.parse(cli('croissance', 'mode').stdout).mode, 'local');
    assert.equal(JSON.parse(cli('croissance', 'poste', 'serveur').stdout).poste, 'serveur');
    assert.equal(JSON.parse(cli('croissance', 'poste', 'ordinateur').stdout).publie, true);
    assert.equal(JSON.parse(cli('croissance', 'mode', 'hybride').stdout).publie, false);
    cli('croissance', 'mode', 'local');
    assert.notEqual(spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'croissance', 'mode', 'hybride', '--brain', BRAIN], { env: { ...env, BRAIN_OS_AUTOMATIQUE: '1' }, encoding: 'utf8' }).status, 0, 'pas depuis une routine');
    assert.equal(JSON.parse(cli('croissance', 'mode').stdout).mode, 'local', 'la routine n\'a rien changé');
  } finally { interfaceJarvis.kill(); }
});
