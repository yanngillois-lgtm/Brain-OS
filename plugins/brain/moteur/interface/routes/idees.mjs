// Brain OS — l'interface : les routes des idées (/api/v1/idees…). Elles ne font que passer par le cœur des idées,
// qui vérifie tout avant d'écrire. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { listerDomaines, listerProjets } from '../../lib/registre.mjs';
import { capturerIdees, passerEnContenu, ajouterIdees, lireIdee, listerIdees, modifierIdee, tableauDeBord, STATUTS, PRIORITES } from '../../lib/idees/coeur.mjs';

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
    return lireIdee(brain, id);
  }
  return undefined;
}

export function ecrireIdees(brain, chemin, corps) {
  if (chemin === `${RACINE_IDEES}/ajouter`) {
    if (!objet(corps.idee)) throw new ErreurBrain('Demande invalide.');
    return ajouterIdees(brain, corps.idee, { origine: 'interface' });
  }
  if (chemin === `${RACINE_IDEES}/capturer`) {
    if (typeof corps.texte !== 'string' || corps.texte.length > 12000) throw new ErreurBrain('Demande invalide.');
    return capturerIdees(brain, corps.texte, { categorie: typeof corps.categorie === 'string' ? corps.categorie : undefined, domaine: typeof corps.domaine === 'string' ? corps.domaine : undefined, origine: 'interface' });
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
