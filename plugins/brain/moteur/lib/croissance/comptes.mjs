// Brain OS — Croissance : les comptes de réseaux reliés à chaque entreprise.
// Le jeton d'accès reste dans le dossier privé de l'ordinateur, jamais dans le Brain ni dans une réponse du moteur.
// Un compte appartient à UNE entreprise : c'est ce qui empêche de publier le contenu de l'une sur le compte de l'autre.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dossierPrive, erreur, lireJson } from '../base.mjs';
import { dossierCroissance, journaliser } from './stockage.mjs';
import * as instagram from './connecteurs/instagram.mjs';

/** Les connecteurs disponibles. Chacun dit ce qu'il sait faire : l'interface n'affiche que ça. */
export const CONNECTEURS = { instagram };
export const A_VENIR = { facebook: 'Facebook', youtube: 'YouTube', tiktok: 'TikTok', linkedin: 'LinkedIn' };

const cleBrain = (brain) => crypto.createHash('sha256').update(path.resolve(brain)).digest('hex').slice(0, 12);
const fichier = (brain) => path.join(dossierPrive(), 'croissance', 'comptes', `${cleBrain(brain)}.json`);
function lireTout(brain) { return lireJson(fichier(brain), {}) || {}; }
function ecrireTout(brain, tout) {
  const f = fichier(brain);
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  fs.writeFileSync(`${f}.tmp`, JSON.stringify(tout, null, 2), { mode: 0o600 });
  fs.renameSync(`${f}.tmp`, f);
}
export function connecteur(plateforme) {
  const c = CONNECTEURS[plateforme];
  if (!c) erreur(A_VENIR[plateforme] ? `${A_VENIR[plateforme]} n'est pas encore relié à Brain OS : pour l'instant, publie ce contenu toi-même.` : `Plateforme inconnue : ${plateforme}.`);
  return c;
}
const publicDe = (plateforme, c) => ({ plateforme, nom: CONNECTEURS[plateforme].NOM, identifiant: c.identifiant, compte: c.compte, type: c.type || '', abonnes: c.abonnes ?? null, relie_le: c.relie_le, expire: c.expire || '', etat: c.etat || 'relie', souci: c.souci || '', capacites: CONNECTEURS[plateforme].CAPACITES });

/** Les comptes d'une entreprise, sans aucun jeton. */
export function listerComptes(brain, entreprise) {
  dossierCroissance(brain, entreprise);
  const e = lireTout(brain)[entreprise] || {};
  return Object.keys(CONNECTEURS).filter((p) => e[p]).map((p) => publicDe(p, e[p]));
}
export function catalogue() {
  return [...Object.entries(CONNECTEURS).map(([id, c]) => ({ id, nom: c.NOM, pret: true, capacites: c.CAPACITES, etapes: c.ETAPES })), ...Object.entries(A_VENIR).map(([id, nom]) => ({ id, nom, pret: false }))];
}
/** Usage interne (publication, mesures) : le compte AVEC son jeton. Ne sort jamais du moteur. */
export function compteComplet(brain, entreprise, plateforme) {
  dossierCroissance(brain, entreprise);
  const c = (lireTout(brain)[entreprise] || {})[plateforme];
  if (!c) erreur(`Aucun compte ${connecteur(plateforme).NOM} n'est relié à cette entreprise.`);
  return c;
}
function noter(brain, entreprise, plateforme, changement) {
  const tout = lireTout(brain);
  if (!tout[entreprise] || !tout[entreprise][plateforme]) return;
  Object.assign(tout[entreprise][plateforme], changement);
  ecrireTout(brain, tout);
}
export const marquerSouci = (brain, entreprise, plateforme, souci) => noter(brain, entreprise, plateforme, { etat: 'a-reconnecter', souci: String(souci).slice(0, 200) });

/** Relie un compte : le jeton est vérifié auprès de la plateforme avant d'être gardé. */
export async function relier(brain, entreprise, plateforme, jeton) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Relier un compte se fait seulement quand tu es là.');
  dossierCroissance(brain, entreprise);
  const c = connecteur(plateforme);
  const propre = String(jeton || '').trim();
  if (!c.FORME_JETON.test(propre)) erreur(`Ce texte ne ressemble pas à un jeton ${c.NOM}. Copie-le en entier depuis la page indiquée.`);
  const profil = await c.verifier(propre);
  const tout = lireTout(brain);
  // Le même compte ne se relie pas à deux entreprises : ce serait la porte ouverte aux mélanges.
  for (const [autre, comptes] of Object.entries(tout)) if (autre !== entreprise && comptes[plateforme] && comptes[plateforme].identifiant === profil.identifiant) erreur(`Ce compte ${c.NOM} (@${profil.compte}) est déjà relié à une autre entreprise de ce Brain.`);
  tout[entreprise] = { ...(tout[entreprise] || {}), [plateforme]: { jeton: propre, ...profil, relie_le: new Date().toISOString(), jeton_le: new Date().toISOString(), expire: new Date(Date.now() + c.DUREE_JETON * 1000).toISOString(), etat: 'relie', souci: '' } };
  ecrireTout(brain, tout);
  journaliser(brain, entreprise, 'compte-relie', { plateforme, compte: profil.compte });
  return publicDe(plateforme, tout[entreprise][plateforme]);
}
/** Oublie le compte sur cet ordinateur. (Chez la plateforme, l'accès se retire dans les réglages de son application.) */
export function delier(brain, entreprise, plateforme) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Retirer un compte se fait seulement quand tu es là.');
  const tout = lireTout(brain);
  if (!tout[entreprise] || !tout[entreprise][plateforme]) erreur('Ce compte n\'est pas relié.');
  const nom = tout[entreprise][plateforme].compte;
  delete tout[entreprise][plateforme];
  ecrireTout(brain, tout);
  journaliser(brain, entreprise, 'compte-retire', { plateforme, compte: nom });
  return { retire: true };
}
/** Prolonge les jetons qui approchent de leur fin (une fois par semaine suffit), et rafraîchit le nombre d'abonnés. */
export async function entretenir(brain, { maintenant = Date.now() } = {}) {
  const tout = lireTout(brain); const bilan = [];
  for (const [entreprise, comptes] of Object.entries(tout)) for (const [plateforme, c] of Object.entries(comptes)) {
    const k = CONNECTEURS[plateforme];
    if (!k || c.etat === 'a-reconnecter') continue;
    const age = maintenant - new Date(c.jeton_le || c.relie_le).getTime();
    if (age < 7 * 86400000) continue;
    try {
      const r = await k.rafraichir(c.jeton);
      noter(brain, entreprise, plateforme, { jeton: r.jeton, jeton_le: new Date(maintenant).toISOString(), expire: new Date(maintenant + r.duree * 1000).toISOString() });
      bilan.push({ entreprise, plateforme, prolonge: true });
    } catch (e) {
      if (e.reconnecter) marquerSouci(brain, entreprise, plateforme, e.message);
      bilan.push({ entreprise, plateforme, prolonge: false });
    }
  }
  return bilan;
}
