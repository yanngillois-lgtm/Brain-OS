// Tests du socle des idées : catégories, validation, sous-idées, rattachement, et l'écriture sûre des tableaux.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-idees-'));
const BRAIN = path.join(TMP, 'Mon Brain');
const ENV = { ...process.env, BRAIN_OS_PRIVE: path.join(TMP, 'prive'), BRAIN_OS_AUTOMATIQUE: '' };
const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);

function brain(args, { entree, env = {} } = {}) {
  const r = spawnSync(process.execPath, [MOTEUR, ...args], { cwd: fs.existsSync(BRAIN) ? BRAIN : TMP, encoding: 'utf8', input: entree, env: { ...ENV, ...env } });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* texte */ }
  return { code: r.status, sortie: r.stdout, erreur: r.stderr, json };
}
const ajouter = (x, o) => brain(['idees', 'ajouter', '-'], { entree: JSON.stringify(x), ...o });
const table = (nom) => (fs.existsSync(path.join(BRAIN, '02_partage/donnees', `${nom}.jsonl`)) ? fs.readFileSync(path.join(BRAIN, '02_partage/donnees', `${nom}.jsonl`), 'utf8') : '').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const ENTREPRISE = 'entreprise-jardins-de-lea';

test('un Brain d\'avant : ses idées sans catégorie s\'ouvrent telles quelles, dans « à trier »', () => {
  const profil = path.join(TMP, 'profil.json');
  fs.writeFileSync(profil, JSON.stringify({ prenom: 'Léa', assistant: 'Jarvis', activite: 'Paysagiste', domaines: [{ nom: 'Jardins de Léa', resume: 'Créer des jardins', projets: [{ nom: 'Site web' }] }] }));
  assert.equal(brain(['installer', BRAIN, '--profil', `@${profil}`]).code, 0);
  // Des lignes écrites par l'ancienne commande, dont un statut et un type hors des listes.
  brain(['donnees', 'ajouter', 'idees', '-'], { entree: JSON.stringify([{ titre: 'Vendre des plans de jardin', type: 'produit', statut: 'nouvelle' }, { titre: 'Un réel sur la taille', type: 'contenu', statut: 'a-trier' }]) });
  brain(['donnees', 'ajouter', 'contenus', '-'], { entree: JSON.stringify({ titre: 'Avant / après terrasse', statut: 'idee' }) });
  const avant = fs.readFileSync(path.join(BRAIN, '02_partage/donnees/idees.jsonl'), 'utf8');
  const t = brain(['idees', 'tableau']).json;
  assert.equal(t.a_trier, 2);
  assert.equal(t.categories.find((c) => c.id === 'contenu').en_cours, 1);
  assert.equal(t.categories.length, 12);
  assert.equal(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/idees.jsonl'), 'utf8'), avant, 'lire ne réécrit rien');
  // Une ancienne idée de contenu, sans entreprise, garde le droit de changer de statut.
  assert.equal(brain(['idees', 'modifier', 'c-0001', '{"statut":"en-production"}']).code, 0);
});

test('ranger une idée : catégorie, sous-catégorie, entreprise, champs propres', () => {
  const r = ajouter({ titre: 'Application de devis pour paysagistes', categorie: 'projet', sous_categorie: 'Nouvelle application', domaine: ENTREPRISE, projet: 'site-web', priorite: 'haute', champs: { objectif: 'Un devis en 5 minutes' }, etiquettes: ['Devis', 'devis', 'Été'] });
  assert.equal(r.code, 0, r.erreur);
  const l = r.json.ajoutees[0];
  assert.equal(l.id, 'i-0003');
  assert.equal(l.sous_categorie, 'nouvelle-application');
  assert.equal(l.statut, 'nouvelle');
  assert.deepEqual(l.etiquettes, ['devis', 'ete']);
  assert.deepEqual(l.champs, { objectif: 'Un devis en 5 minutes' });
  assert.equal(brain(['idees', 'lister', '--categorie', 'projet']).json.length, 1);
  assert.equal(brain(['idees', 'lister', '--q', 'DEVIS paysagiste']).json.length, 1);
  assert.equal(brain(['idees', 'lister', '--domaine', ENTREPRISE]).json.length, 1);
  assert.ok(fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/idees-evenements.jsonl'), 'utf8').includes('"ajout"'));
});

test('une idée invalide est refusée avec une phrase claire, et rien n\'est écrit', () => {
  const avant = table('idees').length;
  const cas = [
    [{ categorie: 'projet' }, /manque le titre/],
    [{ titre: 'X', categorie: 'licorne' }, /Catégorie inconnue/],
    [{ titre: 'X', categorie: 'projet', sous_categorie: 'reels' }, /n'est pas une sous-catégorie/],
    [{ titre: 'X', statut: 'publie' }, /Statut inconnu/],
    [{ titre: 'X', priorite: 'urgente' }, /Priorité inconnue/],
    [{ titre: 'X', domaine: 'entreprise-fantome' }, /Aucune entreprise/],
    [{ titre: 'X', domaine: ENTREPRISE, projet: 'fantome' }, /Aucun projet/],
    [{ titre: 'X', categorie: 'projet', champs: { hook: 'non' } }, /n'a pas de champ/],
    [{ titre: 'X', couleur: 'bleu' }, /Champ inconnu/],
    [{ titre: 'X', parent: 'i-9999' }, /Aucune idée i-9999/],
    [[{ titre: 'Bonne idée' }, { titre: 'Y', categorie: 'licorne' }], /Catégorie inconnue/],
  ];
  for (const [x, motif] of cas) { const r = ajouter(x); assert.notEqual(r.code, 0, JSON.stringify(x)); assert.match(r.erreur + r.sortie, motif); }
  assert.equal(table('idees').length, avant, 'un lot refusé n\'écrit aucune de ses idées');
});

test('une idée de contenu va dans la banque de contenus, et demande une entreprise', () => {
  assert.match(ajouter({ titre: 'Réel : 3 erreurs de taille', categorie: 'contenu' }).erreur, /toujours à une entreprise/);
  const r = ajouter({ titre: 'Réel : 3 erreurs de taille', categorie: 'contenu', sous_categorie: 'Reels', domaine: ENTREPRISE, format: 'reel', champs: { hook: 'Tu tailles trop tôt' } });
  assert.equal(r.code, 0, r.erreur);
  assert.equal(r.json.ajoutees[0].id, 'c-0002');
  assert.equal(r.json.ajoutees[0].statut, 'idee');
  const ligne = table('contenus').find((l) => l.id === 'c-0002');
  assert.equal(ligne.domaine, ENTREPRISE);
  assert.equal(ligne.categorie, 'contenu');
  assert.match(brain(['idees', 'modifier', 'c-0002', '{"categorie":"projet"}']).erreur, /ne se transforme pas encore/);
  assert.match(brain(['idees', 'modifier', 'c-0002', '{"statut":"gardee"}']).erreur, /Statut inconnu/);
});

test('les sous-idées : un arbre, sans boucle, quatre niveaux au plus', () => {
  const r = brain(['idees', 'sous-idee', 'i-0003', '-'], { entree: JSON.stringify([{ titre: 'Modèle de devis', categorie: 'produit' }, { titre: 'Catalogue de plantes' }]) });
  assert.equal(r.code, 0, r.erreur);
  assert.deepEqual(r.json.ajoutees.map((l) => l.parent), ['i-0003', 'i-0003']);
  const fiche = brain(['idees', 'lire', 'i-0003']).json;
  assert.deepEqual(fiche.sous_idees.map((l) => l.id), ['i-0004', 'i-0005']);
  assert.equal(fiche.categorie.id, 'projet');
  assert.deepEqual(brain(['idees', 'lire', 'i-0004']).json.ancetres, [{ id: 'i-0003', titre: 'Application de devis pour paysagistes' }]);
  assert.match(brain(['idees', 'modifier', 'i-0003', '{"parent":"i-0004"}']).erreur, /propres sous-idées/);
  assert.match(brain(['idees', 'modifier', 'i-0003', '{"parent":"i-0003"}']).erreur, /propres sous-idées/);
  let parent = 'i-0004';
  for (let n = 0; n < 2; n++) { const x = brain(['idees', 'sous-idee', parent, `{"titre":"Niveau ${n + 3}"}`]); assert.equal(x.code, 0, x.erreur); parent = x.json.ajoutees[0].id; }
  assert.match(brain(['idees', 'sous-idee', parent, '{"titre":"Trop profond"}']).erreur, /Pas plus de 4 niveaux/);
  assert.equal(brain(['idees', 'lister', '--racines']).json.some((l) => l.parent), false);
});

test('modifier : trier, rattacher, retirer un champ, changer de catégorie', () => {
  let r = brain(['idees', 'modifier', 'i-0001', JSON.stringify({ categorie: 'business', sous_categorie: 'nouvelle-source-de-revenus', champs: { client_cible: 'Particuliers' } })]);
  assert.equal(r.code, 0, r.erreur);
  assert.equal(r.json.categorie, 'business');
  r = brain(['idees', 'modifier', 'i-0001', '{"champs":{"marche":"Bretagne"}}']);
  assert.deepEqual(r.json.champs, { client_cible: 'Particuliers', marche: 'Bretagne' }, 'les champs s\'ajoutent');
  r = brain(['idees', 'modifier', 'i-0001', '{"champs":{"marche":null}}']);
  assert.deepEqual(r.json.champs, { client_cible: 'Particuliers' });
  r = brain(['idees', 'modifier', 'i-0001', '{"categorie":"offre"}']);
  assert.equal(r.json.sous_categorie, undefined, 'la sous-catégorie de l\'ancienne catégorie part');
  assert.equal(r.json.champs, undefined, 'ses champs aussi');
  r = brain(['idees', 'rattacher', 'i-0001', '--domaine', ENTREPRISE, '--projet', 'site-web']);
  assert.equal(r.json.domaine, ENTREPRISE);
  assert.equal(r.json.projet, 'site-web');
  r = brain(['idees', 'modifier', 'i-0001', '{"liens":[{"vers":"i-0003","genre":"complete"}],"statut":"gardee"}']);
  assert.equal(r.code, 0, r.erreur);
  assert.match(brain(['idees', 'modifier', 'i-0001', '{"liens":[{"vers":"i-0001","genre":"complete"}]}']).erreur, /Lien impossible/);
  assert.match(brain(['idees', 'modifier', 'i-9999', '{"statut":"gardee"}']).erreur, /Aucune idée i-9999/);
  assert.equal(brain(['idees', 'tableau']).json.a_trier, table('idees').filter((l) => !l.categorie && !['realisee', 'abandonnee'].includes(l.statut)).length);
});

test('une idée qui revient n\'est pas recopiée : son signal monte', () => {
  const r = ajouter({ titre: 'application de DEVIS pour paysagistes' });
  assert.equal(r.json.ajoutees.length, 0);
  assert.equal(r.json.doublons[0].signal, 2);
});

test('les catégories se règlent dans 00_systeme/idees.json : ajouter, renommer, masquer', () => {
  fs.writeFileSync(path.join(BRAIN, '00_systeme/idees.json'), JSON.stringify({ categories: { projet: { nom: 'Chantiers', sous: ['Jardin témoin'], champs: ['Surface'] }, perso: { masquee: true }, 'Recettes du jardin': { sous: ['Confitures'] } } }));
  const c = brain(['idees', 'categories']).json;
  assert.equal(c.find((x) => x.id === 'projet').nom, 'Chantiers');
  assert.ok(!c.some((x) => x.id === 'perso'));
  assert.equal(c.length, 12);
  assert.equal(brain(['idees', 'categories', '--toutes']).json.length, 13);
  assert.equal(ajouter({ titre: 'Confiture de rhubarbe', categorie: 'recettes-du-jardin', sous_categorie: 'confitures' }).code, 0);
  assert.equal(ajouter({ titre: 'Jardin de démonstration', categorie: 'projet', sous_categorie: 'jardin-temoin', champs: { surface: '200 m²' } }).code, 0);
});

test('sans la personne, pas plus de 20 idées à la fois', () => {
  const lot = Array.from({ length: 21 }, (_, n) => ({ titre: `Idée de routine ${n}` }));
  assert.match(ajouter(lot, { env: { BRAIN_OS_AUTOMATIQUE: '1' } }).erreur, /Pas plus de 20/);
});

test('écriture sûre : douze programmes écrivent en même temps, aucune ligne n\'est perdue', async () => {
  const avant = table('taches').length;
  const lancer = (n) => new Promise((ok) => {
    const e = spawn(process.execPath, [MOTEUR, 'donnees', 'ajouter', 'taches', JSON.stringify({ titre: `Tâche simultanée ${n}` })], { cwd: BRAIN, env: ENV, stdio: 'ignore' });
    e.on('close', ok);
  });
  const codes = await Promise.all(Array.from({ length: 12 }, (_, n) => lancer(n)));
  assert.deepEqual(codes, Array(12).fill(0));
  const apres = table('taches');
  assert.equal(apres.length, avant + 12);
  assert.equal(new Set(apres.map((l) => l.id)).size, apres.length, 'pas deux fois le même numéro');
  assert.deepEqual(fs.readdirSync(path.join(BRAIN, '02_partage/donnees')).filter((f) => /verrou|provisoire/.test(f)), [], 'ni verrou ni fichier provisoire ne restent');
});

test('écriture sûre : un verrou oublié après un plantage ne bloque pas, un verrou tenu fait patienter puis prévient', async () => {
  const { avecVerrou, ecrireEntier } = await charger('base.mjs');
  const f = path.join(TMP, 'essai.jsonl');
  ecrireEntier(f, 'un\n');
  fs.mkdirSync(`${f}.verrou`);
  const vieux = new Date(Date.now() - 60 * 1000);
  fs.utimesSync(`${f}.verrou`, vieux, vieux);
  assert.equal(avecVerrou(f, () => 'passé'), 'passé');
  assert.ok(!fs.existsSync(`${f}.verrou`));
  fs.mkdirSync(`${f}.verrou`);
  assert.throws(() => avecVerrou(f, () => 'jamais'), /en cours d'écriture/);
  fs.rmSync(`${f}.verrou`, { recursive: true });
  assert.throws(() => avecVerrou(f, () => { throw new Error('raté'); }), /raté/);
  assert.ok(!fs.existsSync(`${f}.verrou`), 'le verrou est rendu même si l\'action échoue');
  assert.equal(fs.readFileSync(f, 'utf8'), 'un\n');
});

// ---------- Les routes de l'interface (/api/v1/idees) ----------
test('interface : les routes des idées lisent, ajoutent, modifient, et refusent ce qui est mal formé', async () => {
  const r = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  const liste = r.lireIdees(BRAIN, '/api/v1/idees', new URLSearchParams());
  assert.ok(liste.idees.length >= 5);
  assert.ok(liste.domaines.some((d) => d.id === ENTREPRISE));
  assert.deepEqual(Object.keys(liste.statuts), ['idees', 'contenus']);
  assert.equal(r.lireIdees(BRAIN, '/api/v1/idees', new URLSearchParams('categorie=contenu')).idees.every((l) => l.categorie === 'contenu'), true);
  assert.equal(r.lireIdees(BRAIN, '/api/v1/idees/fiche', new URLSearchParams('id=i-0003')).idee.id, 'i-0003');
  assert.throws(() => r.lireIdees(BRAIN, '/api/v1/idees/fiche', new URLSearchParams('id=../../etc')), /Idée inconnue/);
  assert.equal(r.lireIdees(BRAIN, '/api/v1/idees/ailleurs', new URLSearchParams()), undefined);
  const a = (await r.ecrireIdees(BRAIN, '/api/v1/idees/ajouter', { idee: { titre: 'Venue de l\'interface', categorie: 'offre' } }));
  assert.equal(a.ajoutees[0].origine, 'interface');
  const id = a.ajoutees[0].id;
  assert.equal((await r.ecrireIdees(BRAIN, '/api/v1/idees/modifier', { id, changement: { statut: 'gardee' } })).statut, 'gardee');
  assert.equal((await r.ecrireIdees(BRAIN, '/api/v1/idees/sous-idee', { parent: id, idee: { titre: 'Sa sous-idée' } })).ajoutees[0].parent, id);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/modifier', { id: 'x', changement: {} }), /Demande invalide/);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/ajouter', { idee: 'texte' }), /Demande invalide/);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/modifier', { id, changement: { statut: 'inventé' } }), /Statut inconnu/);
  const resume = r.resumeIdees(BRAIN);
  assert.ok(resume.total >= resume.a_trier + resume.categories.reduce((s, c) => s + c.en_cours, 0), 'une catégorie masquée compte dans le total, pas dans la liste');
  assert.ok(resume.categories.find((c) => c.id === 'offre').en_cours >= 1);
});

test('interface : la page des idées est servie, chargée avant app.js, et branchée', () => {
  const pub = (f) => fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/interface/public', f), 'utf8');
  const html = pub('index.html');
  assert.ok(html.indexOf('/idees.js') > 0 && html.indexOf('/idees.js') < html.indexOf('/app.js'));
  assert.match(fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/interface/serveur.mjs'), 'utf8'), /'\/idees\.js'/);
  assert.match(pub('app.js'), /window\.BrainModules/);
  assert.doesNotMatch(pub('idees.js'), /innerHTML/, 'jamais de innerHTML dans l\'interface');
});

// ---------- Lot 3 : la capture rapide et le passage en contenu ----------
test('capture rapide : un texte, plusieurs idées ; puces retirées, répétitions ignorées, tout arrive « à trier »', async () => {
  const c = await charger('idees/coeur.mjs');
  assert.deepEqual(c.decouperTexte('- Un\n\n2. Deux\r\n• un\n   \nTrois – quatre'), ['Un', 'Deux', 'Trois – quatre']);
  const r = c.capturerIdees(BRAIN, 'Capture numéro un\n* Capture numéro deux', { origine: 'interface' });
  assert.equal(r.ajoutees.length, 2);
  assert.equal(r.a_trier, 2);
  assert.ok(r.ajoutees.every((l) => l.categorie === 'a-trier' && l.origine === 'interface'));
  assert.equal(c.capturerIdees(BRAIN, 'Capture rangée', { categorie: 'offre' }).ajoutees[0].categorie, 'offre');
  assert.equal(c.capturerIdees(BRAIN, 'capture numéro un').doublons.length, 1, 'une idée déjà notée fait monter son signal');
  assert.throws(() => c.capturerIdees(BRAIN, '  \n - \n'), /au moins une idée/);
  assert.throws(() => c.capturerIdees(BRAIN, Array.from({ length: 31 }, (_, i) => `Idée en trop ${i}`).join('\n')), /Pas plus de 30/);
  assert.throws(() => c.capturerIdees(BRAIN, 'Mal rangée', { categorie: 'inconnue' }), /Catégorie inconnue/i);
  const sortie = brain(['idees', 'capturer', 'Depuis le terminal\nEt une autre']);
  assert.equal(sortie.json.ajoutees.length, 2, sortie.erreur);
});

test('passer une idée en idée de contenu : elle change de tableau, garde son texte, et rien n\'est perdu', async () => {
  const c = await charger('idees/coeur.mjs');
  const id = c.ajouterIdees(BRAIN, { titre: 'Raconter le chantier en vidéo', prochain_pas: 'Filmer lundi', priorite: 'haute' }).ajoutees[0].id;
  assert.throws(() => c.passerEnContenu(BRAIN, id), /se rattache à une entreprise/);
  assert.throws(() => c.passerEnContenu(BRAIN, id, { domaine: 'entreprise-fantome' }));
  assert.ok(table('idees').some((l) => l.id === id), 'un refus ne retire rien');
  const r = c.passerEnContenu(BRAIN, id, { domaine: ENTREPRISE });
  assert.match(r.contenu.id, /^c-/);
  const contenu = table('contenus').find((l) => l.id === r.contenu.id);
  assert.equal(contenu.titre, 'Raconter le chantier en vidéo');
  assert.equal(contenu.domaine, ENTREPRISE);
  assert.equal(contenu.statut, 'idee');
  assert.equal(contenu.prochain_pas, 'Filmer lundi');
  assert.ok(!table('idees').some((l) => l.id === id));
  assert.ok(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/idees.corbeille.jsonl'), 'utf8').includes(id), 'l\'idée d\'origine est dans la corbeille');
  assert.throws(() => c.passerEnContenu(BRAIN, r.contenu.id, { domaine: ENTREPRISE }), /déjà une idée de contenu/);
  const parent = c.ajouterIdees(BRAIN, { titre: 'Idée avec des enfants' }).ajoutees[0].id;
  c.ajouterIdees(BRAIN, { titre: 'Son enfant', parent });
  assert.throws(() => c.passerEnContenu(BRAIN, parent, { domaine: ENTREPRISE }), /sous-idées/);
});

test('interface : capturer et passer en contenu par les routes ; la capture est ouvrable de partout', async () => {
  const r = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  assert.equal((await r.ecrireIdees(BRAIN, '/api/v1/idees/capturer', { texte: 'Par la route une\nPar la route deux' })).ajoutees.length, 2);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/capturer', { texte: 42 }), /Demande invalide/);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/capturer', { texte: 'x'.repeat(12001) }), /Demande invalide/);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/en-contenu', { id: '../x', domaine: ENTREPRISE }), /Demande invalide/);
  const pub = (f) => fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/interface/public', f), 'utf8');
  assert.match(pub('app.js'), /k === 'i' && capture/);
  assert.match(pub('app.js'), /capture-flottante/);
  assert.match(pub('style.css'), /\.capture-flottante/);
});

// ---------- Lot 5 : le découpage proposé par l'assistant ----------
test('découpage : l\'assistant propose, rien n\'est écrit ; la personne garde ce qu\'elle veut', async () => {
  const c = await charger('idees/coeur.mjs');
  const d = await charger('idees/decoupage.mjs');
  const id = c.ajouterIdees(BRAIN, { titre: 'Refaire tout le site de <b>Léa</b>', resume: 'Trop gros pour une seule idée', domaine: ENTREPRISE }).ajoutees[0].id;
  c.ajouterIdees(BRAIN, { titre: 'Écrire la page d\'accueil', parent: id });
  const demande = d.demandeDecoupage(BRAIN, id);
  assert.match(demande, /aucun outil/);
  assert.ok(!demande.includes('<b>'), 'le texte de l\'idée ne peut pas glisser une balise dans la demande');
  assert.match(demande, /- Écrire la page d'accueil/);
  const avant = table('idees').length;
  let recu = null;
  const lancer = async (b, texte, options) => {
    recu = options;
    return { ok: true, cout: 0.0123, texte: 'Voici :\n' + JSON.stringify([
      { titre: 'Lister les pages à garder', resume: 'Faire le tri de l\'existant.' },
      { titre: 'écrire la page d\'accueil' }, { titre: 'Refaire tout le site de <b>Léa</b>' }, { titre: 'Lister les pages à garder' },
      { titre: 42 }, 'texte', { titre: 'ab' }, { titre: 'Choisir les photos', resume: 7 },
    ]) };
  };
  const p = await d.proposerDecoupage(BRAIN, id, { lancer });
  assert.equal(recu.reglages, 'analyse');
  assert.ok(recu.budgetMax <= 0.5, 'la demande est plafonnée');
  assert.deepEqual(p.propositions, [{ titre: 'Lister les pages à garder', resume: 'Faire le tri de l\'existant.' }, { titre: 'Choisir les photos' }]);
  assert.equal(table('idees').length, avant, 'proposer n\'écrit aucune idée');
  const depense = table('executions').filter((e) => e.routine === 'idees-decoupage');
  assert.equal(depense.length, 1); assert.equal(depense[0].cout, 0.0123);
  const g = d.garderDecoupage(BRAIN, id, [p.propositions[1]], { origine: 'interface' });
  assert.equal(g.ajoutees.length, 1);
  assert.equal(g.ajoutees[0].parent, id);
  assert.equal(g.ajoutees[0].domaine, ENTREPRISE, 'la sous-idée suit l\'entreprise de son parent');
  assert.equal(g.ajoutees[0].source, 'decoupage');
  assert.throws(() => d.garderDecoupage(BRAIN, id, []), /au moins une/);
  assert.throws(() => d.garderDecoupage(BRAIN, id, [{ resume: 'sans titre' }]), /besoin d'un titre/);
});

test('découpage : réponse illisible, assistant en panne, budget atteint, idée trop profonde — tout est refusé clairement', async () => {
  const c = await charger('idees/coeur.mjs');
  const d = await charger('idees/decoupage.mjs');
  const id = c.ajouterIdees(BRAIN, { titre: 'Une idée à découper prudemment' }).ajoutees[0].id;
  await assert.rejects(() => d.proposerDecoupage(BRAIN, id, { lancer: async () => ({ ok: true, texte: 'Je ne sais pas.', cout: 0 }) }), /pas lisible/);
  await assert.rejects(() => d.proposerDecoupage(BRAIN, id, { lancer: async () => ({ ok: true, texte: '[{"titre": "Une idée à découper prudemment"}]', cout: 0 }) }), /rien proposé de nouveau/);
  await assert.rejects(() => d.proposerDecoupage(BRAIN, id, { lancer: async () => ({ ok: false, texte: '', erreur: 'pas connecté', cout: 0 }) }), /n'a pas répondu : pas connecté/);
  await assert.rejects(() => d.proposerDecoupage(BRAIN, 'i-9999', { lancer: async () => assert.fail('pas d\'appel') }), /Aucune idée/);
  assert.equal(d.lirePropositions('[{"titre":"A b c"}'), null);
  assert.equal(d.lirePropositions(JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ titre: `Sous-idée numéro ${i}` })))).length, 7);
  // Quatre niveaux au plus : une idée au niveau 4 ne se découpe pas, et l'assistant n'est pas appelé.
  let courant = id;
  for (let n = 2; n <= 4; n += 1) courant = c.ajouterIdees(BRAIN, { titre: `Niveau ${n} du découpage prudent`, parent: courant }).ajoutees[0].id;
  await assert.rejects(() => d.proposerDecoupage(BRAIN, courant, { lancer: async () => assert.fail('pas d\'appel') }), /pas plus bas que 4 niveaux/);
  // Budget du mois atteint : pas d'appel.
  const fichierConfig = path.join(BRAIN, '00_systeme/brain.json');
  const config = fs.readFileSync(fichierConfig, 'utf8');
  const b = (await charger('donnees.mjs'));
  b.ajouter(BRAIN, 'executions', { routine: 'essai', statut: 'ok', cout: 5 });
  fs.writeFileSync(fichierConfig, JSON.stringify({ ...JSON.parse(config), budget_mensuel: 1 }));
  try {
    assert.equal(b.budget(BRAIN).bloque, true);
    await assert.rejects(() => d.proposerDecoupage(BRAIN, id, { lancer: async () => assert.fail('pas d\'appel') }), /budget IA du mois est atteint/);
  } finally { fs.writeFileSync(fichierConfig, config); }
});

test('interface : le découpage par les routes ; la fiche propose, puis garde seulement ce qui est coché', async () => {
  const r = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  const id = (await r.ecrireIdees(BRAIN, '/api/v1/idees/ajouter', { idee: { titre: 'Idée large vue par la route' } })).ajoutees[0].id;
  const lancer = async () => ({ ok: true, cout: 0, texte: '[{"titre":"Premier morceau"},{"titre":"Second morceau"}]' });
  const p = await r.ecrireIdees(BRAIN, '/api/v1/idees/decouper', { id }, { lancer });
  assert.equal(p.propositions.length, 2);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/decouper', { id: 'x' }, { lancer }), /Demande invalide/);
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/garder-decoupage', { id, sous_idees: 'tout' }), /Demande invalide/);
  const g = await r.ecrireIdees(BRAIN, '/api/v1/idees/garder-decoupage', { id, sous_idees: [p.propositions[0]] });
  assert.deepEqual(g.ajoutees.map((l) => l.titre), ['Premier morceau']);
  assert.equal(r.lireIdees(BRAIN, '/api/v1/idees/fiche', new URLSearchParams(`id=${id}`)).sous_idees.length, 1);
  // Deux demandes en même temps : la seconde est refusée, pour ne pas payer deux fois.
  let lacher; const lent = () => new Promise((ok) => { lacher = () => ok({ ok: true, cout: 0, texte: '[{"titre":"Troisième morceau"}]' }); });
  const premiere = r.ecrireIdees(BRAIN, '/api/v1/idees/decouper', { id }, { lancer: lent });
  await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/decouper', { id }, { lancer }), /déjà un découpage/);
  lacher(); assert.equal((await premiere).propositions.length, 1);
  const js = fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/interface/public/idees.js'), 'utf8');
  assert.match(js, /\/api\/v1\/idees\/decouper/); assert.match(js, /garder-decoupage/);
});

// ---------- Lot 6 : les pièces jointes ----------
test('pièces jointes : un lien, un petit fichier dans le Brain, puis les fichiers dans le dossier du cloud', async () => {
  const c = await charger('idees/coeur.mjs');
  const p = await charger('idees/pieces.mjs');
  const ancienPrive = process.env.BRAIN_OS_PRIVE; process.env.BRAIN_OS_PRIVE = ENV.BRAIN_OS_PRIVE;
  try {
    const id = c.ajouterIdees(BRAIN, { titre: 'Idée avec des pièces: jointes?' }).ajoutees[0].id;
    // Sans dossier réglé : le lien passe, le petit fichier reste dans le Brain, le gros est refusé.
    assert.equal(p.etatPieces(BRAIN).dossier, '');
    const lien = p.joindreLien(BRAIN, id, { url: 'https://www.exemple.fr/devis?x=1' });
    assert.equal(lien.nom, 'exemple.fr'); assert.equal(lien.genre, 'lien');
    assert.throws(() => p.joindreLien(BRAIN, id, { url: 'https://www.exemple.fr/devis?x=1' }), /déjà joint/);
    assert.throws(() => p.joindreLien(BRAIN, id, { url: 'javascript:alert(1)' }), /http et https/);
    assert.throws(() => p.joindreLien(BRAIN, id, { url: 'file:///C:/secret.txt' }), /http et https/);
    assert.throws(() => p.joindreLien(BRAIN, id, { url: 'https://moi:secret@exemple.fr/' }), /mot de passe/);
    assert.throws(() => p.joindreLien(BRAIN, id, { url: 'pas un lien' }), /adresse complète/);
    assert.throws(() => p.joindreLien(BRAIN, 'i-9999', { url: 'https://exemple.fr' }), /Aucune idée/);
    const petit = p.joindreFichier(BRAIN, id, { nom: 'note.pdf', contenu: Buffer.from('petite note') });
    assert.equal(petit.ou, 'brain');
    assert.ok(fs.existsSync(path.join(BRAIN, '02_partage/idees/pieces', petit.chemin)));
    assert.equal(petit.chemin, `${id}-note.pdf`, 'dans le Brain : un nom sans espace ni accent, l\'idée en tête');
    assert.equal(petit.nom, 'note.pdf');
    assert.ok(fs.existsSync(path.join(BRAIN, '02_partage/idees/pieces/_index.md')) && fs.existsSync(path.join(BRAIN, '02_partage/idees/_index.md')));
    const second = p.joindreFichier(BRAIN, id, { nom: 'Note.PDF', contenu: Buffer.from('autre note') });
    assert.equal(second.chemin, `${id}-note-2.pdf`, 'un nom déjà pris est numéroté');
    assert.throws(() => p.joindreFichier(BRAIN, id, { nom: 'gros.pdf', contenu: Buffer.alloc(p.PLAFOND_BRAIN + 1) }), /trop lourd pour rester dans le Brain/);
    assert.throws(() => p.joindreFichier(BRAIN, id, { nom: 'extrait.mp4', contenu: Buffer.from('v') }), /trop lourd pour rester dans le Brain/, 'une vidéo ne va jamais dans git');
    assert.throws(() => p.joindreFichier(BRAIN, id, { nom: 'note-bis.pdf', contenu: Buffer.from('petite note') }), /déjà joint/);
    assert.throws(() => p.joindreFichier(BRAIN, id, { nom: 'vide.pdf', contenu: Buffer.alloc(0) }), /vide/);
    // Avec le dossier du cloud : tout y va, rangé par idée ; un nom déjà pris est numéroté, jamais écrasé.
    const drive = path.join(TMP, 'Mon Drive');
    fs.mkdirSync(drive);
    assert.throws(() => p.reglerDossier(BRAIN, 'dossier/relatif'), /chemin complet/);
    assert.throws(() => p.reglerDossier(BRAIN, path.join(BRAIN, '02_partage')), /dans le Brain/);
    assert.throws(() => p.reglerDossier(BRAIN, path.join(TMP, 'absent', 'encore', 'Idées')), /Je ne trouve pas/);
    const cible = path.join(drive, 'Brain OS', 'Idées');
    assert.equal(p.reglerDossier(BRAIN, cible).disponible, true);
    assert.ok(!fs.readFileSync(path.join(BRAIN, '00_systeme/brain.json'), 'utf8').includes('Mon Drive'), 'le chemin de l\'ordinateur ne part pas dans le Brain');
    const a = p.joindreFichier(BRAIN, id, { nom: '..\\..\\plan du jardin.pdf', contenu: Buffer.from('plan A') });
    const b = p.joindreFichier(BRAIN, id, { nom: 'plan du jardin.pdf', contenu: Buffer.from('plan B') });
    assert.equal(a.ou, 'dossier'); assert.equal(a.nom, 'plan du jardin.pdf'); assert.equal(b.nom, 'plan du jardin (2).pdf');
    assert.ok(a.chemin.startsWith(`${id} idee-avec-des-pieces`));
    assert.equal(fs.readFileSync(path.join(cible, a.chemin), 'utf8'), 'plan A');
    assert.equal(fs.readFileSync(path.join(cible, b.chemin), 'utf8'), 'plan B');
    assert.deepEqual(fs.readdirSync(drive), ['Brain OS'], 'rien n\'est écrit hors du dossier réglé');
    const video = p.joindreFichier(BRAIN, id, { nom: 'chantier.mp4', contenu: Buffer.alloc(p.PLAFOND_BRAIN + 10) });
    assert.equal(video.ou, 'dossier');
    // L'état de chaque pièce : ok, modifiée, introuvable.
    fs.writeFileSync(path.join(cible, a.chemin), 'plan A retouché');
    fs.rmSync(path.join(cible, b.chemin));
    const etats = Object.fromEntries(p.listerPieces(BRAIN, id).map((x) => [x.id, x.etat]));
    assert.equal(etats[a.id], 'modifie'); assert.equal(etats[b.id], 'introuvable'); assert.equal(etats[video.id], 'ok'); assert.equal(etats[lien.id], 'ok'); assert.equal(etats[petit.id], 'ok');
    assert.throws(() => p.trouverPiece(BRAIN, b.id), /Je ne trouve plus ce fichier/);
    assert.equal(p.trouverPiece(BRAIN, a.id).chemin, path.join(cible, a.chemin));
    assert.equal(p.ouvrirPiece(BRAIN, lien.id).url, 'https://www.exemple.fr/devis?x=1');
    // Détacher ne supprime jamais le fichier.
    p.detacherPiece(BRAIN, a.id);
    assert.ok(fs.existsSync(path.join(cible, a.chemin)));
    assert.ok(!p.listerPieces(BRAIN, id).some((x) => x.id === a.id));
    assert.ok(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/pieces.corbeille.jsonl'), 'utf8').includes(a.id));
    // Le cloud arrêté : le dossier ne répond plus, le dépôt est refusé clairement et la pièce est « introuvable ».
    fs.renameSync(drive, path.join(TMP, 'Drive arrêté'));
    assert.equal(p.etatPieces(BRAIN).disponible, false);
    assert.throws(() => p.joindreFichier(BRAIN, id, { nom: 'tard.pdf', contenu: Buffer.from('tard') }), /ne répond pas/);
    assert.equal(p.listerPieces(BRAIN, id).find((x) => x.id === video.id).etat, 'introuvable');
    fs.renameSync(path.join(TMP, 'Drive arrêté'), drive);
    assert.equal(p.reglerDossier(BRAIN, '').dossier, '', 'on peut retirer le réglage');
    assert.equal(p.listerPieces(BRAIN, id).find((x) => x.id === video.id).etat, 'ailleurs');
    p.reglerDossier(BRAIN, cible);
  } finally { if (ancienPrive === undefined) delete process.env.BRAIN_OS_PRIVE; else process.env.BRAIN_OS_PRIVE = ancienPrive; }
});

test('pièces jointes : les noms piégés et les programmes sont refusés', async () => {
  const p = await charger('idees/pieces.mjs');
  assert.equal(p.nomSur('C:\\Users\\moi\\Bureau\\Devis final.PDF'), 'Devis final.PDF');
  assert.equal(p.nomSur('../../etc/passwd.txt'), 'passwd.txt');
  assert.equal(p.nomSur('  .cache<>:"|?*.png. '), 'cache .png');
  assert.equal(p.nomSur('CON.txt'), 'fichier CON.txt');
  assert.equal(p.nomSur(`${'a'.repeat(200)}.pdf`).length, 120);
  for (const mauvais of ['virus.exe', 'facture.pdf.bat', 'raccourci.lnk', 'macro.vbs', 'script.PS1', 'page.js', 'installe.msi']) assert.throws(() => p.nomSur(mauvais), /peut lancer un programme/, mauvais);
  assert.throws(() => p.nomSur('sans-extension'), /pas d'extension/);
  assert.throws(() => p.nomSur('...'), /pas de nom utilisable/);
});

test('interface : les pièces jointes par les routes ; la fiche les montre avec leur rangement', async () => {
  const r = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  const ancienPrive = process.env.BRAIN_OS_PRIVE; process.env.BRAIN_OS_PRIVE = ENV.BRAIN_OS_PRIVE;
  try {
    const id = (await r.ecrireIdees(BRAIN, '/api/v1/idees/ajouter', { idee: { titre: 'Idée à pièces par la route' } })).ajoutees[0].id;
    const fichier = r.deposerPiece(BRAIN, new URLSearchParams({ idee: id, nom: 'photo.png' }), Buffer.from('image'));
    assert.equal(fichier.genre, 'fichier');
    assert.throws(() => r.deposerPiece(BRAIN, new URLSearchParams({ idee: '../x', nom: 'photo.png' }), Buffer.from('image')), /Idée inconnue/);
    assert.throws(() => r.deposerPiece(BRAIN, new URLSearchParams({ idee: id, nom: 'outil.exe' }), Buffer.from('x')), /programme/);
    const lien = await r.ecrireIdees(BRAIN, '/api/v1/idees/joindre-lien', { idee: id, url: 'https://exemple.fr/page' });
    await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/joindre-lien', { idee: id, url: 42 }), /Demande invalide/);
    await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/dossier-pieces', { dossier: 7 }), /Demande invalide/);
    await assert.rejects(() => r.ecrireIdees(BRAIN, '/api/v1/idees/ouvrir-piece', { id: 'x' }), /Demande invalide/);
    const fiche = r.lireIdees(BRAIN, '/api/v1/idees/fiche', new URLSearchParams(`id=${id}`));
    assert.deepEqual(fiche.pieces.map((x) => x.id).sort(), [fichier.id, lien.id].sort());
    assert.ok(fiche.rangement.dossier.endsWith('Idées'));
    assert.equal((await r.ecrireIdees(BRAIN, '/api/v1/idees/detacher-piece', { id: lien.id })).detachee.id, lien.id);
    assert.equal((await r.ecrireIdees(BRAIN, '/api/v1/idees/ouvrir-piece', { id: lien.id }).catch((e) => e.message)), `Aucune pièce jointe ${lien.id}.`);
    const serveur = fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/interface/serveur.mjs'), 'utf8');
    assert.match(serveur, /chemin === DEPOT_PIECE/);
    assert.ok(serveur.indexOf('chemin === DEPOT_PIECE') < serveur.indexOf('const corps = await lireJsonCorps(req);'), 'le fichier est lu avant qu\'on attende du JSON');
  } finally { if (ancienPrive === undefined) delete process.env.BRAIN_OS_PRIVE; else process.env.BRAIN_OS_PRIVE = ancienPrive; }
});

// ---------- Lot 7 : le skill et les droits de la voix et du téléphone ----------
test('skill idees : chaque commande citée existe vraiment, et marche sur un Brain', () => {
  const skill = fs.readFileSync(path.join(RACINE, 'plugins/brain/skills/idees/SKILL.md'), 'utf8');
  const citees = new Set([...skill.matchAll(/`brain idees ([a-z-]+)(?: (dossier|lien|fichier|lister|detacher))?/g)].map((m) => (m[1] === 'pieces' ? `pieces ${m[2] || ''}`.trim() : m[1])));
  for (const attendue of ['ajouter', 'capturer', 'categories', 'lister', 'lire', 'modifier', 'rattacher', 'sous-idee', 'en-contenu', 'tableau', 'decouper', 'chercher', 'jumelles', 'fusionner', 'distinctes', 'pieces lien', 'pieces fichier', 'pieces dossier', 'pieces lister', 'pieces detacher']) assert.ok(citees.has(attendue), `le skill parle de « ${attendue} »`);
  // Une commande inconnue est refusée par le moteur avec la liste des commandes : aucune de celles du skill ne l'est.
  for (const c of citees) {
    const r = brain(['idees', ...c.split(' '), ...(c === 'tableau' || c === 'categories' || c === 'lister' || c === 'jumelles' || c === 'pieces dossier' ? [] : ['i-0000'])]);
    assert.ok(!/^✗ Commandes : /m.test(r.erreur + r.sortie), `« idees ${c} » est une commande connue : ${r.erreur}`);
  }
  assert.match(brain(['idees', 'nimporte']).erreur, /Commandes : idees tableau/);
  // Le scénario du skill, de bout en bout : noter, retrouver, ranger.
  const a = brain(['idees', 'ajouter', JSON.stringify([{ titre: 'Scénario du skill : atelier compost', phrase_origine: 'faudrait un atelier compost', certitude: 'basse', a_confirmer: true }])]).json;
  assert.equal(a.a_trier, 1);
  const id = a.ajoutees[0].id;
  assert.ok(brain(['idees', 'lister', '--q', 'atelier compost']).json.some((l) => l.id === id));
  assert.ok(brain(['idees', 'lister', '--categorie', 'a-trier']).json.some((l) => l.id === id));
  assert.equal(brain(['idees', 'modifier', id, JSON.stringify({ categorie: 'offre', a_confirmer: null })]).json.categorie, 'offre');
  assert.equal(brain(['idees', 'rattacher', id, '--domaine', ENTREPRISE]).json.domaine, ENTREPRISE);
  assert.equal(brain(['idees', 'lire', id]).json.idee.categorie, 'offre');
});

test('voix et téléphone : lire, noter et ranger les idées ; rien de payant, rien qui touche aux fichiers', () => {
  for (const canal of ['voix', 'telephone']) {
    const droits = JSON.parse(fs.readFileSync(path.join(RACINE, `plugins/brain/moteur/reglages/${canal}.json`), 'utf8')).permissions;
    const idees = droits.allow.filter((x) => x.includes('brain.mjs idees ')).map((x) => /idees (.*)\)$/.exec(x)[1]);
    assert.deepEqual(idees, ['tableau*', 'categories*', 'lister*', 'chercher *', 'jumelles*', 'lire *', 'ajouter *', 'capturer *', 'modifier *', 'rattacher *', 'sous-idee *', 'en-contenu *', 'pieces lister*', 'pieces lien *'], canal);
    assert.ok(!droits.allow.some((x) => /brain\.mjs idees \*|brain\.mjs idees(\*|\))|idees decouper|idees (fusionner|distinctes)|pieces (fichier|dossier|detacher)|pieces \*/.test(x)), `${canal} : pas de droit large sur les idées`);
    assert.ok(droits.deny.includes('Write') && droits.deny.includes('Edit'));
  }
  const analyse = JSON.parse(fs.readFileSync(path.join(RACINE, 'plugins/brain/moteur/reglages/analyse.json'), 'utf8')).permissions;
  assert.deepEqual(analyse.allow, [], 'le découpage par l\'assistant reste sans aucun outil');
});

// ---------- Lot 8 : retrouver une idée, repérer les jumelles ----------
test('recherche : le meilleur d\'abord, sans accents, par début de mot, au pluriel, dans les pièces jointes ; rapide sur 5 000 idées', async () => {
  const r = await charger('idees/recherche.mjs');
  const a = brain(['idees', 'ajouter', JSON.stringify([
    { titre: 'Proposer un entretien de pelouse à l\'année', categorie: 'offre', resume: 'Un forfait pour les résidences secondaires de la presqu\'île.' },
    { titre: 'Carnet de saison', categorie: 'produit', resume: 'Un carnet qui parle aussi de pelouse et d\'arrosage.', etiquettes: ['papeterie'] },
    { titre: 'Réparer la clôture de l\'atelier', categorie: 'perso', statut: 'realisee' },
  ])]).json.ajoutees.map((l) => l.id);
  const un = r.chercherIdees(BRAIN, 'pelouse');
  assert.deepEqual(un.resultats.slice(0, 2).map((l) => l.id), [a[0], a[1]], 'le titre pèse plus que le résumé');
  assert.match(un.resultats[1].extrait, /pelouse/);
  assert.equal(r.chercherIdees(BRAIN, 'PELOUSES annee').resultats[0].id, a[0], 'majuscules, pluriel et accents ne comptent pas');
  assert.equal(r.chercherIdees(BRAIN, 'presqu').resultats[0].id, a[0], 'un début de mot suffit');
  assert.equal(r.chercherIdees(BRAIN, 'papeterie').resultats[0].id, a[1], 'les étiquettes sont lues');
  assert.equal(r.chercherIdees(BRAIN, a[2]).resultats[0].id, a[2], 'un numéro d\'idée se retrouve');
  assert.ok(r.chercherIdees(BRAIN, 'cloture').resultats.some((l) => l.id === a[2]), 'une idée terminée se retrouve');
  assert.ok(!r.chercherIdees(BRAIN, 'cloture', { actives: true }).resultats.some((l) => l.id === a[2]));
  const partiel = r.chercherIdees(BRAIN, 'pelouse introuvablissime');
  assert.equal(partiel.partiel, true); assert.ok(partiel.total >= 2);
  assert.deepEqual(r.chercherIdees(BRAIN, 'introuvablissime').resultats, []);
  assert.deepEqual(r.chercherIdees(BRAIN, '   ').resultats, []);
  // Le nom d'une pièce jointe mène à son idée.
  brain(['idees', 'pieces', 'lien', a[1], 'https://exemple.fr/maquette', '--nom', 'Maquette imprimeur']);
  assert.equal(r.chercherIdees(BRAIN, 'imprimeur').resultats[0].id, a[1]);
  // Par la commande et par l'interface.
  assert.equal(brain(['idees', 'chercher', 'pelouse', 'année']).json.resultats[0].id, a[0]);
  const routes = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  assert.equal(routes.lireIdees(BRAIN, '/api/v1/idees/chercher', new URLSearchParams('q=pelouse&limite=1')).resultats.length, 1);
  // 5 000 idées d'essai, dans un autre Brain : moins d'une seconde, comme promis par le plan.
  const gros = path.join(TMP, 'Gros Brain');
  assert.equal(brain(['installer', gros]).code, 0);
  const mots = ['compost', 'haies', 'potager', 'arrosage', 'pelouse', 'terrasse', 'broyeur', 'paillage', 'massifs', 'serre', 'verger', 'bassin', 'atelier', 'formation', 'guide', 'voisins', 'abonnement', 'printemps'];
  const lignes = [];
  for (let i = 1; i <= 5000; i += 1) lignes.push(JSON.stringify({ id: `i-${String(i).padStart(4, '0')}`, titre: `Idée ${mots[i % 18]} ${mots[(i * 7) % 18]} ${mots[(i * 11 + 3) % 18]} numéro ${i}`, resume: `Une note sur ${mots[(i * 5) % 18]}.`, statut: 'nouvelle', categorie: 'projet', signal: 1, cree: '2026-12-16' }));
  fs.writeFileSync(path.join(gros, '02_partage/donnees/idees.jsonl'), `${lignes.join('\n')}\n`);
  r.chercherIdees(gros, 'compost');
  let debut = performance.now();
  const trouve = r.chercherIdees(gros, 'compost atelier voisins');
  const duree = performance.now() - debut;
  assert.ok(trouve.total > 0 && trouve.resultats.length <= 20);
  assert.ok(duree < 1000, `recherche en ${Math.round(duree)} ms`);
  debut = performance.now();
  r.ideesJumelles(gros);
  assert.ok(performance.now() - debut < 3000, 'les jumelles de 5 000 idées restent rapides');
});

test('jumelles : repérées, fusionnées sans rien perdre, ou déclarées distinctes ; jamais dans une routine, jamais les contenus', async () => {
  const r = await charger('idees/recherche.mjs');
  const [g, o, autre] = brain(['idees', 'ajouter', JSON.stringify([
    { titre: 'Louer une remorque aux clients du samedi', categorie: 'business', priorite: 'haute' },
    { titre: 'Louer la remorque aux clients le samedi', resume: 'Vu chez un confrère.', prochain_pas: 'Demander le prix de l\'assurance', etiquettes: ['location'], domaine: ENTREPRISE },
    { titre: 'Louer une remorque aux clients du dimanche' },
  ])]).json.ajoutees.map((l) => l.id);
  const sous = brain(['idees', 'sous-idee', o, JSON.stringify([{ titre: 'Trouver l\'assureur de la remorque' }])]).json.ajoutees[0].id;
  brain(['idees', 'pieces', 'lien', o, 'https://exemple.fr/remorque', '--nom', 'Annonce']);
  const paires = brain(['idees', 'jumelles', g]).json;
  assert.ok(paires.some((p) => p.a.id === g && p.b.id === o), 'les deux idées sont proposées ensemble');
  assert.ok(!r.ideesJumelles(BRAIN).some((p) => [p.a.id, p.b.id].includes(sous) && [p.a.id, p.b.id].includes(o)), 'une idée et sa sous-idée ne sont pas des jumelles');
  assert.ok(!r.ideesJumelles(BRAIN).some((p) => p.a.id.startsWith('c-') || p.b.id.startsWith('c-')), 'les contenus ne sont pas comparés');
  // « Ce sont deux idées » : la paire n'est plus proposée.
  assert.ok(r.ideesJumelles(BRAIN, { id: g }).some((p) => p.b.id === autre));
  brain(['idees', 'distinctes', g, autre]);
  assert.ok(!r.ideesJumelles(BRAIN, { id: g }).some((p) => p.b.id === autre));
  assert.ok(!r.ideesJumelles(BRAIN, { id: autre }).some((p) => p.b.id === g));
  // Les refus.
  assert.match(brain(['idees', 'fusionner', g, o], { env: { BRAIN_OS_AUTOMATIQUE: '1' } }).erreur, /pas dans une routine/);
  assert.match(brain(['idees', 'fusionner', g, g]).erreur, /deux idées différentes/);
  assert.match(brain(['idees', 'fusionner', g, 'i-9999']).erreur, /Aucune idée i-9999/);
  assert.match(brain(['idees', 'fusionner', sous, o]).erreur, /sous-idée de l'autre/);
  const contenu = table('contenus')[0].id;
  assert.match(brain(['idees', 'fusionner', contenu, g]).erreur, /contenu ne se fusionnent pas/);
  assert.equal(table('idees').some((l) => l.id === o), true, 'aucun refus n\'a rien retiré');
  // La fusion, par l'interface.
  const routes = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/interface/routes/idees.mjs')).href);
  assert.ok(routes.lireIdees(BRAIN, '/api/v1/idees/fiche', new URLSearchParams(`id=${g}`)).jumelles.some((p) => p.b.id === o));
  assert.ok(routes.lireIdees(BRAIN, '/api/v1/idees/jumelles', new URLSearchParams()).jumelles.length >= 1);
  await assert.rejects(routes.ecrireIdees(BRAIN, '/api/v1/idees/fusionner', { garde: g, autre: '../x' }), /Demande invalide/);
  const f = await routes.ecrireIdees(BRAIN, '/api/v1/idees/fusionner', { garde: g, autre: o });
  assert.deepEqual([f.retiree, f.sous_idees, f.pieces], [o, 1, 1]);
  const gardee = table('idees').find((l) => l.id === g);
  assert.equal(gardee.titre, 'Louer une remorque aux clients du samedi');
  assert.deepEqual([gardee.signal, gardee.priorite, gardee.resume, gardee.prochain_pas, gardee.domaine], [2, 'haute', 'Vu chez un confrère.', 'Demander le prix de l\'assurance', ENTREPRISE]);
  assert.deepEqual(gardee.etiquettes, ['location']);
  assert.deepEqual(gardee.autres_titres, ['Louer la remorque aux clients le samedi']);
  assert.equal(table('idees').some((l) => l.id === o), false);
  assert.ok(table('idees.corbeille').some((l) => l.id === o), 'l\'autre idée est dans la corbeille, pas perdue');
  assert.equal(table('idees').find((l) => l.id === sous).parent, g);
  assert.ok(table('pieces').every((p) => p.idee !== o) && table('pieces').some((p) => p.idee === g));
  assert.ok(r.chercherIdees(BRAIN, 'assureur remorque').resultats.some((l) => l.id === sous));
});
