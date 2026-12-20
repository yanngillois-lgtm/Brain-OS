// Brain OS — l'interface : les routes de la médiathèque (/api/v1/mediatheque…). Elles ne font que passer par
// lib/mediatheque.mjs, qui vérifie chaque chemin avant de toucher au disque. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { PLAFOND, PLAFOND_MINIATURE, archiver, copier, creerDossier, deplacer, etiqueter, fichierMedia, lireMiniature, lister, listerArchives, modifier, ouvrir, poserMiniature, recevoir, renommerDossier, restaurer, retirerDossier } from '../../lib/mediatheque.mjs';

export const RACINE_MEDIATHEQUE = '/api/v1/mediatheque';
/** Les deux adresses qu'une balise <img> ou <video> doit pouvoir lire : elles acceptent le code d'accès dans l'adresse. */
export const FICHIER_MEDIA = `${RACINE_MEDIATHEQUE}/fichier`;
export const MINIATURE_MEDIA = `${RACINE_MEDIATHEQUE}/miniature`;
export const DEPOT_MEDIA = `${RACINE_MEDIATHEQUE}/deposer`;
export const TAILLE_MINIATURE = PLAFOND_MINIATURE;
export { PLAFOND as TAILLE_MEDIA };

const texte = (x, max = 400) => typeof x === 'string' && x.length <= max;
const chemins = (x) => Array.isArray(x) && x.length > 0 && x.length <= 500 && x.every((c) => texte(c, 1500));

export function lireMediatheque(brain, chemin) {
  if (chemin === RACINE_MEDIATHEQUE) return lister(brain);
  if (chemin === `${RACINE_MEDIATHEQUE}/archives`) return { archives: listerArchives(brain) };
  return undefined;
}
/** Le fichier d'un média, ou sa miniature : le serveur l'envoie par morceaux. */
export function fichierAEnvoyer(brain, chemin, params) {
  const c = String(params.get('chemin') || '').slice(0, 1500);
  if (chemin === MINIATURE_MEDIA) return { ...lireMiniature(brain, c), miniature: true };
  const f = fichierMedia(brain, c);
  return { ...f, telecharger: !f.montrable || params.get('telecharger') === '1' };
}
/** Le dépôt d'un média : le corps de la demande est le fichier lui-même, écrit sur le disque au fil de l'eau. */
export function deposerMedia(brain, params, flux, taille) {
  return recevoir(brain, flux, { espace: String(params.get('espace') || '').slice(0, 200), dossier: String(params.get('dossier') || '').slice(0, 1200), nom: String(params.get('nom') || '').slice(0, 300), taille });
}
export function deposerMiniature(brain, params, contenu) {
  return poserMiniature(brain, String(params.get('chemin') || '').slice(0, 1500), contenu, { largeur: params.get('largeur'), hauteur: params.get('hauteur'), duree: params.get('duree') });
}

export async function ecrireMediatheque(brain, chemin, corps) {
  const invalide = () => { throw new ErreurBrain('Demande invalide.'); };
  if (chemin === `${RACINE_MEDIATHEQUE}/modifier`) {
    if (!texte(corps.chemin, 1500) || !corps.changement || typeof corps.changement !== 'object' || Array.isArray(corps.changement)) invalide();
    const c = corps.changement; const propre = {};
    if (c.nom !== undefined) { if (!texte(c.nom, 200)) invalide(); propre.nom = c.nom; }
    if (c.etiquettes !== undefined) { if (!Array.isArray(c.etiquettes) || c.etiquettes.length > 40 || !c.etiquettes.every((e) => texte(e, 80))) invalide(); propre.etiquettes = c.etiquettes; }
    if (c.droits !== undefined) { if (!texte(c.droits, 20)) invalide(); propre.droits = c.droits; }
    if (c.note !== undefined) { if (!texte(c.note, 400)) invalide(); propre.note = c.note; }
    if (c.personnes !== undefined) propre.personnes = c.personnes === true;
    return modifier(brain, corps.chemin, propre);
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/etiqueter`) {
    if (!chemins(corps.chemins)) invalide();
    return etiqueter(brain, corps.chemins, { ajouter: texte(corps.ajouter, 200) ? corps.ajouter : '', retirer: texte(corps.retirer, 200) ? corps.retirer : '' });
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/deplacer`) {
    if (!chemins(corps.chemins) || !texte(corps.espace, 200) || (corps.dossier !== undefined && !texte(corps.dossier, 1200))) invalide();
    return deplacer(brain, corps.chemins, { espace: corps.espace, dossier: corps.dossier || '' });
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/archiver`) { if (!chemins(corps.chemins)) invalide(); return archiver(brain, corps.chemins); }
  if (chemin === `${RACINE_MEDIATHEQUE}/restaurer`) { if (!chemins(corps.chemins)) invalide(); return restaurer(brain, corps.chemins); }
  if (chemin === `${RACINE_MEDIATHEQUE}/dossier`) {
    if (!texte(corps.espace, 200) || !texte(corps.nom, 80) || (corps.parent !== undefined && !texte(corps.parent, 1200))) invalide();
    return creerDossier(brain, corps.espace, corps.nom, corps.parent || '');
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/renommer-dossier`) {
    if (!texte(corps.espace, 200) || !texte(corps.chemin, 1200) || !texte(corps.nom, 80)) invalide();
    return renommerDossier(brain, corps.espace, corps.chemin, corps.nom);
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/retirer-dossier`) {
    if (!texte(corps.espace, 200) || !texte(corps.chemin, 1200)) invalide();
    return retirerDossier(brain, corps.espace, corps.chemin);
  }
  if (chemin === `${RACINE_MEDIATHEQUE}/ouvrir`) { if (!texte(corps.chemin, 1500)) invalide(); return ouvrir(brain, corps.chemin); }
  if (chemin === `${RACINE_MEDIATHEQUE}/copier`) {
    if (corps.vers !== undefined && !texte(corps.vers, 500)) invalide();
    return copier(brain, { vers: corps.vers });
  }
  return undefined;
}
