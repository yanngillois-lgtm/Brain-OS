// Brain OS — l'interface : les routes de l'espace Réunions (/api/v1/reunions). Lecture seule, dans la copie locale de
// l'agenda (aucun appel à Google ici). Rend `undefined` si l'adresse n'est pas une des siennes.
import { etatAgendas, evenements } from '../../lib/agenda.mjs';
import { listerReunions } from '../../lib/reunions.mjs';

export const RACINE_REUNIONS = '/api/v1/reunions';
const jour = (d) => d.toLocaleDateString('sv-SE');

export function lireReunions(chemin, params) {
  if (chemin !== RACINE_REUNIONS) return undefined;
  const comptes = etatAgendas();
  const maintenant = new Date();
  const du = new Date(maintenant); du.setDate(du.getDate() - 30);
  const au = new Date(maintenant); au.setDate(au.getDate() + 91);
  const quand = params.get('quand') === 'passees' ? 'passees' : 'avenir';
  const r = listerReunions(evenements({ du: jour(du), au: jour(au) }), { quand, filtre: params.get('filtre') || 'toutes', recherche: String(params.get('q') || '').slice(0, 120), maintenant });
  const derniere = comptes.map((c) => c.derniere).filter(Boolean).sort()[0] || '';
  return { relie: comptes.length > 0, quand, derniere, ...r };
}
