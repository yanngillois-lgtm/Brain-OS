// Brain OS — l'interface : les routes de la bibliothèque des compétences et des missions (/api/v1/competences…).
// La bibliothèque est en lecture seule. Les missions (les process) passent par lib/process.mjs, qui vérifie tout
// avant d'écrire. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { bibliotheque, donneesBibliotheque, ficheCompetence } from '../../lib/competences.mjs';
import { MODELES, archiverProcess, enregistrerProcess, lireProcess, listerProcess } from '../../lib/process.mjs';

export const RACINE_COMPETENCES = '/api/v1/competences';

export function lireCompetences(brain, chemin, params) {
  if (chemin === RACINE_COMPETENCES) return bibliotheque(brain);
  if (chemin === `${RACINE_COMPETENCES}/fiche`) return ficheCompetence(brain, params.get('nom') || '');
  if (chemin === `${RACINE_COMPETENCES}/missions`) return { missions: listerProcess(brain), modeles: MODELES };
  if (chemin === `${RACINE_COMPETENCES}/mission`) return lireProcess(brain, params.get('id') || '');
  return undefined;
}

export function ecrireCompetences(brain, chemin, corps) {
  const c = corps && typeof corps === 'object' && !Array.isArray(corps) ? corps : {};
  if (chemin === `${RACINE_COMPETENCES}/mission/enregistrer`) {
    if (!c.mission || typeof c.mission !== 'object') throw new ErreurBrain('Demande invalide.');
    return enregistrerProcess(brain, c.mission, donneesBibliotheque().competences);
  }
  if (chemin === `${RACINE_COMPETENCES}/mission/archiver`) {
    // Retirer ne se fait pas d'un seul clic : la demande doit dire qu'elle a été confirmée.
    if (typeof c.id !== 'string' || c.confirme !== true) throw new ErreurBrain('Demande invalide.');
    return archiverProcess(brain, c.id);
  }
  return undefined;
}
