// Tests de la Publicité (Croissance, lot 5) : compte Meta Ads relié, lecture, garde-fous de budget, trois niveaux d'autonomie,
// campagne créée en pause, arrêt d'urgence. Lancer : node --test tests/
// Tout se passe contre un FAUX Meta Ads local : aucun vrai compte publicitaire n'est touché, rien n'est dépensé.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-publicite-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;

// ---------- Le faux Meta Ads ----------
const JETON_A = `EAAB${'a'.repeat(80)}`; const JETON_B = `EAAB${'b'.repeat(80)}`; const JETON_MORT = `EAAB${'d'.repeat(80)}`;
const faux = {
  jetons: { [JETON_A]: ['act_111111'], [JETON_B]: ['act_222222'] },
  comptes: { act_111111: { name: 'Alpha Pubs', currency: 'EUR', account_status: 1, min_daily_budget: 100 }, act_222222: { name: 'Beta Pubs', currency: 'EUR', account_status: 1, min_daily_budget: 100 } },
  campagnes: {
    120001: { compte: 'act_111111', name: 'Prospects hiver', status: 'ACTIVE', effective_status: 'ACTIVE', objective: 'OUTCOME_LEADS', daily_budget: '1000' },
    120002: { compte: 'act_111111', name: 'Notoriété', status: 'ACTIVE', effective_status: 'ACTIVE', objective: 'OUTCOME_AWARENESS', daily_budget: '500' },
    120003: { compte: 'act_111111', name: 'Ancienne', status: 'PAUSED', effective_status: 'PAUSED', objective: 'OUTCOME_TRAFFIC', daily_budget: '800' },
    120004: { compte: 'act_111111', name: 'Budget par ensemble', status: 'PAUSED', effective_status: 'PAUSED', objective: 'OUTCOME_TRAFFIC' },
    220001: { compte: 'act_222222', name: 'Jardins de printemps', status: 'ACTIVE', effective_status: 'ACTIVE', objective: 'OUTCOME_LEADS', daily_budget: '700' },
  },
  mesures: { 120001: { spend: '48.20', impressions: '9100', reach: '6400', clicks: '210', ctr: '2.307692', cpc: '0.229524', cpm: '5.296703' }, 220001: { spend: '12.00', impressions: '2000', clicks: '31' } },
  depense: { act_111111: { today: '6.50', this_month: '120.00' }, act_222222: { today: '0', this_month: '15.00' } },
  appels: 0, ecritures: [], couper: false, prochain: 130000,
};
const serveur = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://faux'); const morceaux = [];
  req.on('data', (d) => morceaux.push(d));
  req.on('end', () => {
    faux.appels += 1;
    const f = new URLSearchParams(Buffer.concat(morceaux).toString('utf8'));
    const dire = (statut, j) => { res.writeHead(statut, { 'content-type': 'application/json' }); res.end(JSON.stringify(j)); };
    const jeton = String(req.headers.authorization || '').replace(/^Bearer /, '');
    const droits = faux.jetons[jeton];
    if (!droits) return dire(400, { error: { message: 'Error validating access token: Session has expired', type: 'OAuthException', code: 190 } });
    const p = url.pathname.replace(/^\/v27\.0\//, ''); let m;
    const interdit = () => dire(403, { error: { message: '(#200) Ad account owner has NOT grant ads_management or ads_read permission', type: 'OAuthException', code: 200 } });
    if ((m = /^(act_\d+)$/.exec(p))) return droits.includes(m[1]) ? dire(200, { id: m[1], ...faux.comptes[m[1]] }) : interdit();
    if ((m = /^(act_\d+)\/campaigns$/.exec(p))) {
      if (!droits.includes(m[1])) return interdit();
      if (req.method === 'GET') return dire(200, { data: Object.entries(faux.campagnes).filter(([, c]) => c.compte === m[1]).map(([id, { compte: _c, ...c }]) => ({ id, ...c })), paging: { cursors: { before: 'a', after: 'b' } } });
      if (f.get('status') !== 'PAUSED' || f.get('special_ad_categories') !== '[]') return dire(400, { error: { message: 'Invalid parameter', code: 100 } });
      const id = String(faux.prochain += 1);
      faux.campagnes[id] = { compte: m[1], name: f.get('name'), status: 'PAUSED', effective_status: 'PAUSED', objective: f.get('objective'), daily_budget: f.get('daily_budget') };
      faux.ecritures.push({ quoi: 'creer', id, nom: f.get('name'), budget: f.get('daily_budget') });
      if (faux.couper) { faux.couper = false; return req.socket.destroy(); }
      return dire(200, { id, success: true });
    }
    if ((m = /^(act_\d+)\/insights$/.exec(p))) {
      if (!droits.includes(m[1])) return interdit();
      if (url.searchParams.get('level') === 'campaign') return dire(200, { data: Object.entries(faux.mesures).filter(([id]) => faux.campagnes[id].compte === m[1]).map(([id, x]) => ({ campaign_id: id, ...x, date_start: '2026-12-01', date_stop: '2026-12-08' })) });
      const v = faux.depense[m[1]][url.searchParams.get('date_preset')];
      return dire(200, { data: v === '0' ? [] : [{ spend: v }] });
    }
    if ((m = /^(\d+)$/.exec(p))) {
      const c = faux.campagnes[m[1]];
      if (!c || !droits.includes(c.compte)) return dire(400, { error: { message: 'Unsupported get request. Object does not exist', code: 100 } });
      if (req.method === 'GET') { const { compte: _c, ...reste } = c; return dire(200, { id: m[1], ...reste }); }
      if (f.get('status')) { c.status = f.get('status'); c.effective_status = f.get('status'); faux.ecritures.push({ quoi: 'statut', id: m[1], valeur: f.get('status') }); }
      if (f.get('daily_budget')) { c.daily_budget = f.get('daily_budget'); faux.ecritures.push({ quoi: 'budget', id: m[1], valeur: f.get('daily_budget') }); }
      return dire(200, { success: true });
    }
    return dire(404, { error: { message: 'inconnu', code: 100 } });
  });
});
await new Promise((ok) => { serveur.listen(0, '127.0.0.1', ok); });
const ADRESSE = `http://127.0.0.1:${serveur.address().port}`;
process.env.BRAIN_OS_META_ADS_API = ADRESSE;
test.after(() => { serveur.close(); serveur.closeAllConnections?.(); fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Test', assistant: 'Jarvis' });
for (const nom of ['Alpha Conseil', 'Beta Jardin']) { try { creerDomaine(BRAIN, { nom, resume: `Entreprise ${nom}` }, { silencieux: true }); } catch { /* déjà là */ } }
const A = 'entreprise-alpha-conseil'; const B = 'entreprise-beta-jardin';
const pb = await charger('croissance/publicite.mjs');
const ca = await charger('croissance/campagnes.mjs');
const st = await charger('croissance/stockage.mjs');
const { ErreurBrain } = await charger('base.mjs');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);
const refuseAsync = (p, motif) => assert.rejects(p, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);
const ecrit = () => faux.ecritures.length;
const budget = (id) => faux.campagnes[id].daily_budget;
function contenuApprouve(entreprise, titre) {
  const { declinaisons: [d] } = ca.creerCampagne(BRAIN, entreprise, { titre, formats: ['pub-video'] });
  st.modifierLigne(BRAIN, entreprise, 'declinaisons', d.id, { statut: 'approuve' });
  return d.id;
}

test('le compte publicitaire : jeton vérifié, gardé hors du Brain, un compte pour une seule entreprise', async () => {
  assert.equal(pb.compte(BRAIN, A), null); assert.equal(pb.etat(BRAIN, A).garde.niveau, 1);
  await refuseAsync(pb.relier(BRAIN, A, 'court', '111111'), /ne ressemble pas/);
  await refuseAsync(pb.relier(BRAIN, A, JETON_A, 'mon compte'), /numéro du compte/);
  await refuseAsync(pb.relier(BRAIN, A, JETON_MORT, '111111'), /Relie de nouveau/);
  await refuseAsync(pb.relier(BRAIN, A, JETON_A, '222222'), /autorisation|ne t'appartient pas/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { await refuseAsync(pb.relier(BRAIN, A, JETON_A, '111111'), /quand tu es là/); refuse(() => pb.reglerGardeFous(BRAIN, A, { niveau: 3 }), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  const c = await pb.relier(BRAIN, A, JETON_A, '111111');
  assert.deepEqual({ id: c.identifiant, nom: c.nom, devise: c.devise, min: c.minimum_jour, etat: c.etat }, { id: 'act_111111', nom: 'Alpha Pubs', devise: 'EUR', min: 1, etat: 'relie' });
  assert.ok(!JSON.stringify(c).includes('EAAB') && !JSON.stringify(pb.etat(BRAIN, A)).includes('EAAB'));
  await refuseAsync(pb.relier(BRAIN, B, JETON_A, 'act_111111'), /déjà relié à une autre entreprise/);
  await pb.relier(BRAIN, B, JETON_B, 'act_222222');
  const lire = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lire(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of lire(BRAIN)) assert.ok(!fs.readFileSync(f).includes(JETON_A.slice(0, 30)), `jeton trouvé dans ${f}`);
});

test('lire : campagnes, mesures et dépenses du bon compte ; une mesure absente reste absente', async () => {
  const a = await pb.relever(BRAIN, A, { periode: '7j' });
  assert.equal(a.campagnes.length, 4); assert.deepEqual(a.depense, { jour: 6.5, mois: 120 }); assert.equal(a.budgets_actifs, 15); assert.equal(a.devise, 'EUR');
  const hiver = a.campagnes.find((c) => c.id === '120001');
  assert.deepEqual({ b: hiver.budget_jour, d: hiver.mesures.depense, c: hiver.mesures.clics, t: hiver.mesures.touches }, { b: 10, d: 48.2, c: 210, t: 6400 });
  assert.equal(a.campagnes.find((c) => c.id === '120002').mesures, null, 'pas de mesure inventée');
  assert.equal(a.campagnes.find((c) => c.id === '120004').budget_jour, null);
  const b = await pb.relever(BRAIN, B, { periode: '30j' });
  assert.deepEqual(b.campagnes.map((c) => c.nom), ['Jardins de printemps']); assert.equal(b.depense.jour, 0); assert.equal(b.campagnes[0].mesures.touches, null);
  assert.equal(pb.etat(BRAIN, A).releve.campagnes.length, 4); assert.equal(pb.etat(BRAIN, B).releve.campagnes.length, 1);
  await refuseAsync(pb.relever(BRAIN, A, { periode: 'siecle' }), /Période inconnue/);
});

test('AC-14 : hors limites, rien ne part — lecture seule, plafonds non réglés, plafond dépassé, hausse trop forte, total du jour, mois atteint', async () => {
  let n = ecrit(); let appels = faux.appels;
  // Niveau 1 (par défaut) : lecture seule, même avec un clic.
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 11, { accord: true }), /lecture seule/);
  await refuseAsync(pb.mettreEnPause(BRAIN, A, '120001', { accord: true }), /lecture seule/);
  await refuseAsync(pb.proposer(BRAIN, A, { action: 'pause', campagne: '120001' }), /lecture seule/);
  pb.reglerGardeFous(BRAIN, A, { niveau: 2 });
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 11, { accord: true }), /Règle d'abord tes trois plafonds/);
  refuse(() => pb.reglerGardeFous(BRAIN, A, { plafond_jour: 10, plafond_campagne: 50 }), /ne peut pas dépasser/);
  refuse(() => pb.reglerGardeFous(BRAIN, A, { variation_max_pct: 500 }), /1 à 100/); refuse(() => pb.reglerGardeFous(BRAIN, A, { actions_auto: ['tout'] }), /inconnue/);
  pb.reglerGardeFous(BRAIN, A, { plafond_jour: 20, plafond_mois: 300, plafond_campagne: 15, variation_max_pct: 20 });
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 40, { accord: true }), /dépasse ton plafond par campagne/);
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 0.5, { accord: true }), /au moins 1 EUR/);
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 'beaucoup', { accord: true }), /budget par jour/);
  await refuseAsync(pb.changerBudget(BRAIN, A, 'DROP', 5, { accord: true }), /Campagne inconnue/);
  assert.equal(faux.appels, appels, 'ces refus n\'ont fait AUCUN appel à Meta');
  // Ceux-ci relisent le budget chez Meta, puis refusent sans rien écrire.
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 14, { accord: true }), /hausse de 40 % : ta limite est 20 %/);
  await refuseAsync(pb.changerBudget(BRAIN, A, '120004', 5, { accord: true }), /par ensemble d'annonces/);
  await refuseAsync(pb.changerBudget(BRAIN, A, '220001', 8, { accord: true }), /refusé|Object does not exist/);
  pb.reglerGardeFous(BRAIN, A, { plafond_jour: 16 });
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 12, { accord: true }), /totaliseraient 17 EUR par jour : ton plafond est 16/);
  pb.reglerGardeFous(BRAIN, A, { plafond_jour: 20, plafond_mois: 100 });
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 12, { accord: true }), /plafond du mois \(100 EUR\) est atteint/);
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: contenuApprouve(A, 'Mois plein'), objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /plafond du mois/);
  pb.reglerGardeFous(BRAIN, A, { plafond_mois: 300 });
  // Sans clic de la personne (assistant, routine, téléphone) : rien non plus au niveau 2.
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 12), /ton accord/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 12, { accord: true }), /ton accord/); await refuseAsync(pb.mettreEnPause(BRAIN, A, '120001', { accord: true }), /ton accord/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.equal(ecrit(), n, 'aucune écriture n\'est partie vers Meta'); assert.equal(budget('120001'), '1000');
  // Dans les limites, avec son clic : ça part, et c'est tracé.
  const r = await pb.changerBudget(BRAIN, A, '120001', '12', { accord: true });
  assert.deepEqual({ de: r.de, a: r.a, par: r.par }, { de: 10, a: 12, par: 'dirigeant' }); assert.equal(budget('120001'), '1200'); assert.equal(ecrit(), n + 1);
  assert.ok(st.lireLignes(BRAIN, A, 'validations').some((v) => v.type === 'budget-pub' && v.objet === '120001'));
  const journal = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/actions.jsonl'), 'utf8');
  assert.ok(journal.split('\n').filter((l) => l.includes('"action":"pub-refus"')).length >= 12, 'chaque tentative refusée est notée');
});

test('les trois niveaux : l\'assistant propose au niveau 2, fait seul au niveau 3 ce qui est coché, et rien d\'autre', async () => {
  let n = ecrit();
  const p = await pb.proposer(BRAIN, A, { action: 'pause', campagne: '120002', nom: 'Notoriété', raison: 'Le coût par clic a doublé en une semaine.' });
  assert.equal(p.etat, 'a-approuver'); assert.equal(ecrit(), n);
  assert.equal((await pb.proposer(BRAIN, A, { action: 'pause', campagne: '120002' })).deja, true);
  await refuseAsync(pb.proposer(BRAIN, A, { action: 'budget', campagne: '120001', valeur: 15 }), /hausse de 25 %/);
  await refuseAsync(pb.proposer(BRAIN, A, { action: 'lancer', campagne: '120003' }), /Action inconnue/);
  refuse(() => pb.ecarter(BRAIN, B, p.id), /ne trouve pas/);
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { await refuseAsync(pb.approuver(BRAIN, A, p.id), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.equal((await pb.approuver(BRAIN, A, p.id)).etat, 'faite'); assert.equal(faux.campagnes['120002'].status, 'PAUSED'); assert.equal(ecrit(), n + 1);
  await refuseAsync(pb.approuver(BRAIN, A, p.id), /n'attend plus/);
  // Niveau 3 : seulement « pause » et « baisser » cochées.
  pb.reglerGardeFous(BRAIN, A, { niveau: 3, actions_auto: ['pause', 'baisser'] });
  n = ecrit();
  const baisse = await pb.proposer(BRAIN, A, { action: 'budget', campagne: '120001', valeur: 9, raison: 'Résultats en baisse.' });
  assert.equal(baisse.etat, 'faite'); assert.equal(baisse.par, 'assistant'); assert.equal(budget('120001'), '900');
  const hausse = await pb.proposer(BRAIN, A, { action: 'budget', campagne: '120001', valeur: 10 });
  assert.equal(hausse.etat, 'a-approuver', 'une hausse non cochée attend toujours'); assert.equal(budget('120001'), '900');
  assert.equal((await pb.mettreEnPause(BRAIN, A, '120001')).par, 'assistant');
  assert.equal(ecrit(), n + 2);
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: contenuApprouve(A, 'Jamais seul'), objectif: 'OUTCOME_LEADS', budget_jour: 5 }), /toujours ton accord/);
  assert.equal((await pb.ecarter(BRAIN, A, hausse.id)).etat, 'ecartee');
});

test('préparer une campagne : toujours en pause, sur un contenu approuvé, jamais deux fois même après une coupure', async () => {
  const brouillon = ca.creerCampagne(BRAIN, A, { titre: 'Pas approuvé', formats: ['pub-video'] }).declinaisons[0].id;
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: brouillon, objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /approuvé/);
  const d = contenuApprouve(A, 'Offre de janvier');
  await refuseAsync(pb.preparerCampagne(BRAIN, B, { declinaison: d, objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /ne trouve pas|lecture seule/);
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: d, objectif: 'ACHETER_TOUT', budget_jour: 5, accord: true }), /objectif/);
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: d, objectif: 'OUTCOME_LEADS', budget_jour: 50, accord: true }), /plafond par campagne/);
  const avant = Object.keys(faux.campagnes).length;
  // La réponse de Meta se perd après la création.
  faux.couper = true;
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: d, objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /ne répond pas/);
  assert.equal(Object.keys(faux.campagnes).length, avant + 1, 'Meta l\'a bien créée');
  assert.equal(st.lireLignes(BRAIN, A, 'pubs').find((l) => l.declinaison === d).etat, 'incertain');
  const r = await pb.preparerCampagne(BRAIN, A, { declinaison: d, objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true });
  assert.equal(Object.keys(faux.campagnes).length, avant + 1, 'la reprise la retrouve au lieu d\'en créer une seconde');
  assert.equal(r.etat, 'en-pause'); assert.match(r.nom, /^Offre de janvier \[pu-\d+\]$/);
  const chezMeta = faux.campagnes[r.id_meta];
  assert.deepEqual({ s: chezMeta.status, b: chezMeta.daily_budget, o: chezMeta.objective, c: chezMeta.compte }, { s: 'PAUSED', b: '500', o: 'OUTCOME_LEADS', c: 'act_111111' });
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: d, objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /existe déjà/);
  assert.ok(st.lireLignes(BRAIN, A, 'validations').some((v) => v.type === 'campagne-pub' && v.objet === d));
  assert.ok(!pb.etat(BRAIN, A).contenus.some((x) => x.id === d) && pb.etat(BRAIN, A).preparees.some((x) => x.id_meta === r.id_meta));
});

test('l\'arrêt d\'urgence : tout passe en pause, toute écriture est bloquée, et le lever ne relance rien', async () => {
  faux.campagnes['120001'].status = 'ACTIVE'; faux.campagnes['120001'].effective_status = 'ACTIVE';
  faux.campagnes['120002'].status = 'ACTIVE'; faux.campagnes['120002'].effective_status = 'ACTIVE';
  process.env.BRAIN_OS_AUTOMATIQUE = '1'; let bilan;
  try { bilan = await pb.arretUrgence(BRAIN, A); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.deepEqual(bilan.mises_en_pause.sort(), ['Notoriété', 'Prospects hiver']); assert.deepEqual(bilan.echecs, []);
  assert.ok(Object.values(faux.campagnes).filter((c) => c.compte === 'act_111111').every((c) => c.status === 'PAUSED'));
  assert.equal(faux.campagnes['220001'].status, 'ACTIVE', 'l\'autre entreprise n\'est pas touchée');
  assert.equal(pb.gardeFous(BRAIN, A).arret_urgence, true); assert.equal(pb.gardeFous(BRAIN, B).arret_urgence, false);
  const n = ecrit(); const appels = faux.appels;
  await refuseAsync(pb.changerBudget(BRAIN, A, '120001', 8, { accord: true }), /arrêt d'urgence est actif/);
  await refuseAsync(pb.preparerCampagne(BRAIN, A, { declinaison: contenuApprouve(A, 'Pendant l\'arrêt'), objectif: 'OUTCOME_LEADS', budget_jour: 5, accord: true }), /arrêt d'urgence est actif/);
  await refuseAsync(pb.proposer(BRAIN, A, { action: 'budget', campagne: '120001', valeur: 8 }), /arrêt d'urgence/);
  assert.equal(faux.appels, appels, 'aucun appel pendant l\'arrêt'); assert.equal(ecrit(), n);
  assert.equal(pb.reglerGardeFous(BRAIN, A, { plafond_mois: 310 }).arret_urgence, true, 'régler les plafonds ne lève pas l\'arrêt');
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => pb.leverArret(BRAIN, A), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  assert.equal(pb.leverArret(BRAIN, A).arret_urgence, false);
  assert.equal(faux.campagnes['120001'].status, 'PAUSED', 'rien n\'est relancé');
  assert.match(fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/notifications.md'), 'utf8'), /Arrêt d'urgence de la publicité/);
  // Meta injoignable : l'arrêt bloque quand même, et le dit.
  process.env.BRAIN_OS_META_ADS_API = 'http://127.0.0.1:9';
  try { const b = await pb.arretUrgence(BRAIN, B); assert.equal(b.arret, true); assert.match(b.message, /n'a pas pu joindre Meta/); } finally { process.env.BRAIN_OS_META_ADS_API = ADRESSE; }
  assert.equal(pb.gardeFous(BRAIN, B).arret_urgence, true); pb.leverArret(BRAIN, B);
});

test('un jeton expiré marque le compte « à relier », et AC-15 : tout est journalisé sans aucun secret', async () => {
  delete faux.jetons[JETON_B];
  await refuseAsync(pb.relever(BRAIN, B), /Relie de nouveau/);
  assert.equal(pb.compte(BRAIN, B).etat, 'a-reconnecter');
  await refuseAsync(pb.relever(BRAIN, B), /à relier de nouveau/);
  faux.jetons[JETON_B] = ['act_222222'];
  assert.equal((await pb.relier(BRAIN, B, JETON_B, '222222')).etat, 'relie');
  assert.deepEqual(pb.delier(BRAIN, B), { retire: true }); assert.equal(pb.compte(BRAIN, B), null);
  const journal = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/actions.jsonl'), 'utf8');
  for (const action of ['pub-compte-relie', 'pub-garde-fous', 'pub-refus', 'pub-budget', 'pub-pause', 'pub-proposition', 'pub-campagne-creee', 'pub-arret-urgence', 'pub-arret-leve', 'pub-compte-retire']) assert.ok(journal.includes(`"action":"${action}"`), `il manque ${action}`);
  assert.ok(!journal.includes('EAAB'));
});

test('par l\'interface et la ligne de commande : rien sans le code, le jeton jamais renvoyé, la commande propose mais ne décide pas', async () => {
  const { spawn } = await import('node:child_process');
  const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
  const code = 'e'.repeat(48); const port = 4399; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  Object.assign(faux.campagnes['120002'], { status: 'ACTIVE', effective_status: 'ACTIVE', daily_budget: '500' });
  Object.assign(faux.campagnes['120003'], { status: 'PAUSED', effective_status: 'PAUSED', daily_budget: '800' });
  const interfaceJarvis = spawn(process.execPath, [MOTEUR, 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, texte, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel('/api/croissance/pub/arret', { entreprise: A }, 'z'.repeat(48))).statut, 401);
    const vue = await appel(`/api/croissance/publicite?id=${A}`);
    assert.equal(vue.json.compte.etat, 'relie'); assert.ok(!vue.texte.includes('EAAB')); assert.equal(vue.json.etapes.length, 5);
    // Niveau 1 : même un clic dans la page ne modifie rien.
    assert.equal((await appel('/api/croissance/pub/garde-fous', { entreprise: A, changement: { niveau: 1, plafond_jour: '50', plafond_mois: '500', plafond_campagne: '20', variation_max_pct: '20', actions_auto: [] } })).json.niveau, 1);
    let n = ecrit();
    const lecture = await appel('/api/croissance/pub/pause', { entreprise: A, id: '120002' });
    assert.equal(lecture.statut, 400); assert.match(lecture.json.erreur || lecture.texte, /lecture seule|niveau/); assert.equal(ecrit(), n);
    // Niveau 2 : le clic vaut accord, les garde-fous restent vérifiés.
    assert.equal((await appel('/api/croissance/pub/garde-fous', { entreprise: A, changement: { niveau: 2 } })).json.niveau, 2);
    assert.equal((await appel('/api/croissance/pub/pause', { entreprise: A, id: '120002' })).statut, 200); assert.equal(faux.campagnes['120002'].status, 'PAUSED');
    assert.equal((await appel('/api/croissance/pub/budget', { entreprise: A, id: '120003', montant: '6,00' })).statut, 200); assert.equal(budget('120003'), '600');
    n = ecrit();
    assert.equal((await appel('/api/croissance/pub/budget', { entreprise: A, id: '120003', montant: '25' })).statut, 400); assert.equal(ecrit(), n, 'au-dessus du plafond par campagne : aucune écriture');
    const releve = (await appel(`/api/croissance/publicite?id=${A}`)).json.releve;
    assert.equal(releve.campagnes.find((c) => c.id === '120003').budget_jour, 6, 'la photo est refaite après une action');
    // Isolation : l'autre entreprise ne touche pas aux campagnes de la première.
    const relie = await appel('/api/croissance/pub/relier', { entreprise: B, jeton: JETON_B, compte: '222222' });
    assert.equal(relie.json.etat, 'relie'); assert.ok(!relie.texte.includes('EAAB'));
    await appel('/api/croissance/pub/garde-fous', { entreprise: B, changement: { niveau: 2 } });
    n = ecrit();
    assert.equal((await appel('/api/croissance/pub/pause', { entreprise: B, id: '120001' })).statut, 400); assert.equal(ecrit(), n);
    // La ligne de commande : lire, proposer, arrêter. Le faux Meta vit dans ce programme : pas de spawnSync.
    const cli = (...args) => new Promise((ok) => { const p = spawn(process.execPath, [MOTEUR, ...args, '--brain', BRAIN], { env }); let stdout = ''; let stderr = ''; p.stdout.on('data', (x) => { stdout += x; }); p.stderr.on('data', (x) => { stderr += x; }); p.on('close', (status) => ok({ status, stdout, stderr })); });
    const etat = await cli('croissance', 'pub', 'etat', A);
    assert.equal(JSON.parse(etat.stdout).compte.identifiant, 'act_111111'); assert.ok(!etat.stdout.includes('EAAB'));
    assert.ok(JSON.parse((await cli('croissance', 'pub', 'relever', A, '--periode', '30j')).stdout).campagnes.length >= 4);
    n = ecrit();
    const prop = JSON.parse((await cli('croissance', 'pub', 'proposer', A, '--action', 'budget', '--campagne', '120003', '--valeur', '5', '--raison', 'Peu de clics')).stdout);
    assert.equal(prop.etat, 'a-approuver'); assert.equal(ecrit(), n, 'au niveau 2, la commande ne fait que proposer');
    for (const interdit of [['relier', A], ['garde-fous', A], ['approuver', A, prop.id], ['lever', A], ['budget', A, '120003', '5']]) assert.notEqual((await cli('croissance', 'pub', ...interdit)).status, 0, `pub ${interdit[0]} ne doit pas exister en commande`);
    assert.equal(ecrit(), n);
    assert.equal((await appel('/api/croissance/pub/approuver', { entreprise: A, id: prop.id })).statut, 200); assert.equal(budget('120003'), '500');
    Object.assign(faux.campagnes['120001'], { status: 'ACTIVE', effective_status: 'ACTIVE' });
    const arret = JSON.parse((await cli('croissance', 'pub', 'arret', A)).stdout);
    assert.equal(arret.arret, true); assert.equal(faux.campagnes['120001'].status, 'PAUSED');
    assert.equal((await appel('/api/croissance/pub/budget', { entreprise: A, id: '120003', montant: '4' })).statut, 400);
    assert.equal((await appel('/api/croissance/pub/lever', { entreprise: A })).json.arret_urgence, false);
  } finally { interfaceJarvis.kill(); }
});
