// Tests de l'univers « Bras droit » : la bibliothèque des compétences (tous les skills, rangés par rayon, avec leur état)
// et les missions (des skills enchaînés, dessinés en Gantt). Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-competences-'));
const BRAIN = path.join(TMP, 'Mon Brain');
const CLAUDE = path.join(TMP, 'claude');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
process.env.CLAUDE_CONFIG_DIR = CLAUDE;
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, f)).href);
const { installer } = await charger('lib/squelette.mjs');
const { bibliotheque, ficheCompetence } = await charger('lib/competences.mjs');
const pr = await charger('lib/process.mjs');
const { lireCompetences, ecrireCompetences } = await charger('interface/routes/competences.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

const lireTexte = (f) => fs.readFileSync(f, 'utf8');
const donnees = JSON.parse(lireTexte(path.join(MOTEUR, 'competences.json')));
const skillsDuDepot = fs.readdirSync(path.join(RACINE, 'plugins')).flatMap((p) => fs.readdirSync(path.join(RACINE, 'plugins', p, 'skills')).map((s) => `${p}/${s}`));

// Claude Code « a installé » le socle (dans un faux dossier de plugin) mais pas le pack Patrimoine & Vie.
const installePlugin = path.join(TMP, 'plugin-brain');
fs.mkdirSync(path.join(installePlugin, 'skills', 'memoire'), { recursive: true });
fs.writeFileSync(path.join(installePlugin, 'skills', 'memoire', 'SKILL.md'), '---\nname: memoire\ndescription: x\n---\n\n# Retenir\n\n- une <script>étape</script>\n');
fs.mkdirSync(path.join(CLAUDE, 'plugins'), { recursive: true });
fs.writeFileSync(path.join(CLAUDE, 'plugins', 'installed_plugins.json'), JSON.stringify({ plugins: { 'brain@brain-os': [{ version: '1.38.0', installPath: installePlugin }] } }));

test('la bibliothèque contient chaque skill du dépôt, une seule fois, avec un rayon, un type et une phrase d\'essai', () => {
  const vus = donnees.competences.map((c) => `${c.plugin}/${c.nom}`);
  assert.deepEqual([...vus].sort(), [...skillsDuDepot].sort());
  const rayons = new Set(donnees.categories.map((c) => c.id)); const types = new Set(donnees.types.map((t) => t.id));
  assert.deepEqual([...types], ['outil', 'connaissance', 'process']);
  for (const c of donnees.competences) {
    assert.ok(rayons.has(c.categorie), `${c.nom} : rayon ${c.categorie}`); assert.ok(types.has(c.type), `${c.nom} : type ${c.type}`);
    assert.ok(c.titre && c.titre !== c.nom.replace(/-/g, ' ') || /^[A-Z]/.test(c.titre), c.nom);
    assert.ok(c.resume.length > 20, c.nom); assert.ok(c.essayer, `${c.nom} : phrase d'essai`); assert.doesNotMatch(c.resume, /À utiliser/);
  }
  assert.equal(donnees.competences.find((c) => c.nom === 'missions').type, 'process');
});

test('chez un élève : installée, disponible, créée pour ce Brain, ou à ranger', () => {
  fs.mkdirSync(path.join(BRAIN, '03_skills', 'devis-jardin'), { recursive: true });
  fs.writeFileSync(path.join(BRAIN, '03_skills', 'devis-jardin', 'SKILL.md'), '---\nname: devis-jardin\ndescription: Prépare un devis de jardin. À utiliser pour « fais un devis ».\ncategorie: entreprise\ntype: outil\n---\n\n# Devis\n');
  fs.mkdirSync(path.join(BRAIN, '03_skills', 'sans-rayon'), { recursive: true });
  fs.writeFileSync(path.join(BRAIN, '03_skills', 'sans-rayon', 'SKILL.md'), '---\nname: sans-rayon\ndescription: Un skill sans rayon.\ncategorie: n-importe-quoi\n---\n');
  const b = bibliotheque(BRAIN);
  assert.equal(b.etat_connu, true);
  const par = (n) => b.competences.find((c) => c.nom === n);
  assert.equal(par('memoire').installe, true); assert.equal(par('memoire').commande, '');
  assert.equal(par('budget-perso').installe, false); assert.equal(par('budget-perso').commande, 'claude plugin install brain-vie@brain-os');
  const devis = par('devis-jardin');
  assert.deepEqual([devis.origine, devis.categorie, devis.type, devis.installe, devis.essayer], ['perso', 'entreprise', 'outil', true, 'fais un devis']);
  assert.equal(par('sans-rayon').categorie, 'a-ranger');
  assert.ok(b.categories.some((c) => c.id === 'a-ranger')); assert.ok(b.origines.some((o) => o.id === 'perso'));
});

test('sans fichier des plugins de Claude Code, l\'état est inconnu (jamais deviné)', () => {
  const avant = process.env.CLAUDE_CONFIG_DIR; process.env.CLAUDE_CONFIG_DIR = path.join(TMP, 'rien');
  try { const b = bibliotheque(BRAIN); assert.equal(b.etat_connu, false); assert.ok(b.competences.filter((c) => c.origine !== 'perso').every((c) => c.installe === null)); } finally { process.env.CLAUDE_CONFIG_DIR = avant; }
});

test('la fiche lit le texte du skill installé, et refuse un nom qui sort de la bibliothèque', () => {
  const f = ficheCompetence(BRAIN, 'memoire');
  assert.equal(f.source, 'installe'); assert.match(f.corps, /^# Retenir/); assert.doesNotMatch(f.corps, /^---/);
  assert.equal(ficheCompetence(BRAIN, 'devis-jardin').source, 'brain');
  for (const mauvais of ['../secret', 'MEMOIRE', '', 'nexiste-pas']) assert.throws(() => ficheCompetence(BRAIN, mauvais), /Compétence inconnue/);
});

const PLAN = { nom: 'Après un appel <b>client</b>', but: 'Ne rien perdre', declencheur: 'traite mon appel', etapes: [
  { id: 'e1', titre: 'Résumer', skill: 'notes-appel', apres: [], duree: 2 },
  { id: 'e2', titre: 'Fiche contact', skill: 'reseau', apres: ['e1'] },
  { id: 'e3', titre: 'Tâches', skill: 'a-faire', apres: ['e1'], duree: 3 },
  { id: 'e4', titre: 'Relance', skill: 'relances', apres: ['e2', 'e3'], accord: true, consigne: 'Ne l\'envoie pas' },
] };

test('le Gantt : une étape commence quand tout ce qu\'elle attend est fini', () => {
  const p = pr.calculerPlan(pr.nettoyer(PLAN).etapes);
  const de = (id) => p.etapes.find((e) => e.id === id);
  assert.deepEqual([de('e1').debut, de('e1').fin, de('e2').debut, de('e3').debut, de('e3').fin, de('e4').debut, de('e4').fin], [0, 2, 2, 2, 5, 5, 6]);
  assert.equal(p.total, 6); assert.deepEqual(p.etapes.map((e) => e.rang), [1, 2, 3, 4]);
});

test('un plan faux est refusé : boucle, lien vers rien, skill au nom étrange, trop long', () => {
  const avec = (etapes) => ({ nom: 'X', etapes });
  assert.throws(() => pr.nettoyer(avec([{ id: 'e1', titre: 'A', apres: ['e2'] }, { id: 'e2', titre: 'B', apres: ['e1'] }])), /tournent en rond/);
  assert.throws(() => pr.nettoyer(avec([{ id: 'e1', titre: 'A', apres: ['e9'] }])), /n'existe pas/);
  assert.throws(() => pr.nettoyer(avec([{ id: 'e1', titre: 'A', apres: ['e1'] }])), /n'existe pas/);
  assert.throws(() => pr.nettoyer(avec([{ id: 'e1', titre: 'A', skill: '../../x' }])), /nom de skill/);
  assert.throws(() => pr.nettoyer(avec([{ id: 'x1', titre: 'A' }])), /identifiant/);
  assert.throws(() => pr.nettoyer(avec([{ id: 'e1', titre: 'A', duree: 0 }])), /durée/);
  assert.throws(() => pr.nettoyer(avec(Array.from({ length: 31 }, (_, i) => ({ id: `e${i + 1}`, titre: 'A' })))), /30 étapes/);
  assert.throws(() => pr.nettoyer({ nom: '  ', etapes: [] }), /à remplir/);
});

test('enregistrer une mission écrit son plan et un SKILL.md que l\'assistant sait suivre', () => {
  const r = ecrireCompetences(BRAIN, '/api/v1/competences/mission/enregistrer', { mission: PLAN });
  assert.equal(r.id, 'apres-un-appel-client');
  const d = path.join(BRAIN, '03_skills/process', r.id);
  const skill = lireTexte(path.join(d, 'SKILL.md'));
  assert.match(skill, new RegExp(`^---\\nname: ${r.id}\\ndescription: Mission « Après un appel client »`));
  assert.match(skill, /À utiliser pour « traite mon appel »/);
  assert.match(skill, /2\. \*\*Fiche contact\*\* — skill `reseau` \(Réseau\)/);
  assert.match(skill, /Peut se faire en même temps que l'étape 3/);
  assert.match(skill, /Consigne de la personne : « Ne l'envoie pas »/);
  assert.match(skill, /Arrête-toi : montre le résultat et attends son accord/);
  assert.doesNotMatch(skill, /<b>/);
  // Elle apparaît dans la bibliothèque, au rayon « Tes missions », et dans la liste.
  const b = lireCompetences(BRAIN, '/api/v1/competences', new URLSearchParams());
  const m = b.competences.find((c) => c.nom === r.id);
  assert.deepEqual([m.categorie, m.type, m.mission.etapes, m.mission.total], ['missions', 'process', 4, 6]);
  assert.equal(b.categories[0].id, 'missions');
  // Le registre des skills perso ne la prend pas pour un skill ordinaire.
  assert.ok(!b.competences.some((c) => c.nom === 'process'));
  // Modifier garde l'identifiant ; un deuxième plan du même nom en reçoit un autre.
  const r2 = ecrireCompetences(BRAIN, '/api/v1/competences/mission/enregistrer', { mission: { ...PLAN, id: r.id, but: 'Autre but' } });
  assert.equal(r2.id, r.id); assert.equal(r2.but, 'Autre but');
  assert.equal(ecrireCompetences(BRAIN, '/api/v1/competences/mission/enregistrer', { mission: PLAN }).id, `${r.id}-2`);
  assert.throws(() => ecrireCompetences(BRAIN, '/api/v1/competences/mission/enregistrer', { mission: { ...PLAN, id: '../../00_systeme' } }), /Process inconnu/);
  assert.throws(() => ecrireCompetences(BRAIN, '/api/v1/competences/mission/enregistrer', { mission: { ...PLAN, id: 'inconnue' } }), /Process inconnu/);
});

test('retirer une mission demande la confirmation, et la range dans les archives sans rien effacer', () => {
  const id = 'apres-un-appel-client-2';
  assert.throws(() => ecrireCompetences(BRAIN, '/api/v1/competences/mission/archiver', { id }), /Demande invalide/);
  const r = ecrireCompetences(BRAIN, '/api/v1/competences/mission/archiver', { id, confirme: true });
  assert.match(r.archive, /^archives\/skills\/process\/apres-un-appel-client-2-\d{4}-\d{2}-\d{2}$/);
  assert.ok(fs.existsSync(path.join(BRAIN, r.archive, 'process.json')));
  assert.ok(!fs.existsSync(path.join(BRAIN, '03_skills/process', id)));
  assert.equal(lireCompetences(BRAIN, '/api/v1/competences/missions', new URLSearchParams()).missions.length, 1);
  assert.equal(lireCompetences(BRAIN, '/api/v1/competences/inconnue', new URLSearchParams()), undefined);
});

test('les modèles de mission ne citent que des skills qui existent, et sont des plans valides', () => {
  const noms = new Set(donnees.competences.map((c) => c.nom));
  for (const m of pr.MODELES) { pr.nettoyer(m); for (const e of m.etapes) assert.ok(noms.has(e.skill), `${m.id} : ${e.skill}`); }
});

test('l\'interface : deux espaces dans l\'univers « Bras droit », un rond sur l\'accueil, rien d\'injecté', () => {
  const pub = path.join(MOTEUR, 'interface/public');
  const js = lireTexte(path.join(pub, 'app.js')); const vue = lireTexte(path.join(pub, 'competences.js')); const style = lireTexte(path.join(pub, 'competences.css')); const page = lireTexte(path.join(pub, 'index.html'));
  const serveur = lireTexte(path.join(MOTEUR, 'interface/serveur.mjs'));
  assert.match(js, /\['competences', 'Compétences', 'livres'\], \['missions', 'Missions', 'mission'\]/);
  assert.match(js, /\['assistant', 'Bras droit', \['competences', 'missions'\]\]/);
  assert.match(js, /const ronds = \[[^\]]*'competences'/, 'un rond sur l\'accueil');
  assert.ok(page.indexOf('/competences.js') > 0 && page.indexOf('/competences.js') < page.indexOf('/cerveau.js'), 'chargé avant cerveau.js et app.js');
  assert.match(page, /href="\/competences\.css"/); assert.match(serveur, /'\/competences\.css'/); assert.match(serveur, /'\/competences\.js'/);
  for (const t of [vue, style]) assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/, 'aucune adresse extérieure');
  // Les textes des skills s'affichent comme du texte : pas de HTML injecté, pas de style écrit dans la page.
  assert.doesNotMatch(vue, /innerHTML|insertAdjacentHTML|outerHTML|\bstyle:\s|setAttribute\('style'|eval\(|new Function/);
  assert.match(style, /@media \(prefers-reduced-motion: reduce\)/); assert.match(style, /@media \(max-width: 720px\)/);
  assert.match(style, /:root\[data-mode="clair"\]/);
  assert.match(vue, /'aria-modal': 'true'/); assert.match(vue, /e\.key === 'Escape'/); assert.match(vue, /role: 'status', 'aria-live': 'polite'/);
  // Retirer une mission demande confirmation, et l'envoi au moteur le dit.
  assert.match(vue, /window\.confirm\(`Retirer la mission[^]*confirme: true/);
});
