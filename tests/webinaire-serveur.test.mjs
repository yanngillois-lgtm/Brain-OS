// Le serveur de webinaire (pack Webinaire) : inscription, salle, régie, sondage, offre, séances automatisées, rappels.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'wbn-'));
process.env.BRAIN_WEBINAIRE_DONNEES = dossier;
const d = await import('../plugins/brain/moteur/webinaire/donnees.mjs');
const { demarrer, tourDesRappels } = await import('../plugins/brain/moteur/webinaire/serveur.mjs');
const { rangerCle, mailRappel } = await import('../plugins/brain/moteur/webinaire/courrier.mjs');

const cle = d.creerCle();
const serveur = await demarrer({ port: 0, rappels: false });
const base = `http://127.0.0.1:${serveur.address().port}`;
test.after(() => { serveur.close(); fs.rmSync(dossier, { recursive: true, force: true }); });

async function appel(chemin, { corps, jeton, admin } = {}) {
  const r = await fetch(base + chemin, { method: corps ? 'POST' : 'GET', headers: { ...(corps ? { 'content-type': 'application/json' } : {}), ...(jeton ? { 'x-jeton': jeton } : {}), ...(admin ? { 'x-cle-webinaire': admin } : {}) }, body: corps ? JSON.stringify(corps) : undefined });
  return { statut: r.status, entetes: r.headers, ...(await r.json().catch(() => ({}))) };
}
const demain = new Date(Date.now() + 864e5).toISOString();

test('la régie est fermée sans la clé, et les pages publiques ont leurs protections', async () => {
  assert.equal((await appel('/api/admin/etat')).statut, 401);
  assert.equal((await appel('/api/admin/etat', { admin: 'wbn_fausse-cle-fausse-cle-fausse' })).statut, 401);
  const e = await appel('/api/admin/etat', { admin: cle });
  assert.equal(e.statut, 200); assert.deepEqual(e.webinaires, []);
  assert.ok(!fs.readFileSync(path.join(dossier, 'cle.json'), 'utf8').includes(cle), 'la clé n\'est gardée qu\'en empreinte');
  const page = await fetch(`${base}/w/essai`);
  assert.equal(page.status, 200); assert.match(page.headers.get('content-security-policy'), /frame-src https:\/\/www\.youtube-nocookie\.com/);
  assert.equal((await appel('/api/w/inconnu')).statut, 404);
});

test('un webinaire en direct : inscription, salle d\'attente, direct, chat, sondage, offre, replay et bilan', async () => {
  const refus = await appel('/api/admin/webinaires', { admin: cle, corps: { titre: 'Sans date' } });
  assert.equal(refus.statut, 400);
  const mauvais = await appel('/api/admin/webinaires', { admin: cle, corps: { titre: 'Lien', debut: demain, offre: { url: 'javascript:alert(1)' } } });
  assert.equal(mauvais.statut, 400);
  const cree = await appel('/api/admin/webinaires', { admin: cle, corps: { titre: 'Créer son jardin', debut: demain, duree_min: 60, animateur: 'Camille', video: 'https://www.youtube.com/watch?v=abcdefghijk', montrer_presents: true,
    offre: { titre: 'Le plan complet', bouton: 'Je le veux', url: 'https://exemple.fr/offre' } } });
  assert.equal(cree.statut, 200); const slug = cree.webinaire.slug; assert.equal(slug, 'creer-son-jardin'); assert.equal(cree.webinaire.video, 'abcdefghijk');
  d.reglerServeur({ mots_bannis: ['arnaque'] });

  const pub = await appel(`/api/w/${slug}`);
  assert.equal(pub.webinaire.titre, 'Créer son jardin'); assert.equal(pub.webinaire.offre, undefined, 'l\'offre ne se voit pas avant son heure');
  assert.equal((await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Léa', email: 'lea@exemple.fr' } })).statut, 400, 'sans accord, pas d\'inscription');
  assert.equal((await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Léa', email: 'pas-un-mail', accord: true } })).statut, 400);
  assert.equal((await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Robot', email: 'robot@exemple.fr', accord: true, site: 'http://spam' } })).jeton, '', 'le champ piège écarte les robots');
  const lea = await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Léa', email: 'Lea@Exemple.fr', accord: true } });
  const paul = await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Paul', email: 'paul@exemple.fr', accord: true } });
  assert.ok(lea.jeton && paul.jeton && lea.jeton !== paul.jeton);
  assert.equal((await appel(`/api/w/${slug}/inscription`, { corps: { prenom: 'Léa', email: 'lea@exemple.fr', accord: true } })).jeton, lea.jeton, 'une même adresse garde son lien');

  assert.equal((await appel(`/api/w/${slug}/salle`)).statut, 401);
  let salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.equal(salle.phase, 'avant'); assert.equal(salle.video, '', 'la vidéo n\'est pas donnée avant le direct');
  assert.equal((await appel(`/api/w/${slug}/message`, { jeton: lea.jeton, corps: { texte: 'coucou' } })).statut, 409);

  const regie = (commande, plus = {}) => appel(`/api/admin/webinaires/${slug}/regie`, { admin: cle, corps: { commande, ...plus } });
  assert.equal((await regie('demarrer')).etat.phase, 'direct');
  salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.equal(salle.phase, 'direct'); assert.equal(salle.video, 'abcdefghijk'); assert.equal(salle.offre, null); assert.equal(salle.presents, 1);

  assert.equal((await appel(`/api/w/${slug}/message`, { jeton: lea.jeton, corps: { texte: 'Bonjour <b>tous</b>' } })).statut, 200);
  assert.equal((await appel(`/api/w/${slug}/message`, { jeton: lea.jeton, corps: { texte: 'trop vite' } })).statut, 429);
  assert.equal((await appel(`/api/w/${slug}/message`, { jeton: paul.jeton, corps: { texte: 'c\'est une ARNAQUE' } })).statut, 422);
  await regie('message', { texte: 'Bienvenue à tous' });
  salle = await appel(`/api/w/${slug}/salle`, { jeton: paul.jeton });
  assert.deepEqual(salle.messages.map((m) => [m.de, m.texte, m.animateur]), [['Léa', 'Bonjour <b>tous</b>', false], ['Camille', 'Bienvenue à tous', true]]);
  assert.equal(salle.messages[0].inscrit, undefined, 'le public ne reçoit pas l\'identifiant des inscrits');

  await regie('masquer', { message: salle.messages[0].id });
  salle = await appel(`/api/w/${slug}/salle`, { jeton: paul.jeton });
  assert.equal(salle.messages.length, 1); assert.deepEqual(salle.masques, [1]);

  assert.equal((await regie('sondage', { question: 'Ton jardin ?', choix: ['Petit'] })).statut, 400);
  await regie('sondage', { question: 'Ton jardin ?', choix: ['Petit', 'Grand'] });
  salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.equal(salle.sondage.resultats, null, 'les résultats se voient après avoir voté');
  await appel(`/api/w/${slug}/vote`, { jeton: lea.jeton, corps: { sondage: salle.sondage.id, choix: 1 } });
  await appel(`/api/w/${slug}/vote`, { jeton: paul.jeton, corps: { sondage: salle.sondage.id, choix: 1 } });
  await appel(`/api/w/${slug}/vote`, { jeton: paul.jeton, corps: { sondage: salle.sondage.id, choix: 0 } });
  salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.deepEqual(salle.sondage.resultats, [1, 1]); assert.equal(salle.sondage.mon_vote, 1);

  assert.equal((await appel(`/api/w/${slug}/clic`, { jeton: lea.jeton, corps: {} })).statut, 409, 'pas de lien d\'offre tant qu\'elle n\'est pas montrée');
  await regie('offre', { visible: true });
  salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.deepEqual(salle.offre, { titre: 'Le plan complet', texte: '', bouton: 'Je le veux' });
  assert.equal((await appel(`/api/w/${slug}/clic`, { jeton: lea.jeton, corps: {} })).url, 'https://exemple.fr/offre');

  await regie('bannir', { inscrit: (await appel(`/api/admin/webinaires/${slug}/inscrits`, { admin: cle })).inscrits.find((i) => i.prenom === 'Paul').id });
  assert.equal((await appel(`/api/w/${slug}/message`, { jeton: paul.jeton, corps: { texte: 'encore moi' } })).statut, 403);

  await regie('terminer');
  salle = await appel(`/api/w/${slug}/salle`, { jeton: lea.jeton });
  assert.equal(salle.phase, 'termine'); assert.equal(salle.replay, true); assert.equal(salle.video, 'abcdefghijk'); assert.equal(salle.offre, null);

  const fin = await appel(`/api/admin/webinaires/${slug}/inscrits`, { admin: cle });
  assert.deepEqual(fin.bilan, { inscrits: 2, presents: 2, taux_presence: 100, minutes_moyennes: 0, clics_offre: 1, taux_clic: 50, messages: 1 });
  const ficheLea = fin.inscrits.find((i) => i.email === 'lea@exemple.fr');
  assert.equal(ficheLea.clics, 1); assert.equal(ficheLea.votes, 1); assert.ok(ficheLea.score >= 30); assert.equal(ficheLea.jeton, undefined, 'la régie ne reçoit pas les liens personnels');

  assert.equal((await appel(`/api/admin/webinaires/${slug}/effacer`, { admin: cle, corps: {} })).statut, 400, 'on archive avant d\'effacer');
  await appel(`/api/admin/webinaires/${slug}/archiver`, { admin: cle, corps: {} });
  assert.equal((await appel(`/api/w/${slug}`)).statut, 404);
  assert.equal((await appel(`/api/admin/webinaires/${slug}/effacer`, { admin: cle, corps: {} })).inscrits, 2);
});

test('la présence se compte passage après passage', () => {
  const w = d.creerWebinaire({ titre: 'Présence', debut: demain, duree_min: 10, video: 'abcdefghijk' });
  const i = d.inscrire(w.slug, { prenom: 'Zoé', email: 'zoe@exemple.fr', accord: true });
  const t0 = new Date('2026-12-10T10:00:00Z');
  for (let k = 0; k <= 75; k += 1) d.noterPresence(w.slug, i, new Date(t0.getTime() + k * 4000));
  d.noterPresence(w.slug, i, new Date(t0.getTime() + 3600000)); // un retour une heure après n'ajoute pas une heure
  assert.equal(i.secondes, 300);
  const f = d.fichesInscrits(w.slug)[0]; assert.equal(f.minutes, 5); assert.equal(f.part_vue, 50); assert.equal(f.score, 30);
  assert.equal(d.presents(w.slug, '', new Date(t0.getTime() + 3600000 + 5000)), 1);
  assert.equal(d.presents(w.slug, '', new Date(t0.getTime() + 3600000 + 60000)), 0);
});

test('un webinaire automatisé se déroule à l\'horloge de la séance choisie', () => {
  assert.throws(() => d.creerWebinaire({ titre: 'Auto', mode: 'automatise', video: 'abcdefghijk', seances: { heures: [] } }), /heure de séance/);
  assert.throws(() => d.creerWebinaire({ titre: 'Auto', mode: 'automatise', seances: { heures: ['20:00'] } }), /vidéo YouTube/);
  const w = d.creerWebinaire({ titre: 'Auto', mode: 'automatise', video: 'https://youtu.be/abcdefghijk', duree_min: 30, fuseau: 'Europe/Paris', seances: { jours: [], heures: ['20:00', '12:30'] }, offre: { url: 'https://exemple.fr/o', minute: 10 }, rappels: { confirmation: true, heure: true, replay: true } });
  const midi = new Date('2026-12-10T11:00:00Z'); // 12 h à Paris, en hiver
  const seances = d.prochainesSeances(w, midi, 3);
  assert.deepEqual(seances, ['2026-12-10T11:30:00.000Z', '2026-12-10T19:00:00.000Z', '2026-12-11T11:30:00.000Z']);
  assert.deepEqual(d.prochainesSeances({ ...w, fuseau: 'Europe/Paris' }, new Date('2026-07-01T00:00:00Z'), 1), ['2026-07-01T10:30:00.000Z'], 'l\'heure d\'été est respectée');
  const i = d.inscrire(w.slug, { prenom: 'Max', email: 'max@exemple.fr', accord: true, seance: seances[1] }, midi);
  assert.equal(i.seance, seances[1]);
  const debut = new Date(seances[1]).getTime();
  assert.equal(d.situation(w, i, new Date(debut - 60000)).phase, 'avant');
  assert.deepEqual(d.situation(w, i, new Date(debut + 5 * 60000)), { phase: 'direct', debut: seances[1], position: 300, offre: false });
  assert.equal(d.situation(w, i, new Date(debut + 12 * 60000)).offre, true, 'l\'offre s\'ouvre à la minute prévue');
  assert.equal(d.situation(w, i, new Date(debut + 31 * 60000)).phase, 'termine');
  assert.throws(() => d.regie(w.slug, 'demarrer'), /se déroule tout seul/);

  // Les rappels : chacun une seule fois, au bon moment, et plus rien après une désinscription.
  assert.deepEqual(d.rappelsDus(midi).map((r) => r.quoi), ['confirmation']);
  assert.deepEqual(d.rappelsDus(midi), []);
  assert.deepEqual(d.rappelsDus(new Date(debut - 50 * 60000)).map((r) => r.quoi), ['heure']);
  assert.deepEqual(d.rappelsDus(new Date(debut + 20 * 60000)), []);
  const lea = d.inscrire(w.slug, { prenom: 'Léa', email: 'lea@exemple.fr', accord: true, seance: seances[1] }, midi);
  d.desinscrire(w.slug, lea.jeton);
  assert.deepEqual(d.rappelsDus(new Date(debut + 90 * 60000)).map((r) => [r.inscrit.prenom, r.quoi]), [['Max', 'replay']]);
  const mail = mailRappel(w, i, 'heure', 'https://webinaire.exemple.fr');
  assert.match(mail.texte, new RegExp(`https://webinaire\\.exemple\\.fr/w/auto/salle#${i.jeton}`)); assert.match(mail.texte, /desinscription#/); assert.match(mail.texte, /jeudi 10 décembre/);
});

test('les mails partent par le service d\'envoi, et un refus laisse le rappel à refaire', async () => {
  const recus = []; let refuser = true;
  const faux = http.createServer((req, res) => { let b = ''; req.on('data', (m) => { b += m; }); req.on('end', () => { if (refuser) { res.writeHead(401); return res.end('{}'); } recus.push({ cle: req.headers['api-key'], ...JSON.parse(b) }); res.writeHead(201, { 'content-type': 'application/json' }); res.end('{"messageId":"1"}'); }); });
  await new Promise((ok) => faux.listen(0, '127.0.0.1', ok));
  process.env.BRAIN_WEBINAIRE_BREVO = `http://127.0.0.1:${faux.address().port}/v3/smtp/email`;
  try {
    const w = d.creerWebinaire({ titre: 'Mails', debut: demain, video: 'abcdefghijk', rappels: { confirmation: true } });
    d.inscrire(w.slug, { prenom: 'Ana', email: 'ana@exemple.fr', accord: true });
    assert.deepEqual(await tourDesRappels(), { envoyes: 0 }, 'sans service d\'envoi réglé, rien ne part et rien n\'est noté');
    rangerCle('brevo', 'cle-d-essai-0123456789');
    d.reglerServeur({ adresse: 'https://webinaire.exemple.fr', expediteur_nom: 'Camille', expediteur_mail: 'camille@exemple.fr' });
    assert.deepEqual(await tourDesRappels(), { envoyes: 0 }); assert.equal(recus.length, 0);
    refuser = false;
    assert.deepEqual(await tourDesRappels(), { envoyes: 1 });
    assert.equal(recus[0].cle, 'cle-d-essai-0123456789'); assert.deepEqual(recus[0].to, [{ email: 'ana@exemple.fr', name: 'Ana' }]); assert.deepEqual(recus[0].sender, { name: 'Camille', email: 'camille@exemple.fr' });
    assert.match(recus[0].subject, /Ton inscription : Mails/);
    assert.deepEqual(await tourDesRappels(), { envoyes: 0 }, 'un mail ne part qu\'une fois');
    const etat = await appel('/api/admin/etat', { admin: cle });
    assert.deepEqual(etat.courrier, { pret: true, service: 'Brevo' }); assert.equal(JSON.stringify(etat).includes('cle-d-essai'), false, 'la clé d\'envoi ne sort jamais du serveur');
  } finally { faux.close(); delete process.env.BRAIN_WEBINAIRE_BREVO; }
});

test('les données survivent à un redémarrage', () => {
  const avant = d.listerWebinaires().length; assert.ok(avant >= 3);
  d.oublier();
  assert.equal(d.listerWebinaires().length, avant);
  assert.equal(d.fichesInscrits('presence')[0].email, 'zoe@exemple.fr');
});
