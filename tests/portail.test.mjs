// Tests du portail des raccourcis : ce qu'ouvrent le « + » et Ctrl + K. Le module de la page (portail.js) tourne ici avec un
// faux navigateur réduit à ce qu'il utilise : on vérifie ce qu'il montre, ce qu'il trouve, ce qu'il ouvre et ce qu'il retient.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const PUBLIC = path.join(MOTEUR, 'interface/public');
const lire = (f) => fs.readFileSync(path.join(PUBLIC, f), 'utf8');

// ---------- Le faux navigateur ----------
const doc = { activeElement: null, ecoutes: [], addEventListener(t, f) { if (t === 'keydown') this.ecoutes.push(f); }, removeEventListener(t, f) { this.ecoutes = this.ecoutes.filter((x) => x !== f); }, querySelector: () => null };
class El {
  constructor(balise) { this.tagName = balise.toUpperCase(); this.children = []; this.attrs = {}; this.ecoutes = {}; this.dataset = {}; this.style = {}; this.tabIndex = ['button', 'input'].includes(balise) ? 0 : -1; this.value = ''; this.parent = null; this.classes = new Set(); this.textContent = ''; this.inert = false; this.id = '';
    this.classList = { add: (...c) => c.forEach((x) => this.classes.add(x)), remove: (...c) => c.forEach((x) => this.classes.delete(x)), contains: (c) => this.classes.has(c), toggle: (c, v) => { if (v === undefined ? !this.classes.has(c) : v) this.classes.add(c); else this.classes.delete(c); } }; }
  get className() { return [...this.classes].join(' '); }
  set className(v) { this.classes = new Set(String(v).split(/\s+/).filter(Boolean)); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'tabindex') this.tabIndex = Number(v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.ecoutes[t] = this.ecoutes[t] || []).push(f); }
  removeEventListener() {}
  emettre(t, e = {}) { for (const f of this.ecoutes[t] || []) f({ target: this, preventDefault() {}, stopPropagation() {}, ...e }); }
  append(...xs) { for (const x of xs) { const n = typeof x === 'string' ? Object.assign(new El('#text'), { textContent: x }) : x; n.parent = this; this.children.push(n); } }
  replaceChildren(...xs) { for (const c of this.children) c.parent = null; this.children = []; this.append(...xs); }
  remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } }
  get isConnected() { let e = this; while (e.parent) e = e.parent; return e === doc.body; }
  contains(x) { for (let e = x; e; e = e.parent) if (e === this) return true; return false; }
  tous() { return this.children.flatMap((c) => [c, ...c.tous()]); }
  querySelectorAll(sel) { const b = sel.split(',').map((s) => s.trim().toUpperCase()); return this.tous().filter((e) => b.includes(e.tagName)); }
  parClasse(c) { return this.tous().filter((e) => e.classes.has(c)); }
  focus() { doc.activeElement = this; this.emettre('focus'); }
  click() { this.emettre('click'); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  scrollIntoView() {}
  setPointerCapture() {}
  get offsetWidth() { return 200; }
  get offsetParent() { return this.parent; }
  get texte() { return this.textContent + this.children.map((c) => c.texte).join(''); }
}
doc.body = new El('body');
const app = new El('div'); app.id = 'app'; const lanceur = new El('button'); app.append(lanceur); doc.body.append(app);
let calme = false;
Object.assign(globalThis, { window: globalThis, document: doc, matchMedia: (q) => ({ matches: /reduced-motion/.test(q) ? calme : false }), requestAnimationFrame: () => 0, addEventListener() {}, removeEventListener() {} });
vm.runInThisContext(lire('portail.js'), { filename: 'portail.js' });

function h(balise, props, ...enfants) {
  const e = new El(balise);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const x of enfants.flat()) if (x !== null && x !== undefined && x !== false) e.append(x instanceof El ? x : String(x));
  return e;
}
const memoire = {}; const journal = [];
const ESPACES = [
  { id: 'aujourdhui', ic: 'accueil', nom: 'Aujourd\'hui', origine: 'Aujourd\'hui', axe: 'dashboard', nomAxe: 'Dashboard', masque: false, compte: 0, ici: true },
  { id: 'taches', ic: 'tache', nom: 'À faire', origine: 'Tâches', axe: 'work', nomAxe: 'Work', masque: false, compte: 4, ici: false },
  { id: 'mails', ic: 'mail', nom: 'Mails', origine: 'Mails', axe: 'work', nomAxe: 'Work', masque: false, compte: 0, ici: false },
  { id: 'idees', ic: 'idee', nom: 'Idées', origine: 'Idées', axe: 'ideas', nomAxe: 'Ideas', masque: false, compte: 0, ici: false },
  { id: 'vues', ic: 'vues', nom: 'Vues', origine: 'Vues', axe: 'dashboard', nomAxe: 'Dashboard', masque: true, compte: 0, ici: false },
  { id: 'reglages', ic: 'reglage', nom: 'Réglages', origine: 'Réglages', axe: 'systeme', nomAxe: 'Système', masque: false, compte: 0, ici: false },
];
const capture = { chercher: async (q) => { journal.push(['chercher', q]); return { resultats: [{ id: 'i-7', titre: 'Un portail en 3D' }] }; }, ouvrirIdee: async (id) => { journal.push(['idee', id]); }, noter: async (t) => { journal.push(['noter', t]); } };
const ui = { h, icone: (nom) => Object.assign(new El('svg'), { nom }), aller: (id) => journal.push(['aller', id]), bulle: (t) => journal.push(['bulle', t]), garde: { lire: (k, d) => (k in memoire ? memoire[k] : d), ecrire: (k, v) => { memoire[k] = v; } }, espaces: () => ESPACES.map((x) => ({ ...x })), capture: () => capture };
const { portail } = globalThis.BrainModules[0](ui);
const fenetre = () => doc.body.children.find((e) => e.classes.has('portail'));
const touche = (key, plus = {}) => { for (const f of [...doc.ecoutes]) f({ key, preventDefault() {}, stopPropagation() {}, ...plus }); };
const taper = (texte) => { const c = fenetre().parClasse('portail-champ')[0]; c.value = texte; c.emettre('input'); };
const noms = () => fenetre().parClasse('portail-affiche').map((t) => t.getAttribute('aria-label'));
const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const raz = () => { if (fenetre()) touche('Escape'); journal.length = 0; for (const k of Object.keys(memoire)) delete memoire[k]; calme = false; lanceur.focus(); };

test('le portail s\'ouvre en fenêtre pleine page : une affiche par espace visible, rangées par univers, le reste de la page figé', () => {
  raz(); memoire['portail-vue'] = 'vignettes'; portail.ouvrir();
  const f = fenetre();
  assert.equal(f.getAttribute('role'), 'dialog'); assert.equal(f.getAttribute('aria-modal'), 'true'); assert.equal(f.dataset.vue, 'vignettes');
  assert.equal(app.inert, true, 'la page derrière ne répond plus');
  assert.equal(doc.activeElement, f.parClasse('portail-champ')[0], 'le focus part dans la recherche');
  assert.deepEqual(f.parClasse('portail-rangee').map((r) => r.getAttribute('aria-label')), ['Dashboard', 'Work', 'Ideas', 'Système']);
  assert.deepEqual(noms(), ['Aujourd\'hui, Dashboard', 'À faire, Work, 4 en attente', 'Mails, Work', 'Idées, Ideas', 'Réglages, Système'], 'l\'espace masqué n\'a pas d\'affiche');
  assert.equal(f.parClasse('portail-affiche')[0].getAttribute('aria-current'), 'page');
  assert.equal(f.parClasse('portail-affiche').filter((t) => t.tabIndex === 0).length, 1, 'une seule affiche dans le parcours de Tab');
  portail.ouvrir(); assert.equal(doc.body.children.filter((e) => e.classes.has('portail')).length, 1, 'jamais deux portails');
  touche('Escape');
  assert.equal(fenetre(), undefined); assert.equal(app.inert, false); assert.equal(doc.activeElement, lanceur, 'Échap rend la main au bouton d\'où l\'on vient');
  assert.equal(doc.ecoutes.length, 0, 'plus rien n\'écoute le clavier');
});

test('la recherche : un espace (même masqué, même sans accent), une idée, et « Noter l\'idée »', async () => {
  raz(); portail.ouvrir();
  taper('reg'); assert.deepEqual(noms(), ['Réglages, Système', 'Noter l\'idée « reg », Nouvelle idée']); assert.equal(fenetre().dataset.vue, 'recherche');
  taper('taches'); assert.deepEqual(noms().slice(0, 1), ['À faire, Work, 4 en attente'], 'le nom d\'origine se cherche aussi');
  taper('vu'); assert.deepEqual(noms(), ['Vues, Dashboard · masqué']);
  taper('zzzz'); await pause(320);
  assert.deepEqual(noms(), ['Un portail en 3D, Idée', 'Noter l\'idée « zzzz », Nouvelle idée']);
  assert.match(fenetre().parClasse('portail-annonce')[0].textContent, /^2 résultats$/);
  // ↓ puis Entrée, sans quitter la recherche.
  touche('ArrowDown'); touche('Enter');
  assert.deepEqual(journal.filter((x) => x[0] !== 'chercher'), [['noter', 'zzzz']]); assert.equal(fenetre(), undefined, 'choisir ferme le portail'); assert.equal(app.inert, false);
  journal.length = 0; portail.ouvrir(); taper('portail'); await pause(320); touche('Enter');
  assert.deepEqual(journal.filter((x) => x[0] !== 'chercher'), [['idee', 'i-7']]);
  journal.length = 0; portail.ouvrir(); taper('mai'); touche('Enter');
  assert.deepEqual(journal, [['aller', 'mails']]); assert.deepEqual(memoire['portail-recents'], ['mails'], 'l\'espace ouvert est retenu');
  portail.ouvrir(); taper('q'); assert.deepEqual(noms(), [], 'une lettre seule ne propose pas de noter'); assert.match(fenetre().parClasse('portail-vide')[0].texte, /Aucun espace/);
  touche('Escape');
});

test('la vue « Ronds », celle d\'origine : les ronds de l\'accueil, mais tous, rangés par univers', () => {
  raz(); portail.ouvrir();
  const f = fenetre(); const ronds = f.parClasse('portail-rond');
  assert.equal(f.dataset.vue, 'ronds', 'sans choix retenu, le portail s\'ouvre sur les ronds');
  assert.deepEqual(f.parClasse('portail-vue').map((b) => [b.texte, b.getAttribute('aria-pressed')]), [['Ronds', 'true'], ['Vignettes', 'false'], ['3D', 'false']]);
  assert.deepEqual(ronds.map((r) => r.getAttribute('aria-label')), ['Aujourd\'hui, Dashboard', 'À faire, Work, 4 en attente', 'Mails, Work', 'Idées, Ideas', 'Réglages, Système'], 'tous les espaces visibles, pas l\'espace masqué');
  assert.deepEqual(f.parClasse('portail-cercle').map((c) => c.getAttribute('aria-label')), ['Dashboard', 'Work', 'Ideas', 'Système']);
  // Le même bouton que sur l'accueil : mêmes classes, même pastille.
  for (const r of ronds) { assert.ok(r.classes.has('rond')); assert.equal(r.parClasse('rond-icone').length, 1); assert.equal(r.parClasse('rond-nom').length, 1); }
  assert.deepEqual(ronds.map((r) => [...r.classes].find((c) => /^r\d$/.test(c))), ['r0', 'r1', 'r2', 'r3', 'r4']);
  assert.equal(ronds[1].parClasse('pastille-n')[0].texte, '4'); assert.equal(ronds[0].parClasse('pastille-n').length, 0); assert.equal(ronds[0].getAttribute('aria-current'), 'page');
  assert.equal(ronds.filter((r) => r.tabIndex === 0).length, 1, 'un seul rond dans le parcours de Tab');
  // ↓ depuis la recherche prend le premier rond ; un clic ouvre l'espace et le retient.
  touche('ArrowDown'); assert.deepEqual(f.parClasse('choisi').map((r) => r.getAttribute('aria-label')), ['Aujourd\'hui, Dashboard']);
  ronds[2].click(); assert.deepEqual(journal, [['aller', 'mails']]); assert.deepEqual(memoire['portail-recents'], ['mails']); assert.equal(fenetre(), undefined);
  // Un choix inconnu gardé par une vieille version ramène aux ronds.
  memoire['portail-vue'] = 'tableau'; portail.ouvrir(); assert.equal(fenetre().dataset.vue, 'ronds'); touche('Escape');
});

test('les trois vues : le choix est retenu, la vue 3D tourne aux flèches, « moins d\'animations » ramène aux vignettes', () => {
  raz(); portail.ouvrir();
  const [bRonds, bVignettes, b3d] = fenetre().parClasse('portail-vue');
  assert.equal(bRonds.getAttribute('aria-pressed'), 'true');
  bVignettes.click(); assert.equal(memoire['portail-vue'], 'vignettes'); assert.equal(fenetre().dataset.vue, 'vignettes'); assert.equal(fenetre().parClasse('portail-affiche').length, 5); assert.equal(fenetre().parClasse('portail-rond').length, 0);
  assert.equal(bVignettes.getAttribute('aria-pressed'), 'true'); assert.equal(b3d.getAttribute('aria-pressed'), 'false'); assert.equal(bRonds.getAttribute('aria-pressed'), 'false');
  b3d.click();
  assert.equal(memoire['portail-vue'], 'orbite'); assert.equal(fenetre().dataset.vue, 'orbite'); assert.equal(b3d.getAttribute('aria-pressed'), 'true');
  const cartes = fenetre().parClasse('portail-carte');
  assert.equal(cartes.length, 5); assert.match(cartes[1].style.transform, /^rotateY\(-72deg\) translateY\(0px\) translateZ\(-\d+(\.\d+)?px\)$/, 'les affiches sont posées en anneau, tournées vers le centre');
  // Les affiches arrivent en tournant : une seule est mise en avant à la fois, celle d'en face.
  const enAvant = cartes.filter((c) => / scale\(1\.1\)$/.test(c.style.transform)); assert.equal(enAvant.length, 1); assert.ok(enAvant[0].classes.has('devant')); assert.equal(fenetre().parClasse('devant').length, 1);
  assert.equal(fenetre().parClasse('portail-ciel').length, 1, 'le décor de la vue 3D'); assert.equal(fenetre().parClasse('portail-ciel')[0].getAttribute('aria-hidden'), 'true');
  assert.match(fenetre().parClasse('portail-scene3d')[0].style.perspective, /^\d+(\.\d+)?px$/);
  assert.deepEqual(cartes.filter((c) => c.tabIndex === 0).map((c) => c.getAttribute('aria-label')), ['Aujourd\'hui, Dashboard']);
  touche('ArrowRight');
  assert.deepEqual(cartes.filter((c) => c.tabIndex === 0).map((c) => c.getAttribute('aria-label')), ['À faire, Work, 4 en attente']);
  assert.equal(fenetre().parClasse('portail-annonce')[0].textContent, 'À faire, Work');
  touche('ArrowLeft'); touche('ArrowLeft');
  assert.deepEqual(cartes.filter((c) => c.tabIndex === 0).map((c) => c.getAttribute('aria-label')), ['Réglages, Système'], 'l\'anneau fait le tour');
  touche('Enter'); assert.deepEqual(journal, [['aller', 'reglages']]);
  // Rouvert : la vue 3D est toujours là. Avec « moins d'animations », les vignettes la remplacent, sans oublier le choix.
  portail.ouvrir(); assert.equal(fenetre().dataset.vue, 'orbite'); touche('Escape');
  calme = true; portail.ouvrir();
  assert.equal(fenetre().dataset.vue, 'vignettes'); assert.equal(fenetre().parClasse('portail-carte').length, 0); assert.equal(memoire['portail-vue'], 'orbite');
  fenetre().parClasse('portail-vue')[2].click();
  assert.equal(fenetre().dataset.vue, 'vignettes'); assert.match(journal.at(-1)[1], /moins d'animations/);
  // Les ronds, eux, restent disponibles.
  fenetre().parClasse('portail-vue')[0].click(); assert.equal(fenetre().dataset.vue, 'ronds'); assert.equal(memoire['portail-vue'], 'ronds');
  touche('Escape');
});

test('la vue 3D sur deux étages : au-delà de 14 espaces, les affiches se répartissent en quinconce et les flèches les parcourent toutes', () => {
  raz(); const garde = ESPACES.slice();
  ESPACES.length = 0; for (let i = 0; i < 17; i += 1) ESPACES.push({ id: `e${i}`, ic: 'accueil', nom: `Espace ${i}`, origine: `Espace ${i}`, axe: 'work', nomAxe: 'Work', masque: false, compte: 0, ici: false });
  try {
    memoire['portail-vue'] = 'orbite'; portail.ouvrir();
    const cartes = fenetre().parClasse('portail-carte'); assert.equal(cartes.length, 17);
    const y = cartes.map((c) => Number(/translateY\((-?[\d.]+)px\)/.exec(c.style.transform)[1]));
    assert.ok(y[0] < 0 && y[1] > 0 && y[2] === y[0] && y[3] === y[1], 'un étage sur deux');
    // 9 affiches en haut (tous les 40°), 8 en bas (tous les 45°, décalées d'un demi-pas).
    assert.match(cartes[2].style.transform, /^rotateY\(-40deg\)/); assert.match(cartes[1].style.transform, /^rotateY\(-22\.5deg\)/);
    const vus = new Set(); for (let i = 0; i < 17; i += 1) { vus.add(cartes.find((c) => c.tabIndex === 0).getAttribute('aria-label')); touche('ArrowRight'); }
    assert.equal(vus.size, 17, 'un tour complet passe par chaque affiche, une seule fois');
    assert.equal(cartes.find((c) => c.tabIndex === 0).getAttribute('aria-label'), 'Espace 0, Work', 'et revient au départ');
    touche('Escape');
  } finally { ESPACES.length = 0; ESPACES.push(...garde); }
});

test('les espaces ouverts récemment ont leur rangée, et le focus reste dans le portail', () => {
  raz(); memoire['portail-vue'] = 'vignettes'; memoire['portail-recents'] = ['idees', 'mails', 'vues', 'inconnu']; portail.ouvrir();
  const rangees = fenetre().parClasse('portail-rangee');
  assert.equal(rangees[0].getAttribute('aria-label'), 'Ouverts récemment');
  assert.deepEqual(rangees[0].parClasse('portail-affiche').map((t) => t.getAttribute('aria-label')), ['Idées, Ideas', 'Mails, Work'], 'ni l\'espace masqué, ni celui qui n\'existe plus');
  // Tab depuis le dernier bouton revient au premier ; Maj + Tab depuis le premier va au dernier.
  const cibles = fenetre().querySelectorAll('input, button').filter((b) => b.tabIndex >= 0);
  cibles.at(-1).focus(); touche('Tab'); assert.equal(doc.activeElement, cibles[0]);
  touche('Tab', { shiftKey: true }); assert.equal(doc.activeElement, cibles.at(-1));
  // Les flèches passent d'une affiche à l'autre ; la croix ferme.
  fenetre().parClasse('portail-champ')[0].focus(); touche('ArrowDown');
  assert.equal(fenetre().parClasse('choisi').length, 1);
  fenetre().parClasse('portail-fermer')[0].click(); assert.equal(fenetre(), undefined);
});

test('la page livrée : le « + » remplace la loupe, le portail est servi par l\'interface, rien ne vient d\'ailleurs', async () => {
  const js = lire('app.js'); const vue = lire('portail.js'); const style = lire('portail.css'); const page = lire('index.html');
  assert.ok(page.indexOf('/portail.js') > 0 && page.indexOf('/portail.js') < page.indexOf('/app.js'), 'chargé avant app.js'); assert.match(page, /href="\/portail\.css"/);
  assert.match(js, /class: 'haut-rond raccourci-portail'[^\n]*onclick: ouvrirPalette \}, icone\('plus'\)\)/, 'le + dans la barre du haut');
  assert.match(js, /class: 'rond plus'[^\n]*onclick: ouvrirPalette \}, h\('span', \{ class: 'rond-icone' \}, icone\('plus'\)\)/, 'le + au bout de la rangée de ronds');
  assert.doesNotMatch(js, /haut-rond[^\n]{0,200}icone\('loupe'\)/); assert.doesNotMatch(js, /palette-liste/); assert.doesNotMatch(lire('style.css'), /\.palette-liste/);
  // L'accueil : une seule ligne de ronds, le « + » toujours au bout ; ceux qui ne tiennent pas sont retirés de la ligne.
  assert.match(js, /uneLigneDeRonds\(h\('nav', \{ class: 'ronds'/); assert.match(js, /tous\.slice\(0, -1\)\.forEach\(\(r, i\) => \{ r\.hidden = i >= places - 1; \}\);/, 'le dernier rond, le « + », n\'est jamais retiré');
  assert.match(lire('style.css'), /\.ronds \{ display: flex; flex-wrap: nowrap;/); assert.match(lire('style.css'), /\.rond\[hidden\] \{ display: none; \}/);
  for (const v of ['ronds', 'vignettes', 'orbite']) assert.match(js, new RegExp(`^    ${v}: 'M`, 'm'), `l'icône de la vue ${v}`);
  assert.match(js, /function ouvrirPalette\(\) \{ if \(portail\) portail\.ouvrir\(\); \}/); assert.match(js, /if \(k === 'k'\) \{ e\.preventDefault\(\); ouvrirPalette\(\); \}/, 'Ctrl + K ouvre le portail');
  for (const t of [vue, style]) assert.doesNotMatch(t, /https?:\/\//, 'aucune adresse extérieure');
  // La règle de sécurité de l'interface interdit le style écrit dans la page et le code injecté.
  assert.doesNotMatch(vue, /\bstyle:\s|setAttribute\('style'|innerHTML|insertAdjacentHTML|import\(|three/);
  assert.match(style, /@media \(prefers-reduced-motion: reduce\)/); assert.match(vue, /prefers-reduced-motion: reduce/); assert.match(style, /@media \(max-width: 920px\)/);
  assert.match(style, /\.portail \{ position: fixed; inset: 0;/, 'tout l\'écran');
  assert.ok(Buffer.byteLength(vue) + Buffer.byteLength(style) < 60 * 1024, 'le portail reste léger');
  // Chaque univers de l'interface a sa couleur d'affiche.
  const axes = [...js.matchAll(/^ {4}\['([a-z]+)', '[^']+', \[/gm)].map((m) => m[1]);
  assert.equal(axes.length, 15); for (const a of axes.filter((x) => x !== 'systeme')) assert.match(style, new RegExp(`\\[data-axe="${a}"\\] \\{ --teinte: #[0-9a-f]{6}; \\}`), a);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-portail-')); const brain = path.join(tmp, 'Mon Brain');
  process.env.BRAIN_OS_PRIVE = path.join(tmp, 'prive'); delete process.env.BRAIN_OS_AUTOMATIQUE;
  const { installer } = await import(pathToFileURL(path.join(MOTEUR, 'lib/squelette.mjs')).href);
  installer(brain);
  const port = 4437;
  const interfaceJarvis = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', brain], { env: { ...process.env, BRAIN_OS_INTERFACE_CODE: 'p'.repeat(48) }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await pause(200); } }
    for (const [f, type] of [['/portail.js', 'text/javascript'], ['/portail.css', 'text/css']]) {
      const r = await fetch(`${base}${f}`); assert.equal(r.status, 200, f); assert.ok(r.headers.get('content-type').startsWith(type), f);
      assert.match(r.headers.get('content-security-policy'), /script-src 'self'; style-src 'self'/); await r.arrayBuffer();
    }
  } finally { interfaceJarvis.kill(); await pause(300); fs.rmSync(tmp, { recursive: true, force: true }); }
});
