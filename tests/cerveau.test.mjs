// Tests du cerveau : la carte des fichiers Markdown du Brain (neurones, zones, liens), et surtout les garde-fous
// de l'écriture depuis le navigateur — rien hors du Brain, jamais le moteur ni les parties sensibles, rien d'effacé.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const PUBLIC = path.join(MOTEUR, 'interface/public');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-cerveau-'));
const BRAIN = path.join(TMP, 'Mon Brain');
const DEHORS = path.join(TMP, 'dehors');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
const { ErreurBrain } = await charger('base.mjs');
const { listerAgents } = await charger('registre.mjs');
const c = await charger('cerveau.mjs');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif || ''}`);
const poser = (rel, texte) => { const f = path.join(BRAIN, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, texte, 'utf8'); };
const lu = (rel) => fs.readFileSync(path.join(BRAIN, rel), 'utf8');
const la = (rel) => fs.existsSync(path.join(BRAIN, rel));

installer(BRAIN, {});
creerDomaine(BRAIN, { nom: 'Atelier Essai' });
const DOMAINE = '01_domaines/entreprise-atelier-essai';
poser(`${DOMAINE}/departements/clients/personas.md`, '# Client idéal\n\nVoir `departements/produits/offre.md` et [[tarifs]].\n');
poser(`${DOMAINE}/departements/produits/offre.md`, '---\nzone: offres\n---\n\n# Offre principale\n\nLe détail des prix : [la grille](tarifs.md).\n');
poser(`${DOMAINE}/departements/produits/tarifs.md`, '# Tarifs\n');
// Une partie sensible, un fichier d'archives, un fichier caché et le moteur : rien de tout cela ne doit paraître.
poser('01_domaines/vie-perso/sante/bilan.md', '# Bilan de santé\n');
poser('archives/vieux.md', '# Vieux\n');
poser('.claude/agents/secret.md', '# Caché\n');
fs.mkdirSync(DEHORS, { recursive: true });
fs.writeFileSync(path.join(DEHORS, 'ailleurs.md'), '# Hors du Brain\n');

test('la carte : les fichiers Markdown deviennent des neurones rangés par zone, sans rien de sensible ni du moteur', () => {
  const k = c.carte(BRAIN);
  assert.equal(k.lobes.length, 6); assert.equal(k.zones.length, 27, 'les 27 zones de l\'incubateur');
  assert.deepEqual(k.zones.filter((z) => z.lobe === 'fondations').map((z) => z.id), ['identite', 'niche', 'marque', 'objectifs']);
  const n = (id) => k.neurones.find((x) => x.id === id);
  assert.equal(n(`${DOMAINE}/departements/clients/personas.md`).zone, 'clients', 'zone déduite du dossier');
  assert.equal(n(`${DOMAINE}/departements/clients/personas.md`).titre, 'Client idéal', 'titre lu dans le fichier');
  assert.equal(n(`${DOMAINE}/departements/produits/offre.md`).zone, 'offres', 'la zone écrite dans l\'en-tête l\'emporte');
  assert.equal(n(`${DOMAINE}/departements/produits/tarifs.md`).zone, 'produits');
  assert.equal(n('00_systeme/personnalite.md').zone, 'ia');
  assert.equal(n(`${DOMAINE}/domaine.md`).genre, 'entreprise');
  for (const x of k.neurones) {
    assert.ok(!/^(archives|sauvegardes|01_domaines\/vie-perso|01_domaines\/finances-patrimoine|00_systeme\/moteur)\//.test(x.id) && !x.id.split('/').some((m) => m.startsWith('.')), `ne doit pas paraître : ${x.id}`);
    assert.ok(k.zones.some((z) => z.id === x.zone), `zone connue pour ${x.id}`);
  }
  assert.ok(!k.domaines.some((d) => d.id === 'vie-perso'), 'pas de domaine sensible proposé');
  // Les liens : un chemin entre accents graves, un lien Markdown, un lien [[nom]].
  const lie = (a, b) => k.liens.some((l) => l.includes(a) && l.includes(b));
  assert.ok(lie(`${DOMAINE}/departements/produits/offre.md`, `${DOMAINE}/departements/produits/tarifs.md`), 'lien Markdown');
  assert.ok(lie(`${DOMAINE}/departements/clients/personas.md`, `${DOMAINE}/departements/produits/tarifs.md`), 'lien [[nom]]');
  assert.ok(k.dossiers.includes(`${DOMAINE}/departements/clients`)); assert.ok(!k.dossiers.some((x) => /vie-perso|\/agents|moteur/.test(x)));
});

test('un chemin ne sort jamais du Brain, n\'atteint ni le moteur ni une partie sensible, et ne vise que du Markdown', () => {
  const mauvais = ['../dehors/ailleurs.md', '/etc/passwd.md', 'C:/Windows/x.md', `${DOMAINE}/../../../dehors/ailleurs.md`, `${DOMAINE}\\domaine.md`, '00_systeme/moteur/lib/base.md',
    '00_SYSTEME/MOTEUR/x.md', '00_systeme/moteur./x.md', '00_systeme/brain.json', '00_systeme/regles.json', '.claude/agents/secret.md', '.git/config.md', 'archives/vieux.md',
    'sauvegardes/x.md', '01_domaines/vie-perso/sante/bilan.md', '01_domaines/VIE-PERSO/sante/bilan.md', '00_systeme/moi/introspection/ikigai.md', '00_systeme/moi/fonctionnement.md',
    '00_SYS~1/moteur/x.md', 'a//b.md', 'a/./b.md', '', 'x'.repeat(400) + '.md', 'fichier.md:flux', 'fichier.md\0.txt'];
  for (const rel of mauvais) { refuse(() => c.lireNeurone(BRAIN, rel)); refuse(() => c.ecrireNeurone(BRAIN, rel, { contenu: 'x', empreinte: 'x' })); refuse(() => c.archiverNeurone(BRAIN, rel)); }
  for (const rel of [undefined, null, 12, {}, ['a.md']]) refuse(() => c.lireNeurone(BRAIN, rel));
  // Une jonction (ou un lien) posée dans le Brain vers l'extérieur ne sert pas de porte de sortie.
  let lien = false;
  try { fs.symlinkSync(DEHORS, path.join(BRAIN, DOMAINE, 'departements', 'porte'), 'junction'); lien = true; } catch { /* liens interdits sur cette machine : rien à tester */ }
  if (lien) {
    refuse(() => c.lireNeurone(BRAIN, `${DOMAINE}/departements/porte/ailleurs.md`), /sort du Brain/);
    refuse(() => c.ecrireNeurone(BRAIN, `${DOMAINE}/departements/porte/ailleurs.md`, { contenu: 'x', empreinte: 'x' }), /sort du Brain/);
    refuse(() => c.creerNeurone(BRAIN, { titre: 'Fuite', zone: 'autre', dossier: `${DOMAINE}/departements/porte` }));
    assert.ok(!c.carte(BRAIN).neurones.some((n) => n.id.includes('/porte/')), 'la jonction n\'est pas parcourue');
    assert.deepEqual(fs.readdirSync(DEHORS), ['ailleurs.md'], 'rien n\'a été écrit dehors');
    fs.rmSync(path.join(BRAIN, DOMAINE, 'departements', 'porte'), { recursive: false, force: true });
  }
  assert.equal(fs.readFileSync(path.join(DEHORS, 'ailleurs.md'), 'utf8'), '# Hors du Brain\n');
});

test('modifier : le texte s\'enregistre, la zone se pose dans l\'en-tête, un fichier changé entre-temps n\'est pas écrasé', () => {
  const rel = `${DOMAINE}/departements/produits/tarifs.md`;
  const n = c.lireNeurone(BRAIN, rel);
  assert.equal(n.contenu, '# Tarifs\n'); assert.equal(n.zone, 'produits');
  refuse(() => c.ecrireNeurone(BRAIN, rel, { contenu: 'x', empreinte: 'fausse' }), /a changé/);
  refuse(() => c.ecrireNeurone(BRAIN, rel, { contenu: 'x' }), /a changé/);
  refuse(() => c.ecrireNeurone(BRAIN, rel, { empreinte: n.empreinte, zone: 'inconnue' }), /Zone inconnue/);
  refuse(() => c.ecrireNeurone(BRAIN, rel, { empreinte: n.empreinte }), /Rien à enregistrer/);
  refuse(() => c.ecrireNeurone(BRAIN, rel, { contenu: 'x'.repeat(c.TAILLE_MAX + 1), empreinte: n.empreinte }), /trop long/);
  assert.equal(lu(rel), '# Tarifs\n', 'aucun refus n\'a écrit');
  const apres = c.ecrireNeurone(BRAIN, rel, { contenu: '# Tarifs\n\n- Séance : 90 €\n', empreinte: n.empreinte, zone: 'prix' });
  assert.equal(lu(rel), '---\nzone: prix\n---\n\n# Tarifs\n\n- Séance : 90 €\n'); assert.equal(apres.zone, 'prix');
  // L'ancienne empreinte ne vaut plus : une deuxième fenêtre restée ouverte n'écrase pas la première.
  refuse(() => c.ecrireNeurone(BRAIN, rel, { contenu: 'écrasé', empreinte: n.empreinte }), /a changé/);
  // Changer seulement la zone garde le reste de l'en-tête et du texte, ligne pour ligne.
  assert.equal(c.avecZone('---\r\ntype: agent\r\nzone: ia\r\nrole: x\r\n---\r\n\r\n# A\r\n', 'equipe'), '---\r\ntype: agent\r\nzone: equipe\r\nrole: x\r\n---\r\n\r\n# A\r\n');
  assert.equal(c.avecZone('---\ntype: agent\n---\n# A\n', 'equipe'), '---\ntype: agent\nzone: equipe\n---\n# A\n');
  // Ce que le moteur tient à jour se lit, mais ne s'écrit pas à la main.
  for (const tenu of ['05_registre/agents.md', '00_systeme/moi/consentements.md']) {
    const t = c.lireNeurone(BRAIN, tenu); assert.equal(t.lecture_seule, true);
    refuse(() => c.ecrireNeurone(BRAIN, tenu, { contenu: 'x', empreinte: t.empreinte }), /tenu par le moteur/);
    refuse(() => c.archiverNeurone(BRAIN, tenu), /tenu par le moteur/);
  }
});

test('ajouter : une note naît dans un dossier permis ; un agent, un projet, une casquette passent par le moteur', () => {
  const dossier = `${DOMAINE}/departements/clients`;
  const r = c.creerNeurone(BRAIN, { titre: 'Objection « trop cher »', zone: 'faq', dossier, contenu: 'Ma réponse.' });
  assert.equal(r.cree, `${dossier}/objection-trop-cher.md`);
  assert.match(lu(r.cree), /^---\nzone: faq\norigine: cerveau\ncree: \d{4}-\d\d-\d\d\n---\n\n# Objection « trop cher »\n\nMa réponse\.\n$/);
  assert.equal(c.carte(BRAIN).neurones.find((n) => n.id === r.cree).zone, 'faq');
  refuse(() => c.creerNeurone(BRAIN, { titre: 'Objection « trop cher »', zone: 'faq', dossier }), /existe déjà/);
  refuse(() => c.creerNeurone(BRAIN, { titre: 'X', zone: 'faq', dossier }), /titre/);
  refuse(() => c.creerNeurone(BRAIN, { titre: 'Sans zone', zone: 'nulle-part', dossier }), /zone/);
  for (const d of ['00_systeme/moteur', '00_systeme', '', '..', '05_registre', '01_domaines/vie-perso/sante', 'archives', `${DOMAINE}/casquettes/ceo`, '03_skills']) refuse(() => c.creerNeurone(BRAIN, { titre: 'Mal rangé', zone: 'autre', dossier: d }), /dossier/);
  refuse(() => c.creerNeurone(BRAIN, { genre: 'script', titre: 'x' }), /inconnu/);
  // Par le moteur : le registre suit.
  const a = c.creerNeurone(BRAIN, { genre: 'agent', domaine: 'entreprise-atelier-essai', casquette: 'ceo', nom: 'Veille jardins', role: 'Surveille les tendances' });
  assert.equal(a.cree, `${DOMAINE}/casquettes/ceo/agents/veille-jardins/agent.md`);
  assert.ok(listerAgents(BRAIN).some((x) => x.nom === 'veille-jardins')); assert.match(lu('05_registre/agents.md'), /veille-jardins/);
  assert.doesNotMatch(lu(a.cree), /^agit:\s*oui/m, 'un agent créé d\'un clic n\'agit pas seul');
  refuse(() => c.creerNeurone(BRAIN, { genre: 'agent', domaine: 'vie-perso', casquette: 'ceo', nom: 'x', role: 'y' }), /Entreprise inconnue/);
  refuse(() => c.creerNeurone(BRAIN, { genre: 'agent', domaine: 'entreprise-atelier-essai', casquette: 'ceo', nom: 'sans-role' }), /rôle/);
  const p = c.creerNeurone(BRAIN, { genre: 'projet', domaine: 'entreprise-atelier-essai', nom: 'Lancer le printemps' });
  assert.equal(p.cree, `${DOMAINE}/projets/lancer-le-printemps/projet.md`); assert.ok(la(p.cree));
  const k = c.creerNeurone(BRAIN, { genre: 'casquette', domaine: 'entreprise-atelier-essai', nom: 'Jardinier' });
  assert.equal(k.cree, `${DOMAINE}/casquettes/jardinier/role.md`); assert.ok(la(k.cree));
});

test('ajouter dans un nouveau dossier : il naît sous un dossier permis, avec un nom simple, jamais un nom réservé au Brain', () => {
  const dossier = `${DOMAINE}/departements/clients`;
  const r = c.creerNeurone(BRAIN, { titre: 'Chantier Dupont', zone: 'clients', dossier, sous_dossier: 'Chantiers 2027 été' });
  assert.equal(r.cree, `${dossier}/chantiers-2027-ete/chantier-dupont.md`); assert.equal(r.dossier_cree, `${dossier}/chantiers-2027-ete`);
  assert.ok(la(r.cree)); assert.ok(fs.statSync(path.join(BRAIN, dossier, 'chantiers-2027-ete')).isDirectory());
  const k = c.carte(BRAIN);
  assert.equal(k.neurones.find((n) => n.id === r.cree).dossier, `${dossier}/chantiers-2027-ete`);
  assert.ok(k.dossiers.includes(`${dossier}/chantiers-2027-ete`), 'le nouveau dossier est proposé ensuite');
  assert.equal(k.brain, 'Mon Brain', 'la carte dit le nom du dossier du Brain, pas son chemin complet');
  // Un deuxième neurone dans le même dossier : il existe déjà, rien n'est signalé comme créé.
  const r2 = c.creerNeurone(BRAIN, { titre: 'Chantier Martin', zone: 'clients', dossier, sous_dossier: 'Chantiers 2027 été' });
  assert.equal(r2.dossier_cree, undefined); assert.ok(la(r2.cree));
  const avant = fs.readdirSync(path.join(BRAIN, dossier)).sort();
  for (const mauvais of ['../dehors', 'a/b', 'a\\b', '..', 'agents', 'Missions', 'casquettes', 'archives', 'moteur', '***']) refuse(() => c.creerNeurone(BRAIN, { titre: 'Mal rangé', zone: 'autre', dossier, sous_dossier: mauvais }));
  refuse(() => c.creerNeurone(BRAIN, { titre: 'Mal rangé', zone: 'autre', dossier: '00_systeme/moteur', sous_dossier: 'ici' }), /dossier/);
  refuse(() => c.creerNeurone(BRAIN, { titre: 'Mal rangé', zone: 'autre', dossier: '01_domaines/vie-perso', sous_dossier: 'ici' }), /dossier/);
  assert.deepEqual(fs.readdirSync(path.join(BRAIN, dossier)).sort(), avant, 'aucun refus n\'a créé de dossier');
  assert.deepEqual(fs.readdirSync(DEHORS), ['ailleurs.md']);
  for (const f of [r.cree, r2.cree]) c.archiverNeurone(BRAIN, f);
});

test('retirer : le fichier part dans archives/, rien n\'est effacé, la structure du Brain ne se retire pas', () => {
  const rel = `${DOMAINE}/departements/clients/objection-trop-cher.md`;
  const avant = lu(rel);
  const r = c.archiverNeurone(BRAIN, rel);
  assert.match(r.archive, /^archives\/cerveau\/\d{4}-\d\d-\d\d\/01_domaines\/entreprise-atelier-essai\/departements\/clients\/objection-trop-cher\.md$/);
  assert.ok(!la(rel)); assert.equal(lu(r.archive), avant, 'le contenu est intact dans les archives');
  assert.ok(!c.carte(BRAIN).neurones.some((n) => n.id === rel || n.id.startsWith('archives/')));
  refuse(() => c.archiverNeurone(BRAIN, rel), /n'existe plus/);
  for (const pilier of ['AGENTS.md', '00_systeme/personnalite.md', `${DOMAINE}/domaine.md`, `${DOMAINE}/decisions.md`, `${DOMAINE}/memoire.md`, `${DOMAINE}/casquettes/ceo/role.md`, `${DOMAINE}/projets/lancer-le-printemps/projet.md`]) {
    refuse(() => c.archiverNeurone(BRAIN, pilier), /structure du Brain/); assert.ok(la(pilier));
  }
  // Une note née dans le cerveau se retire même du profil ; un fichier du socle, non.
  const note = c.creerNeurone(BRAIN, { titre: 'Ma mission', zone: 'identite', dossier: '00_systeme/moi' }).cree;
  assert.equal(c.lireNeurone(BRAIN, note).retirable, true); assert.equal(c.lireNeurone(BRAIN, '00_systeme/moi/identite.md').retirable, false);
  assert.ok(la(c.archiverNeurone(BRAIN, note).archive)); refuse(() => c.archiverNeurone(BRAIN, '00_systeme/moi/identite.md'), /structure du Brain/);
  // Un agent part entier, par le moteur : le registre l'oublie, ses fichiers restent dans archives/.
  const agent = c.archiverNeurone(BRAIN, `${DOMAINE}/casquettes/ceo/agents/veille-jardins/agent.md`);
  assert.equal(agent.agent, 'veille-jardins'); assert.ok(la(`${agent.archive}/agent.md`)); assert.ok(!listerAgents(BRAIN).some((x) => x.nom === 'veille-jardins'));
});

test('les zones : celles de l\'incubateur ne bougent pas, on ajoute et on retire les siennes', () => {
  const z = c.ajouterZone(BRAIN, { nom: 'Chantiers de jardin', lobe: 'operations', aide: 'Mes chantiers' });
  assert.equal(z.id, 'chantiers-de-jardin'); assert.equal(z.perso, true);
  assert.equal(c.listerZones(BRAIN).length, 28);
  refuse(() => c.ajouterZone(BRAIN, { nom: 'Chantiers de jardin', lobe: 'operations' }), /déjà/);
  refuse(() => c.ajouterZone(BRAIN, { nom: 'Offres', lobe: 'offre' }), /déjà/);
  refuse(() => c.ajouterZone(BRAIN, { nom: 'Sans lobe', lobe: 'ailleurs' }), /lobe/);
  refuse(() => c.ajouterZone(BRAIN, { nom: 'x', lobe: 'offre' }), /nom/);
  const rel = `${DOMAINE}/departements/produits/tarifs.md`;
  c.ecrireNeurone(BRAIN, rel, { empreinte: c.lireNeurone(BRAIN, rel).empreinte, zone: 'chantiers-de-jardin' });
  assert.equal(c.carte(BRAIN).neurones.find((n) => n.id === rel).zone, 'chantiers-de-jardin');
  refuse(() => c.retirerZone(BRAIN, 'offres'), /Seules les zones que tu as ajoutées/);
  c.retirerZone(BRAIN, 'chantiers-de-jardin');
  assert.equal(c.listerZones(BRAIN).length, 27);
  assert.equal(c.carte(BRAIN).neurones.find((n) => n.id === rel).zone, 'produits', 'le neurone retourne dans la zone de son dossier');
  assert.ok(la(rel), 'retirer une zone ne touche à aucun fichier');
});

test('par l\'interface : le code d\'accès est exigé, retirer demande une confirmation, la 3D est servie par l\'interface elle-même', async () => {
  const code = 'd'.repeat(48); const port = 4417;
  const interfaceJarvis = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env: { ...process.env, BRAIN_OS_INTERFACE_CODE: code }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel('/api/v1/cerveau', undefined, 'z'.repeat(48))).statut, 401);
    assert.equal((await appel('/api/v1/cerveau/enregistrer', { id: 'AGENTS.md', empreinte: 'x', contenu: 'x' }, 'z'.repeat(48))).statut, 401);
    const k = await appel('/api/v1/cerveau');
    assert.equal(k.statut, 200); assert.equal(k.json.zones.length, 27); assert.ok(k.json.neurones.length > 20);
    const rel = `${DOMAINE}/departements/clients/personas.md`;
    const n = await appel(`/api/v1/cerveau/neurone?id=${encodeURIComponent(rel)}`);
    assert.match(n.json.contenu, /Client idéal/);
    for (const id of ['../dehors/ailleurs.md', '00_systeme/moteur/brain.md', '01_domaines/vie-perso/sante/bilan.md']) assert.equal((await appel(`/api/v1/cerveau/neurone?id=${encodeURIComponent(id)}`)).statut, 400);
    assert.equal((await appel('/api/v1/cerveau/enregistrer', { id: rel, empreinte: n.json.empreinte, contenu: '# Client idéal\n\nSophie, 34 ans.\n' })).statut, 200);
    assert.equal(lu(rel), '# Client idéal\n\nSophie, 34 ans.\n');
    assert.equal((await appel('/api/v1/cerveau/enregistrer', { id: rel, empreinte: n.json.empreinte, contenu: 'trop tard' })).statut, 400);
    assert.equal((await appel('/api/v1/cerveau/enregistrer', { id: rel, empreinte: 12, contenu: 'x' })).statut, 400);
    const cree = await appel('/api/v1/cerveau/creer', { neurone: { titre: 'Parcours d’achat', zone: 'clients', dossier: `${DOMAINE}/departements/clients` } });
    assert.equal(cree.json.cree, `${DOMAINE}/departements/clients/parcours-d-achat.md`);
    assert.equal((await appel('/api/v1/cerveau/archiver', { id: cree.json.cree })).statut, 400, 'sans confirmation, rien ne part');
    assert.ok(la(cree.json.cree));
    assert.match((await appel('/api/v1/cerveau/archiver', { id: cree.json.cree, confirme: true })).json.archive, /^archives\/cerveau\//);
    assert.ok(!la(cree.json.cree));
    assert.equal((await appel('/api/v1/cerveau/inconnu', { x: 1 })).statut, 404);
    // Les fichiers de la vue : servis par l'interface, avec le bon type, et rien d'autre du dossier.
    for (const [f, type] of [['/cerveau.js', 'text/javascript'], ['/cerveau-scene.js', 'text/javascript'], ['/vendor/three.min.js', 'text/javascript'], ['/cerveau.css', 'text/css']]) {
      const r = await fetch(`${base}${f}`); assert.equal(r.status, 200, f); assert.ok(r.headers.get('content-type').startsWith(type), f);
      assert.match(r.headers.get('content-security-policy'), /script-src 'self'/); await r.arrayBuffer();
    }
    for (const f of ['/vendor/three.LICENCE.txt', '/vendor/', '/vendor/..%2f..%2fserveur.mjs', '/routes/cerveau.mjs']) assert.equal((await fetch(`${base}${f}`)).status, 404, f);
  } finally { interfaceJarvis.kill(); }
});

test('la vue : rien ne vient d\'internet, la bibliothèque 3D est embarquée avec sa licence, le réglage « moins d\'animations » est respecté', async () => {
  const lire = (f) => fs.readFileSync(path.join(PUBLIC, f), 'utf8');
  const scene = lire('cerveau-scene.js'); const vue = lire('cerveau.js'); const style = lire('cerveau.css'); const page = lire('index.html');
  assert.deepEqual([...scene.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['/vendor/three.min.js'], 'un seul import, embarqué');
  for (const t of [scene, vue, style]) assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/, 'aucune adresse extérieure');
  // La règle de sécurité de l'interface interdit le style écrit dans la page : la vue passe par des classes.
  assert.doesNotMatch(vue, /\bstyle:\s|setAttribute\('style'|innerHTML|insertAdjacentHTML/);
  assert.match(page, /<script src="\/cerveau\.js"><\/script>\s*<script src="\/app\.js">/, 'chargé avant app.js'); assert.match(page, /href="\/cerveau\.css"/);
  assert.match(scene, /prefers-reduced-motion: reduce/); assert.match(style, /@media \(prefers-reduced-motion: reduce\)/); assert.match(vue, /prefers-reduced-motion: reduce/);
  assert.match(fs.readFileSync(path.join(PUBLIC, 'vendor/three.LICENCE.txt'), 'utf8'), /The MIT License[\s\S]*three\.js authors/);
  assert.ok(fs.statSync(path.join(PUBLIC, 'vendor/three.min.js')).size < 700 * 1024, 'la bibliothèque reste sous 700 Ko');
  // Le filtre par entreprise se fait dans la page, sur la carte déjà reçue : ce qui n'est dans aucune entreprise reste visible.
  assert.match(vue, /const entrepriseDe = \(id\) => \{ const m = \/\^01_domaines\\\/\(\[\^\/\]\+\)\\\/\//); assert.match(vue, /return !e \|\| e === filtre;/);
  assert.match(vue, /brut\.domaines\.length > 1 \? choix\('Voir une seule entreprise'/, 'le menu n\'apparaît qu\'avec deux entreprises');
  // L'atelier de modification est posé par rapport à la page entière.
  assert.match(style, /\.cerveau-fenetre\.atelier \{ position: fixed; inset: 16px;[^}]*max-width: none; max-height: none;/);
  // Le bouton ouvre l'accueil en vignettes ; la scène 3D n'est chargée que pour le voyage, et rendue en revenant.
  const ouverture = vue.slice(vue.indexOf('async function ouvrir()'), vue.indexOf('async function eveiller()'));
  assert.match(ouverture, /mode = 'accueil';[^\n]*\n\s*dessinerAccueil\(\);/); assert.doesNotMatch(ouverture, /cerveau-scene/, 'pas de 3D à l\'ouverture');
  assert.match(vue, /function accueillir\(\) \{[\s\S]{0,120}eteindre\(\);/);
  // Trois vues, deux rangements, des filtres gardés dans le navigateur ; un fichier tenu par le moteur s'ouvre en lecture seule.
  assert.match(vue, /const VUES = \[\['vignettes', 'Vignettes', 'grille'\], \['liste', 'Liste', 'liste'\], \['tableau', 'Tableau', 'colonnes'\]\];/);
  assert.match(vue, /const RANGEMENTS = \[\['zones', 'Catégories', 'etincelle'\], \['dossiers', 'Dossiers', 'dossier'\]\];/);
  assert.match(vue, /localStorage\.setItem\(PREFS, JSON\.stringify\(reglages\)\)/);
  assert.match(vue, /if \(complet\.lecture_seule\) lecture\(complet\); else editeur\(complet\);/);
  assert.match(style, /\.cerveau-accueil \{ position: absolute; inset: 0;/);
  // L'accueil porte l'habillage de l'interface (ses couleurs, donc blanc en mode clair) ; le voyage 3D retire cette classe.
  assert.match(vue, /class: 'cerveau en-accueil'/); assert.match(vue, /mode = 'voyage'; racine\.classList\.remove\('en-accueil'\);/);
  assert.match(style, /:root\[data-mode="clair"\] \.cerveau\.en-accueil \{ background: #fff; \}/);
  assert.match(style, /\.cerveau\.en-accueil \.cerveau-fenetre \{[^}]*background: var\(--bulle\); color: var\(--texte\);/);
  // Chaque catégorie de l'incubateur a son dessin, tracé par la page.
  const dessins = vue.slice(vue.indexOf('const DESSINS = {'), vue.indexOf('const dessin = '));
  for (const z of (await charger('cerveau.mjs')).ZONES) assert.match(dessins, new RegExp(`\\n      ${z.id}: 'M`), `un dessin pour ${z.id}`);
});
