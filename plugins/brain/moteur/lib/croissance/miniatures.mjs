// Brain OS — Croissance, le Studio : les miniatures (1280 × 720).
// Une image tirée de la vidéo (ou une photo), un texte court par-dessus, la couleur de l'entreprise. Trois modèles,
// qu'on peut rendre d'un coup pour comparer. L'image d'origine n'est jamais modifiée.
import fs from 'node:fs';
import path from 'node:path';
import { erreur, existe } from '../base.mjs';
import { journaliser } from './stockage.mjs';
import { cheminMedia, dossierStudio, inscrire, nouveauChemin, trouverMedia } from './medias.mjs';
import { exigerVideo, lancer } from './outillage.mjs';
import { couleurAss, couleurStudio, enteteAss, texteAss } from './montage.mjs';

const L = 1280; const H = 720;
/** Chaque modèle est un calque de texte posé sur l'image : où, quelle taille, quel fond. */
export const MODELES = {
  bandeau: { nom: 'Bandeau en bas', style: (c) => `Style: T,Arial,92,&H00FFFFFF,&H00FFFFFF,${couleurAss(c)},${couleurAss(c)},-1,0,0,0,100,100,0,0,3,22,0,2,70,70,56,1` },
  gauche: { nom: 'Grand texte à gauche', style: () => 'Style: T,Arial,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&HB4000000,-1,0,0,0,100,100,0,0,1,9,4,4,64,560,40,1' },
  haut: { nom: 'Titre en haut', style: (c) => `Style: T,Arial,100,${couleurAss(c)},&H00FFFFFF,&H00FFFFFF,&H00FFFFFF,-1,0,0,0,100,100,0,0,3,20,0,8,70,70,48,1` },
};

/** Fabrique une miniature. `texte` : 6 mots au plus se lisent bien. `t` : la seconde de la vidéo à prendre. */
export async function creerMiniature(brain, entreprise, { media: mediaId, t = 0, texte = '', modele = 'bandeau', couleur } = {}) {
  const media = trouverMedia(brain, entreprise, mediaId);
  if (!['video', 'image'].includes(media.type)) erreur('Une miniature part d\'une vidéo ou d\'une image.');
  if (!MODELES[modele]) erreur(`Modèle inconnu : ${modele}. Choix : ${Object.keys(MODELES).join(', ')}.`);
  const mots = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const instant = media.type === 'video' ? Math.max(0, Math.min(Math.max(0, media.duree - 0.2), Number(t) || 0)) : 0;
  const source = cheminMedia(brain, entreprise, media); const { ffmpeg } = exigerVideo();
  const teinte = /^#[0-9a-fA-F]{6}$/.test(couleur || '') ? couleur : couleurStudio(brain, entreprise);
  const travail = path.join(dossierStudio(brain, entreprise), 'travail', `miniature-${process.pid}-${Date.now()}`);
  fs.mkdirSync(travail, { recursive: true });
  try {
    const filtres = [`scale=${L}:${H}:force_original_aspect_ratio=increase`, `crop=${L}:${H}`, 'setsar=1'];
    if (mots) {
      fs.writeFileSync(path.join(travail, 'texte.ass'), `${enteteAss(L, H, [MODELES[modele].style(teinte)])}Dialogue: 0,0:00:00.00,0:10:00.00,T,,0,0,0,,${texteAss(mots)}\n`);
      filtres.push('subtitles=filename=texte.ass');
    }
    const args = ['-y', '-v', 'error', ...(media.type === 'video' ? ['-ss', instant.toFixed(2)] : []), '-i', source, '-vf', filtres.join(','), '-frames:v', '1', '-q:v', '2', '-update', '1', 'miniature.jpg'];
    const r = await lancer(ffmpeg, args, { cwd: travail, delai: 2 * 60 * 1000 });
    const brut = path.join(travail, 'miniature.jpg');
    if (r.code || !existe(brut) || !fs.statSync(brut).size) erreur('La miniature n\'a pas pu être fabriquée.');
    const cible = nouveauChemin(brain, entreprise, { nom: `miniature-${media.nom}-${modele}`, ext: '.jpg', origine: 'miniature' });
    fs.renameSync(brut, cible);
    const ligne = await inscrire(brain, entreprise, cible, { nom: `Miniature · ${mots || media.nom} · ${MODELES[modele].nom}`, origine: 'miniature', droits: media.droits, personnes: media.personnes, source: media.id, note: JSON.stringify({ t: instant, texte: mots, modele, couleur: teinte }) });
    journaliser(brain, entreprise, 'miniature', { media: ligne.id, source: media.id, modele });
    return ligne;
  } finally { fs.rmSync(travail, { recursive: true, force: true }); }
}
/** Les trois modèles d'un coup, pour choisir à l'œil. Un par un : les petits ordinateurs n'aiment pas les rendus en parallèle. */
export async function variantes(brain, entreprise, options = {}) {
  const liste = [];
  for (const modele of Object.keys(MODELES)) liste.push(await creerMiniature(brain, entreprise, { ...options, modele }));
  return liste;
}
