// Brain OS — la médiathèque : les images, vidéos, sons et documents rangés dans 02_partage/mediatheque/.
// Le disque dit ce qui existe ; le fichier `catalogue.jsonl` de chaque entreprise ajoute la fiche de chaque média (titre,
// étiquettes, droits, origine). Les fichiers restent sur l'ordinateur : ils ne partent ni sur GitHub ni dans le coffre chiffré
// (trop lourds), ils se protègent par une copie vers un dossier choisi. Rien n'est effacé : retirer, c'est archiver.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { avecVerrou, dateLocale, dossierPrive, ecrireEntier, erreur, estMediaDeMediatheque, etat, sauverEtat, slug } from './base.mjs';
import { listerDomaines } from './registre.mjs';
import { INTERDITS } from './idees/pieces.mjs';
import { exigerPlace } from './croissance/outillage.mjs';

export const DOSSIER = '02_partage/mediatheque';
export const ARCHIVES = 'archives/mediatheque';
export const COMMUN = 'commun';
export const PLAFOND = 2 * 1024 * 1024 * 1024;       // un fichier déposé : 2 Go au plus, écrit au fil de l'eau
export const PLAFOND_MINIATURE = 400 * 1024;
export const DROITS = ['a-moi', 'licence', 'a-verifier'];
const PROFONDEUR = 6;
const RESERVES = new Set(['catalogue.jsonl', '_index.md']);
// Une page web s'ouvre dans le navigateur et peut y lancer du code : ce n'est pas un média.
const PAGES_WEB = new Set(['html', 'htm', 'xhtml', 'shtml', 'mht', 'mhtml', 'svgz']);
const FAMILLES = {
  image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'svg', 'bmp', 'heic', 'heif', 'tif', 'tiff'],
  video: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'],
  son: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'opus'],
};
const TYPE_DE = new Map(Object.entries(FAMILLES).flatMap(([t, l]) => l.map((e) => [e, t])));
/** Ce que le navigateur sait montrer lui-même. Tout le reste se télécharge ou s'ouvre avec le programme de l'ordinateur. */
export const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml', bmp: 'image/bmp',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac', aac: 'audio/aac', opus: 'audio/ogg',
};
const GITIGNORE = '# Médiathèque : les fichiers restent sur cet ordinateur (trop lourds pour GitHub).\n'
  + '# Seules leurs fiches (catalogue.jsonl) partent dans la sauvegarde git. Les fichiers se protègent par « brain mediatheque copier ».\n'
  + '*\n!*/\n!.gitignore\n!_index.md\n!catalogue.jsonl\n'
  + '# Le Studio de Croissance garde ses propres règles.\n!*/studio/**\n';

const racine = (brain) => path.join(path.resolve(brain), '02_partage', 'mediatheque');
const extension = (nom) => (path.extname(nom).slice(1) || '').toLowerCase();
const typeDe = (nom) => TYPE_DE.get(extension(nom)) || 'document';
const dedans = (base, cible) => { const r = path.relative(base, cible); return Boolean(r) && !r.startsWith('..') && !path.isAbsolute(r); };
const posix = (...morceaux) => morceaux.filter(Boolean).join('/');
const SEGMENT = /^[^\u0000-\u001f\u007f<>:"/\\|?*]{1,200}$/;

/** Découpe un chemin de la médiathèque (« entreprise/dossier/fichier ») et refuse tout ce qui chercherait à en sortir. */
function decouper(chemin, { vide = false } = {}) {
  const texte = String(chemin ?? '');
  if (!texte) { if (vide) return []; erreur('Chemin manquant.'); }
  const s = texte.split('/');
  if (s.length > PROFONDEUR + 2) erreur('Chemin refusé.');
  for (const x of s) if (!SEGMENT.test(x) || x.startsWith('.') || /[. ]$/.test(x) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x)) erreur('Chemin refusé.');
  return s;
}
/** Le chemin sur le disque, vérifié deux fois : par son écriture, puis par l'endroit où il mène vraiment (un raccourci ne fait pas sortir). */
function surDisque(brain, segments) {
  const base = racine(brain);
  const f = path.join(base, ...segments);
  if (!dedans(base, f)) erreur('Chemin refusé.');
  if (fs.existsSync(f)) {
    const vrai = fs.realpathSync(f); const vraieBase = fs.realpathSync(base);
    if (!dedans(vraieBase, vrai)) erreur('Ce chemin sort de la médiathèque.');
  }
  return f;
}

/** Crée le dossier de la médiathèque et sa règle « pas de fichier lourd sur GitHub ». */
export function preparer(brain) {
  const base = racine(brain);
  fs.mkdirSync(base, { recursive: true });
  const g = path.join(base, '.gitignore');
  let actuel = ''; try { actuel = fs.readFileSync(g, 'utf8'); } catch { /* pas encore là */ }
  if (!actuel.includes('!catalogue.jsonl')) fs.writeFileSync(g, GITIGNORE + (actuel ? `\n${actuel}` : ''));
  return base;
}

/** Les rangements de premier niveau : une par entreprise du Brain, plus « commun ». Un dossier déjà là reste visible. */
export function espaces(brain) {
  const liste = listerDomaines(brain).filter((d) => d.type === 'entreprise').map((d) => ({ id: d.dossier, nom: d.nom }));
  liste.push({ id: COMMUN, nom: 'Commun' });
  let presents = []; try { presents = fs.readdirSync(racine(brain), { withFileTypes: true }); } catch { /* médiathèque pas encore créée */ }
  for (const e of presents) if (e.isDirectory() && !e.name.startsWith('.') && SEGMENT.test(e.name) && !liste.some((x) => x.id === e.name)) liste.push({ id: e.name, nom: e.name });
  return liste;
}
function exigerEspace(brain, id) {
  if (!espaces(brain).some((e) => e.id === id)) erreur('Entreprise inconnue : choisis une entreprise du Brain, ou « commun ».');
  decouper(id);
  return id;
}

// ---------- Le catalogue : une ligne par média, dans le dossier de l'entreprise ----------
const fichierCatalogue = (brain, espace) => path.join(racine(brain), espace, 'catalogue.jsonl');
function lireCatalogue(f) {
  let texte = ''; try { texte = fs.readFileSync(f, 'utf8'); } catch { return []; }
  const lignes = [];
  for (const l of texte.split(/\r?\n/)) { if (!l.trim()) continue; try { const o = JSON.parse(l); if (o && typeof o === 'object' && typeof o.fichier === 'string') lignes.push(o); } catch { /* une ligne abîmée ne bloque pas les autres */ } }
  return lignes;
}
/** Change le catalogue d'une entreprise sous verrou : `action` reçoit les lignes et les modifie sur place. */
function changerCatalogue(brain, espace, action) {
  const f = fichierCatalogue(brain, espace);
  return avecVerrou(f, () => {
    const lignes = lireCatalogue(f);
    const avant = JSON.stringify(lignes);
    const sortie = action(lignes);
    if (JSON.stringify(lignes) !== avant) ecrireEntier(f, lignes.map((l) => JSON.stringify(l)).join('\n') + (lignes.length ? '\n' : ''));
    return sortie;
  });
}
const ficheVide = (fichier) => ({ fichier, type: typeDe(fichier), nom: '', mots_cles: [], origine: 'depot', outil: '', prompt: '', droits: 'a-verifier', personnes: false, utilise_dans: [], date: dateLocale(), note: '' });
const vivante = (l) => !l.archive;

// ---------- Les miniatures : petites images gardées dans le dossier privé de l'ordinateur, refaites au besoin ----------
const cleBrain = (brain) => crypto.createHash('sha256').update(path.resolve(brain)).digest('hex').slice(0, 12);
const dossierMiniatures = (brain) => path.join(dossierPrive(), 'mediatheque', 'miniatures', cleBrain(brain));
// La clé ne dépend que du contenu vu de loin (taille et date) : renommer ou déplacer un fichier garde sa miniature.
const cleDe = (s) => crypto.createHash('sha1').update(`${s.size}:${Math.round(s.mtimeMs)}`).digest('hex').slice(0, 24);
function miniaturesPresentes(brain) { try { return new Set(fs.readdirSync(dossierMiniatures(brain))); } catch { return new Set(); } }
function formatImage(b) {
  if (b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return '';
}

// ---------- Lire : ce qu'il y a sur le disque, enrichi par les catalogues ----------
let memoire = null;
const oublier = () => { memoire = null; };
const titreDe = (fichier) => path.basename(fichier, path.extname(fichier)).replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/[-_]+/g, ' ').trim() || fichier;

function parcourirEspace(base, espace, sortie) {
  const visiter = (abs, relatif, niveau, studio) => {
    let entrees = []; try { entrees = fs.readdirSync(abs, { withFileTypes: true }); } catch { return; }
    for (const e of entrees) {
      if (e.name.startsWith('.') || !SEGMENT.test(e.name)) continue;
      const r = posix(relatif, e.name);
      if (e.isDirectory()) {
        const dansStudio = studio || (!relatif && e.name === 'studio');
        if (dansStudio && e.name === 'travail') continue;
        if (niveau >= PROFONDEUR) continue;
        sortie.dossiers.push({ espace, chemin: r, studio: dansStudio });
        visiter(path.join(abs, e.name), r, niveau + 1, dansStudio);
      } else if (e.isFile()) {
        if (e.name === 'catalogue.jsonl') { sortie.catalogues.push({ espace, dossier: relatif, niveau, lignes: lireCatalogue(path.join(abs, e.name)) }); continue; }
        if (RESERVES.has(e.name) || /\.(part|provisoire|verrou)$/i.test(e.name)) continue;
        let s; try { s = fs.statSync(path.join(abs, e.name)); } catch { continue; }
        sortie.fichiers.push({ espace, dossier: relatif, fichier: e.name, taille: s.size, modifie: new Date(s.mtimeMs).toISOString(), cle: cleDe(s), studio });
      }
    }
  };
  visiter(path.join(base, espace), '', 0, false);
}
function media(f, fiche, minis) {
  const l = fiche || {};
  return {
    chemin: posix(f.espace, f.dossier, f.fichier), espace: f.espace, dossier: f.dossier, fichier: f.fichier, ext: extension(f.fichier), type: typeDe(f.fichier),
    nom: String(l.nom || l.sujet || '') || titreDe(f.fichier), taille: f.taille, modifie: f.modifie, ajoute: String(l.date || '').slice(0, 10) || f.modifie.slice(0, 10),
    etiquettes: Array.isArray(l.mots_cles) ? l.mots_cles.map(String) : [], droits: DROITS.includes(l.droits) ? l.droits : 'a-verifier', origine: String(l.origine || ''),
    note: String(l.note || ''), personnes: Boolean(l.personnes), largeur: Number(l.largeur) || 0, hauteur: Number(l.hauteur) || 0, duree: Number(l.duree) || 0,
    cle: f.cle, miniature: minis.has(f.cle), studio: f.studio, montrable: Boolean(MIME[extension(f.fichier)]),
  };
}
/** Tout ce que la médiathèque contient : les rangements, leurs dossiers, et chaque média avec sa fiche. */
export function lister(brain) {
  if (memoire && memoire.brain === brain && Date.now() - memoire.quand < 1500) return memoire.donnees;
  const base = preparer(brain);
  const liste = espaces(brain);
  const sortie = { dossiers: [], fichiers: [], catalogues: [] };
  for (const e of liste) parcourirEspace(base, e.id, sortie);
  // Le catalogue de l'entreprise a le dernier mot sur un catalogue de sous-dossier (ancienne façon de ranger).
  const fiches = new Map();
  for (const c of sortie.catalogues.sort((a, b) => b.niveau - a.niveau)) for (const l of c.lignes) if (vivante(l)) fiches.set(posix(c.espace, c.dossier, l.fichier), l);
  const minis = miniaturesPresentes(brain);
  const medias = sortie.fichiers.map((f) => media(f, fiches.get(posix(f.espace, f.dossier, f.fichier)), minis)).sort((a, b) => (a.ajoute === b.ajoute ? b.modifie.localeCompare(a.modifie) : b.ajoute.localeCompare(a.ajoute)));
  const archives = sortie.catalogues.reduce((n, c) => n + (c.niveau ? 0 : c.lignes.filter((l) => l.archive).length), 0);
  const donnees = {
    espaces: liste.map((e) => {
      const siens = medias.filter((m) => m.espace === e.id);
      return { ...e, n: siens.length, taille: siens.reduce((s, m) => s + m.taille, 0), dossiers: sortie.dossiers.filter((d) => d.espace === e.id).map((d) => ({ chemin: d.chemin, studio: d.studio, n: siens.filter((m) => m.dossier === d.chemin || m.dossier.startsWith(`${d.chemin}/`)).length })).sort((a, b) => a.chemin.localeCompare(b.chemin)) };
    }),
    medias, total: medias.length, taille: medias.reduce((s, m) => s + m.taille, 0), archives,
    plafond: PLAFOND, droits: DROITS, copie: (etat(brain).mediatheque || {}).copie || null,
  };
  memoire = { brain, quand: Date.now(), donnees };
  return donnees;
}
/** Un média, relu sur le disque (après un dépôt ou une modification). */
function relire(brain, chemin) {
  oublier();
  const m = lister(brain).medias.find((x) => x.chemin === chemin);
  if (!m) erreur('Ce fichier n\'est plus dans la médiathèque.');
  return m;
}
/** Vérifie qu'un chemin désigne bien un fichier de la médiathèque, et rend ses coordonnées. */
function trouver(brain, chemin, { modifiable = false } = {}) {
  const s = decouper(chemin);
  if (s.length < 2) erreur('Ce chemin ne désigne pas un fichier.');
  const f = surDisque(brain, s);
  let st = null; try { st = fs.statSync(f); } catch { /* absent */ }
  if (!st || !st.isFile() || RESERVES.has(s[s.length - 1])) erreur('Je ne trouve pas ce fichier dans la médiathèque.');
  const studio = s[1] === 'studio' && s.length > 2;
  if (modifiable && studio) erreur('Ce fichier appartient au Studio vidéo : il se range depuis Croissance.');
  return { abs: f, espace: s[0], dossier: s.slice(1, -1).join('/'), fichier: s[s.length - 1], relatif: s.slice(1).join('/'), stat: st, studio };
}

// ---------- Servir : le fichier, sa miniature ----------
/** Ce qu'il faut pour envoyer un fichier au navigateur. Ce qu'il ne sait pas montrer part en téléchargement. */
export function fichierMedia(brain, chemin) {
  const t = trouver(brain, chemin);
  const e = extension(t.fichier);
  return { fichier: t.abs, type: MIME[e] || 'application/octet-stream', nom: t.fichier, montrable: Boolean(MIME[e]) };
}
export function lireMiniature(brain, chemin) {
  const t = trouver(brain, chemin);
  const f = path.join(dossierMiniatures(brain), cleDe(t.stat));
  let debut; try { const fd = fs.openSync(f, 'r'); debut = Buffer.alloc(16); fs.readSync(fd, debut, 0, 16, 0); fs.closeSync(fd); } catch { erreur('Pas encore de miniature pour ce fichier.'); }
  return { fichier: f, type: formatImage(debut) || 'application/octet-stream' };
}
/** Range la miniature fabriquée par le navigateur (une petite image), et note au passage la taille de l'original. */
export function poserMiniature(brain, chemin, contenu, { largeur, hauteur, duree } = {}) {
  const t = trouver(brain, chemin);
  if (!['image', 'video'].includes(typeDe(t.fichier))) erreur('Seules les images et les vidéos ont une miniature.');
  if (!Buffer.isBuffer(contenu) || !contenu.length) erreur('Miniature vide.');
  if (contenu.length > PLAFOND_MINIATURE) erreur('Miniature trop lourde.');
  if (!formatImage(contenu)) erreur('Une miniature est une image WebP, JPEG ou PNG.');
  const d = dossierMiniatures(brain);
  fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const cle = cleDe(t.stat);
  fs.writeFileSync(path.join(d, `${cle}.tmp`), contenu);
  fs.renameSync(path.join(d, `${cle}.tmp`), path.join(d, cle));
  const mesure = (x, max) => { const n = Math.round(Number(x)); return Number.isFinite(n) && n > 0 && n <= max ? n : 0; };
  const l = mesure(largeur, 100000); const h = mesure(hauteur, 100000); const dr = Math.round((Number(duree) || 0) * 10) / 10;
  if (!t.studio && (l || dr > 0)) {
    changerCatalogue(brain, t.espace, (lignes) => {
      let fiche = lignes.find((x) => vivante(x) && x.fichier === t.relatif);
      if (!fiche) { fiche = ficheVide(t.relatif); fiche.origine = ''; fiche.date = new Date(t.stat.mtimeMs).toLocaleDateString('sv-SE'); lignes.push(fiche); }
      if (l && h) { fiche.largeur = l; fiche.hauteur = h; }
      if (dr > 0 && dr < 86400) fiche.duree = dr;
    });
  }
  oublier();
  return { cle };
}

// ---------- Déposer ----------
/** Le nom sous lequel un fichier déposé est rangé : sans chemin, sans accent ni espace, jamais un programme. */
export function nomRange(nom) {
  const brut = path.basename(String(nom || '').replace(/\\/g, '/')).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  const ext = extension(brut);
  if (!brut || !ext) erreur('Ce fichier n\'a pas d\'extension (.jpg, .mp4, .pdf…) : je ne sais pas ce que c\'est.');
  if (!/^[a-z0-9]{1,10}$/.test(ext)) erreur('Cette extension de fichier n\'est pas acceptée.');
  if (INTERDITS.has(ext)) erreur(`Un fichier .${ext} peut lancer un programme : il n'a pas sa place dans la médiathèque.`);
  if (PAGES_WEB.has(ext)) erreur(`Un fichier .${ext} est une page web, pas un média : range-le ailleurs dans ton Brain.`);
  const titre = brut.slice(0, brut.length - ext.length - 1).replace(/\s+/g, ' ').trim().slice(0, 120) || 'media';
  const base = /^\d{4}-\d{2}-\d{2}-/.test(titre) ? slug(titre) : `${dateLocale()}-${slug(titre)}`;
  return { titre, base, ext };
}
function nomLibre(dossier, base, ext) {
  for (let i = 1; i < 1000; i += 1) { const n = `${base}${i > 1 ? `-${i}` : ''}.${ext}`; if (!fs.existsSync(path.join(dossier, n)) && !fs.existsSync(path.join(dossier, `${n}.part`))) return n; }
  return `${base}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
}
/** Le dossier d'arrivée : une entreprise (ou « commun »), puis un dossier de celle-ci, qui doit déjà exister. */
function destination(brain, espace, dossier) {
  exigerEspace(brain, espace);
  const s = decouper(dossier, { vide: true });
  if (s[0] === 'studio') erreur('Le dossier « studio » est celui du Studio vidéo : choisis un autre dossier.');
  const abs = surDisque(brain, [espace, ...s]);
  if (s.length && !(fs.existsSync(abs) && fs.statSync(abs).isDirectory())) erreur('Ce dossier n\'existe pas : crée-le d\'abord.');
  fs.mkdirSync(abs, { recursive: true });
  return { abs, relatif: s.join('/') };
}
/** Reçoit un fichier (du navigateur ou du disque) au fil de l'eau : il n'est jamais chargé en entier en mémoire. */
export function recevoir(brain, flux, { espace, dossier = '', nom, taille = 0, etiquettes, origine = 'depot', droits, note, prompt, outil } = {}) {
  preparer(brain);
  let d; let n; let fichier; let cible;
  try {
    n = nomRange(nom);
    d = destination(brain, espace, dossier);
    if (Number(taille) > PLAFOND) erreur('Ce fichier dépasse 2 Go : il est trop lourd pour la médiathèque.');
    exigerPlace(d.abs, Number(taille) || 0);
    fichier = nomLibre(d.abs, n.base, n.ext);
    cible = path.join(d.abs, fichier);
  } catch (e) { if (flux && flux.resume) flux.resume(); return Promise.reject(e); }
  return new Promise((ok, ko) => {
    const sortie = fs.createWriteStream(`${cible}.part`, { flags: 'wx' }); const h = crypto.createHash('sha256'); let recu = 0; let fini = false;
    const rater = (e) => { if (fini) return; fini = true; sortie.destroy(); fs.rm(`${cible}.part`, { force: true }, () => ko(e)); };
    flux.on('data', (m) => { recu += m.length; h.update(m); if (recu > PLAFOND) { rater(new Error('trop')); flux.destroy(); } });
    flux.on('error', rater); flux.on('aborted', () => rater(new Error('coupe'))); sortie.on('error', rater);
    sortie.on('finish', () => {
      if (fini) return; fini = true;
      try {
        if (!recu) erreur('Ce fichier est vide.');
        const marque = `sha256:${h.digest('hex')}`;
        const relatif = posix(d.relatif, fichier);
        changerCatalogue(brain, espace, (lignes) => {
          const jumeau = lignes.find((l) => vivante(l) && l.empreinte === marque && fs.existsSync(path.join(racine(brain), espace, l.fichier)));
          if (jumeau) erreur(`Ce fichier est déjà dans la médiathèque : « ${jumeau.nom || titreDe(jumeau.fichier)} »${path.dirname(jumeau.fichier) !== '.' ? ` (dossier ${path.dirname(jumeau.fichier)})` : ''}.`);
          fs.renameSync(`${cible}.part`, cible);
          lignes.push({ ...ficheVide(relatif), nom: n.titre, mots_cles: propres(etiquettes), origine: String(origine || 'depot').slice(0, 30), outil: String(outil || '').slice(0, 80), prompt: String(prompt || '').slice(0, 4000), droits: DROITS.includes(droits) ? droits : 'a-verifier', note: String(note || '').slice(0, 400), poids: recu, empreinte: marque });
        });
        ok(relire(brain, posix(espace, relatif)));
      } catch (e) { fs.rm(`${cible}.part`, { force: true }, () => ko(e)); }
    });
    flux.pipe(sortie);
  }).catch((e) => { if (e.message === 'trop') erreur('Ce fichier dépasse 2 Go : il est trop lourd pour la médiathèque.'); if (e.message === 'coupe') erreur('L\'envoi a été coupé avant la fin.'); throw e; });
}
/** Range un fichier déjà présent sur l'ordinateur : il est copié, l'original n'est pas touché. */
export function ranger(brain, source, options = {}) {
  const f = path.resolve(String(source || ''));
  let s = null; try { s = fs.statSync(f); } catch { /* absent */ }
  if (!s || !s.isFile()) erreur('Je ne trouve pas ce fichier.');
  return recevoir(brain, fs.createReadStream(f), { ...options, nom: options.nom ? `${options.nom}${path.extname(f)}` : path.basename(f), taille: s.size });
}

// ---------- Modifier, déplacer, archiver ----------
/** Des étiquettes propres : minuscules, un tiret à la place des espaces, sans doublon, 20 au plus. */
export function propres(etiquettes) {
  const liste = Array.isArray(etiquettes) ? etiquettes : String(etiquettes || '').split(',');
  const vues = new Set();
  for (const x of liste) { const e = String(x).normalize('NFC').toLowerCase().replace(/[#,;"<>]/g, ' ').trim().replace(/\s+/g, '-').slice(0, 40); if (e) vues.add(e); if (vues.size >= 20) break; }
  return [...vues];
}
function ficheDe(lignes, relatif, stat) {
  let fiche = lignes.find((x) => vivante(x) && x.fichier === relatif);
  if (!fiche) { fiche = ficheVide(relatif); fiche.origine = ''; if (stat) fiche.date = new Date(stat.mtimeMs).toLocaleDateString('sv-SE'); lignes.push(fiche); }
  return fiche;
}
/** Change la fiche d'un média. Un nouveau titre renomme aussi le fichier (sans accent ni espace). */
export function modifier(brain, chemin, { nom, etiquettes, droits, note, personnes } = {}) {
  const t = trouver(brain, chemin, { modifiable: true });
  let relatif = t.relatif;
  changerCatalogue(brain, t.espace, (lignes) => {
    const fiche = ficheDe(lignes, t.relatif, t.stat);
    if (nom !== undefined) {
      const titre = String(nom).replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!titre) erreur('Donne un nom.');
      const date = (/^\d{4}-\d{2}-\d{2}-/.exec(t.fichier) || [''])[0];
      const ext = extension(t.fichier);
      const voulu = `${date}${slug(titre)}`;
      if (`${voulu}.${ext}` !== t.fichier) {
        const dossier = path.dirname(t.abs);
        const neuf = nomLibre(dossier, voulu, ext);
        fs.renameSync(t.abs, path.join(dossier, neuf));
        relatif = posix(t.dossier, neuf);
        fiche.fichier = relatif;
      }
      fiche.nom = titre;
    }
    if (etiquettes !== undefined) fiche.mots_cles = propres(etiquettes);
    if (droits !== undefined) { if (!DROITS.includes(droits)) erreur('Droits : à moi, sous licence ou à vérifier.'); fiche.droits = droits; }
    if (note !== undefined) fiche.note = String(note).slice(0, 400);
    if (personnes !== undefined) fiche.personnes = Boolean(personnes);
  });
  return relire(brain, posix(t.espace, relatif));
}
const plusieurs = (chemins) => { const l = Array.isArray(chemins) ? chemins : [chemins]; if (!l.length || l.length > 500) erreur('Choisis entre 1 et 500 fichiers.'); return l.map(String); };
/** Ajoute ou retire une étiquette sur plusieurs médias d'un coup. */
export function etiqueter(brain, chemins, { ajouter, retirer } = {}) {
  const plus = propres(ajouter); const moins = new Set(propres(retirer));
  if (!plus.length && !moins.size) erreur('Donne une étiquette.');
  const cibles = plusieurs(chemins).map((c) => trouver(brain, c, { modifiable: true }));
  for (const espace of new Set(cibles.map((t) => t.espace))) {
    changerCatalogue(brain, espace, (lignes) => { for (const t of cibles.filter((x) => x.espace === espace)) { const fiche = ficheDe(lignes, t.relatif, t.stat); fiche.mots_cles = propres([...(fiche.mots_cles || []).filter((e) => !moins.has(e)), ...plus]); } });
  }
  oublier();
  return { etiquetes: cibles.length };
}
/** Déplace des médias vers une entreprise et un dossier. Leur fiche les suit. */
export function deplacer(brain, chemins, { espace, dossier = '' } = {}) {
  const cibles = plusieurs(chemins).map((c) => trouver(brain, c, { modifiable: true }));
  const d = destination(brain, espace, dossier);
  const faits = [];
  for (const t of cibles) {
    if (t.espace === espace && t.dossier === d.relatif) continue;
    const ext = extension(t.fichier);
    const neuf = nomLibre(d.abs, path.basename(t.fichier, path.extname(t.fichier)), ext);
    let fiche = null;
    changerCatalogue(brain, t.espace, (lignes) => { const i = lignes.findIndex((x) => vivante(x) && x.fichier === t.relatif); if (i >= 0) [fiche] = lignes.splice(i, 1); });
    try { fs.renameSync(t.abs, path.join(d.abs, neuf)); } catch (e) {
      if (fiche) changerCatalogue(brain, t.espace, (lignes) => { lignes.push(fiche); });
      erreur(`Impossible de déplacer « ${t.fichier} » : ${e.code === 'EXDEV' ? 'les deux dossiers ne sont pas sur le même disque' : e.message}`);
    }
    const relatif = posix(d.relatif, neuf);
    changerCatalogue(brain, espace, (lignes) => { lignes.push({ ...(fiche || { ...ficheVide(relatif), origine: '', date: new Date(t.stat.mtimeMs).toLocaleDateString('sv-SE') }), fichier: relatif }); });
    faits.push(posix(espace, relatif));
  }
  oublier();
  return { deplaces: faits.length, chemins: faits };
}
/** Retire des médias de la médiathèque : les fichiers partent dans archives/, rien n'est effacé. */
export function archiver(brain, chemins) {
  const cibles = plusieurs(chemins).map((c) => trouver(brain, c, { modifiable: true }));
  const faits = [];
  for (const t of cibles) {
    const dossier = path.join(path.resolve(brain), 'archives', 'mediatheque', t.espace, ...t.dossier.split('/').filter(Boolean));
    fs.mkdirSync(dossier, { recursive: true });
    const garde = path.join(path.resolve(brain), 'archives', 'mediatheque', t.espace, '.gitignore');
    if (!fs.existsSync(garde)) fs.writeFileSync(garde, '# Médias archivés : trop lourds pour GitHub.\n*\n!.gitignore\n');
    const neuf = nomLibre(dossier, path.basename(t.fichier, path.extname(t.fichier)), extension(t.fichier));
    fs.renameSync(t.abs, path.join(dossier, neuf));
    const ou = posix(ARCHIVES, t.espace, t.dossier, neuf);
    changerCatalogue(brain, t.espace, (lignes) => { const fiche = ficheDe(lignes, t.relatif, t.stat); fiche.archive = dateLocale(); fiche.archive_dans = ou; });
    faits.push({ chemin: posix(t.espace, t.relatif), archive_dans: ou });
  }
  oublier();
  return { archives: faits };
}
/** Les médias archivés, du plus récent au plus ancien. */
export function listerArchives(brain) {
  const liste = [];
  for (const e of espaces(brain)) for (const l of lireCatalogue(fichierCatalogue(brain, e.id))) if (l.archive && l.archive_dans) liste.push({ espace: e.id, chemin: posix(e.id, l.fichier), nom: l.nom || titreDe(l.fichier), type: typeDe(l.fichier), archive: l.archive, archive_dans: l.archive_dans, present: fs.existsSync(path.join(path.resolve(brain), l.archive_dans)) });
  return liste.sort((a, b) => String(b.archive).localeCompare(String(a.archive)));
}
/** Remet à sa place un média archivé (ou à côté, si un autre fichier a pris son nom). */
export function restaurer(brain, chemins) {
  const faits = [];
  for (const c of plusieurs(chemins)) {
    const s = decouper(c);
    if (s.length < 2) erreur('Ce chemin ne désigne pas un fichier.');
    const [espace] = s; const relatif = s.slice(1).join('/');
    exigerEspace(brain, espace);
    let neufRelatif = '';
    changerCatalogue(brain, espace, (lignes) => {
      const fiche = lignes.filter((l) => l.archive && l.fichier === relatif).pop();
      if (!fiche) erreur('Ce fichier n\'est pas dans les archives de la médiathèque.');
      const source = path.resolve(brain, String(fiche.archive_dans || ''));
      if (!dedans(path.join(path.resolve(brain), 'archives', 'mediatheque'), source) || !fs.existsSync(source)) erreur(`Le fichier archivé « ${fiche.nom || fiche.fichier} » a disparu du disque.`);
      const dossier = surDisque(brain, s.slice(0, -1));
      fs.mkdirSync(dossier, { recursive: true });
      const neuf = nomLibre(dossier, path.basename(s[s.length - 1], path.extname(s[s.length - 1])), extension(s[s.length - 1]));
      fs.renameSync(source, path.join(dossier, neuf));
      neufRelatif = posix(s.slice(1, -1).join('/'), neuf);
      fiche.fichier = neufRelatif; delete fiche.archive; delete fiche.archive_dans;
    });
    faits.push(posix(espace, neufRelatif));
  }
  oublier();
  return { restaures: faits.length, chemins: faits };
}

// ---------- Les dossiers ----------
export function creerDossier(brain, espace, nom, parent = '') {
  const d = destination(brain, espace, parent);
  const propre = slug(String(nom || '').trim());
  if (!String(nom || '').trim() || propre === 'sans-nom') erreur('Donne un nom au dossier.');
  if (!d.relatif && propre === 'studio') erreur('« studio » est le dossier du Studio vidéo : choisis un autre nom.');
  if (d.relatif.split('/').filter(Boolean).length + 1 > PROFONDEUR) erreur('Trop de dossiers les uns dans les autres.');
  const abs = path.join(d.abs, propre);
  if (fs.existsSync(abs)) erreur('Un dossier porte déjà ce nom.');
  fs.mkdirSync(abs);
  oublier();
  return { espace, chemin: posix(d.relatif, propre) };
}
function dossierModifiable(brain, espace, chemin) {
  exigerEspace(brain, espace);
  const s = decouper(chemin);
  if (s[0] === 'studio') erreur('Le dossier « studio » est celui du Studio vidéo : il ne se change pas d\'ici.');
  const abs = surDisque(brain, [espace, ...s]);
  if (!(fs.existsSync(abs) && fs.statSync(abs).isDirectory())) erreur('Ce dossier n\'existe pas.');
  return { abs, s };
}
/** Renomme un dossier : les fiches de ses médias suivent. */
export function renommerDossier(brain, espace, chemin, nom) {
  const { abs, s } = dossierModifiable(brain, espace, chemin);
  const propre = slug(String(nom || '').trim());
  if (!String(nom || '').trim() || propre === 'sans-nom') erreur('Donne un nom au dossier.');
  if (s.length === 1 && propre === 'studio') erreur('« studio » est le dossier du Studio vidéo : choisis un autre nom.');
  const cible = path.join(path.dirname(abs), propre);
  const neuf = [...s.slice(0, -1), propre].join('/');
  if (cible === abs) return { espace, chemin: neuf };
  if (fs.existsSync(cible)) erreur('Un dossier porte déjà ce nom.');
  fs.renameSync(abs, cible);
  const ancien = s.join('/');
  changerCatalogue(brain, espace, (lignes) => { for (const l of lignes) if (vivante(l) && l.fichier.startsWith(`${ancien}/`)) l.fichier = `${neuf}/${l.fichier.slice(ancien.length + 1)}`; });
  oublier();
  return { espace, chemin: neuf };
}
/** Retire un dossier vide. Un dossier qui contient encore des fichiers ne se retire pas : on les déplace ou on les archive d'abord. */
export function retirerDossier(brain, espace, chemin) {
  const { abs } = dossierModifiable(brain, espace, chemin);
  if (fs.readdirSync(abs).length) erreur('Ce dossier n\'est pas vide : déplace ou archive d\'abord ce qu\'il contient.');
  fs.rmdirSync(abs);
  oublier();
  return { retire: true };
}

/** Ouvre un média avec le programme habituel de l'ordinateur. */
export function ouvrir(brain, chemin) {
  const t = trouver(brain, chemin);
  if (INTERDITS.has(extension(t.fichier)) || PAGES_WEB.has(extension(t.fichier))) erreur('Ce type de fichier ne s\'ouvre pas d\'ici.');
  const [commande, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', t.abs]] : process.platform === 'darwin' ? ['open', [t.abs]] : ['xdg-open', [t.abs]];
  try { spawn(commande, args, { detached: true, stdio: 'ignore', shell: false }).on('error', () => {}).unref(); } catch { erreur('Impossible d\'ouvrir ce fichier sur cet ordinateur.'); }
  return { ouvert: t.fichier };
}

// ---------- La copie de sécurité : les fichiers ne sont ni sur GitHub ni dans le coffre, ils se copient vers un dossier choisi ----------
let copieEnCours = false;
/** Copie vers un dossier (cloud ou disque externe) ce qui est nouveau ou a changé. Rien n'est jamais effacé dans la copie. */
export async function copier(brain, { vers } = {}) {
  const e = etat(brain);
  const voulu = String(vers || ((e.mediatheque || {}).copie || {}).lieu || '').trim();
  if (!voulu) erreur('Dis-moi où copier la médiathèque : un dossier de ton cloud ou un disque externe.');
  if (!path.isAbsolute(voulu)) erreur('Donne le chemin complet du dossier, par exemple G:\\Mon Drive\\Brain OS\\Médiathèque.');
  const lieu = path.resolve(voulu); const b = path.resolve(brain);
  if (lieu === b || dedans(b, lieu)) erreur('Ce dossier est dans le Brain : choisis un dossier en dehors (ton cloud, un disque externe).');
  if (!fs.existsSync(path.dirname(lieu)) && !fs.existsSync(lieu)) erreur(`Je ne trouve pas ${path.dirname(lieu)}. Vérifie que ton cloud ou ton disque est bien branché.`);
  if (copieEnCours) erreur('Une copie est déjà en cours.');
  copieEnCours = true;
  try {
    let copies = 0; let deja = 0; let taille = 0;
    const parcours = async (source, cible) => {
      let entrees = []; try { entrees = fs.readdirSync(source, { withFileTypes: true }); } catch { return; }
      for (const x of entrees) {
        if (/\.(part|provisoire|verrou)$/i.test(x.name) || x.name === 'travail') continue;
        const s = path.join(source, x.name); const c = path.join(cible, x.name);
        if (x.isDirectory()) { await parcours(s, c); continue; }
        if (!x.isFile()) continue;
        const st = fs.statSync(s); let la = null; try { la = fs.statSync(c); } catch { /* pas encore copié */ }
        if (la && la.size === st.size && Math.abs(la.mtimeMs - st.mtimeMs) < 2000) { deja += 1; continue; }
        await fs.promises.mkdir(cible, { recursive: true });
        await fs.promises.copyFile(s, c);
        await fs.promises.utimes(c, st.atime, st.mtime);
        copies += 1; taille += st.size;
      }
    };
    await parcours(racine(brain), path.join(lieu, 'mediatheque'));
    await parcours(path.join(b, 'archives', 'mediatheque'), path.join(lieu, 'archives'));
    const e2 = etat(brain);
    e2.mediatheque = { ...(e2.mediatheque || {}), copie: { lieu, date: new Date().toISOString(), fichiers: copies + deja } };
    sauverEtat(brain, e2);
    oublier();
    return { lieu, copies, deja, taille };
  } finally { copieEnCours = false; }
}

export { estMediaDeMediatheque };
