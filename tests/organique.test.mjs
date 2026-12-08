// Tests de l'Organique (Croissance, lot 3) : comptes reliés, publication programmée sans doublon, mesures, concurrents.
// Lancer : node --test tests/   — tout se passe contre un FAUX serveur qui parle comme l'API d'Instagram : aucun appel
// ne sort de la machine, aucun vrai compte n'est touché.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-organique-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;

// ---------- Le faux Instagram ----------
const JETON_A = `IGAA${'a'.repeat(60)}`; const JETON_B = `IGAA${'b'.repeat(60)}`; const JETON_A2 = `IGAA${'c'.repeat(60)}`; const JETON_MORT = `IGAA${'d'.repeat(60)}`;
const faux = {
  profils: { [JETON_A]: { user_id: '1001', username: 'alpha.conseil', account_type: 'Business', followers_count: 1200, media_count: 40 }, [JETON_B]: { user_id: '2002', username: 'beta.jardin', account_type: 'Media_Creator', followers_count: 300, media_count: 5 }, [JETON_A2]: { user_id: '1003', username: 'alpha.bis', account_type: 'Business', followers_count: 10, media_count: 0 } },
  conteneurs: {}, medias: {}, publications: 0, envois: [], couper: false, attente: 0, expire: new Set(), prolonges: 0, appels: [],
};
const serveur = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://faux'); const morceaux = [];
  req.on('data', (d) => morceaux.push(d));
  req.on('end', () => {
    const corps = Buffer.concat(morceaux);
    const formulaire = req.method === 'POST' && !url.pathname.startsWith('/ig-api-upload/') ? new URLSearchParams(corps.toString('utf8')) : new URLSearchParams();
    const jeton = url.searchParams.get('access_token') || formulaire.get('access_token') || String(req.headers.authorization || '').replace(/^OAuth /, '');
    const dire = (statut, j) => { res.writeHead(statut, { 'content-type': 'application/json' }); res.end(JSON.stringify(j)); };
    faux.appels.push(`${req.method} ${url.pathname}`);
    const profil = faux.profils[jeton];
    if (!profil || faux.expire.has(jeton)) return dire(400, { error: { message: 'Error validating access token: Session has expired', type: 'OAuthException', code: 190, fbtrace_id: 'x' } });
    const p = url.pathname;
    if (p === '/v27.0/me') return dire(200, { data: [profil] });
    if (p === '/refresh_access_token') { faux.prolonges += 1; return dire(200, { access_token: jeton, token_type: 'bearer', expires_in: 5183944 }); }
    let m;
    if (req.method === 'POST' && (m = /^\/v27\.0\/(\d+)\/media$/.exec(p))) {
      if (m[1] !== profil.user_id) return dire(400, { error: { message: 'Unsupported post request', code: 100 } });
      const id = `c${Object.keys(faux.conteneurs).length + 1}`;
      faux.conteneurs[id] = { compte: profil.user_id, legende: formulaire.get('caption'), type: formulaire.get('media_type'), mode: formulaire.get('upload_type'), etat: 'IN_PROGRESS', octets: 0, attente: faux.attente };
      return dire(200, { id, uri: `https://rupload.facebook.com/ig-api-upload/v27.0/${id}` });
    }
    if (req.method === 'POST' && (m = /^\/ig-api-upload\/v27\.0\/(c\d+)$/.exec(p))) {
      const c = faux.conteneurs[m[1]];
      if (!c || Number(req.headers.file_size) !== corps.length || req.headers.offset !== '0') return dire(400, { debug_info: { retriable: false, type: 'ProcessingFailedError', message: 'bad upload' } });
      c.octets = corps.length; faux.envois.push(m[1]);
      return dire(200, { success: true, message: 'Upload successful.' });
    }
    if (req.method === 'GET' && (m = /^\/v27\.0\/(c\d+)$/.exec(p))) {
      const c = faux.conteneurs[m[1]];
      if (c.etat === 'IN_PROGRESS' && c.octets) { if (c.attente > 0) c.attente -= 1; else c.etat = 'FINISHED'; }
      return dire(200, { status_code: c.etat, id: m[1] });
    }
    if (req.method === 'POST' && (m = /^\/v27\.0\/(\d+)\/media_publish$/.exec(p))) {
      const c = faux.conteneurs[formulaire.get('creation_id')];
      if (!c || c.etat !== 'FINISHED') return dire(400, { error: { message: 'The media is not ready for publishing', code: 9007, error_subcode: 2207027 } });
      c.etat = 'PUBLISHED'; faux.publications += 1;
      const id = `m${Object.keys(faux.medias).length + 1}`;
      faux.medias[id] = { id, compte: c.compte, permalink: `https://www.instagram.com/reel/${id}/`, timestamp: new Date().toISOString(), legende: c.legende };
      // AC-10 : la plateforme a publié, mais la réponse n'arrive jamais.
      if (faux.couper) { faux.couper = false; return req.socket.destroy(); }
      return dire(200, { id });
    }
    if (req.method === 'GET' && (m = /^\/v27\.0\/(\d+)\/media$/.exec(p))) return dire(200, { data: Object.values(faux.medias).filter((x) => x.compte === m[1]).map(({ id, permalink, timestamp }) => ({ id, permalink, timestamp })) });
    if (req.method === 'GET' && (m = /^\/v27\.0\/(m\d+)\/insights$/.exec(p))) {
      const media = faux.medias[m[1]];
      if (!media || media.compte !== profil.user_id) return dire(400, { error: { message: 'Object does not exist or missing permissions', code: 100 } });
      const n = Number(m[1].slice(1));
      return dire(200, { data: [{ name: 'views', period: 'lifetime', values: [{ value: n * 1000 }] }, { name: 'reach', period: 'lifetime', values: [{ value: n * 800 }] }, { name: 'saved', total_value: { value: n * 7 } }, { name: 'shares', values: [{ value: n * 3 }] }, { name: 'reposts', values: [{ value: 1 }] }] });
    }
    if (req.method === 'GET' && (m = /^\/v27\.0\/(m\d+)$/.exec(p))) return dire(200, { permalink: faux.medias[m[1]].permalink, id: m[1] });
    return dire(404, { error: { message: 'inconnu', code: 100 } });
  });
});
await new Promise((ok) => { serveur.listen(0, '127.0.0.1', ok); });
process.env.BRAIN_OS_INSTAGRAM_API = `http://127.0.0.1:${serveur.address().port}`;
process.env.BRAIN_OS_INSTAGRAM_ENVOI = process.env.BRAIN_OS_INSTAGRAM_API;
test.after(() => { serveur.close(); serveur.closeAllConnections?.(); fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Test', assistant: 'Jarvis' });
for (const nom of ['Alpha Conseil', 'Beta Jardin']) { try { creerDomaine(BRAIN, { nom, resume: `Entreprise ${nom}` }, { silencieux: true }); } catch { /* déjà là */ } }
const A = 'entreprise-alpha-conseil'; const B = 'entreprise-beta-jardin';
const st = await charger('croissance/stockage.mjs');
const ca = await charger('croissance/campagnes.mjs');
const se = await charger('croissance/semaine.mjs');
const co = await charger('croissance/comptes.mjs');
const pu = await charger('croissance/publication.mjs');
const ms = await charger('croissance/mesures.mjs');
const cc = await charger('croissance/concurrents.mjs');
const me = await charger('croissance/medias.mjs');
const donnees = await charger('donnees.mjs');
const { ErreurBrain } = await charger('base.mjs');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);
const refuseAsync = (p, motif) => assert.rejects(p, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)));

/** Un contenu approuvé, avec sa vidéo (un faux fichier : c'est le faux Instagram qui le reçoit). */
function contenuApprouve(entreprise, titre, { format = 'reel', droits = 'a-moi' } = {}) {
  const { declinaisons: [d] } = ca.creerCampagne(BRAIN, entreprise, { titre, formats: [format] });
  ca.ecrireScript(BRAIN, entreprise, d.id, { script: `Script de ${titre}` });
  ca.valider(BRAIN, entreprise, { objet: d.id, type: 'script' });
  const fichier = me.nouveauChemin(BRAIN, entreprise, { nom: titre, ext: '.mp4', origine: 'rendu' });
  fs.writeFileSync(fichier, Buffer.alloc(4096, titre.length));
  const rel = path.relative(BRAIN, fichier).split(path.sep).join('/');
  st.ajouterLigne(BRAIN, entreprise, 'medias', { fichier: rel, nom: titre, type: 'video', poids: 4096, duree: 20, largeur: 1080, hauteur: 1920, origine: 'rendu', droits });
  st.modifierLigne(BRAIN, entreprise, 'declinaisons', d.id, { fichiers: [rel], statut: 'revue' });
  ca.valider(BRAIN, entreprise, { objet: d.id, type: 'revue' });
  return { id: d.id, fichier };
}
const pub = (entreprise, id) => st.trouverLigne(BRAIN, entreprise, 'publications', id);
const dec = (entreprise, id) => st.trouverLigne(BRAIN, entreprise, 'declinaisons', id);
const rapide = { options: { pause: 5, patience: 6 } };

test('comptes : le jeton est vérifié, gardé hors du Brain, et un compte n\'appartient qu\'à une entreprise', async () => {
  await refuseAsync(co.relier(BRAIN, A, 'instagram', 'trop court'), /ne ressemble pas/);
  await refuseAsync(co.relier(BRAIN, A, 'instagram', JETON_MORT), /Relie de nouveau/);
  await refuseAsync(co.relier(BRAIN, A, 'youtube', JETON_A), /pas encore relié/);
  await refuseAsync(co.relier(BRAIN, 'entreprise-fantome', 'instagram', JETON_A), /n'existe pas/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { await refuseAsync(co.relier(BRAIN, A, 'instagram', JETON_A), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  const c = await co.relier(BRAIN, A, 'instagram', JETON_A);
  assert.equal(c.compte, 'alpha.conseil'); assert.equal(c.abonnes, 1200); assert.equal(c.etat, 'relie'); assert.ok(c.capacites.publier.includes('reel'));
  assert.ok(!JSON.stringify(c).includes(JETON_A) && !JSON.stringify(co.listerComptes(BRAIN, A)).includes(JETON_A), 'le jeton ne sort pas du moteur');
  await refuseAsync(co.relier(BRAIN, B, 'instagram', JETON_A), /déjà relié à une autre entreprise/);
  await co.relier(BRAIN, B, 'instagram', JETON_B);
  assert.deepEqual(co.listerComptes(BRAIN, B).map((x) => x.compte), ['beta.jardin']);
  // Rien du jeton dans le Brain (ni fichier, ni journal).
  const lire = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lire(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of lire(BRAIN)) assert.ok(!fs.readFileSync(f).includes(JETON_A.slice(0, 30)), `jeton trouvé dans ${f}`);
  assert.ok(co.catalogue().some((x) => x.id === 'instagram' && x.pret && x.etapes.length >= 4) && co.catalogue().some((x) => x.id === 'tiktok' && !x.pret));
});

test('AC-09 : un contenu approuvé se programme, part à l\'heure, et tout est tracé jusqu\'au lien public', async () => {
  const { id, fichier } = contenuApprouve(A, 'Trois erreurs');
  const brouillon = ca.creerCampagne(BRAIN, A, { titre: 'Pas prêt', formats: ['reel'] }).declinaisons[0];
  refuse(() => pu.programmer(BRAIN, A, brouillon.id, { maintenant: true, legende: 'x' }), /approuvé/);
  refuse(() => pu.programmer(BRAIN, A, id, { maintenant: true }), /légende/);
  refuse(() => pu.programmer(BRAIN, A, id, { date: '2020-01-01', heure: '10:00', legende: 'x' }), /déjà passée/);
  refuse(() => pu.programmer(BRAIN, A, id, { date: 'demain', heure: '10:00', legende: 'x' }), /jour/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'x' }), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  const demain = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE');
  const p = pu.programmer(BRAIN, A, id, { date: demain, heure: '18:00', legende: 'Les 3 erreurs à éviter #conseil' });
  assert.equal(p.envoi, 'programmee'); assert.equal(dec(A, id).statut, 'programme'); assert.match(p.empreinte, /^sha256:/);
  assert.equal(pu.dues(BRAIN).length, 0, 'pas encore l\'heure');
  assert.equal(pu.dues(BRAIN, { maintenant: Date.now() + 3 * 86400000 }).length, 1);
  refuse(() => se.planifier(BRAIN, A, id, { date: demain, heure: '09:00' }), /annule d'abord/);
  refuse(() => se.retirerDuPlan(BRAIN, A, p.id), /Annule d'abord/);
  assert.equal(se.semaine(BRAIN, A, { du: demain }).jours.flatMap((j) => j.contenus).find((c) => c.id === id).envoi, 'programmee');
  // Annuler puis reprogrammer : toujours une seule ligne.
  assert.equal(pu.annulerProgrammation(BRAIN, A, p.id).envoi, ''); assert.equal(dec(A, id).statut, 'approuve');
  faux.attente = 2; // Instagram met un moment à préparer la vidéo
  const p2 = pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'Les 3 erreurs à éviter #conseil' });
  faux.attente = 0;
  assert.equal(p2.id, p.id); assert.equal(st.lireLignes(BRAIN, A, 'publications').filter((x) => x.declinaison === id).length, 1);
  const avant = faux.publications;
  const r = await pu.publier(BRAIN, A, p2.id, rapide);
  assert.equal(r.publie, true); assert.match(r.lien, /instagram\.com\/reel\//);
  const fait = pub(A, p2.id);
  assert.equal(fait.envoi, 'publiee'); assert.equal(fait.compte, 'alpha.conseil'); assert.ok(fait.externe && fait.publie_le);
  assert.equal(dec(A, id).statut, 'publie'); assert.equal(faux.publications, avant + 1);
  const conteneur = faux.conteneurs[fait.etapes.conteneur];
  assert.equal(conteneur.octets, fs.statSync(fichier).size, 'le fichier entier est arrivé'); assert.equal(conteneur.legende, 'Les 3 erreurs à éviter #conseil');
  assert.equal(conteneur.type, 'REELS'); assert.equal(conteneur.compte, '1001');
  assert.deepEqual(await pu.publier(BRAIN, A, p2.id, rapide), { publie: true, deja: true, lien: fait.lien });
  assert.equal(faux.publications, avant + 1, 'rappeler ne republie pas');
  refuse(() => pu.annulerProgrammation(BRAIN, A, p2.id), /déjà publié/);
  assert.equal(ca.tracer(BRAIN, A, p2.id).campagne.titre, 'Trois erreurs');
  assert.match(fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/notifications.md'), 'utf8'), /Contenu publié/);
});

test('AC-10 : la réponse se perd après la publication — la reprise retrouve le contenu et n\'en crée pas un second', async () => {
  const { id } = contenuApprouve(A, 'Réponse perdue');
  const p = pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'Une seule fois' });
  const avant = faux.publications; const envoisAvant = faux.envois.length;
  faux.couper = true;
  await refuseAsync(pu.publier(BRAIN, A, p.id, rapide), /ne répond pas|coupé/);
  assert.equal(faux.publications, avant + 1, 'Instagram a bien publié');
  assert.equal(pub(A, p.id).envoi, 'en-cours'); assert.equal(dec(A, id).statut, 'programme'); assert.ok(pub(A, p.id).etapes.conteneur);
  assert.equal(pu.dues(BRAIN).filter((x) => x.publication === p.id).length, 1, 'il reste à reprendre');
  const r = await pu.publier(BRAIN, A, p.id, rapide);
  assert.equal(r.publie, true); assert.equal(faux.publications, avant + 1, 'aucune seconde publication'); assert.equal(faux.envois.length, envoisAvant + 1, 'la vidéo n\'est pas renvoyée');
  assert.match(pub(A, p.id).lien, /instagram\.com\/reel\//); assert.equal(pub(A, p.id).essais, 2); assert.equal(dec(A, id).statut, 'publie');
});

test('ce qui part est ce qui a été approuvé : fichier changé, droits à vérifier, format non pris en charge', async () => {
  const { id, fichier } = contenuApprouve(A, 'Fichier retouché');
  const p = pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'Version approuvée' });
  fs.appendFileSync(fichier, 'x');
  const avant = faux.appels.length;
  const r = await pu.publier(BRAIN, A, p.id, rapide);
  assert.equal(r.echec, true); assert.match(r.erreur, /a changé depuis/); assert.equal(faux.appels.length, avant, 'rien n\'est parti');
  assert.equal(pub(A, p.id).envoi, 'echec'); assert.equal(dec(A, id).statut, 'echec-publication');
  assert.match(fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/notifications.md'), 'utf8'), /Publication non partie/);
  refuse(() => pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'x' }), /relu et approuvé/);
  const douteux = contenuApprouve(A, 'Vidéo d\'un tiers', { droits: 'a-verifier' });
  refuse(() => pu.programmer(BRAIN, A, douteux.id, { maintenant: true, legende: 'x' }), /droits/i);
  const carrousel = contenuApprouve(A, 'Un carrousel', { format: 'carrousel' });
  refuse(() => pu.programmer(BRAIN, A, carrousel.id, { maintenant: true, legende: 'x' }), /seulement les reels/);
  const tiktok = contenuApprouve(A, 'Un tiktok', { format: 'tiktok' });
  refuse(() => pu.programmer(BRAIN, A, tiktok.id, { maintenant: true, legende: 'x' }), /TikTok n'est pas encore relié/);
  refuse(() => pu.programmer(BRAIN, A, contenuApprouve(A, 'Trop long').id, { maintenant: true, legende: 'x'.repeat(2300) }), /2 200/);
});

test('un accès expiré arrête tout de suite, marque le compte « à relier » et prévient', async () => {
  const { id } = contenuApprouve(B, 'Chez Beta');
  const p = pu.programmer(BRAIN, B, id, { maintenant: true, legende: 'Jardin' });
  faux.expire.add(JETON_B);
  const r = await pu.publier(BRAIN, B, p.id, rapide);
  assert.equal(r.echec, true); assert.match(r.erreur, /Relie de nouveau/); assert.equal(pub(B, p.id).essais, 1, 'pas d\'acharnement');
  assert.equal(co.listerComptes(BRAIN, B)[0].etat, 'a-reconnecter');
  refuse(() => pu.programmer(BRAIN, B, id, { maintenant: true, legende: 'Jardin' }), /à relier de nouveau/);
  faux.expire.delete(JETON_B);
  assert.equal((await co.relier(BRAIN, B, 'instagram', JETON_B)).etat, 'relie');
  const p2 = pu.programmer(BRAIN, B, id, { maintenant: true, legende: 'Jardin' });
  assert.equal(p2.id, p.id);
  assert.equal((await pu.publier(BRAIN, B, p2.id, rapide)).publie, true);
  assert.equal(faux.medias[pub(B, p2.id).externe].compte, '2002', 'publié sur le compte de Beta, pas sur celui d\'Alpha');
});

test('AC-11 : les mesures vont au bon compte et au bon contenu ; rien ne se croise entre deux entreprises', async () => {
  const a = await ms.collecter(BRAIN, A); const b = await ms.collecter(BRAIN, B);
  assert.equal(a.contenus, 2); assert.equal(b.contenus, 1); assert.deepEqual(a.erreurs, []);
  const bilanA = ms.bilan(BRAIN, A); const bilanB = ms.bilan(BRAIN, B);
  assert.deepEqual(bilanA.contenus.map((c) => c.titre).sort(), ['Réponse perdue', 'Trois erreurs']);
  assert.deepEqual(bilanB.contenus.map((c) => c.titre), ['Chez Beta']);
  for (const c of bilanA.contenus) { const n = Number(pub(A, c.publication).externe.slice(1)); assert.equal(c.valeurs.vues, n * 1000); assert.equal(c.valeurs.enregistrements, n * 7); assert.equal(c.compte, 'alpha.conseil'); assert.ok(!('jaime' in c.valeurs), 'une mesure absente reste absente'); }
  assert.equal(bilanA.fiable, false); assert.equal(bilanA.contenus[0].ecart, null, 'pas d\'écart sur deux contenus');
  assert.equal(bilanA.audience.instagram.abonnes, 1200); assert.equal(bilanB.audience.instagram.abonnes, 300);
  assert.equal(st.lireLignes(BRAIN, B, 'mesures').filter((m) => m.publication).length, 1);
  // Relevé deux fois le même jour : pas de doublon.
  await ms.collecter(BRAIN, A);
  assert.equal(st.lireLignes(BRAIN, A, 'mesures').filter((m) => m.publication).length, 2);
  // Alpha change de compte : les anciens contenus ne sont pas mesurés avec le nouveau.
  co.delier(BRAIN, A, 'instagram'); await co.relier(BRAIN, A, 'instagram', JETON_A2);
  assert.equal((await ms.collecter(BRAIN, A, { maintenant: Date.now() + 86400000 })).contenus, 0);
  co.delier(BRAIN, A, 'instagram'); await co.relier(BRAIN, A, 'instagram', JETON_A);
});

test('les accès sont prolongés tout seuls avant d\'expirer', async () => {
  assert.equal((await co.entretenir(BRAIN)).length, 0, 'un accès récent n\'est pas touché');
  const r = await co.entretenir(BRAIN, { maintenant: Date.now() + 8 * 86400000 });
  assert.equal(r.filter((x) => x.prolonge).length, 2); assert.equal(faux.prolonges, 2);
  assert.ok(new Date(co.listerComptes(BRAIN, A)[0].expire).getTime() > Date.now() + 60 * 86400000);
});

test('le battement : une publication due devient un travail (un seul), et l\'ouvrier la publie tout seul', async () => {
  const { id } = contenuApprouve(A, 'Par l\'ouvrier');
  const p = pu.programmer(BRAIN, A, id, { maintenant: true, legende: 'Automatique' });
  const avant = faux.publications;
  const b1 = await pu.battement(BRAIN); const b2 = await pu.battement(BRAIN);
  assert.equal(b1.publications, 1); assert.ok(b2.publications <= 1);
  let etat = '';
  for (let i = 0; i < 100 && etat !== 'publiee'; i += 1) { await new Promise((ok) => { setTimeout(ok, 300); }); etat = pub(A, p.id).envoi; }
  assert.equal(etat, 'publiee', 'l\'ouvrier (un programme à part) a publié');
  assert.equal(faux.publications, avant + 1, 'une seule fois malgré deux battements');
  const { listerTravaux } = await charger('croissance/travaux.mjs');
  assert.equal(listerTravaux(BRAIN, { entreprise: A }).filter((t) => t.type === 'publication' && t.cle === undefined).length >= 1, true);
});

test('mes concurrents : score d\'écart honnête (échantillon, ancienneté), et « adapter » crée une idée de la bonne entreprise', () => {
  const c = cc.ajouterConcurrent(BRAIN, A, { nom: '@rival.conseil', plateforme: 'instagram', lien: 'https://www.instagram.com/rival.conseil/', abonnes: 52000 });
  assert.equal(c.nom, 'rival.conseil');
  refuse(() => cc.ajouterConcurrent(BRAIN, A, { nom: 'Rival.Conseil' }), /déjà dans ta liste/);
  refuse(() => cc.ajouterConcurrent(BRAIN, A, { nom: 'x', lien: 'javascript:alert(1)' }), /https/);
  refuse(() => cc.ajouterConcurrent(BRAIN, A, { nom: 'x', plateforme: 'minitel' }), /Plateforme inconnue/);
  const hier = new Date(Date.now() - 86400000).toLocaleDateString('sv-SE');
  const r1 = cc.ajouterRepere(BRAIN, A, { concurrent: c.id, lien: 'https://www.instagram.com/reel/aaa/', vues: 90000, date: '2026-11-01', accroche: 'Personne ne te dit ça sur ton CV', mecanisme: 'une erreur courante révélée en 3 secondes' });
  cc.ajouterRepere(BRAIN, A, { concurrent: c.id, vues: 10000, date: '2026-11-05' });
  refuse(() => cc.ajouterRepere(BRAIN, A, { concurrent: c.id, lien: 'https://www.instagram.com/reel/aaa/', vues: 5 }), /déjà noté/);
  refuse(() => cc.ajouterRepere(BRAIN, A, { concurrent: c.id, vues: 'beaucoup' }), /nombre de vues/);
  refuse(() => cc.ajouterRepere(BRAIN, B, { concurrent: c.id, vues: 5 }), /ne trouve pas/);
  let v = cc.veille(BRAIN, A);
  assert.equal(v.concurrents[0].fiable, false); assert.equal(v.reperes[0].echantillon, 2);
  for (const vues of [12000, 8000, 11000]) cc.ajouterRepere(BRAIN, A, { concurrent: c.id, vues, date: '2026-11-10' });
  const recent = cc.ajouterRepere(BRAIN, A, { concurrent: c.id, vues: 40000, date: hier });
  v = cc.veille(BRAIN, A);
  assert.equal(v.concurrents[0].contenus, 6); assert.equal(v.concurrents[0].fiable, true); assert.equal(v.concurrents[0].mediane_vues, 11500);
  assert.equal(v.reperes[0].id, r1.id); assert.equal(v.reperes[0].score, 7.8); assert.equal(v.hors_norme, 2);
  assert.equal(v.reperes.find((x) => x.id === recent.id).recent, true);
  assert.equal(cc.veille(BRAIN, B).concurrents.length, 0);
  const idee = cc.adapter(BRAIN, A, r1.id);
  const ligne = donnees.lireTable(BRAIN, 'idees').find((i) => i.id === idee.idee);
  assert.equal(ligne.domaine, A); assert.match(ligne.titre, /^Adapter : une erreur courante/); assert.match(ligne.phrase_origine, /pas le texte/);
  refuse(() => cc.adapter(BRAIN, A, r1.id), /déjà donné/);
  refuse(() => cc.adapter(BRAIN, A, recent.id), /mécanisme/);
  assert.ok(se.ideesDisponibles(BRAIN, A).some((i) => i.id === idee.idee) && !se.ideesDisponibles(BRAIN, B).some((i) => i.id === idee.idee));
});

test('le journal garde la trace de chaque publication, sans jeton ni légende', () => {
  const texte = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/actions.jsonl'), 'utf8');
  for (const action of ['compte-relie', 'publication-programmee', 'publication-faite', 'publication-echec', 'publication-annulee', 'mesures-collectees', 'concurrent-adapte', 'compte-retire']) assert.ok(texte.includes(`"action":"${action}"`), `il manque ${action}`);
  assert.ok(!texte.includes('IGAA') && !texte.includes('Les 3 erreurs à éviter'));
});

test('par l\'interface : relier, programmer, publier tout seul ; le jeton ne revient jamais et rien ne passe sans le code', async () => {
  const { spawn, spawnSync } = await import('node:child_process');
  const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
  const code = 'd'.repeat(48); const port = 4393; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  const { id } = contenuApprouve(B, 'Depuis la page');
  co.delier(BRAIN, B, 'instagram');
  const interfaceJarvis = spawn(process.execPath, [MOTEUR, 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, c = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': c, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, texte, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel('/api/croissance/compte/relier', { entreprise: B, plateforme: 'instagram', jeton: JETON_B }, 'z'.repeat(48))).statut, 401);
    const relie = await appel('/api/croissance/compte/relier', { entreprise: B, plateforme: 'instagram', jeton: JETON_B });
    assert.equal(relie.statut, 200); assert.equal(relie.json.compte, 'beta.jardin'); assert.ok(!relie.texte.includes('IGAA'));
    assert.equal((await appel('/api/croissance/compte/relier', { entreprise: A, plateforme: 'instagram', jeton: JETON_B })).statut, 400, 'le même compte pour une autre entreprise est refusé');
    const vue = await appel(`/api/croissance/organique?id=${B}`);
    assert.equal(vue.json.comptes[0].compte, 'beta.jardin'); assert.ok(!vue.texte.includes('IGAA') && !vue.texte.includes('jeton":'));
    assert.ok(vue.json.plateformes.some((p) => p.id === 'instagram' && p.etapes.length === 5) && vue.json.bilan.contenus.every((c) => c.compte === 'beta.jardin'));
    assert.equal((await appel('/api/croissance/programmer', { entreprise: A, id, maintenant: true, legende: 'x' })).statut, 400, 'une autre entreprise ne programme pas ce contenu');
    const avant = faux.publications;
    const prog = await appel('/api/croissance/programmer', { entreprise: B, id, maintenant: true, legende: 'Depuis la page' });
    assert.equal(prog.statut, 200); assert.equal(prog.json.envoi, 'programmee');
    let etat = '';
    for (let i = 0; i < 100 && etat !== 'publiee'; i += 1) { await new Promise((ok) => { setTimeout(ok, 300); }); etat = pub(B, prog.json.id).envoi; }
    assert.equal(etat, 'publiee'); assert.equal(faux.publications, avant + 1);
    const fiche = (await appel(`/api/croissance/entreprise?id=${B}`)).json;
    const carte = [...fiche.semaine.jours.flatMap((j) => j.contenus), ...fiche.semaine.a_placer].find((c) => c.id === id);
    assert.equal(carte.envoi, 'publiee'); assert.match(carte.lien, /instagram\.com/);
    const c1 = await appel('/api/croissance/concurrent', { entreprise: B, nom: '@voisin.jardin' });
    assert.equal(c1.statut, 200);
    assert.equal((await appel('/api/croissance/repere', { entreprise: B, id: c1.json.id, vues: 5000, accroche: 'Ne taille jamais ça en mars' })).statut, 200);
    assert.equal((await appel(`/api/croissance/organique?id=${B}`)).json.veille.reperes.length, 1);
    // En ligne de commande : on lit, on annule, mais on ne relie pas et on ne programme pas.
    const cli = (...args) => spawnSync(process.execPath, [MOTEUR, ...args, '--brain', BRAIN], { env, encoding: 'utf8' });
    const comptes = cli('croissance', 'comptes', B);
    assert.equal(JSON.parse(comptes.stdout).comptes[0].compte, 'beta.jardin'); assert.ok(!comptes.stdout.includes('IGAA'));
    assert.notEqual(cli('croissance', 'programmer', B, id).status, 0); assert.notEqual(cli('croissance', 'relier', B, 'instagram').status, 0);
    assert.equal(JSON.parse(cli('croissance', 'bilan', B).stdout).contenus.length, 2);
  } finally { interfaceJarvis.kill(); }
});
