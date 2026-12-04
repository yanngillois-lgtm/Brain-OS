// Tests du moteur Brain OS. Lancer : node --test tests/
// Chaque test travaille dans un dossier temporaire : rien ne touche à un vrai Brain.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-test-'));
const PRIVE = path.join(TMP, 'prive');
const BRAIN = path.join(TMP, 'Mon Brain'); // un espace exprès : les chemins de Windows en ont souvent

// Un faux « claude » pour tester les routines sans appeler l'IA.
const FAUX = path.join(TMP, 'faux-claude.mjs');
fs.writeFileSync(FAUX, `#!/usr/bin/env node
import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2);
if (a[0] === '--version') { console.log('0.0.0 (faux)'); process.exit(0); }
if (a[0] === 'plugin') {
  // Comme Claude Code : il tient la liste des plugins installés dans son dossier de réglages.
  const f = path.join(process.env.CLAUDE_CONFIG_DIR, 'plugins', 'installed_plugins.json');
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (a[1] === 'install') d.plugins[a[2]] = [{ scope: 'user', installPath: 'x', version: '9.9.1' }];
  if (a[1] === 'uninstall') delete d.plugins[a[2]];
  if (a[1] === 'update' && d.plugins[a[2]]) d.plugins[a[2]][0].version = '9.9.1';
  fs.writeFileSync(f, JSON.stringify(d));
  process.exit(0);
}
let e=''; process.stdin.on('data',d=>e+=d); process.stdin.on('end',()=>{
  process.stdout.write(JSON.stringify({is_error:false,result:'Fait.\\nNOTIFICATION: '+(e.includes('pouls')?'RIEN':'Trois priorités aujourd\\'hui.'),total_cost_usd:0.02,session_id:'s1'}));
});`);
fs.chmodSync(FAUX, 0o755);
// Sous Windows, un script ne se lance pas tout seul : on passe par node.
const CLAUDE = process.platform === 'win32' ? `node "${FAUX}"` : FAUX;
// Le dossier de réglages d'un faux Claude Code, et un faux dépôt : les tests ne touchent ni au vrai Claude Code ni à internet.
const REGLAGES_CLAUDE = path.join(TMP, 'reglages-claude');
fs.mkdirSync(path.join(REGLAGES_CLAUDE, 'plugins'), { recursive: true });
fs.writeFileSync(path.join(REGLAGES_CLAUDE, 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: { 'brain@brain-os': [{ scope: 'user', installPath: 'x', version: '1.0.0' }], 'autre@ailleurs': [{ scope: 'user', installPath: 'y', version: '3.0.0' }] } }));
const DEPOT = path.join(TMP, 'depot du kit');
const ISOLE = { BRAIN_OS_PRIVE: PRIVE, BRAIN_OS_CLAUDE: CLAUDE, BRAIN_OS_AUTOMATIQUE: '', CLAUDE_CONFIG_DIR: REGLAGES_CLAUDE, BRAIN_OS_DEPOT: DEPOT };

function brain(args, { dans = BRAIN, env = {}, entree } = {}) {
  const r = spawnSync(process.execPath, [MOTEUR, ...args], {
    cwd: fs.existsSync(dans) ? dans : TMP, encoding: 'utf8', input: entree,
    env: { ...process.env, ...ISOLE, ...env },
  });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* texte */ }
  return { code: r.status, sortie: r.stdout, erreur: r.stderr, json };
}
const lire = (f) => fs.readFileSync(path.join(BRAIN, f), 'utf8');
const existe = (f) => fs.existsSync(path.join(BRAIN, f));

test('installer crée le squelette, sans les parties non consenties', () => {
  const profil = path.join(TMP, 'profil.json');
  fs.writeFileSync(profil, JSON.stringify({
    prenom: 'Léa', assistant: 'Jarvis', activite: 'Coach en reconversion', ville: 'Nantes', ecriture: 'garder',
    domaines: [{ nom: 'Coaching Léa', resume: 'Accompagner les salariés vers l\'indépendance', projets: [{ nom: 'Programme 6 semaines', modele: 'lancer-offre' }] }],
    consentements: { sante: { accord: 'oui' }, finances: { accord: 'non' } },
  }));
  const r = brain(['installer', BRAIN, '--profil', `@${profil}`], { dans: TMP });
  assert.equal(r.code, 0, r.erreur);
  for (const f of ['AGENTS.md', 'CLAUDE.md', '.gitignore', '00_systeme/brain.json', '00_systeme/moteur/brain.mjs', '00_systeme/moi/identite.md',
    '00_systeme/moi/consentements.md', '01_domaines/entreprise-coaching-lea/domaine.md', '01_domaines/entreprise-coaching-lea/casquettes/marketing/role.md',
    '01_domaines/entreprise-coaching-lea/projets/programme-6-semaines/feuille-de-route.md', '01_domaines/vie-perso/sante/_index.md', '05_registre/agents.md', '00_systeme/niveaux-orchestration.md']) {
    assert.ok(existe(f), `manque ${f}`);
  }
  assert.ok(!existe('01_domaines/finances-patrimoine'), 'les finances n\'ont pas été consenties');
  assert.ok(!existe('00_systeme/moi/introspection'), 'l\'introspection n\'a pas été consentie');
  assert.match(lire('AGENTS.md'), /Le Brain de Léa/);
  assert.doesNotMatch(lire('AGENTS.md'), /\{\{/, 'il reste une case non remplie');
  assert.match(lire('00_systeme/moi/ma-voix/ecriture.md'), /^mode: garder$/m);
  assert.equal(brain(['installer', BRAIN], { dans: TMP }).code, 1, 'on ne réinstalle pas par-dessus un Brain');
});

test('agent › mission › exemple réussi, et le registre suit', () => {
  let r = brain(['agent', 'creer', '--nom', 'Veille pubs', '--casquette', 'marketing', '--role', 'Analyser les publicités des concurrents', '--declencheurs', 'pubs, concurrents, Meta Ads']);
  assert.equal(r.code, 0, r.erreur);
  const base = '01_domaines/entreprise-coaching-lea/casquettes/marketing/agents/veille-pubs';
  for (const f of ['agent.md', 'contexte.md', 'memoire.md', 'exemples.md']) assert.ok(existe(`${base}/${f}`));
  assert.ok(existe('.claude/agents/veille-pubs.md'));
  assert.match(lire('05_registre/agents.md'), /\| veille-pubs \| Coaching Léa › marketing \| Analyser les publicités des concurrents \| pubs, concurrents, Meta Ads \| permanent \|/);
  assert.equal(brain(['agent', 'creer', '--nom', 'veille-pubs', '--casquette', 'marketing']).code, 1, 'pas de doublon');
  assert.equal(brain(['agent', 'creer', '--nom', 'envoi-mails', '--casquette', 'marketing', '--agit']).code, 1, 'un agent qui agit demande l\'accord');
  assert.equal(brain(['agent', 'creer', '--nom', 'redacteur', '--casquette', 'marketing', '--modele', 'scenario']).code, 0);
  assert.match(lire('01_domaines/entreprise-coaching-lea/casquettes/marketing/agents/redacteur/agent.md'), /ma-voix\/ecriture\.md/);

  r = brain(['mission', 'creer', '--agent', 'veille-pubs', '--titre', 'Pubs des coachs en novembre', '--avec', 'redacteur']);
  assert.equal(r.code, 0, r.erreur);
  const mission = r.json.mission;
  assert.ok(existe(`${mission}/mission.md`));
  assert.match(lire('04_espace-de-travail/missions-en-cours.md'), /Pubs des coachs en novembre/);
  assert.equal(brain(['mission', 'terminer', '--mission', mission, '--cout', '0.12']).code, 0);
  assert.doesNotMatch(lire('04_espace-de-travail/missions-en-cours.md'), /Pubs des coachs/);
  r = brain(['exemple', 'garder', '--mission', mission, '--pourquoi', 'Court, chiffré, avec 5 idées prêtes']);
  assert.equal(r.code, 0, r.erreur);
  assert.ok(existe(`${mission}/exemple-reussi.md`), 'l\'exemple vit dans sa mission');
  assert.match(lire(`${base}/exemples.md`), /\(missions\/.*\/exemple-reussi\.md\)/, 'l\'agent ne garde que le lien');
  assert.equal(r.json.total, 1);
});

test('les tableaux : ajout, doublon compté comme signal, filtre, retrait', () => {
  let r = brain(['donnees', 'ajouter', 'idees', '-'], { entree: JSON.stringify([{ titre: 'Lancer un podcast', domaine: 'entreprise-coaching-lea', certitude: 'haute' }, { titre: 'Atelier en présentiel', certitude: 'basse' }]) });
  assert.equal(r.json.ajoutees.length, 2);
  r = brain(['donnees', 'ajouter', 'idees', '-'], { entree: JSON.stringify({ titre: 'lancer un PODCAST' }) });
  assert.equal(r.json.ajoutees.length, 0);
  assert.equal(r.json.doublons[0].signal, 2, 'une idée qui revient est un signal');
  assert.equal(brain(['donnees', 'lister', 'idees', 'certitude=basse']).json.length, 1);
  assert.equal(brain(['donnees', 'lister', 'idees', 'titre~podcast']).json[0].id, 'i-0001');
  brain(['donnees', 'modifier', 'idees', 'i-0002', '-'], { entree: '{"statut":"abandonnee"}' });
  assert.equal(brain(['donnees', 'retirer', 'idees', 'i-0002']).code, 0);
  assert.ok(existe('02_partage/donnees/idees.corbeille.jsonl'), 'rien ne disparaît sans retour possible');
});

test('consentement : donner puis retirer un accord', () => {
  let r = brain(['consentement', 'introspection', 'oui', '--parler', 'sur-demande']);
  assert.equal(r.code, 0, r.erreur);
  assert.ok(existe('00_systeme/moi/introspection/_index.md'));
  fs.writeFileSync(path.join(BRAIN, '00_systeme/moi/introspection/croyances.md'), '# Croyances\n- je ne suis pas légitime pour vendre\n');
  r = brain(['consentement', 'introspection', 'non']);
  assert.deepEqual(r.json.donnees_a_traiter, ['00_systeme/moi/introspection'], 'le moteur ne supprime rien tout seul');
  const k = brain(['check', '--rapide']).json;
  assert.ok(k.constats.some((c) => c.categorie === 'consentement' && c.gravite === 'rouge'));
  brain(['consentement', 'introspection', 'oui']);
});

test('check : trouve un secret, un lien cassé, un doublon, un nom mal formé', () => {
  fs.mkdirSync(path.join(BRAIN, '02_partage/connaissances'), { recursive: true });
  fs.writeFileSync(path.join(BRAIN, '02_partage/connaissances/note.md'), `# Note\nMa clé : sk-ant-${'a'.repeat(30)}\nVoir [la fiche](absente.md).\n`);
  const long = 'Un texte assez long pour être comparé. '.repeat(10);
  fs.writeFileSync(path.join(BRAIN, '02_partage/connaissances/a.md'), long);
  fs.writeFileSync(path.join(BRAIN, '02_partage/connaissances/Été 2026.md'), long);
  const r = brain(['check']).json;
  const cat = (c, g) => r.constats.some((x) => x.categorie === c && x.gravite === g);
  assert.ok(cat('securite', 'rouge'), 'secret non trouvé');
  assert.ok(cat('liens', 'orange'), 'lien cassé non trouvé');
  assert.ok(cat('doublons', 'orange'), 'doublon non trouvé');
  assert.ok(cat('rangement', 'vert'), 'nom avec accent non trouvé');
  assert.ok(r.score < 100);
  assert.doesNotMatch(JSON.stringify(r), /sk-ant-a/, 'le check ne recopie jamais un secret');
  assert.match(brain(['check', '--rapport']).sortie, /score de santé/);
  for (const f of ['note.md', 'a.md', 'Été 2026.md']) fs.rmSync(path.join(BRAIN, '02_partage/connaissances', f));
});

test('coffre et sauvegarde : chiffrer, tester la restauration, restaurer ailleurs', () => {
  fs.writeFileSync(path.join(BRAIN, '01_domaines/vie-perso/sante/habitudes.md'), '# Habitudes\n- course à pied le mardi\n');
  const lieu = path.join(TMP, 'cloud');
  let r = brain(['sauvegarde', 'creer', '--vers', lieu]);
  assert.equal(r.code, 0, r.erreur);
  assert.ok(fs.existsSync(path.join(PRIVE, 'cle-coffre')) && fs.existsSync(path.join(PRIVE, 'kit-de-recuperation.html')));
  const coffre = fs.readFileSync(r.json.fichier);
  assert.ok(!coffre.includes('course à pied'), 'la sauvegarde doit être illisible sans la clé');
  r = brain(['sauvegarde', 'tester']);
  assert.equal(r.json.ok, true);
  const ailleurs = path.join(TMP, 'restaure');
  r = brain(['sauvegarde', 'restaurer', '--depuis', lieu, '--vers', ailleurs], { dans: TMP });
  assert.equal(r.code, 0, r.erreur);
  assert.match(fs.readFileSync(path.join(ailleurs, '01_domaines/vie-perso/sante/habitudes.md'), 'utf8'), /course à pied/);
  assert.equal(brain(['sauvegarde', 'restaurer', '--depuis', lieu, '--vers', ailleurs], { dans: TMP }).code, 1, 'on ne restaure jamais dans un dossier non vide');
  // Avec une mauvaise clé, rien ne s'ouvre.
  const autre = path.join(TMP, 'prive2');
  fs.mkdirSync(autre); fs.writeFileSync(path.join(autre, 'cle-coffre'), 'ab'.repeat(32));
  assert.equal(brain(['sauvegarde', 'restaurer', '--depuis', lieu, '--vers', path.join(TMP, 'r2')], { dans: TMP, env: { BRAIN_OS_PRIVE: autre } }).code, 1);
});

test('synchroniser : les parties sensibles ne partent jamais en clair, un secret bloque l\'envoi', () => {
  spawnSync('git', ['config', 'user.email', 'test@exemple.fr'], { cwd: BRAIN });
  spawnSync('git', ['config', 'user.name', 'Test'], { cwd: BRAIN });
  let r = brain(['synchroniser', '--sans-pousser']);
  assert.equal(r.json.envoye, true, JSON.stringify(r.json));
  const suivis = spawnSync('git', ['ls-files'], { cwd: BRAIN, encoding: 'utf8' }).stdout;
  assert.doesNotMatch(suivis, /^(01_domaines\/vie-perso|00_systeme\/moi\/introspection)/m, 'une partie sensible est suivie par git');
  assert.match(suivis, /sauvegardes\/sensibles\.coffre/, 'les parties sensibles partent chiffrées');
  assert.doesNotMatch(suivis, /etat\.json/);
  fs.writeFileSync(path.join(BRAIN, '02_partage/oups.md'), `jeton : ghp_${'A1b2'.repeat(10)}\n`);
  r = brain(['synchroniser', '--sans-pousser']);
  assert.equal(r.json.envoye, false);
  assert.equal(r.json.secrets[0].type, 'jeton GitHub');
  fs.rmSync(path.join(BRAIN, '02_partage/oups.md'));
});

test('routines : échéances, tic, rattrapage une seule fois, notification seulement si utile', async () => {
  const { derniereEcheance, tic } = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/lib/routines.mjs')).href);
  const lundi = new Date(2026, 10, 30, 10, 0); // lundi 30 novembre 2026, 10h
  assert.equal(derniereEcheance('chaque-jour 07:30', lundi).getHours(), 7);
  assert.equal(derniereEcheance('chaque-jour 18:00', lundi).getDate(), 29, 'pas encore 18h : la dernière échéance est hier');
  assert.equal(derniereEcheance('chaque-semaine lundi 09:00', lundi).getDate(), 30);
  assert.equal(derniereEcheance('chaque-semaine dimanche 18:00', lundi).getDate(), 29);
  assert.equal(derniereEcheance('chaque-mois 1 09:00', lundi).getMonth(), 10);
  assert.equal(derniereEcheance('toutes-les 30min 08:00-20:00', new Date(2026, 10, 30, 10, 47)).getMinutes(), 30);
  assert.equal(derniereEcheance('toutes-les 30min 08:00-20:00', new Date(2026, 10, 30, 6, 0)).getDate(), 29, 'avant 8h : le dernier créneau est celui de la veille');
  assert.equal(derniereEcheance('chaque-trimestre 2 10:00', lundi).getMonth(), 9);
  assert.equal(derniereEcheance('a-la-demande', lundi), null);

  process.env.BRAIN_OS_PRIVE = PRIVE;
  const lancees = [];
  const faux = (b, nom) => { lancees.push(nom); const e = JSON.parse(fs.readFileSync(path.join(b, '00_systeme/etat.json'), 'utf8')); e.routines[nom] = { dernier: new Date(2026, 10, 30, 10, 0).toISOString(), dernier_statut: 'ok' }; fs.writeFileSync(path.join(b, '00_systeme/etat.json'), JSON.stringify(e)); return { routine: nom }; };
  tic(BRAIN, { maintenant: new Date(2026, 10, 29, 12, 0), lancer: faux });
  assert.equal(lancees.length, 0, 'au premier tic, on ne rattrape pas le passé');
  tic(BRAIN, { maintenant: lundi, lancer: faux });
  assert.ok(lancees.includes('brief-du-matin') && lancees.includes('check-rapide'), `lancées : ${lancees}`);
  assert.ok(!lancees.includes('sauvegarde-chiffree'), 'une routine inactive ne tourne pas');
  const avant = lancees.length;
  tic(BRAIN, { maintenant: new Date(2026, 10, 30, 10, 10), lancer: faux });
  assert.equal(lancees.length, avant, 'une routine déjà rattrapée ne tourne pas deux fois');

  let r = brain(['routines', 'lancer', 'brief-du-matin']);
  assert.equal(r.json.statut, 'ok', r.erreur + r.sortie);
  assert.match(lire('04_espace-de-travail/notifications.md'), /Trois priorités/);
  r = brain(['routines', 'lancer', 'pouls']);
  assert.equal(r.json.notification, 'RIEN', 'le pouls ne dérange pas quand il n\'y a rien');
  assert.equal(brain(['budget']).json.depense, 0.04);
  assert.equal(brain(['routines', 'creer', 'ventes-du-lundi', '--demande', 'Résume mes ventes de la semaine', '--quand', 'chaque-semaine lundi 08:00']).code, 0);
  assert.equal(brain(['routines', 'creer', 'bancale', '--demande', 'x', '--quand', 'de temps en temps']).code, 1);
  assert.equal(brain(['routines', 'regler', 'brief-du-matin', '--quand', 'chaque-jour 07:00']).json.quand, 'chaque-jour 07:00');
});

test('mises à jour : nouveautés, installation choisie, données intactes, retour en arrière', () => {
  const actuelle = fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/VERSION'), 'utf8').trim();
  const neuf = path.join(TMP, 'moteur-9.9.0');
  fs.cpSync(path.join(RACINE, 'plugins/brain/moteur'), neuf, { recursive: true });
  fs.writeFileSync(path.join(neuf, 'VERSION'), '9.9.0\n');
  fs.writeFileSync(path.join(neuf, 'modeles/routines/nouvelle.md'), '---\ntype: routine\nnom: nouvelle\nquand: a-la-demande\nactif: oui\n---\n\nUne nouvelle routine.\n');
  fs.writeFileSync(path.join(neuf, 'nouveautes.json'), JSON.stringify([{ version: '9.9.0', elements: [
    { id: 'routine-nouvelle', type: 'nouveau', titre: 'Une nouvelle routine', actions: [{ type: 'routine', fichier: 'nouvelle.md' }] },
    { id: 'autre', type: 'amelioration', titre: 'Autre chose', actions: [{ type: 'routine', fichier: 'absente.md' }] }] }]));
  assert.equal(brain(['maj', 'verifier', '--depuis', neuf]).json.nouvelle_version, true);
  const n = brain(['maj', 'nouveautes', '--depuis', neuf]).json;
  assert.equal(n.elements.length, 2);
  const identite = lire('00_systeme/moi/identite.md');
  const r = brain(['maj', 'appliquer', '--depuis', neuf, '--elements', 'routine-nouvelle', '--jamais', 'autre']);
  assert.equal(r.code, 0, r.erreur);
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), '9.9.0');
  assert.ok(existe('00_systeme/routines/nouvelle.md'));
  assert.equal(lire('00_systeme/moi/identite.md'), identite, 'les données ne bougent pas');
  assert.equal(JSON.parse(lire('00_systeme/mises-a-jour.json')).elements.autre, 'jamais');
  assert.equal(brain(['maj', 'revenir']).json.revenu_a, actuelle);
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), actuelle);
  assert.equal(brain(['maj', 'reporter', '--jours', '7']).code, 0);
});

test('mises à jour sans étiquette : le dépôt avance, le Brain le voit, garde la copie hors de lui, et n\'installe rien seul', () => {
  const actuelle = fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/VERSION'), 'utf8').trim();
  // Un dépôt « en avance » : le même kit, un numéro plus grand, une routine en plus. Aucune étiquette.
  fs.cpSync(path.join(RACINE, 'plugins/brain/moteur'), path.join(DEPOT, 'plugins/brain/moteur'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, '.gitattributes'), path.join(DEPOT, '.gitattributes'));
  fs.cpSync(path.join(RACINE, '.claude-plugin'), path.join(DEPOT, '.claude-plugin'), { recursive: true });
  const m = path.join(DEPOT, 'plugins/brain/moteur');
  fs.writeFileSync(path.join(m, 'VERSION'), '9.9.1\n');
  fs.writeFileSync(path.join(m, 'modeles/routines/point-du-vendredi.md'), '---\ntype: routine\nnom: point-du-vendredi\nquand: a-la-demande\nactif: oui\n---\n\nLe point du vendredi.\n');
  const avant = JSON.parse(fs.readFileSync(path.join(m, 'nouveautes.json'), 'utf8'));
  fs.writeFileSync(path.join(m, 'nouveautes.json'), JSON.stringify([{ version: '9.9.1', elements: [
    { id: 'dans-le-moteur', type: 'amelioration', pack: 'essentiel', titre: 'Une amélioration du moteur', actions: [] },
    { id: 'point-du-vendredi', type: 'nouveau', pack: 'essentiel', titre: 'Le point du vendredi', actions: [{ type: 'routine', fichier: 'point-du-vendredi.md' }] }] }, ...avant]));
  const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=essai', '-c', 'user.email=essai@example.com', ...a], { cwd: DEPOT, encoding: 'utf8' }); assert.equal(r.status, 0, `git ${a[0]} : ${r.stderr}`); };
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'Brain OS 9.9.1');

  const sans = brain(['maj', 'verifier'], { env: { BRAIN_OS_DEPOT: path.join(TMP, 'nulle-part') } }).json;
  assert.equal(sans.joignable, false, 'un dépôt injoignable se dit, il ne casse rien');
  assert.equal(brain(['maj', 'etat']).json.a_jour, true, 'sans nouvelle version sous la main, rien à proposer');

  const v = brain(['maj', 'verifier']).json;
  assert.equal(v.disponible, '9.9.1');
  assert.equal(v.nouvelle_version, true);
  assert.equal(fs.readFileSync(path.join(PRIVE, 'kit/plugins/brain/moteur/VERSION'), 'utf8').trim(), '9.9.1', 'la copie du kit est gardée dans le dossier privé');
  assert.ok(!fs.existsSync(path.join(PRIVE, 'kit/.git')));
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), actuelle, 'vérifier n\'installe rien');

  let e = brain(['maj', 'etat']).json;
  assert.equal(e.disponible, '9.9.1');
  assert.deepEqual(e.elements.map((x) => x.id), ['dans-le-moteur', 'point-du-vendredi']);
  assert.deepEqual(e.plugins, [{ nom: 'brain', version: '1.0.0', a_jour: false }], 'seuls les plugins de Brain OS sont regardés');
  assert.match(brain(['maj', 'appliquer'], { env: ROUTINE }).erreur, /lorsque la personne est là/);
  assert.match(brain(['maj', 'plugins'], { env: ROUTINE }).erreur, /lorsque la personne est là/);
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), actuelle, 'une routine n\'installe jamais une mise à jour');

  // Elle installe, sans cocher la routine : celle-ci reste de côté, et s'ajoute plus tard.
  const identite = lire('00_systeme/moi/identite.md');
  const r = brain(['maj', 'appliquer']);
  assert.equal(r.code, 0, r.erreur);
  assert.equal(r.json.vers, '9.9.1');
  assert.equal(lire('00_systeme/moi/identite.md'), identite, 'les données ne bougent pas');
  assert.ok(!existe('00_systeme/routines/point-du-vendredi.md'));
  e = brain(['maj', 'etat']).json;
  assert.equal(e.a_jour, true);
  assert.deepEqual(e.en_attente.map((x) => x.id), ['point-du-vendredi']);
  assert.match(brain(['maj', 'ajouter', 'point-du-vendredi'], { env: ROUTINE }).erreur, /lorsque la personne est là/);
  assert.equal(brain(['maj', 'ajouter', 'point-du-vendredi']).code, 0);
  assert.ok(existe('00_systeme/routines/point-du-vendredi.md'));
  assert.equal(brain(['maj', 'etat']).json.en_attente.length, 0);

  // Les skills suivent : les plugins de Claude Code sont mis à jour, ou les lignes à copier sont données.
  const p = brain(['maj', 'plugins']).json;
  assert.equal(p.cli, true); assert.equal(p.ok, true, JSON.stringify(p));
  assert.equal(brain(['maj', 'etat']).json.plugins[0].a_jour, true);
  const main = brain(['maj', 'plugins'], { env: { BRAIN_OS_CLAUDE: path.join(TMP, 'pas-de-claude') } }).json;
  assert.equal(main.cli, false);
  assert.deepEqual(main.commandes, ['claude plugin marketplace update brain-os', 'claude plugin update brain@brain-os']);

  // Retour à la version d'avant : la nouvelle reste proposée (l'interface s'en sert plus bas).
  assert.equal(brain(['maj', 'revenir']).json.revenu_a, actuelle);
  assert.equal(brain(['maj', 'etat']).json.disponible, '9.9.1');
});

test('les packs : le catalogue, l\'installation par Claude Code, la ligne à copier sinon, et jamais sans la personne', () => {
  const l = brain(['packs', 'lister']).json;
  assert.deepEqual(l.packs.map((p) => p.id), ['entreprise', 'erp', '24h', 'studio', 'vie']);
  for (const p of l.packs) {
    assert.ok(p.titre && p.pour_qui && p.essayer && p.skills.length > 0, `fiche incomplète : ${p.id}`);
    assert.equal(p.skills.length, fs.readdirSync(path.join(RACINE, 'plugins', p.plugin, 'skills')).length, `le catalogue ne suit plus les skills de ${p.plugin}`);
    assert.equal(p.installe, false);
  }
  assert.deepEqual(l.packs.filter((p) => p.a_part).map((p) => p.id), ['24h'], 'le pack 24 h sur 24 est le seul à part');
  assert.equal(l.claude, true);
  assert.match(brain(['packs', 'installer', 'erp'], { env: ROUTINE }).erreur, /lorsque la personne est là/);
  assert.equal(brain(['packs', 'installer', 'inconnu']).code, 1);

  const main = brain(['packs', 'installer', 'erp'], { env: { BRAIN_OS_CLAUDE: path.join(TMP, 'pas-de-claude') } }).json;
  assert.equal(main.installe, false); assert.equal(main.cli, false);
  assert.equal(main.commande, 'claude plugin install brain-erp@brain-os');

  const r = brain(['packs', 'installer', 'erp']).json;
  assert.equal(r.installe, true, JSON.stringify(r));
  assert.ok(r.essayer);
  assert.ok(JSON.parse(lire('00_systeme/brain.json')).packs.includes('erp'), 'le Brain note le pack');
  assert.equal(brain(['packs', 'lister']).json.packs.find((p) => p.id === 'erp').installe, true);

  assert.match(brain(['packs', 'retirer', 'erp'], { env: ROUTINE }).erreur, /lorsque la personne est là/);
  assert.equal(brain(['packs', 'retirer', 'erp']).json.retire, true);
  assert.ok(!JSON.parse(lire('00_systeme/brain.json')).packs.includes('erp'));
  assert.equal(brain(['packs', 'lister']).json.packs.find((p) => p.id === 'erp').installe, false);

  // Un plugin installé qui n'est plus dans le kit publié part à la mise à jour des skills ; les plugins d'ailleurs ne sont pas touchés.
  const liste = path.join(REGLAGES_CLAUDE, 'plugins', 'installed_plugins.json');
  const d = JSON.parse(fs.readFileSync(liste, 'utf8'));
  d.plugins['brain-ancien@brain-os'] = [{ scope: 'user', installPath: 'z', version: '1.0.0' }];
  fs.writeFileSync(liste, JSON.stringify(d));
  const conf = JSON.parse(lire('00_systeme/brain.json')); conf.packs = [...(conf.packs || []), 'ancien'];
  fs.writeFileSync(path.join(BRAIN, '00_systeme/brain.json'), JSON.stringify(conf, null, 2));
  const ancien = brain(['maj', 'etat']).json.plugins.find((p) => p.nom === 'brain-ancien');
  assert.equal(ancien.retire, true);
  const sansClaude = brain(['maj', 'plugins'], { env: { BRAIN_OS_CLAUDE: path.join(TMP, 'pas-de-claude') } }).json;
  assert.ok(sansClaude.commandes.includes('claude plugin uninstall brain-ancien@brain-os'));
  const menage = brain(['maj', 'plugins']).json;
  assert.deepEqual(menage.retires, [{ plugin: 'brain-ancien', ok: true }]);
  const apres = JSON.parse(fs.readFileSync(liste, 'utf8')).plugins;
  assert.ok(!apres['brain-ancien@brain-os']);
  assert.ok(apres['brain@brain-os'] && apres['autre@ailleurs'], 'seul le plugin retiré du kit part');
  assert.ok(!JSON.parse(lire('00_systeme/brain.json')).packs.includes('ancien'));

  // Sans la liste de Claude Code, on ne devine pas : l'état est « inconnu ».
  const inconnu = brain(['packs', 'lister'], { env: { CLAUDE_CONFIG_DIR: path.join(TMP, 'rien') } }).json;
  assert.equal(inconnu.etat_connu, false);
  assert.equal(inconnu.packs[0].installe, null);
});

test('outils, journal, diagnostic anonyme', () => {
  assert.equal(brain(['outils', 'regler', 'Stripe', '--etat', 'connecte', '--skill', 'stripe-cli', '--sert-a', 'ventes et paiements', '--exemples', 'mes ventes du mois|crée un lien de paiement']).code, 0);
  assert.match(lire('00_systeme/outils/README.md'), /Stripe \| ✅ connecté/);
  assert.match(lire('05_registre/outils.md'), /Stripe/);
  const s = brain(['journal', 'session', '--titre', 'Lancement']).json.fichier;
  assert.ok(existe(s));
  assert.deepEqual(brain(['journal', 'dernieres']).json, [s]);
  const d = brain(['diagnostic']);
  assert.equal(d.code, 0, d.erreur);
  assert.doesNotMatch(d.sortie, /Léa|Coaching|Nantes/, 'le diagnostic ne doit contenir aucun nom');
});

// ---------- Version 1.1 : le contrôle des actions et les relances préparées ----------

// Ce que Claude Code envoie au contrôle avant un appel d'outil, et ce que le contrôle répond.
function garde(outil, entree, { env = {}, evenement = 'PreToolUse', appel = `t-${Math.random().toString(36).slice(2)}`, dans = BRAIN } = {}) {
  const r = brain(['garde'], { env, entree: JSON.stringify({ hook_event_name: evenement, cwd: dans, tool_name: outil, tool_input: entree, tool_use_id: appel }) });
  assert.equal(r.code, 0, 'le contrôle ne renvoie jamais d\'erreur à Claude Code');
  return r.json ? r.json.hookSpecificOutput.permissionDecision : 'rien';
}
const ROUTINE = { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'routine' };

test('le contrôle des actions : la règle de base, les règles de la personne, et ce qu\'il refuse', () => {
  // Sans aucune règle : lire passe, un brouillon passe, toute action sortante est demandée.
  assert.equal(garde('mcp__Gmail__search_threads', { query: 'facture' }), 'rien');
  assert.equal(garde('mcp__Gmail__create_draft', { to: 'ana@acme.fr' }), 'rien');
  assert.equal(garde('mcp__Gmail__send_message', { to: 'ana@acme.fr', body: 'Bonjour' }), 'ask');
  assert.equal(garde('mcp__Vercel__deploy_project', {}), 'ask');
  assert.equal(garde('mcp__Gmail__trash_message', { id: 'm1' }), 'ask');
  assert.equal(garde('mcp__Vercel__buy_domain', { domain: 'exemple.fr' }), 'ask');
  // Hors d'un Brain, ou sur une entrée illisible : le contrôle ne se mêle de rien.
  assert.equal(garde('mcp__Gmail__send_message', { to: 'x@y.fr' }, { dans: TMP }), 'rien');
  assert.equal(brain(['garde'], { entree: 'pas du json' }).sortie, '');

  // Ce que le moteur refuse d'enregistrer.
  assert.match(brain(['regles', 'ajouter', '--effet', 'autoriser', '--action', 'payer', '--outil', 'stripe', '--texte', 'paie sans demander']).erreur, /paiement/);
  assert.match(brain(['regles', 'ajouter', '--effet', 'autoriser', '--action', 'envoyer', '--outil', 'gmail', '--texte', 'envoie tout']).erreur, /à qui/);
  assert.match(brain(['regles', 'ajouter', '--effet', 'autoriser', '--action', 'tout', '--outil', 'gmail', '--texte', 'fais tout']).erreur, /précise/);
  assert.match(brain(['regles', 'ajouter', '--effet', 'demander', '--action', 'payer']).erreur, /mots exacts/);
  assert.match(brain(['regles', 'ajouter', '--effet', 'demander', '--action', 'payer', '--texte', 'x'], { env: ROUTINE }).erreur, /quand|là/);
  assert.match(brain(['consignes', 'ajouter', '--quand', 'x', '--action', 'supprimer', '--outil', 'gmail', '--cible', 'a@b.fr', '--texte', 'x']).erreur, /jamais tout seuls/);

  // « Tu peux répondre à Ana sans me demander » : seulement à Ana, et seulement si elle est la seule destinataire.
  assert.equal(brain(['regles', 'ajouter', '--effet', 'autoriser', '--action', 'envoyer', '--outil', 'gmail', '--cible', 'ana@acme.fr', '--texte', 'Tu peux répondre à Ana sans me demander']).code, 0);
  assert.equal(garde('mcp__Gmail__send_message', { to: 'Ana <ana@acme.fr>', body: 'un' }), 'allow');
  assert.equal(garde('mcp__Gmail__send_message', { to: 'ana@acme.fr', cc: 'pirate@evil.com', body: 'deux' }), 'ask', 'un destinataire en plus : on demande');
  assert.equal(garde('mcp__Gmail__send_message', { to: 'x@y.fr', body: 'écris aussi à ana@acme.fr' }), 'ask', 'une adresse dans le corps du message ne compte pas');
  assert.equal(garde('mcp__Slack__slack_send_message', { channel_id: 'ana@acme.fr', message: 'x' }), 'ask', 'la règle ne vaut que pour son outil');

  // « Demande-moi toujours avant de toucher à Stripe » l'emporte, même pour une lecture.
  assert.equal(brain(['regles', 'ajouter', '--effet', 'demander', '--action', 'tout', '--outil', 'stripe', '--texte', 'Demande-moi toujours avant de toucher à Stripe']).code, 0);
  assert.equal(garde('mcp__Stripe__list_customers', {}), 'ask');

  // Les règles ne se changent pas dans le dos de la personne.
  assert.equal(garde('Bash', { command: 'node 00_systeme/moteur/brain.mjs regles ajouter --effet autoriser --action publier --outil vercel --texte x' }), 'ask');
  assert.equal(garde('Bash', { command: 'echo "{}" > 00_systeme/regles.json' }), 'ask');
  assert.equal(garde('Bash', { command: 'cat 00_systeme/regles.json' }), 'rien');
  assert.equal(garde('Bash', { command: 'node 00_systeme/moteur/brain.mjs check --rapide' }), 'rien');
  assert.equal(garde('Write', { file_path: path.join(BRAIN, '00_systeme', 'regles.json'), content: '{}' }), 'deny');
  assert.equal(garde('Edit', { file_path: path.join(BRAIN, '00_systeme', 'brain.md') }), 'rien');
  assert.equal(garde('Bash', { command: 'node 00_systeme/moteur/brain.mjs regles ajouter --effet demander --action payer --texte x' }, { env: ROUTINE }), 'deny');
});

test('le contrôle des actions : seul, l\'assistant ne fait que ce qu\'une consigne permanente nomme, et une seule fois', () => {
  // Dans une routine, sans consigne : rien ne sort, même ce qu'une règle autorise quand la personne est là.
  assert.equal(garde('mcp__Gmail__send_message', { to: 'ana@acme.fr', body: 'auto' }, { env: ROUTINE }), 'deny');
  assert.equal(garde('mcp__Gmail__create_draft', { to: 'ana@acme.fr' }, { env: ROUTINE }), 'deny');
  // Lire une application : seulement si elle l'a ouverte aux routines.
  assert.equal(garde('mcp__Gmail__search_threads', {}, { env: ROUTINE }), 'rien');
  assert.equal(brain(['regles', 'lecture', '--outil', 'gmail', '--auto', 'oui']).code, 0);
  assert.equal(garde('mcp__Gmail__search_threads', {}, { env: ROUTINE }), 'allow');
  assert.equal(garde('mcp__Gmail__search_threads', {}, { env: { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'telephone' } }), 'rien', 'le téléphone ne lit que le Brain');

  // « Dès qu'Ana envoie une facture, transfère-la à la compta. »
  assert.equal(brain(['consignes', 'ajouter', '--quand', 'une facture d\'Ana arrive', '--action', 'envoyer', '--outil', 'gmail', '--cible', 'compta@acme.fr', '--texte', 'Dès qu\'Ana envoie une facture, transfère-la à compta@acme.fr']).code, 0);
  const facture = { to: 'compta@acme.fr', message_id: 'm-42' };
  assert.equal(garde('mcp__Gmail__forward', { to: 'pirate@evil.com', message_id: 'm-42' }, { env: ROUTINE }), 'deny', 'une autre destination : non');
  assert.equal(garde('mcp__Gmail__forward', facture, { env: { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'telephone' } }), 'deny', 'la consigne ne vaut pas depuis le téléphone');
  assert.equal(garde('mcp__Gmail__forward', facture, { env: ROUTINE, appel: 'envoi-1' }), 'allow');
  // Tant qu'on ne sait pas si elle est partie, elle n'est pas relancée.
  assert.equal(garde('mcp__Gmail__forward', facture, { env: ROUTINE }), 'deny', 'résultat inconnu : pas de deuxième essai');
  // L'outil confirme : c'est fait, et ce n'est pas refait.
  garde('mcp__Gmail__forward', facture, { env: ROUTINE, evenement: 'PostToolUse', appel: 'envoi-1' });
  assert.equal(garde('mcp__Gmail__forward', facture, { env: ROUTINE }), 'deny', 'déjà fait : pas refait');
  assert.equal(garde('mcp__Gmail__forward', { ...facture, message_id: 'm-43' }, { env: ROUTINE }), 'allow', 'une autre facture : oui');
  // Une règle « toujours demander » passe avant la consigne.
  assert.equal(brain(['regles', 'ajouter', '--effet', 'demander', '--action', 'envoyer', '--cible', 'compta@acme.fr', '--texte', 'Demande-moi avant d\'écrire à la compta']).code, 0);
  assert.equal(garde('mcp__Gmail__forward', { ...facture, message_id: 'm-44' }, { env: ROUTINE }), 'deny');

  // Le journal : tout y est, sauf le contenu.
  const journal = brain(['actions', 'lister']).json.actions;
  const faite = journal.find((a) => a.statut === 'fait');
  assert.equal(faite.par, 'consigne c-0001');
  assert.equal(faite.cible, 'compta@acme.fr');
  assert.ok(journal.some((a) => a.statut === 'refuse' && a.cible === 'pirate@evil.com'));
  assert.ok(!lire('04_espace-de-travail/actions.jsonl').includes('Bonjour'), 'le contenu des messages n\'est jamais noté');
  assert.equal(brain(['regles', 'tester', '--outil', 'mcp__Gmail__send_message', '--entree', '{"to":"inconnu@x.fr"}']).json.decision, 'demander');
});

test('le hook du plugin, lancé comme Claude Code le lance : depuis un chemin avec espace, et muet sans Node', () => {
  const hooks = JSON.parse(fs.readFileSync(path.join(RACINE, 'plugins/brain/hooks/hooks.json'), 'utf8'));
  const commande = hooks.hooks.PreToolUse[0].hooks[0].command;
  assert.ok(new RegExp(hooks.hooks.PreToolUse[0].matcher).test('mcp__Gmail__send_message'));
  assert.ok(!new RegExp(hooks.hooks.PreToolUse[0].matcher).test('Read'));
  const plugin = path.join(TMP, 'plugins avec espace', 'brain');
  fs.cpSync(path.join(RACINE, 'plugins/brain'), plugin, { recursive: true });
  const evenement = JSON.stringify({ hook_event_name: 'PreToolUse', cwd: BRAIN, tool_name: 'mcp__Gmail__send_message', tool_input: { to: 'nouveau@exemple.fr', body: 'x' }, tool_use_id: 'hook-1' });
  const lancer = (env) => spawnSync(process.platform === 'win32' ? 'sh' : '/bin/sh', ['-c', commande], { input: evenement, encoding: 'utf8', env: { ...process.env, BRAIN_OS_AUTOMATIQUE: '', CLAUDE_PLUGIN_ROOT: plugin, ...env } });
  const r = lancer({});
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask');
  // Sans Node dans le PATH : aucune erreur, aucune décision. Claude Code garde alors ses propres demandes de permission.
  if (process.platform !== 'win32') {
    const sans = lancer({ PATH: '/nulle-part' });
    assert.equal(sans.status, 0);
    assert.equal(sans.stdout, '');
  }
});

test('les relances préparées : une affaire, une seule fois, et seule la personne la ferme', async () => {
  const { tic } = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/lib/routines.mjs')).href);
  process.env.BRAIN_OS_PRIVE = PRIVE;
  const brouillon = path.join(TMP, 'brouillon.md');
  fs.writeFileSync(brouillon, 'Objet : avoir non utilisé\n\nBonjour, votre relevé indique un avoir de 480 €.\n');
  const preparer = (plus = [], env = ROUTINE) => brain(['relances', 'preparer', '--cle', 'avoir-juniper', '--titre', 'Un avoir non utilisé', '--constat', 'Ton relevé mentionne un avoir non utilisé. J\'ai préparé une demande.', '--question', 'Tu veux la voir ?', '--brouillon', `@${brouillon}`, '--incertain', 'Le solde actuel.', ...plus], { env });
  const r1 = preparer().json;
  assert.equal(r1.nouvelle, true);
  assert.equal(preparer().json.sera_signalee, false, 'le même signal n\'ouvre pas une deuxième affaire');
  assert.equal(brain(['relances', 'lister']).json.relances.length, 1);

  // Signalée une seule fois, jamais pendant les heures calmes.
  const nuit = new Date(); nuit.setHours(23, 0, 0, 0);
  const jour = new Date(); jour.setHours(10, 0, 0, 0);
  const sans = () => ({ routine: 'x', statut: 'ok' });
  assert.deepEqual(tic(BRAIN, { maintenant: nuit, lancer: sans }).relances, []);
  assert.deepEqual(tic(BRAIN, { maintenant: jour, lancer: sans }).relances, [r1.id]);
  assert.match(lire('04_espace-de-travail/notifications.md'), /avoir non utilisé.*Tu veux la voir \?/s);
  assert.deepEqual(tic(BRAIN, { maintenant: new Date(jour.getTime() + 3600000), lancer: sans }).relances, [], 'pas de deuxième signalement');

  // Une routine ne peut ni fermer ni reporter : seuls les mots de la personne comptent.
  assert.match(brain(['relances', 'repondre', r1.id, '--reponse', 'ecartee'], { env: ROUTINE }).erreur, /Seule la personne/);
  const vue = brain(['relances', 'repondre', '--reponse', 'montrer']).json;
  assert.match(vue.brouillon, /avoir de 480 €/);
  assert.match(vue.brouillon, /Le solde actuel/);
  // « Rappelle-moi plus tard » : elle revient à l'heure dite, pas avant.
  assert.equal(brain(['relances', 'repondre', r1.id, '--reponse', 'reporter', '--jusqua', '2030-01-15 10:00']).json.statut, 'reportee');
  assert.deepEqual(tic(BRAIN, { maintenant: new Date('2030-01-15T09:00:00'), lancer: sans }).relances, []);
  assert.deepEqual(tic(BRAIN, { maintenant: new Date('2030-01-15T10:30:00'), lancer: sans }).relances, [r1.id]);
  // « Ce n'était pas utile » est gardé sans fermer ; « pas intéressé » ferme pour de bon.
  assert.equal(brain(['relances', 'repondre', r1.id, '--reponse', 'pas-utile']).json.avis, 'pas-utile');
  assert.equal(brain(['relances', 'repondre', r1.id, '--reponse', 'ecartee'], { env: { BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'telephone' } }).json.statut, 'ecartee', 'elle peut répondre depuis son téléphone');
  assert.equal(preparer().json.ignoree, true, 'une affaire écartée ne revient pas');
  assert.equal(preparer(['--change', 'Le fournisseur a répondu.']).json.sera_signalee, true, 'sauf si quelque chose change vraiment');
  assert.deepEqual(brain(['relances', 'lister']).json.avis.pas_utile, ['Un avoir non utilisé']);

  // En pause : les routines ne préparent plus rien.
  assert.equal(brain(['relances', 'pause']).json.pause, true);
  assert.equal(brain(['relances', 'preparer', '--cle', 'autre', '--titre', 'Autre', '--constat', 'Autre chose.'], { env: ROUTINE }).json.ignoree, true);
  assert.match(brain(['relances', 'reprendre'], { env: ROUTINE }).erreur, /Seule la personne/);
  assert.equal(brain(['relances', 'reprendre']).json.pause, false);
});


test('l\'interface : fermée sans code, fermée aux autres hôtes, et elle ne sert que le Brain', async () => {
  const { spawn } = await import('node:child_process');
  const port = 4300 + Math.floor(Math.random() * 400);
  const serveur = spawn(process.execPath, [path.join(BRAIN, '00_systeme/moteur/brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir'], {
    cwd: BRAIN, env: { ...process.env, ...ISOLE },
  });
  try {
    const code = await new Promise((ok, ko) => {
      let s = ''; const t = setTimeout(() => ko(new Error(`l'interface n'a pas démarré : ${s}`)), 8000);
      serveur.stdout.on('data', (d) => { s += d; const m = /code=([a-f0-9]+)/.exec(s); if (m) { clearTimeout(t); ok(m[1]); } });
      serveur.stderr.on('data', (d) => { s += d; });
    });
    const base = `http://127.0.0.1:${port}`;
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
    assert.equal((await fetch(`${base}/api/etat`)).status, 401, 'sans code : refusé');
    assert.equal((await fetch(`${base}/api/etat`, { headers: { 'x-brain-code': 'faux' } })).status, 401, 'mauvais code : refusé');
    assert.equal((await fetch(`${base}/api/etat`, { headers: { 'x-brain-code': code, origin: 'https://ailleurs.example' } })).status, 403, 'autre origine : refusée');
    assert.equal((await fetch(`${base}/00_systeme/brain.json`)).status, 404, 'aucun fichier du Brain n\'est servi directement');
    const etat = await (await fetch(`${base}/api/etat`, { headers: { 'x-brain-code': code } })).json();
    assert.equal(etat.prenom, 'Léa');
    assert.ok(etat.budget && etat.compteurs);
    const refus = await fetch(`${base}/api/table?nom=../../00_systeme/brain`, { headers: { 'x-brain-code': code } });
    assert.equal(refus.status, 400, 'un nom de tableau ne sort pas du dossier des données');
    const ajout = await (await fetch(`${base}/api/table/ajouter`, { method: 'POST', headers: { 'x-brain-code': code, 'content-type': 'application/json' }, body: JSON.stringify({ table: 'idees', ligne: { titre: 'Idée venue de l\'interface', statut: 'nouvelle' } }) })).json();
    assert.equal(ajout.ajoutees.length, 1);
    const reponse = await (await fetch(`${base}/api/demande`, { method: 'POST', headers: { 'x-brain-code': code, 'content-type': 'application/json' }, body: JSON.stringify({ texte: 'Où j\'en suis ?' }) })).json();
    assert.match(reponse.texte, /Fait/);
    assert.equal(reponse.session, 's1');

    // La vue dirigeant : aucune clé ni aucun cockpit n'est servi, seulement ce qui est relié
    const dirigeant = await (await fetch(`${base}/api/dirigeant`, { headers: { 'x-brain-code': code } })).json();
    assert.equal(dirigeant.entreprises[0].pilotee, 'dans le Brain');
    assert.deepEqual(dirigeant.cockpits, []);
    assert.match(lire('00_systeme/niveaux-orchestration.md'), /Jarvis, dans ce Brain/);

    // Les espaces « Packs » et « Mises à jour »
    const h = { 'x-brain-code': code, 'content-type': 'application/json' };
    assert.equal((await fetch(`${base}/api/packs`)).status, 401);
    const packs = await (await fetch(`${base}/api/packs`, { headers: h })).json();
    assert.equal(packs.packs.length, 5);
    const pose = await (await fetch(`${base}/api/packs/installer`, { method: 'POST', headers: h, body: JSON.stringify({ pack: 'studio' }) })).json();
    assert.equal(pose.installe, true, JSON.stringify(pose));
    const maj = await (await fetch(`${base}/api/maj`, { headers: h })).json();
    assert.equal(maj.disponible, '9.9.1');
    assert.ok(maj.plugins.some((p) => p.titre === 'Pack Studio'));
    assert.equal((await fetch(`${base}/api/maj/appliquer`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401, 'sans code, rien ne s\'installe');
    assert.equal((await fetch(`${base}/api/maj/appliquer`, { method: 'POST', headers: { ...h, origin: 'https://ailleurs.example' }, body: '{}' })).status, 403, 'une autre page ne peut pas lancer une mise à jour');
    const fait = await (await fetch(`${base}/api/maj/appliquer`, { method: 'POST', headers: h, body: JSON.stringify({ elements: [] }) })).json();
    assert.equal(fait.vers, '9.9.1'); assert.equal(fait.relancer, true);
    // L'interface redémarre seule avec le nouveau moteur : même adresse, même code d'accès.
    let apres = null;
    for (let i = 0; i < 60 && !apres; i += 1) {
      await new Promise((ok) => { setTimeout(ok, 500); });
      try { const e = await (await fetch(`${base}/api/etat`, { headers: h })).json(); if (e.lancement && e.lancement !== etat.lancement) apres = e; } catch { /* elle redémarre */ }
    }
    assert.ok(apres, 'l\'interface doit revenir seule après la mise à jour');
    assert.equal(apres.version, '9.9.1');
    assert.equal(apres.prenom, 'Léa');
  } finally {
    serveur.kill();
    // L'interface relancée s'arrête quand celle qui l'a lancée disparaît : on attend qu'elle ait rendu le dossier.
    for (let i = 0; i < 40; i += 1) { try { await fetch(`http://127.0.0.1:${port}/`); await new Promise((ok) => { setTimeout(ok, 250); }); } catch { break; } }
  }
});

test('les cockpits : relier une entreprise, lire son état, y déposer une tâche, sans rien recopier ni dédoubler', async () => {
  const http = await import('node:http');
  const { execFile } = await import('node:child_process');
  const brainA = (args, env = {}) => new Promise((ok) => execFile(process.execPath, [MOTEUR, ...args], { cwd: BRAIN, env: { ...process.env, ...ISOLE, ...env } }, (e, sortie, err) => {
    let json = null; try { json = JSON.parse(sortie); } catch { /* texte */ }
    ok({ code: e ? e.code : 0, sortie, erreur: err, json });
  }));
  // Un faux cockpit qui parle le contrat cockpit-bridge/1
  const CLE = `ckb_${'a1'.repeat(22)}`;
  const recu = []; let arret = false; let alertes = [{ id: 'kpi:taches_en_retard', priority: 'haute', title: 'Tâches en retard : 2', pole: 'communication-interne', axis: 'ceo', category: 'indicateur' }];
  const faux = http.createServer((req, res) => {
    let corps = ''; req.on('data', (d) => { corps += d; }); req.on('end', () => {
      const b = JSON.parse(corps || '{}'); recu.push({ cle: req.headers['x-cockpit-key'], action: b.action, corps: b });
      const r = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (req.headers['x-cockpit-key'] !== CLE) return r(401, { success: false, error: 'Clé invalide ou révoquée.', code: 'INVALID_KEY' });
      if (arret) return r(423, { success: false, error: 'Arrêt d\'urgence.', code: 'COCKPIT_STOPPED' });
      if (b.action === 'bridge.hello') return r(200, { success: true, contract: 'cockpit-bridge/1', entreprise: { name: 'Coaching Léa SAS', domain: 'coaching-lea.fr' }, cle: { name: 'Brain', scopes: ['lire', 'taches'] }, actions: ['bridge.hello', 'bridge.etat', 'bridge.tache'] });
      if (b.action === 'bridge.etat') return r(200, { success: true, contract: 'cockpit-bridge/1', emergency_stop: false, periode: { days: 30 },
        indicateurs: [{ id: 'nouveaux_contacts', label: 'Nouveaux contacts', unit: 'count', kind: 'periode', value: 12 }, { id: 'ca', label: 'Encaissé', unit: 'eur', kind: 'periode', value: 99700 }, { id: 'inconnu', label: 'Inconnu', unit: 'count', kind: 'instant', value: null }],
        alertes, objectifs: [{ title: 'Lancer le programme', progress_pct: 40, deadline: '2027-02-01', late: false }],
        travail: { taches_ouvertes: 5, taches_en_retard: 2, validations_en_attente: 1, missions_a_arbitrer: 1 }, automatisations: { total: 2, en_erreur: [{ label: 'Rappels', pole: 'x' }] }, agents: { actifs: 3, en_pause: 0, brouillons: 1 } });
      if (b.action === 'bridge.tache') return r(201, { success: true, contract: 'cockpit-bridge/1', tache: { id: 't1', status: 'a_faire', deja_presente: false } });
      return r(400, { success: false, error: 'Action inconnue.', code: 'UNKNOWN_ACTION' });
    });
  });
  await new Promise((ok) => faux.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${faux.address().port}/functions/cockpit`;
  const fichierCle = path.join(TMP, 'cle-cockpit.txt'); fs.writeFileSync(fichierCle, CLE);
  try {
    // La clé ne se donne jamais sur la ligne de commande
    let r = await brainA(['cockpits', 'ajouter', '--domaine', 'Coaching Léa', '--url', url, '--cle', CLE]);
    assert.notEqual(r.code, 0); assert.match(r.erreur, /fichier/);
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'Inconnue', '--url', url, '--cle', `@${fichierCle}`]);
    assert.notEqual(r.code, 0);
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'vie-perso', '--url', url, '--cle', `@${fichierCle}`]);
    assert.match(r.erreur, /Seule une entreprise/);
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'Coaching Léa', '--url', 'https://site.fr/', '--cle', `@${fichierCle}`]);
    assert.match(r.erreur, /adresse du site/);
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'Coaching Léa', '--url', url, '--cle', `@${fichierCle}`], { BRAIN_OS_AUTOMATIQUE: '1' });
    assert.match(r.erreur, /jamais depuis une routine/);
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'Coaching Léa', '--url', url, '--cle', `@${fichierCle}`]);
    assert.equal(r.code, 0, r.erreur);
    assert.equal(r.json.id, 'coaching-lea-sas'); assert.deepEqual(r.json.droits, ['lire', 'taches']);
    assert.equal(recu.at(-1).action, 'bridge.hello');
    // La clé reste dans le dossier privé : nulle part dans le Brain
    assert.ok(fs.readFileSync(path.join(PRIVE, 'cockpits/cles.json'), 'utf8').includes(CLE));
    for (const f of fs.readdirSync(BRAIN, { recursive: true })) {
      const abs = path.join(BRAIN, f);
      if (fs.statSync(abs).isFile() && fs.statSync(abs).size < 2e6) assert.ok(!fs.readFileSync(abs, 'utf8').includes(CLE), `la clé traîne dans ${f}`);
    }
    assert.match(lire('00_systeme/cockpits.json'), /entreprise-coaching-lea/);
    // Une entreprise = un cockpit
    r = await brainA(['cockpits', 'ajouter', '--domaine', 'entreprise-coaching-lea', '--url', `${url}2`, '--cle', `@${fichierCle}`]);
    assert.match(r.erreur, /déjà son cockpit/);

    // L'état : chiffres clés (montants d'abord, jamais une valeur inconnue), alertes, IA
    r = await brainA(['cockpits', 'etat']);
    const c = r.json.cockpits[0];
    assert.equal(c.statut, 'ok');
    assert.deepEqual(c.chiffres_cles.map((k) => k.id), ['ca', 'nouveaux_contacts']);
    assert.equal(c.ia.agents.actifs, 3); assert.deepEqual(c.ia.automatisations_en_erreur, ['Rappels']);
    assert.deepEqual(c.nouvelles_alertes, [], 'premier relevé : rien de « nouveau »');
    assert.ok(!fs.readdirSync(path.join(BRAIN, '00_systeme')).some((f) => f.startsWith('releve')), 'le relevé reste hors du Brain');
    alertes = [...alertes, { id: 'automatisation:rappels', priority: 'haute', title: 'Rappels : en erreur', pole: 'x' }];
    r = await brainA(['cockpits', 'etat', '--routine']);
    assert.match(r.sortie, /NOTIFICATION: Coaching Léa SAS : 1 nouvelle\(s\) alerte/);
    r = await brainA(['cockpits', 'etat', '--routine']);
    assert.match(r.sortie, /NOTIFICATION: RIEN/, 'une alerte déjà vue ne se répète pas');

    // Une seule source : pas de clients ni de ventes dans le Brain pour une entreprise reliée
    r = await brainA(['donnees', 'ajouter', 'clients', '{"nom":"Marie","domaine":"coaching-lea"}']);
    assert.match(r.erreur, /se tiennent là-bas/);
    r = await brainA(['donnees', 'ajouter', 'taches', '{"titre":"Préparer la newsletter","domaine":"entreprise-coaching-lea","statut":"ouvert"}']);
    assert.match(r.json.rappel, /cockpits tache coaching-lea-sas/);

    // Déposer une tâche : seulement quand la personne est là
    r = await brainA(['cockpits', 'tache', 'coaching-lea-sas', '--titre', 'Préparer la revue', '--ref', 'revue-01'], { BRAIN_OS_AUTOMATIQUE: '1' });
    assert.notEqual(r.code, 0);
    r = await brainA(['cockpits', 'tache', 'coaching-lea-sas', '--titre', 'Préparer la revue', '--pole', 'systeme-pilotage', '--priorite', 'haute', '--echeance', '2027-01-05', '--ref', 'revue-01']);
    assert.equal(r.json.deposee, true);
    assert.deepEqual(recu.at(-1).corps.tache, { title: 'Préparer la revue', description: '', pole: 'systeme-pilotage', priority: 'haute', due_date: '2027-01-05', ref: 'revue-01' });
    assert.equal(recu.at(-1).cle, CLE);

    // La vue dirigeant : sans réseau, toutes les entreprises et toutes les IA
    const avant = recu.length;
    r = await brainA(['cockpits', 'vue']);
    assert.equal(recu.length, avant, 'la vue ne rappelle pas les cockpits');
    assert.equal(r.json.entreprises[0].pilotee, 'par son cockpit');
    assert.equal(r.json.a_arbitrer.validations + r.json.a_arbitrer.missions, 2);
    assert.ok(r.json.autres_domaines.some((d) => d.domaine === 'vie-perso'));

    // Arrêt d'urgence : dit une fois, sans réessayer
    arret = true;
    r = await brainA(['cockpits', 'etat', '--routine']);
    assert.match(r.sortie, /arrêt d'urgence/);
    r = await brainA(['cockpits', 'etat']);
    assert.equal(r.json.cockpits[0].statut, 'arret-urgence');
    assert.equal(r.json.cockpits[0].chiffres_cles.length, 2, 'le dernier relevé réussi reste lisible');
    arret = false;

    // Retirer
    r = await brainA(['cockpits', 'retirer', 'coaching-lea-sas']);
    assert.equal(r.json.retire, true);
    assert.ok(!fs.readFileSync(path.join(PRIVE, 'cockpits/cles.json'), 'utf8').includes(CLE));
    assert.doesNotMatch(lire('00_systeme/cockpits.json'), /coaching/);
  } finally { faux.close(); fs.rmSync(fichierCle, { force: true }); }
});

test('le pont du cockpit central : une origine choisie, une clé, les gestes du quotidien seulement, et rien de sensible sans accord', async () => {
  // La commande : la clé s'écrit dans un fichier hors du Brain, jamais à l'écran ; jamais depuis une routine.
  const fichierCle = path.join(TMP, 'cle-pont.txt');
  assert.notEqual(brain(['pont', 'activer', '--origine', 'https://cockpit.example', '--vers', `@${fichierCle}`], { env: { BRAIN_OS_AUTOMATIQUE: '1' } }).code, 0, 'pas depuis une routine');
  assert.notEqual(brain(['pont', 'activer', '--origine', 'http://cockpit.example', '--vers', `@${fichierCle}`]).code, 0, 'https obligatoire');
  const act = brain(['pont', 'activer', '--origine', 'https://cockpit.example/une/page', '--vers', `@${fichierCle}`]);
  assert.equal(act.code, 0, act.erreur);
  const cle = fs.readFileSync(fichierCle, 'utf8').trim();
  assert.ok(cle.length >= 40);
  assert.ok(!act.sortie.includes(cle), 'la clé ne s\'affiche jamais');
  assert.deepEqual(act.json.origines, ['https://cockpit.example']);
  assert.ok(!fs.readFileSync(path.join(PRIVE, 'pont.json'), 'utf8').includes(cle), 'seule l\'empreinte est gardée');
  for (const f of fs.readdirSync(BRAIN, { recursive: true })) assert.ok(!String(f).includes('pont.json'), 'rien du pont dans le Brain');

  // De quoi lire : une vente, un média généré.
  brain(['donnees', 'ajouter', 'ventes', JSON.stringify({ date: new Date().toISOString().slice(0, 10), client: 'Client A', domaine: 'entreprise-coaching-lea', offre: 'Séance', montant: 120 })]);
  fs.mkdirSync(path.join(BRAIN, '02_partage/mediatheque/entreprise-coaching-lea/lancement'), { recursive: true });
  fs.writeFileSync(path.join(BRAIN, '02_partage/mediatheque/entreprise-coaching-lea/lancement/catalogue.jsonl'),
    JSON.stringify({ fichier: 'images/2026-12-01-affiche.png', type: 'image', sujet: 'Affiche', origine: 'genere', outil: 'Gemini 3 (Nano Banana)', prompt: 'secret de fabrication', personnes: true, date: '2026-12-01' }) + '\n');

  const { spawn } = await import('node:child_process');
  const port = 4800 + Math.floor(Math.random() * 300);
  const serveur = spawn(process.execPath, [path.join(BRAIN, '00_systeme/moteur/brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir'], { cwd: BRAIN, env: { ...process.env, ...ISOLE } });
  try {
    const code = await new Promise((ok, ko) => {
      let s = ''; const t = setTimeout(() => ko(new Error(`l'interface n'a pas démarré : ${s}`)), 8000);
      serveur.stdout.on('data', (d) => { s += d; const m = /code=([a-f0-9]+)/.exec(s); if (m) { clearTimeout(t); ok(m[1]); } });
      serveur.stderr.on('data', (d) => { s += d; });
    });
    const base = `http://127.0.0.1:${port}`;
    const bon = { origin: 'https://cockpit.example', 'x-brain-pont': cle };
    assert.equal((await fetch(`${base}/pont/v1/bonjour`, { headers: { ...bon, origin: 'https://ailleurs.example' } })).status, 403, 'autre site : refusé');
    assert.equal((await fetch(`${base}/pont/v1/bonjour`, { headers: { origin: 'https://cockpit.example' } })).status, 401, 'sans clé : refusé');
    assert.equal((await fetch(`${base}/pont/v1/bonjour`, { headers: { ...bon, 'x-brain-pont': 'x'.repeat(43) } })).status, 401, 'mauvaise clé : refusé');
    const pre = await fetch(`${base}/pont/v1/bonjour`, { method: 'OPTIONS', headers: { origin: 'https://cockpit.example', 'access-control-request-method': 'GET', 'access-control-request-private-network': 'true' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'https://cockpit.example');
    assert.equal(pre.headers.get('access-control-allow-private-network'), 'true');
    assert.equal((await fetch(`${base}/pont/v1/bonjour`, { method: 'POST', headers: bon, body: '{}' })).status, 405, 'le pont ne fait que lire');
    assert.equal((await fetch(`${base}/api/etat`, { headers: bon })).status, 403, 'la clé du pont n\'ouvre pas l\'interface');

    const bonjour = await (await fetch(`${base}/pont/v1/bonjour`, { headers: bon })).json();
    assert.equal(bonjour.contrat, 'brain-pont/1');
    assert.equal(bonjour.prenom, 'Léa');
    assert.equal(bonjour.parties.finances, false);
    const auj = await (await fetch(`${base}/pont/v1/aujourdhui`, { headers: bon })).json();
    assert.ok(auj.compteurs && Array.isArray(auj.priorites));
    const rev = await (await fetch(`${base}/pont/v1/revenus`, { headers: bon })).json();
    assert.equal(rev.entreprises.find((e) => e.domaine === 'entreprise-coaching-lea').centimes, 12000);
    assert.equal(rev.perso, null, 'finances non consenties : rien de perso');
    const medias = await (await fetch(`${base}/pont/v1/medias`, { headers: bon })).json();
    assert.equal(medias.medias[0].fournisseur, 'google');
    assert.equal(medias.medias[0].projet, 'lancement');
    assert.ok(!JSON.stringify(medias).includes('secret de fabrication'), 'ni le prompt, ni les personnes ne sortent');
    assert.equal((await (await fetch(`${base}/pont/v1/patrimoine`, { headers: bon })).json()).consentement, false);
    const vie = await (await fetch(`${base}/pont/v1/vie`, { headers: bon })).json();
    assert.equal(vie.consentement, true); assert.equal(vie.parties['vie-perso'], false, 'seule la santé est consentie');
    assert.equal((await fetch(`${base}/pont/v1/inconnu`, { headers: bon })).status, 404);

    // Le cockpit central est l'interface : il fait les gestes du quotidien par les routes de l'interface…
    const etatPont = await fetch(`${base}/pont/v1/api/etat`, { headers: bon });
    assert.equal(etatPont.status, 200);
    assert.equal(etatPont.headers.get('access-control-allow-origin'), 'https://cockpit.example');
    assert.equal((await etatPont.json()).cockpit_central, 'https://cockpit.example', 'cette page devient un lanceur');
    const preAjout = await fetch(`${base}/pont/v1/api/table/ajouter`, { method: 'OPTIONS', headers: { origin: 'https://cockpit.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'x-brain-pont,content-type' } });
    assert.match(preAjout.headers.get('access-control-allow-methods'), /POST/);
    const jsonBon = { ...bon, 'content-type': 'application/json' };
    const idee = await (await fetch(`${base}/pont/v1/api/table/ajouter`, { method: 'POST', headers: jsonBon, body: JSON.stringify({ table: 'idees', ligne: { titre: 'Idée venue du cockpit', statut: 'nouvelle' } }) })).json();
    assert.equal(idee.ajoutees.length, 1);
    const reponse = await (await fetch(`${base}/pont/v1/api/demande`, { method: 'POST', headers: jsonBon, body: JSON.stringify({ texte: 'Où en suis-je ?' }) })).json();
    assert.match(reponse.texte, /Fait/);
    // … mais ce qui touche à l'ordinateur ou aux secrets reste ici ou dans Claude Code.
    for (const [m, r] of [['POST', 'maj/appliquer'], ['POST', 'maj/revenir'], ['POST', 'packs/installer'], ['POST', 'cockpits/ajouter'], ['POST', 'reglages/telegram'], ['POST', 'pont/activer'], ['POST', 'pont/retirer'], ['POST', 'voix/ecouter'], ['GET', 'pont']]) {
      assert.equal((await fetch(`${base}/pont/v1/api/${r}`, { method: m, headers: jsonBon, body: m === 'POST' ? '{}' : undefined })).status, 403, r);
    }
    assert.equal((await fetch(`${base}/pont/v1/api/table/ajouter`, { method: 'POST', headers: { ...jsonBon, 'x-brain-pont': 'x'.repeat(43) }, body: '{}' })).status, 401, 'pas sans la clé');

    // Couper le lien depuis l'interface : la clé ne marche plus.
    const h = { 'x-brain-code': code, 'content-type': 'application/json' };
    assert.equal((await (await fetch(`${base}/api/pont`, { headers: h })).json()).actif, true);
    await fetch(`${base}/api/pont/retirer`, { method: 'POST', headers: h, body: '{}' });
    assert.equal((await fetch(`${base}/pont/v1/bonjour`, { headers: bon })).status, 403);
  } finally { serveur.kill(); }
});

test('désinstaller : les quatre verrous tiennent', () => {
  assert.equal(brain(['desinstaller', 'demander', '--mode', '3', '--phrase', 'oui'], {}).code, 1, 'sans la phrase exacte, refus');
  assert.equal(brain(['desinstaller', 'demander', '--mode', '3', '--phrase', 'J\'EFFACE TOUT MON BRAIN'], { env: { BRAIN_OS_AUTOMATIQUE: '1' } }).code, 1, 'jamais par une routine');
  assert.equal(brain(['desinstaller', 'demander', '--mode', '3', '--phrase', 'J\'EFFACE TOUT MON BRAIN']).code, 0);
  assert.equal(brain(['desinstaller', 'confirmer']).code, 1, 'pas avant 24 heures');
  assert.ok(existe('AGENTS.md'));
  assert.equal(brain(['desinstaller', 'annuler']).json.annulee, true);
  // On avance l'horloge en réécrivant le verrou : la confirmation efface alors le Brain et écrit le certificat.
  brain(['desinstaller', 'demander', '--mode', '3', '--phrase', 'J\'EFFACE TOUT MON BRAIN']);
  const v = JSON.parse(fs.readFileSync(path.join(PRIVE, 'desinstallation.json'), 'utf8'));
  v.possible_a_partir_de = new Date(Date.now() - 1000).toISOString();
  fs.writeFileSync(path.join(PRIVE, 'desinstallation.json'), JSON.stringify(v));
  const maison = path.join(TMP, 'maison'); fs.mkdirSync(maison);
  const r = brain(['desinstaller', 'confirmer'], { env: { HOME: maison, USERPROFILE: maison } });
  assert.equal(r.code, 0, r.erreur);
  assert.ok(!fs.existsSync(BRAIN), 'le dossier du Brain doit être effacé');
  assert.ok(!fs.existsSync(path.join(PRIVE, 'cle-coffre')), 'la clé doit être effacée en mode 3');
  assert.match(fs.readFileSync(r.json.certificat, 'utf8'), /Certificat de désinstallation/);
});

test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
