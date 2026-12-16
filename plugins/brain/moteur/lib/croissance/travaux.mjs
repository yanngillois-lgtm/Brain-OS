// Brain OS — Croissance : la file des travaux longs (écrire des scripts aujourd'hui, monter et publier demain).
// Un travail est un fichier dans le dossier privé de l'ordinateur. Un « ouvrier » (un programme à part) les traite :
// fermer l'interface ne l'arrête pas. Un travail qui échoue est réessayé plus tard, 4 fois au plus.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { DOSSIER_MOTEUR, ErreurBrain, dossierPrive, erreur, lireJson } from '../base.mjs';

const ESSAIS_MAX = 4;
const ATTENTES = [30, 120, 600]; // secondes avant le 2e, 3e et 4e essai
const cleBrain = (brain) => crypto.createHash('sha256').update(path.resolve(brain)).digest('hex').slice(0, 12);
const dossier = (brain) => path.join(dossierPrive(), 'croissance', 'travaux', cleBrain(brain));
const fichier = (brain, id) => path.join(dossier(brain), `${id}.json`);
const verrou = (brain) => path.join(dossier(brain), 'ouvrier.pid');
function sauver(brain, t) {
  fs.mkdirSync(dossier(brain), { recursive: true, mode: 0o700 });
  const f = fichier(brain, t.id);
  fs.writeFileSync(`${f}.tmp`, JSON.stringify(t, null, 2));
  fs.renameSync(`${f}.tmp`, f);
  return t;
}
// Prendre un fichier-verrou d'un seul geste (création exclusive) : deux programmes lancés au même instant ne peuvent pas l'avoir tous les deux.
// Sans ça, deux ouvriers démarrés ensemble prenaient le même travail, et une publication partait deux fois.
// Un verrou laissé par un programme disparu est repris. « aMoi » : le même programme peut le reprendre (l'ouvrier), ou non (un travail).
function prendre(f, { aMoi = false } = {}) {
  for (let essai = 0; essai < 2; essai += 1) {
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return true; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    let autre = 0; let age = Infinity;
    try { autre = Number(fs.readFileSync(f, 'utf8')) || 0; age = Date.now() - fs.statSync(f).mtimeMs; } catch { continue; }
    if (autre === process.pid) return aMoi;
    // Un verrou tout neuf et encore vide est en train d'être écrit par un autre : il est tenu.
    if (vivant(autre) || (!autre && age < 5000)) return false;
    try { fs.rmSync(f, { force: true }); } catch { return false; }
  }
  return false;
}
const lacher = (f) => { try { fs.rmSync(f, { force: true }); } catch { /* tant pis */ } };
const prise = (brain, id) => path.join(dossier(brain), `${id}.pris`);
const vivant = (pid) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const public_ = (t) => ({ id: t.id, type: t.type, entreprise: t.entreprise, titre: t.titre, etat: t.etat, essais: t.essais, cree: t.cree, fini: t.fini || '', erreur: t.erreur || '', prochain_essai: t.prochain_essai || '', resultat: t.resultat || null });

export function listerTravaux(brain, { entreprise, jours = 7 } = {}) {
  const d = dossier(brain);
  if (!fs.existsSync(d)) return [];
  const limite = Date.now() - jours * 86400000;
  return fs.readdirSync(d).filter((f) => /^t-[0-9a-f]+\.json$/.test(f)).map((f) => lireJson(path.join(d, f), null)).filter(Boolean)
    .filter((t) => (!entreprise || t.entreprise === entreprise) && new Date(t.cree).getTime() >= limite)
    .sort((a, b) => String(b.cree).localeCompare(String(a.cree))).map(public_);
}

/** Dépose un travail. Avec la même clé, on ne dépose pas deux fois : on rend le travail déjà en file. */
export function deposer(brain, { type, entreprise, titre = '', entree = {}, cle } = {}) {
  if (!type || !entreprise) erreur('Un travail a un type et une entreprise.');
  const empreinte = cle || `${type}:${entreprise}:${JSON.stringify(entree)}`;
  const d = dossier(brain);
  if (fs.existsSync(d)) {
    for (const f of fs.readdirSync(d).filter((x) => /^t-[0-9a-f]+\.json$/.test(x))) {
      const t = lireJson(path.join(d, f), null);
      if (t && t.cle === empreinte && ['attente', 'en-cours'].includes(t.etat)) return { ...public_(t), deja: true };
    }
  }
  const t = sauver(brain, { id: `t-${crypto.randomBytes(6).toString('hex')}`, type, entreprise, titre: String(titre).slice(0, 200), entree, cle: empreinte, etat: 'attente', essais: 0, cree: new Date().toISOString() });
  return public_(t);
}

/**
 * Traite les travaux en attente, un par un (un seul à la fois : les petits ordinateurs n'aiment pas deux rendus ensemble).
 * `faire` reçoit le travail et rend son résultat ; une erreur le renvoie en file avec un délai.
 */
export async function traiter(brain, faire, { maintenant = () => Date.now(), max = 50 } = {}) {
  const d = dossier(brain);
  if (!fs.existsSync(d)) return { traites: 0, reste: 0 };
  let traites = 0;
  for (let tour = 0; tour < max; tour += 1) {
    const tous = fs.readdirSync(d).filter((f) => /^t-[0-9a-f]+\.json$/.test(f)).map((f) => lireJson(path.join(d, f), null)).filter(Boolean);
    // Un travail « en cours » dont l'ouvrier a disparu (ordinateur éteint, programme fermé) repart en file.
    for (const t of tous) if (t.etat === 'en-cours' && !vivant(t.ouvrier)) { t.etat = 'attente'; delete t.ouvrier; sauver(brain, t); }
    // Le premier travail en attente que personne d'autre n'a pris, relu une fois pris : un autre a pu le finir entre-temps.
    let t = null;
    for (const x of tous.filter((y) => y.etat === 'attente' && (!y.prochain_essai || new Date(y.prochain_essai).getTime() <= maintenant())).sort((a, b) => String(a.cree).localeCompare(String(b.cree)))) {
      if (!prendre(prise(brain, x.id))) continue;
      const frais = lireJson(fichier(brain, x.id), null);
      if (frais && frais.etat === 'attente') { t = frais; break; }
      lacher(prise(brain, x.id));
    }
    if (!t) break;
    t.etat = 'en-cours'; t.ouvrier = process.pid; t.essais += 1; sauver(brain, t);
    try {
      t.resultat = (await faire(t)) ?? null;
      t.etat = 'termine'; t.erreur = ''; t.fini = new Date().toISOString();
    } catch (e) {
      // Le message gardé est celui qu'on montrera : une phrase, jamais une pile d'appels.
      t.erreur = e instanceof ErreurBrain ? e.message : 'Une erreur inattendue a interrompu ce travail.';
      if (t.essais >= ESSAIS_MAX) { t.etat = 'echec'; t.fini = new Date().toISOString(); }
      else { t.etat = 'attente'; t.prochain_essai = new Date(maintenant() + ATTENTES[t.essais - 1] * 1000).toISOString(); }
    }
    delete t.ouvrier; sauver(brain, t); lacher(prise(brain, t.id)); traites += 1;
  }
  const reste = fs.readdirSync(d).filter((f) => /^t-[0-9a-f]+\.json$/.test(f)).map((f) => lireJson(path.join(d, f), null)).filter((t) => t && t.etat === 'attente').length;
  return { traites, reste };
}

/** Relance à la main un travail en échec. */
export function relancer(brain, id) {
  if (!/^t-[0-9a-f]+$/.test(String(id))) erreur('Travail inconnu.');
  const t = lireJson(fichier(brain, id), null);
  if (!t) erreur('Travail inconnu.');
  if (t.etat !== 'echec') erreur('Seul un travail en échec se relance.');
  t.etat = 'attente'; t.essais = 0; delete t.prochain_essai; delete t.fini;
  return public_(sauver(brain, t));
}

/** Les types de travaux et ce qu'ils font. D'autres viendront (montage, publication). */
async function executer(brain, t) {
  if (t.type === 'scripts') {
    const { ecrireScripts } = await import('./campagnes.mjs');
    return ecrireScripts(brain, t.entreprise, t.entree.campagne);
  }
  if (t.type === 'transcription') return (await import('./transcription.mjs')).transcrire(brain, t.entreprise, t.entree.media, { langue: t.entree.langue || 'fr' });
  if (t.type === 'rendu') { const r = await (await import('./montage.mjs')).rendre(brain, t.entreprise, t.entree.montage); return { montage: r.montage.id, rendu: r.rendu.id, duree: r.rendu.duree }; }
  if (t.type === 'consigne') { const r = await (await import('./montage.mjs')).appliquerConsigne(brain, t.entreprise, t.entree.montage, t.entree.consigne); return { montage: r.montage.id, version: r.montage.version, change: r.change, resume: r.resume }; }
  if (t.type === 'clips') return (await import('./clips.mjs')).proposerClips(brain, t.entreprise, t.entree.media, { nombre: t.entree.nombre });
  if (t.type === 'publication') return (await import('./publication.mjs')).publier(brain, t.entreprise, t.entree.publication);
  if (t.type === 'mesures') return (await import('./mesures.mjs')).collecter(brain, t.entreprise);
  if (t.type === 'installer-transcription') { const r = await (await import('./outillage.mjs')).installerTranscription(); return { pret: r.pret }; }
  throw new ErreurBrain(`Je ne sais pas faire ce travail : ${t.type}.`);
}

/** L'ouvrier : traite la file jusqu'à ce qu'elle soit vide (en attendant les réessais), puis s'arrête. Un seul à la fois. */
export async function ouvrier(brain, { faire = (t) => executer(brain, t), attendre = true } = {}) {
  fs.mkdirSync(dossier(brain), { recursive: true, mode: 0o700 });
  if (!prendre(verrou(brain), { aMoi: true })) return { deja: true };
  let total = 0;
  try {
    for (;;) {
      const r = await traiter(brain, faire);
      total += r.traites;
      if (!r.reste || !attendre) break;
      await new Promise((ok) => { setTimeout(ok, 15000); });
    }
  } finally { try { fs.rmSync(verrou(brain), { force: true }); } catch { /* tant pis */ } }
  return { traites: total };
}

/** Lance l'ouvrier dans un programme à part, détaché : il continue si l'interface se ferme. */
export function lancerOuvrier(brain) {
  const autre = Number(fs.existsSync(verrou(brain)) ? fs.readFileSync(verrou(brain), 'utf8') : 0);
  if (autre && vivant(autre)) return { deja: true };
  const env = { ...process.env }; delete env.BRAIN_OS_INTERFACE_CODE;
  const enfant = spawn(process.execPath, [path.join(DOSSIER_MOTEUR, 'brain.mjs'), 'croissance', 'ouvrier', '--brain', brain], { detached: true, stdio: 'ignore', env, windowsHide: true });
  enfant.on('error', () => {});
  enfant.unref();
  return { lance: true };
}
