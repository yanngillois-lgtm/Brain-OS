// Brain OS — Idées : les pièces jointes. Une idée ne garde qu'une référence (nom, endroit, taille, empreinte).
// Un lien reste un lien. Un fichier est rangé dans le dossier du cloud de la personne qui se synchronise sur cet
// ordinateur (Google Drive, OneDrive, pCloud…) : c'est l'application du cloud qui l'envoie, sans clé ni connexion ici.
// Sans dossier réglé, seule une petite pièce est acceptée : elle reste dans le Brain.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { dossierPrive, ecrire, ecrireJson, erreur, existe, lireJson, slug } from '../base.mjs';
import { ajouter, lireTable, modifier, retirer } from '../donnees.mjs';
import { lireIdee } from './coeur.mjs';

const TABLE = 'pieces';
export const PLAFOND_BRAIN = 2 * 1024 * 1024;       // une petite pièce peut rester dans le Brain
export const PLAFOND_ENVOI = 100 * 1024 * 1024;     // au-delà, on range le fichier soi-même et on colle son lien
const MAX_PAR_IDEE = 30;
const DOSSIER_BRAIN = '02_partage/idees/pieces';
// Ce qui se lance d'un double-clic n'est pas une pièce jointe.
export const INTERDITS = new Set(['exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'pif', 'ps1', 'psm1', 'vbs', 'vbe', 'js', 'jse', 'mjs', 'cjs', 'wsf', 'wsh', 'hta', 'lnk', 'url', 'reg',
  'jar', 'app', 'dmg', 'pkg', 'sh', 'bash', 'command', 'desktop', 'appimage', 'deb', 'rpm', 'apk', 'dll', 'sys', 'cpl', 'msc', 'gadget', 'py', 'rb', 'pl', 'php', 'scf', 'inf', 'iso', 'img', 'vhd']);
// Trop lourds pour git, même petits : ils ne restent jamais dans le Brain.
const JAMAIS_DANS_LE_BRAIN = new Set(['mp4', 'mov', 'mkv', 'avi', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'ogg', 'zip', '7z', 'rar']);

const fichierReglages = () => path.join(dossierPrive(), 'idees-pieces.json');
const cleBrain = (brain) => path.resolve(brain);
const extension = (nom) => (path.extname(nom).slice(1) || '').toLowerCase();
const empreinte = (contenu) => crypto.createHash('sha256').update(contenu).digest('hex');
const dedans = (racine, cible) => { const r = path.relative(racine, cible); return Boolean(r) && !r.startsWith('..') && !path.isAbsolute(r); };

/** Le dossier du cloud réglé pour ce Brain sur cet ordinateur (ce réglage ne part pas sur GitHub). */
export function dossierPieces(brain) {
  const d = (lireJson(fichierReglages(), {}).dossiers || {})[cleBrain(brain)];
  return typeof d === 'string' && d ? d : '';
}

/** Les dossiers de cloud visibles sur cet ordinateur, pour proposer le bon d'un clic. */
export function cloudsVisibles() {
  const maison = os.homedir();
  const pistes = [];
  if (process.platform === 'win32') for (const lettre of 'GHIJKLMNOPQRSTUVWXYZDEF') { pistes.push(['Google Drive', `${lettre}:\\Mon Drive`], ['Google Drive', `${lettre}:\\My Drive`]); }
  pistes.push(['Google Drive', path.join(maison, 'Google Drive')], ['Google Drive', path.join(maison, 'Mon Drive')], ['Google Drive', path.join(maison, 'My Drive')],
    ['OneDrive', process.env.OneDrive || path.join(maison, 'OneDrive')], ['pCloud', 'P:\\'], ['pCloud', path.join(maison, 'pCloud Drive')], ['Dropbox', path.join(maison, 'Dropbox')]);
  const vus = new Set();
  return pistes.filter(([, d]) => { if (vus.has(d)) return false; vus.add(d); try { return fs.statSync(d).isDirectory(); } catch { return false; } }).map(([nom, d]) => ({ nom, dossier: path.join(d, 'Brain OS', 'Idées') }));
}

/** Règle le dossier où ranger les fichiers. Il est créé s'il manque ; son dossier parent doit exister. Vide : on retire le réglage. */
export function reglerDossier(brain, chemin) {
  const r = lireJson(fichierReglages(), {});
  r.dossiers = r.dossiers || {};
  const voulu = String(chemin || '').trim();
  if (!voulu) { delete r.dossiers[cleBrain(brain)]; ecrireJson(fichierReglages(), r); return etatPieces(brain); }
  if (!path.isAbsolute(voulu)) erreur('Donne le chemin complet du dossier, par exemple G:\\Mon Drive\\Brain OS\\Idées.');
  const d = path.resolve(voulu);
  if (d === path.resolve(brain) || dedans(path.resolve(brain), d)) erreur('Ce dossier est dans le Brain : choisis un dossier de ton cloud, en dehors.');
  // On ne crée que les deux derniers niveaux : une faute dans le début du chemin ne fabrique pas une arborescence.
  if (!fs.existsSync(path.dirname(path.dirname(d))) && !fs.existsSync(path.dirname(d))) erreur(`Je ne trouve pas ${path.dirname(d)}. Vérifie que ton cloud est démarré sur cet ordinateur.`);
  try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); } catch (e) { erreur(`Impossible d'écrire dans ${d} : ${e.message}`); }
  r.dossiers[cleBrain(brain)] = d;
  ecrireJson(fichierReglages(), r);
  return etatPieces(brain);
}

/** Où vont les fichiers, et si le dossier répond (le cloud peut être arrêté). */
export function etatPieces(brain) {
  const dossier = dossierPieces(brain);
  let disponible = false;
  if (dossier) { try { disponible = fs.statSync(dossier).isDirectory(); } catch { disponible = false; } }
  return { dossier, disponible, plafond_brain: PLAFOND_BRAIN, plafond_envoi: PLAFOND_ENVOI, clouds: dossier ? [] : cloudsVisibles() };
}

/** Un nom de fichier sûr : pas de chemin, pas de caractère interdit, pas de nom réservé, pas de programme. */
export function nomSur(nom) {
  let n = path.basename(String(nom || '').replace(/\\/g, '/')).normalize('NFC').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').replace(/[. ]+$/, '');
  if (!n) erreur('Ce fichier n\'a pas de nom utilisable.');
  if (n.length > 120) { const e = path.extname(n).slice(0, 12); n = n.slice(0, 120 - e.length).trim() + e; }
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = `fichier ${n}`;
  const e = extension(n);
  if (!e) erreur('Ce fichier n\'a pas d\'extension (.pdf, .jpg…) : je ne sais pas ce que c\'est.');
  if (INTERDITS.has(e)) erreur(`Un fichier .${e} peut lancer un programme : je ne le joins pas. Mets-le dans une archive ou colle un lien.`);
  return n;
}

const pieces = (brain, idee) => lireTable(brain, TABLE).filter((p) => !idee || p.idee === idee);
function verifierIdee(brain, idee) {
  const f = lireIdee(brain, idee);
  if (pieces(brain, idee).length >= MAX_PAR_IDEE) erreur(`Cette idée a déjà ${MAX_PAR_IDEE} pièces jointes.`);
  return f.idee;
}

/** Joint un lien (une page, un fichier partagé dans n'importe quel cloud). */
export function joindreLien(brain, idee, { url, nom } = {}) {
  verifierIdee(brain, idee);
  let u;
  try { u = new URL(String(url || '').trim()); } catch { erreur('Ce lien n\'est pas une adresse complète (elle commence par https://).'); }
  if (!['http:', 'https:'].includes(u.protocol)) erreur('Seuls les liens http et https sont acceptés.');
  if (u.username || u.password) erreur('Ce lien contient un identifiant ou un mot de passe : je ne le garde pas.');
  if (u.href.length > 2000) erreur('Ce lien est trop long.');
  if (pieces(brain, idee).some((p) => p.url === u.href)) erreur('Ce lien est déjà joint à cette idée.');
  const titre = String(nom || '').replace(/\s+/g, ' ').trim().slice(0, 120) || u.hostname.replace(/^www\./, '');
  return ajouter(brain, TABLE, { idee, genre: 'lien', nom: titre, url: u.href }).ajoutees[0];
}

/** Joint un fichier : il part dans le dossier du cloud, ou reste dans le Brain s'il est petit et qu'aucun dossier n'est réglé. */
export function joindreFichier(brain, idee, { nom, contenu } = {}) {
  const l = verifierIdee(brain, idee);
  if (!Buffer.isBuffer(contenu) || !contenu.length) erreur('Ce fichier est vide.');
  if (contenu.length > PLAFOND_ENVOI) erreur('Ce fichier est trop lourd pour être envoyé d\'ici : range-le dans ton cloud, puis colle son lien.');
  const propre = nomSur(nom);
  const marque = empreinte(contenu);
  const jumelle = pieces(brain, idee).find((p) => p.empreinte === marque);
  if (jumelle) erreur(`Ce fichier est déjà joint à cette idée (« ${jumelle.nom} »).`);
  const etat = etatPieces(brain);
  let racine; let ou;
  if (etat.dossier) {
    if (!etat.disponible) erreur(`Ton dossier de pièces jointes ne répond pas (${etat.dossier}). Démarre ton cloud sur cet ordinateur, puis recommence.`);
    racine = etat.dossier; ou = 'dossier';
  } else {
    if (contenu.length > PLAFOND_BRAIN || JAMAIS_DANS_LE_BRAIN.has(extension(propre))) erreur('Ce fichier est trop lourd pour rester dans le Brain. Règle d\'abord le dossier de ton cloud (Google Drive, OneDrive, pCloud), ou colle un lien.');
    racine = path.join(brain, DOSSIER_BRAIN); ou = 'brain';
  }
  const ext = path.extname(propre); const base = propre.slice(0, propre.length - ext.length);
  // Dans le cloud : un dossier lisible par idée, le fichier garde son nom. Dans le Brain : un seul dossier, des noms
  // sans espace ni accent (les conventions du Brain), l'idée en tête.
  const dansLeBrain = ou === 'brain';
  const sousDossier = dansLeBrain ? '' : `${idee} ${slug(l.titre || 'idee').slice(0, 40)}`.trim();
  const dossier = path.join(racine, sousDossier);
  if (sousDossier && !dedans(path.resolve(racine), path.resolve(dossier))) erreur('Chemin refusé.');
  fs.mkdirSync(dossier, { recursive: true });
  if (dansLeBrain) {
    const parent = path.dirname(racine);
    if (!existe(path.join(parent, '_index.md'))) ecrire(path.join(parent, '_index.md'), '# Idées\n\nCe qui accompagne les idées du Brain. Les idées elles-mêmes sont dans le tableau `idees` (`02_partage/donnees/`).\n\n- `pieces/` : les petites pièces jointes gardées dans le Brain.\n');
    if (!existe(path.join(racine, '_index.md'))) ecrire(path.join(racine, '_index.md'), '# Pièces jointes des idées\n\nLes petits fichiers joints à une idée quand aucun dossier de cloud n\'est réglé (2 Mo au plus par fichier). Chaque nom commence par le numéro de son idée. Le tableau `pieces` (`02_partage/donnees/`) dit à quelle idée appartient chaque fichier : ne renomme pas ces fichiers à la main.\n');
  }
  const nomFichier = (n) => (dansLeBrain ? `${idee}-${slug(base).slice(0, 60) || 'piece'}${n ? `-${n}` : ''}${ext.toLowerCase()}` : n ? `${base} (${n})${ext}` : propre);
  // Un nom déjà pris n'est jamais écrasé : on numérote.
  let final = nomFichier(0); let ecrit = false;
  for (let n = 2; !ecrit && n < 200; n += 1) {
    try { fs.writeFileSync(path.join(dossier, final), contenu, { flag: 'wx' }); ecrit = true; } catch (e) { if (e.code !== 'EEXIST') erreur(`Impossible d'écrire le fichier : ${e.message}`); final = nomFichier(n); }
  }
  if (!ecrit) erreur('Trop de fichiers portent ce nom dans ce dossier.');
  try {
    // Le nom affiché reste celui du fichier d'origine ; le chemin dit où il est vraiment.
    return ajouter(brain, TABLE, { idee, genre: 'fichier', nom: dansLeBrain ? propre : final, ou, chemin: sousDossier ? `${sousDossier}/${final}` : final, taille: contenu.length, empreinte: marque }).ajoutees[0];
  } catch (e) { fs.rmSync(path.join(dossier, final), { force: true }); throw e; }
}

/** Où est le fichier d'une pièce sur cet ordinateur (ou rien si son dossier n'est pas réglé ici). */
function cheminDe(brain, p) {
  const racine = p.ou === 'brain' ? path.join(brain, DOSSIER_BRAIN) : dossierPieces(brain);
  if (!racine || typeof p.chemin !== 'string') return '';
  const f = path.resolve(racine, p.chemin);
  return dedans(path.resolve(racine), f) ? f : '';
}

/** Les pièces d'une idée, chacune avec son état : ok, introuvable, modifie, ou ailleurs (dossier non réglé sur cet ordinateur). */
export function listerPieces(brain, idee) {
  return pieces(brain, idee).map((p) => {
    if (p.genre !== 'fichier') return { ...p, etat: 'ok' };
    const f = cheminDe(brain, p);
    if (!f) return { ...p, etat: 'ailleurs' };
    let s = null;
    try { s = fs.statSync(f); } catch { /* absent */ }
    return { ...p, etat: !s || !s.isFile() ? 'introuvable' : s.size !== p.taille ? 'modifie' : 'ok' };
  });
}

/** Ce qu'il faut pour ouvrir une pièce : un lien, ou le chemin du fichier sur cet ordinateur. */
export function trouverPiece(brain, id) {
  const p = lireTable(brain, TABLE).find((x) => x.id === id);
  if (!p) erreur(`Aucune pièce jointe ${id}.`);
  if (p.genre !== 'fichier') return { piece: p, url: p.url };
  const f = cheminDe(brain, p);
  if (!f) erreur('Le dossier de tes pièces jointes n\'est pas réglé sur cet ordinateur.');
  if (!fs.existsSync(f)) erreur(`Je ne trouve plus ce fichier : ${p.nom}. Il a peut-être été déplacé ou renommé dans ton cloud.`);
  if (INTERDITS.has(extension(f))) erreur('Ce type de fichier ne s\'ouvre pas d\'ici.');
  return { piece: p, chemin: f };
}

/** Ouvre le fichier d'une pièce avec le programme habituel de l'ordinateur. Un lien est rendu tel quel : c'est la page qui l'ouvre. */
export function ouvrirPiece(brain, id) {
  const t = trouverPiece(brain, id);
  if (t.url) return { url: t.url };
  const [commande, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', t.chemin]] : process.platform === 'darwin' ? ['open', [t.chemin]] : ['xdg-open', [t.chemin]];
  try { spawn(commande, args, { detached: true, stdio: 'ignore', shell: false }).on('error', () => {}).unref(); } catch { erreur('Impossible d\'ouvrir ce fichier sur cet ordinateur.'); }
  return { ouvert: t.piece.nom };
}

/** Renomme l'étiquette d'une pièce (pas le fichier). */
export function renommerPiece(brain, id, nom) {
  const n = String(nom || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!n) erreur('Donne un nom.');
  const p = lireTable(brain, TABLE).find((x) => x.id === id);
  if (!p) erreur(`Aucune pièce jointe ${id}.`);
  if (p.genre === 'fichier') erreur('Le nom d\'un fichier se change dans ton cloud, pas ici.');
  return modifier(brain, TABLE, id, { nom: n });
}

/** Détache une pièce de son idée. Le fichier n'est jamais supprimé : il reste où il est. */
export function detacherPiece(brain, id) {
  return { detachee: retirer(brain, TABLE, id).retire };
}
