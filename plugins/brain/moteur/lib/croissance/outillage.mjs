// Brain OS — Croissance, le Studio : les outils de l'ordinateur (ffmpeg pour la vidéo, whisper.cpp pour la transcription).
// Le moteur ne les embarque pas : il les trouve, dit ce qui manque en une phrase, et sait installer la transcription.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { ErreurBrain, dossierPrive, erreur, lireJson } from '../base.mjs';

const WIN = process.platform === 'win32';
const existe = (f) => { try { return Boolean(f) && fs.existsSync(f); } catch { return false; } };

function surLeChemin(nom) {
  const r = spawnSync(WIN ? 'where' : 'which', [nom], { encoding: 'utf8', windowsHide: true });
  return !r.status && r.stdout.trim() ? r.stdout.trim().split(/\r?\n/)[0] : '';
}
function chercher(dossier, motif, niveau = 0) {
  if (!existe(dossier) || niveau > 4) return '';
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    const f = path.join(dossier, e.name);
    if (e.isDirectory()) { const x = chercher(f, motif, niveau + 1); if (x) return x; } else if (motif.test(e.name)) return f;
  }
  return '';
}

export const dossierWhisper = () => path.join(dossierPrive(), 'whisper');
const MODELE_DEFAUT = 'ggml-small.bin'; // 466 Mo : assez juste en français, tourne sur un petit ordinateur

function trouverWhisper() {
  if (existe(process.env.WHISPER_CLI)) return process.env.WHISPER_CLI;
  const motif = /^whisper-cli(\.exe)?$/;
  const voix = lireJson(path.join(dossierPrive(), 'voix.json'), {}) || {};
  if (voix.whisper && existe(voix.whisper.commande) && motif.test(path.basename(voix.whisper.commande))) return voix.whisper.commande;
  return chercher(dossierWhisper(), motif) || chercher(path.join(os.homedir(), '.claude', 'skills', 'short-editing', '.runtime', 'whisper'), motif) || surLeChemin('whisper-cli');
}
function trouverModele() {
  const m = process.env.WHISPER_MODEL;
  if (m && m.endsWith('.bin') && existe(m)) return m;
  const voix = lireJson(path.join(dossierPrive(), 'voix.json'), {}) || {};
  if (voix.whisper && existe(voix.whisper.modele)) return voix.whisper.modele;
  const dossiers = [dossierWhisper(), WIN ? path.join(process.env.LOCALAPPDATA || '', 'whisper-cpp') : path.join(os.homedir(), '.cache', 'whisper-cpp')];
  for (const d of dossiers) { const f = chercher(d, /^ggml-.*\.bin$/, 3); if (f) return f; }
  return '';
}

/** Ce que l'ordinateur sait faire, et la phrase à dire quand il manque quelque chose. */
export function outils() {
  const ffmpeg = process.env.BRAIN_OS_FFMPEG || surLeChemin('ffmpeg');
  const ffprobe = process.env.BRAIN_OS_FFPROBE || surLeChemin('ffprobe');
  const whisper = trouverWhisper(); const modele = trouverModele();
  const atelier = existe(path.join(os.homedir(), '.claude', 'skills', 'short-editing', 'SKILL.md'));
  const installer = WIN ? 'winget install Gyan.FFmpeg' : process.platform === 'darwin' ? 'brew install ffmpeg' : 'sudo apt install ffmpeg';
  return {
    video: { pret: Boolean(ffmpeg && ffprobe), ffmpeg, ffprobe, aide: ffmpeg && ffprobe ? '' : `Il manque ffmpeg, l'outil qui lit et monte les vidéos. Pour l'installer : ${installer}` },
    transcription: { pret: Boolean(whisper && modele), commande: whisper, modele,
      aide: whisper && modele ? '' : WIN ? 'La transcription n\'est pas installée. Clique « Installer la transcription » (environ 500 Mo, une seule fois, tout reste sur ton ordinateur).'
        : process.platform === 'darwin' ? 'La transcription n\'est pas installée. Lance « brew install whisper-cpp », puis clique « Installer la transcription » pour le modèle (environ 500 Mo).'
          : 'La transcription n\'est pas installée. Installe whisper.cpp (whisper-cli dans le PATH), puis clique « Installer la transcription » pour le modèle (environ 500 Mo).' },
    atelier: { present: atelier, aide: atelier ? 'L\'atelier vidéo (video-agent-skills) est installé : dis « monte ce short » à ton assistant pour un montage plus poussé.' : '' },
  };
}
export function exigerVideo() { const o = outils(); if (!o.video.pret) erreur(o.video.aide); return o.video; }

/** Lance un outil et rend ce qu'il a écrit. Jamais de ligne de commande : des arguments séparés. */
export function lancer(commande, args, { cwd, delai = 30 * 60 * 1000 } = {}) {
  return new Promise((ok, ko) => {
    const p = spawn(commande, args, { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let sortie = ''; let erreurs = '';
    p.stdout.on('data', (d) => { if (sortie.length < 4e6) sortie += d; });
    p.stderr.on('data', (d) => { erreurs = (erreurs + d).slice(-200000); });
    const minuteur = setTimeout(() => { p.kill(); }, delai);
    p.on('error', () => { clearTimeout(minuteur); ko(new ErreurBrain(`Impossible de lancer ${path.basename(commande)}.`)); });
    p.on('close', (code) => { clearTimeout(minuteur); ok({ code, sortie, erreurs }); });
  });
}

async function telecharger(url, cible, dire) {
  const r = await fetch(url);
  if (!r.ok) erreur(`Le téléchargement a échoué (${r.status}). Vérifie ta connexion et réessaie.`);
  const total = Number(r.headers.get('content-length')) || 0;
  const sortie = fs.createWriteStream(`${cible}.part`);
  let recu = 0; let vu = 0;
  for await (const bloc of r.body) {
    if (!sortie.write(bloc)) await new Promise((ok) => { sortie.once('drain', ok); });
    recu += bloc.length;
    if (total && recu / total - vu >= 0.1) { vu = recu / total; dire(`${Math.round(vu * 100)} %`); }
  }
  await new Promise((ok, ko) => { sortie.end((e) => (e ? ko(e) : ok())); });
  fs.renameSync(`${cible}.part`, cible);
}

/**
 * Installe la transcription locale : le programme officiel whisper.cpp (Windows) et un modèle de parole.
 * Rien n'est payant, rien ne part de l'ordinateur ensuite. Sur Mac et Linux, le programme s'installe par le gestionnaire du système.
 */
export async function installerTranscription({ dire = () => {} } = {}) {
  const d = dossierWhisper();
  fs.mkdirSync(d, { recursive: true });
  if (!trouverWhisper()) {
    if (!WIN) erreur(process.platform === 'darwin' ? 'Installe d\'abord le programme : brew install whisper-cpp' : 'Installe d\'abord whisper.cpp (https://github.com/ggml-org/whisper.cpp) et mets whisper-cli dans le PATH.');
    const zip = path.join(d, 'whisper-bin-x64.zip');
    dire('Téléchargement du programme de transcription…');
    await telecharger('https://github.com/ggml-org/whisper.cpp/releases/latest/download/whisper-bin-x64.zip', zip, dire);
    const r = await lancer('tar', ['-xf', zip, '-C', d]);
    fs.rmSync(zip, { force: true });
    if (r.code || !trouverWhisper()) erreur('Le programme de transcription n\'a pas pu être décompressé.');
  }
  if (!trouverModele()) {
    dire('Téléchargement du modèle de parole (environ 500 Mo)…');
    await telecharger(`https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODELE_DEFAUT}`, path.join(d, MODELE_DEFAUT), dire);
  }
  return outils().transcription;
}

/** La place libre sur le disque d'un dossier, en octets (0 si on ne sait pas). */
export function placeLibre(dossier) {
  try { let d = dossier; while (!existe(d)) d = path.dirname(d); const s = fs.statfsSync(d); return Number(s.bavail) * Number(s.bsize); } catch { return 0; }
}
export function exigerPlace(dossier, besoin) {
  const libre = placeLibre(dossier);
  const minimum = Math.max(besoin * 2, 500 * 1024 * 1024);
  if (libre && libre < minimum) erreur(`Il ne reste que ${(libre / 1e9).toFixed(1)} Go sur le disque : libère de la place avant de continuer.`);
}
