// Tests du planning stratégique et de la vue par mois de l'agenda. Un faux Google tourne sur 127.0.0.1 : aucun vrai compte n'est touché.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur');
const LIB = path.join(MOTEUR, 'lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-planning-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;

// ---------- Le faux Google : un agenda où écrire, un autre en lecture seule ----------
const vus = [];
const agendaGoogle = { principal: [], equipe: [] };
let numero = 0; let panneApres = Infinity; let horsLigne = false;
const google = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let corps = '';
  req.on('data', (d) => { corps += d; });
  req.on('end', () => {
    const json = (x, statut = 200) => { res.writeHead(statut, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    const p = u.pathname;
    if (p === '/token') return json({ access_token: 'acces', expires_in: 3600 });
    if (req.headers.authorization !== 'Bearer acces') return json({ error: { message: 'non' } }, 401);
    if (p === '/calendar/v3/users/me/calendarList') return json({ items: [{ id: 'principal', summary: 'Yann', primary: true, accessRole: 'owner', backgroundColor: '#f97316' }, { id: 'equipe', summary: 'Équipe', accessRole: 'reader', selected: true }] });
    const m = /^\/calendar\/v3\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/.exec(p);
    if (!m) return json({ error: { message: 'inconnu' } }, 404);
    const cal = decodeURIComponent(m[1]); const l = agendaGoogle[cal] || [];
    vus.push(`${req.method} ${cal}${m[2] ? `/${m[2]}` : ''}`);
    if (req.method === 'GET') {
      if (horsLigne) return json({ error: { message: 'panne' } }, 400);
      const min = u.searchParams.get('timeMin'); const max = u.searchParams.get('timeMax');
      const quand = (x) => new Date(x.dateTime || `${x.date}T00:00:00`);
      return json({ items: l.filter((e) => (!max || quand(e.start) < new Date(max)) && (!min || quand(e.end) > new Date(min))) });
    }
    if (req.method === 'POST') {
      if (vus.filter((x) => x.startsWith('POST')).length > panneApres) return json({ error: { message: 'Bad Request' } }, 400);
      numero += 1; const e = { id: `g${numero}`, iCalUID: `g${numero}`, ...JSON.parse(corps), envoi: u.searchParams.get('sendUpdates') };
      l.push(e); return json(e);
    }
    if (req.method === 'DELETE') {
      const i = l.findIndex((x) => x.id === m[2]);
      if (i < 0) return json({ error: { message: 'Resource has been deleted' } }, 410);
      l.splice(i, 1); res.writeHead(204); return res.end();
    }
    return json({ error: { message: 'inconnu' } }, 404);
  });
});
await new Promise((ok) => { google.listen(0, '127.0.0.1', ok); });
process.env.BRAIN_OS_GOOGLE_BASE = `http://127.0.0.1:${google.address().port}`;
test.after(() => { google.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const pl = await charger('planning.mjs');
const ag = await charger('agenda.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });
// Un compte Google relié, tel que la connexion l'aurait rangé dans le dossier privé.
fs.mkdirSync(path.join(process.env.BRAIN_OS_PRIVE, 'google'), { recursive: true });
fs.writeFileSync(path.join(process.env.BRAIN_OS_PRIVE, 'google/client.json'), JSON.stringify({ client_id: 'x.apps.googleusercontent.com', client_secret: 'secret-de-test' }));
fs.writeFileSync(path.join(process.env.BRAIN_OS_PRIVE, 'google/comptes.json'), JSON.stringify([{ fournisseur: 'google', email: 'yann@exemple.fr', services: ['agenda'], statut: 'ok', jeton: 'rt-secret' }]));
await ag.synchroniserAgenda('yann@exemple.fr');

const refuse = (f, motif) => assert.throws(f, (e) => { assert.match(e.message, motif); return true; });
const refuseAsync = (f, motif) => assert.rejects(f, (e) => { assert.match(e.message, motif); return true; });

test('un planning par mois : il commence au mois choisi, ses colonnes suivent l\'année', () => {
  refuse(() => pl.creerPlanning(BRAIN, { nom: '', debut: '2026-09' }), /Donne un nom/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', debut: 'septembre' }), /mois de départ/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', debut: '2026-09', longueur: 40 }), /de 1 à 36 mois/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'trimestre', debut: '2026-09' }), /par jour, par semaine, par mois ou par année/);
  const p = pl.creerPlanning(BRAIN, { nom: '  Mon année   2027 ', debut: '2026-09' });
  assert.equal(p.nom, 'Mon année 2027'); assert.equal(p.statut, 'brouillon'); assert.equal(p.longueur, 12); assert.match(p.id, /^p-\d{4}$/);
  assert.deepEqual(p.colonnes.map((c) => c.court), ['Sept', 'Oct', 'Nov', 'Déc', 'Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août']);
  assert.deepEqual([p.colonnes[0].debut, p.colonnes[0].fin, p.colonnes[11].debut, p.colonnes[11].fin], ['2026-09-01', '2026-10-01', '2027-08-01', '2027-09-01']);
  assert.equal(p.colonnes[4].sous, '2027', 'janvier rappelle l\'année');
  assert.equal(p.du, '2026-09-01'); assert.equal(p.au, '2027-09-01');
  // Il vit dans le tableau « plannings » du Brain.
  assert.match(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/plannings.jsonl'), 'utf8'), /"nom":"Mon année 2027"/);
});

test('un planning par semaine : il part du lundi, avec le numéro de semaine', () => {
  const p = pl.creerPlanning(BRAIN, { nom: 'Lancement de la formation', pas: 'semaine', debut: '2027-01-07', longueur: 6 });
  assert.equal(p.debut, '2027-01-04', 'le jeudi 7 est ramené au lundi 4');
  assert.deepEqual(p.colonnes.map((c) => c.court), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
  assert.deepEqual([p.colonnes[1].debut, p.colonnes[1].fin, p.colonnes[1].sous], ['2027-01-11', '2027-01-18', '11 janv']);
  // Le passage à l'heure d'été ne décale rien.
  const q = pl.creerPlanning(BRAIN, { nom: 'Printemps', pas: 'semaine', debut: '2027-03-22', longueur: 3 });
  assert.deepEqual(q.colonnes.map((c) => c.debut), ['2027-03-22', '2027-03-29', '2027-04-05']);
  assert.equal(pl.creerPlanning(BRAIN, { nom: 'Fin d\'année', pas: 'semaine', debut: '2026-12-28', longueur: 1 }).colonnes[0].court, 'S53');
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'semaine', debut: '2027-01-04', longueur: 60 }), /de 1 à 53 semaines/);
});

test('un planning par jour : il part du jour choisi, une colonne par jour, le week-end repéré', () => {
  const p = pl.creerPlanning(BRAIN, { nom: 'Challenge 5 jours', pas: 'jour', debut: '2027-01-29', longueur: 5 });
  assert.equal(p.debut, '2027-01-29', 'le jour choisi n\'est pas ramené au lundi');
  assert.deepEqual(p.colonnes.map((c) => c.court), ['Ven 29', 'Sam 30', 'Dim 31', 'Lun 1', 'Mar 2']);
  assert.deepEqual(p.colonnes.map((c) => c.sous), ['janv', '', '', 'févr', '']);
  assert.deepEqual(p.colonnes.map((c) => c.repos), [false, true, true, false, false]);
  assert.deepEqual([p.colonnes[3].debut, p.colonnes[3].fin, p.colonnes[3].nom], ['2027-02-01', '2027-02-02', 'lundi 1er février 2027']);
  assert.deepEqual([p.du, p.au], ['2027-01-29', '2027-02-03']);
  assert.equal(pl.creerPlanning(BRAIN, { nom: 'Deux semaines', pas: 'jour', debut: '2027-03-01' }).longueur, 14);
  // Dans l'agenda : deux jours de suite au même mot font un seul bandeau, un repère tient sur son jour.
  const c = pl.ajouterCycle(BRAIN, p.id, { nom: 'Lives' }).cycles[0].id;
  pl.poserCase(BRAIN, p.id, c, 0, { texte: 'Live' }); pl.poserCase(BRAIN, p.id, c, 1, { texte: 'Live' }); pl.poserCase(BRAIN, p.id, c, 4, { texte: 'Clôture' });
  assert.deepEqual(pl.elementsGoogle(pl.lirePlanning(BRAIN, p.id)).map((x) => [x.titre, x.debut, x.fin]), [['Lives · Live', '2027-01-29', '2027-01-31'], ['Lives · Clôture', '2027-02-02', '2027-02-03']]);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'jour', debut: '2027-01-04', longueur: 120 }), /de 1 à 92 jours/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'jour', debut: '2027-02-30' }), /date de départ/);
});

test('un planning par année : une colonne par année, du 1er janvier au 1er janvier', () => {
  const p = pl.creerPlanning(BRAIN, { nom: 'Ma vision', pas: 'annee', debut: '2027', longueur: 3 });
  assert.equal(p.debut, '2027');
  assert.deepEqual(p.colonnes.map((c) => [c.court, c.debut, c.fin]), [['2027', '2027-01-01', '2028-01-01'], ['2028', '2028-01-01', '2029-01-01'], ['2029', '2029-01-01', '2030-01-01']]);
  assert.deepEqual([p.du, p.au, p.colonnes[0].nom], ['2027-01-01', '2030-01-01', 'année 2027']);
  assert.equal(pl.creerPlanning(BRAIN, { nom: 'Cinq ans', pas: 'annee', debut: '2026-09' }).longueur, 5);
  assert.equal(pl.reglerPlanning(BRAIN, p.id, { debut: '2030', longueur: 2 }).colonnes[1].court, '2031');
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'annee', debut: '1999' }), /année de départ/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'annee', debut: '2027', longueur: 21 }), /de 1 à 20 années/);
  refuse(() => pl.creerPlanning(BRAIN, { nom: 'X', pas: 'trimestre', debut: '2027' }), /par jour, par semaine, par mois ou par année/);
});

let ID;
test('des cycles et des cases : on remplit, on vide, on déplace, on retire', () => {
  ID = pl.listerPlannings(BRAIN).find((x) => x.nom === 'Mon année 2027').id;
  refuse(() => pl.ajouterCycle(BRAIN, ID, { nom: ' ' }), /Donne un nom au cycle/);
  let p = pl.ajouterCycle(BRAIN, ID, { nom: 'Saison commerciale', detail: 'quand l\'enseignant achète', couleur: '#F97316' });
  p = pl.ajouterCycle(BRAIN, ID, { nom: 'Webinaire', detail: 'le fil continu' });
  p = pl.ajouterCycle(BRAIN, ID, { nom: 'Lancement produit', couleur: 'rouge' });
  assert.deepEqual(p.cycles.map((c) => c.id), ['c1', 'c2', 'c3']);
  assert.equal(p.cycles[0].couleur, '#f97316'); assert.match(p.cycles[2].couleur, /^#[0-9a-f]{6}$/, 'une couleur invalide est remplacée');
  for (const i of [0, 1, 2]) p = pl.poserCase(BRAIN, ID, 'c1', i, { texte: 'Fort' });
  for (const i of [3, 4]) p = pl.poserCase(BRAIN, ID, 'c1', i, { texte: 'Creux', retrait: true });
  p = pl.poserCase(BRAIN, ID, 'c1', 7, { texte: '  Fort  ' });
  assert.deepEqual(p.cycles[0].cases, { 0: { t: 'Fort' }, 1: { t: 'Fort' }, 2: { t: 'Fort' }, 3: { t: 'Creux', d: true }, 4: { t: 'Creux', d: true }, 7: { t: 'Fort' } });
  p = pl.poserCase(BRAIN, ID, 'c1', 4, { texte: '' });
  assert.ok(!('4' in p.cycles[0].cases), 'un texte vide vide la case');
  refuse(() => pl.poserCase(BRAIN, ID, 'c1', 12, { texte: 'Fort' }), /hors du planning/);
  refuse(() => pl.poserCase(BRAIN, ID, 'c9', 0, { texte: 'Fort' }), /cycle n'existe pas/);
  assert.equal(pl.poserCase(BRAIN, ID, 'c2', 0, { texte: 'x'.repeat(60) }).cycles[1].cases[0].t.length, 24, 'un mot court');
  for (let i = 0; i < 12; i += 1) p = pl.poserCase(BRAIN, ID, 'c2', i, { texte: 'Web.' });
  // Déplacer, renommer, retirer.
  p = pl.modifierCycle(BRAIN, ID, 'c3', { rang: 0, nom: 'Lancement' });
  assert.deepEqual(p.cycles.map((c) => c.nom), ['Lancement', 'Saison commerciale', 'Webinaire']);
  p = pl.retirerCycle(BRAIN, ID, 'c3');
  assert.deepEqual(p.cycles.map((c) => c.id), ['c1', 'c2']);
  // Raccourcir ne jette pas de cases en silence ; décaler le départ garde chaque case à sa place.
  refuse(() => pl.reglerPlanning(BRAIN, ID, { longueur: 6 }), /vide-les d'abord/);
  p = pl.reglerPlanning(BRAIN, ID, { debut: '2027-01' });
  assert.equal(p.colonnes[0].court, 'Janv'); assert.equal(p.cycles[0].cases[0].t, 'Fort');
  p = pl.reglerPlanning(BRAIN, ID, { debut: '2026-09', nom: 'Mon année' });
  assert.equal(p.nom, 'Mon année'); assert.equal(p.du, '2026-09-01');
});

test('ce qui partirait dans l\'agenda : bandeaux fusionnés, repères, cases en retrait écartées', () => {
  const p = pl.lirePlanning(BRAIN, ID);
  let e = pl.elementsGoogle(p);
  // Saison commerciale : sept→nov d'un seul tenant, puis avril seul ; « Creux » (en retrait) ne part pas. Webinaire : un bandeau d'un an.
  assert.deepEqual(e.map((x) => [x.titre, x.debut, x.fin]), [
    ['Saison commerciale · Fort', '2026-09-01', '2026-12-01'], ['Saison commerciale · Fort', '2027-04-01', '2027-05-01'], ['Webinaire · Web.', '2026-09-01', '2027-09-01'],
  ]);
  assert.match(e[0].description, /quand l'enseignant achète\nPlanning stratégique « Mon année » \(Brain OS\)/);
  assert.equal(new Set(e.map((x) => x.signature)).size, 3);
  // En repères : un par case, le premier jour du mois.
  pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'repere' });
  e = pl.elementsGoogle(pl.lirePlanning(BRAIN, ID)).filter((x) => x.cycle === 'c2');
  assert.equal(e.length, 12); assert.deepEqual([e[0].debut, e[0].fin, e[11].debut, e[11].fin], ['2026-09-01', '2026-09-02', '2027-08-01', '2027-08-02']);
  pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'non' });
  assert.equal(pl.elementsGoogle(pl.lirePlanning(BRAIN, ID)).length, 2);
  refuse(() => pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'partout' }), /Forme inconnue/);
  pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'repere' });
});

test('un brouillon ne part jamais dans l\'agenda ; validé, sa grille est figée', async () => {
  const apercu = pl.apercuEnvoi(BRAIN, ID);
  assert.equal(apercu.statut, 'brouillon'); assert.equal(apercu.a_creer.length, 14);
  assert.deepEqual(apercu.agendas.map((x) => x.id), ['principal'], 'seulement les agendas où l\'on peut écrire');
  assert.equal(apercu.agenda.id, 'principal');
  await refuseAsync(() => pl.envoyerPlanning(BRAIN, ID, { empreinte: apercu.empreinte }), /Valide d'abord/);
  assert.deepEqual(agendaGoogle.principal, []);
  const vide = pl.creerPlanning(BRAIN, { nom: 'Vide', debut: '2027-01' });
  refuse(() => pl.validerPlanning(BRAIN, vide.id), /vide/);
  const p = pl.validerPlanning(BRAIN, ID);
  assert.equal(p.statut, 'valide'); assert.match(p.valide_le, /^\d{4}-\d{2}-\d{2}$/);
  refuse(() => pl.poserCase(BRAIN, ID, 'c1', 9, { texte: 'Fort' }), /repasse-le en brouillon/);
  refuse(() => pl.ajouterCycle(BRAIN, ID, { nom: 'Autre' }), /repasse-le en brouillon/);
  refuse(() => pl.reglerPlanning(BRAIN, ID, { debut: '2027-01' }), /repasse-le en brouillon/);
  assert.equal(pl.reglerPlanning(BRAIN, ID, { nom: 'Mon année 2027' }).nom, 'Mon année 2027', 'le nom, lui, se change');
});

test('l\'envoi : seulement avec l\'aperçu vu, jamais d\'une routine, sans doublon au deuxième envoi', async () => {
  let a = pl.apercuEnvoi(BRAIN, ID);
  await refuseAsync(() => pl.envoyerPlanning(BRAIN, ID, {}), /a changé depuis l'aperçu/);
  await refuseAsync(() => pl.envoyerPlanning(BRAIN, ID, { empreinte: 'autre' }), /a changé depuis l'aperçu/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  await refuseAsync(() => pl.envoyerPlanning(BRAIN, ID, { empreinte: a.empreinte }), /seulement quand tu es là/);
  delete process.env.BRAIN_OS_AUTOMATIQUE;
  await refuseAsync(() => pl.envoyerPlanning(BRAIN, ID, { compte: 'yann@exemple.fr', agenda: 'equipe', empreinte: a.empreinte }), /Choisis l'agenda/);
  assert.deepEqual(agendaGoogle.principal, [], 'rien n\'est parti');

  const r = await pl.envoyerPlanning(BRAIN, ID, { compte: 'yann@exemple.fr', agenda: 'principal', empreinte: a.empreinte });
  assert.equal(r.crees, 14); assert.equal(r.retires, 0); assert.equal(r.panne, undefined);
  assert.deepEqual(r.google, { compte: 'yann@exemple.fr', agenda: 'principal', agenda_nom: 'Yann', envoye_le: new Date().toLocaleDateString('sv-SE'), elements: 14 });
  assert.equal(agendaGoogle.principal.length, 14);
  const un = agendaGoogle.principal[0];
  assert.deepEqual([un.summary, un.start, un.end, un.transparency, un.envoi, un.attendees], ['Saison commerciale · Fort', { date: '2026-09-01' }, { date: '2026-12-01' }, 'transparent', 'none', undefined]);
  assert.equal(un.extendedProperties.private.brain_planning, ID);
  // Un deuxième envoi ne fait rien.
  a = pl.apercuEnvoi(BRAIN, ID);
  assert.deepEqual([a.a_creer.length, a.a_retirer.length, a.en_place, a.agenda_fige], [0, 0, 14, true]);
  const encore = await pl.envoyerPlanning(BRAIN, ID, { empreinte: a.empreinte });
  assert.deepEqual([encore.crees, encore.retires, agendaGoogle.principal.length], [0, 0, 14]);
  // Relus dans l'agenda, les repères sont marqués « planning » et n'occupent aucun créneau.
  const lus = (await ag.evenementsPeriode({ du: '2026-09-01', au: '2026-09-02' })).evenements;
  assert.ok(lus.length >= 2); assert.ok(lus.every((e) => e.planning === ID && e.journee && !e.occupe));
  assert.deepEqual(ag.conflits(lus), []);
});

test('après une retouche : l\'aperçu dit ce qui sera créé et retiré, et l\'envoi ne fait que cela', async () => {
  // Un rendez-vous de la personne, posé à la main dans Google : le planning n'y touchera jamais.
  agendaGoogle.principal.push({ id: 'perso', iCalUID: 'perso', summary: 'Dentiste', start: { dateTime: '2026-09-03T09:00:00+02:00' }, end: { dateTime: '2026-09-03T10:00:00+02:00' } });
  pl.rouvrirPlanning(BRAIN, ID);
  assert.equal(pl.lirePlanning(BRAIN, ID).google.elements, 14, 'repasser en brouillon ne retire rien de l\'agenda');
  pl.poserCase(BRAIN, ID, 'c1', 2, { texte: '' });            // la saison s'arrête fin octobre
  pl.poserCase(BRAIN, ID, 'c1', 8, { texte: 'Fort' });        // et reprend avril + mai
  pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'non' });        // les webinaires ne partent plus
  pl.validerPlanning(BRAIN, ID);
  const a = pl.apercuEnvoi(BRAIN, ID);
  assert.deepEqual(a.a_creer.map((e) => [e.titre, e.debut, e.dernier, e.jours]), [['Saison commerciale · Fort', '2026-09-01', '2026-10-31', 61], ['Saison commerciale · Fort', '2027-04-01', '2027-05-31', 61]]);
  assert.equal(a.a_retirer.length, 14); assert.equal(a.en_place, 0);
  const r = await pl.envoyerPlanning(BRAIN, ID, { empreinte: a.empreinte });
  assert.deepEqual([r.crees, r.retires, r.google.elements], [2, 14, 2]);
  assert.deepEqual(agendaGoogle.principal.map((e) => e.summary).sort(), ['Dentiste', 'Saison commerciale · Fort', 'Saison commerciale · Fort']);
});

test('si Google lâche en route, ce qui est posé est retenu et l\'envoi se reprend sans doublon', async () => {
  pl.modifierCycle(BRAIN, ID, 'c2', { forme: 'repere' });
  let a = pl.apercuEnvoi(BRAIN, ID);
  assert.equal(a.a_creer.length, 12);
  panneApres = vus.filter((x) => x.startsWith('POST')).length + 5;
  const r = await pl.envoyerPlanning(BRAIN, ID, { empreinte: a.empreinte });
  assert.equal(r.crees, 5); assert.match(r.panne, /Google s'est arrêté en route/); assert.equal(r.google.elements, 7);
  panneApres = Infinity;
  a = pl.apercuEnvoi(BRAIN, ID);
  assert.deepEqual([a.a_creer.length, a.en_place], [7, 7]);
  const fin = await pl.envoyerPlanning(BRAIN, ID, { empreinte: a.empreinte });
  assert.deepEqual([fin.crees, fin.google.elements, agendaGoogle.principal.length], [7, 14, 15]);
});

test('retirer de Google : seuls les repères du planning partent, même si l\'un a déjà été effacé à la main', async () => {
  refuse(() => pl.retirerPlanning(BRAIN, ID), /retire-les d'abord/);
  agendaGoogle.principal.splice(agendaGoogle.principal.findIndex((e) => e.summary === 'Webinaire · Web.'), 1);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  await refuseAsync(() => pl.retirerDeGoogle(BRAIN, ID), /seulement quand tu es là/);
  delete process.env.BRAIN_OS_AUTOMATIQUE;
  const r = await pl.retirerDeGoogle(BRAIN, ID);
  assert.equal(r.retires, 14); assert.equal(r.google, null);
  assert.deepEqual(agendaGoogle.principal.map((e) => e.summary), ['Dentiste']);
  await refuseAsync(() => pl.retirerDeGoogle(BRAIN, ID), /n'a rien dans Google/);
  // Le planning, lui, est toujours là ; on peut maintenant le retirer : il part dans la corbeille du tableau.
  assert.equal(pl.lirePlanning(BRAIN, ID).cycles.length, 2);
  const copie = pl.creerPlanning(BRAIN, { nom: 'À jeter', debut: '2027-01' });
  pl.retirerPlanning(BRAIN, copie.id);
  assert.ok(!pl.listerPlannings(BRAIN).some((x) => x.id === copie.id));
  assert.match(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/plannings.corbeille.jsonl'), 'utf8'), /À jeter/);
});

test('l\'exemple : une année type prête à adapter', () => {
  const p = pl.creerPlanning(BRAIN, { nom: 'Exemple', debut: '2026-09', exemple: true, longueur: 3 });
  assert.equal(p.longueur, 12); assert.equal(p.cycles.length, 5);
  assert.deepEqual(p.cycles.map((c) => c.nom), ['Saison commerciale', 'Challenge 5 jours', 'Challenge 3 jours', 'Webinaire', 'Événement phare']);
  assert.deepEqual(p.cycles[0].cases[3], { t: 'Creux', d: true });
  assert.ok(pl.elementsGoogle(p).every((e) => !/Creux|Été|Préparation|Clôture/.test(e.titre)), 'les périodes creuses ne partent pas');
});

test('la vue par mois : la copie locale près d\'aujourd\'hui, une lecture en direct au-delà, et le dire si Google ne répond pas', async () => {
  const auj = new Date(); const iso = (d) => d.toLocaleDateString('sv-SE');
  const demain = new Date(auj.getTime() + 86400000);
  agendaGoogle.principal.push({ id: 'proche', iCalUID: 'proche', summary: 'Point de la semaine', start: { dateTime: new Date(`${iso(demain)}T10:00:00`).toISOString() }, end: { dateTime: new Date(`${iso(demain)}T11:00:00`).toISOString() } });
  const loin = `${auj.getFullYear() + 2}-03`;
  agendaGoogle.principal.push({ id: 'loin', iCalUID: 'loin', summary: 'Salon du jardin', start: { date: `${loin}-12` }, end: { date: `${loin}-14` } });
  await ag.synchroniserAgenda('yann@exemple.fr');
  await refuseAsync(() => ag.evenementsPeriode({ du: '2027-03-01', au: '2027-02-01' }), /Période invalide/);
  await refuseAsync(() => ag.evenementsPeriode({ du: '2027-01-01', au: '2027-06-01' }), /deux mois/);
  // Près d'aujourd'hui : aucune lecture chez Google.
  let avant = vus.length;
  let r = await ag.evenementsPeriode({ du: iso(auj), au: iso(new Date(auj.getTime() + 7 * 86400000)) });
  assert.ok(r.evenements.some((e) => e.titre === 'Point de la semaine')); assert.equal(vus.length, avant); assert.deepEqual(r.incomplet, []);
  // Dans deux ans : lu en direct (lecture seule), puis gardé en mémoire quelques minutes.
  r = await ag.evenementsPeriode({ du: `${loin}-01`, au: `${loin}-31` });
  assert.deepEqual(r.evenements.map((e) => [e.titre, e.journee, e.debut, e.fin]), [['Salon du jardin', true, `${loin}-12`, `${loin}-14`]]);
  assert.ok(vus.slice(avant).length > 0 && vus.slice(avant).every((x) => x.startsWith('GET')), 'jamais d\'écriture');
  avant = vus.length;
  await ag.evenementsPeriode({ du: `${loin}-01`, au: `${loin}-31` });
  assert.equal(vus.length, avant, 'pas de deuxième lecture dans la foulée');
  // Google ne répond pas : on le dit, sans planter.
  horsLigne = true;
  r = await ag.evenementsPeriode({ du: `${loin}-01`, au: `${loin}-30` });
  horsLigne = false;
  assert.equal(r.incomplet.length, 1); assert.equal(r.incomplet[0].email, 'yann@exemple.fr'); assert.deepEqual(r.evenements, []);
});

test('par l\'interface : le planning et le mois passent par le code d\'accès, l\'envoi demande l\'accord', async () => {
  const code = 'e'.repeat(48); const port = 4419;
  const enfant = spawn(process.execPath, [path.join(MOTEUR, 'brain.mjs'), 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env: { ...process.env, BRAIN_OS_INTERFACE_CODE: code }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); return { statut: r.status, json: await r.json().catch(() => ({})) }; };
    for (let i = 0; i < 60; i += 1) { try { if ((await fetch(`${base}/index.html`)).ok) break; } catch { /* pas encore prêt */ } await new Promise((ok) => { setTimeout(ok, 150); }); }
    const page = await (await fetch(`${base}/index.html`)).text();
    assert.ok(page.indexOf('/planning.js') > 0 && page.indexOf('/planning.js') < page.indexOf('/app.js'), 'le module se charge avant app.js');
    assert.equal((await fetch(`${base}/planning.js`)).status, 200);
    assert.equal((await appel('/api/v1/planning', undefined, 'faux')).statut, 401);
    const liste = await appel('/api/v1/planning');
    assert.equal(liste.statut, 200); assert.ok(liste.json.plannings.some((x) => x.id === ID)); assert.equal(liste.json.couleurs.length, 8);
    const cree = await appel('/api/v1/planning/creer', { nom: 'Par l\'interface', pas: 'semaine', debut: '2027-02-03', longueur: 4 });
    assert.equal(cree.statut, 200); assert.equal(cree.json.debut, '2027-02-01');
    const id = cree.json.id;
    assert.equal((await appel('/api/v1/planning/cycle/ajouter', { id, nom: 'Lancement' })).json.cycles.length, 1);
    assert.equal((await appel('/api/v1/planning/case', { id, cycle: 'c1', colonne: 1, texte: 'Ouverture' })).json.cycles[0].cases[1].t, 'Ouverture');
    assert.equal((await appel('/api/v1/planning/case', { id, cycle: 'c1', colonne: 9, texte: 'x' })).statut, 400);
    assert.equal((await appel('/api/v1/planning/fiche?id=../../x')).statut, 400);
    assert.equal((await appel('/api/v1/planning/inconnu', {})).statut, 404);
    // Brouillon : l'envoi est refusé. Validé : il faut l'accord, puis l'empreinte de l'aperçu.
    const apercu = (await appel(`/api/v1/planning/apercu?id=${id}`)).json;
    assert.equal(apercu.a_creer.length, 1); assert.deepEqual([apercu.a_creer[0].debut, apercu.a_creer[0].dernier], ['2027-02-08', '2027-02-14']);
    assert.match((await appel('/api/v1/planning/envoyer', { id, empreinte: apercu.empreinte, accord: true })).json.erreur, /Valide d'abord/);
    assert.equal((await appel('/api/v1/planning/valider', { id })).json.statut, 'valide');
    assert.match((await appel('/api/v1/planning/envoyer', { id, empreinte: apercu.empreinte })).json.erreur, /demande ton accord/);
    const avant = agendaGoogle.principal.length;
    const envoi = await appel('/api/v1/planning/envoyer', { id, compte: 'yann@exemple.fr', agenda: 'principal', empreinte: apercu.empreinte, accord: true });
    assert.equal(envoi.statut, 200); assert.equal(envoi.json.crees, 1); assert.equal(agendaGoogle.principal.length, avant + 1);
    assert.match((await appel('/api/v1/planning/retirer-google', { id })).json.erreur, /demande ton accord/);
    assert.equal((await appel('/api/v1/planning/retirer-google', { id, accord: true })).json.retires, 1);
    assert.equal(agendaGoogle.principal.length, avant);
    // La vue par mois : une grille de semaines entières, du lundi au dimanche.
    const mois = await appel('/api/agenda/mois?mois=2027-02');
    assert.equal(mois.statut, 200); assert.deepEqual([mois.json.du, mois.json.au, mois.json.jours], ['2027-02-01', '2027-03-01', 28]);
    const aout = (await appel('/api/agenda/mois?mois=2026-08')).json;
    assert.deepEqual([aout.du, aout.au, aout.jours], ['2026-07-27', '2026-09-07', 42]);
    assert.equal((await appel('/api/agenda/mois?mois=2500-01')).statut, 400);
    assert.match((await appel('/api/agenda/mois')).json.mois, /^\d{4}-\d{2}$/);
  } finally { enfant.kill(); }
});
