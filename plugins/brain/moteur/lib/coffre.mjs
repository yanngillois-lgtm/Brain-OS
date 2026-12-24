// Brain OS — le coffre : chiffrement, sauvegardes, recherche de secrets et synchronisation GitHub.
// Chiffrement AES-256-GCM avec une clé de 32 octets gardée hors du Brain (dossier privé de la machine).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import {
  CHEMINS_SENSIBLES, config, dateLocale, heureLocale, dossierPrive, erreur, estMediaDeMediatheque, etat, existe, lire, ecrire, parcourir, sauverEtat, tailleLisible,
} from './base.mjs';

const MAGIE = Buffer.from('BRAINOS1');
const TAILLE_MAX = 50 * 1024 * 1024; // au-delà, un fichier est un média lourd : il se sauvegarde par simple copie

// --- La clé --------------------------------------------------------------------------------

function fichierCle() { return path.join(dossierPrive(), 'cle-coffre'); }
export function cleExiste() { return existe(fichierCle()); }

export function lireCle() {
  if (!cleExiste()) erreur('Aucune clé de coffre sur cet ordinateur. Crée-la avec « coffre cle », ou remets celle de ton kit de récupération.');
  const hex = lire(fichierCle()).replace(/[^0-9a-fA-F]/g, '');
  if (hex.length !== 64) erreur('La clé du coffre est abîmée. Remets celle de ton kit de récupération.');
  return Buffer.from(hex, 'hex');
}

export function creerCle() {
  if (cleExiste()) return { creee: false, kit: path.join(dossierPrive(), 'kit-de-recuperation.html') };
  fs.mkdirSync(dossierPrive(), { recursive: true });
  const hex = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(fichierCle(), hex + '\n', { mode: 0o600 });
  const groupes = hex.match(/.{4}/g);
  const lignes = [];
  for (let i = 0; i < groupes.length; i += 4) lignes.push(groupes.slice(i, i + 4).join(' '));
  const kit = path.join(dossierPrive(), 'kit-de-recuperation.html');
  fs.writeFileSync(kit, `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Kit de récupération Brain OS</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;line-height:1.5}pre{font-size:20px;letter-spacing:2px;border:2px solid #000;padding:16px}</style>
<h1>Kit de récupération de mon Brain</h1>
<p>Créé le ${dateLocale()}. <strong>Imprime cette page et range-la chez toi</strong>, loin de ton ordinateur. Ne la garde pas en photo et ne l'envoie à personne.</p>
<p>Cette clé ouvre toutes tes sauvegardes chiffrées. Sans elle, une sauvegarde est illisible, même par toi.</p>
<pre>${lignes.join('\n')}</pre>
<h2>Pour récupérer mon Brain sur un nouvel ordinateur</h2>
<ol><li>Installe Brain OS.</li><li>Dis à ton assistant : « restaure mon Brain ». Il t'explique où recopier cette clé.</li><li>Recopie les 64 caractères ci-dessus dans le fichier qu'il t'indique. Ne les dicte pas et ne les écris pas dans la conversation.</li></ol>
</html>\n`, { mode: 0o600 });
  return { creee: true, kit };
}

// --- Chiffrer et déchiffrer ----------------------------------------------------------------

export function chiffrer(clair, cle) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle, iv);
  const corps = Buffer.concat([c.update(clair), c.final()]);
  return Buffer.concat([MAGIE, iv, c.getAuthTag(), corps]);
}
export function dechiffrer(tampon, cle) {
  if (tampon.length < 36 || !tampon.subarray(0, 8).equals(MAGIE)) erreur('Ce fichier n\'est pas une sauvegarde Brain OS.');
  const d = crypto.createDecipheriv('aes-256-gcm', cle, tampon.subarray(8, 20));
  d.setAuthTag(tampon.subarray(20, 36));
  try { return Buffer.concat([d.update(tampon.subarray(36)), d.final()]); }
  catch { erreur('Impossible d\'ouvrir cette sauvegarde : la clé n\'est pas la bonne, ou le fichier est abîmé.'); }
}

function empreinte(b) { return crypto.createHash('sha256').update(b).digest('hex'); }

function emballer(racine, relatifs) {
  const fiches = [];
  const morceaux = [];
  const ignores = [];
  for (const r of relatifs) {
    const abs = path.join(racine, r);
    const s = fs.statSync(abs);
    if (s.size > TAILLE_MAX) { ignores.push({ chemin: r, taille: s.size }); continue; }
    const contenu = fs.readFileSync(abs);
    fiches.push({ chemin: r, taille: contenu.length, sha256: empreinte(contenu) });
    morceaux.push(contenu);
  }
  const manifeste = Buffer.from(JSON.stringify({ version: 1, date: new Date().toISOString(), fichiers: fiches }), 'utf8');
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(manifeste.length);
  return { clair: zlib.gzipSync(Buffer.concat([longueur, manifeste, ...morceaux])), fiches, ignores };
}
function deballer(clair) {
  const brut = zlib.gunzipSync(clair);
  const n = brut.readUInt32BE(0);
  const manifeste = JSON.parse(brut.subarray(4, 4 + n).toString('utf8'));
  let position = 4 + n;
  const fichiers = manifeste.fichiers.map((f) => {
    const contenu = brut.subarray(position, position + f.taille);
    position += f.taille;
    return { ...f, contenu };
  });
  return { manifeste, fichiers };
}

function fichiersDuBrain(brain, { seulementSensibles = false, aPart = null } = {}) {
  const liste = [];
  for (const e of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', '.brouillons', 'sauvegardes']) })) {
    if (e.dossier) continue;
    const sensible = CHEMINS_SENSIBLES.some((p) => e.rel === p || e.rel.startsWith(p + '/'));
    if (seulementSensibles && !sensible) continue;
    // Les fichiers de la médiathèque sont trop nombreux et trop lourds pour le coffre : ils ont leur propre copie.
    if (estMediaDeMediatheque(e.rel)) { if (aPart) { aPart.fichiers += 1; try { aPart.octets += fs.statSync(e.abs).size; } catch { /* disparu entre-temps */ } } continue; }
    liste.push(e.rel);
  }
  return liste;
}

// --- Sauvegarde complète -------------------------------------------------------------------

export function sauvegarder(brain, { vers, garder = 14 } = {}) {
  const e = etat(brain);
  const cible = path.resolve(vers || (e.sauvegarde && e.sauvegarde.lieu) || '');
  if (!vers && !(e.sauvegarde && e.sauvegarde.lieu)) erreur('Dis-moi où ranger la sauvegarde (--vers <dossier>) : un dossier de ton cloud chiffré, ou un disque externe.');
  if (cible.startsWith(path.resolve(brain) + path.sep) || cible === path.resolve(brain)) erreur('La sauvegarde doit aller hors du dossier du Brain.');
  creerCle();
  const aPart = { fichiers: 0, octets: 0 };
  const { clair, fiches, ignores } = emballer(brain, fichiersDuBrain(brain, { aPart }));
  const coffre = chiffrer(clair, lireCle());
  fs.mkdirSync(cible, { recursive: true });
  const nom = `brain-${dateLocale()}-${heureLocale().replace(':', '')}.coffre`;
  fs.writeFileSync(path.join(cible, nom), coffre);
  // On garde les dernières sauvegardes seulement.
  const anciennes = fs.readdirSync(cible).filter((f) => /^brain-\d{4}-\d{2}-\d{2}-\d{4}\.coffre$/.test(f)).sort().reverse().slice(Number(garder) || 14);
  for (const f of anciennes) fs.rmSync(path.join(cible, f));
  e.sauvegarde = { ...(e.sauvegarde || {}), lieu: cible, derniere: new Date().toISOString(), fichier: nom, fichiers: fiches.length, taille: coffre.length };
  sauverEtat(brain, e);
  return { fichier: path.join(cible, nom), fichiers: fiches.length, taille: tailleLisible(coffre.length), medias_lourds_non_inclus: ignores.map((i) => `${i.chemin} (${tailleLisible(i.taille)})`),
    ...(aPart.fichiers ? { mediatheque_a_part: `${aPart.fichiers} fichier${aPart.fichiers > 1 ? 's' : ''} de la médiathèque (${tailleLisible(aPart.octets)}) ne sont pas dans ce coffre : ils se protègent avec « brain mediatheque copier --vers <dossier> ».` } : {}),
    anciennes_retirees: anciennes.length };
}

function derniereSauvegarde(dossier) {
  if (!existe(dossier)) erreur(`Dossier de sauvegarde introuvable : ${dossier}`);
  if (fs.statSync(dossier).isFile()) return dossier;
  const f = fs.readdirSync(dossier).filter((x) => /^brain-.*\.coffre$/.test(x)).sort().pop();
  if (!f) erreur(`Aucune sauvegarde dans ${dossier}.`);
  return path.join(dossier, f);
}

// Le test de restauration : on rouvre vraiment la sauvegarde et on vérifie chaque fichier.
export function testerRestauration(brain, { depuis } = {}) {
  const e = etat(brain);
  const source = derniereSauvegarde(path.resolve(depuis || (e.sauvegarde && e.sauvegarde.lieu) || ''));
  const { fichiers } = deballer(dechiffrer(fs.readFileSync(source), lireCle()));
  const abimes = fichiers.filter((f) => empreinte(f.contenu) !== f.sha256).map((f) => f.chemin);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-test-'));
  for (const f of fichiers.slice(0, 200)) ecrire(path.join(tmp, f.chemin), f.contenu, { ecraser: true });
  const relus = fichiers.slice(0, 200).filter((f) => !existe(path.join(tmp, f.chemin))).length;
  fs.rmSync(tmp, { recursive: true, force: true });
  const ok = abimes.length === 0 && relus === 0 && existeDans(fichiers, '00_systeme/brain.json');
  e.sauvegarde = { ...(e.sauvegarde || {}), test: { date: new Date().toISOString(), ok, fichiers: fichiers.length } };
  sauverEtat(brain, e);
  return { sauvegarde: source, fichiers: fichiers.length, ok, abimes };
}
function existeDans(fichiers, chemin) { return fichiers.some((f) => f.chemin === chemin); }

export function restaurer({ depuis, vers }) {
  if (!depuis || !vers) erreur('Il faut --depuis <sauvegarde ou dossier> et --vers <dossier vide>.');
  const cible = path.resolve(vers);
  if (existe(cible) && fs.readdirSync(cible).length) erreur(`Le dossier ${cible} n'est pas vide. Choisis un dossier vide : rien n'est jamais écrasé.`);
  const source = derniereSauvegarde(path.resolve(depuis));
  const { fichiers } = deballer(dechiffrer(fs.readFileSync(source), lireCle()));
  for (const f of fichiers) ecrire(path.join(cible, f.chemin), f.contenu, { ecraser: true });
  return { restaure: cible, fichiers: fichiers.length, depuis: source };
}

// --- Le coffre des parties sensibles (pour GitHub) -----------------------------------------

export function sceller(brain) {
  const relatifs = fichiersDuBrain(brain, { seulementSensibles: true });
  if (!relatifs.length) return { scelle: false, raison: 'aucune partie sensible' };
  creerCle();
  const { clair, fiches } = emballer(brain, relatifs);
  const signature = empreinte(Buffer.from(JSON.stringify(fiches.map((f) => [f.chemin, f.sha256]))));
  const e = etat(brain);
  const cible = path.join(brain, 'sauvegardes/sensibles.coffre');
  if (e.coffre && e.coffre.empreinte === signature && existe(cible)) return { scelle: false, raison: 'rien n\'a changé', fichiers: fiches.length };
  ecrire(cible, chiffrer(clair, lireCle()), { ecraser: true });
  e.coffre = { empreinte: signature, date: new Date().toISOString(), fichiers: fiches.length };
  sauverEtat(brain, e);
  return { scelle: true, fichiers: fiches.length, fichier: 'sauvegardes/sensibles.coffre' };
}

export function ouvrir(brain, { ecraser = false } = {}) {
  const source = path.join(brain, 'sauvegardes/sensibles.coffre');
  if (!existe(source)) erreur('Aucun coffre de parties sensibles dans ce Brain (sauvegardes/sensibles.coffre).');
  const { fichiers } = deballer(dechiffrer(fs.readFileSync(source), lireCle()));
  let ecrits = 0;
  for (const f of fichiers) if (ecrire(path.join(brain, f.chemin), f.contenu, { ecraser })) ecrits += 1;
  return { fichiers: fichiers.length, ecrits, gardes: fichiers.length - ecrits };
}

// --- Recherche de secrets ------------------------------------------------------------------

const MOTIFS = [
  ['clé Anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['clé OpenAI', /sk-(?:proj-)?[A-Za-z0-9_-]{32,}/],
  ['jeton GitHub', /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}/],
  ['clé Stripe', /(?:sk|rk)_live_[A-Za-z0-9]{16,}/],
  ['clé AWS', /AKIA[0-9A-Z]{16}/],
  ['jeton Slack', /xox[baprs]-[A-Za-z0-9-]{10,}/],
  ['jeton Telegram', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
  ['clé privée', /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/],
  ['clé Google', /AIza[0-9A-Za-z_-]{35}/],
  ['IBAN', /\b[A-Z]{2}\d{2}(?: ?[0-9A-Z]{4}){3,7}(?: ?[0-9A-Z]{1,3})?\b/],
  ['numéro de carte', /\b(?:\d{4}[ -]){3}\d{4}\b/],
  ['mot de passe', /(?:mot[ _-]?de[ _-]?passe|password|passwd|mdp)\s*[:=]\s*(?=\S*\d)(?=\S*[A-Za-z])\S{8,}/i],
];

export function chercherSecrets(brain, relatifs) {
  const liste = relatifs || fichiersDuBrain(brain);
  const trouves = [];
  for (const r of liste) {
    if (/\.(coffre|png|jpe?g|gif|webp|mp4|mov|mp3|wav|pdf|zip|onnx|bin)$/i.test(r) || r.startsWith('00_systeme/moteur/')) continue;
    const abs = path.join(brain, r);
    let texte;
    try { if (fs.statSync(abs).size > 2 * 1024 * 1024) continue; texte = fs.readFileSync(abs, 'utf8'); } catch { continue; }
    const lignes = texte.split(/\r?\n/);
    lignes.forEach((ligne, i) => {
      for (const [type, motif] of MOTIFS) {
        if (motif.test(ligne)) { trouves.push({ chemin: r, ligne: i + 1, type }); break; } // jamais la valeur elle-même
      }
    });
  }
  return trouves;
}

// --- Synchronisation GitHub ----------------------------------------------------------------

function git(brain, args) {
  const r = spawnSync('git', args, { cwd: brain, encoding: 'utf8' });
  return { ok: r.status === 0, sortie: (r.stdout || '').trim(), erreur: (r.stderr || '').trim(), absent: Boolean(r.error) };
}

// Ce qui reste sur l'ordinateur : la file des accords garde le contenu exact des messages en attente (un état de passage).
export const SEULEMENT_LOCAUX = ['04_espace-de-travail/accords.json'];

export function protegerGit(brain) {
  const f = path.join(brain, '.gitignore');
  const actuel = existe(f) ? lire(f) : '';
  const lignes = actuel.split(/\r?\n/);
  // Un fichier provisoire resté là après un plantage n'a rien à faire sur GitHub.
  if (existe(f) && !lignes.includes('*.provisoire')) { ecrire(f, actuel.replace(/\n*$/, '\n') + '\n# Fichiers provisoires d\'une écriture interrompue\n*.provisoire\n', { ecraser: true }); return protegerGit(brain); }
  const locaux = SEULEMENT_LOCAUX.map((p) => '/' + p).filter((p) => !lignes.includes(p));
  if (existe(f) && locaux.length) { ecrire(f, actuel.replace(/\n*$/, '\n') + '\n# Gardé sur l\'ordinateur seulement (contenu des actions qui attendent ton accord)\n' + locaux.join('\n') + '\n', { ecraser: true }); return protegerGit(brain); }
  const manquantes = CHEMINS_SENSIBLES.map((p) => '/' + p).filter((p) => !lignes.includes(p));
  if (manquantes.length) {
    ecrire(f, actuel.replace(/\n*$/, '\n') + '\n# Parties sensibles : jamais en clair sur GitHub (elles partent chiffrées dans sauvegardes/sensibles.coffre)\n' + manquantes.join('\n') + '\n', { ecraser: true });
  }
  return manquantes;
}

export function synchroniser(brain, { message, sansPousser = false } = {}) {
  const test = git(brain, ['rev-parse', '--is-inside-work-tree']);
  if (test.absent) erreur('git n\'est pas installé sur cet ordinateur.');
  if (!test.ok) erreur('Ce Brain n\'est pas encore suivi par git. Lance « git init » dans le dossier du Brain.');
  const ajoutees = protegerGit(brain);
  // Si une partie sensible était déjà suivie par git, on la retire du suivi (le fichier reste sur l'ordinateur).
  const suivis = git(brain, ['ls-files', '--', ...CHEMINS_SENSIBLES, ...SEULEMENT_LOCAUX]).sortie.split(/\r?\n/).filter(Boolean);
  if (suivis.length) git(brain, ['rm', '-r', '--cached', '--quiet', '--', ...suivis]);
  const coffre = cleExiste() || fichiersDuBrain(brain, { seulementSensibles: true }).length ? sceller(brain) : { scelle: false };
  const statut = git(brain, ['status', '--porcelain', '-uall']).sortie.split(/\r?\n/).filter(Boolean);
  const fichiers = statut.filter((l) => !l.startsWith(' D') && !l.startsWith('D ')).map((l) => l.slice(3).replace(/^"|"$/g, '').split(' -> ').pop());
  const secrets = chercherSecrets(brain, fichiers.filter((f) => existe(path.join(brain, f))));
  if (secrets.length) {
    return { envoye: false, raison: 'Des secrets ont été trouvés : rien n\'a été envoyé. Retire-les des fichiers (une clé reste dans l\'outil qui la garde), puis relance.', secrets };
  }
  if (!statut.length) return { envoye: false, raison: 'Rien de nouveau à sauvegarder.', coffre };
  git(brain, ['add', '-A']);
  const c = git(brain, ['commit', '-q', '-m', message || `Brain : sauvegarde du ${dateLocale()} à ${heureLocale()}`]);
  if (!c.ok) return { envoye: false, raison: `Le commit a échoué : ${c.erreur || c.sortie}` };
  let pousse = 'pas de copie GitHub configurée';
  if (!sansPousser && git(brain, ['remote', 'get-url', 'origin']).ok) {
    const p = git(brain, ['push', '-q', '-u', 'origin', 'HEAD']);
    pousse = p.ok ? 'envoyé sur GitHub' : `commit fait, mais l'envoi a échoué : ${p.erreur.split(/\r?\n/).pop()}`;
  }
  const e = etat(brain);
  e.synchronisation = { date: new Date().toISOString(), fichiers: fichiers.length, resultat: pousse };
  sauverEtat(brain, e);
  return { envoye: true, fichiers: fichiers.length, resultat: pousse, coffre, protections_ajoutees: ajoutees, retires_du_suivi: suivis, version: config(brain).version };
}
