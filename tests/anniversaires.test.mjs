// Tests des anniversaires : lus dans Google Agenda (type « birthday »), triés par prochaine date, âge seulement si
// l'année est notée dans le Brain. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-anniversaires-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { lireTable } = await charger('donnees.mjs');
const an = await charger('anniversaires.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

const g = (id, summary, date, extra = {}) => ({ id, summary, eventType: 'birthday', start: { date }, end: { date }, birthdayProperties: { type: 'birthday', contact: `people/c${id}` }, htmlLink: 'https://www.google.com/calendar/event?eid=x', ...extra });

test('anniversaires : le nom tiré du titre de Google', () => {
  assert.equal(an.nomAnniversaire('Anniversaire de Claire Dubois'), 'Claire Dubois');
  assert.equal(an.nomAnniversaire('Anniversaire d\'Hervé'), 'Hervé');
  assert.equal(an.nomAnniversaire('Paul\'s birthday'), 'Paul');
  assert.equal(an.nomAnniversaire('Happy birthday Léa'), 'Léa');
  assert.equal(an.nomAnniversaire('Fête de Marie'), 'Fête de Marie', 'un titre inconnu reste tel quel');
});

test('anniversaires : seuls les événements « birthday », un par personne, la prochaine fois', () => {
  const l = an.extraireAnniversaires([
    g('1', 'Anniversaire de Claire', '2027-03-12'),
    g('1', 'Anniversaire de Claire', '2028-03-12'),
    g('2', 'Anniversaire de Paul', '2027-01-05', { birthdayProperties: { type: 'anniversary', contact: 'people/c2' } }),
    { id: '3', summary: 'Réunion', eventType: 'default', start: { dateTime: '2027-01-02T10:00:00Z' } },
    g('4', 'Anniversaire de Léa', '2027-02-01', { status: 'cancelled' }),
    g('5', 'Anniversaire de Tom', '2027-02-01', { birthdayProperties: { type: 'birthday', contact: 'javascript:alert(1)' }, htmlLink: 'javascript:x' }),
  ]);
  assert.deepEqual(l.map((x) => [x.nom, x.date, x.type]), [['Paul', '2027-01-05', 'anniversary'], ['Tom', '2027-02-01', 'birthday'], ['Claire', '2027-03-12', 'birthday']]);
  assert.equal(l[1].contact, '', 'un identifiant de contact douteux est ignoré');
  assert.equal(l[1].lien, '');
});

test('anniversaires : la prochaine date, y compris un 29 février', () => {
  const m = new Date('2026-12-23T10:00:00');
  assert.equal(an.prochaineDate('2026-12-23', m).toLocaleDateString('sv-SE'), '2026-12-23', 'aujourd\'hui compte');
  assert.equal(an.prochaineDate('2026-12-20', m).toLocaleDateString('sv-SE'), '2027-12-20', 'passé : l\'an prochain');
  assert.equal(an.prochaineDate('2028-02-29', m).toLocaleDateString('sv-SE'), '2027-02-28');
});

test('anniversaires : triés par prochaine date, avec l\'âge seulement si l\'année est notée', () => {
  const maintenant = new Date('2026-12-23T10:00:00');
  const liste = [
    { nom: 'Claire', date: '2027-03-12', type: 'birthday', contact: 'people/c1' },
    { nom: 'Paul', date: '2026-12-23', type: 'birthday', contact: 'people/c2' },
    { nom: 'Léa', date: '2026-12-26', type: 'birthday', contact: '' },
    { nom: 'Léa', date: '2026-12-26', type: 'birthday', contact: '' },
  ];
  assert.equal(an.noterAnnee(BRAIN, { cle: 'people/c2', nom: 'Paul', annee: '1985' }).annee, 1985);
  assert.equal(an.noterAnnee(BRAIN, { cle: 'nom:léa', nom: 'Léa', annee: 2000 }).annee, 2000);
  const r = an.listerAnniversaires(liste, { annees: lireTable(BRAIN, 'anniversaires'), maintenant });
  assert.deepEqual(r.anniversaires.map((x) => [x.nom, x.jours, x.age]), [['Paul', 0, 41], ['Léa', 3, 26], ['Claire', 79, null]]);
  assert.deepEqual(r.compte, { total: 3, aujourdhui: 1, semaine: 2, mois: 2 });
  assert.deepEqual(an.listerAnniversaires(liste, { recherche: 'cla', maintenant }).anniversaires.map((x) => x.nom), ['Claire']);
  // Effacer l'année, et ce qui est refusé.
  assert.equal(an.noterAnnee(BRAIN, { cle: 'people/c2', annee: '' }).annee, null);
  assert.equal(an.listerAnniversaires(liste, { annees: lireTable(BRAIN, 'anniversaires'), maintenant }).anniversaires[0].age, null);
  assert.throws(() => an.noterAnnee(BRAIN, { cle: 'people/c1', annee: '1850' }), /entre 1900/);
  assert.throws(() => an.noterAnnee(BRAIN, { cle: 'people/c1', annee: 'demain' }), /invalide/);
  assert.throws(() => an.noterAnnee(BRAIN, { cle: '../x', annee: '1990' }), /clé est invalide/);
});
