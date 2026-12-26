// Tests des alertes programmables : le moteur prévient des événements du Brain, une seule fois, en tenant les heures calmes
// et les réglages de la personne. Aucune IA, aucun réseau (Telegram est remplacé par un faux). Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-alertes-'));
const BRAIN = path.join(TMP, 'Mon Brain');
const PRIVE = path.join(TMP, 'prive');
process.env.BRAIN_OS_PRIVE = PRIVE;
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { ajouter, modifier } = await charger('donnees.mjs');
const { cleCompte } = await charger('google.mjs');
const accords = await charger('accords.mjs');
const routines = await charger('routines.mjs');
const A = await charger('alertes.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

// Un faux Telegram : relié, et qui garde ce qu'on lui envoie.
fs.mkdirSync(PRIVE, { recursive: true });
fs.writeFileSync(path.join(PRIVE, 'telegram.json'), JSON.stringify({ jeton: 'faux', discussion: '1' }));
const envoyes = [];
const faux = async (t) => { envoyes.push(t); };
const evaluer = (maintenant) => A.evaluer(BRAIN, { maintenant, envoyerTelegram: faux });
const titres = (r) => r.nouvelles.map((x) => x.regle);

// Une fausse copie locale de Google Agenda (un compte relié, ses rendez-vous et ses anniversaires).
const EMAIL = 'moi@exemple.fr';
function poserAgenda({ evenements = [], anniversaires = [] }) {
  fs.mkdirSync(path.join(PRIVE, 'google'), { recursive: true });
  fs.writeFileSync(path.join(PRIVE, 'google', 'comptes.json'), JSON.stringify([{ email: EMAIL, services: ['agenda'] }]));
  fs.mkdirSync(path.join(PRIVE, 'agenda'), { recursive: true });
  fs.writeFileSync(path.join(PRIVE, 'agenda', `${cleCompte(EMAIL)}.json`), JSON.stringify({ evenements, anniversaires, derniere: new Date().toISOString() }));
}
const loc = (j, h) => { const [y, m, d] = j.split('-').map(Number); const [hh, mm] = h.split(':').map(Number); return new Date(y, m - 1, d, hh, mm); };
const evt = (id, j, debut, fin, plus = {}) => ({ id, ical: id, titre: id, debut: loc(j, debut).toISOString(), fin: loc(j, fin).toISOString(), journee: false, occupe: true, reponse: 'accepted', compte: EMAIL, calendrier_nom: 'Perso', invites: [], lieu: '', visio: '', ...plus });

test('le catalogue : chaque groupe, des alertes allumées par défaut, et la partie sensible verrouillée', () => {
  const c = A.catalogue(BRAIN);
  const toutes = c.groupes.flatMap((g) => g.regles);
  assert.ok(toutes.length >= 35);
  for (const id of ['anniv-jour', 'rdv-imminent', 'tache-retard', 'accord-attente', 'sauvegarde-ratee', 'annee-palier']) assert.equal(toutes.find((r) => r.id === id).actif, true, id);
  const fin = toutes.find((r) => r.id === 'finances-perso');
  assert.equal(fin.actif, false); assert.equal(fin.dispo, false);
  assert.throws(() => A.reglerAlerte(BRAIN, 'finances-perso', { actif: true }), /sensible/);
  assert.deepEqual(c.heures_calmes, ['21:30', '07:00']);
});

test('un Brain tout neuf ne sonne pas', async () => {
  const r = await evaluer(loc('2026-12-21', '10:00'));
  assert.deepEqual(titres(r), []);
  assert.equal(A.listerAlertes(BRAIN).non_lues, 0);
});

test('tâches : due aujourd\'hui à partir de 8 h, en retard une seule fois, et rien de neuf au passage suivant', async () => {
  const retard = ajouter(BRAIN, 'taches', { titre: 'Relancer le devis', statut: 'ouvert', echeance: '2026-12-18' }).ajoutees[0];
  const jour = ajouter(BRAIN, 'taches', { titre: 'Appeler le fournisseur', statut: 'ouvert', echeance: '2026-12-21' }).ajoutees[0];
  ajouter(BRAIN, 'taches', { titre: 'Déjà faite', statut: 'fait', echeance: '2026-12-01' });
  let r = await evaluer(loc('2026-12-21', '07:30'));
  assert.deepEqual(titres(r), ['tache-retard']);
  r = await evaluer(loc('2026-12-21', '08:05'));
  assert.deepEqual(titres(r), ['tache-jour']);
  assert.match(r.nouvelles[0].texte, /Appeler le fournisseur/);
  assert.equal(r.nouvelles[0].lien.page, 'taches');
  r = await evaluer(loc('2026-12-21', '08:20'));
  assert.deepEqual(titres(r), [], 'une alerte donnée ne revient pas');
  modifier(BRAIN, 'taches', retard.id, { statut: 'fait' }); modifier(BRAIN, 'taches', jour.id, { statut: 'fait' });
  assert.equal(A.listerAlertes(BRAIN).non_lues, 2);
});

test('la cloche : marquer lu, remettre en non lu, tout lire', () => {
  const l = A.listerAlertes(BRAIN);
  const [premiere] = l.alertes;
  assert.equal(A.marquerLues(BRAIN, [premiere.id]).non_lues, 1);
  assert.equal(A.listerAlertes(BRAIN, { nonLues: true }).alertes.length, 1);
  assert.equal(A.marquerLues(BRAIN, [premiere.id], { lu: false }).non_lues, 2);
  assert.equal(A.marquerLues(BRAIN, 'tout').non_lues, 0);
});

test('rendez-vous : 1 h avant, 15 min avant sur le téléphone, visio sans lien, conflit', async () => {
  poserAgenda({ evenements: [
    evt('Point client', '2026-12-22', '14:00', '15:00', { invites: [{ email: 'client@exemple.fr' }] }),
    evt('Dentiste', '2026-12-22', '14:30', '15:00', { lieu: 'Quiberon' }),
    evt('Visio partenaire', '2026-12-22', '17:00', '17:30', { visio: 'https://meet.google.com/abc' }),
    evt('Refusé', '2026-12-22', '13:30', '14:00', { reponse: 'declined', invites: [{ email: 'x@y.fr' }] }),
  ] });
  envoyes.length = 0;
  let r = await evaluer(loc('2026-12-22', '12:00'));
  assert.deepEqual(titres(r).sort(), ['rdv-conflit', 'rdv-sans-lien'].sort());
  assert.match(r.nouvelles.find((x) => x.regle === 'rdv-sans-lien').texte, /Point client/);
  r = await evaluer(loc('2026-12-22', '13:05'));
  assert.deepEqual(titres(r), ['rdv-bientot']);
  assert.match(r.nouvelles[0].titre, /Dans 55 min : Point client/);
  assert.equal(envoyes.length, 0, '1 h avant : la cloche seulement');
  r = await evaluer(loc('2026-12-22', '13:47'));
  assert.deepEqual(titres(r).sort(), ['rdv-bientot', 'rdv-imminent']);
  assert.equal(r.envoyees, 1);
  assert.match(envoyes[0], /Dans 13 min : Point client/);
  assert.match(r.nouvelles.find((x) => x.regle === 'rdv-bientot').titre, /Dans 43 min : Dentiste/, 'le délai dit le temps qui reste vraiment');
  r = await evaluer(loc('2026-12-22', '14:16'));
  assert.deepEqual(titres(r), ['rdv-imminent']);
  // Un rendez-vous dont l'heure d'avant est passée sans passage (ordinateur éteint) : seule l'alerte des 15 minutes tombe.
  r = await evaluer(loc('2026-12-22', '16:50'));
  assert.deepEqual(titres(r), ['rdv-imminent']);
});

test('heures calmes : rien sur le téléphone, puis envoyé s\'il compte encore, oublié sinon', async () => {
  poserAgenda({ evenements: [evt('Appel tardif', '2026-12-23', '22:30', '23:00', { lieu: 'Téléphone' })] });
  envoyes.length = 0;
  const r = await evaluer(loc('2026-12-23', '22:16'));
  assert.deepEqual(titres(r), ['rdv-imminent']);
  assert.equal(r.envoyees, 0);
  assert.equal(A.listerAlertes(BRAIN).alertes[0].telegram, 'attente');
  await evaluer(loc('2026-12-24', '07:10'));
  assert.equal(envoyes.length, 0, 'le rendez-vous est passé : on n\'envoie pas une alerte périmée');
  assert.equal(A.listerAlertes(BRAIN).alertes.find((x) => x.titre.includes('Appel tardif')).telegram, 'perime');
});

test('anniversaires : 7 jours avant à 9 h, la veille à 18 h, le jour à 8 h', async () => {
  poserAgenda({ anniversaires: [{ nom: 'Lucie', titre: 'Lucie', date: '1990-01-05', type: 'birthday' }] });
  let r = await evaluer(loc('2026-12-29', '08:30'));
  assert.deepEqual(titres(r), []);
  r = await evaluer(loc('2026-12-29', '09:00'));
  assert.deepEqual(titres(r), ['anniv-avant']);
  assert.match(r.nouvelles[0].titre, /Dans 7 jours : l'anniversaire de Lucie/);
  r = await evaluer(loc('2027-01-04', '18:30'));
  assert.deepEqual(titres(r), ['anniv-veille']);
  r = await evaluer(loc('2027-01-05', '08:00'));
  assert.deepEqual(titres(r), ['anniv-jour']);
});

test('réglages : couper une alerte, changer son délai, et une routine ne peut rien régler', async () => {
  poserAgenda({ anniversaires: [{ nom: 'Marc', titre: 'Marc', date: '1985-02-10', type: 'birthday' }] });
  A.reglerAlerte(BRAIN, 'anniv-avant', { valeur: 3 });
  A.reglerAlerte(BRAIN, 'anniv-jour', { actif: false });
  let r = await evaluer(loc('2027-02-07', '09:10'));
  assert.deepEqual(titres(r), ['anniv-avant']);
  assert.match(r.nouvelles[0].titre, /Dans 3 jours/);
  r = await evaluer(loc('2027-02-10', '09:00'));
  assert.deepEqual(titres(r), [], 'coupée : rien le jour même');
  assert.equal(A.reinitialiserAlerte(BRAIN, 'anniv-jour').actif, true);
  assert.throws(() => A.reglerAlerte(BRAIN, 'anniv-jour', { canaux: ['pigeon'] }), /Canal inconnu/);
  assert.deepEqual(A.reglerAlerte(BRAIN, 'anniv-jour', { canaux: 'cloche,brief' }).canaux, ['cloche', 'brief']);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { assert.throws(() => A.reglerAlerte(BRAIN, 'anniv-jour', { actif: false }), /que par la personne/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
});

test('tes rappels : une fois, et chaque semaine', async () => {
  poserAgenda({});
  assert.throws(() => A.ajouterRappel(BRAIN, { texte: 'x', quand: 'demain' }), /Quand/);
  const une = A.ajouterRappel(BRAIN, { texte: 'Commander le terreau', quand: '2027-03-01 09:00', canaux: ['cloche', 'telegram'] });
  A.ajouterRappel(BRAIN, { texte: 'Point compta', quand: 'chaque-semaine lundi 08:00' });
  envoyes.length = 0;
  let r = await evaluer(loc('2027-03-01', '07:59'));
  assert.deepEqual(r.nouvelles.map((x) => x.titre), [], 'ni le rappel de 9 h ni celui du lundi 8 h ne sont dus');
  r = await evaluer(loc('2027-03-01', '09:05'));
  assert.deepEqual(r.nouvelles.map((x) => x.titre).sort(), ['Commander le terreau', 'Point compta']);
  assert.match(envoyes.join('\n'), /Commander le terreau/);
  r = await evaluer(loc('2027-03-08', '08:30'));
  assert.deepEqual(r.nouvelles.map((x) => x.titre), ['Point compta'], 'le lundi suivant, le rappel revient');
  assert.equal(A.retirerRappel(BRAIN, une.id).retire, une.id);
});

test('accords, messages de l\'assistant et alertes données par le moteur', async () => {
  poserAgenda({});
  const a = accords.mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { to: 'client@exemple.fr', body: 'Bonjour' }, pourquoi: 'Relance du devis' });
  let r = await evaluer(new Date(Date.now() + 60000));
  assert.ok(titres(r).includes('accord-attente'));
  assert.match(r.nouvelles.find((x) => x.regle === 'accord-attente').texte, /Relance du devis/);
  assert.equal(r.nouvelles.find((x) => x.regle === 'accord-attente').lien.page, 'confiance');
  accords.repondreAccord(BRAIN, a.id, { oui: false, parLaPersonne: true });
  routines.notifier(BRAIN, 'pouls', 'Rien d\'urgent, mais le devis attend.');
  const m = A.listerAlertes(BRAIN).alertes[0];
  assert.equal(m.regle, 'message-assistant'); assert.match(m.texte, /devis attend/);
  assert.equal(routines.alerter(BRAIN, 'publication-ratee', { titre: 'Publication non partie', texte: 'Le jeton a expiré.', cle: 'p-1' }).niveau, 'urgent');
  assert.equal(routines.alerter(BRAIN, 'publication-ratee', { titre: 'Publication non partie', texte: 'Le jeton a expiré.', cle: 'p-1' }), null, 'pas deux fois');
  assert.match(fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/notifications.md'), 'utf8'), /Publication non partie/);
});

test('parties sensibles : une tâche perso ne dit pas son titre sur le téléphone ni au brief', async () => {
  A.reglerAlerte(BRAIN, 'tache-retard', { canaux: ['cloche', 'telegram', 'brief'] });
  ajouter(BRAIN, 'taches', { titre: 'Rendez-vous chez le cardiologue', statut: 'ouvert', echeance: '2026-12-01', domaine: 'vie-perso' });
  envoyes.length = 0;
  const maintenant = loc('2026-12-26', '10:00');
  const r = await evaluer(maintenant);
  assert.ok(titres(r).includes('tache-retard'));
  // Une alerte d'un test précédent peut encore partir (moins de 12 h) : on ne regarde que la tâche,
  // et aucun message ne doit dire le titre perso.
  const taches = envoyes.filter((m) => /Tâche en retard/.test(m));
  assert.equal(taches.length, 1);
  assert.match(taches[0], /partie perso/);
  for (const m of envoyes) assert.doesNotMatch(m, /cardiologue/);
  const b = await A.pourBrief(BRAIN, { maintenant });
  assert.ok(b.alertes.length);
  assert.doesNotMatch(JSON.stringify(b), /cardiologue/);
});
