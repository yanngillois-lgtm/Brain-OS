// Tests de la stack technique : outils, coûts, logos, audit, factures retrouvées dans les mails.
// Un faux service de logos tourne sur 127.0.0.1 et la boîte mail est simulée : aucun vrai service n'est appelé.
// Lancer : node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(RACINE, 'plugins/brain/moteur/lib');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-stack-'));
const BRAIN = path.join(TMP, 'Mon Brain');
process.env.BRAIN_OS_PRIVE = path.join(TMP, 'prive');
fs.mkdirSync(path.join(BRAIN, '01_domaines', 'entreprise-jardin'), { recursive: true });
fs.writeFileSync(path.join(BRAIN, '01_domaines', 'entreprise-jardin', 'domaine.md'), '---\nnom: Mon projet jardin\n---\n');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n% facture d\'essai\n%%EOF\n');
const demandes = [];
const logos = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); demandes.push(u.searchParams.get('url'));
  if ((u.searchParams.get('url') || '').includes('sans-logo')) { res.writeHead(404); res.end(); return; }
  if ((u.searchParams.get('url') || '').includes('page-web')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<html>'); return; }
  res.writeHead(200, { 'content-type': 'image/png' }); res.end(PNG);
});
await new Promise((ok) => { logos.listen(0, '127.0.0.1', ok); });
process.env.BRAIN_OS_LOGOS_BASE = `http://127.0.0.1:${logos.address().port}/faviconV2`;
test.after(() => logos.close());
const charger = (f) => import(pathToFileURL(path.join(LIB, f)).href);
const JOUR = '2026-12-10';

test('le catalogue reprend les outils connus, et se cherche par nom ou par usage', async () => {
  const { catalogue, chercherCatalogue, duCatalogue } = await charger('stack.mjs');
  assert.ok(catalogue().outils.length >= 90);
  assert.equal(chercherCatalogue('canva')[0].nom, 'Canva');
  assert.ok(chercherCatalogue('emailing').length >= 2);
  assert.equal(duCatalogue({ nom: 'Mon Notion', site: 'https://www.notion.so/espace' }).nom, 'Notion');
  assert.equal(duCatalogue({ nom: 'Outil maison', site: 'https://outil-maison.exemple' }), null);
});

test('ajouter un outil : le catalogue remplit la fiche, le logo officiel arrive, le doublon est refusé', async () => {
  const { ajouterOutil, etatStack, dossierStack } = await charger('stack.mjs');
  const canva = await ajouterOutil(BRAIN, { catalogue: 'canva', formule: 'mensuel', montant: '11,99', prelevement: '2026-11-15', usage: 'semaine', debut: '2026-01-15' });
  assert.equal(canva.nom, 'Canva'); assert.equal(canva.categorie, 'design'); assert.equal(canva.montant, 11.99);
  assert.ok(canva.logo.startsWith('data:image/png;base64,'));
  assert.deepEqual(demandes, ['https://canva.com']);
  await assert.rejects(() => ajouterOutil(BRAIN, { catalogue: 'canva' }), /déjà dans ta stack/);
  await assert.rejects(() => ajouterOutil(BRAIN, { nom: 'Autre', site: 'https://www.canva.com/' }), /déjà dans ta stack/);
  // Un outil hors catalogue, sans logo trouvé : il est ajouté quand même.
  const maison = await ajouterOutil(BRAIN, { nom: 'Outil maison', site: 'sans-logo.exemple', formule: 'annuel', montant: 120, prelevement: '2026-03-01', usage: 'rarement', domaine: 'entreprise-jardin' });
  assert.equal(maison.a_un_logo, false); assert.equal(maison.site, 'https://sans-logo.exemple');
  // Une réponse qui n'est pas une image n'est jamais gardée comme logo.
  assert.equal((await ajouterOutil(BRAIN, { nom: 'Page web', site: 'page-web.exemple', formule: 'gratuit' })).a_un_logo, false);
  await assert.rejects(() => ajouterOutil(BRAIN, { nom: '' }), /besoin d'un nom/);
  await assert.rejects(() => ajouterOutil(BRAIN, { nom: 'X', site: 'javascript:alert(1)' }), /adresse/);
  await assert.rejects(() => ajouterOutil(BRAIN, { nom: 'X', releve: 'FR76 3000 6000 0112 3456 7890 189' }), /numéro de compte/);
  const e = etatStack(BRAIN, { jour: JOUR });
  assert.equal(e.outils.length, 3); assert.equal(e.sans_logo, 2);
  assert.ok(fs.existsSync(path.join(dossierStack(BRAIN), 'stack.json')));
});

test('les coûts : mensuel, annuel, prochain prélèvement, prévisionnel, promo', async () => {
  const { etatStack, lireStack, modifierOutil, prixAu, echeances } = await charger('stack.mjs');
  let e = etatStack(BRAIN, { jour: JOUR });
  assert.equal(e.totaux.mensuel, 21.99);           // 11,99 + 120 / 12
  assert.equal(e.totaux.annuel, 263.88);
  assert.equal(e.totaux.abonnements, 2); assert.equal(e.totaux.gratuits, 1);
  assert.deepEqual([e.totaux.prochain.outil, e.totaux.prochain.date, e.totaux.prochain.jours], ['Canva', '2026-12-15', 5]);
  assert.deepEqual(e.par_categorie.map((c) => [c.id, c.montant]), [['design', 11.99], ['autre', 10]]);
  assert.equal(e.previsionnel.lignes.length, 12);
  assert.equal(e.previsionnel.lignes[0].periode, '2026-12'); assert.equal(e.previsionnel.lignes[0].total, 11.99);
  assert.equal(e.previsionnel.lignes[3].total, 131.99); // mars : Canva + l'annuel
  const canva = lireStack(BRAIN).outils.find((o) => o.nom === 'Canva');
  // Un prélèvement le 31 tombe le dernier jour des mois plus courts.
  assert.deepEqual(echeances({ ...canva, prelevement: '2026-01-31', debut: '' }, '2027-02-01', '2027-02-28').map((x) => x.date), ['2027-02-28']);
  // Une promo jusqu'au 1er février : le prix promo d'ici là, le prix normal ensuite.
  const promo = modifierOutil(BRAIN, canva.id, { promo: { montant: 5, jusqu_au: '2027-02-01', nom: 'Bienvenue' } });
  assert.equal(prixAu(promo, '2026-12-15'), 5); assert.equal(prixAu(promo, '2027-02-15'), 11.99);
  e = etatStack(BRAIN, { jour: JOUR });
  assert.equal(e.previsionnel.lignes[0].total, 5); assert.equal(e.previsionnel.lignes[2].total, 11.99);
  modifierOutil(BRAIN, canva.id, { promo: null });
  // Un changement de tarif garde l'ancien.
  const change = modifierOutil(BRAIN, canva.id, { montant: 13 });
  assert.deepEqual(change.anciens_tarifs.map((a) => [a.montant, a.formule]), [[11.99, 'mensuel']]);
  modifierOutil(BRAIN, canva.id, { montant: 11.99 });
  // En pause ou archivé : il ne coûte plus rien.
  assert.equal(modifierOutil(BRAIN, canva.id, { statut: 'pause' }).mensuel, 0);
  modifierOutil(BRAIN, canva.id, { statut: 'actif' });
  assert.throws(() => modifierOutil(BRAIN, canva.id, { formule: 'hebdo' }), /refusée/);
  assert.throws(() => modifierOutil(BRAIN, 'inconnu', { nom: 'x' }), /inconnu/);
});

test('l\'audit : part du chiffre d\'affaires, doublon payant, outil payé pour rien', async () => {
  const { audit, ajouterOutil, reglerChiffreAffaires, retirerOutil, lireStack } = await charger('stack.mjs');
  assert.ok(audit(BRAIN, JOUR).constats.some((c) => /chiffre d'affaires/.test(c.titre) && c.niveau === 'a-faire'));
  const a = reglerChiffreAffaires(BRAIN, 100);
  assert.equal(a.chiffre_affaires, 100);
  const avec = audit(BRAIN, JOUR);
  assert.ok(avec.constats.some((c) => c.niveau === 'alerte'));                       // 21,99 € pour 100 € de chiffre
  assert.ok(avec.constats.some((c) => /Outil maison : payé mais rarement utilisé/.test(c.titre)));
  assert.ok(avec.score < 70);
  // Deux assistants IA payants : un doublon.
  const chat = await ajouterOutil(BRAIN, { catalogue: 'chatgpt', formule: 'mensuel', montant: 20, usage: 'jour' }, { logo: false });
  const claude = await ajouterOutil(BRAIN, { catalogue: 'claude', formule: 'mensuel', montant: 18, usage: 'jour' }, { logo: false });
  const d = audit(BRAIN, JOUR).constats.find((c) => /^Doublon/.test(c.titre));
  assert.match(d.detail, /ChatGPT, Claude/); assert.match(d.detail, /18 €/);
  // Retirer un outil ne l'efface pas : il part dans les archives du fichier.
  assert.deepEqual(retirerOutil(BRAIN, claude.id), { retire: 'Claude' });
  retirerOutil(BRAIN, chat.id);
  const s = lireStack(BRAIN);
  assert.equal(s.outils.length, 3); assert.deepEqual(s.retires.map((o) => o.nom).sort(), ['ChatGPT', 'Claude']);
});

test('le logo se téléverse et se récupère ; l\'ancien est gardé', async () => {
  const { poserLogoOutil, recupererLogos, lireStack, dossierStack } = await charger('stack.mjs');
  const canva = lireStack(BRAIN).outils.find((o) => o.nom === 'Canva');
  assert.ok(poserLogoOutil(BRAIN, canva.id, `data:image/png;base64,${PNG.toString('base64')}`).a_un_logo);
  assert.equal(fs.readdirSync(path.join(dossierStack(BRAIN), 'logos', 'archives')).length, 1);
  assert.throws(() => poserLogoOutil(BRAIN, canva.id, Buffer.from('<svg/>').toString('base64')), /image/);
  assert.deepEqual(await recupererLogos(BRAIN), { demandes: 2, trouves: 0 });
});

// ---------- Les factures dans les mails : une boîte simulée ----------
const b64 = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const mail = (id, de, objet, corps, pieces, date = '2026-11-16T09:00:00Z') => ({ id, internalDate: String(Date.parse(date)), snippet: corps.slice(0, 80), payload: { mimeType: 'multipart/mixed', headers: [{ name: 'From', value: de }, { name: 'Subject', value: objet }],
  parts: [{ mimeType: 'text/plain', body: { data: b64(corps) } }, ...pieces.map(([nom, piece, taille = 1200]) => ({ mimeType: 'application/pdf', filename: nom, body: { attachmentId: piece, size: taille } }))] } });
const BOITE = {
  f1: mail('f1', 'Canva <billing@canva.com>', 'Votre facture Canva', 'Merci. Sous-total 9,99 €. Total TTC : 11,99 € payé par carte.', [['Invoice-0042.pdf', 'p1']]),
  f2: mail('f2', 'Inconnu <compta@fournisseur-inconnu.fr>', 'Facture de novembre', 'Montant 49,00 EUR', [['facture-nov.pdf', 'p2'], ['conditions.docx', 'p3']]),
  f3: mail('f3', 'Ami <ami@exemple.fr>', 'Photos du week-end', 'Voici les photos', [['plage.pdf', 'p4']]),
  f4: mail('f4', 'Piège <x@exemple.fr>', 'Ta facture', 'Total 10,00 €', [['facture.pdf', 'p5']]),
};
const PIECES = { p1: PDF, p2: PDF, p5: Buffer.from('<html>pas un pdf</html>') };
const vus = [];
const appel = async (compte, methode, url) => {
  vus.push(`${compte} ${new URL(url).pathname}`);
  const m = /\/messages(?:\/([^/]+))?(?:\/attachments\/([^/]+))?$/.exec(new URL(url).pathname);
  if (!m[1]) return { messages: Object.keys(BOITE).map((id) => ({ id })) };
  if (m[2]) return { data: b64(PIECES[m[2]] || Buffer.alloc(0)) };
  return BOITE[m[1]] || Promise.reject(new Error('introuvable'));
};
const comptes = ['yann@exemple.fr'];

test('chercher dans les mails : les factures sont repérées, rattachées à l\'outil, et rien n\'est téléchargé', async () => {
  const { chercherFactures, devinerMontant, outilPour } = await charger('stack-factures.mjs');
  const { lireStack, dossierStack } = await charger('stack.mjs');
  const r = await chercherFactures(BRAIN, { appel, comptes });
  assert.deepEqual(r.trouvees.map((t) => t.nom_fichier).sort(), ['Invoice-0042.pdf', 'facture-nov.pdf', 'facture.pdf']);
  const canva = r.trouvees.find((t) => t.message === 'f1');
  assert.equal(canva.outil_nom, 'Canva'); assert.equal(canva.montant, 11.99); assert.equal(canva.periode, '2026-11'); assert.equal(canva.deja, false);
  assert.equal(r.trouvees.find((t) => t.message === 'f2').outil, '');
  assert.equal(vus.some((v) => v.includes('/attachments/')), false);
  assert.equal(fs.existsSync(path.join(dossierStack(BRAIN), 'factures')), false);
  assert.equal(devinerMontant('Abonnement 1 234,50 € puis 12 €'), 1234.5); assert.equal(devinerMontant('rien ici'), 0);
  // Les alias : une facture d'OpenAI va à ChatGPT.
  assert.equal(outilPour([{ id: 'a', nom: 'ChatGPT', site: 'https://chatgpt.com' }], 'OpenAI <billing@openai.com>', 'Receipt').id, 'a');
  assert.equal(outilPour(lireStack(BRAIN).outils, 'ami@exemple.fr', 'Bonjour'), null);
  // Une boîte en panne n'arrête pas la recherche.
  const panne = await chercherFactures(BRAIN, { comptes: ['a@x.fr'], appel: async () => { throw new Error('boîte injoignable'); } });
  assert.deepEqual(panne.trouvees, []); assert.match(panne.erreurs[0].message, /injoignable/);
});

test('récupérer : le fichier est rangé dans le Brain, un faux PDF est écarté, rien ne part en automatique', async () => {
  const { recupererFactures, chercherFactures, fichierFacture, modifierFacture, retirerFacture, deposerFacture } = await charger('stack-factures.mjs');
  const { lireStack, etatStack, dossierStack, audit } = await charger('stack.mjs');
  const canva = lireStack(BRAIN).outils.find((o) => o.nom === 'Canva');
  const choix = [{ compte: 'yann@exemple.fr', message: 'f1', piece: 'p1', outil: canva.id, periode: '2026-11', montant: 11.99 }, { compte: 'yann@exemple.fr', message: 'f4', piece: 'p5', outil: '', periode: '2026-11', montant: 10, nom_fichier: 'facture.pdf' }, { compte: 'autre@exemple.fr', message: 'f2', piece: 'p2', nom_fichier: 'facture-nov.pdf' }];
  process.env.BRAIN_OS_AUTOMATIQUE = '1';
  await assert.rejects(() => recupererFactures(BRAIN, choix, { appel, comptes }), /seulement quand tu es là/);
  delete process.env.BRAIN_OS_AUTOMATIQUE;
  const r = await recupererFactures(BRAIN, choix, { appel, comptes });
  assert.equal(r.rangees.length, 1); assert.equal(r.rangees[0].outil_nom, 'Canva'); assert.equal(r.rangees[0].fichier, undefined);
  assert.deepEqual(r.ecartees.map((e) => e.raison).map((x) => (/PDF ou une image/.test(x) ? 'faux' : /pas reliée/.test(x) ? 'boite' : x)), ['faux', 'boite']);
  const f = lireStack(BRAIN).factures[0];
  assert.match(f.fichier, /^factures\/2026\/2026-11-canva-[a-f0-9]{12}\.pdf$/);
  assert.ok(fs.readFileSync(path.join(dossierStack(BRAIN), f.fichier)).equals(PDF));
  assert.equal(fichierFacture(BRAIN, f.id).type, 'application/pdf');
  // La même pièce n'est pas prise deux fois, et la recherche la montre comme déjà là.
  assert.equal((await recupererFactures(BRAIN, [choix[0]], { appel, comptes })).ecartees[0].raison, 'déjà récupérée');
  assert.equal((await chercherFactures(BRAIN, { appel, comptes })).trouvees.find((t) => t.message === 'f1').deja, true);
  // La facture compte dans les dépenses réelles, et l'audit ne la réclame plus.
  assert.equal(etatStack(BRAIN, { jour: JOUR }).depenses.find((d) => d.periode === '2026-11').reel, 11.99);
  assert.equal(audit(BRAIN, JOUR).constats.some((c) => /facture\(s\) du mois dernier/.test(c.titre) && /Canva/.test(c.detail)), false);
  assert.equal(modifierFacture(BRAIN, f.id, { montant: '12,50', periode: '2026-10' }).montant, 12.5);
  assert.throws(() => modifierFacture(BRAIN, f.id, { periode: '2026-13' }), /mois/);
  // Un dépôt à la main, puis un retrait : le fichier part dans les archives.
  const d = deposerFacture(BRAIN, PDF, { nom: 'recu.pdf', periode: '2026-12', montant: 30 });
  assert.equal(d.source, 'depot');
  assert.throws(() => deposerFacture(BRAIN, Buffer.from('MZ programme'), { nom: 'facture.pdf' }), /PDF ou une image/);
  retirerFacture(BRAIN, d.id);
  assert.equal(lireStack(BRAIN).factures.length, 1);
  assert.equal(fs.readdirSync(path.join(dossierStack(BRAIN), 'factures', 'archives')).length, 1);
  // Un chemin trafiqué dans le fichier ne fait rien ouvrir ailleurs.
  const s = lireStack(BRAIN); s.factures[0].fichier = '../../../01_domaines/entreprise-jardin/domaine.md';
  fs.writeFileSync(path.join(dossierStack(BRAIN), 'stack.json'), JSON.stringify(s));
  assert.throws(() => fichierFacture(BRAIN, f.id), /introuvable/);
});
