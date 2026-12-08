// Brain OS — Croissance, le Studio : la médiathèque d'une entreprise.
// Les fichiers (lourds) vivent dans 02_partage/mediatheque/<entreprise>/studio/ ; leur index (léger) dans le dossier
// « croissance » de l'entreprise. Une vidéo n'entre jamais dans la sauvegarde GitHub : le dossier l'écarte lui-même.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dateLocale, erreur, existe, rel, slug } from '../base.mjs';
import { ajouterLigne, dossierCroissance, journaliser, lireLignes, modifierLigne, trouverLigne } from './stockage.mjs';
import { exigerPlace, exigerVideo, lancer, outils } from './outillage.mjs';

export const EXTENSIONS = { '.mp4': 'video', '.mov': 'video', '.webm': 'video', '.mkv': 'video', '.m4v': 'video', '.mp3': 'son', '.wav': 'son', '.m4a': 'son', '.ogg': 'son', '.jpg': 'image', '.jpeg': 'image', '.png': 'image', '.webp': 'image' };
export const TYPES_MIME = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
export const DROITS = ['a-moi', 'licence', 'a-verifier'];
export const POIDS_MAX = 2 * 1024 * 1024 * 1024;
const SOUS_DOSSIERS = { import: 'sources', enregistrement: 'prises', rendu: 'rendus', miniature: 'miniatures' };

/** Le dossier des fichiers du Studio de cette entreprise (créé au besoin, avec sa règle « pas de vidéo dans GitHub »). */
export function dossierStudio(brain, entreprise) {
  dossierCroissance(brain, entreprise); // vérifie l'entreprise
  const d = path.join(brain, '02_partage', 'mediatheque', entreprise, 'studio');
  if (!existe(path.join(d, '.gitignore'))) {
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, '.gitignore'), '# Les vidéos et les sons sont trop lourds pour GitHub : ils sont couverts par la sauvegarde chiffrée.\n*.mp4\n*.mov\n*.webm\n*.mkv\n*.m4v\n*.mp3\n*.wav\n*.m4a\n*.ogg\n*.part\ntravail/\n');
  }
  return d;
}
export function cheminMedia(brain, entreprise, media) {
  const racine = dossierStudio(brain, entreprise);
  const f = path.resolve(brain, media.fichier);
  if (!f.startsWith(racine + path.sep)) erreur('Ce média n\'est pas dans le Studio de cette entreprise.');
  if (!existe(f)) erreur(`Le fichier de « ${media.nom} » a disparu du disque.`);
  return f;
}

/** Durée, taille de l'image, présence du son : lus par ffprobe. */
export async function mesurer(fichier) {
  const o = outils().video;
  if (!o.pret) return {};
  const r = await lancer(o.ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', fichier], { delai: 60000 });
  let j; try { j = JSON.parse(r.sortie); } catch { return {}; }
  const v = (j.streams || []).find((s) => s.codec_type === 'video' && !(s.disposition && s.disposition.attached_pic));
  const a = (j.streams || []).find((s) => s.codec_type === 'audio');
  let largeur = v ? Number(v.width) || 0 : 0; let hauteur = v ? Number(v.height) || 0 : 0;
  const tour = v ? Math.abs(Number((v.side_data_list || []).map((s) => s.rotation).find((x) => x !== undefined) ?? (v.tags && v.tags.rotate) ?? 0)) : 0;
  if (tour === 90 || tour === 270) [largeur, hauteur] = [hauteur, largeur];
  const duree = Number(j.format && j.format.duration) || Number(v && v.duration) || 0;
  return { duree: Math.round(duree * 100) / 100, largeur, hauteur, son: Boolean(a), orientation: !largeur ? '' : largeur === hauteur ? 'carre' : largeur > hauteur ? 'horizontale' : 'verticale' };
}
export function empreinteFichier(fichier) {
  const h = crypto.createHash('sha256'); const fd = fs.openSync(fichier, 'r'); const tampon = Buffer.alloc(1024 * 1024);
  try { for (;;) { const n = fs.readSync(fd, tampon, 0, tampon.length, null); if (!n) break; h.update(tampon.subarray(0, n)); } } finally { fs.closeSync(fd); }
  return `sha256:${h.digest('hex')}`;
}

function nomLibre(dossier, nom, ext) {
  const base = `${dateLocale()}-${slug(nom).slice(0, 60) || 'media'}`;
  for (let i = 0; i < 500; i += 1) { const f = path.join(dossier, `${base}${i ? `-${i + 1}` : ''}${ext}`); if (!existe(f)) return f; }
  return path.join(dossier, `${base}-${crypto.randomBytes(3).toString('hex')}${ext}`);
}
/** Où écrire un nouveau fichier du Studio (import, prise, rendu, miniature). */
export function nouveauChemin(brain, entreprise, { nom, ext, origine = 'import' }) {
  const e = String(ext || '').toLowerCase();
  if (!EXTENSIONS[e]) erreur(`Ce type de fichier n'est pas pris en charge (${e || 'sans extension'}). Vidéo : mp4, mov, webm. Son : mp3, wav, m4a. Image : jpg, png, webp.`);
  const d = path.join(dossierStudio(brain, entreprise), SOUS_DOSSIERS[origine] || 'sources');
  fs.mkdirSync(d, { recursive: true });
  return nomLibre(d, nom, e);
}

/** Inscrit dans la médiathèque un fichier déjà posé dans le Studio. */
export async function inscrire(brain, entreprise, fichier, { nom, origine = 'import', droits, personnes, etiquettes, declinaison = '', source = '', note = '' } = {}) {
  const ext = path.extname(fichier).toLowerCase();
  let m = await mesurer(fichier);
  // Une prise du navigateur (webm) n'a pas de durée écrite : on la réécrit sans la recompresser pour pouvoir s'y déplacer.
  if (ext === '.webm' && origine === 'enregistrement' && !m.duree && outils().video.pret) {
    const propre = `${fichier}.propre.webm`;
    const r = await lancer(outils().video.ffmpeg, ['-y', '-v', 'error', '-i', fichier, '-c', 'copy', propre], { delai: 10 * 60 * 1000 });
    if (!r.code && existe(propre)) { fs.renameSync(propre, fichier); m = await mesurer(fichier); } else fs.rmSync(propre, { force: true });
  }
  const ligne = ajouterLigne(brain, entreprise, 'medias', {
    fichier: rel(brain, fichier), nom: String(nom || path.basename(fichier, ext)).slice(0, 160), type: EXTENSIONS[ext], poids: fs.statSync(fichier).size,
    duree: EXTENSIONS[ext] === 'image' ? 0 : m.duree || 0, largeur: m.largeur || 0, hauteur: m.hauteur || 0, orientation: m.orientation || '', son: m.son ?? EXTENSIONS[ext] === 'son',
    origine, droits: DROITS.includes(droits) ? droits : origine === 'import' ? 'a-verifier' : 'a-moi', personnes: Boolean(personnes),
    etiquettes: (Array.isArray(etiquettes) ? etiquettes : []).map((x) => String(x).slice(0, 40)).filter(Boolean).slice(0, 12), declinaison, source, note: String(note).slice(0, 400), transcrit: false,
  });
  journaliser(brain, entreprise, 'media-ajoute', { media: ligne.id, origine, type: ligne.type });
  return ligne;
}

/** Importe un fichier de l'ordinateur : il est copié dans le Studio, l'original n'est pas touché. */
export async function importer(brain, entreprise, source, options = {}) {
  const f = path.resolve(String(source || ''));
  if (!existe(f) || !fs.statSync(f).isFile()) erreur('Je ne trouve pas ce fichier.');
  const taille = fs.statSync(f).size;
  if (taille > POIDS_MAX) erreur('Ce fichier dépasse 2 Go : découpe-le avant de l\'importer.');
  const ext = path.extname(f);
  const cible = nouveauChemin(brain, entreprise, { nom: options.nom || path.basename(f, ext), ext, origine: 'import' });
  exigerPlace(path.dirname(cible), taille);
  fs.copyFileSync(f, cible);
  return inscrire(brain, entreprise, cible, { ...options, nom: options.nom || path.basename(f, ext), origine: 'import' });
}

/** Reçoit un fichier envoyé par le navigateur (import ou prise de l'enregistreur), écrit au fil de l'eau. */
export function recevoir(brain, entreprise, flux, { nom, ext, origine = 'import', taille = 0, ...options } = {}) {
  const cible = nouveauChemin(brain, entreprise, { nom, ext, origine: origine === 'enregistrement' ? 'enregistrement' : 'import' });
  exigerPlace(path.dirname(cible), taille);
  return new Promise((ok, ko) => {
    const sortie = fs.createWriteStream(`${cible}.part`); let recu = 0; let fini = false;
    const rater = (e) => { if (fini) return; fini = true; sortie.destroy(); fs.rmSync(`${cible}.part`, { force: true }); ko(e); };
    flux.on('data', (d) => { recu += d.length; if (recu > POIDS_MAX) { rater(Object.assign(new Error('trop'), { trop: true })); flux.destroy(); } });
    flux.on('error', rater); sortie.on('error', rater);
    sortie.on('finish', () => {
      if (fini) return; fini = true;
      if (!recu) { fs.rmSync(`${cible}.part`, { force: true }); return ko(Object.assign(new Error('vide'), { vide: true })); }
      fs.renameSync(`${cible}.part`, cible);
      inscrire(brain, entreprise, cible, { ...options, nom, origine: origine === 'enregistrement' ? 'enregistrement' : 'import' }).then(ok, ko);
    });
    flux.pipe(sortie);
  }).catch((e) => { if (e.trop) erreur('Ce fichier dépasse 2 Go.'); if (e.vide) erreur('Le fichier reçu est vide.'); throw e; });
}

export function listerMedias(brain, entreprise, { type, origine, recherche } = {}) {
  const q = String(recherche || '').toLowerCase();
  return lireLignes(brain, entreprise, 'medias').filter((m) => !m.archive && (!type || m.type === type) && (!origine || m.origine === origine)
    && (!q || `${m.nom} ${(m.etiquettes || []).join(' ')} ${m.note || ''}`.toLowerCase().includes(q))).reverse();
}
export const trouverMedia = (brain, entreprise, id) => trouverLigne(brain, entreprise, 'medias', id);
export function modifierMedia(brain, entreprise, id, { nom, droits, personnes, etiquettes, note } = {}) {
  const c = {};
  if (nom !== undefined) c.nom = String(nom).slice(0, 160);
  if (droits !== undefined) { if (!DROITS.includes(droits)) erreur('Droits : a-moi, licence ou a-verifier.'); c.droits = droits; }
  if (personnes !== undefined) c.personnes = Boolean(personnes);
  if (etiquettes !== undefined) c.etiquettes = (Array.isArray(etiquettes) ? etiquettes : String(etiquettes).split(',')).map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 12);
  if (note !== undefined) c.note = String(note).slice(0, 400);
  return modifierLigne(brain, entreprise, 'medias', id, c);
}
/** Rien n'est supprimé : le média sort de la liste et son fichier part dans archives/. */
export function archiverMedia(brain, entreprise, id) {
  const m = trouverMedia(brain, entreprise, id);
  const f = path.resolve(brain, m.fichier);
  if (existe(f)) {
    const cible = path.join(brain, 'archives', 'mediatheque', entreprise, path.basename(f));
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    if (!existe(path.join(path.dirname(cible), '.gitignore'))) fs.writeFileSync(path.join(path.dirname(cible), '.gitignore'), '# Médias archivés : trop lourds pour GitHub.\n*\n!.gitignore\n');
    fs.renameSync(f, existe(cible) ? `${cible}.${Date.now()}${path.extname(f)}` : cible);
  }
  journaliser(brain, entreprise, 'media-archive', { media: id });
  return modifierLigne(brain, entreprise, 'medias', id, { archive: true });
}
export { exigerVideo };
