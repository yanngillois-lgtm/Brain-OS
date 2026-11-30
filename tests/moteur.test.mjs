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
let e=''; process.stdin.on('data',d=>e+=d); process.stdin.on('end',()=>{
  process.stdout.write(JSON.stringify({is_error:false,result:'Fait.\\nNOTIFICATION: '+(e.includes('pouls')?'RIEN':'Trois priorités aujourd\\'hui.'),total_cost_usd:0.02,session_id:'s1'}));
});`);
fs.chmodSync(FAUX, 0o755);
// Sous Windows, un script ne se lance pas tout seul : on passe par node.
const CLAUDE = process.platform === 'win32' ? `node "${FAUX}"` : FAUX;

function brain(args, { dans = BRAIN, env = {}, entree } = {}) {
  const r = spawnSync(process.execPath, [MOTEUR, ...args], {
    cwd: fs.existsSync(dans) ? dans : TMP, encoding: 'utf8', input: entree,
    env: { ...process.env, BRAIN_OS_PRIVE: PRIVE, BRAIN_OS_CLAUDE: CLAUDE, BRAIN_OS_AUTOMATIQUE: '', ...env },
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
    '01_domaines/entreprise-coaching-lea/projets/programme-6-semaines/feuille-de-route.md', '01_domaines/vie-perso/sante/_index.md', '05_registre/agents.md']) {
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
  const neuf = path.join(TMP, 'moteur-1.1.0');
  fs.cpSync(path.join(RACINE, 'plugins/brain/moteur'), neuf, { recursive: true });
  fs.writeFileSync(path.join(neuf, 'VERSION'), '1.1.0\n');
  fs.writeFileSync(path.join(neuf, 'modeles/routines/nouvelle.md'), '---\ntype: routine\nnom: nouvelle\nquand: a-la-demande\nactif: oui\n---\n\nUne nouvelle routine.\n');
  fs.writeFileSync(path.join(neuf, 'nouveautes.json'), JSON.stringify([{ version: '1.1.0', elements: [
    { id: 'routine-nouvelle', type: 'nouveau', titre: 'Une nouvelle routine', actions: [{ type: 'routine', fichier: 'nouvelle.md' }] },
    { id: 'autre', type: 'amelioration', titre: 'Autre chose', actions: [{ type: 'routine', fichier: 'absente.md' }] }] }]));
  assert.equal(brain(['maj', 'verifier', '--depuis', neuf]).json.nouvelle_version, true);
  const n = brain(['maj', 'nouveautes', '--depuis', neuf]).json;
  assert.equal(n.elements.length, 2);
  const identite = lire('00_systeme/moi/identite.md');
  const r = brain(['maj', 'appliquer', '--depuis', neuf, '--elements', 'routine-nouvelle', '--jamais', 'autre']);
  assert.equal(r.code, 0, r.erreur);
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), '1.1.0');
  assert.ok(existe('00_systeme/routines/nouvelle.md'));
  assert.equal(lire('00_systeme/moi/identite.md'), identite, 'les données ne bougent pas');
  assert.equal(JSON.parse(lire('00_systeme/mises-a-jour.json')).elements.autre, 'jamais');
  assert.equal(brain(['maj', 'revenir']).json.revenu_a, '1.0.0');
  assert.equal(lire('00_systeme/moteur/VERSION').trim(), '1.0.0');
  assert.equal(brain(['maj', 'reporter', '--jours', '7']).code, 0);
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

test('l\'interface : fermée sans code, fermée aux autres hôtes, et elle ne sert que le Brain', async () => {
  const { spawn } = await import('node:child_process');
  const port = 4300 + Math.floor(Math.random() * 400);
  const serveur = spawn(process.execPath, [path.join(BRAIN, '00_systeme/moteur/brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir'], {
    cwd: BRAIN, env: { ...process.env, BRAIN_OS_PRIVE: PRIVE, BRAIN_OS_CLAUDE: CLAUDE, BRAIN_OS_AUTOMATIQUE: '' },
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
