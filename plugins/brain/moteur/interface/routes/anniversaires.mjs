// Brain OS — l'interface : la vue Anniversaires (/api/v1/anniversaires…).
// La liste se lit dans la copie locale (aucun appel à Google ici). Seule l'année de naissance, notée par la personne,
// s'écrit dans le Brain. Rend `undefined` si l'adresse n'est pas une des siennes.
import { anniversairesCopies, etatAgendas } from '../../lib/agenda.mjs';
import { TABLE_ANNIVERSAIRES, listerAnniversaires, noterAnnee } from '../../lib/anniversaires.mjs';
import { lireTable } from '../../lib/donnees.mjs';

export const RACINE_ANNIVERSAIRES = '/api/v1/anniversaires';

export function lireAnniversaires(brain, chemin, params) {
  if (chemin !== RACINE_ANNIVERSAIRES) return undefined;
  const { liste, releve_le } = anniversairesCopies();
  const r = listerAnniversaires(liste, { annees: lireTable(brain, TABLE_ANNIVERSAIRES), recherche: String(params.get('q') || '').slice(0, 80) });
  return { relie: etatAgendas().length > 0, releve_le, ...r };
}

export function ecrireAnniversaires(brain, chemin, corps) {
  if (chemin !== `${RACINE_ANNIVERSAIRES}/annee`) return undefined;
  const c = corps && typeof corps === 'object' ? corps : {};
  return noterAnnee(brain, { cle: String(c.cle || ''), nom: String(c.nom || ''), annee: c.annee === '' || c.annee === null || c.annee === undefined ? '' : String(c.annee) });
}
