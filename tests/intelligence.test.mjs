// Tests de « Ce qui marche » (Croissance, lot 6) : constats avec leur fiabilité et leurs preuves, « observé » séparé de
// « supposé », essais A/B comparés au même âge, contenus durables, passerelles avec la publicité, résultats notés à la main.
// Lancer : node --test tests/   — Aucun réseau : tout est compté à partir des fichiers du Brain.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-intelligence-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Test', assistant: 'Jarvis' });
for (const nom of ['Alpha Conseil', 'Beta Jardin', 'Gamma Atelier']) { try { creerDomaine(BRAIN, { nom, resume: `Entreprise ${nom}` }, { silencieux: true }); } catch { /* déjà là */ } }
const A = 'entreprise-alpha-conseil'; const B = 'entreprise-beta-jardin'; const G = 'entreprise-gamma-atelier';
const it = await charger('croissance/intelligence.mjs');
const ca = await charger('croissance/campagnes.mjs');
const st = await charger('croissance/stockage.mjs');
const { ErreurBrain } = await charger('base.mjs');
const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser ${motif}`);

const NOW = Date.now(); const JOUR = 86400000;
const jour = (ilYA) => new Date(NOW - ilYA * JOUR).toLocaleDateString('sv-SE');
/** Un contenu publié à la main il y a `age` jours, mesuré `mesureApres` jours après sa sortie. */
function contenu(entreprise, { titre, format = 'reel', pilier = '', accroche = '', vues, age = 10, mesureApres = 5, heure = '00:05', plus = {} }) {
  const { declinaisons: [d] } = ca.creerCampagne(BRAIN, entreprise, { titre, pilier, formats: [format] });
  if (accroche) st.modifierLigne(BRAIN, entreprise, 'declinaisons', d.id, { accroches: [accroche] });
  if (vues !== undefined) it.noterResultat(BRAIN, entreprise, d.id, { date: jour(age), heure, vues, ...plus, maintenant: NOW - (age - mesureApres) * JOUR });
  return d.id;
}

test('les familles d\'accroche et les niveaux de fiabilité', () => {
  assert.equal(it.typeAccroche('Pourquoi ton gazon jaunit'), 'question'); assert.equal(it.typeAccroche('Tu fais ça aussi ?'), 'question');
  assert.equal(it.typeAccroche('Ne taille jamais en mars'), 'mise-en-garde'); assert.equal(it.typeAccroche('3 erreurs de paillage'), 'mise-en-garde');
  assert.equal(it.typeAccroche('5 plantes pour l\'ombre'), 'chiffre'); assert.equal(it.typeAccroche('Mon jardin en hiver'), 'affirmation'); assert.equal(it.typeAccroche(''), '');
  assert.deepEqual([2, 3, 4, 5, 9, 10].map(it.fiabilite), ['insuffisante', 'faible', 'faible', 'moyenne', 'moyenne', 'forte']);
});

test('trop peu de contenus : aucun constat, aucune recommandation, et c\'est dit', () => {
  const vide = it.analyser(BRAIN, G);
  assert.equal(vide.echantillon, 0); assert.deepEqual(vide.constats, []); assert.deepEqual(vide.recommandations, []); assert.match(vide.message, /au moins 3 contenus/);
  const un = contenu(G, { titre: 'Seul', vues: 900 }); contenu(G, { titre: 'Deux', vues: 100, format: 'carrousel' });
  const a = it.analyser(BRAIN, G);
  assert.equal(a.echantillon, 2); assert.equal(a.fiabilite, 'insuffisante'); assert.deepEqual(a.constats, []); assert.deepEqual(a.recommandations, []);
  const b = it.bilanContenu(BRAIN, G, un);
  assert.equal(b.ecart, null); assert.ok(b.points.some((p) => /Trop peu de contenus mesurés \(2\)/.test(p.observe)));
  refuse(() => it.bilanContenu(BRAIN, G, 'dc-9999'), /pas publié/);
  refuse(() => it.analyser(BRAIN, 'entreprise-inconnue'));
});

const ids = { reels: [], carrousels: [] };
test('trois contre trois : une piste seulement, marquée « faible », jamais un « à éviter »', () => {
  for (const [i, v] of [3000, 3400, 2600].entries()) ids.reels.push(contenu(A, { titre: `Reel ${i + 1}`, format: 'reel', pilier: 'Taille', accroche: 'Ne taille jamais comme ça', vues: v }));
  for (const [i, v] of [900, 1000, 1100].entries()) ids.carrousels.push(contenu(A, { titre: `Carrousel ${i + 1}`, format: 'carrousel', pilier: 'Paillage', accroche: 'Mon paillage de printemps', vues: v }));
  const a = it.analyser(BRAIN, A);
  assert.equal(a.echantillon, 6); assert.equal(a.mediane_vues, 1850);
  const c = a.constats.find((x) => x.dimension === 'format' && x.valeur === 'reel');
  assert.deepEqual({ n: c.n, med: c.mediane, reste: c.reste_n, rm: c.reste_mediane, r: c.rapport, sens: c.sens, f: c.fiabilite }, { n: 3, med: 3000, reste: 3, rm: 1000, r: 3, sens: 'mieux', f: 'faible' });
  assert.deepEqual(c.contenus.map((x) => x.declinaison).sort(), [...ids.reels].sort(), 'le constat cite ses contenus');
  assert.match(c.observe, /3 000 vues au milieu sur 3 contenus, contre 1 000 sur les 3 autres \(3 fois plus\)/);
  const r = a.recommandations.find((x) => x.cle === 'refaire:format:reel');
  assert.equal(r.fiabilite, 'faible'); assert.match(r.fiabilite_nom, /Piste/); assert.equal(r.action, null);
  assert.ok(!a.recommandations.some((x) => x.type === 'eviter'), 'sur 3 contenus, on ne déconseille rien');
});

test('six contre six : « assez fiable », chaque recommandation sépare ce qui est observé de ce qui est supposé', () => {
  for (const [i, v] of [2800, 3200, 5200].entries()) ids.reels.push(contenu(A, { titre: `Reel ${i + 4}`, format: 'reel', pilier: 'Taille', accroche: 'Ne taille jamais comme ça', vues: v, age: i === 2 ? 45 : 12 }));
  for (const [i, v] of [950, 1050, 1000].entries()) ids.carrousels.push(contenu(A, { titre: `Carrousel ${i + 4}`, format: 'carrousel', pilier: 'Paillage', accroche: 'Mon paillage de printemps', vues: v }));
  const a = it.analyser(BRAIN, A);
  assert.equal(a.echantillon, 12); assert.equal(a.fiabilite, 'forte');
  const mieux = a.recommandations.find((x) => x.cle === 'refaire:format:reel'); const moins = a.recommandations.find((x) => x.cle === 'eviter:format:carrousel');
  assert.equal(mieux.fiabilite, 'moyenne'); assert.equal(moins.fiabilite, 'moyenne');
  for (const r of a.recommandations) {
    assert.ok(r.observe && r.suppose && r.observe !== r.suppose, `${r.cle} : observé et supposé`); assert.match(r.observe, /\d/, `${r.cle} : un chiffre dans l'observé`);
    assert.ok(r.donnees.length > 0 && r.fiabilite_nom, `${r.cle} : ses données et sa fiabilité`);
  }
  // Ici le format, le sujet et le type d'accroche désignent exactement les mêmes contenus : une seule recommandation, qui dit qu'on ne peut pas trancher.
  assert.deepEqual(mieux.communs.map((x) => x.dimension), ['format', 'pilier', 'type_accroche']); assert.match(mieux.titre, /en commun : format « Reel Instagram », sujet « Taille », type d'accroche « Mise en garde »/);
  assert.match(mieux.suppose, /impossible de dire laquelle.*essai A\/B/); assert.ok(!a.recommandations.some((x) => x.cle === 'refaire:pilier:Taille'));
  assert.match(moins.observe, /fois moins/);
  // Le sujet et le type d'accroche bougent ici avec le format : les constats le montrent tous, sans prétendre lequel est la cause.
  assert.ok(a.constats.some((x) => x.dimension === 'pilier' && x.valeur === 'Taille' && x.sens === 'mieux'));
  assert.ok(a.constats.some((x) => x.dimension === 'type_accroche' && x.valeur === 'mise-en-garde' && x.sens === 'mieux'));
  assert.ok(a.limites.some((l) => /durée/.test(l)) && a.limites.some((l) => /cause/.test(l)));
  // Aucune différence nette → pas de constat.
  assert.ok(!a.constats.some((x) => x.dimension === 'moment'), 'tout est publié à la même heure : rien à dire');
});

test('le bilan d\'un contenu : son rang, son écart, sa place dans son format, sans rien inventer', () => {
  const b = it.bilanContenu(BRAIN, A, ids.reels[5]);
  assert.equal(b.vues, 5200); assert.equal(b.ecart, 2.81); assert.equal(b.echantillon, 12);
  assert.ok(b.points.some((p) => /1ᵉ sur 12 contenus mesurés/.test(p.observe)));
  assert.ok(b.points.some((p) => /Parmi tes 5 autres contenus au format Reel Instagram.*3 000 vues/.test(p.observe)));
  assert.ok(!b.points.some((p) => /enregistrement/.test(p.observe)), 'pas de chiffre d\'enregistrement : on n\'en parle pas');
  assert.ok(!('valeurs' in b) && b.mesures.vues === 5200);
});

test('contenu durable et passerelle vers la publicité : suivre prépare un brouillon, rien d\'autre', () => {
  const fort = ids.reels[5];
  let a = it.analyser(BRAIN, A);
  assert.deepEqual(a.durables.map((d) => d.declinaison), [fort]);
  const reprise = a.recommandations.find((x) => x.cle === `reprendre:${fort}`); const enPub = a.recommandations.find((x) => x.cle === `en-pub:${fort}`);
  assert.match(reprise.observe, /Publié il y a 45 jours, 5 200 vues : 2,8 fois ton contenu du milieu \(calculé sur 12 contenus\)/); assert.equal(reprise.action.nom, 'reprendre');
  assert.match(enPub.suppose, /pas garanti/);
  refuse(() => it.suivre(BRAIN, A, 'reprendre:dc-9999'), /n'existe plus/); refuse(() => it.suivre(BRAIN, B, `reprendre:${fort}`), /n'existe plus/);
  const avant = st.lireLignes(BRAIN, A, 'publications').length;
  const s = it.suivre(BRAIN, A, `reprendre:${fort}`);
  const copie = st.trouverLigne(BRAIN, A, 'declinaisons', s.cree.id);
  assert.equal(copie.copie_de, fort); assert.ok(['script-a-valider', 'script-a-produire'].includes(copie.statut), 'la reprise repasse par la relecture');
  const p = it.suivre(BRAIN, A, `en-pub:${fort}`);
  assert.deepEqual({ f: st.trouverLigne(BRAIN, A, 'declinaisons', p.cree.id).format, de: st.trouverLigne(BRAIN, A, 'declinaisons', p.cree.id).declinee_de }, { f: 'pub-video', de: fort });
  assert.equal(st.lireLignes(BRAIN, A, 'publications').length, avant, 'rien n\'est programmé ni publié'); assert.equal(st.lireLignes(BRAIN, A, 'pubs').length, 0, 'aucune campagne de publicité');
  a = it.analyser(BRAIN, A);
  assert.ok(!a.recommandations.some((x) => [`reprendre:${fort}`, `en-pub:${fort}`].includes(x.cle)), 'une fois suivie, elle ne revient pas');
  it.suivre(BRAIN, A, 'refaire:format:reel'); assert.equal(it.analyser(BRAIN, A).recommandations.find((x) => x.cle === 'refaire:format:reel').etat, 'suivie');
  it.ecarter(BRAIN, A, 'eviter:format:carrousel'); a = it.analyser(BRAIN, A);
  assert.ok(!a.recommandations.some((x) => x.cle === 'eviter:format:carrousel')); assert.equal(a.ecartees, 1);
});

test('de la publicité vers l\'organique : seulement avec au moins 3 campagnes mesurées, et un taux de clic nettement au-dessus', () => {
  const pub = st.lireLignes(BRAIN, A, 'declinaisons').find((d) => d.format === 'pub-video');
  st.ajouterLigne(BRAIN, A, 'pubs', { niveau: 'campagne', declinaison: pub.id, nom: 'Pub reel 6', etat: 'en-pause', id_meta: '900001' });
  const campagne = (id, ctr, impressions) => ({ id, nom: `C${id}`, etat: 'ACTIVE', budget_jour: 5, mesures: { ctr, impressions, clics: Math.round((ctr * impressions) / 100) } });
  st.ecrireReglage(BRAIN, A, 'pub-releve', { quand: new Date().toISOString(), periode: '30j', campagnes: [campagne('900001', 3.2, 8000), campagne('900002', 1.1, 9000)] });
  assert.ok(!it.analyser(BRAIN, A).recommandations.some((x) => x.type === 'en-organique'), 'deux campagnes : pas de comparaison');
  st.ecrireReglage(BRAIN, A, 'pub-releve', { quand: new Date().toISOString(), periode: '30j', campagnes: [campagne('900001', 3.2, 8000), campagne('900002', 1.1, 9000), campagne('900003', 1.3, 7000), campagne('900004', 9.9, 200)] });
  const r = it.analyser(BRAIN, A).recommandations.find((x) => x.cle === `en-organique:${pub.id}`);
  assert.match(r.observe, /Taux de clic de 3,2 % sur 8 000 affichages, contre 1,3 % au milieu de tes 3 campagnes mesurées/); assert.equal(r.fiabilite, 'faible');
  const s = it.suivre(BRAIN, A, r.cle);
  assert.deepEqual({ f: s.cree.format, de: st.trouverLigne(BRAIN, A, 'declinaisons', s.cree.id).declinee_de }, { f: 'reel', de: pub.id });
  assert.ok(!it.analyser(BRAIN, B).recommandations.length, 'l\'autre entreprise ne voit rien de tout cela');
});

test('un essai A/B compare les deux contenus au même âge, avec la règle fixée au départ', () => {
  const a1 = contenu(B, { titre: 'Accroche question', accroche: 'Pourquoi ton gazon jaunit ?', vues: 1200, age: 20, mesureApres: 6 });
  const b1 = contenu(B, { titre: 'Accroche chiffre', accroche: '3 raisons du gazon jaune', vues: 800, age: 15, mesureApres: 6 });
  // B a continué à monter après la période : cela ne doit pas compter.
  it.noterResultat(BRAIN, B, b1, { vues: 5000, maintenant: NOW - JOUR });
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: '', variable: 'accroche', a: a1, b: b1 }), /ce que tu veux vérifier/);
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: 'x', variable: 'couleur', a: a1, b: b1 }), /ce qui change/);
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: 'x', variable: 'accroche', a: a1, b: a1 }), /deux contenus différents/);
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: 'x', variable: 'accroche', a: a1, b: 'dc-9999' }), /Je ne trouve pas/);
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: 'x', variable: 'accroche', a: a1, b: b1, jours: 90 }), /de 1 à 30/);
  const e = it.creerEssai(BRAIN, B, { hypothese: 'Une question arrête mieux qu\'un chiffre', variable: 'accroche', a: a1, b: b1 });
  refuse(() => it.creerEssai(BRAIN, B, { hypothese: 'encore', variable: 'accroche', a: b1, b: a1 }), /déjà ces deux contenus/);
  let r = it.analyser(BRAIN, B).essais.find((x) => x.id === e.id).resultat;
  assert.deepEqual({ etat: r.etat, g: r.gagnant, pct: r.ecart_pct, a: r.a.valeur, b: r.b.valeur, f: r.fiabilite }, { etat: 'conclu', g: 'a', pct: 50, a: 1200, b: 800, f: 'faible' });
  assert.match(r.observe, /A : 1 200 vues, B : 800 vues, chacun 7 jours après sa publication\. A fait 50 % de mieux/); assert.match(r.suppose, /un seul essai reste une piste/);
  const reco = it.analyser(BRAIN, B).recommandations.find((x) => x.cle === `essai:${e.id}`); assert.equal(reco.fiabilite, 'faible'); assert.match(reco.titre, /Accroche question l'emporte/);
  assert.equal(it.bilanContenu(BRAIN, B, a1).essais[0].resultat.gagnant, 'a');
  // Écart trop petit, essai encore en cours, contenu pas publié, mesure manquante.
  const c1 = contenu(B, { titre: 'Presque pareil', vues: 1290, age: 20, mesureApres: 6 });
  const e2 = it.creerEssai(BRAIN, B, { hypothese: 'Presque pareil', variable: 'legende', a: a1, b: c1 });
  const recent = contenu(B, { titre: 'Tout neuf', vues: 300, age: 2, mesureApres: 1 });
  const e3 = it.creerEssai(BRAIN, B, { hypothese: 'Trop tôt', variable: 'heure', a: a1, b: recent });
  const brouillon = contenu(B, { titre: 'Pas sorti' });
  const e4 = it.creerEssai(BRAIN, B, { hypothese: 'Pas publié', variable: 'format', a: a1, b: brouillon });
  const tardif = contenu(B, { titre: 'Mesuré trop tard', vues: 4000, age: 25, mesureApres: 20 });
  const e5 = it.creerEssai(BRAIN, B, { hypothese: 'Sans mesure', variable: 'sujet', a: a1, b: tardif });
  const essais = Object.fromEntries(it.analyser(BRAIN, B).essais.map((x) => [x.id, x.resultat]));
  assert.deepEqual({ etat: essais[e2.id].etat, g: essais[e2.id].gagnant }, { etat: 'conclu', g: null }); assert.match(essais[e2.id].observe, /Écart de 8 %, sous les 20 % fixés au départ : pas de différence nette/);
  assert.equal(essais[e3.id].etat, 'en-cours'); assert.match(essais[e3.id].observe, /Encore 5 jour/);
  assert.equal(essais[e4.id].etat, 'attente'); assert.equal(essais[e5.id].etat, 'sans-mesure'); assert.equal(essais[e5.id].gagnant, null);
  it.arreterEssai(BRAIN, B, e3.id); assert.equal(it.analyser(BRAIN, B).essais.find((x) => x.id === e3.id).resultat.etat, 'abandonne');
  refuse(() => it.arreterEssai(BRAIN, B, 'es-9999'), /Je ne trouve pas/);
});

test('noter un résultat à la main : la ligne de la semaine devient « publiée », les chiffres se mettent à jour sans doublon', async () => {
  const sm = await charger('croissance/semaine.mjs');
  const { declinaisons: [d] } = ca.creerCampagne(BRAIN, B, { titre: 'Carrousel fait main', formats: ['carrousel'] });
  refuse(() => it.noterResultat(BRAIN, B, d.id, { date: jour(3) }), /au moins le nombre de vues/);
  refuse(() => it.noterResultat(BRAIN, B, d.id, { date: jour(3), vues: 'beaucoup' }), /nombre entier/);
  refuse(() => it.noterResultat(BRAIN, B, d.id, { vues: 10 }), /jour de publication/);
  refuse(() => it.noterResultat(BRAIN, B, d.id, { date: jour(-3), vues: 10 }), /dans le futur/);
  refuse(() => it.noterResultat(BRAIN, B, d.id, { date: jour(3), vues: 10, lien: 'javascript:alert(1)' }), /https/);
  refuse(() => it.noterResultat(BRAIN, B, 'dc-9999', { date: jour(3), vues: 10 }), /Je ne trouve pas/);
  const prevue = sm.planifier(BRAIN, B, d.id, { date: jour(3), heure: '09:00' });
  const n = it.noterResultat(BRAIN, B, d.id, { date: jour(3), heure: '09:00', lien: 'https://www.instagram.com/p/ABC/', vues: '1 500', enregistrements: 12 });
  assert.equal(n.publication, prevue.id, 'pas de deuxième ligne'); assert.deepEqual(n.valeurs, { vues: 1500, enregistrements: 12 });
  assert.equal(st.trouverLigne(BRAIN, B, 'declinaisons', d.id).statut, 'publie'); assert.equal(st.trouverLigne(BRAIN, B, 'publications', prevue.id).a_la_main, true);
  it.noterResultat(BRAIN, B, d.id, { vues: 1800 });
  assert.equal(st.lireLignes(BRAIN, B, 'mesures').filter((m) => m.publication === prevue.id).length, 1, 'une mesure par jour');
  const b = it.bilanContenu(BRAIN, B, d.id);
  assert.equal(b.vues, 1800); assert.equal(b.a_la_main, true); assert.equal(b.moment, 'matin'); assert.equal(b.mesures.enregistrements, undefined, 'un chiffre non redonné n\'est pas inventé');
  // Un contenu publié par Brain OS garde ses chiffres relevés tout seuls.
  const { declinaisons: [auto] } = ca.creerCampagne(BRAIN, B, { titre: 'Parti tout seul', formats: ['reel'] });
  st.ajouterLigne(BRAIN, B, 'publications', { declinaison: auto.id, plateforme: 'instagram', statut: 'prevue', envoi: 'publiee', externe: '1789', publie_le: new Date(NOW - 2 * JOUR).toISOString() });
  refuse(() => it.noterResultat(BRAIN, B, auto.id, { vues: 10 }), /se relèvent tout seuls/);
  const journal = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/actions.jsonl'), 'utf8');
  for (const action of ['resultat-note', 'essai-cree', 'essai-arrete', 'recommandation-suivie', 'recommandation-ecartee']) assert.ok(journal.includes(`"action":"${action}"`), `il manque ${action}`);
});

test('par l\'interface et la ligne de commande : rien sans le code, chaque entreprise ne voit que ses contenus', async () => {
  const { spawnSync, spawn } = await import('node:child_process');
  const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
  const code = 'd'.repeat(48); const port = 4402; const env = { ...process.env, BRAIN_OS_INTERFACE_CODE: code };
  const interfaceJarvis = spawn(process.execPath, [MOTEUR, 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    const appel = async (chemin, corps, k = code) => { const r = await fetch(`${base}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': k, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined }); const texte = await r.text(); return { statut: r.status, texte, json: JSON.parse(texte) }; };
    for (let i = 0; i < 50; i += 1) { try { await fetch(base); break; } catch { await new Promise((ok) => { setTimeout(ok, 200); }); } }
    assert.equal((await appel(`/api/croissance/intelligence?id=${A}`, undefined, 'z'.repeat(48))).statut, 401);
    const vue = await appel(`/api/croissance/intelligence?id=${A}`);
    assert.equal(vue.json.echantillon, 12); assert.ok(vue.json.recommandations.length > 0); assert.ok(!vue.texte.includes('Accroche question'), 'rien de l\'autre entreprise');
    assert.equal((await appel(`/api/croissance/intelligence/contenu?id=${A}&contenu=${ids.reels[5]}`)).json.vues, 5200);
    assert.equal((await appel(`/api/croissance/intelligence/contenu?id=${B}&contenu=dc-9999`)).statut, 400);
    const essai = await appel('/api/croissance/intelligence/essai', { entreprise: A, hypothese: 'Reel contre carrousel', variable: 'format', a: ids.reels[0], b: ids.carrousels[0] });
    assert.equal(essai.statut, 200);
    assert.equal((await appel(`/api/croissance/intelligence?id=${A}`)).json.essais.find((x) => x.id === essai.json.id).resultat.gagnant, 'a');
    assert.equal((await appel('/api/croissance/intelligence/essai-arreter', { entreprise: A, id: 'es-9999' })).statut, 400);
    assert.equal((await appel('/api/croissance/intelligence/ecarter', { entreprise: A, cle: `essai:${essai.json.id}` })).json.decision, 'ecartee');
    assert.equal((await appel('/api/croissance/intelligence/suivre', { entreprise: A, cle: 'reprendre:nimporte' })).statut, 400);
    assert.equal((await appel('/api/croissance/intelligence/resultat', { entreprise: A, id: ids.carrousels[0], vues: 1200 })).json.valeurs.vues, 1200);
    const cli = (...args) => spawnSync(process.execPath, [MOTEUR, ...args, '--brain', BRAIN], { env, encoding: 'utf8' });
    assert.equal(JSON.parse(cli('croissance', 'ce-qui-marche', A).stdout).echantillon, 12);
    assert.ok(JSON.parse(cli('croissance', 'bilan-contenu', A, ids.reels[5]).stdout).ecart > 2.5);
    const { declinaisons: [n] } = ca.creerCampagne(BRAIN, A, { titre: 'Noté en commande', formats: ['post'] });
    assert.equal(JSON.parse(cli('croissance', 'noter-resultat', A, n.id, '--date', jour(2), '--vues', '640', '--partages', '3').stdout).valeurs.partages, 3);
    assert.equal(JSON.parse(cli('croissance', 'essai', 'creer', A, '--a', ids.reels[1], '--b', ids.carrousels[1], '--variable', 'format', '--hypothese', 'Encore reel contre carrousel').stdout).etat, 'ouvert');
    assert.notEqual(cli('croissance', 'essai', 'creer', A, '--a', ids.reels[1], '--b', 'dc-9999', '--variable', 'format', '--hypothese', 'x').status, 0);
    assert.equal(JSON.parse(cli('croissance', 'reco', 'ecarter', A, '--cle', 'refaire:format:reel').stdout).decision, 'ecartee');
  } finally { interfaceJarvis.kill(); }
});
