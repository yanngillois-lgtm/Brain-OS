// Tests de la médiathèque : dépôt, rangement, fiches, dossiers, archives, miniatures, copie de sécurité, et ce qui ne part ni sur GitHub ni dans le coffre.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-mediatheque-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
const { ErreurBrain, estMediaDeMediatheque } = await charger('base.mjs');
const m = await charger('mediatheque.mjs');
const { sauvegarder } = await charger('coffre.mjs');
const { indexManquants } = await charger('registre.mjs');
const { check } = await charger('check.mjs');

installer(BRAIN, {});
creerDomaine(BRAIN, { nom: 'Jardins de Léa' });
creerDomaine(BRAIN, { nom: 'Atelier Web' });
const LEA = 'entreprise-jardins-de-lea';
const WEB = 'entreprise-atelier-web';
const MED = path.join(BRAIN, '02_partage/mediatheque');
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]);
const deposer = (nom, contenu, options = {}) => m.recevoir(BRAIN, Readable.from([Buffer.from(contenu)]), { espace: LEA, nom, ...options });
const refuse = async (f, motif) => assert.rejects(async () => f(), (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif || ''}`);
const catalogue = (espace) => fs.readFileSync(path.join(MED, espace, 'catalogue.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const parties = (dossier) => fs.readdirSync(dossier, { recursive: true }).filter((f) => f.endsWith('.part'));

test('le nom rangé : daté, sans accent ni espace ; les programmes et les pages web restent dehors', async () => {
  const n = m.nomRange('C:\\Users\\moi\\Photo été — Dupont.JPG');
  assert.match(n.base, /^\d{4}-\d{2}-\d{2}-photo-ete-dupont$/);
  assert.equal(n.ext, 'jpg');
  assert.equal(n.titre, 'Photo été — Dupont');
  for (const [nom, motif] of [['virus.exe', /programme/], ['outil.bat', /programme/], ['page.html', /page web/], ['sans-extension', /extension/], ['bizarre.j p g', /extension/]]) await refuse(() => m.nomRange(nom), motif);
  assert.deepEqual(m.propres(['Haie de laurier', 'haie-de-laurier', ' AVANT ', '#x']), ['haie-de-laurier', 'avant', 'x']);
});

test('déposer : le fichier arrive dans l\'entreprise, sa fiche dans le catalogue, un double est refusé', async () => {
  const r = await deposer('Jardin Dupont.jpg', JPEG, { etiquettes: ['Avant', 'Haie'] });
  assert.match(r.chemin, new RegExp(`^${LEA}/\\d{4}-\\d{2}-\\d{2}-jardin-dupont\\.jpg$`));
  assert.equal(r.type, 'image'); assert.equal(r.nom, 'Jardin Dupont'); assert.deepEqual(r.etiquettes, ['avant', 'haie']);
  assert.equal(r.droits, 'a-verifier');
  const ligne = catalogue(LEA)[0];
  assert.match(ligne.empreinte, /^sha256:/); assert.equal(ligne.poids, JPEG.length);
  await refuse(() => deposer('Copie.jpg', JPEG), /déjà dans la médiathèque/);
  assert.equal(parties(MED).length, 0, 'aucun morceau ne traîne après un refus');
  await deposer('Voix off.mp3', 'ID3 un son', { espace: 'commun' });
  assert.ok(fs.existsSync(path.join(MED, 'commun')));
  // La règle « pas de fichier lourd sur GitHub » est posée dès le premier dépôt.
  assert.match(fs.readFileSync(path.join(MED, '.gitignore'), 'utf8'), /!catalogue\.jsonl/);
});

test('déposer : rien ne sort de la médiathèque, rien n\'arrive dans un dossier qui n\'existe pas', async () => {
  for (const [options, motif] of [
    [{ dossier: '../../00_systeme' }, /Chemin refusé/], [{ espace: '..' }, /Entreprise inconnue/], [{ espace: '01_domaines' }, /Entreprise inconnue/],
    [{ dossier: 'pas-encore-la' }, /n'existe pas/], [{ dossier: 'studio' }, /Studio vidéo/], [{ dossier: 'a\\b' }, /Chemin refusé/], [{ dossier: 'con' }, /Chemin refusé/],
  ]) await refuse(() => deposer('ok.png', `x${Math.random()}`, options), motif);
  await refuse(() => deposer('../../piege.html', 'x'), /page web/);
  await refuse(() => deposer('vide.png', ''), /vide/);
  assert.equal(parties(MED).length, 0);
  assert.ok(!fs.existsSync(path.join(BRAIN, 'piege.html')));
});

test('lister : les entreprises, leurs dossiers et le Studio vidéo, visible mais pas modifiable', async () => {
  fs.mkdirSync(path.join(MED, LEA, 'studio', 'exports'), { recursive: true });
  fs.writeFileSync(path.join(MED, LEA, 'studio', 'exports', 'reel.mp4'), 'video');
  await new Promise((ok) => { setTimeout(ok, 1600); }); // la liste garde 1,5 s en mémoire
  const d = m.lister(BRAIN);
  assert.deepEqual(d.espaces.map((e) => e.id), [WEB, LEA, 'commun'].sort((a, b) => (a === 'commun') - (b === 'commun') || a.localeCompare(b)));
  const lea = d.espaces.find((e) => e.id === LEA);
  assert.equal(lea.n, 2);
  assert.ok(lea.dossiers.some((x) => x.chemin === 'studio' && x.studio));
  const reel = d.medias.find((x) => x.chemin === `${LEA}/studio/exports/reel.mp4`);
  assert.equal(reel.studio, true); assert.equal(reel.type, 'video'); assert.equal(reel.montrable, true);
  await refuse(() => m.modifier(BRAIN, reel.chemin, { nom: 'Autre' }), /Studio vidéo/);
  await refuse(() => m.archiver(BRAIN, [reel.chemin]), /Studio vidéo/);
  await refuse(() => m.creerDossier(BRAIN, LEA, 'Studio'), /Studio vidéo/);
});

test('la fiche : un nouveau nom renomme le fichier, les étiquettes et les droits se changent', async () => {
  const avant = m.lister(BRAIN).medias.find((x) => x.nom === 'Jardin Dupont');
  const r = m.modifier(BRAIN, avant.chemin, { nom: 'Jardin Dupont avant travaux', droits: 'a-moi', note: 'Prise par moi', personnes: true });
  assert.equal(r.chemin, avant.chemin.replace('jardin-dupont.jpg', 'jardin-dupont-avant-travaux.jpg'));
  assert.ok(!fs.existsSync(path.join(MED, avant.chemin)));
  assert.equal(r.droits, 'a-moi'); assert.equal(r.note, 'Prise par moi'); assert.equal(r.personnes, true);
  assert.deepEqual(r.etiquettes, ['avant', 'haie'], 'les étiquettes suivent le nouveau nom');
  await refuse(() => m.modifier(BRAIN, r.chemin, { droits: 'pirate' }), /Droits/);
  await refuse(() => m.modifier(BRAIN, r.chemin, { nom: '   ' }), /nom/);
  await refuse(() => m.modifier(BRAIN, `${LEA}/../../AGENTS.md`, { nom: 'x' }), /Chemin refusé/);
  await refuse(() => m.modifier(BRAIN, `${LEA}/catalogue.jsonl`, { nom: 'x' }), /trouve pas/);
  const e = m.etiqueter(BRAIN, [r.chemin], { ajouter: 'Été 2026', retirer: 'haie' });
  assert.equal(e.etiquetes, 1);
  assert.deepEqual(m.lister(BRAIN).medias.find((x) => x.chemin === r.chemin).etiquettes, ['avant', 'été-2026']);
});

test('les dossiers : créer, renommer (les fiches suivent), retirer seulement s\'il est vide', async () => {
  const d = m.creerDossier(BRAIN, LEA, 'Chantiers 2026');
  assert.equal(d.chemin, 'chantiers-2026');
  await refuse(() => m.creerDossier(BRAIN, LEA, 'Chantiers 2026'), /déjà/);
  const sous = m.creerDossier(BRAIN, LEA, 'Dupont', 'chantiers-2026');
  assert.equal(sous.chemin, 'chantiers-2026/dupont');
  const r = await deposer('Terrasse.png', 'png terrasse', { dossier: 'chantiers-2026/dupont', etiquettes: ['terrasse'] });
  assert.equal(r.dossier, 'chantiers-2026/dupont');
  await refuse(() => m.retirerDossier(BRAIN, LEA, 'chantiers-2026'), /pas vide/);
  const n = m.renommerDossier(BRAIN, LEA, 'chantiers-2026', 'Chantiers été');
  assert.equal(n.chemin, 'chantiers-ete');
  const suivi = m.lister(BRAIN).medias.find((x) => x.nom === 'Terrasse');
  assert.equal(suivi.chemin, `${LEA}/chantiers-ete/dupont/${path.basename(r.chemin)}`);
  assert.deepEqual(suivi.etiquettes, ['terrasse'], 'la fiche a suivi le dossier');
  m.creerDossier(BRAIN, LEA, 'Vide');
  assert.deepEqual(m.retirerDossier(BRAIN, LEA, 'vide'), { retire: true });
  await refuse(() => m.renommerDossier(BRAIN, LEA, 'studio', 'x'), /Studio vidéo/);
  await refuse(() => m.retirerDossier(BRAIN, LEA, '../..'), /Chemin refusé/);
});

test('déplacer : d\'une entreprise à l\'autre, la fiche suit', async () => {
  const t = m.lister(BRAIN).medias.find((x) => x.nom === 'Terrasse');
  m.creerDossier(BRAIN, WEB, 'Portfolio');
  const r = m.deplacer(BRAIN, [t.chemin], { espace: WEB, dossier: 'portfolio' });
  assert.equal(r.deplaces, 1);
  const la = m.lister(BRAIN).medias.find((x) => x.chemin === r.chemins[0]);
  assert.equal(la.espace, WEB); assert.equal(la.dossier, 'portfolio'); assert.deepEqual(la.etiquettes, ['terrasse']);
  assert.ok(!catalogue(LEA).some((l) => l.fichier.endsWith(path.basename(t.chemin))), 'plus de fiche dans l\'ancienne entreprise');
  await refuse(() => m.deplacer(BRAIN, [la.chemin], { espace: WEB, dossier: '../..' }), /Chemin refusé/);
});

test('archiver ne supprime rien, et tout revient à sa place', async () => {
  const son = m.lister(BRAIN).medias.find((x) => x.espace === 'commun');
  const a = m.archiver(BRAIN, [son.chemin]);
  const ou = a.archives[0].archive_dans;
  assert.match(ou, /^archives\/mediatheque\/commun\//);
  assert.ok(fs.existsSync(path.join(BRAIN, ou)), 'le fichier est dans archives/');
  assert.ok(!m.lister(BRAIN).medias.some((x) => x.chemin === son.chemin));
  assert.equal(m.lister(BRAIN).archives, 1);
  assert.equal(m.listerArchives(BRAIN)[0].present, true);
  const r = m.restaurer(BRAIN, [son.chemin]);
  assert.deepEqual(r.chemins, [son.chemin]);
  assert.ok(fs.existsSync(path.join(MED, son.chemin)));
  assert.equal(m.lister(BRAIN).archives, 0);
  await refuse(() => m.restaurer(BRAIN, [son.chemin]), /pas dans les archives/);
});

test('les miniatures : une petite image gardée hors du Brain, qui survit à un nouveau nom', async () => {
  const p = m.lister(BRAIN).medias.find((x) => x.type === 'image' && x.espace === LEA && !x.studio);
  await refuse(() => m.poserMiniature(BRAIN, p.chemin, Buffer.from('<svg onload=alert(1)>')), /WebP, JPEG ou PNG/);
  await refuse(() => m.poserMiniature(BRAIN, p.chemin, Buffer.concat([JPEG, Buffer.alloc(m.PLAFOND_MINIATURE)])), /trop lourde/);
  const son = m.lister(BRAIN).medias.find((x) => x.type === 'son');
  await refuse(() => m.poserMiniature(BRAIN, son.chemin, JPEG), /images et les vidéos/);
  m.poserMiniature(BRAIN, p.chemin, JPEG, { largeur: 1600, hauteur: 1200 });
  const fiche = m.lister(BRAIN).medias.find((x) => x.chemin === p.chemin);
  assert.equal(fiche.miniature, true); assert.equal(fiche.largeur, 1600); assert.equal(fiche.hauteur, 1200);
  assert.equal(m.lireMiniature(BRAIN, p.chemin).type, 'image/jpeg');
  assert.ok(m.lireMiniature(BRAIN, p.chemin).fichier.startsWith(process.env.BRAIN_OS_PRIVE), 'rangée dans le dossier privé de l\'ordinateur');
  const r = m.modifier(BRAIN, p.chemin, { nom: 'Jardin Dupont final' });
  assert.equal(m.lister(BRAIN).medias.find((x) => x.chemin === r.chemin).miniature, true);
});

test('la copie de sécurité : hors du Brain, seulement ce qui a changé, jamais d\'effacement', async () => {
  await refuse(() => m.copier(BRAIN, {}), /Dis-moi où/);
  await refuse(() => m.copier(BRAIN, { vers: 'relatif' }), /chemin complet/);
  await refuse(() => m.copier(BRAIN, { vers: path.join(BRAIN, 'copie') }), /dans le Brain/);
  fs.mkdirSync(path.join(TMP, 'cloud'));
  await refuse(() => m.copier(BRAIN, { vers: path.join(TMP, 'disque-debranche', 'Médiathèque') }), /bien branché/);
  const vers = path.join(TMP, 'cloud', 'Médiathèque');
  const r1 = await m.copier(BRAIN, { vers });
  assert.ok(r1.copies >= 3);
  assert.ok(fs.readdirSync(path.join(vers, 'mediatheque', LEA)).some((f) => f.endsWith('.jpg')));
  fs.writeFileSync(path.join(vers, 'mediatheque', 'a-garder.txt'), 'à moi');
  const r2 = await m.copier(BRAIN, {});
  assert.equal(r2.copies, 0, 'rien de neuf, rien de copié'); assert.equal(r2.lieu, path.resolve(vers));
  assert.ok(fs.existsSync(path.join(vers, 'mediatheque', 'a-garder.txt')), 'rien n\'est effacé dans la copie');
  assert.equal(m.lister(BRAIN).copie.lieu, path.resolve(vers));
});

test('le poids : les médias ne vont ni sur GitHub, ni dans le coffre chiffré, ni dans les vérifications', async () => {
  for (const [rel, attendu] of [
    [`02_partage/mediatheque/${LEA}/photo.jpg`, true], [`02_partage/mediatheque/${LEA}/catalogue.jsonl`, false], ['02_partage/mediatheque/_index.md', false],
    ['02_partage/mediatheque/.gitignore', false], [`02_partage/mediatheque/${LEA}/studio/exports/reel.mp4`, false], ['archives/mediatheque/commun/son.mp3', true],
    ['archives/mediatheque/commun/.gitignore', false], ['02_partage/donnees/taches.jsonl', false],
  ]) assert.equal(estMediaDeMediatheque(rel), attendu, rel);
  // GitHub : la règle du dossier laisse passer les fiches, pas les fichiers.
  if (!fs.existsSync(path.join(BRAIN, '.git'))) spawnSync('git', ['init', '-q'], { cwd: BRAIN });
  const ignore = (rel) => spawnSync('git', ['check-ignore', '-q', rel], { cwd: BRAIN }).status === 0;
  const photo = m.lister(BRAIN).medias.find((x) => x.type === 'image' && !x.studio);
  assert.equal(ignore(`02_partage/mediatheque/${photo.chemin}`), true);
  assert.equal(ignore(`02_partage/mediatheque/${LEA}/catalogue.jsonl`), false);
  assert.equal(ignore(`02_partage/mediatheque/${LEA}/studio/exports/reel.mp4`), false, 'le Studio garde ses règles');
  // Le coffre : les médias n'y entrent pas, la réponse dit comment les protéger.
  const s = sauvegarder(BRAIN, { vers: path.join(TMP, 'coffres') });
  assert.match(s.mediatheque_a_part, /médiathèque.*mediatheque copier/);
  // Les sous-dossiers de la médiathèque n'ont pas besoin de _index.md, et le check ne s'en plaint pas.
  assert.ok(!indexManquants(BRAIN).some((r) => r.startsWith('02_partage/mediatheque/')));
  assert.ok(!check(BRAIN, { rapide: true }).constats.some((c) => /02_partage\/mediatheque\/entreprise-/.test(c.chemin)));
});

test('la ligne de commande : ranger un fichier du disque, lister par type', () => {
  const source = path.join(TMP, 'Logo feuille.png');
  fs.writeFileSync(source, 'png logo');
  const brain = (...args) => { const r = spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...args], { cwd: BRAIN, encoding: 'utf8', env: process.env }); let json = null; try { json = JSON.parse(r.stdout); } catch { /* texte */ } return { code: r.status, json, erreur: r.stderr }; };
  const r = brain('mediatheque', 'ranger', source, '--espace', WEB, '--etiquettes', 'logo');
  assert.equal(r.code, 0, r.erreur);
  assert.ok(fs.existsSync(source), 'l\'original n\'est pas touché');
  const l = brain('mediatheque', 'lister', '--type', 'image', '--espace', WEB);
  assert.equal(l.code, 0, l.erreur);
  assert.ok(JSON.stringify(l.json).includes('logo-feuille.png'));
  assert.notEqual(brain('mediatheque', 'ranger', path.join(TMP, 'absent.png'), '--espace', WEB).code, 0);
});

test('par l\'interface : code exigé, dépôt au fil de l\'eau, fichiers servis enfermés, chemins piégés refusés', async () => {
  const code = 'e'.repeat(48); const port = 4463;
  const jarvis = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env: { ...process.env, BRAIN_OS_INTERFACE_CODE: code }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    const api = '/api/v1/mediatheque';
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); return { statut: r.status, json: await r.json() }; };
    assert.equal((await appel(api, undefined, 'z'.repeat(48))).statut, 401);
    const deposerHttp = (params, corps, k = code) => fetch(`${base}${api}/deposer?${new URLSearchParams(params)}`, { method: 'POST', headers: { 'x-brain-code': k, 'content-type': 'application/octet-stream' }, body: corps });
    assert.equal((await deposerHttp({ espace: LEA, nom: 'x.jpg' }, 'x', 'z'.repeat(48))).status, 401);
    const r = await deposerHttp({ espace: LEA, nom: 'Photo jardin 7.jpg' }, Buffer.concat([JPEG, Buffer.from('7')]));
    assert.equal(r.status, 200);
    const photo = await r.json();
    assert.match(photo.chemin, /photo-jardin-7\.jpg$/);
    assert.equal((await deposerHttp({ espace: LEA, nom: 'virus.exe' }, 'MZ')).status, 400);
    assert.equal((await deposerHttp({ espace: LEA, dossier: '../../00_systeme', nom: 'a.png' }, 'x')).status, 400);
    // Lire : avec le code dans l'adresse (pour <img>), enfermé (sandbox), jamais deviné par le navigateur.
    const f = await fetch(`${base}${api}/fichier?chemin=${encodeURIComponent(photo.chemin)}&code=${code}`);
    assert.equal(f.status, 200); assert.equal(f.headers.get('content-type'), 'image/jpeg');
    assert.match(f.headers.get('content-security-policy'), /sandbox/); assert.equal(f.headers.get('x-content-type-options'), 'nosniff');
    await f.arrayBuffer();
    assert.equal((await fetch(`${base}${api}/fichier?chemin=${encodeURIComponent(photo.chemin)}&code=${'z'.repeat(48)}`)).status, 401);
    const pdf = await deposerHttp({ espace: WEB, nom: 'Devis.pdf' }, '%PDF-1.4 devis');
    assert.equal(pdf.status, 200);
    const doc = await fetch(`${base}${api}/fichier?chemin=${encodeURIComponent((await pdf.json()).chemin)}&code=${code}`);
    assert.match(doc.headers.get('content-disposition'), /^attachment/); assert.equal(doc.headers.get('content-type'), 'application/octet-stream');
    await doc.arrayBuffer();
    for (const piege of ['commun/../../../00_systeme/brain.json', '../AGENTS.md', `${LEA}/catalogue.jsonl`]) assert.equal((await fetch(`${base}${api}/fichier?chemin=${encodeURIComponent(piege)}&code=${code}`)).status, 400, piege);
    // La miniature : posée par le navigateur, relue ensuite.
    const mini = await fetch(`${base}${api}/miniature?chemin=${encodeURIComponent(photo.chemin)}&largeur=800&hauteur=600`, { method: 'POST', headers: { 'x-brain-code': code, 'content-type': 'image/jpeg' }, body: JPEG });
    assert.equal(mini.status, 200); await mini.json();
    const lu = await fetch(`${base}${api}/miniature?chemin=${encodeURIComponent(photo.chemin)}&code=${code}`);
    assert.equal(lu.status, 200); assert.match(lu.headers.get('cache-control'), /private/); await lu.arrayBuffer();
    // Les gestes de la page.
    const d = await appel(`${api}/dossier`, { espace: LEA, nom: 'Réseaux sociaux' });
    assert.equal(d.json.chemin, 'reseaux-sociaux');
    const dep = await appel(`${api}/deplacer`, { chemins: [photo.chemin], espace: LEA, dossier: 'reseaux-sociaux' });
    assert.equal(dep.statut, 200);
    const arch = await appel(`${api}/archiver`, { chemins: dep.json.chemins });
    assert.equal(arch.statut, 200);
    assert.equal((await appel(`${api}/archives`)).json.archives.length, 1);
    assert.equal((await appel(`${api}/restaurer`, { chemins: dep.json.chemins })).statut, 200);
    assert.equal((await appel(`${api}/modifier`, { chemin: dep.json.chemins[0], changement: 'pas un objet' })).statut, 400);
    assert.equal((await appel(`${api}/inconnu`, { x: 1 })).statut, 404);
    const liste = await appel(api);
    assert.ok(liste.json.medias.some((x) => x.chemin === dep.json.chemins[0] && x.miniature));
    // La page elle-même : servie par l'interface.
    for (const [fichier, type] of [['/medias.js', 'text/javascript'], ['/medias.css', 'text/css']]) { const p = await fetch(`${base}${fichier}`); assert.equal(p.status, 200, fichier); assert.ok(p.headers.get('content-type').startsWith(type)); await p.arrayBuffer(); }
  } finally { jarvis.kill(); }
});

test('la page : aucune adresse extérieure, aucun style écrit dans le HTML, le raccourci est sur l\'accueil', () => {
  const lire = (f) => fs.readFileSync(path.join(MOTEUR, 'interface/public', f), 'utf8');
  const vue = lire('medias.js'); const style = lire('medias.css'); const app = lire('app.js'); const page = lire('index.html');
  for (const t of [vue, style]) assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  assert.doesNotMatch(vue, /\bstyle:\s*['"`]|setAttribute\(['"]style|innerHTML\s*=/, 'la politique de sécurité refuse les styles en ligne et le HTML injecté');
  assert.match(page, /<script src="\/medias\.js"><\/script>/);
  assert.match(app, /const ronds = \[[^\]]*'mediatheque'/);
  assert.match(style, /prefers-reduced-motion/);
});
