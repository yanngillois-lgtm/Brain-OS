// Brain OS — Croissance : démarrer.
// Trois choses pour quelqu'un qui installe Croissance chez lui : ce que SON ordinateur sait faire, qui publie à l'heure
// dite (cet ordinateur, ou un serveur), et où il en est, entreprise par entreprise, avec la prochaine étape.
// Rien n'est installé ni relié ici : ce module regarde et explique.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { dossierPrive, ecrireJson, erreur, lireJson } from '../base.mjs';
import { lireLignes, listerEntreprises } from './stockage.mjs';
import { lireMarque, lireReglages } from './entreprises.mjs';
import { outils, placeLibre } from './outillage.mjs';
import { listerComptes } from './comptes.mjs';
import { etat as etatTreg } from './passerelle.mjs';
import { compte as comptePublicitaire } from './publicite.mjs';

export const MODES = {
  local: 'Local : cet ordinateur publie, quand l\'interface est ouverte',
  hybride: 'Hybride : un serveur publie à l\'heure dite, même ordinateur éteint',
};
export const POSTES = { ordinateur: 'Ordinateur', serveur: 'Serveur' };

// ---------- Ce que l'ordinateur sait faire ----------
const go = (octets) => Math.round((octets / 1e9) * 10) / 10;
/** L'ordinateur, en mots simples : mémoire, place, outils, et ce que cela permet ou non. */
export function capacites(brain) {
  const memoire = Math.round((os.totalmem() / 2 ** 30) * 10) / 10; const coeurs = (os.cpus() || []).length || 1; const libre = go(placeLibre(brain));
  const majeure = Number(process.versions.node.split('.')[0]);
  const o = outils();
  const profil = memoire < 10 ? 'leger' : memoire < 20 ? 'standard' : 'confortable';
  const systeme = process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'macOS' : 'Linux';
  const conseils = [];
  if (majeure < 20) conseils.push(`Node ${process.versions.node} est trop ancien : installe Node 20 ou plus récent.`);
  if (profil === 'leger') conseils.push('Peu de mémoire : lance un seul montage à la fois, et ferme les autres logiciels pendant qu\'il tourne.');
  if (libre && libre < 5) conseils.push(`Il reste ${String(libre).replace('.', ',')} Go sur le disque : libère de la place avant d'importer des vidéos.`);
  if (!o.video.pret) conseils.push(o.video.aide);
  if (!o.transcription.pret) conseils.push(o.transcription.aide);
  const possible = [
    { quoi: 'Fiche de marque, idées, campagnes, scripts, semaine de contenu', pret: majeure >= 20, manque: majeure >= 20 ? '' : 'Node 20 ou plus récent' },
    { quoi: 'Importer et monter des vidéos (coupes, formats, miniatures)', pret: o.video.pret, manque: o.video.pret ? '' : 'ffmpeg' },
    { quoi: 'Transcrire une vidéo et poser des sous-titres', pret: o.video.pret && o.transcription.pret, manque: !o.video.pret ? 'ffmpeg' : o.transcription.pret ? '' : 'la transcription (environ 500 Mo)' },
    { quoi: 'Publier un reel et suivre ses résultats', pret: true, manque: '', note: 'Il faut relier le compte Instagram de chaque entreprise.' },
    { quoi: 'Suivre la publicité Meta', pret: true, manque: '', note: 'Il faut relier un compte publicitaire. Facultatif.' },
  ];
  return { systeme, node: process.versions.node, node_ok: majeure >= 20, memoire_go: memoire, coeurs, disque_libre_go: libre || null, profil, profil_nom: { leger: 'Ordinateur léger', standard: 'Ordinateur standard', confortable: 'Ordinateur confortable' }[profil], outils: { video: o.video.pret, transcription: o.transcription.pret, atelier: o.atelier.present }, possible, conseils };
}

// ---------- Qui publie : cet ordinateur ou un serveur ----------
const fichierMode = (brain) => path.join(brain, '00_systeme', 'croissance.json');
const fichierPoste = () => path.join(dossierPrive(), 'croissance', 'poste.json');
/** Le mode est noté dans le Brain (il voyage avec lui) ; le rôle de la machine reste sur la machine. */
export function mode(brain) {
  const m = (lireJson(fichierMode(brain), {}) || {}).mode; const p = (lireJson(fichierPoste(), {}) || {}).role;
  const choisi = MODES[m] ? m : 'local'; const poste = POSTES[p] ? p : 'ordinateur';
  // En local, la machine qui a l'interface ouverte publie. En hybride, seul le serveur publie : jamais les deux.
  const publie = choisi === 'local' ? poste === 'ordinateur' : poste === 'serveur';
  const explication = choisi === 'local'
    ? (poste === 'ordinateur' ? 'Cet ordinateur publie à l\'heure dite, tant que l\'interface est ouverte. Ordinateur éteint, la publication part à la réouverture.' : 'Le mode est « local » : cette machine, déclarée comme serveur, ne publie pas. C\'est l\'ordinateur qui publie.')
    : (poste === 'serveur' ? 'Ce serveur publie à l\'heure dite. Le compte de chaque entreprise doit être relié ici aussi.' : 'C\'est ton serveur qui publie à l\'heure dite. Cet ordinateur ne publie pas, pour qu\'un contenu ne parte jamais deux fois. Ce que tu programmes ici arrive au serveur à la synchronisation suivante (10 minutes au plus).');
  return { mode: choisi, mode_nom: MODES[choisi], poste, poste_nom: POSTES[poste], publie, explication, modes: MODES };
}
export function reglerMode(brain, nouveau) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Choisir qui publie se décide seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.');
  if (!MODES[nouveau]) erreur('Mode inconnu : local ou hybride.');
  const f = fichierMode(brain); ecrireJson(f, { ...(lireJson(f, {}) || {}), mode: nouveau });
  return mode(brain);
}
/** À lancer une fois sur le serveur : « cette machine est le serveur ». */
export function reglerPoste(role) {
  if (!POSTES[role]) erreur('Rôle inconnu : ordinateur ou serveur.');
  fs.mkdirSync(path.dirname(fichierPoste()), { recursive: true });
  ecrireJson(fichierPoste(), { role });
  return { poste: role, poste_nom: POSTES[role] };
}
/** Cette machine doit-elle envoyer les publications programmées ? */
export const doitPublier = (brain) => mode(brain).publie;

// ---------- Où en est une entreprise ----------
/** Le parcours d'une entreprise : chaque étape, faite ou non, et la prochaine à faire. */
export function parcours(brain, entreprise) {
  const r = lireReglages(brain, entreprise); const m = lireMarque(brain, entreprise);
  const dec = lireLignes(brain, entreprise, 'declinaisons'); const pubs = lireLignes(brain, entreprise, 'publications');
  const comptes = listerComptes(brain, entreprise); const o = outils();
  const publies = pubs.filter((p) => p.envoi === 'publiee'); const mesures = new Set(lireLignes(brain, entreprise, 'mesures').filter((x) => x.publication).map((x) => x.publication)).size;
  let treg = false; try { treg = etatTreg(brain).etat === 'relie'; } catch { treg = false; }
  let comptePub = null; try { comptePub = comptePublicitaire(brain, entreprise); } catch { comptePub = null; }
  const pub = Boolean(comptePub) || Boolean(r.source_publicite);
  const etape = (id, titre, fait, ou, aide, { facultatif = false, detail = '' } = {}) => ({ id, titre, etat: fait ? 'fait' : facultatif ? 'facultatif' : 'a-faire', ou, aide, detail });
  const etapes = [
    etape('reglages', 'Dire où tu publies et à quel rythme', r.configure, 'reglages', 'Choisis tes réseaux et le nombre de contenus par semaine. Deux minutes.'),
    etape('marque', 'Remplir la fiche de marque', m.remplies >= Math.ceil(m.total / 2), 'marque', 'C\'est ce qui évite des scripts passe-partout. La moitié des rubriques suffit pour commencer.', { detail: `${m.remplies} rubrique${m.remplies > 1 ? 's' : ''} sur ${m.total}` }),
    etape('campagne', 'Transformer une première idée en contenus', dec.length > 0, 'campagnes', 'Une idée, un ou deux formats. Ton assistant écrit les scripts.', { detail: dec.length ? `${dec.length} contenu${dec.length > 1 ? 's' : ''}` : '' }),
    etape('script', 'Relire et approuver un script', dec.some((d) => ['production', 'montage', 'revue', 'approuve', 'programme', 'publie', 'analyse'].includes(d.statut)), 'campagnes', 'Rien n\'avance sans ta relecture : approuve, ou demande une correction.'),
    etape('video', 'Installer l\'outil vidéo (ffmpeg)', o.video.pret, 'studio', o.video.aide || 'Installé.', { facultatif: !r.plateformes.some((p) => ['instagram', 'tiktok', 'youtube'].includes(p)) }),
    etape('transcription', 'Installer la transcription (sous-titres)', o.transcription.pret, 'studio', o.transcription.aide || 'Installée.', { facultatif: true }),
    etape('compte', 'Relier le compte Instagram de cette entreprise', comptes.some((c) => c.etat !== 'a-reconnecter'), 'publier', 'Avec ta propre application Meta, gratuite : le guide en 5 étapes est dans l\'onglet. Sans compte relié, tu publies à la main.', { facultatif: !r.plateformes.includes('instagram'), detail: comptes.length ? comptes.map((c) => `@${c.compte}`).join(', ') : '' }),
    etape('publication', 'Publier un premier contenu', publies.length > 0, 'semaine', 'Programme un contenu approuvé, ou publie-le à la main et note-le dans « Ce qui marche ».', { detail: publies.length ? `${publies.length} publié${publies.length > 1 ? 's' : ''}` : '' }),
    etape('mesures', 'Avoir 3 contenus mesurés', mesures >= 3, 'marche', 'À partir de 3 contenus mesurés, « Ce qui marche » commence à comparer.', { detail: `${mesures} sur 3` }),
    etape('treg', 'Relier Treg pour relever tes concurrents', treg, 'concurrents', 'Service extérieur payant à l\'usage, avec ton propre compte et tes plafonds. Sans lui, la veille se fait à la main.', { facultatif: true }),
    etape('publicite', 'Relier un compte publicitaire Meta', Boolean(comptePub), 'publicite', 'Lecture seule au départ. Seulement si tu fais de la publicité.', { facultatif: !pub }),
  ];
  const obligatoires = etapes.filter((e) => e.etat !== 'facultatif');
  const faites = obligatoires.filter((e) => e.etat === 'fait').length;
  const suivante = etapes.find((e) => e.etat === 'a-faire') || null;
  return { entreprise, etapes, faites, total: obligatoires.length, termine: !suivante, suivante };
}

/** Tout ce qu'il faut pour la page « Démarrer » : l'ordinateur, le mode, et le parcours de chaque entreprise. */
export function demarrage(brain, entreprise) {
  const liste = listerEntreprises(brain);
  if (entreprise && !liste.some((e) => e.id === entreprise)) erreur(`Je ne trouve pas l'entreprise « ${entreprise} ».`);
  return {
    ordinateur: capacites(brain), publication: mode(brain),
    entreprises: liste.filter((e) => !entreprise || e.id === entreprise).map((e) => ({ id: e.id, nom: e.nom, ...parcours(brain, e.id) })),
    a_savoir: [
      'Chaque compte est le tien : ton Instagram, ton application Meta, ton compte publicitaire, ton compte Treg. Rien n\'est partagé avec l\'auteur de Brain OS ni avec un autre élève.',
      'Tes jetons et tes clés restent dans le dossier privé de cet ordinateur, hors du Brain. Ils ne partent ni dans la sauvegarde ni sur GitHub.',
      'Rien n\'est publié ni dépensé sans ton clic. La publicité commence en lecture seule.',
    ],
  };
}
