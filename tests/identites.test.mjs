// Tests de l'identité des entreprises (logo, couleur, sigle, phrase, site) affichée dans la page Dirigeant.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-identites-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);

for (const [dossier, nom] of [['entreprise-jardin', 'Mon projet jardin'], ['entreprise-web', 'Atelier Web'], ['vie-perso', 'Vie perso']]) {
  fs.mkdirSync(path.join(BRAIN, '01_domaines', dossier), { recursive: true });
  fs.writeFileSync(path.join(BRAIN, '01_domaines', dossier, 'domaine.md'), `---\nnom: ${nom}\n---\n\n# ${nom}\n`);
}
// Un PNG d'un pixel, et un JPEG réduit à son en-tête : assez pour être reconnus.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
const charte = (d) => path.join(BRAIN, '01_domaines', d, 'charte');

test('sans réglage, chaque entreprise a déjà une couleur et un sigle', async () => {
  const { identites, TEINTES } = await charger('identites.mjs');
  const i = identites(BRAIN);
  assert.deepEqual(Object.keys(i).sort(), ['entreprise-jardin', 'entreprise-web']);
  assert.equal(i['entreprise-jardin'].sigle, 'MPJ');
  assert.equal(i['entreprise-web'].sigle, 'AW');
  assert.ok(TEINTES.includes(i['entreprise-jardin'].couleur));
  assert.notEqual(i['entreprise-jardin'].couleur, i['entreprise-web'].couleur);
  assert.equal(i['entreprise-jardin'].couleur_choisie, false);
  assert.equal(i['entreprise-jardin'].a_un_logo, false);
  assert.equal(identites(BRAIN)['entreprise-jardin'].couleur, i['entreprise-jardin'].couleur);
  assert.equal(fs.existsSync(charte('entreprise-jardin')), false);
});

test('la couleur, le sigle, la phrase et le site se règlent, et se remettent d\'origine', async () => {
  const { reglerIdentite, identite } = await charger('identites.mjs');
  const r = reglerIdentite(BRAIN, 'entreprise-jardin', { couleur: '#2E9E5B', sigle: 'mpj!', phrase: '  Des jardins\nqui vivent toute l\'année  ', site: 'mon-projet-jardin.fr/' });
  assert.equal(r.couleur, '#2e9e5b'); assert.equal(r.couleur_choisie, true);
  assert.equal(r.sigle, 'MPJ'); assert.equal(r.phrase, 'Des jardins qui vivent toute l\'année'); assert.equal(r.site, 'https://mon-projet-jardin.fr');
  // Seuls les champs donnés changent.
  assert.equal(reglerIdentite(BRAIN, 'entreprise-jardin', { phrase: 'Autre phrase' }).couleur, '#2e9e5b');
  const origine = reglerIdentite(BRAIN, 'entreprise-jardin', { couleur: '', sigle: '' });
  assert.equal(origine.couleur_choisie, false); assert.equal(origine.sigle, 'MPJ'); assert.equal(origine.sigle_choisi, false);
  assert.equal(identite(BRAIN, 'entreprise-jardin').phrase, 'Autre phrase');
  assert.ok(fs.existsSync(path.join(charte('entreprise-jardin'), 'identite.json')));
});

test('ce qui n\'est pas valable est refusé', async () => {
  const { reglerIdentite, poserLogo } = await charger('identites.mjs');
  assert.throws(() => reglerIdentite(BRAIN, 'entreprise-jardin', { couleur: 'rouge' }), /couleur/);
  assert.throws(() => reglerIdentite(BRAIN, 'entreprise-jardin', { site: 'javascript:alert(1)' }), /site/);
  assert.throws(() => reglerIdentite(BRAIN, 'vie-perso', { phrase: 'x' }), /inconnue/);
  assert.throws(() => reglerIdentite(BRAIN, '../ailleurs', { phrase: 'x' }), /inconnue/);
  assert.throws(() => poserLogo(BRAIN, 'entreprise-jardin', Buffer.from('<svg onload="x"></svg>').toString('base64')), /PNG, JPEG ou WebP/);
  assert.throws(() => poserLogo(BRAIN, 'entreprise-jardin', 'pas du tout une image !'), /illisible/);
  assert.throws(() => poserLogo(BRAIN, 'entreprise-jardin', Buffer.concat([PNG, Buffer.alloc(401 * 1024)]).toString('base64')), /trop lourd/);
});

test('le logo se pose, se remplace et se retire sans jamais être effacé', async () => {
  const { poserLogo, retirerLogo, identite } = await charger('identites.mjs');
  const logos = path.join(charte('entreprise-web'), 'logos');
  const pose = poserLogo(BRAIN, 'entreprise-web', `data:image/png;base64,${PNG.toString('base64')}`);
  assert.equal(pose.a_un_logo, true); assert.ok(pose.logo.startsWith('data:image/png;base64,'));
  assert.ok(fs.readFileSync(path.join(logos, 'logo.png')).equals(PNG));
  assert.equal(identite(BRAIN, 'entreprise-web', { avecLogo: false }).logo, '');
  const remplace = poserLogo(BRAIN, 'entreprise-web', JPEG.toString('base64'));
  assert.ok(remplace.logo.startsWith('data:image/jpeg;base64,'));
  assert.equal(fs.existsSync(path.join(logos, 'logo.png')), false);
  assert.equal(fs.readdirSync(path.join(logos, 'archives')).length, 1);
  const retire = retirerLogo(BRAIN, 'entreprise-web');
  assert.equal(retire.a_un_logo, false); assert.equal(retire.logo, '');
  assert.equal(fs.existsSync(path.join(logos, 'logo.jpg')), false);
  assert.ok(fs.readdirSync(path.join(logos, 'archives')).length >= 1);
  // Un nom de logo trafiqué dans le fichier ne fait rien lire ailleurs.
  fs.writeFileSync(path.join(charte('entreprise-web'), 'identite.json'), JSON.stringify({ logo: '../../domaine.md' }));
  assert.equal(identite(BRAIN, 'entreprise-web').a_un_logo, false);
});

test('la vue Dirigeant donne l\'identité de chaque entreprise', async () => {
  const { vueDirigeant } = await charger('cockpits.mjs');
  const v = vueDirigeant(BRAIN);
  assert.equal(v.entreprises.length, 2);
  for (const e of v.entreprises) { assert.match(e.identite.couleur, /^#[0-9a-f]{6}$/); assert.ok(e.identite.sigle); }
});
