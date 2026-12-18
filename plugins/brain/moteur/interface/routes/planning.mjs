// Brain OS — l'interface : les routes du planning stratégique (/api/v1/planning…). Elles ne font que passer par le cœur
// du planning, qui vérifie tout avant d'écrire. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { listerDomaines } from '../../lib/registre.mjs';
import * as planning from '../../lib/planning.mjs';

export const RACINE_PLANNING = '/api/v1/planning';
const ID = /^[a-z]-\d{1,8}$/;
const id = (v) => { const t = String(v || ''); if (!ID.test(t)) throw new ErreurBrain('Planning inconnu.'); return t; };
const donne = (v) => (v === undefined || v === null ? undefined : v);

export function lirePlannings(brain, chemin, params) {
  if (chemin === RACINE_PLANNING) return { plannings: planning.listerPlannings(brain), domaines: listerDomaines(brain).map((d) => ({ id: d.dossier, nom: d.nom })), couleurs: planning.COULEURS };
  if (chemin === `${RACINE_PLANNING}/fiche`) return planning.lirePlanning(brain, id(params.get('id')));
  if (chemin === `${RACINE_PLANNING}/apercu`) return planning.apercuEnvoi(brain, id(params.get('id')), { compte: params.get('compte') || '', agenda: params.get('agenda') || '' });
  return undefined;
}

export async function ecrirePlannings(brain, chemin, corps) {
  const c = corps && typeof corps === 'object' && !Array.isArray(corps) ? corps : {};
  switch (chemin.slice(RACINE_PLANNING.length)) {
    case '/creer': return planning.creerPlanning(brain, { nom: c.nom, pas: String(c.pas || 'mois'), debut: c.debut, longueur: donne(c.longueur), domaine: String(c.domaine || ''), exemple: c.exemple === true });
    case '/regler': return planning.reglerPlanning(brain, id(c.id), { nom: donne(c.nom), debut: donne(c.debut), longueur: donne(c.longueur) });
    case '/retirer': return planning.retirerPlanning(brain, id(c.id));
    case '/valider': return planning.validerPlanning(brain, id(c.id));
    case '/rouvrir': return planning.rouvrirPlanning(brain, id(c.id));
    case '/cycle/ajouter': return planning.ajouterCycle(brain, id(c.id), { nom: c.nom, detail: String(c.detail || ''), couleur: c.couleur });
    case '/cycle/modifier': return planning.modifierCycle(brain, id(c.id), String(c.cycle || ''), { nom: donne(c.nom), detail: donne(c.detail), couleur: donne(c.couleur), forme: donne(c.forme), rang: donne(c.rang) });
    case '/cycle/retirer': return planning.retirerCycle(brain, id(c.id), String(c.cycle || ''));
    case '/case': return planning.poserCase(brain, id(c.id), String(c.cycle || ''), c.colonne, { texte: String(c.texte || ''), retrait: c.retrait === true });
    // Vers Google Agenda : seulement avec l'accord explicite de la personne, et l'empreinte de l'aperçu qu'elle a vu.
    case '/envoyer':
      if (c.accord !== true) throw new ErreurBrain('L\'envoi dans Google Agenda demande ton accord.');
      return planning.envoyerPlanning(brain, id(c.id), { compte: String(c.compte || ''), agenda: String(c.agenda || ''), empreinte: String(c.empreinte || '') });
    case '/retirer-google':
      if (c.accord !== true) throw new ErreurBrain('Retirer le planning de Google Agenda demande ton accord.');
      return planning.retirerDeGoogle(brain, id(c.id));
    default: return undefined;
  }
}
