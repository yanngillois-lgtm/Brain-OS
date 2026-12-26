// Tests du pont vers le moteur d'emailing (lot 1). Un faux espace en ligne tourne sur 127.0.0.1 : aucun vrai site n'est appelé.
// Lancer : node --test tests/emailing.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-emailing-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
delete process.env.BRAIN_OS_AUTOMATIQUE;
const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);

// ---------- Le faux espace en ligne ----------
const CLE = 'bos_cle-de-test-0123456789abcdef';
const recus = [];
let derniere = null; let version = 0;
const faux = http.createServer((req, res) => {
  let corps = ''; req.on('data', (d) => { corps += d; });
  req.on('end', () => {
    const b = JSON.parse(corps || '{}');
    const r = (statut, x) => { res.writeHead(statut, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    if (req.headers['x-cockpit-key'] !== CLE) return r(401, { success: false, error: 'Clé invalide.', code: 'KEY_INVALID' });
    if (b.action === 'bridge.hello') return r(200, { success: true, contract: 'cockpit-bridge/1', app: 'incubateur', actions: ['bridge.hello', 'bridge.contexte'], cle: { scopes: ['contexte'], expires_at: null }, entreprise: { name: null } });
    if (b.action === 'bridge.contexte') {
      recus.push(b.contexte);
      const identique = derniere === b.contexte.empreinte;
      if (!identique) { version += 1; derniere = b.contexte.empreinte; }
      return r(200, { success: true, recu: { entreprise_id: b.contexte.entreprise.id, version, identique } });
    }
    return r(400, { success: false, error: 'Action inconnue.' });
  });
});
await new Promise((ok) => { faux.listen(0, '127.0.0.1', ok); });
const URL_PONT = `http://127.0.0.1:${faux.address().port}/functions/brainBridge`;

const { installer, creerDomaine } = await charger('squelette.mjs');
installer(BRAIN, { prenom: 'Essai', assistant: 'Jarvis' });
creerDomaine(BRAIN, { nom: 'Jardin Essai', resume: 'Entreprise d’essai' }, { silencieux: true });
const DOM = path.join(BRAIN, '01_domaines', 'entreprise-jardin-essai');
const ecrire = (relatif, texte) => { const f = path.join(BRAIN, relatif); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, texte); };
ecrire('01_domaines/entreprise-jardin-essai/departements/direction/objectifs.md',
  '---\ntype: objectifs\n---\n# Objectifs\n\n<!-- note interne -->\n- 30 clients en 2027\n- Écrire à lea@exemple.fr ou au 06 12 34 56 78\n- clé sk-abcdefghijklmnopqrstuvwxyz\n');
ecrire('01_domaines/entreprise-jardin-essai/decisions.md',
  '# Décisions\n\n## Journal\n\n## 2026-12-20 Prix du potager clé en main\n- statut: active\n- partage: oui\n- Décision : 490 € le potager installé\n- Pourquoi : marge interne de 40 %\n\n## 2026-12-21 Choix interne\n- statut: active\n- Décision : rester discret sur le fournisseur\n');
const { ajouter } = await charger('donnees.mjs');
ajouter(BRAIN, 'produits', { nom: 'Potager clé en main', domaine: 'entreprise-jardin-essai', prix: 490, type: 'service', statut: 'actif', description: 'Installé en une journée.' });
ajouter(BRAIN, 'produits', { nom: 'Autre entreprise', domaine: 'entreprise-ailleurs', prix: 10, type: 'produit', statut: 'actif' });

const e = await charger('emailing.mjs');
test.after(() => { faux.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('emailing : le résumé ne garde que ce qui est autorisé, sans adresse, téléphone ni clé', () => {
  const c = e.construireContexte(BRAIN, 'Jardin Essai');
  assert.equal(c.format, 'brain-contexte/1');
  assert.deepEqual(c.entreprise, { id: 'jardin-essai', nom: 'Jardin Essai' });
  assert.match(c.objectifs, /30 clients en 2027/);
  assert.doesNotMatch(c.objectifs, /lea@exemple\.fr|06 12 34 56 78|sk-abc|note interne/);
  assert.deepEqual(c.offres, [{ nom: 'Potager clé en main', prix: 490, type: 'service', statut: 'actif', description: 'Installé en une journée.' }], 'seules les offres de cette entreprise');
  assert.deepEqual(c.decisions, [{ date: '2026-12-20', titre: 'Prix du potager clé en main', decision: '490 € le potager installé' }], 'seules les décisions marquées « partage: oui », sans leur « pourquoi »');
  assert.match(c.empreinte, /^[0-9a-f]{64}$/);
  assert.ok(c.sources.every((s) => !s.chemin.includes('vie-perso') && !s.chemin.includes('finances')));
  assert.deepEqual(Object.keys(c).sort(), ['decisions', 'empreinte', 'entreprise', 'format', 'genere_le', 'objectifs', 'offres', 'projets', 'sources']);
  assert.equal(e.construireContexte(BRAIN, 'Jardin Essai').empreinte, c.empreinte, 'même contenu, même empreinte');
});

test('emailing : une partie de vie ne se partage jamais', () => {
  assert.throws(() => e.construireContexte(BRAIN, 'vie-perso'), /Seule une entreprise|inconnue/);
});

test('emailing : rien ne part sans lien ni accord, puis seulement l\'entreprise accordée', async () => {
  await assert.rejects(() => e.envoyer(BRAIN), /relié à aucun espace/);
  await assert.rejects(() => e.relier(BRAIN, { url: URL_PONT, cle: 'mauvaise-cle-0123456789abcdef' }), /refusé/);
  const r = await e.relier(BRAIN, { url: URL_PONT, cle: CLE });
  assert.equal(r.relie, true);
  assert.equal(fs.readFileSync(path.join(BRAIN, '00_systeme/emailing.json'), 'utf8').includes(CLE), false, 'la clé n\'est jamais dans le Brain');
  assert.ok(fs.existsSync(path.join(process.env.BRAIN_OS_PRIVE, 'emailing/cle.json')));
  assert.deepEqual(await e.envoyer(BRAIN), { envoyes: 0, faits: [], erreurs: [] }, 'aucune entreprise accordée : rien ne part');
  await assert.rejects(() => e.envoyer(BRAIN, { domaine: 'Jardin Essai' }), /pas accordé/);
  e.partager(BRAIN, 'Jardin Essai', true);
  const a = await e.envoyer(BRAIN);
  assert.equal(a.envoyes, 1); assert.equal(a.faits[0].version, 1); assert.equal(a.faits[0].identique, false);
  const b = await e.envoyer(BRAIN);
  assert.equal(b.faits[0].identique, true, 'un résumé inchangé n\'est pas recopié');
  assert.equal(recus.length, 2);
  const journal = fs.readFileSync(path.join(BRAIN, '04_espace-de-travail/emailing-envois.jsonl'), 'utf8');
  assert.doesNotMatch(journal, /30 clients|Potager/, 'le journal ne garde pas le contenu');
  const etat = e.etatEmailing(BRAIN);
  assert.equal(etat.relie, true); assert.equal(etat.entreprises[0].dernier_envoi.version, 1);
});

test('emailing : depuis une routine, on envoie ce qui est accordé mais on n\'accorde rien', async () => {
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  try {
    assert.throws(() => e.partager(BRAIN, 'Jardin Essai', false), /seulement quand tu es là/);
    await assert.rejects(() => e.relier(BRAIN, { url: URL_PONT, cle: CLE }), /seulement quand tu es là/);
    const r = await e.envoyer(BRAIN);
    assert.equal(r.envoyes, 1);
  } finally { delete process.env.BRAIN_OS_AUTOMATIQUE; }
  e.partager(BRAIN, 'Jardin Essai', false);
  assert.deepEqual(await e.envoyer(BRAIN), { envoyes: 0, faits: [], erreurs: [] }, 'partage retiré : plus rien ne part');
  e.delier(BRAIN);
  assert.equal(e.etatEmailing(BRAIN).relie, false);
});
