// Brain OS — l'interface : les routes de l'espace Réunions (/api/v1/reunions…).
// La liste se lit dans la copie locale de l'agenda (aucun appel à Google ici). Le suivi (statut, contact, notes, résultat,
// prochaine étape) s'écrit dans le Brain seulement : rien ne change dans Google, rien n'est envoyé à personne.
// Rend `undefined` si l'adresse n'est pas une des siennes.
import { etatAgendas, evenements } from '../../lib/agenda.mjs';
import { listerReunions } from '../../lib/reunions.mjs';
import { contactsPourRdv, enregistrerSuivi, lireSuivis, prochaineEtape } from '../../lib/suivi-rdv.mjs';

export const RACINE_REUNIONS = '/api/v1/reunions';
const jour = (d) => d.toLocaleDateString('sv-SE');
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export function lireReunions(brain, chemin, params) {
  if (chemin === `${RACINE_REUNIONS}/contacts`) {
    return { contacts: contactsPourRdv(brain, { invites: String(params.get('invites') || '').split(',').slice(0, 100), q: String(params.get('q') || '').slice(0, 80) }) };
  }
  if (chemin !== RACINE_REUNIONS) return undefined;
  const comptes = etatAgendas();
  const maintenant = new Date();
  const du = new Date(maintenant); du.setDate(du.getDate() - 30);
  const au = new Date(maintenant); au.setDate(au.getDate() + 91);
  const quand = params.get('quand') === 'passees' ? 'passees' : 'avenir';
  const r = listerReunions(evenements({ du: jour(du), au: jour(au) }), {
    quand, filtre: params.get('filtre') || 'toutes', statut: params.get('statut') || 'tous', recherche: String(params.get('q') || '').slice(0, 120), suivis: lireSuivis(brain), maintenant,
  });
  const derniere = comptes.map((c) => c.derniere).filter(Boolean).sort()[0] || '';
  return { relie: comptes.length > 0, quand, derniere, ...r };
}

export function ecrireReunions(brain, chemin, corps) {
  const c = objet(corps);
  const rdv = { cle: c.cle, titre: c.titre, debut: c.debut, fin: c.fin };
  if (chemin === `${RACINE_REUNIONS}/suivi`) {
    const champs = {};
    for (const k of ['statut', 'contact', 'notes', 'resultat']) if (c[k] !== undefined) champs[k] = String(c[k] ?? '');
    return enregistrerSuivi(brain, rdv, champs);
  }
  if (chemin === `${RACINE_REUNIONS}/etape`) return prochaineEtape(brain, rdv, { type: String(c.type || ''), titre: String(c.etape || ''), echeance: String(c.echeance || '') });
  return undefined;
}
