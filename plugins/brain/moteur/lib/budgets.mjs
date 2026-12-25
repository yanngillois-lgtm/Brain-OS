// Brain OS — le budget de chaque agent : ce qu'une mission peut coûter, et ce que l'agent peut dépenser dans le mois.
//
// - Le budget d'une mission est fixé à sa création (le `budget` de la fiche de l'agent, en euros) et gardé dans l'en-tête
//   de `mission.md` : changer la fiche ensuite ne change pas les missions déjà ouvertes.
// - Le budget du mois d'un agent (`budget_mois` dans sa fiche, vide = pas de plafond) compte les missions créées ce mois-ci :
//   le coût final des missions closes, le coût des étapes des missions ouvertes.
// - À 80 % : une alerte (dans la réponse et dans les notifications). À 100 % : la mission ne démarre plus d'étape et n'en
//   ajoute plus, et l'agent n'ouvre plus de mission. Ce qui a déjà été dépensé se note toujours : on n'efface pas un coût.
// - Seule la personne relève un budget (pas une routine, pas un agent : aucun outil MCP ne le fait).
// Les coûts sont ceux que l'agent déclare : c'est un garde-fou de suivi, pas un compteur de facture (le budget IA du mois,
// skill garde-budget, compte ce que le moteur lance lui-même).
import fs from 'node:fs';
import path from 'node:path';
import { avecEnTete, avecVerrou, dateLocale, ecrire, enTete, erreur, existe, lire, lireJson, slug } from './base.mjs';
import { listerAgents, trouverAgent } from './registre.mjs';
import { alerter } from './routines.mjs';

const PLAFOND = 10000;
const SEUIL_ALERTE = 80;
const arrondi = (n) => Math.round(Number(n || 0) * 100) / 100;
const nombre = (v) => { const n = Number(String(v ?? '').replace(',', '.').replace(/[^\d.-]/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

function ficheAgent(brain, nom) {
  const a = trouverAgent(brain, slug(nom || ''));
  if (!a) erreur(`Agent introuvable : ${nom}.`);
  const f = path.join(brain, a.chemin, 'agent.md');
  return { agent: a, fichier: f, ...enTete(lire(f)) };
}

/** Ce qu'une mission a coûté : le coût final si elle est close, sinon la somme de ses étapes. */
function depenseMission(brain, dossier, donnees) {
  if (donnees.statut && donnees.statut !== 'en-cours') return nombre(donnees.cout);
  const plan = lireJson(path.join(brain, dossier, 'plan.json'), null);
  return plan && Array.isArray(plan.etapes) ? plan.etapes.reduce((s, e) => s + (Number(e.cout) || 0), 0) : 0;
}

function etatDe(budget, depense) {
  const pourcent = budget ? Math.round((depense / budget) * 100) : 0;
  return {
    budget: budget || null, depense: arrondi(depense), reste: budget ? arrondi(Math.max(0, budget - depense)) : null, pourcent,
    atteint: Boolean(budget && depense >= budget), alerte: Boolean(budget && pourcent >= SEUIL_ALERTE),
  };
}

/** Le budget d'une mission (dossier relatif au Brain). */
export function budgetMission(brain, dossier) {
  const f = path.join(brain, dossier, 'mission.md');
  if (!existe(f)) erreur(`Mission introuvable : ${dossier}`);
  const { donnees } = enTete(lire(f));
  let budget = nombre(donnees.budget);
  if (!budget && donnees.agent) { try { budget = nombre(ficheAgent(brain, donnees.agent).donnees.budget); } catch { budget = 0; } }
  return { mission: dossier, agent: donnees.agent || '', ...etatDe(budget, depenseMission(brain, dossier, donnees)) };
}

/** Le budget du mois d'un agent : ses missions créées ce mois-ci. */
export function budgetAgent(brain, nom, mois = dateLocale().slice(0, 7)) {
  const { agent, donnees } = ficheAgent(brain, nom);
  let depense = 0; let missions = 0;
  const d = path.join(brain, agent.chemin, 'missions');
  if (existe(d)) {
    for (const m of fsDossiers(d)) {
      const f = path.join(d, m, 'mission.md');
      if (!existe(f)) continue;
      const e = enTete(lire(f)).donnees;
      if (!String(e.cree || m).startsWith(mois)) continue;
      missions += 1;
      depense += depenseMission(brain, `${agent.chemin}/missions/${m}`, e);
    }
  }
  return { agent: agent.nom, mois, par_mission: nombre(donnees.budget) || null, missions, ...etatDe(nombre(donnees.budget_mois), depense) };
}
function fsDossiers(d) { return fs.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name); }

/** Tous les agents (hors parties sensibles, que l'appelant filtre) avec leur mois en cours. */
export function budgetsAgents(brain, { sensibles = false } = {}) {
  return listerAgents(brain).filter((a) => sensibles || !/^01_domaines\/(vie-perso|finances-patrimoine)\//.test(a.chemin))
    .map((a) => { try { return budgetAgent(brain, a.nom); } catch { return null; } }).filter(Boolean);
}

/** À la création d'une mission : le budget de l'agent est gardé dans l'en-tête, et un agent à court de budget n'ouvre rien. */
export function exigerBudgetAgent(brain, nom) {
  const b = budgetAgent(brain, nom);
  if (b.atteint) erreur(`Le budget du mois de l'agent ${b.agent} est atteint (${b.depense} € sur ${b.budget} €) : il n'ouvre plus de mission ce mois-ci. Le dirigeant peut le relever (page Équipe, ou « brain agent budget ${b.agent} --mois … »).`);
  return b;
}
export function fixerBudgetMission(brain, dossier) {
  const f = path.join(brain, dossier, 'mission.md');
  const { donnees, corps } = enTete(lire(f));
  if (donnees.budget) return nombre(donnees.budget);
  let budget = 0;
  try { budget = nombre(ficheAgent(brain, donnees.agent).donnees.budget); } catch { budget = 0; }
  if (budget) ecrire(f, avecEnTete({ ...donnees, budget: String(budget) }, corps), { ecraser: true });
  return budget;
}

/** Avant de démarrer ou d'ajouter du travail dans une mission : refuse si la mission ou son agent n'a plus de budget. */
export function exigerBudget(brain, dossier) {
  const m = budgetMission(brain, dossier);
  if (m.atteint) erreur(`Le budget de cette mission est atteint (${m.depense} € sur ${m.budget} €) : aucune étape ne démarre plus. Note ce qui est fait, puis clos la mission (abandonnée si besoin) ; le dirigeant peut relever le budget (« brain mission budget --mission … --montant … »).`);
  if (m.agent) {
    const a = budgetAgent(brain, m.agent);
    if (a.atteint) erreur(`Le budget du mois de l'agent ${a.agent} est atteint (${a.depense} € sur ${a.budget} €) : aucune étape ne démarre plus ce mois-ci.`);
  }
  return m;
}

/**
 * Après un coût : l'état de la mission et de l'agent, et une notification la première fois qu'un seuil est franchi
 * (80 % puis 100 %), notée dans l'en-tête de la mission pour ne pas la répéter.
 */
export function apresCout(brain, dossier, avant) {
  const m = budgetMission(brain, dossier);
  const a = m.agent ? (() => { try { return budgetAgent(brain, m.agent); } catch { return null; } })() : null;
  const seuil = (b) => (b && b.atteint ? 100 : b && b.alerte ? SEUIL_ALERTE : 0);
  const messages = [];
  if (seuil(m) > (avant && avant.mission ? avant.mission : 0)) messages.push(seuil(m) === 100 ? `La mission ${path.basename(dossier)} a atteint son budget (${m.depense} € sur ${m.budget} €) : elle ne démarre plus d'étape.` : `La mission ${path.basename(dossier)} a dépensé ${m.pourcent} % de son budget (${m.depense} € sur ${m.budget} €).`);
  if (a && seuil(a) > (avant && avant.agent ? avant.agent : 0)) messages.push(seuil(a) === 100 ? `L'agent ${a.agent} a atteint son budget du mois (${a.depense} € sur ${a.budget} €) : il n'ouvre plus de mission.` : `L'agent ${a.agent} a dépensé ${a.pourcent} % de son budget du mois (${a.depense} € sur ${a.budget} €).`);
  if (messages.length) {
    for (const t of messages) { try { alerter(brain, 'budget-agent', { titre: 'Budget d\'agent', texte: t, lien: { page: 'equipe' } }); } catch { /* la notification ne bloque jamais */ } }
  }
  return { mission: m, agent: a, alertes: messages };
}
export function seuils(brain, dossier) {
  const m = budgetMission(brain, dossier);
  const s = (b) => (b && b.atteint ? 100 : b && b.alerte ? SEUIL_ALERTE : 0);
  let a = null; try { a = m.agent ? budgetAgent(brain, m.agent) : null; } catch { a = null; }
  return { mission: s(m), agent: s(a) };
}

function montant(v, quoi) {
  if (v === '' || v === undefined || v === null || v === true) erreur(`Il faut le montant ${quoi}, en euros (0 pour aucun plafond).`);
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > PLAFOND) erreur(`Le montant ${quoi} doit être un nombre entre 0 et ${PLAFOND} €.`);
  return arrondi(n);
}
function laPersonne(parLaPersonne = false) {
  if (!parLaPersonne && process.env.BRAIN_OS_AUTOMATIQUE) erreur('Seul le dirigeant règle un budget, dans l\'interface ou dans une session où il est là.');
}

/** Régler les budgets d'un agent : par mission (`budget`) et par mois (`budget_mois`, 0 = pas de plafond). */
export function reglerBudgetAgent(brain, nom, { parMission, mois, parLaPersonne = false } = {}) {
  laPersonne(parLaPersonne);
  if (parMission === undefined && mois === undefined) erreur('Dis quoi régler : --mission (par mission) ou --mois (par mois).');
  const { fichier } = ficheAgent(brain, nom);
  return avecVerrou(fichier, () => {
    const { donnees, corps } = enTete(lire(fichier));
    if (parMission !== undefined) donnees.budget = String(montant(parMission, 'par mission'));
    if (mois !== undefined) { const n = montant(mois, 'du mois'); if (n) donnees.budget_mois = String(n); else delete donnees.budget_mois; }
    ecrire(fichier, avecEnTete(donnees, corps), { ecraser: true });
    return budgetAgent(brain, nom);
  });
}

/** Régler le budget d'une mission ouverte. */
export function reglerBudgetMission(brain, dossier, valeur) {
  laPersonne();
  const f = path.join(brain, dossier, 'mission.md');
  return avecVerrou(f, () => {
    const { donnees, corps } = enTete(lire(f));
    if (donnees.statut && donnees.statut !== 'en-cours') erreur('Cette mission est close : son budget ne bouge plus.');
    const n = montant(valeur, 'de la mission');
    if (!n) erreur('Une mission garde un budget : donne un montant supérieur à 0.');
    ecrire(f, avecEnTete({ ...donnees, budget: String(n) }, corps), { ecraser: true });
    return budgetMission(brain, dossier);
  });
}
