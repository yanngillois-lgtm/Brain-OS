// Tests des instruments de l'accueil : la semaine, le rythme du budget, le mois de « Mon année », ce qui demande une décision.
// Chaque chiffre vient des données du Brain ; sans donnée, l'instrument le dit (zéro, null ou « non défini »). Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-instruments-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { reglerObjectif, reglerMois } = await charger('mon-annee.mjs');
const { mettreEnFile } = await charger('accords.mjs');
const ins = await charger('instruments.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

const JOUR = '2026-12-20';
const DONNEES = path.join(BRAIN, '02_partage/donnees');
const ecrireTable = (table, lignes) => fs.writeFileSync(path.join(DONNEES, `${table}.jsonl`), lignes.map((l) => JSON.stringify(l)).join('\n') + '\n');

test('un Brain neuf : aucun instrument n\'invente un chiffre', () => {
  const r = ins.instruments(BRAIN, { aujourdhui: JOUR });
  assert.equal(r.semaine.total, 0);
  assert.equal(r.semaine.jours.length, 7);
  assert.equal(r.semaine.jours[6].jour, JOUR);
  assert.equal(r.budget.depense, 0);
  assert.equal(r.budget.estimation, null);
  assert.equal(r.mois.defini, false);
  assert.equal(r.decider.accords, 0);
  assert.equal(r.decider.sauvegarde_ancienne, true, 'jamais sauvegardé : à signaler');
  assert.equal(r.echeance, null);
});

test('la semaine compte les tâches terminées par jour, et l\'écart avec les 7 jours d\'avant', () => {
  ecrireTable('taches', [
    { id: 't-1', titre: 'a', statut: 'fait', maj: '2026-12-20' },
    { id: 't-2', titre: 'b', statut: 'fait', maj: '2026-12-20' },
    { id: 't-3', titre: 'c', statut: 'fait', maj: '2026-12-14' },
    { id: 't-4', titre: 'd', statut: 'fait', maj: '2026-12-13' },
    { id: 't-5', titre: 'e', statut: 'fait', maj: '2026-12-01' },
    { id: 't-6', titre: 'f', statut: 'ouvert', maj: '2026-12-20', echeance: '2026-12-24' },
    { id: 't-7', titre: 'g', statut: 'ouvert', echeance: '2026-12-19' },
  ]);
  const s = ins.semaine(BRAIN, JOUR);
  assert.equal(s.total, 3);
  assert.equal(s.jours[6].faites, 2);
  assert.equal(s.jours[0].faites, 1, 'le 14 est le premier des 7 jours');
  assert.equal(s.avant, 1, 'le 13 compte dans les 7 jours d\'avant, pas le 1er');
  assert.equal(s.ecart, 2);
  const e = ins.prochaineEcheance(BRAIN, JOUR);
  assert.equal(e.id, 't-7', 'la tâche en retard passe devant');
  assert.equal(e.jours, -1);
});

test('le budget suit le rythme du plafond et estime la fin du mois', () => {
  fs.writeFileSync(path.join(BRAIN, '00_systeme/brain.json'), JSON.stringify({ ...JSON.parse(fs.readFileSync(path.join(BRAIN, '00_systeme/brain.json'), 'utf8')), budget_mensuel: 31 }));
  ecrireTable('executions', [
    { cree: '2026-12-01T09:00:00Z', cout: 5 }, { cree: '2026-12-10T09:00:00Z', cout: 5 }, { cree: '2026-11-30T09:00:00Z', cout: 50 },
  ]);
  const b = ins.rythmeBudget(BRAIN, JOUR);
  assert.equal(b.depense, 10);
  assert.equal(b.cumuls.length, 20);
  assert.equal(b.cumuls[0], 5);
  assert.equal(b.cumuls[19], 10);
  assert.equal(b.estimation, 15.5);
  assert.equal(b.allure, 'dans-le-rythme');
  ecrireTable('executions', [{ cree: '2026-12-02T09:00:00Z', cout: 25 }]);
  assert.equal(ins.rythmeBudget(BRAIN, JOUR).allure, 'en-avance');
  ecrireTable('executions', [{ cree: '2026-12-02T09:00:00Z', cout: 40 }]);
  assert.equal(ins.rythmeBudget(BRAIN, JOUR).allure, 'plafond-atteint');
  assert.equal(ins.rythmeBudget(BRAIN, '2026-12-02').estimation, null, 'avant 3 jours, pas d\'estimation');
});

test('le mois de « Mon année » : l\'avancée du palier et la prochaine action', () => {
  reglerObjectif(BRAIN, 2026, { titre: 'Chiffre d\'affaires', montant: 2000, unite: '€' });
  reglerMois(BRAIN, 2026, 12, { resultat: 1000, prochaine_action: 'Relancer les inscrits' });
  const m = ins.moisEnCours(BRAIN, JOUR);
  assert.equal(m.defini, true);
  assert.equal(m.nom, 'décembre');
  assert.equal(m.prochaine_action, 'Relancer les inscrits');
  assert.ok(m.ratio > 0 && m.ratio <= 1);
});

test('à décider : les accords en attente et la sauvegarde récente', () => {
  mettreEnFile(BRAIN, { outil: 'mcp__Gmail__send_message', entree: { to: 'a@exemple.fr' }, pourquoi: 'Le devis' });
  const d = ins.aDecider(BRAIN, { sauvegarde: new Date(Date.now() - 3600000).toISOString() });
  assert.equal(d.accords, 1);
  assert.equal(d.premier_accord.action, 'envoyer');
  assert.equal(d.sauvegarde_ancienne, false);
  assert.equal(ins.aDecider(BRAIN, { sauvegarde: new Date(Date.now() - 4 * 86400000).toISOString() }).sauvegarde_ancienne, true);
});
