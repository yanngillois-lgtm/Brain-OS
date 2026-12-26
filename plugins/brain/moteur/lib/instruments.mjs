// Brain OS — les instruments de l'accueil : ce que les pastilles ne disent pas.
// Les pastilles comptent ce qui attend ; ici on montre le prochain pas, la tendance de la semaine, le rythme du budget,
// l'avancée du mois et ce qui demande une décision. Un seul passage, sans IA ni réseau, à partir des tableaux du Brain.
// Rien ne s'invente : une donnée absente reste absente (null ou liste vide), et l'interface le dit en clair.
import { config, dateLocale } from './base.mjs';
import { lister, lireTable } from './donnees.mjs';
import { listerAccords } from './accords.mjs';
import { listerAlertes } from './alertes.mjs';
import { lireAnnee, vueObjectif } from './mon-annee.mjs';

/** Un instrument qui échoue ne doit jamais empêcher l'accueil de s'ouvrir : il vaut sa valeur de repli. */
function sur(calcul, repli) { try { return calcul(); } catch { return repli; } }

/** Le jour (AAAA-MM-JJ) décalé de n jours, en heure locale. */
export function jourDecale(jour, n) { const d = new Date(`${jour}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }
const joursDuMois = (an, mois) => new Date(an, mois, 0).getDate();

/**
 * La semaine : les tâches terminées chacun des 7 derniers jours (aujourd'hui compris), et le total des 7 jours d'avant.
 * Une tâche terminée garde la date de sa dernière modification (`maj`) : c'est le jour où elle est passée à « fait ».
 */
export function semaine(brain, aujourdhui = dateLocale()) {
  const faites = lireTable(brain, 'taches').filter((t) => t.statut === 'fait' && t.maj);
  const jour = (t) => String(t.maj).slice(0, 10);
  const jours = [];
  for (let i = 6; i >= 0; i--) { const j = jourDecale(aujourdhui, -i); jours.push({ jour: j, faites: faites.filter((t) => jour(t) === j).length }); }
  const debutAvant = jourDecale(aujourdhui, -13); const finAvant = jourDecale(aujourdhui, -7);
  const avant = faites.filter((t) => jour(t) >= debutAvant && jour(t) <= finAvant).length;
  const total = jours.reduce((s, x) => s + x.faites, 0);
  return { jours, total, avant, ecart: total - avant };
}

/**
 * Le rythme du budget IA : la dépense cumulée jour après jour depuis le 1er du mois, le rythme du plafond,
 * et une estimation de la fin du mois au rythme actuel (seulement après 3 jours, avant c'est du bruit).
 */
export function rythmeBudget(brain, aujourdhui = dateLocale()) {
  const mois = aujourdhui.slice(0, 7);
  const [an, m] = mois.split('-').map(Number);
  const total = joursDuMois(an, m); const jourN = Number(aujourdhui.slice(8, 10));
  const execs = lireTable(brain, 'executions').filter((e) => String(e.cree || '').startsWith(mois));
  const parJour = Array.from({ length: jourN }, () => 0);
  for (const e of execs) { const d = Number(String(e.cree).slice(8, 10)); if (d >= 1 && d <= jourN) parJour[d - 1] += Number(e.cout) || 0; }
  let cumul = 0; const cumuls = parJour.map((x) => { cumul += x; return Math.round(cumul * 100) / 100; });
  const depense = Math.round(cumul * 100) / 100;
  const plafond = Number(config(brain).budget_mensuel) || 0;
  const estimation = jourN >= 3 && depense > 0 ? Math.round((depense / jourN) * total * 100) / 100 : null;
  // Le rythme : où en serait la dépense aujourd'hui si elle suivait le plafond, jour après jour.
  const attendu = plafond ? (plafond * jourN) / total : 0;
  const allure = !plafond ? '' : depense <= attendu * 1.05 ? 'dans-le-rythme' : depense < plafond ? 'en-avance' : 'plafond-atteint';
  return { mois, jour: jourN, jours_du_mois: total, cumuls, depense, plafond, estimation, allure, executions: execs.length };
}

/** Le mois de « Mon année » : le palier, l'avancée et la prochaine action, ou `defini: false` si aucun objectif n'est fixé. */
export function moisEnCours(brain, aujourdhui = dateLocale()) {
  const an = Number(aujourdhui.slice(0, 4)); const m = Number(aujourdhui.slice(5, 7));
  const annee = lireAnnee(brain, an);
  const defini = Boolean(annee.objectif && annee.objectif.titre && Number(annee.objectif.montant));
  if (!defini) return { defini: false, annee: an, mois: m };
  const v = vueObjectif(brain, an, m);
  return {
    defini: true, annee: an, mois: m, nom: v.nom, objectif: { titre: v.objectif.titre, montant: Number(v.objectif.montant), unite: v.objectif.unite || '' },
    theme: v.theme, resultat: v.resultat, prochaine_action: v.prochaine_action, priorite: v.priorite,
    ratio: v.plante.ratio, selon: v.plante.selon, stade: v.plante.stade, fleurit: v.plante.fleurit, actions_vers_objectif: v.actions_vers_objectif,
  };
}

/**
 * Ce qui demande une décision : les accords en attente (envoyer, publier, payer, supprimer), les alertes urgentes non lues,
 * et la sauvegarde si elle a plus de 2 jours (ou n'a jamais été faite).
 */
export function aDecider(brain, { sauvegarde = '', maintenant = new Date() } = {}) {
  const accords = sur(() => listerAccords(brain, { statut: 'en-attente' }), []);
  const alertes = sur(() => listerAlertes(brain, { nonLues: true, max: 300 }).alertes.filter((x) => x.niveau === 'urgent'), []);
  const age = sauvegarde ? (maintenant.getTime() - new Date(sauvegarde).getTime()) / 86400000 : Infinity;
  return {
    accords: accords.length,
    premier_accord: accords[0] ? { action: accords[0].action, cible: accords[0].cible || '', pourquoi: accords[0].pourquoi || '' } : null,
    urgentes: alertes.length,
    premiere_alerte: alertes[0] ? { titre: alertes[0].titre || '', texte: alertes[0].texte || '' } : null,
    sauvegarde_ancienne: !(age <= 2),
    sauvegarde: sauvegarde || '',
  };
}

/** La prochaine échéance parmi les tâches ouvertes : la plus proche (une tâche en retard passe devant). */
export function prochaineEcheance(brain, aujourdhui = dateLocale()) {
  const t = lister(brain, 'taches', ['statut=ouvert']).filter((x) => x.echeance).sort((a, b) => String(a.echeance).localeCompare(String(b.echeance)))[0];
  if (!t) return null;
  const e = String(t.echeance).slice(0, 10);
  const jours = Math.round((new Date(`${e}T12:00:00`) - new Date(`${aujourdhui}T12:00:00`)) / 86400000);
  return { id: t.id, titre: t.titre, echeance: e, jours, priorite: t.priorite || '' };
}

/** Tous les instruments d'un coup, pour l'état général de l'interface. */
export function instruments(brain, { sauvegarde = '', aujourdhui = dateLocale() } = {}) {
  return {
    semaine: sur(() => semaine(brain, aujourdhui), null),
    budget: sur(() => rythmeBudget(brain, aujourdhui), null),
    mois: sur(() => moisEnCours(brain, aujourdhui), null),
    decider: sur(() => aDecider(brain, { sauvegarde }), null),
    echeance: sur(() => prochaineEcheance(brain, aujourdhui), null),
  };
}
