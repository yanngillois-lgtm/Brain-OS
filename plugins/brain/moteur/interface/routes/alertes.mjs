// Brain OS — l'interface : la cloche et les alertes programmables (/api/v1/alertes…).
// Lire la cloche, marquer lu, régler une règle, ajouter ou retirer un rappel. Rend `undefined` si l'adresse n'est pas une des siennes.
import { ajouterRappel, catalogue, evaluer, listerAlertes, marquerLues, reglerAlerte, reinitialiserAlerte, retirerRappel } from '../../lib/alertes.mjs';

export const RACINE_ALERTES = '/api/v1/alertes';

// L'interface ouverte fait aussi son passage (au plus toutes les 2 minutes) : une alerte tombe même si la planification est cassée.
let dernierPassage = 0; let enCours = null;
export function passageAlertes(brain, { forcer = false } = {}) {
  if (enCours) return enCours;
  if (!forcer && Date.now() - dernierPassage < 2 * 60 * 1000) return Promise.resolve(null);
  dernierPassage = Date.now();
  enCours = evaluer(brain, { interface: true }).catch(() => null).finally(() => { enCours = null; });
  return enCours;
}

export async function lireAlertes(brain, chemin, params) {
  if (chemin === RACINE_ALERTES) {
    await passageAlertes(brain);
    return listerAlertes(brain, { nonLues: params.get('non_lues') === '1', max: Number(params.get('max')) || 60, groupe: params.get('groupe') || undefined });
  }
  if (chemin === `${RACINE_ALERTES}/catalogue`) return catalogue(brain);
  return undefined;
}

export async function ecrireAlertes(brain, chemin, corps) {
  const c = corps && typeof corps === 'object' ? corps : {};
  if (chemin === `${RACINE_ALERTES}/lu`) return marquerLues(brain, c.ids === 'tout' ? 'tout' : Array.isArray(c.ids) ? c.ids.slice(0, 300).map(String) : [String(c.ids || '')], { lu: c.lu !== false });
  if (chemin === `${RACINE_ALERTES}/regler`) return reglerAlerte(brain, String(c.id || ''), { actif: c.actif, canaux: c.canaux, niveau: c.niveau, valeur: c.valeur });
  if (chemin === `${RACINE_ALERTES}/reinitialiser`) return reinitialiserAlerte(brain, String(c.id || ''));
  if (chemin === `${RACINE_ALERTES}/rappel`) return ajouterRappel(brain, { texte: c.texte, quand: c.quand, canaux: c.canaux, niveau: c.niveau });
  if (chemin === `${RACINE_ALERTES}/rappel/retirer`) return retirerRappel(brain, String(c.id || ''));
  if (chemin === `${RACINE_ALERTES}/evaluer`) { const x = await passageAlertes(brain, { forcer: true }); return { nouvelles: x ? x.nouvelles.length : 0 }; }
  return undefined;
}
