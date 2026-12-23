// Tests du suivi des rendez-vous (façon CRM) : contact lié, statut, notes, résultat, prochaine étape.
// Tout s'écrit dans le Brain ; rien ne part vers Google ni vers personne. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-suivi-rdv-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { lireTable } = await charger('donnees.mjs');
const { ajouterContact } = await charger('contacts.mjs');
const suivi = await charger('suivi-rdv.mjs');
const { listerReunions } = await charger('reunions.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

const claire = ajouterContact(BRAIN, { nom: 'Claire Dubois', email: 'claire@lilas.fr', societe: 'Jardin des Lilas' }).ajoute;
ajouterContact(BRAIN, { nom: 'Paul Le Gall', email: 'paul@exemple.fr' });
const rdv = { cle: 'yann@exemple.fr|ev123_20261222T100000Z', titre: 'Démo client', debut: '2026-12-22T10:00:00.000Z', fin: '2026-12-22T10:30:00.000Z' };

test('suivi : les contacts à lier, les invités de la réunion en premier', () => {
  const l = suivi.contactsPourRdv(BRAIN, { invites: ['Claire@Lilas.fr', 'inconnu@x.fr'] });
  assert.equal(l[0].email, 'claire@lilas.fr');
  assert.equal(l[0].invite, true);
  assert.ok(l.some((c) => c.email === 'paul@exemple.fr' && !c.invite));
  assert.deepEqual(suivi.contactsPourRdv(BRAIN, { q: 'paul' }).map((c) => c.nom), ['Paul Le Gall']);
});

test('suivi : statut, contact, notes et résultat, sur une seule ligne par réunion', () => {
  const a = suivi.enregistrerSuivi(BRAIN, rdv, { statut: 'fait', contact: claire.id, notes: 'Elle veut une terrasse en bois.', resultat: 'Devis à envoyer' }).suivi;
  assert.equal(a.statut, 'fait');
  assert.equal(a.contact_nom, 'Claire Dubois');
  assert.equal(a.contact_email, 'claire@lilas.fr');
  assert.equal(a.titre, 'Démo client', 'le titre est gardé pour plus tard');
  const b = suivi.enregistrerSuivi(BRAIN, rdv, { resultat: 'Devis accepté' }).suivi;
  assert.equal(b.id, a.id, 'la même réunion garde la même ligne');
  assert.equal(b.notes, 'Elle veut une terrasse en bois.', 'ce qui n\'est pas donné ne change pas');
  assert.equal(b.resultat, 'Devis accepté');
  assert.equal(lireTable(BRAIN, 'rendez-vous').length, 1);
  assert.equal(suivi.enregistrerSuivi(BRAIN, rdv, { contact: '' }).suivi.contact_nom, '', 'on peut délier le contact');
});

test('suivi : ce qui est refusé', () => {
  assert.throws(() => suivi.enregistrerSuivi(BRAIN, rdv, { statut: 'reporte' }), /Statut inconnu/);
  assert.throws(() => suivi.enregistrerSuivi(BRAIN, rdv, { contact: 'c-9999' }), /pas dans tes contacts/);
  assert.throws(() => suivi.enregistrerSuivi(BRAIN, { cle: 'pas de clé' }, { statut: 'fait' }), /clé est invalide/);
  assert.throws(() => suivi.enregistrerSuivi(BRAIN, rdv, {}), /Rien à enregistrer/);
  assert.throws(() => suivi.prochaineEtape(BRAIN, rdv, { type: 'mail', titre: 'x' }), /tâche ou une relance/);
  assert.throws(() => suivi.prochaineEtape(BRAIN, rdv, { type: 'tache', titre: ' ' }), /quelques mots/);
  assert.throws(() => suivi.prochaineEtape(BRAIN, rdv, { type: 'tache', titre: 'x', echeance: 'demain' }), /Échéance invalide/);
});

test('suivi : la prochaine étape devient une tâche ou une relance, rattachée à la réunion', () => {
  suivi.enregistrerSuivi(BRAIN, rdv, { contact: claire.id });
  const t = suivi.prochaineEtape(BRAIN, rdv, { type: 'tache', titre: 'Envoyer le devis terrasse', echeance: '2026-12-28' }).etape;
  const tache = lireTable(BRAIN, 'taches').find((x) => x.id === t.id);
  assert.equal(tache.titre, 'Envoyer le devis terrasse');
  assert.equal(tache.statut, 'ouvert');
  assert.equal(tache.echeance, '2026-12-28');
  assert.match(tache.source, /Démo client.*Claire Dubois/);
  const r = suivi.prochaineEtape(BRAIN, rdv, { type: 'relance', titre: 'Relancer Claire pour le devis' }).etape;
  const relance = lireTable(BRAIN, 'relances').find((x) => x.id === r.id);
  assert.equal(relance.statut, 'preparee', 'préparée, jamais envoyée toute seule');
  assert.match(relance.constat, /Démo client/);
  assert.deepEqual(lireTable(BRAIN, 'rendez-vous')[0].etape, r, 'la dernière étape est gardée sur la réunion');
});

test('suivi : dans l\'espace Réunions, statut, « à renseigner » et réunions anciennes gardées', () => {
  const maintenant = new Date('2026-12-23T12:00:00Z');
  const liste = [
    { id: 'ev123_20261222T100000Z', compte: 'yann@exemple.fr', titre: 'Démo client', debut: rdv.debut, fin: rdv.fin },
    { id: 'autre', compte: 'yann@exemple.fr', titre: 'Visite chantier', debut: '2026-12-21T09:00:00Z', fin: '2026-12-21T10:00:00Z' },
  ];
  suivi.enregistrerSuivi(BRAIN, rdv, { statut: 'fait' });
  suivi.enregistrerSuivi(BRAIN, { cle: 'yann@exemple.fr|vieux', titre: 'Rendez-vous banque', debut: '2026-10-01T09:00:00Z', fin: '2026-10-01T10:00:00Z' }, { statut: 'absent' });
  const p = listerReunions(liste, { quand: 'passees', suivis: suivi.lireSuivis(BRAIN), maintenant });
  assert.deepEqual(p.reunions.map((r) => [r.titre, r.statut, r.a_renseigner]), [['Démo client', 'fait', false], ['Visite chantier', 'prevu', true], ['Rendez-vous banque', 'absent', false]]);
  assert.equal(p.reunions[2].archive, true, 'sortie de la copie de l\'agenda, gardée par le suivi');
  assert.equal(p.reunions[0].suivi.contact_nom, 'Claire Dubois');
  assert.equal(p.compte.a_renseigner, 1);
  assert.equal(p.compte_statut.fait, 1);
  assert.deepEqual(listerReunions(liste, { quand: 'passees', statut: 'a-renseigner', suivis: suivi.lireSuivis(BRAIN), maintenant }).reunions.map((r) => r.titre), ['Visite chantier']);
  assert.deepEqual(listerReunions(liste, { quand: 'passees', recherche: 'claire', suivis: suivi.lireSuivis(BRAIN), maintenant }).reunions.map((r) => r.titre), ['Démo client'], 'on trouve une réunion par son contact lié');
});
