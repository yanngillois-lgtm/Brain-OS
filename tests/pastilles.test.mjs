// Tests des pastilles du menu : le chiffre posé sur un raccourci quand quelque chose attend la personne.
// Chaque compte vient des données du Brain, jamais inventé ; un espace sans rien à traiter vaut zéro. Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-pastilles-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer } = await charger('squelette.mjs');
const { etat, sauverEtat } = await charger('base.mjs');
const { ajouter, modifier } = await charger('donnees.mjs');
const relances = await charger('relances.mjs');
const idees = await charger('idees/coeur.mjs');
const routines = await charger('routines.mjs');
const stack = await charger('stack.mjs');
const ap = await charger('apparence.mjs');
const { PASTILLES, comptesPastilles, chiffrePastille } = await charger('pastilles.mjs');
installer(BRAIN, { prenom: 'Élève', assistant: 'Jarvis' });

const JOUR = '2026-12-20';
const compte = (id, options = {}) => { const e = comptesPastilles(BRAIN, { aujourdhui: JOUR, ...options }).espaces.find((x) => x.id === id); return e ? e.n : undefined; };
const espace = (id, options = {}) => comptesPastilles(BRAIN, { aujourdhui: JOUR, ...options }).espaces.find((x) => x.id === id);

test('un Brain tout neuf n\'a aucune pastille, et rien pour les mails ni l\'agenda tant que Google n\'est pas relié', () => {
  const p = comptesPastilles(BRAIN, { aujourdhui: JOUR });
  assert.equal(p.actif, true);
  assert.ok(p.espaces.length);
  for (const e of p.espaces) { assert.equal(e.n, 0, e.id); assert.equal(e.texte, ''); assert.equal(e.coupe, false); assert.ok(e.quoi); }
  assert.equal(compte('mails'), undefined); assert.equal(compte('agenda'), undefined);
  // Aucune partie sensible et aucun espace sans notion de « à traiter » ne porte de pastille.
  for (const id of ['life', 'skools', 'coaching', 'vues', 'reglages', 'contacts', 'dirigeant', 'projets']) assert.equal(compte(id), undefined, id);
});

test('tâches : seules celles en retard ou du jour comptent, et la pastille baisse quand on en finit une', () => {
  const retard = ajouter(BRAIN, 'taches', { titre: 'Relancer le devis', statut: 'ouvert', echeance: '2026-12-18' }).ajoutees[0];
  ajouter(BRAIN, 'taches', { titre: 'Appeler le fournisseur', statut: 'ouvert', echeance: JOUR });
  ajouter(BRAIN, 'taches', { titre: 'Préparer janvier', statut: 'ouvert', echeance: '2026-12-28' });
  ajouter(BRAIN, 'taches', { titre: 'Un jour peut-être', statut: 'ouvert' });
  ajouter(BRAIN, 'taches', { titre: 'Déjà faite', statut: 'fait', echeance: '2026-12-01' });
  assert.equal(compte('taches'), 2);
  assert.equal(espace('taches').texte, '2 tâches en retard ou pour aujourd\'hui');
  modifier(BRAIN, 'taches', retard.id, { statut: 'fait' });
  assert.equal(compte('taches'), 1);
  assert.equal(espace('taches').texte, '1 tâche en retard ou pour aujourd\'hui');
});

test('accueil : les relances préparées comptent, une relance fermée ne compte plus', () => {
  const r = relances.preparer(BRAIN, { cle: 'avoir-480', titre: 'Avoir de 480 € à réclamer', constat: 'Le fournisseur a confirmé l\'avoir, le mail est prêt.' });
  relances.preparer(BRAIN, { cle: 'devis-haie', titre: 'Devis haie resté sans réponse', constat: 'Dix jours sans nouvelle, une relance est prête.' });
  assert.equal(compte('aujourdhui'), 2);
  relances.repondre(BRAIN, r.id, 'faite');
  assert.equal(compte('aujourdhui'), 1);
});

test('idées : la boîte « à trier » fait le chiffre', () => {
  const avant = compte('idees');
  idees.capturerIdees(BRAIN, 'Un atelier taille de printemps');
  assert.equal(compte('idees'), avant + 1);
  assert.equal(compte('idees'), idees.tableauDeBord(BRAIN).a_trier);
});

test('routines : une routine active dont le dernier passage a échoué', () => {
  const actives = routines.listerRoutines(BRAIN).filter((r) => r.actif);
  assert.ok(actives.length, 'le squelette apporte des routines');
  const e = etat(BRAIN); e.routines = { [actives[0].nom]: { dernier: new Date().toISOString(), dernier_statut: 'echec' } }; sauverEtat(BRAIN, e);
  assert.equal(compte('routines'), 1);
  e.routines[actives[0].nom].dernier_statut = 'ok'; sauverEtat(BRAIN, e);
  assert.equal(compte('routines'), 0);
});

test('confiance : une action partie sans nouvelle depuis plus de deux minutes est à vérifier', () => {
  const f = path.join(BRAIN, '04_espace-de-travail/actions.jsonl');
  const il_y_a = (ms) => new Date(Date.now() - ms).toISOString();
  fs.appendFileSync(f, `${JSON.stringify({ t: 'debut', id: 'a-essai-1', quand: il_y_a(600000), outil: 'mail', statut: 'en-cours' })}\n${JSON.stringify({ t: 'debut', id: 'a-essai-2', quand: il_y_a(600000), outil: 'mail', statut: 'en-cours' })}\n${JSON.stringify({ t: 'fin', id: 'a-essai-2', quand: il_y_a(590000), statut: 'fait' })}\n`);
  assert.equal(compte('confiance'), 1);
});

test('outils : une stack vide ne réclame rien ; un abonnement sans date de prélèvement est un point à régler', async () => {
  assert.equal(compte('outils'), 0);
  await stack.ajouterOutil(BRAIN, { nom: 'Outil d\'essai', formule: 'mensuel', montant: 12 }, { logo: false });
  const attendu = stack.audit(BRAIN, JOUR).constats.filter((c) => c.niveau === 'a-faire').length;
  assert.ok(attendu > 0);
  assert.equal(compte('outils'), attendu);
});

test('mails, agenda et mise à jour : les chiffres viennent de la copie locale déjà lue par l\'interface', () => {
  const journee = { relie: true, courrier: { a_traiter: 3 }, conflits: 1 };
  assert.equal(compte('mails', { journee }), 3);
  assert.equal(espace('mails', { journee }).texte, '3 mails à traiter');
  assert.equal(compte('agenda', { journee }), 1);
  assert.equal(compte('mails', { journee: { relie: false, client: true } }), undefined);
  assert.equal(compte('maj'), 0);
  assert.equal(compte('maj', { miseAJour: '9.9.9' }), 1);
  // Un chiffre tordu ne casse rien : il vaut zéro.
  assert.equal(compte('mails', { journee: { relie: true, courrier: { a_traiter: 'beaucoup' }, conflits: -4 } }), 0);
  assert.equal(compte('agenda', { journee: { relie: true, courrier: null, conflits: -4 } }), 0);
});

test('réglage : tout couper, ou couper un seul espace ; revenir à l\'origine rallume tout', () => {
  assert.deepEqual(ap.apparence(BRAIN).pastilles, { actif: true, sans: [] });
  ap.reglerApparence(BRAIN, { pastilles: { sans: ['taches', 'taches'] } });
  assert.deepEqual(ap.apparence(BRAIN).pastilles, { actif: true, sans: ['taches'] });
  assert.equal(espace('taches').coupe, true); assert.equal(espace('idees').coupe, false);
  assert.equal(compte('taches'), 1, 'le compte reste juste, c\'est l\'affichage qui est coupé');
  ap.reglerApparence(BRAIN, { pastilles: { actif: false } });
  assert.equal(comptesPastilles(BRAIN, { aujourdhui: JOUR }).actif, false);
  assert.deepEqual(ap.apparence(BRAIN).pastilles.sans, ['taches'], 'couper tout n\'oublie pas le réglage espace par espace');
  assert.throws(() => ap.reglerApparence(BRAIN, { pastilles: { sans: ['inconnu'] } }), /Je ne connais pas/);
  assert.throws(() => ap.reglerApparence(BRAIN, { pastilles: { sans: 'taches' } }), /en liste/);
  assert.throws(() => ap.reglerApparence(BRAIN, { pastilles: { actif: 'non' } }), /oui ou non/);
  // Un autre réglage ne touche pas aux pastilles.
  ap.reglerApparence(BRAIN, { mode: 'clair' });
  assert.deepEqual(ap.apparence(BRAIN).pastilles, { actif: false, sans: ['taches'] });
  ap.remettreApparence(BRAIN);
  assert.deepEqual(ap.apparence(BRAIN).pastilles, { actif: true, sans: [] });
  // Un fichier modifié à la main ne casse rien.
  fs.writeFileSync(path.join(BRAIN, '00_systeme/interface.json'), JSON.stringify({ pastilles: { actif: 'peut-être', sans: ['faux', 'mails', 7] } }));
  assert.deepEqual(ap.apparence(BRAIN).pastilles, { actif: true, sans: ['mails'] });
  ap.remettreApparence(BRAIN);
});

test('chaque pastille connue correspond à un espace du menu, et sa phrase s\'accorde', () => {
  const ids = ap.ESPACES.map(([id]) => id);
  for (const p of PASTILLES) { assert.ok(ids.includes(p.id), p.id); assert.ok(p.quoi); assert.match(p.phrase(1), /\S/); }
  assert.equal(PASTILLES.find((p) => p.id === 'idees').phrase(1), '1 idée à trier');
  assert.equal(PASTILLES.find((p) => p.id === 'idees').phrase(4), '4 idées à trier');
});

test('ce qui s\'écrit dans la pastille : rien à zéro, le chiffre, « 99+ » au-delà', () => {
  assert.equal(chiffrePastille(0), ''); assert.equal(chiffrePastille(-2), ''); assert.equal(chiffrePastille('x'), '');
  assert.equal(chiffrePastille(3), '3'); assert.equal(chiffrePastille(99), '99'); assert.equal(chiffrePastille(100), '99+'); assert.equal(chiffrePastille(1234), '99+');
});
