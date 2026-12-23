// Brain OS — l'interface : les routes de l'univers « Mon année » (/api/v1/annee…).
// L'objectif, les mois et le tableau de vision s'écrivent dans le tableau « mon-annee » ; les actions sont des tâches du Brain.
// Rien ne part ailleurs : aucun envoi, aucun agenda Google touché. Rend `undefined` si l'adresse n'est pas une des siennes.
import {
  TYPES_ACTION, ajouterAction, anneeParDefaut, bougerElement, cocherAction, modifierAction, phrasePreparer, poserElement,
  rangerEnVrac, reglerMois, reglerObjectif, retirerElement, vueAnnee, vueMois, vueObjectif, vueSemaine, vueTableau,
} from '../../lib/mon-annee.mjs';
import { lister as listerMedias } from '../../lib/mediatheque.mjs';

export const RACINE_ANNEE = '/api/v1/annee';
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const annee = (v) => (v === undefined || v === null || v === '' ? anneeParDefaut() : Number(v));
/** Les images de la médiathèque que le tableau peut montrer. */
function images(brain) {
  try { return listerMedias(brain).medias.filter((m) => m.type === 'image' && m.montrable); } catch { return []; }
}
const chemins = (brain) => new Set(images(brain).map((m) => m.chemin));

export function lireAnnee(brain, chemin, params) {
  const a = annee(params.get('annee'));
  if (chemin === RACINE_ANNEE) return { ...vueAnnee(brain, a), types: TYPES_ACTION, aujourdhui: new Date().toLocaleDateString('sv-SE') };
  if (chemin === `${RACINE_ANNEE}/mois`) return vueMois(brain, a, params.get('mois') || new Date().getMonth() + 1);
  if (chemin === `${RACINE_ANNEE}/semaine`) return vueSemaine(brain, params.get('date') || new Date().toLocaleDateString('sv-SE'));
  if (chemin === `${RACINE_ANNEE}/objectif`) {
    const v = vueObjectif(brain, a, params.get('mois') || new Date().getMonth() + 1);
    return { ...v, phrase: phrasePreparer(v) };
  }
  if (chemin === `${RACINE_ANNEE}/tableau`) {
    const imgs = images(brain);
    return { ...vueTableau(brain, a, { images: new Set(imgs.map((m) => m.chemin)) }), images: imgs.slice(0, 400).map((m) => ({ chemin: m.chemin, nom: m.nom, espace: m.espace, cle: m.cle, miniature: m.miniature })) };
  }
  return undefined;
}

export function ecrireAnnee(brain, chemin, corps) {
  const c = objet(corps);
  const a = annee(c.annee);
  if (chemin === `${RACINE_ANNEE}/objectif`) return reglerObjectif(brain, a, { titre: c.titre, montant: c.montant, unite: c.unite });
  if (chemin === `${RACINE_ANNEE}/mois`) {
    const champs = {};
    for (const k of ['theme', 'resultat', 'priorite', 'prochaine_action']) if (c[k] !== undefined) champs[k] = c[k];
    return reglerMois(brain, a, c.mois, champs);
  }
  if (chemin === `${RACINE_ANNEE}/action`) {
    const champs = {};
    for (const k of ['titre', 'type', 'lieu', 'note', 'du', 'au', 'vers_objectif', 'hebdo', 'jusqu_au', 'fait']) if (c[k] !== undefined) champs[k] = c[k];
    return c.id ? modifierAction(brain, String(c.id), champs) : ajouterAction(brain, champs);
  }
  if (chemin === `${RACINE_ANNEE}/cocher`) return cocherAction(brain, String(c.id || ''), { fait: c.fait !== false, date: c.date });
  if (chemin === `${RACINE_ANNEE}/tableau/poser`) return poserElement(brain, a, { type: c.type, chemin: c.chemin, texte: c.texte, x: c.x, y: c.y, largeur: c.largeur, rotation: c.rotation }, { images: c.type === 'image' ? chemins(brain) : null });
  if (chemin === `${RACINE_ANNEE}/tableau/bouger`) return bougerElement(brain, a, c.id, { x: c.x, y: c.y, largeur: c.largeur, rotation: c.rotation, texte: c.texte });
  if (chemin === `${RACINE_ANNEE}/tableau/retirer`) return retirerElement(brain, a, c.id);
  if (chemin === `${RACINE_ANNEE}/tableau/vrac`) return rangerEnVrac(brain, a);
  return undefined;
}
