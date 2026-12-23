// Tests des réunions : reconnaître une visio par règles (sans IA) et dire ce qui reste dans la journée.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { outilVisio, liensDuTexte, trouverVisio, participants, prochainesReunions, listerReunions, texteSimple } = await import(pathToFileURL(path.join(RACINE, 'plugins/brain/moteur/lib/reunions.mjs')).href);

test('réunions : les outils de visio connus sont reconnus par leur adresse', () => {
  assert.equal(outilVisio('https://meet.google.com/abc-defg-hij'), 'Google Meet');
  assert.equal(outilVisio('https://us02web.zoom.us/j/123456789'), 'Zoom');
  assert.equal(outilVisio('https://zoom.us/j/1'), 'Zoom');
  assert.equal(outilVisio('https://teams.microsoft.com/l/meetup-join/19%3ameeting'), 'Microsoft Teams');
  assert.equal(outilVisio('https://societe.webex.com/meet/yann'), 'Webex');
  assert.equal(outilVisio('https://whereby.com/yann'), 'Whereby');
  assert.equal(outilVisio('https://meet.jit.si/reunion'), 'Jitsi');
  assert.equal(outilVisio('https://docs.google.com/document/d/1'), '', 'un document n\'est pas une visio');
  assert.equal(outilVisio('https://zoom.us.pirate.com/j/1'), '', 'un faux domaine ne passe pas');
  assert.equal(outilVisio('http://meet.google.com/abc'), '', 'seulement https');
  assert.equal(outilVisio('javascript:alert(1)'), '');
});

test('réunions : les liens d\'un texte ou d\'une description en HTML', () => {
  assert.deepEqual(liensDuTexte('Voir https://a.fr/x. Puis <a href="https://b.fr/y?u=1&amp;v=2">ici</a>'), ['https://a.fr/x', 'https://b.fr/y?u=1&v=2']);
  assert.deepEqual(liensDuTexte(''), []);
});

test('réunions : la visio d\'un rendez-vous, du lien de conférence à la description', () => {
  assert.deepEqual(trouverVisio({ visio: 'https://meet.google.com/abc' }), { lien: 'https://meet.google.com/abc', outil: 'Google Meet' });
  assert.deepEqual(trouverVisio({ visio: 'https://live.exemple.fr/salle', type: 'webinaire' }), { lien: 'https://live.exemple.fr/salle', outil: 'Webinaire' });
  assert.deepEqual(trouverVisio({ lieu: 'Zoom : https://zoom.us/j/42 (code 1234)' }), { lien: 'https://zoom.us/j/42', outil: 'Zoom' });
  assert.equal(trouverVisio({ description: 'Le devis : https://exemple.fr/devis.pdf\nTeams : https://teams.microsoft.com/l/meetup-join/x' }).outil, 'Microsoft Teams');
  assert.equal(trouverVisio({ description: 'Le devis : https://exemple.fr/devis.pdf' }), null, 'un lien quelconque dans la description n\'est pas une visio');
  assert.equal(trouverVisio({ lieu: '12 rue des Lilas, Quiberon' }), null);
});

test('réunions : les participants, sans ceux qui ont refusé', () => {
  const p = participants({ invites: [{ email: 'a@x.fr', nom: 'Alice' }, { email: 'b@x.fr' }, { email: 'c@x.fr', reponse: 'declined' }, { email: 'd@x.fr' }, { email: 'e@x.fr' }, { email: 'f@x.fr' }] });
  assert.deepEqual(p.noms, ['Alice', 'b@x.fr', 'd@x.fr', 'e@x.fr']);
  assert.equal(p.total, 5);
  assert.equal(p.refus, 1);
  assert.deepEqual(participants({}), { noms: [], total: 0, refus: 0 });
});

test('réunions : ce qui reste aujourd\'hui, dans l\'ordre, avec le décompte', () => {
  const maintenant = new Date('2026-12-22T10:00:00');
  const iso = (h) => new Date(`2026-12-22T${h}:00`).toISOString();
  const liste = [
    { id: 'fini', titre: 'Fini', debut: iso('08:00'), fin: iso('09:00') },
    { id: 'tard', titre: 'Plus tard', debut: iso('15:00'), fin: iso('16:00'), lieu: 'Bureau' },
    { id: 'cours', titre: 'En cours', debut: iso('09:45'), fin: iso('10:30'), visio: 'https://meet.google.com/x', invites: [{ email: 'a@x.fr', nom: 'Alice' }] },
    { id: 'non', titre: 'Refusé', debut: iso('11:00'), fin: iso('12:00'), reponse: 'declined' },
    { id: 'jour', titre: 'Congés', debut: '2026-12-22', fin: '2026-12-23', journee: true },
    { id: 'bientot', titre: 'Bientôt', debut: iso('10:20'), fin: iso('10:50'), description: 'https://zoom.us/j/9' },
    { id: 'cockpit', titre: 'Rendez-vous du cockpit', debut: iso('12:00'), fin: iso('12:30'), cockpit: 'jardin' },
    { id: 'demain', titre: 'Demain', debut: iso('23:30'), fin: new Date('2026-12-23T01:00:00').toISOString() },
  ];
  const r = prochainesReunions(liste, { maintenant, max: 10 });
  assert.deepEqual(r.map((x) => x.id), ['cours', 'bientot', 'tard', 'demain'], 'seulement l\'agenda Google : pas les copies des cockpits');
  assert.equal(r[0].en_cours, true);
  assert.equal(r[0].minutes_avant, -15);
  assert.equal(r[0].visio.outil, 'Google Meet');
  assert.deepEqual(r[0].participants.noms, ['Alice']);
  assert.equal(r[1].minutes_avant, 20);
  assert.equal(r[1].visio.outil, 'Zoom');
  assert.equal(r[2].visio, null);
  assert.equal(prochainesReunions(liste, { maintenant }).length, 4, '4 au plus par défaut');
  assert.equal(prochainesReunions(liste, { maintenant, max: 2 }).length, 2);
  assert.deepEqual(prochainesReunions([], { maintenant }), []);
});

test('réunions : une description en HTML devient un texte simple', () => {
  assert.equal(texteSimple('Bonjour<br>Ordre du jour :<ul><li>devis</li><li>planning</li></ul><p>Merci &amp; à bientôt</p>'), 'Bonjour\nOrdre du jour :devis\nplanning\nMerci & à bientôt');
  assert.equal(texteSimple('<script>alert(1)</script>ok'), 'alert(1)ok', 'les balises disparaissent, rien n\'est interprété');
  assert.equal(texteSimple('a'.repeat(2000)).length, 1200);
  assert.equal(texteSimple(undefined), '');
});

test('réunions : l\'espace Réunions, à venir et passées, filtres et recherche', () => {
  const maintenant = new Date('2026-12-22T10:00:00');
  const iso = (j, h) => new Date(`2026-12-${j}T${h}:00`).toISOString();
  const liste = [
    { id: 'p1', titre: 'Bilan chantier', debut: iso('15', '09:00'), fin: iso('15', '10:00'), lieu: 'Quiberon' },
    { id: 'p2', titre: 'Visio fournisseur', debut: iso('20', '14:00'), fin: iso('20', '14:30'), visio: 'https://meet.google.com/a' },
    { id: 'a1', titre: 'Démo client', debut: iso('22', '11:00'), fin: iso('22', '11:30'), description: 'Zoom : https://zoom.us/j/1', invites: [{ email: 'claire@lilas.fr', nom: 'Claire Dubois' }] },
    { id: 'a2', titre: 'Devis terrasse', debut: iso('28', '09:00'), fin: iso('28', '10:00'), lieu: '12 rue des Lilas' },
    { id: 'en-cours', titre: 'Point hebdo', debut: iso('22', '09:30'), fin: iso('22', '10:15'), visio: 'https://teams.microsoft.com/l/x' },
    { id: 'jour', titre: 'Congés', debut: '2026-12-24', fin: '2026-12-25', journee: true },
    { id: 'refus', titre: 'Refusée', debut: iso('23', '09:00'), fin: iso('23', '10:00'), reponse: 'declined' },
    { id: 'cockpit', titre: 'Du cockpit', debut: iso('23', '11:00'), fin: iso('23', '12:00'), cockpit: 'jardin' },
  ];
  const a = listerReunions(liste, { maintenant });
  assert.deepEqual(a.reunions.map((r) => r.id), ['en-cours', 'a1', 'a2'], 'à venir : la plus proche d\'abord, celle en cours comprise');
  assert.deepEqual(a.compte, { avenir: 3, passees: 2, a_renseigner: 2 });
  assert.deepEqual(a.compte_filtre, { toutes: 3, visio: 2, 'sur-place': 1 });
  assert.equal(a.reunions[1].visio.outil, 'Zoom');
  assert.equal(a.reunions[1].description, 'Zoom : https://zoom.us/j/1');
  const p = listerReunions(liste, { quand: 'passees', maintenant });
  assert.deepEqual(p.reunions.map((r) => r.id), ['p2', 'p1'], 'passées : la plus récente d\'abord');
  assert.deepEqual(listerReunions(liste, { maintenant, filtre: 'visio' }).reunions.map((r) => r.id), ['en-cours', 'a1']);
  assert.deepEqual(listerReunions(liste, { maintenant, filtre: 'sur-place' }).reunions.map((r) => r.id), ['a2']);
  assert.deepEqual(listerReunions(liste, { maintenant, filtre: 'nimporte' }).reunions.length, 3, 'un filtre inconnu = toutes');
  assert.deepEqual(listerReunions(liste, { maintenant, recherche: 'claire' }).reunions.map((r) => r.id), ['a1'], 'on trouve par invité');
  assert.deepEqual(listerReunions(liste, { maintenant, recherche: 'lilas devis' }).reunions.map((r) => r.id), ['a2'], 'tous les mots doivent y être');
  assert.deepEqual(listerReunions(liste, { maintenant, recherche: 'claire', filtre: 'sur-place' }).compte_filtre, { toutes: 1, visio: 1, 'sur-place': 0 });
  assert.deepEqual(listerReunions([], { maintenant }).reunions, []);
});
