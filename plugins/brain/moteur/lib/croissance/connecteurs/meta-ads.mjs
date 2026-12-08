// Brain OS — Croissance : le connecteur Meta Ads (API Marketing de Meta, publicités Facebook et Instagram).
// Il lit (compte, campagnes, mesures) et n'écrit que trois choses : mettre en pause, changer un budget par jour, créer une
// campagne EN PAUSE. Il ne décide de rien : les garde-fous sont dans publicite.mjs, qui est le seul à l'appeler.
// Le jeton voyage dans un en-tête, jamais dans une adresse ni dans un message d'erreur.
import { ErreurBrain } from '../../base.mjs';

export const NOM = 'Meta Ads';
export const VERSION = 'v27.0';
export const FORME_JETON = /^[A-Za-z0-9_\-.|]{40,700}$/;
export const FORME_COMPTE = /^(act_)?\d{5,20}$/;
/** Les objectifs de campagne proposés (valeurs actuelles de Meta). */
export const OBJECTIFS = { OUTCOME_LEADS: 'Des prospects', OUTCOME_TRAFFIC: 'Des visites', OUTCOME_ENGAGEMENT: 'De l\'engagement', OUTCOME_AWARENESS: 'De la notoriété', OUTCOME_SALES: 'Des ventes' };
/** Devises à deux décimales : Meta compte les budgets en centimes. Pour les autres, Brain OS ne modifie pas de budget. */
export const DEVISES = ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'NZD', 'SEK', 'NOK', 'DKK', 'PLN', 'MAD'];
export const PERIODES = { '7j': 'last_7d', '30j': 'last_30d', mois: 'this_month', jour: 'today' };
export const ETAPES = [
  'Il te faut un compte publicitaire Meta à toi, et une application sur developers.facebook.com (la même que pour Instagram convient) avec le produit « API Marketing ».',
  'Le plus durable : dans Meta Business Suite → Paramètres → Utilisateurs → Utilisateurs système, crée un utilisateur système, donne-lui ton compte publicitaire, puis « Générer un jeton » avec les autorisations ads_read et ads_management.',
  'Plus rapide pour essayer : l\'Explorateur de l\'API Graph (developers.facebook.com/tools/explorer), mêmes autorisations. Ce jeton-là expire en quelques heures.',
  'Le numéro du compte publicitaire se lit dans le Gestionnaire de publicités, dans l\'adresse de la page (act=…) ou dans le menu des comptes.',
  'Colle le jeton et le numéro ici. Le jeton reste sur ton ordinateur. Brain OS commence en lecture seule.',
];

const api = () => (process.env.BRAIN_OS_META_ADS_API || 'https://graph.facebook.com').replace(/\/$/, '');
function panne(message, plus = {}) { return Object.assign(new ErreurBrain(message), plus); }
function traduire(statut, j) {
  const e = (j && j.error) || {}; const code = Number(e.code) || 0;
  if (code === 190 || statut === 401) return panne('Meta refuse l\'accès : le jeton a expiré ou a été retiré. Relie de nouveau le compte publicitaire.', { reconnecter: true });
  if (code === 200 || code === 10 || statut === 403) return panne('Meta refuse cette action : il manque une autorisation au jeton (ads_read pour lire, ads_management pour modifier), ou ce compte publicitaire ne t\'appartient pas.', { reconnecter: code !== 200 });
  if ([4, 17, 32, 613, 80000, 80004].includes(code) || statut === 429) return panne('Meta demande de ralentir. Réessaie dans quelques minutes.', { ralentir: true });
  if (code === 2635) return panne('Cette version de l\'API de Meta n\'est plus acceptée : Brain OS doit être mis à jour.');
  const texte = String(e.error_user_msg || e.message || '').replace(/access_token=[^&\s]+/g, '').slice(0, 220);
  return panne(`Meta a refusé${texte ? ` : ${texte}` : ` (erreur ${statut}).`}`);
}
async function appel(jeton, methode, chemin, params = {}) {
  const url = new URL(`${api()}/${VERSION}/${String(chemin).replace(/^\//, '')}`);
  const options = { method: methode, headers: { authorization: `Bearer ${jeton}` }, signal: AbortSignal.timeout(45000) };
  if (methode === 'GET') { for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v); } else { options.body = new URLSearchParams(params); }
  let r;
  try { r = await fetch(url, options); } catch { throw panne('Meta ne répond pas (connexion coupée ?).', { coupure: true }); }
  let j = null; try { j = await r.json(); } catch { /* réponse vide */ }
  if (!r.ok || (j && j.error)) throw traduire(r.status, j);
  return j || {};
}
/** Une liste complète, page après page (cinq pages au plus, par le curseur). */
async function tout(jeton, chemin, params) {
  const lignes = []; let apres = '';
  for (let page = 0; page < 5; page += 1) {
    const j = await appel(jeton, 'GET', chemin, { ...params, limit: '100', ...(apres ? { after: apres } : {}) });
    lignes.push(...(Array.isArray(j.data) ? j.data : []));
    apres = j.paging && j.paging.next && j.paging.cursors ? String(j.paging.cursors.after || '') : '';
    if (!apres) break;
  }
  return lignes;
}
const nombre = (v) => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const centimes = (v) => { const n = nombre(v); return n === null ? null : n / 100; };
export const normaliserCompte = (v) => { const t = String(v || '').trim(); return FORME_COMPTE.test(t) ? `act_${t.replace(/^act_/, '')}` : ''; };

/** Vérifie le jeton sur CE compte publicitaire et rend sa fiche. */
export async function verifier(jeton, compte) {
  const j = await appel(jeton, 'GET', compte, { fields: 'name,currency,account_status,min_daily_budget,timezone_name' });
  return { identifiant: compte, nom: String(j.name || compte).slice(0, 120), devise: String(j.currency || '').toUpperCase(), actif: Number(j.account_status) === 1, statut: Number(j.account_status) || 0, minimum_jour: centimes(j.min_daily_budget), fuseau: String(j.timezone_name || '') };
}
const campagne = (x) => ({ id: String(x.id), nom: String(x.name || '').slice(0, 200), etat: String(x.effective_status || x.status || ''), reglee: String(x.status || ''), objectif: String(x.objective || ''), budget_jour: centimes(x.daily_budget), budget_total: centimes(x.lifetime_budget), budget_reste: centimes(x.budget_remaining) });
const CHAMPS = 'id,name,status,effective_status,objective,daily_budget,lifetime_budget,budget_remaining';
export async function campagnes(c) { return (await tout(c.jeton, `${c.compte}/campaigns`, { fields: CHAMPS })).map(campagne); }
export async function lireCampagne(c, id) { return campagne(await appel(c.jeton, 'GET', id, { fields: CHAMPS })); }
const mesure = (x) => ({ depense: nombre(x.spend), impressions: nombre(x.impressions), touches: nombre(x.reach), clics: nombre(x.clicks), ctr: nombre(x.ctr), cpc: nombre(x.cpc), cpm: nombre(x.cpm) });
/** Les mesures par campagne sur une période. Une mesure que Meta ne donne pas reste absente (null), jamais zéro. */
export async function mesures(c, periode = '7j') {
  const lignes = await tout(c.jeton, `${c.compte}/insights`, { level: 'campaign', date_preset: PERIODES[periode] || PERIODES['7j'], fields: 'campaign_id,spend,impressions,reach,clicks,ctr,cpc,cpm' });
  return Object.fromEntries(lignes.filter((x) => x.campaign_id).map((x) => [String(x.campaign_id), mesure(x)]));
}
/** Ce que le compte a dépensé aujourd'hui et ce mois-ci. Aucune ligne = aucune dépense sur la période. */
export async function depenses(c) {
  const une = async (preset) => { const j = await appel(c.jeton, 'GET', `${c.compte}/insights`, { date_preset: preset, fields: 'spend' }); const l = Array.isArray(j.data) ? j.data[0] : null; return l ? nombre(l.spend) ?? 0 : 0; };
  return { jour: await une('today'), mois: await une('this_month') };
}
export async function mettreEnPause(c, id) { await appel(c.jeton, 'POST', id, { status: 'PAUSED' }); return true; }
export async function changerBudget(c, id, montant) { await appel(c.jeton, 'POST', id, { daily_budget: String(Math.round(montant * 100)) }); return true; }
/** Crée une campagne, TOUJOURS en pause, avec un budget par jour au niveau de la campagne. Sans ensemble d'annonces, elle ne diffuse rien. */
export async function creerCampagne(c, { nom, objectif, budget_jour }) {
  const j = await appel(c.jeton, 'POST', `${c.compte}/campaigns`, { name: nom, objective: objectif, status: 'PAUSED', special_ad_categories: '[]', daily_budget: String(Math.round(budget_jour * 100)) });
  if (!j.id) throw panne('Meta n\'a pas confirmé la création de la campagne.', { coupure: true });
  return String(j.id);
}
