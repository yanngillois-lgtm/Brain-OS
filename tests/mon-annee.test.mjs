// Tests de « Mon année » : l'objectif découpé en paliers, les mois, les actions (des tâches du Brain, qui peuvent revenir
// chaque semaine), la plante, le tableau de vision, la phrase pour l'assistant, les routes et la page livrée.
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
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-mon-annee-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(MOTEUR, 'lib', f)).href);
const { installer } = await charger('squelette.mjs');
const { lireTable } = await charger('donnees.mjs');
const an = await charger('mon-annee.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
const refuse = (f, motif) => assert.throws(f, (e) => motif.test(e.message));

test('mon année : l\'année préparée par défaut, les dates', () => {
  assert.equal(an.anneeParDefaut(new Date(2026, 11, 23)), 2027, 'en décembre, on prépare l\'année suivante');
  assert.equal(an.anneeParDefaut(new Date(2027, 2, 3)), 2027);
  assert.equal(an.lundi('2027-03-03'), '2027-03-01');
  assert.equal(an.lundi('2027-03-07'), '2027-03-01', 'le dimanche finit la semaine');
  assert.equal(an.ajouterJours('2027-02-27', 3), '2027-03-02');
});

test('mon année : l\'objectif et les 12 paliers cumulés, sans rien inventer', () => {
  refuse(() => an.reglerObjectif(BRAIN, 2027, { montant: 30000 }), /nom à ton objectif/);
  refuse(() => an.reglerObjectif(BRAIN, 2027, { titre: 'CA', montant: -4 }), /plus grand que zéro/);
  refuse(() => an.reglerObjectif(BRAIN, 1900, { titre: 'CA', montant: 4 }), /entre 2000 et 2100/);
  assert.equal(lireTable(BRAIN, 'mon-annee').length, 0, 'un refus n\'écrit rien');
  an.reglerObjectif(BRAIN, 2027, { titre: 'Chiffre d\'affaires', montant: '30 000', unite: '€' });
  const v = an.vueAnnee(BRAIN, 2027);
  assert.equal(v.defini, true); assert.equal(v.objectif.montant, 30000); assert.equal(v.cible_annee, 360000);
  assert.deepEqual(v.paliers.map((p) => p.cible_cumul), [30000, 60000, 90000, 120000, 150000, 180000, 210000, 240000, 270000, 300000, 330000, 360000]);
  assert.ok(v.paliers.every((p) => p.resultat === null && p.stade === 0), 'sans résultat noté, aucun chiffre');
  assert.equal(v.cumul, 0); assert.equal(v.plante.stade, 0);
  assert.equal(an.vueAnnee(BRAIN, 2028).defini, false, 'une autre année reste vierge');
});

test('mon année : un mois se note (résultat, priorité, prochaine action, thème) et la plante pousse', () => {
  refuse(() => an.reglerMois(BRAIN, 2027, 13, { theme: 'x' }), /de 1 à 12/);
  refuse(() => an.reglerMois(BRAIN, 2027, 3, { resultat: 'beaucoup' }), /nombre/);
  an.reglerMois(BRAIN, 2027, 3, { resultat: '35000', priorite: 'Une seule chose', prochaine_action: 'Go / pas go du lancement', theme: 'Lancement' });
  an.reglerMois(BRAIN, 2027, 1, { resultat: 12000 });
  const v = an.vueAnnee(BRAIN, 2027);
  const mars = v.paliers[2];
  assert.equal(mars.resultat, 35000); assert.equal(mars.atteint, true); assert.equal(mars.stade, 5); assert.equal(mars.theme, 'Lancement');
  assert.equal(v.paliers[0].stade, 2, '12 000 sur 30 000 : la plante a commencé');
  assert.equal(v.cumul, 47000); assert.equal(v.mois_notes, 2); assert.equal(v.mois_atteints, 1);
  assert.equal(v.paliers[2].cumul_reel, 47000);
  an.reglerMois(BRAIN, 2027, 1, { resultat: '' });
  assert.equal(an.vueAnnee(BRAIN, 2027).paliers[0].resultat, null, 'un résultat vide s\'efface');
  assert.deepEqual([0, 0.1, 0.3, 0.6, 0.99, 1, 2].map(an.stadePlante), [0, 1, 2, 3, 4, 5, 5]);
});

test('mon année : une action est une tâche du Brain, avec ses dates, et deux actions de même nom restent deux', () => {
  refuse(() => an.ajouterAction(BRAIN, { titre: 'Écrire', du: '2027-02-30' }), /n'existe pas/);
  refuse(() => an.ajouterAction(BRAIN, { titre: 'Écrire', du: '2027-03-05', au: '2027-03-01' }), /avant le premier/);
  refuse(() => an.ajouterAction(BRAIN, { titre: 'Écrire', du: '2027-03-05', type: 'fete' }), /Type inconnu/);
  refuse(() => an.ajouterAction(BRAIN, { titre: '  ', du: '2027-03-05' }), /quelques mots/);
  const a = an.ajouterAction(BRAIN, { titre: 'Construire l\'équipe de lancement', type: 'preparation', du: '2027-01-07', au: '2027-01-13', vers_objectif: true });
  const b = an.ajouterAction(BRAIN, { titre: 'Construire l\'équipe de lancement', du: '2027-02-07' });
  assert.notEqual(a.id, b.id);
  const taches = lireTable(BRAIN, 'taches').filter((t) => t.origine === 'mon-annee');
  assert.equal(taches.length, 2);
  assert.equal(a.statut, 'ouvert'); assert.equal(a.priorite, 'haute', 'vers l\'objectif = priorité haute'); assert.equal(a.echeance, '2027-01-13');
  assert.equal(b.au, '2027-02-07', 'sans dernier jour, l\'action tient un jour'); assert.equal(b.priorite, 'moyenne');
  const m = an.modifierAction(BRAIN, a.id, { du: '2027-01-10' });
  assert.equal(m.au, '2027-01-16', 'déplacer le premier jour garde la durée');
  an.cocherAction(BRAIN, a.id, { fait: true });
  assert.equal(lireTable(BRAIN, 'taches').find((t) => t.id === a.id).statut, 'fait');
  const janvier = an.vueMois(BRAIN, 2027, 1);
  assert.equal(janvier.jours.length % 7, 0); assert.equal(janvier.jours[0].jour, '2026-12-28', 'la grille commence un lundi');
  const j12 = janvier.jours.find((j) => j.jour === '2027-01-12');
  assert.equal(j12.actions.length, 1); assert.equal(j12.actions[0].fait, true); assert.equal(j12.actions[0].type, 'preparation');
});

test('mon année : une action qui revient chaque semaine, cochée semaine par semaine', () => {
  refuse(() => an.ajouterAction(BRAIN, { titre: 'Programmer', du: '2027-03-01', au: '2027-03-09', hebdo: true }), /moins d'une semaine/);
  const r = an.ajouterAction(BRAIN, { titre: 'Écrire les posts', du: '2027-03-01', au: '2027-03-02', hebdo: true, jusqu_au: '2027-03-31', vers_objectif: true });
  assert.equal(r.echeance, '2027-03-31');
  const occ = an.occurrences(r, '2027-03-01', '2027-04-30');
  assert.deepEqual(occ.map((o) => o.du), ['2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22', '2027-03-29']);
  assert.equal(occ[4].au, '2027-03-30');
  refuse(() => an.cocherAction(BRAIN, r.id, { date: '2027-03-03' }), /ne revient pas ce jour-là/);
  an.cocherAction(BRAIN, r.id, { date: '2027-03-08' });
  const s = an.vueSemaine(BRAIN, '2027-03-10');
  assert.equal(s.du, '2027-03-08'); assert.equal(s.au, '2027-03-14');
  assert.equal(s.jours[0].actions[0].fait, true); assert.equal(s.vers_objectif.faites, 1);
  assert.equal(an.vueSemaine(BRAIN, '2027-03-02').jours[0].actions[0].fait, false, 'les autres semaines restent à faire');
  const o = an.vueObjectif(BRAIN, 2027, 3);
  assert.deepEqual(o.points.map((p) => [p.du.slice(8), p.au.slice(8), p.prevues, p.faites]), [['01', '07', 1, 0], ['08', '14', 1, 1], ['15', '21', 1, 0], ['22', '28', 1, 0], ['29', '31', 1, 0]]);
  assert.equal(o.plante.selon, 'resultat', 'le résultat noté compte avant les actions');
  const avril = an.vueObjectif(BRAIN, 2027, 4);
  assert.equal(avril.plante.selon, 'rien'); assert.equal(avril.points.filter((p) => p.prevues).length, 0);
  an.ajouterAction(BRAIN, { titre: 'Appeler', du: '2027-04-05', vers_objectif: true, fait: true });
  an.ajouterAction(BRAIN, { titre: 'Relancer', du: '2027-04-06', vers_objectif: true });
  const avril2 = an.vueObjectif(BRAIN, 2027, 4);
  assert.equal(avril2.plante.selon, 'actions'); assert.equal(avril2.plante.ratio, 0.25, 'sans résultat, les actions font pousser jusqu\'à mi-hauteur');
  const m = an.modifierAction(BRAIN, r.id, { hebdo: false });
  assert.equal(m.hebdo, false); assert.equal(m.jusqu_au, undefined, 'plus de répétition, plus de date de fin');
});

test('mon année : la phrase pour préparer le mois avec l\'assistant', () => {
  const p = an.phrasePreparer(an.vueObjectif(BRAIN, 2027, 3));
  assert.match(p, /mars 2027/); assert.match(p, /Chiffre d'affaires/); assert.match(p, /90\s000 €/); assert.match(p, /Une seule chose/);
  assert.match(p, /N'ajoute rien à mon planner sans mon accord/);
  assert.match(an.phrasePreparer(an.vueObjectif(BRAIN, 2029, 5)), /pas encore fixé mon objectif/);
});

test('mon année : le tableau de vision (images de la médiathèque, titres, notes)', () => {
  const images = new Set(['commun/plage.jpg']);
  refuse(() => an.poserElement(BRAIN, 2027, { type: 'video' }), /image, un titre ou une note/);
  refuse(() => an.poserElement(BRAIN, 2027, { type: 'image', chemin: 'commun/inconnue.jpg' }, { images }), /pas dans ta médiathèque/);
  refuse(() => an.poserElement(BRAIN, 2027, { type: 'titre', texte: ' ' }), /Écris le titre/);
  const i = an.poserElement(BRAIN, 2027, { type: 'image', chemin: 'commun/plage.jpg', x: 120, y: -5, largeur: 3 }, { images });
  assert.deepEqual([i.x, i.y, i.largeur], [95, 0, 8], 'les positions restent dans le tableau');
  refuse(() => an.poserElement(BRAIN, 2027, { type: 'image', chemin: 'commun/plage.jpg' }, { images }), /déjà sur le tableau/);
  const t = an.poserElement(BRAIN, 2027, { type: 'titre', texte: '2027' });
  const n = an.poserElement(BRAIN, 2027, { type: 'note', texte: 'Un lancement par mois' });
  const b = an.bougerElement(BRAIN, 2027, i.id, { x: 40, y: 30, rotation: 40 });
  assert.equal(b.rotation, 15);
  assert.deepEqual(an.vueTableau(BRAIN, 2027).elements.map((e) => e.id), [t.id, n.id, i.id], 'le dernier touché passe devant');
  an.rangerEnVrac(BRAIN, 2027);
  const v = an.vueTableau(BRAIN, 2027, { images: new Set() });
  assert.ok(v.elements.every((e) => e.x >= 0 && e.x <= 95 && e.y >= 0 && e.y <= 95));
  assert.equal(v.elements.find((e) => e.type === 'image').manquante, true, 'une image partie de la médiathèque est signalée');
  assert.deepEqual(an.retirerElement(BRAIN, 2027, i.id), { retire: i.id, image_gardee: true });
  assert.equal(an.vueAnnee(BRAIN, 2027).images, 0);
});

test('mon année : la ligne de commande', () => {
  const B = path.join(TMP, 'Cli');
  installer(B, { prenom: 'Élève' });
  const lancer = (...args) => new Promise((ok) => {
    const p = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), ...args, '--brain', B], { env: process.env });
    let out = ''; let err = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => ok({ code, out, err }));
  });
  return (async () => {
    assert.equal((await lancer('annee', 'objectif', '--titre', 'CA', '--montant', '10000', '--annee', '2027')).code, 0);
    assert.equal((await lancer('annee', 'mois', '2', '--resultat', '8000', '--annee', '2027')).code, 0);
    const a = JSON.parse((await lancer('annee', 'action', 'ajouter', '--titre', 'Atelier', '--du', '2027-02-10', '--objectif')).out);
    assert.equal(a.vers_objectif, true);
    assert.equal((await lancer('annee', 'action', 'fait', a.id)).code, 0);
    const o = JSON.parse((await lancer('annee', 'objectif-du-mois', '2', '--annee', '2027')).out);
    assert.equal(o.resultat, 8000); assert.match(o.phrase, /février 2027/);
    const v = JSON.parse((await lancer('annee', '--annee', '2027')).out);
    assert.equal(v.cumul, 8000); assert.equal(v.actions.vers_objectif, 1);
    const faux = await lancer('annee', 'mois', '14', '--theme', 'x');
    assert.notEqual(faux.code, 0);
  })();
});

test('mon année : les routes de l\'interface et la page livrée', async () => {
  const code = 'e'.repeat(48); const port = 4419; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  const B = path.join(TMP, 'Interface');
  installer(B, { prenom: 'Élève', assistant: 'Jarvis' });
  const serveur = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', B], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); return { statut: r.status, json: await r.json().catch(() => null), r }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel('/api/v1/annee?annee=2027', null, 'z'.repeat(48))).statut, 401);
    assert.equal((await appel('/api/v1/annee?annee=2027')).json.defini, false);
    assert.equal((await appel('/api/v1/annee/objectif', { annee: 2027, titre: 'CA', montant: 30000 })).statut, 200);
    assert.equal((await appel('/api/v1/annee/mois', { annee: 2027, mois: 3, resultat: 35000 })).statut, 200);
    const act = (await appel('/api/v1/annee/action', { titre: 'Écrire', du: '2027-03-01', au: '2027-03-02', hebdo: true, jusqu_au: '2027-03-31', vers_objectif: true })).json;
    assert.equal((await appel('/api/v1/annee/cocher', { id: act.id, date: '2027-03-08' })).statut, 200);
    const mod = (await appel('/api/v1/annee/action', { id: act.id, titre: 'Écrire les posts' })).json;
    assert.equal(mod.titre, 'Écrire les posts'); assert.equal(mod.du, '2027-03-01');
    const o = (await appel('/api/v1/annee/objectif?annee=2027&mois=3')).json;
    assert.equal(o.plante.fleurit, true); assert.match(o.phrase, /mars 2027/);
    assert.equal((await appel('/api/v1/annee/mois?annee=2027&mois=3')).json.total, 5);
    assert.equal((await appel('/api/v1/annee/semaine?date=2027-03-10')).json.vers_objectif.faites, 1);
    const t = (await appel('/api/v1/annee/tableau?annee=2027')).json;
    assert.deepEqual(t.elements, []); assert.ok(Array.isArray(t.images));
    const refus = await appel('/api/v1/annee/tableau/poser', { annee: 2027, type: 'image', chemin: 'commun/rien.jpg' });
    assert.equal(refus.statut, 400); assert.match(refus.json.erreur, /pas dans ta médiathèque/);
    assert.equal((await appel('/api/v1/annee/tableau/poser', { annee: 2027, type: 'titre', texte: '2027' })).statut, 200);
    assert.equal((await appel('/api/v1/annee/inconnue')).statut, 404);
    // La page livrée : servie par l'interface, sans HTML injecté ni style écrit dans la page.
    for (const f of ['/mon-annee.js', '/mon-annee.css']) assert.equal((await fetch(`${base}${f}`)).status, 200, f);
    const html = await (await fetch(`${base}/index.html`)).text();
    assert.match(html, /<script src="\/mon-annee\.js"><\/script>/); assert.match(html, /href="\/mon-annee\.css"/);
    assert.ok(html.indexOf('mon-annee.js') < html.indexOf('app.js'), 'le module se charge avant app.js');
  } finally { serveur.kill(); }
  const js = fs.readFileSync(path.join(MOTEUR, 'interface/public/mon-annee.js'), 'utf8');
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|setAttribute\('style'|\bstyle:\s|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  for (const page of ['annee: pageAnnee', 'objectif: pageObjectif', 'planner: pagePlanner', 'vision: pageVision']) assert.ok(js.includes(page), page);
  assert.match(js, /etat\.question = d\.phrase; aller\('parler'\)/, 'préparer le mois passe par l\'assistant, sans rien faire tout seul');
});
