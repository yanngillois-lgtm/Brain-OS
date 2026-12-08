// Brain OS — Croissance, le Studio : la transcription d'une vidéo ou d'un son, mot par mot, sur l'ordinateur (whisper.cpp).
// Rien ne part sur Internet. Le résultat est un petit fichier texte rangé avec l'entreprise.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ecrireJson, erreur, existe, lireJson } from '../base.mjs';
import { dossierCroissance, journaliser, modifierLigne } from './stockage.mjs';
import { cheminMedia, trouverMedia } from './medias.mjs';
import { exigerVideo, lancer, outils } from './outillage.mjs';

const fichier = (brain, entreprise, id) => path.join(dossierCroissance(brain, entreprise), 'transcriptions', `${id}.json`);
const arrondi = (n) => Math.round(Number(n) * 100) / 100;

/** Les morceaux de mots de whisper.cpp deviennent des mots : un morceau qui commence par une espace ouvre un mot. */
export function motsDeWhisper(json) {
  const mots = [];
  for (const seg of json.transcription || []) for (const t of seg.tokens || []) {
    const texte = t.text || '';
    if (!texte.trim() || /^\[.*\]$/.test(texte.trim())) continue;
    const de = t.offsets.from / 1000; const a = t.offsets.to / 1000; const dernier = mots.at(-1);
    if (dernier && !/^\s/.test(texte)) { dernier.m += texte; dernier.a = Math.max(dernier.a, a); continue; }
    mots.push({ m: texte.trim(), de, a: Math.max(a, de + 0.02) });
  }
  for (let i = 1; i < mots.length; i += 1) if (mots[i].de < mots[i - 1].a) mots[i].de = Math.min(mots[i - 1].a, mots[i].a - 0.02);
  return mots.filter((w) => w.m).map((w) => ({ m: w.m, de: arrondi(w.de), a: arrondi(w.a) }));
}
/** Regroupe les mots en phrases (un point, ou un blanc de plus de 0,8 s, ou 30 mots). */
export function phrases(mots) {
  const liste = []; let cours = null;
  for (const w of mots) {
    if (cours && (w.de - cours.a > 0.8 || cours.n >= 30)) { liste.push(cours); cours = null; }
    if (!cours) cours = { de: w.de, a: w.a, texte: w.m, n: 1 }; else { cours.texte += ` ${w.m}`; cours.a = w.a; cours.n += 1; }
    if (/[.!?…]$/.test(w.m)) { liste.push(cours); cours = null; }
  }
  if (cours) liste.push(cours);
  return liste.map(({ n, ...s }) => s);
}

/** Le transcripteur réel : whisper.cpp sur un fichier son 16 kHz. */
async function whisper(wav, { langue }) {
  const o = outils().transcription;
  if (!o.pret) erreur(o.aide);
  const base = wav.replace(/\.wav$/, '');
  const r = await lancer(o.commande, ['-m', o.modele, '-f', wav, '-l', langue, '-ojf', '-of', base, '-np'], { delai: 3 * 60 * 60 * 1000 });
  const j = lireJson(`${base}.json`, null);
  if (r.code || !j) erreur('La transcription a échoué. Vérifie que la vidéo a bien du son, puis réessaie.');
  return { mots: motsDeWhisper(j) };
}

/**
 * Transcrit un média. `transcripteur` peut être remplacé (essais automatiques) : il reçoit le fichier son et rend { mots }.
 */
export async function transcrire(brain, entreprise, mediaId, { langue = 'fr', transcripteur = whisper } = {}) {
  const media = trouverMedia(brain, entreprise, mediaId);
  if (!['video', 'son'].includes(media.type)) erreur('On transcrit une vidéo ou un son.');
  if (media.son === false) erreur('Cette vidéo n\'a pas de son : rien à transcrire.');
  if (!/^[a-z]{2}$/.test(langue)) erreur('La langue s\'écrit en deux lettres : fr, en, es…');
  const source = cheminMedia(brain, entreprise, media);
  if (transcripteur === whisper && !outils().transcription.pret) erreur(outils().transcription.aide);
  const travail = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-transcription-'));
  try {
    const wav = path.join(travail, 'son.wav');
    const r = await lancer(exigerVideo().ffmpeg, ['-y', '-v', 'error', '-i', source, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]);
    if (r.code || !existe(wav)) erreur('Je n\'ai pas pu lire le son de ce fichier.');
    const { mots } = await transcripteur(wav, { langue });
    const liste = (Array.isArray(mots) ? mots : []).filter((w) => w && w.m && Number.isFinite(w.de) && Number.isFinite(w.a));
    const t = { media: media.id, langue, duree: media.duree, fait: new Date().toISOString(), texte: liste.map((w) => w.m).join(' '), phrases: phrases(liste), mots: liste };
    fs.mkdirSync(path.dirname(fichier(brain, entreprise, media.id)), { recursive: true });
    ecrireJson(fichier(brain, entreprise, media.id), t);
    modifierLigne(brain, entreprise, 'medias', media.id, { transcrit: true, langue });
    journaliser(brain, entreprise, 'transcription', { media: media.id, mots: liste.length });
    return { media: media.id, mots: liste.length, phrases: t.phrases.length, texte: t.texte.slice(0, 400) };
  } finally { fs.rmSync(travail, { recursive: true, force: true }); }
}
export function lireTranscription(brain, entreprise, mediaId) {
  if (!/^md-\d+$/.test(String(mediaId))) erreur('Média inconnu.');
  return lireJson(fichier(brain, entreprise, mediaId), null);
}
/** La personne corrige le texte d'une phrase (un nom mal entendu) : les mots de la phrase sont répartis sur sa durée. */
export function corrigerPhrase(brain, entreprise, mediaId, index, texte) {
  const t = lireTranscription(brain, entreprise, mediaId);
  if (!t || !t.phrases[index]) erreur('Phrase inconnue.');
  const p = t.phrases[index]; const nouveaux = String(texte || '').trim().split(/\s+/).filter(Boolean).slice(0, 80);
  if (!nouveaux.length) erreur('Le texte est vide.');
  const pas = (p.a - p.de) / nouveaux.length;
  const mots = nouveaux.map((m, i) => ({ m, de: arrondi(p.de + i * pas), a: arrondi(p.de + (i + 1) * pas) }));
  t.mots = [...t.mots.filter((w) => w.a <= p.de + 0.001 || w.de >= p.a - 0.001), ...mots].sort((x, y) => x.de - y.de);
  p.texte = nouveaux.join(' ');
  t.texte = t.mots.map((w) => w.m).join(' ');
  ecrireJson(fichier(brain, entreprise, mediaId), t);
  return p;
}
