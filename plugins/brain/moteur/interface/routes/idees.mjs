// Brain OS — l'interface : les routes des idées (/api/v1/idees…). Elles ne font que passer par le cœur des idées,
// qui vérifie tout avant d'écrire. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { listerDomaines, listerProjets } from '../../lib/registre.mjs';
import { capturerIdees, passerEnContenu, ajouterIdees, lireIdee, listerIdees, modifierIdee, tableauDeBord, STATUTS, PRIORITES } from '../../lib/idees/coeur.mjs';

import { garderDecoupage, proposerDecoupage } from '../../lib/idees/decoupage.mjs';
import { chercherIdees, declarerDistinctes, fusionnerIdees, ideesJumelles } from '../../lib/idees/recherche.mjs';
import { detacherPiece, etatPieces, joindreFichier, joindreLien, listerPieces, ouvrirPiece, reglerDossier, PLAFOND_ENVOI } from '../../lib/idees/pieces.mjs';

export const RACINE_IDEES = '/api/v1/idees';
const ID = /^[a-z]-\d{1,8}$/;
const objet = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Ce que le menu affiche : la boîte « à trier » et le nombre d'idées en cours par catégorie. */
export function resumeIdees(brain) {
  const t = tableauDeBord(brain);
  return { a_trier: t.a_trier, total: t.total, categories: t.categories.map((c) => ({ id: c.id, nom: c.nom, en_cours: c.en_cours })) };
}

export function lireIdees(brain, chemin, params) {
  if (chemin === RACINE_IDEES) {
    const t = (k) => params.get(k) || undefined;
    return {
      tableau: tableauDeBord(brain),
      idees: listerIdees(brain, { categorie: t('categorie'), domaine: t('domaine'), statut: t('statut'), q: t('q') }),
      domaines: listerDomaines(brain).map((d) => ({ id: d.dossier, nom: d.nom })),
      projets: listerProjets(brain).map((p) => ({ id: p.id, nom: p.nom, domaine: p.domaine })),
      statuts: STATUTS, priorites: PRIORITES,
    };
  }
  if (chemin === `${RACINE_IDEES}/fiche`) {
    const id = params.get('id') || '';
    if (!ID.test(id)) throw new ErreurBrain('Idée inconnue.');
    return { ...lireIdee(brain, id), pieces: listerPieces(brain, id), rangement: etatPieces(brain), jumelles: ideesJumelles(brain, { id, limite: 5 }) };
  }
  if (chemin === `${RACINE_IDEES}/chercher`) return chercherIdees(brain, String(params.get('q') || '').slice(0, 200), { limite: Number(params.get('limite')) || 20 });
  if (chemin === `${RACINE_IDEES}/jumelles`) return { jumelles: ideesJumelles(brain, { limite: 30 }) };
  return undefined;
}

/** Le dépôt d'un fichier : le corps de la demande est le fichier lui-même, l'idée et le nom sont dans l'adresse. */
export const DEPOT_PIECE = `${RACINE_IDEES}/joindre-fichier`;
export const TAILLE_DEPOT = PLAFOND_ENVOI;
export function deposerPiece(brain, params, contenu) {
  const idee = params.get('idee') || '';
  if (!ID.test(idee)) throw new ErreurBrain('Idée inconnue.');
  return joindreFichier(brain, idee, { nom: String(params.get('nom') || '').slice(0, 300), contenu });
}

// Une seule demande à l'assistant à la fois : deux clics ne paient pas deux fois.
let decoupageEnCours = false;

export async function ecrireIdees(brain, chemin, corps, { lancer } = {}) {
  if (chemin === `${RACINE_IDEES}/decouper`) {
    if (!ID.test(corps.id || '')) throw new ErreurBrain('Demande invalide.');
    if (decoupageEnCours) throw new ErreurBrain('Je prépare déjà un découpage. Attends la fin, puis redemande.');
    decoupageEnCours = true;
    try { return await proposerDecoupage(brain, corps.id, lancer ? { lancer } : {}); } finally { decoupageEnCours = false; }
  }
  if (chemin === `${RACINE_IDEES}/garder-decoupage`) {
    if (!ID.test(corps.id || '') || !Array.isArray(corps.sous_idees)) throw new ErreurBrain('Demande invalide.');
    return garderDecoupage(brain, corps.id, corps.sous_idees, { origine: 'interface' });
  }
  if (chemin === `${RACINE_IDEES}/ajouter`) {
    if (!objet(corps.idee)) throw new ErreurBrain('Demande invalide.');
    return ajouterIdees(brain, corps.idee, { origine: 'interface' });
  }
  if (chemin === `${RACINE_IDEES}/joindre-lien`) {
    if (!ID.test(corps.idee || '') || typeof corps.url !== 'string') throw new ErreurBrain('Demande invalide.');
    return joindreLien(brain, corps.idee, { url: corps.url, nom: typeof corps.nom === 'string' ? corps.nom : '' });
  }
  if (chemin === `${RACINE_IDEES}/ouvrir-piece`) {
    if (!ID.test(corps.id || '')) throw new ErreurBrain('Demande invalide.');
    return ouvrirPiece(brain, corps.id);
  }
  if (chemin === `${RACINE_IDEES}/detacher-piece`) {
    if (!ID.test(corps.id || '')) throw new ErreurBrain('Demande invalide.');
    return detacherPiece(brain, corps.id);
  }
  if (chemin === `${RACINE_IDEES}/dossier-pieces`) {
    if (typeof corps.dossier !== 'string' || corps.dossier.length > 500) throw new ErreurBrain('Demande invalide.');
    return reglerDossier(brain, corps.dossier);
  }
  if (chemin === `${RACINE_IDEES}/capturer`) {
    if (typeof corps.texte !== 'string' || corps.texte.length > 12000) throw new ErreurBrain('Demande invalide.');
    return capturerIdees(brain, corps.texte, { categorie: typeof corps.categorie === 'string' ? corps.categorie : undefined, domaine: typeof corps.domaine === 'string' ? corps.domaine : undefined, origine: 'interface' });
  }
  if (chemin === `${RACINE_IDEES}/fusionner`) {
    if (!ID.test(corps.garde || '') || !ID.test(corps.autre || '')) throw new ErreurBrain('Demande invalide.');
    return fusionnerIdees(brain, corps.garde, corps.autre);
  }
  if (chemin === `${RACINE_IDEES}/distinctes`) {
    if (!ID.test(corps.a || '') || !ID.test(corps.b || '')) throw new ErreurBrain('Demande invalide.');
    return declarerDistinctes(brain, corps.a, corps.b);
  }
  if (chemin === `${RACINE_IDEES}/en-contenu`) {
    if (!ID.test(corps.id || '')) throw new ErreurBrain('Demande invalide.');
    return passerEnContenu(brain, corps.id, { domaine: typeof corps.domaine === 'string' ? corps.domaine : undefined });
  }
  if (chemin === `${RACINE_IDEES}/modifier`) {
    if (!ID.test(corps.id || '') || !objet(corps.changement)) throw new ErreurBrain('Demande invalide.');
    return modifierIdee(brain, corps.id, corps.changement);
  }
  if (chemin === `${RACINE_IDEES}/sous-idee`) {
    if (!ID.test(corps.parent || '') || !objet(corps.idee)) throw new ErreurBrain('Demande invalide.');
    return ajouterIdees(brain, { ...corps.idee, parent: corps.parent }, { origine: 'interface' });
  }
  return undefined;
}
