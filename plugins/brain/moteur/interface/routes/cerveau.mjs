// Brain OS — l'interface : les routes du cerveau (/api/v1/cerveau…). Elles ne font que passer par lib/cerveau.mjs,
// qui vérifie chaque chemin avant de lire ou d'écrire. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { ajouterZone, archiverNeurone, carte, creerNeurone, ecrireNeurone, lireNeurone, retirerZone } from '../../lib/cerveau.mjs';

export const RACINE_CERVEAU = '/api/v1/cerveau';
const texte = (v) => typeof v === 'string';

export function lireCerveau(brain, chemin, params) {
  if (chemin === RACINE_CERVEAU) return carte(brain);
  if (chemin === `${RACINE_CERVEAU}/neurone`) return lireNeurone(brain, params.get('id') || '');
  return undefined;
}

export function ecrireCerveau(brain, chemin, corps) {
  if (chemin === `${RACINE_CERVEAU}/enregistrer`) {
    if (!texte(corps.id) || !texte(corps.empreinte) || (corps.contenu !== undefined && !texte(corps.contenu)) || (corps.zone !== undefined && !texte(corps.zone))) throw new ErreurBrain('Demande invalide.');
    return ecrireNeurone(brain, corps.id, { contenu: corps.contenu, empreinte: corps.empreinte, zone: corps.zone });
  }
  if (chemin === `${RACINE_CERVEAU}/creer`) {
    const o = corps.neurone;
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new ErreurBrain('Demande invalide.');
    return creerNeurone(brain, o);
  }
  if (chemin === `${RACINE_CERVEAU}/archiver`) {
    // Retirer ne s'écrit pas d'un seul clic : la demande doit dire qu'elle a été confirmée.
    if (!texte(corps.id) || corps.confirme !== true) throw new ErreurBrain('Demande invalide.');
    return archiverNeurone(brain, corps.id);
  }
  if (chemin === `${RACINE_CERVEAU}/zone`) {
    if (!texte(corps.nom) || !texte(corps.lobe)) throw new ErreurBrain('Demande invalide.');
    return ajouterZone(brain, { nom: corps.nom, lobe: corps.lobe, aide: texte(corps.aide) ? corps.aide : '' });
  }
  if (chemin === `${RACINE_CERVEAU}/retirer-zone`) {
    if (!texte(corps.id)) throw new ErreurBrain('Demande invalide.');
    return retirerZone(brain, corps.id);
  }
  return undefined;
}
