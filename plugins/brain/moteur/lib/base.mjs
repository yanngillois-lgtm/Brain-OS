// Brain OS — fonctions de base du moteur. Aucune dépendance : seulement Node.js (version 20 ou plus).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const DOSSIER_MOTEUR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DOSSIER_MODELES = path.join(DOSSIER_MOTEUR, 'modeles');

// Les parties sensibles : jamais envoyées en clair sur GitHub, toujours chiffrées dans les sauvegardes.
export const CHEMINS_SENSIBLES = [
  '01_domaines/vie-perso',
  '01_domaines/finances-patrimoine',
  '00_systeme/moi/introspection',
  '00_systeme/moi/fonctionnement.md',
  '00_systeme/moi/ma-voix/voix-off',
];
/** Vrai si ce chemin (relatif au Brain) est dans une partie sensible : il ne sort jamais du Brain. */
export function estSensible(relatif) {
  const r = String(relatif || '').replace(/\\/g, '/');
  return CHEMINS_SENSIBLES.some((p) => r === p || r.startsWith(`${p}/`));
}

// Chaque consentement ouvre un ou plusieurs chemins.
export const CONSENTEMENTS = {
  sante: { titre: 'Santé et énergie', chemins: ['01_domaines/vie-perso/sante'] },
  'vie-perso': { titre: 'Vie perso et famille', chemins: ['01_domaines/vie-perso'] },
  patrimoine: { titre: 'Patrimoine', chemins: ['01_domaines/finances-patrimoine/investissements'] },
  finances: { titre: 'Finances perso', chemins: ['01_domaines/finances-patrimoine/budget', '01_domaines/finances-patrimoine/administration'] },
  introspection: { titre: 'Introspection (ikigai, croyances, blocages)', chemins: ['00_systeme/moi/introspection'] },
  fonctionnement: { titre: 'État d\'esprit et intelligence émotionnelle', chemins: ['00_systeme/moi/fonctionnement.md'] },
  'voix-off': { titre: 'Voix off (enregistrement de ta voix)', chemins: ['00_systeme/moi/ma-voix/voix-off'] },
};

export class ErreurBrain extends Error {}
export function erreur(message) { throw new ErreurBrain(message); }

export function dateLocale(d = new Date()) { return d.toLocaleDateString('sv-SE'); }
export function heureLocale(d = new Date()) {
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export function slug(texte) {
  const s = String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return s || 'sans-nom';
}

// Arguments : `commande sous-commande --cle valeur --drapeau`
export function lireArgs(argv) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const cle = a.slice(2);
      const suivant = argv[i + 1];
      if (suivant === undefined || suivant.startsWith('--')) opt[cle] = true;
      else { opt[cle] = suivant; i++; }
    } else pos.push(a);
  }
  return { pos, opt };
}

// Une valeur peut être donnée directement, ou lue dans un fichier avec `@chemin`, ou sur l'entrée avec `-`.
export function lireValeur(v) {
  if (v === undefined || v === true) return undefined;
  if (v === '-') return fs.readFileSync(0, 'utf8');
  if (typeof v === 'string' && v.startsWith('@')) return fs.readFileSync(v.slice(1), 'utf8');
  return v;
}

export function existe(f) { return fs.existsSync(f); }
export function lire(f) { return fs.readFileSync(f, 'utf8'); }
export function ecrire(f, contenu, { ecraser = false } = {}) {
  if (!ecraser && fs.existsSync(f)) return false;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, contenu, 'utf8');
  return true;
}
// --- Écrire sans rien perdre -----------------------------------------------------------------
// Plusieurs programmes écrivent le même fichier (l'interface, une routine, le téléphone, une session).
// `avecVerrou` fait passer une écriture à la fois ; `ecrireEntier` pose le fichier d'un coup : il est
// entier ou il n'a pas changé, même si l'ordinateur s'éteint au milieu.
const VERROU_PERIME = 30 * 1000;
const VERROU_ATTENTE = 5 * 1000;
function patienter(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
export function avecVerrou(f, action) {
  const verrou = `${f}.verrou`;
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const debut = Date.now();
  for (;;) {
    try { fs.mkdirSync(verrou); break; } catch (e) {
      if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e;
      // Un verrou resté là après un plantage : on le retire au bout de 30 secondes.
      let age = 0;
      try { age = Date.now() - fs.statSync(verrou).mtimeMs; } catch { continue; }
      if (age > VERROU_PERIME) { try { fs.rmSync(verrou, { recursive: true, force: true }); } catch { /* un autre vient de le retirer */ } continue; }
      if (Date.now() - debut > VERROU_ATTENTE) erreur(`Le fichier ${path.basename(f)} est en cours d'écriture par un autre programme. Réessaie dans quelques secondes.`);
      patienter(25);
    }
  }
  try { return action(); } finally { try { fs.rmSync(verrou, { recursive: true, force: true }); } catch { /* déjà retiré */ } }
}
export function ecrireEntier(f, contenu) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const provisoire = `${f}.${process.pid}.provisoire`;
  fs.writeFileSync(provisoire, contenu, 'utf8');
  // Sous Windows, un antivirus ou une sauvegarde peut tenir le fichier une fraction de seconde : on réessaie.
  for (let essai = 0; ; essai++) {
    try { fs.renameSync(provisoire, f); return; } catch (e) {
      if (essai >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { try { fs.rmSync(provisoire, { force: true }); } catch { /* rien */ } throw e; }
      patienter(25);
    }
  }
}

export function lireJson(f, defaut = null) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return defaut; }
}
export function ecrireJson(f, objet) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(objet, null, 2) + '\n', 'utf8');
}

const IGNORES = new Set(['.git', 'node_modules', '.brouillons']);
// Parcourt un dossier. Rend { abs, rel, dossier } avec `rel` toujours écrit avec des `/`.
export function* parcourir(racine, { ignorer = IGNORES, profondeurMax = 20 } = {}, rel = '', niveau = 0) {
  let entrees;
  try { entrees = fs.readdirSync(path.join(racine, rel), { withFileTypes: true }); } catch { return; }
  entrees.sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entrees) {
    if (ignorer.has(e.name)) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) {
      yield { abs: path.join(racine, r), rel: r, dossier: true };
      if (niveau < profondeurMax) yield* parcourir(racine, { ignorer, profondeurMax }, r, niveau + 1);
    } else if (e.isFile()) yield { abs: path.join(racine, r), rel: r, dossier: false };
  }
}

// En-tête d'un fichier Markdown : `cle: valeur`, listes `[a, b]`.
export function enTete(texte) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(texte);
  if (!m) return { donnees: {}, corps: texte };
  const donnees = {};
  for (const ligne of m[1].split(/\r?\n/)) {
    const i = ligne.indexOf(':');
    if (i < 1 || /^\s/.test(ligne)) continue;
    const cle = ligne.slice(0, i).trim();
    let v = ligne.slice(i + 1).trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, '');
    donnees[cle] = v;
  }
  return { donnees, corps: texte.slice(m[0].length) };
}
export function avecEnTete(donnees, corps) {
  const lignes = Object.entries(donnees).map(([k, v]) => `${k}: ${Array.isArray(v) ? '[' + v.join(', ') + ']' : v}`);
  return '---\n' + lignes.join('\n') + '\n---\n\n' + corps.replace(/^\n+/, '');
}

export function remplir(modele, valeurs) {
  return modele.replace(/\{\{([a-z_-]+)\}\}/g, (tout, cle) => (cle in valeurs ? String(valeurs[cle]) : tout));
}
export function modele(nom) {
  const f = path.join(DOSSIER_MODELES, nom);
  if (!fs.existsSync(f)) erreur(`Modèle introuvable : ${nom}`);
  return fs.readFileSync(f, 'utf8');
}

// Trouve la racine du Brain : le dossier qui contient 00_systeme/brain.json.
export function trouverBrain(explicite) {
  if (explicite) {
    const p = path.resolve(String(explicite));
    if (!fs.existsSync(path.join(p, '00_systeme', 'brain.json'))) erreur(`Ce dossier n'est pas un Brain : ${p}`);
    return p;
  }
  let d = process.cwd();
  for (;;) {
    if (fs.existsSync(path.join(d, '00_systeme', 'brain.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  erreur('Aucun Brain trouvé ici. Lance la commande depuis le dossier de ton Brain, ou ajoute --brain <dossier>.');
}

export function config(brain) { return lireJson(path.join(brain, '00_systeme', 'brain.json'), {}); }
export function sauverConfig(brain, c) { ecrireJson(path.join(brain, '00_systeme', 'brain.json'), c); }
export function etat(brain) { return lireJson(path.join(brain, '00_systeme', 'etat.json'), {}); }
export function sauverEtat(brain, e) { ecrireJson(path.join(brain, '00_systeme', 'etat.json'), e); }

// Dossier privé de la machine (clé du coffre, secrets des canaux) : hors du Brain, jamais sauvegardé sur GitHub.
export function dossierPrive() {
  return process.env.BRAIN_OS_PRIVE || path.join(os.homedir(), '.brain-os');
}

export function versionMoteur(dossier = DOSSIER_MOTEUR) {
  try { return fs.readFileSync(path.join(dossier, 'VERSION'), 'utf8').trim(); } catch { return '0.0.0'; }
}
export function comparerVersions(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(Number);
  const pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

export function copierDossier(source, cible, { ignorer = new Set(['node_modules', '.git']) } = {}) {
  fs.mkdirSync(cible, { recursive: true });
  for (const e of fs.readdirSync(source, { withFileTypes: true })) {
    if (ignorer.has(e.name)) continue;
    const s = path.join(source, e.name);
    const c = path.join(cible, e.name);
    if (e.isDirectory()) copierDossier(s, c, { ignorer });
    else fs.copyFileSync(s, c);
  }
}

export function tailleLisible(octets) {
  if (octets < 1024) return octets + ' o';
  if (octets < 1024 ** 2) return (octets / 1024).toFixed(0) + ' Ko';
  if (octets < 1024 ** 3) return (octets / 1024 ** 2).toFixed(1) + ' Mo';
  return (octets / 1024 ** 3).toFixed(2) + ' Go';
}

/** Un fichier de la médiathèque (ou de ses archives) qui reste sur l'ordinateur : ni GitHub ni coffre chiffré, il se protège par copie.
 *  Les fiches (catalogue.jsonl), les index et le Studio de Croissance gardent leurs règles d'avant. */
export function estMediaDeMediatheque(relatif) {
  const r = String(relatif).split(path.sep).join('/');
  const nom = path.posix.basename(r);
  if (r.startsWith('archives/mediatheque/')) return nom !== '.gitignore';
  if (!r.startsWith('02_partage/mediatheque/')) return false;
  if (['catalogue.jsonl', '_index.md', '.gitignore'].includes(nom)) return false;
  return !/^02_partage\/mediatheque\/[^/]+\/studio\//.test(r);
}

export function rel(brain, abs) { return path.relative(brain, abs).split(path.sep).join('/'); }
