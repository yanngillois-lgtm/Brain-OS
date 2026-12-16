// Tests de Croissance (lot 1) : marque, idée → campagne → scripts, validations, semaine, file de travaux.
// Lancer : node --test tests/   — tout se passe dans un dossier temporaire, avec un assistant de substitution.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTEUR = path.join(RACINE, 'plugins/brain/moteur/brain.mjs');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-croissance-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); });

const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Test', assistant: 'Jarvis' });
for (const nom of ['Alpha Conseil', 'Beta Jardin']) { try { creerDomaine(BRAIN, { nom, resume: `Entreprise ${nom}` }, { silencieux: true }); } catch { /* déjà là */ } }
const A = 'entreprise-alpha-conseil';
const B = 'entreprise-beta-jardin';

const st = await charger('croissance/stockage.mjs');
const en = await charger('croissance/entreprises.mjs');
const ca = await charger('croissance/campagnes.mjs');
const se = await charger('croissance/semaine.mjs');
const tr = await charger('croissance/travaux.mjs');
const donnees = await charger('donnees.mjs');
const { ErreurBrain } = await charger('base.mjs');

const refuse = (f, motif) => assert.throws(f, (e) => e instanceof ErreurBrain && (!motif || motif.test(e.message)), `devait refuser (${motif})`);
// Un assistant de substitution : il rend un script par contenu demandé, plus un identifiant inventé qu'il faut ignorer.
const fauxAssistant = (vus) => async (_brain, demande) => {
  vus.push(demande);
  const ids = [...demande.matchAll(/- id: (dc-\d+)/g)].map((m) => m[1]);
  return { ok: true, cout: 0.01, texte: `Voici :\n${JSON.stringify([...ids.map((id) => ({ id, titre: `Titre ${id}`, accroches: ['a1', 'a2', 'a3'], script: `Script pour ${id}` })), { id: 'dc-9999', script: 'intrus' }])}` };
};

test('entreprises : deux entreprises existent, un nom inventé ou piégé est refusé', () => {
  const ids = en.entreprises(BRAIN).map((e) => e.id);
  assert.ok(ids.includes(A) && ids.includes(B));
  refuse(() => en.lireMarque(BRAIN, 'entreprise-inconnue'), /n'existe pas/);
  refuse(() => en.lireMarque(BRAIN, '../00_systeme'), /Indique l'entreprise/);
  refuse(() => en.lireMarque(BRAIN, 'vie-perso'));
});

test('marque et réglages : enregistrés par entreprise, valeurs vérifiées', () => {
  en.ecrireMarque(BRAIN, A, { description: 'Conseil en organisation ALPHAMOT', ton: 'Tutoiement, direct', interdits: 'Jamais « révolutionnaire »' });
  en.ecrireMarque(BRAIN, B, { description: 'Jardins BETAMOT en Bretagne' });
  assert.equal(en.lireMarque(BRAIN, A).remplies, 3);
  assert.equal(en.lireMarque(BRAIN, B).description, 'Jardins BETAMOT en Bretagne');
  const r = en.reglerEntreprise(BRAIN, A, { objectif: 'prospects', plateformes: ['instagram', 'youtube'], rythme: { instagram: 3, youtube: 1 }, heure: '18:30', source_publicite: 'meta' });
  assert.deepEqual(r.rythme, { instagram: 3, youtube: 1 });
  assert.equal(r.source_organique, 'instagram');
  assert.equal(r.configure, true);
  refuse(() => en.reglerEntreprise(BRAIN, A, { plateformes: ['myspace'] }));
  refuse(() => en.reglerEntreprise(BRAIN, A, { rythme: { instagram: 99 } }));
  assert.equal(en.lireReglages(BRAIN, B).configure, false, 'B n\'a pas hérité des réglages de A');
});

let campagne; let reel; let carrousel;
test('AC-03 : une idée devient une campagne traçable ; l\'idée d\'une autre entreprise est refusée', () => {
  const { ajoutees } = donnees.ajouter(BRAIN, 'idees', [
    { titre: 'Gagner 5 heures par semaine', domaine: A, statut: 'nouvelle', phrase_origine: 'mes clients perdent du temps' },
    { titre: 'Tailler ses rosiers', domaine: B, statut: 'nouvelle' },
    { titre: 'Idée sans entreprise', statut: 'nouvelle' },
  ]);
  const [ideeA, ideeB] = ajoutees;
  assert.deepEqual(se.ideesDisponibles(BRAIN, A).map((i) => i.titre).sort(), ['Gagner 5 heures par semaine', 'Idée sans entreprise']);
  refuse(() => ca.creerCampagne(BRAIN, A, { idee: ideeB.id, formats: ['reel'] }), /autre entreprise/);
  refuse(() => ca.creerCampagne(BRAIN, A, { idee: ideeA.id, formats: [] }), /au moins un format/);
  refuse(() => ca.creerCampagne(BRAIN, A, { idee: ideeA.id, formats: ['hologramme'] }), /Format inconnu/);
  const r = ca.creerCampagne(BRAIN, A, { idee: ideeA.id, formats: ['reel', 'carrousel', 'post'], objectif: 'prospects' });
  campagne = r.campagne; [reel, carrousel] = r.declinaisons;
  assert.equal(r.declinaisons.length, 3);
  assert.ok(r.declinaisons.every((d) => d.statut === 'script-a-produire' && d.campagne === campagne.id));
  assert.equal(donnees.lireTable(BRAIN, 'idees').find((i) => i.id === ideeA.id).statut, 'planifiee');
  const p = se.planifier(BRAIN, A, reel.id, { date: '2026-12-14' });
  const t = ca.tracer(BRAIN, A, p.id);
  assert.equal(t.declinaison.id, reel.id); assert.equal(t.campagne.id, campagne.id); assert.equal(t.idee.id, ideeA.id);
});

test('AC-01 : rien de l\'entreprise A n\'est visible depuis B ; la vue d\'ensemble ne rend que des compteurs', () => {
  assert.deepEqual(ca.listerCampagnes(BRAIN, B), []);
  assert.deepEqual(st.lireLignes(BRAIN, B, 'declinaisons'), []);
  assert.deepEqual(st.lireLignes(BRAIN, B, 'publications'), []);
  const sB = se.semaine(BRAIN, B, { du: '2026-12-14' });
  assert.equal(sB.jours.flatMap((j) => j.contenus).length + sB.a_placer.length, 0);
  refuse(() => ca.tracer(BRAIN, B, reel.id), /Je ne trouve pas/);
  refuse(() => se.planifier(BRAIN, B, reel.id, { date: '2026-12-15' }), /Je ne trouve pas/);
  refuse(() => ca.ecrireScript(BRAIN, B, reel.id, { script: 'x' }), /Je ne trouve pas/);
  const vue = se.vueEnsemble(BRAIN, { du: '2026-12-14' });
  const texte = JSON.stringify(vue);
  assert.ok(!texte.includes('Gagner 5 heures') && !texte.includes('ALPHAMOT'), 'aucun titre ni texte de marque dans la vue consolidée');
  assert.equal(vue.find((e) => e.id === A).prevus, 1);
  assert.equal(vue.find((e) => e.id === B).prevus, 0);
  assert.ok(fs.existsSync(path.join(BRAIN, '01_domaines', A, 'croissance', 'campagnes.jsonl')));
  assert.ok(!fs.existsSync(path.join(BRAIN, '01_domaines', B, 'croissance', 'campagnes.jsonl')));
});

test('AC-02 et AC-04 : l\'assistant reçoit la marque de la bonne entreprise et écrit un script par format', async () => {
  const vus = [];
  const r = await ca.ecrireScripts(BRAIN, A, campagne.id, { lancer: fauxAssistant(vus) });
  assert.equal(r.ecrits, 3);
  assert.ok(vus[0].includes('ALPHAMOT') && vus[0].includes('Jamais « révolutionnaire »'), 'la marque de A est dans la demande');
  assert.ok(!vus[0].includes('BETAMOT'), 'aucun mot de la marque de B');
  assert.ok(vus[0].includes('Reel Instagram') && vus[0].includes('Carrousel') && vus[0].includes('Publication LinkedIn'));
  const dec = st.lireLignes(BRAIN, A, 'declinaisons');
  assert.equal(dec.length, 3, 'l\'identifiant inventé par l\'assistant n\'a rien créé');
  assert.ok(dec.every((d) => d.statut === 'script-a-valider' && d.script.startsWith('Script pour') && d.accroches.length === 3 && d.ecrit_par === 'assistant'));
  assert.ok(donnees.lireTable(BRAIN, 'executions').some((e) => e.routine === 'croissance-scripts' && e.domaine === A));
  assert.equal((await ca.ecrireScripts(BRAIN, A, campagne.id, { lancer: fauxAssistant(vus) })).ecrits, 0, 'rien à réécrire');
  // Une réponse illisible est une erreur claire, pas un script vide.
  ca.decliner(BRAIN, A, reel.id, 'story');
  await assert.rejects(() => ca.ecrireScripts(BRAIN, A, campagne.id, { lancer: async () => ({ ok: true, cout: 0, texte: 'désolé' }) }), /pas lisible/);
});

test('AC-08 : on ne saute pas une validation ; elle porte l\'empreinte du script ; un script modifié la rend caduque', () => {
  refuse(() => ca.changerStatut(BRAIN, A, reel.id, 'production'), /pas validé/);
  refuse(() => ca.changerStatut(BRAIN, A, reel.id, 'publie'), /pas validé/);
  refuse(() => ca.valider(BRAIN, A, { objet: reel.id, type: 'revue' }), /n'attend pas/);
  const { validation, declinaison } = ca.valider(BRAIN, A, { objet: reel.id, type: 'script', decision: 'approuve' });
  assert.equal(declinaison.statut, 'production');
  assert.equal(validation.empreinte, st.empreinte(declinaison.script));
  assert.equal(ca.changerStatut(BRAIN, A, reel.id, 'montage').statut, 'montage');
  refuse(() => ca.changerStatut(BRAIN, A, reel.id, 'approuve'), /relu et approuvé/);
  ca.changerStatut(BRAIN, A, reel.id, 'revue');
  assert.equal(ca.valider(BRAIN, A, { objet: reel.id, type: 'revue' }).declinaison.statut, 'approuve');
  assert.equal(ca.changerStatut(BRAIN, A, reel.id, 'publie').statut, 'publie');
  // Le carrousel : renvoyé en correction, réécrit, l'ancienne validation ne vaut plus.
  ca.valider(BRAIN, A, { objet: carrousel.id, type: 'script', decision: 'approuve' });
  refuse(() => ca.ecrireScript(BRAIN, A, carrousel.id, { script: 'autre' }), /déjà validé/);
  ca.changerStatut(BRAIN, A, carrousel.id, 'a-corriger');
  ca.ecrireScript(BRAIN, A, carrousel.id, { script: 'Un script réécrit' });
  refuse(() => ca.changerStatut(BRAIN, A, carrousel.id, 'production'), /pas validé/);
  // Une validation ne se donne jamais depuis une routine.
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try { refuse(() => ca.valider(BRAIN, A, { objet: carrousel.id, type: 'script' }), /quand tu es là/); } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
});

test('AC-05 : la semaine se modifie — placer, déplacer sans doublon, conflits, variante, plan proposé', () => {
  const dec = st.lireLignes(BRAIN, A, 'declinaisons');
  const post = dec.find((d) => d.format === 'post'); const story = dec.find((d) => d.format === 'story');
  assert.equal(se.lundiDe('2026-12-17'), '2026-12-14');
  refuse(() => se.planifier(BRAIN, A, carrousel.id, { date: '14/12/2026' }), /date/);
  refuse(() => se.planifier(BRAIN, A, carrousel.id, { date: '2026-12-14', heure: '25:00' }), /heure/);
  // Le reel est déjà lundi à 18:30 (heure des réglages). Le carrousel au même moment, même réseau : conflit.
  const p1 = se.planifier(BRAIN, A, carrousel.id, { date: '2026-12-14', heure: '19:00' });
  let s = se.semaine(BRAIN, A, { du: '2026-12-16' });
  assert.equal(s.du, '2026-12-14');
  assert.equal(s.jours[0].contenus.length, 2);
  assert.equal(s.jours[0].contenus[0].heure, '18:30');
  assert.ok(s.conflits.some((c) => c.type === 'trop-rapproches'));
  // Déplacer = reposer : toujours une seule place pour ce contenu.
  const p2 = se.planifier(BRAIN, A, carrousel.id, { date: '2026-12-16', heure: '12:00' });
  assert.equal(p2.id, p1.id);
  s = se.semaine(BRAIN, A, { du: '2026-12-14' });
  assert.equal(s.conflits.length, 0);
  assert.equal(s.jours[2].contenus[0].id, carrousel.id);
  assert.equal(st.lireLignes(BRAIN, A, 'publications').filter((p) => p.declinaison === carrousel.id).length, 1);
  assert.deepEqual(s.rythme.map((r) => [r.plateforme, r.prevus, r.objectif]), [['instagram', 2, 3], ['youtube', 0, 1]]);
  assert.deepEqual(s.a_placer.map((c) => c.id).sort(), [post.id, story.id].sort());
  // Le plan : il reste 1 place Instagram (la story), rien pour YouTube (il manque 1 contenu) ; LinkedIn n'est pas une plateforme choisie.
  const plan = se.proposerPlan(BRAIN, A, { du: '2026-12-14' });
  assert.deepEqual(plan.propositions.map((x) => x.declinaison), [story.id]);
  assert.ok(!['2026-12-14', '2026-12-16'].includes(plan.propositions[0].date), 'sur un jour encore libre pour ce réseau');
  assert.deepEqual(plan.manques.map((m) => [m.plateforme, m.manque]), [['youtube', 1]]);
  assert.equal(st.lireLignes(BRAIN, A, 'publications').length, 2, 'proposer n\'écrit rien');
  se.proposerPlan(BRAIN, A, { du: '2026-12-14', appliquer: true });
  assert.equal(se.semaine(BRAIN, A, { du: '2026-12-14' }).rythme[0].prevus, 3);
  // Retirer du plan, puis une variante et une déclinaison.
  se.retirerDuPlan(BRAIN, A, p2.id);
  assert.ok(se.semaine(BRAIN, A, { du: '2026-12-14' }).a_placer.some((c) => c.id === carrousel.id));
  const variante = ca.dupliquer(BRAIN, A, carrousel.id);
  assert.equal(variante.statut, 'script-a-valider'); assert.equal(variante.copie_de, carrousel.id);
  assert.equal(ca.decliner(BRAIN, A, carrousel.id, 'short').plateforme, 'youtube');
});

test('AC-15 : chaque action qui compte est dans le journal, sans le contenu des scripts', () => {
  const journal = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/actions.jsonl'), 'utf8');
  for (const action of ['marque-modifiee', 'reglages-modifies', 'campagne-creee', 'scripts-ecrits', 'validation', 'statut', 'contenu-planifie', 'contenu-deplace', 'contenu-retire-du-plan']) assert.ok(journal.includes(`"action":"${action}"`), action);
  assert.ok(!journal.includes('Script pour'), 'le journal ne recopie pas les scripts');
  assert.ok(journal.split('\n').filter(Boolean).every((l) => JSON.parse(l).entreprise === A || JSON.parse(l).entreprise === B || JSON.parse(l).t !== 'croissance'));
});

test('AC-17 et AC-18 : la file de travaux — pas de doublon, réessais espacés, échec lisible, reprise après un ouvrier disparu', async () => {
  const t1 = tr.deposer(BRAIN, { type: 'scripts', entreprise: A, titre: 'Scripts', entree: { campagne: 'cp-0001' } });
  const t1bis = tr.deposer(BRAIN, { type: 'scripts', entreprise: A, titre: 'Scripts', entree: { campagne: 'cp-0001' } });
  assert.equal(t1bis.id, t1.id); assert.equal(t1bis.deja, true);
  assert.equal(tr.listerTravaux(BRAIN, { entreprise: B }).length, 0, 'les travaux de A ne sont pas listés pour B');
  // Il échoue : remis en file avec un délai, et le message est une phrase, pas une pile d'appels.
  let horloge = Date.now();
  const maintenant = () => horloge;
  let appels = 0;
  const casse = async () => { appels += 1; if (appels === 2) throw new ErreurBrain('Le budget IA du mois est atteint.'); throw new Error('ECONNRESET at Socket.<anonymous>'); };
  await tr.traiter(BRAIN, casse, { maintenant });
  let t = tr.listerTravaux(BRAIN)[0];
  assert.equal(t.etat, 'attente'); assert.equal(t.essais, 1); assert.equal(t.erreur, 'Une erreur inattendue a interrompu ce travail.');
  assert.equal(appels, 1, 'pas de second essai avant le délai');
  horloge += 31000; await tr.traiter(BRAIN, casse, { maintenant });
  assert.equal(tr.listerTravaux(BRAIN)[0].erreur, 'Le budget IA du mois est atteint.');
  horloge += 121000; await tr.traiter(BRAIN, casse, { maintenant });
  horloge += 601000; await tr.traiter(BRAIN, casse, { maintenant });
  t = tr.listerTravaux(BRAIN)[0];
  assert.equal(t.etat, 'echec'); assert.equal(t.essais, 4);
  refuse(() => tr.relancer(BRAIN, '../../x'));
  assert.equal(tr.relancer(BRAIN, t.id).etat, 'attente');
  // L'ouvrier disparaît en plein travail (ordinateur éteint) : le travail repart et se termine.
  const dossier = fs.readdirSync(path.join(process.env.BRAIN_OS_PRIVE, 'croissance', 'travaux'))[0];
  const f = path.join(process.env.BRAIN_OS_PRIVE, 'croissance', 'travaux', dossier, `${t.id}.json`);
  const brut = JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.writeFileSync(f, JSON.stringify({ ...brut, etat: 'en-cours', ouvrier: 999999 }));
  const r = await tr.traiter(BRAIN, async () => ({ ecrits: 2 }), { maintenant });
  assert.equal(r.traites, 1);
  t = tr.listerTravaux(BRAIN)[0];
  assert.equal(t.etat, 'termine'); assert.deepEqual(t.resultat, { ecrits: 2 });
});

test('AC-17 : l\'ouvrier est un programme à part — il finit le travail même si celui qui l\'a lancé s\'arrête', async () => {
  // Un faux Claude Code qui met une seconde à répondre.
  const faux = path.join(TMP, 'faux-claude.mjs');
  fs.writeFileSync(faux, `let e=''; process.stdin.on('data',d=>e+=d); process.stdin.on('end',()=>{ setTimeout(()=>{
    const ids=[...e.matchAll(/- id: (dc-\\d+)/g)].map(m=>m[1]);
    process.stdout.write(JSON.stringify({is_error:false,result:JSON.stringify(ids.map(id=>({id,titre:'T',accroches:['a'],script:'Écrit par l\\'ouvrier '+id}))),total_cost_usd:0.01,session_id:'s'}));
  },1000); });`);
  const c2 = ca.creerCampagne(BRAIN, B, { titre: 'Planter en automne', formats: ['reel', 'post'] });
  // Le « lanceur » dépose le travail, démarre l'ouvrier détaché, puis s'arrête tout de suite — comme une interface qu'on ferme.
  const lanceur = path.join(TMP, 'lanceur.mjs');
  fs.writeFileSync(lanceur, `import { deposer, lancerOuvrier } from ${JSON.stringify(pathToFileURL(path.join(LIB, 'croissance/travaux.mjs')).href)};
deposer(${JSON.stringify(BRAIN)}, { type: 'scripts', entreprise: ${JSON.stringify(B)}, titre: 'Scripts', entree: { campagne: ${JSON.stringify(c2.campagne.id)} } });
lancerOuvrier(${JSON.stringify(BRAIN)}); process.exit(0);`);
  // Hors Windows, une commande se lance sans interpréteur : il faut un vrai fichier exécutable, pas « node fichier ».
  const lanceFaux = path.join(TMP, 'faux-claude.sh');
  if (process.platform !== 'win32') fs.writeFileSync(lanceFaux, `#!/bin/sh
exec "${process.execPath}" "${faux}" "$@"
`, { mode: 0o755 });
  const env = { ...process.env, BRAIN_OS_CLAUDE: process.platform === 'win32' ? `node "${faux}"` : lanceFaux };
  assert.equal(spawnSync(process.execPath, [lanceur], { env, encoding: 'utf8' }).status, 0);
  let fini = null;
  for (let i = 0; i < 80 && !fini; i += 1) {
    await new Promise((ok) => { setTimeout(ok, 250); });
    fini = tr.listerTravaux(BRAIN, { entreprise: B }).find((t) => ['termine', 'echec'].includes(t.etat)) || null;
  }
  assert.ok(fini, 'le travail s\'est terminé sans le lanceur');
  assert.equal(fini.etat, 'termine', fini && fini.erreur);
  assert.deepEqual(fini.resultat, { ecrits: 2, demandes: 2 });
  assert.ok(st.lireLignes(BRAIN, B, 'declinaisons').every((d) => d.script.startsWith('Écrit par l\'ouvrier') && d.statut === 'script-a-valider'));
});

test('les commandes du moteur et les routes de l\'interface répondent', async () => {
  const env = { ...process.env };
  const cli = (...args) => { const r = spawnSync(process.execPath, [MOTEUR, ...args, '--brain', BRAIN], { env, encoding: 'utf8' }); return { ...r, json: (() => { try { return JSON.parse(r.stdout); } catch { return null; } })() }; };
  assert.equal(cli('croissance', 'semaine', A, '--date', '2026-12-14').json.du, '2026-12-14');
  assert.equal(cli('croissance', 'ensemble').json.length, 2);
  const non = cli('croissance', 'semaine', 'entreprise-fantome');
  assert.equal(non.status, 1); assert.match(non.stderr, /n'existe pas/);
  // L'interface : sans code, rien ; avec, la liste puis le détail d'une entreprise ; une écriture ; une erreur en clair.
  const code = 'a'.repeat(48); const port = 4391;
  const serveur = spawn(process.execPath, [MOTEUR, 'interface', '--port', String(port), '--sans-ouvrir', '--brain', BRAIN], { env: { ...env, BRAIN_OS_INTERFACE_CODE: code }, stdio: 'ignore' });
  try {
    const appel = async (chemin, corps, c = code) => {
      const r = await fetch(`http://127.0.0.1:${port}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { 'x-brain-code': c, 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined });
      return { statut: r.status, json: await r.json() };
    };
    let pret = false;
    for (let i = 0; i < 60 && !pret; i += 1) { await new Promise((ok) => { setTimeout(ok, 200); }); try { pret = (await appel('/api/croissance')).statut === 200; } catch { /* pas encore */ } }
    assert.ok(pret, 'l\'interface a démarré');
    assert.equal((await appel('/api/croissance', undefined, 'b'.repeat(48))).statut, 401);
    const base = (await appel('/api/croissance')).json;
    assert.equal(base.entreprises.length, 2); assert.ok(base.formats.length >= 10);
    const detail = (await appel(`/api/croissance/entreprise?id=${A}&du=2026-12-14`)).json;
    assert.equal(detail.semaine.du, '2026-12-14'); assert.equal(detail.marque.remplies, 3); assert.ok(detail.campagnes.length >= 1);
    assert.equal((await appel('/api/croissance/entreprise?id=entreprise-fantome')).statut, 400);
    const m = await appel('/api/croissance/marque', { entreprise: B, changement: { ton: 'Posé' } });
    assert.equal(m.json.ton, 'Posé');
    const e = await appel('/api/croissance/planifier', { entreprise: B, id: 'dc-0777', date: '2026-12-15' });
    assert.equal(e.statut, 400); assert.match(e.json.erreur, /Je ne trouve pas/);
  } finally { serveur.kill(); }
});

test('deux ouvriers au même instant : un travail n\'est fait qu\'une fois', async () => {
  const d = tr.deposer(BRAIN, { type: 'scripts', entreprise: 'entreprise-course', entree: { campagne: 'c-course' }, cle: 'course:1' });
  let faits = 0;
  const lent = async (t) => { if (t.id === d.id) faits += 1; await new Promise((ok) => { setTimeout(ok, 150); }); return {}; };
  await Promise.all([tr.traiter(BRAIN, lent), tr.traiter(BRAIN, lent), tr.traiter(BRAIN, lent)]);
  assert.equal(faits, 1, 'pris par un seul');
  assert.equal(tr.listerTravaux(BRAIN, { entreprise: 'entreprise-course' }).find((x) => x.id === d.id).etat, 'termine');
});
