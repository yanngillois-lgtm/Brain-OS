// Tests de la base de contacts générale. Un faux cockpit tourne sur 127.0.0.1 : aucun vrai site n'est appelé.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-contacts-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);

// ---------- Le faux cockpit ----------
const CLE = 'cle-de-test-0123456789abcdef';
const recu = [];
let contactsDuCockpit = [
  { id: 'c1', first_name: 'Léa', last_name: 'Durand', email: 'Lea@Exemple.fr', phone: '06 00 00 00 01', company: 'Maison Durand', status: 'client', tags: ['jardin', 'devis'], created_at: '2026-11-01T10:00:00Z', accord: 'abonne', peut_recevoir: true },
  { id: 'c2', name: 'Paul Martin', email: 'paul@exemple.fr', status: 'prospect', accord: 'aucun', peut_recevoir: false },
  { id: 'c3', name: 'Sans coordonnée valable', email: 'pas-une-adresse' },
  { id: 'c4' },
  'pas un objet',
];
let mode = 'ok';
const faux = http.createServer((req, res) => {
  let corps = ''; req.on('data', (d) => { corps += d; });
  req.on('end', () => {
    const b = JSON.parse(corps || '{}'); recu.push(b);
    const r = (statut, x) => { res.writeHead(statut, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    if (req.headers['x-cockpit-key'] !== CLE) return r(401, { success: false, error: 'Clé invalide.', code: 'INVALID_KEY' });
    if (b.action === 'bridge.hello') return r(200, { success: true, contract: 'cockpit-bridge/1', entreprise: { name: 'Jardin Essai' }, cle: { scopes: ['lire'] }, actions: ['bridge.etat', 'bridge.agenda', 'bridge.contacts'] });
    if (b.action === 'bridge.contacts') {
      if (mode === 'absent') return r(400, { success: false, error: 'Action inconnue.', code: 'UNKNOWN_ACTION' });
      if (mode === 'panne') return r(500, { success: false, error: 'Panne.' });
      if (mode === 'illisible') return r(200, { success: true, contacts: 14 });
      // Deux pages, pour vérifier que l'import va jusqu'au bout.
      if (!b.cursor) return r(200, { success: true, contacts: { items: contactsDuCockpit.slice(0, 2), next_cursor: 'page2' } });
      return r(200, { success: true, contacts: { items: contactsDuCockpit.slice(2) } });
    }
    if (b.action === 'bridge.agenda') {
      return r(200, { success: true, agenda: { events: [
        { id: 'r1', source: 'reservation', title: 'Visite du jardin', starts_at: new Date(Date.now() + 864e5).toISOString(), ends_at: new Date(Date.now() + 864e5 + 36e5).toISOString(), contact: { name: 'Léa Durand', email: 'LEA@exemple.fr' } },
        { id: 'r2', title: 'Sans client', starts_at: new Date(Date.now() + 2 * 864e5).toISOString(), contact: { email: 'pas une adresse' } },
      ] } });
    }
    return r(400, { success: false, error: 'Action inconnue.', code: 'UNKNOWN_ACTION' });
  });
});
await new Promise((ok) => { faux.listen(0, '127.0.0.1', ok); });
const URL_PONT = `http://127.0.0.1:${faux.address().port}/functions/cockpit`;

const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Essai', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Jardin Essai', resume: 'Entreprise d’essai' }, { silencieux: true });
creerDomaine(BRAIN, { nom: 'Atelier Web', resume: 'Autre entreprise' }, { silencieux: true });
const ck = await charger('cockpits.mjs');
const ct = await charger('contacts.mjs');
await ck.ajouterCockpit(BRAIN, { domaine: 'Jardin Essai', url: URL_PONT, cle: CLE });
const COPIE = path.join(process.env.BRAIN_OS_PRIVE, 'cockpits/contacts-jardin-essai.json');
test.after(() => { faux.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('contacts : import depuis un cockpit, chaque contact rattaché à son entreprise, copie hors du Brain', async () => {
  const r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.deepEqual(r, { faits: [{ cockpit: 'jardin-essai', contacts: 3, premiere: true, changements: { nouveaux: 0, partis: 0, ne_recoivent_plus: 0, recoivent_de_nouveau: 0 } }], erreurs: [] });
  assert.equal(ct.signalerChangementsContacts(BRAIN), 'RIEN', 'la première copie ne prévient pas pour chaque contact déjà là');
  assert.equal(recu.filter((b) => b.action === 'bridge.contacts').length, 2, 'les deux pages sont lues');
  const l = ct.listerContacts(BRAIN);
  assert.deepEqual(l.map((c) => c.nom), ['Léa Durand', 'Paul Martin', 'Sans coordonnée valable']);
  const lea = l[0];
  assert.equal(lea.email, 'lea@exemple.fr'); assert.equal(lea.societe, 'Maison Durand'); assert.deepEqual(lea.etiquettes, ['jardin', 'devis']); assert.equal(lea.modifiable, false);
  assert.deepEqual(lea.liens, [{ id: 'cockpit:jardin-essai:c1', source: 'cockpit', cockpit: 'jardin-essai', domaine: 'entreprise-jardin-essai', entreprise: 'Jardin Essai', statut: 'client', accord: 'abonne', peut_recevoir: true }]);
  assert.deepEqual([l[1].liens[0].accord, l[1].liens[0].peut_recevoir, l[2].liens[0].peut_recevoir], ['aucun', false, null], 'un accord que le cockpit ne donne pas reste inconnu');
  assert.equal(l[2].email, '', 'une adresse mal écrite n\'est pas gardée comme adresse');
  // La copie vit dans le dossier privé, jamais dans le Brain.
  assert.ok(fs.existsSync(COPIE));
  const dansLeBrain = (dossier) => fs.readdirSync(dossier, { withFileTypes: true }).some((e) => (e.isDirectory() ? dansLeBrain(path.join(dossier, e.name)) : fs.readFileSync(path.join(dossier, e.name), 'utf8').includes('lea@exemple.fr')));
  assert.equal(dansLeBrain(BRAIN), false, 'aucun contact de cockpit n\'est écrit dans le Brain');
  // Un contact de cockpit ne se modifie pas ici.
  assert.throws(() => ct.modifierContact(BRAIN, 'cockpit:jardin-essai:c1', { nom: 'X' }), /se modifie dans le cockpit/);
  assert.throws(() => ct.retirerContact(BRAIN, 'cockpit:jardin-essai:c1'), /se modifie dans le cockpit/);
});

test('contacts : un cockpit qui ne répond pas ou ne partage pas ses contacts ne vide pas la base', async () => {
  mode = 'absent';
  let r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.match(r.erreurs[0].erreur, /ne partage pas encore ses contacts/); assert.equal(r.faits.length, 0);
  mode = 'panne';
  r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.equal(r.erreurs.length, 1);
  assert.match(ct.etatContacts(BRAIN).cockpits[0].erreur.message, /Panne|répond/i, 'le souci est gardé pour la page Contacts');
  mode = 'illisible';
  r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.match(r.erreurs[0].erreur, /pas dans le format attendu/, 'une réponse réussie mais illisible n\'est pas « aucun contact »');
  mode = 'ok';
  assert.equal(ct.listerContacts(BRAIN).length, 3, 'la copie d\'avant reste');
  r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.equal(r.erreurs.length, 0); assert.equal(ct.etatContacts(BRAIN).cockpits[0].erreur, null, 'un passage réussi efface le souci');
  assert.deepEqual(r.faits[0].changements, { nouveaux: 0, partis: 0, ne_recoivent_plus: 0, recoivent_de_nouveau: 0 });
});

test('contacts : ce qui change dans un cockpit est compté, gardé jusqu\'au message de la routine, puis remis à zéro', async () => {
  const depart = contactsDuCockpit;
  // Léa se désabonne, Paul donne son accord, un contact arrive (avec les noms de champs français), un autre part.
  contactsDuCockpit = [
    { ...depart[0], accord: 'desabonne', peut_recevoir: false },
    { ...depart[1], accord: 'abonne', peut_recevoir: true },
    { id: 'c9', prenom: 'Nina', nom: 'Roy', email: 'nina@exemple.fr', entreprise: 'Roy & Fils', statut: 'prospect', inscrit_le: '2026-12-01T08:00:00Z', accord: 'abonne', peut_recevoir: true },
  ];
  let r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.deepEqual(r.faits[0].changements, { nouveaux: 1, partis: 1, ne_recoivent_plus: 1, recoivent_de_nouveau: 1 });
  const nina = ct.listerContacts(BRAIN).find((c) => c.email === 'nina@exemple.fr');
  assert.equal(nina.societe, 'Roy & Fils'); assert.equal(nina.liens[0].statut, 'prospect');
  assert.deepEqual(ct.listerContacts(BRAIN, { accord: 'non' }).map((c) => c.email), ['lea@exemple.fr']);
  assert.deepEqual(ct.listerContacts(BRAIN, { accord: 'oui' }).map((c) => c.email).sort(), ['nina@exemple.fr', 'paul@exemple.fr']);
  let e = ct.etatContacts(BRAIN);
  assert.deepEqual([e.peuvent_recevoir, e.ne_recoivent_pas, e.cockpits[0].accords_connus], [2, 1, true]);
  assert.match(e.cockpits[0].dernier_changement.phrase, /1 nouveau contact, 1 contact retiré, 1 ne reçoit plus tes emails, 1 accepte de nouveau tes emails/);
  // Un deuxième passage sans rien de neuf (l'interface, par exemple) ne fait pas perdre ce qui reste à dire.
  r = await ct.synchroniserContactsCockpits(BRAIN);
  assert.equal(r.faits[0].changements.nouveaux, 0);
  // La routine, par la commande du moteur : une phrase avec des nombres, aucun nom ni adresse, puis plus rien.
  const moteur = path.join(BRAIN, '00_systeme/moteur/brain.mjs');
  // Lancée sans bloquer : le faux cockpit tourne dans ce même programme et doit pouvoir répondre.
  const lancer = () => new Promise((ok) => {
    const enfant = spawn(process.execPath, [moteur, 'contacts', 'synchroniser', '--brain', BRAIN, '--routine'], { env: { ...process.env, BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'routine' } });
    let stdout = ''; let stderr = '';
    enfant.stdout.on('data', (d) => { stdout += d; }); enfant.stderr.on('data', (d) => { stderr += d; });
    enfant.on('close', (status) => ok({ status, stdout, stderr }));
  });
  const avantRoutine = recu.length;
  let x = await lancer();
  assert.equal(x.status, 0, x.stderr);
  assert.match(x.stdout, /NOTIFICATION: Contacts mis à jour\. Jardin Essai : 1 nouveau contact, 1 contact retiré, 1 ne reçoit plus tes emails, 1 accepte de nouveau tes emails\./);
  assert.doesNotMatch(x.stdout, /Nina|Durand|@/, 'ni nom ni adresse dans un message qui peut partir sur le téléphone');
  assert.ok(recu.length > avantRoutine, 'la routine a bien interrogé le cockpit');
  x = await lancer();
  assert.match(x.stdout, /NOTIFICATION: RIEN/);
  e = ct.etatContacts(BRAIN);
  assert.ok(e.cockpits[0].dernier_changement, 'la page Contacts garde le dernier changement');
  // La routine est livrée avec le Brain, sans IA.
  const routine = fs.readFileSync(path.join(BRAIN, '00_systeme/routines/contacts-des-cockpits.md'), 'utf8');
  assert.match(routine, /moteur: contacts synchroniser/); assert.doesNotMatch(routine, /budget:/);
  contactsDuCockpit = depart;
  await ct.synchroniserContactsCockpits(BRAIN); ct.signalerChangementsContacts(BRAIN);
});

test('contacts : ajouter un contact direct, le modifier, le retirer, et une seule fiche par adresse', () => {
  assert.throws(() => ct.ajouterContact(BRAIN, {}), /au moins un nom ou une adresse/);
  assert.throws(() => ct.ajouterContact(BRAIN, { nom: 'X', email: 'pas-une-adresse' }), /n'est pas une adresse mail/);
  assert.throws(() => ct.ajouterContact(BRAIN, { nom: 'X', domaine: 'Inconnue' }), /Entreprise inconnue/);
  const a = ct.ajouterContact(BRAIN, { nom: '  Marc   Petit ', email: 'Marc@Exemple.fr', domaine: 'Atelier Web', note: 'Rencontré au salon.' }).ajoute;
  assert.equal(a.nom, 'Marc Petit'); assert.equal(a.email, 'marc@exemple.fr'); assert.equal(a.domaine, 'entreprise-atelier-web'); assert.equal(a.source, 'direct');
  assert.match(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/contacts.jsonl'), 'utf8'), /marc@exemple\.fr/);
  assert.throws(() => ct.ajouterContact(BRAIN, { nom: 'Marc bis', email: 'marc@exemple.fr', domaine: 'Atelier Web' }), /déjà dans tes contacts/);
  // Léa est cliente du jardin (cockpit) ; l'ajouter aussi pour l'atelier ne fait pas une deuxième fiche.
  ct.ajouterContact(BRAIN, { nom: 'Léa D.', email: 'lea@exemple.fr', domaine: 'Atelier Web' });
  let l = ct.listerContacts(BRAIN);
  assert.equal(l.length, 4);
  const lea = l.find((c) => c.email === 'lea@exemple.fr');
  assert.deepEqual(lea.liens.map((x) => x.entreprise).sort(), ['Atelier Web', 'Jardin Essai']); assert.equal(lea.modifiable, true); assert.equal(lea.societe, 'Maison Durand');
  // Filtres
  assert.deepEqual(ct.listerContacts(BRAIN, { domaine: 'entreprise-atelier-web' }).map((c) => c.email).sort(), ['lea@exemple.fr', 'marc@exemple.fr']);
  assert.deepEqual(ct.listerContacts(BRAIN, { q: 'durand' }).map((c) => c.email), ['lea@exemple.fr']);
  assert.deepEqual(ct.listerContacts(BRAIN, { source: 'cockpit' }).length, 3);
  const e = ct.etatContacts(BRAIN);
  assert.deepEqual({ total: e.total, avec_mail: e.avec_mail, directs: e.directs }, { total: 4, avec_mail: 3, directs: 2 });
  assert.deepEqual(e.entreprises.map((x) => [x.nom, x.contacts]), [['Jardin Essai', 3], ['Atelier Web', 2]]);
  assert.equal(e.cockpits[0].contacts, 3);
  // Modifier et retirer un contact direct
  assert.equal(ct.modifierContact(BRAIN, a.id, { telephone: '06 11 22 33 44', domaine: '' }).modifie.domaine, '');
  assert.throws(() => ct.modifierContact(BRAIN, a.id, { email: 'faux' }), /n'est pas une adresse mail/);
  assert.equal(ct.listerContacts(BRAIN, { domaine: 'sans' }).map((c) => c.email).join(), 'marc@exemple.fr');
  ct.retirerContact(BRAIN, a.id);
  assert.equal(ct.listerContacts(BRAIN).some((c) => c.email === 'marc@exemple.fr'), false);
  assert.match(fs.readFileSync(path.join(BRAIN, '02_partage/donnees/contacts.corbeille.jsonl'), 'utf8'), /marc@exemple\.fr/, 'rien n\'est effacé : la ligne est dans la corbeille');
});

test('contacts : les rendez-vous d\'un cockpit sont reliés à leur client, et retirer le cockpit retire sa copie', async () => {
  await ck.synchroniserAgendasCockpits(BRAIN);
  const ev = ck.evenementsCockpits();
  assert.equal(ev.find((e) => e.id === 'r1').contact_email, 'lea@exemple.fr'); assert.equal(ev.find((e) => e.id === 'r2').contact_email, '');
  const invite = { titre: 'Devis', debut: new Date().toISOString(), fin: new Date().toISOString(), calendrier_nom: 'Yann', invites: [{ email: 'Lea@exemple.fr' }] };
  const rdv = ct.rendezVousDuContact('LEA@exemple.fr', [invite, { titre: 'Autre', debut: '', fin: '', invites: [] }]);
  assert.deepEqual(rdv.map((x) => [x.titre, x.origine]).sort(), [['Devis', 'agenda'], ['Visite du jardin', 'cockpit']]);
  assert.deepEqual(ct.rendezVousDuContact('pas une adresse', [invite]), []);
  ck.retirerCockpit(BRAIN, 'jardin-essai');
  assert.equal(fs.existsSync(COPIE), false);
  assert.deepEqual(ct.listerContacts(BRAIN).map((c) => c.email), ['lea@exemple.fr'], 'il ne reste que le contact direct');
});
