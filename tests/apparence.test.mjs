// Tests de l'apparence de l'interface : mode clair ou sombre, couleurs, noms de l'assistant et des espaces, espaces masqués.
// Chacun habille son interface ; rien d'autre ne change dans le Brain. Lancer : node --test tests/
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
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-apparence-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { ErreurBrain } = await charger('base.mjs');
const ap = await charger('apparence.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
const FICHIER = path.join(BRAIN, '00_systeme/interface.json');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);
const public_ = (f) => fs.readFileSync(path.join(MOTEUR, 'interface/public', f), 'utf8');

test('au départ : mode sombre, couleurs d\'origine, aucun nom changé, rien de masqué', () => {
  const a = ap.apparence(BRAIN);
  assert.equal(a.mode, 'sombre'); assert.equal(a.palette, 'origine'); assert.deepEqual(a.couleurs, {}); assert.deepEqual(a.masques, []);
  assert.deepEqual(a.noms, { assistant: '', sous_titre: '', espaces: {}, axes: {} });
  assert.equal(a.palettes.length, 6); assert.equal(a.espaces.length, 33); assert.deepEqual(a.axes.map((x) => x.id), ['dashboard', 'life', 'work', 'projects', 'gestion', 'offers', 'content', 'clients', 'skools', 'ideas', 'planning', 'annee', 'coaching', 'assistant', 'systeme']);
  for (const p of a.palettes) for (const k of ['debut', 'milieu', 'fin']) assert.match(p[k], /^#[0-9a-f]{6}$/);
});

test('le mode : clair, sombre ou comme l\'ordinateur ; rien d\'autre', () => {
  assert.equal(ap.reglerApparence(BRAIN, { mode: 'clair' }).mode, 'clair');
  assert.equal(JSON.parse(fs.readFileSync(FICHIER, 'utf8')).mode, 'clair', 'le mode voyage avec le Brain');
  assert.equal(ap.reglerApparence(BRAIN, { mode: 'auto' }).mode, 'auto');
  refuse(() => ap.reglerApparence(BRAIN, { mode: 'rose' }), /Mode inconnu/);
  assert.equal(ap.reglerApparence(BRAIN, { mode: 'sombre' }).mode, 'sombre');
  assert.ok(!('mode' in JSON.parse(fs.readFileSync(FICHIER, 'utf8'))), 'le mode d\'origine ne s\'écrit pas');
});

test('les couleurs : un jeu tout prêt ou trois couleurs à soi, toujours écrites comme #a1b2c3', () => {
  let a = ap.reglerApparence(BRAIN, { palette: 'ocean' });
  assert.equal(a.palette, 'ocean'); assert.deepEqual(a.couleurs, { debut: '#06b6d4', milieu: '#3b82f6', fin: '#6366f1' });
  a = ap.reglerApparence(BRAIN, { couleurs: { milieu: '#ABCDEF' } });
  assert.equal(a.couleurs.milieu, '#abcdef'); assert.equal(a.palette, 'perso'); assert.equal(a.couleurs.debut, '#06b6d4', 'les autres ne bougent pas');
  refuse(() => ap.reglerApparence(BRAIN, { couleurs: { milieu: 'red' } }), /#a1b2c3/);
  refuse(() => ap.reglerApparence(BRAIN, { couleurs: { milieu: '#12345' } }), /#a1b2c3/);
  refuse(() => ap.reglerApparence(BRAIN, { couleurs: { bordure: '#123456' } }), /Couleur inconnue/);
  refuse(() => ap.reglerApparence(BRAIN, { couleurs: { fin: 'url(javascript:alert(1))' } }), /#a1b2c3/);
  refuse(() => ap.reglerApparence(BRAIN, { palette: 'arc-en-ciel' }), /inconnu/);
  assert.equal(ap.apparence(BRAIN).couleurs.milieu, '#abcdef', 'un refus ne change rien');
  a = ap.reglerApparence(BRAIN, { palette: 'origine' });
  assert.equal(a.palette, 'origine'); assert.deepEqual(a.couleurs, {});
});

test('les noms : l\'assistant, la ligne du dessous, chaque espace et chaque partie du menu', () => {
  let a = ap.reglerApparence(BRAIN, { noms: { assistant: '  Nova  ', sous_titre: 'Mon   copilote', espaces: { taches: 'À faire', croissance: 'Mes contenus' }, axes: { dashboard: 'Ma journée' } } });
  assert.deepEqual(a.noms, { assistant: 'Nova', sous_titre: 'Mon copilote', espaces: { taches: 'À faire', croissance: 'Mes contenus' }, axes: { dashboard: 'Ma journée' } });
  // Un champ vide, ou le nom d'origine, revient à l'origine ; le reste ne bouge pas.
  a = ap.reglerApparence(BRAIN, { noms: { espaces: { taches: '', croissance: 'Croissance' } } });
  assert.deepEqual(a.noms.espaces, {}); assert.equal(a.noms.assistant, 'Nova'); assert.equal(a.noms.axes.dashboard, 'Ma journée');
  refuse(() => ap.reglerApparence(BRAIN, { noms: { espaces: { inconnu: 'X' } } }), /Je ne connais pas l'espace/);
  refuse(() => ap.reglerApparence(BRAIN, { noms: { axes: { inconnu: 'X' } } }), /Je ne connais pas l'axe/);
  refuse(() => ap.reglerApparence(BRAIN, { noms: { assistant: 'x'.repeat(29) } }), /28 caractères/);
  refuse(() => ap.reglerApparence(BRAIN, { noms: { assistant: 42 } }), /il faut un texte/);
  // Un nom reste du texte : ni balise, ni retour à la ligne.
  a = ap.reglerApparence(BRAIN, { noms: { espaces: { idees: '<b>Idées</b>\nneuves' } } });
  assert.equal(a.noms.espaces.idees, 'b Idées /b neuves'); assert.ok(!/[<>\n]/.test(a.noms.espaces.idees));
  ap.reglerApparence(BRAIN, { noms: { espaces: { idees: '' } } });
});

test('masquer un espace : il quitte le menu, Réglages reste toujours là', () => {
  const a = ap.reglerApparence(BRAIN, { masques: ['vues', 'h24', 'vues'] });
  assert.deepEqual(a.masques, ['vues', 'h24']);
  refuse(() => ap.reglerApparence(BRAIN, { masques: ['reglages'] }), /reste toujours affiché/);
  refuse(() => ap.reglerApparence(BRAIN, { masques: ['inconnu'] }), /Je ne connais pas/);
  refuse(() => ap.reglerApparence(BRAIN, { masques: 'vues' }), /en liste/);
  assert.deepEqual(ap.apparence(BRAIN).masques, ['vues', 'h24']);
  assert.deepEqual(ap.reglerApparence(BRAIN, { masques: [] }).masques, []);
});

test('un fichier modifié à la main ne casse rien, et ce qu\'il contient d\'autre est gardé', () => {
  fs.writeFileSync(FICHIER, JSON.stringify({ mode: 'fluo', couleurs: { debut: 'javascript:1', fin: '#112233', texte: '#FFFFFF' }, noms: { assistant: 7, espaces: { taches: 'x'.repeat(80), faux: 'Y' }, axes: 'non' }, masques: ['reglages', 'vues', 'faux'], autre: { garde: true } }));
  const a = ap.apparence(BRAIN);
  assert.equal(a.mode, 'sombre'); assert.deepEqual(a.couleurs, { fin: '#112233', texte: '#ffffff' }); assert.equal(a.noms.assistant, '');
  assert.equal(a.noms.espaces.taches.length, 28); assert.ok(!('faux' in a.noms.espaces)); assert.deepEqual(a.noms.axes, {}); assert.deepEqual(a.masques, ['vues']);
  ap.reglerApparence(BRAIN, { mode: 'clair' });
  assert.deepEqual(JSON.parse(fs.readFileSync(FICHIER, 'utf8')).autre, { garde: true });
  fs.writeFileSync(FICHIER, 'pas du json');
  assert.equal(ap.apparence(BRAIN).mode, 'sombre');
  assert.equal(ap.reglerApparence(BRAIN, { mode: 'clair' }).mode, 'clair');
});

test('revenir à l\'origine garde l\'ancienne apparence à côté ; jamais depuis une routine', () => {
  ap.reglerApparence(BRAIN, { palette: 'foret', noms: { assistant: 'Nova' }, masques: ['vues'] });
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => ap.reglerApparence(BRAIN, { mode: 'sombre' }), /quand tu es là/); refuse(() => ap.remettreApparence(BRAIN), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.equal(ap.apparence(BRAIN).noms.assistant, 'Nova', 'la routine n\'a rien changé');
  const a = ap.remettreApparence(BRAIN);
  assert.equal(a.mode, 'sombre'); assert.equal(a.palette, 'origine'); assert.equal(a.noms.assistant, ''); assert.deepEqual(a.masques, []);
  const avant = JSON.parse(fs.readFileSync(path.join(BRAIN, '00_systeme/interface.avant.json'), 'utf8'));
  assert.equal(avant.noms.assistant, 'Nova'); assert.deepEqual(avant.masques, ['vues']);
});

test('l\'interface livrée : les deux modes, le bouton jour / nuit, le menu qui se réduit, et la même liste d\'espaces que le moteur', () => {
  const css = public_('style.css'); const js = public_('app.js'); const html = public_('index.html');
  assert.match(css, /:root\[data-mode="clair"\] \{/); assert.match(css, /\.bascule \.astre/); assert.match(css, /\.app\.etroit \{ --large-barre: 76px; \}/); assert.match(public_('portail.css'), /\.portail-affiche/);
  assert.match(html, /name="color-scheme" content="dark light"/);
  // Le mode clair redéfinit chaque couleur de fond et de texte : aucune ne reste sombre par oubli.
  const clair = /:root\[data-mode="clair"\] \{([^}]+)\}/.exec(css)[1];
  for (const v of ['--fond', '--fond2', '--fond3', '--texte', '--doux', '--discret', '--carte', '--carte-haut', '--trait', '--creux', '--barre', '--bulle', '--survol']) assert.ok(clair.includes(`${v}:`), `le mode clair règle ${v}`);
  assert.ok(!/rgba\(2, 6, 23/.test(css.replace(/:root \{[^}]+\}/, '')), 'plus de fond sombre écrit en dur');
  // La liste des espaces est la même dans le moteur et dans l'interface, dans le même ordre.
  const ids = [...js.slice(js.indexOf('const ONGLETS = ['), js.indexOf('const GROUPES = [')).matchAll(/\['([a-z0-9]+)', '((?:[^'\\]|\\.)+)', '[a-z0-9]+'\]/g)].map((m) => [m[1], m[2].replace(/\\'/g, '\'')]);
  assert.deepEqual(ids, ap.ESPACES);
  const axes = [...js.slice(js.indexOf('const GROUPES = ['), js.indexOf('const replies')).matchAll(/\['([a-z]+)', '([^']+)', \[/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(axes, ap.AXES);
  // Un nom choisi par la personne est toujours posé comme du texte : l'interface n'écrit jamais de HTML.
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(js));
  for (const morceau of ['function basculeJourNuit', 'function ouvrirPalette', 'function plierMenu', 'function carteApparence', 'history.pushState', '\'popstate\'']) assert.ok(js.includes(morceau), morceau);
});

test('par l\'interface et la ligne de commande : l\'état porte l\'apparence, elle se règle avec le code d\'accès', async () => {
  const code = 'd'.repeat(48); const port = 4407; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  const interfaceJarvis = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel('/api/apparence', { mode: 'clair' }, 'z'.repeat(48))).statut, 401);
    let e = (await appel('/api/etat')).json;
    assert.equal(e.assistant, 'Jarvis'); assert.equal(e.apparence.mode, 'sombre'); assert.deepEqual(e.theme, { couleurs: {} });
    const r = await appel('/api/apparence', { mode: 'clair', palette: 'lavande', noms: { assistant: 'Nova', espaces: { taches: 'À faire' } }, masques: ['vues'] });
    assert.equal(r.statut, 200); assert.equal(r.json.palette, 'lavande');
    e = (await appel('/api/etat')).json;
    assert.equal(e.assistant, 'Nova', 'le nom choisi s\'affiche partout'); assert.equal(e.apparence.mode, 'clair'); assert.equal(e.apparence.noms.espaces.taches, 'À faire'); assert.deepEqual(e.apparence.masques, ['vues']); assert.equal(e.theme.couleurs.milieu, '#8b5cf6');
    assert.equal(JSON.parse(fs.readFileSync(path.join(BRAIN, '00_systeme/brain.json'), 'utf8')).assistant, 'Jarvis', 'le nom dans le Brain n\'est pas touché');
    assert.equal((await appel('/api/apparence', { mode: 'rose' })).statut, 400);
    assert.equal((await appel('/api/apparence', { masques: ['reglages'] })).statut, 400);
    assert.equal((await appel('/api/apparence/remettre', {})).json.mode, 'sombre');
    assert.equal((await appel('/api/etat')).json.assistant, 'Jarvis');
    const cli = (args, plus = {}) => spawnSync(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...args, '--brain', BRAIN], { env: { ...env, ...plus }, encoding: 'utf8' });
    assert.equal(JSON.parse(cli(['apparence']).stdout).mode, 'sombre');
    assert.equal(JSON.parse(cli(['apparence', 'regler', '--json', '{"mode":"clair","palette":"ocean"}']).stdout).palette, 'ocean');
    assert.notEqual(cli(['apparence', 'regler', '--json', '{"mode":"sombre"}'], { BRAIN_OS_AUTOMATIQUE: '1' }).status, 0, 'pas depuis une routine');
    assert.equal(JSON.parse(cli(['apparence', 'remettre']).stdout).palette, 'origine');
  } finally { interfaceJarvis.kill(); }
});
