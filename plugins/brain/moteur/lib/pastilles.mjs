// Brain OS — les pastilles du menu : le petit chiffre posé sur un raccourci quand quelque chose attend la personne.
// Un seul passage, sans IA et sans réseau : tout vient des tableaux et des copies locales que le moteur tient déjà.
// Un espace sans notion claire de « à traiter » n'est pas ici : il n'a pas de pastille, on ne force pas un chiffre.
// Les parties sensibles (santé, vie perso, patrimoine, finances) n'ont pas d'espace dans l'interface : elles ne comptent jamais.
import { dateLocale } from './base.mjs';
import { lister } from './donnees.mjs';
import { lister as listerRelances } from './relances.mjs';
import { lireActions } from './garde.mjs';
import { listerAccords } from './accords.mjs';
import { listerRoutines } from './routines.mjs';
import { audit, lireStack } from './stack.mjs';
import { tableauDeBord } from './idees/coeur.mjs';
import { vueEnsemble } from './croissance/semaine.mjs';
import { lireApparence } from './apparence.mjs';

const s = (n) => (n > 1 ? 's' : '');

/**
 * Les espaces qui peuvent porter une pastille, dans l'ordre du menu : ce que le chiffre compte, dit en clair.
 * `phrase(n)` est ce que lit un lecteur d'écran après le nom de l'espace (« Mails, 3 mails à traiter »).
 */
export const PASTILLES = [
  { id: 'aujourdhui', quoi: 'Ce que l\'assistant a préparé et qui attend ta réponse', phrase: (n) => `${n} relance${s(n)} préparée${s(n)} pour toi` },
  { id: 'taches', quoi: 'Tâches en retard ou à faire aujourd\'hui', phrase: (n) => `${n} tâche${s(n)} en retard ou pour aujourd'hui` },
  { id: 'mails', quoi: 'Mails à traiter', phrase: (n) => `${n} mail${s(n)} à traiter` },
  { id: 'routines', quoi: 'Routines dont le dernier passage a échoué', phrase: (n) => `${n} routine${s(n)} en échec` },
  { id: 'outils', quoi: 'Points à régler dans ta stack (facture à récupérer, tarif ou date à renseigner)', phrase: (n) => `${n} point${s(n)} à régler dans ta stack` },
  { id: 'confiance', quoi: 'Actions qui attendent ton accord, ou dont on ne sait pas si elles sont parties', phrase: (n) => `${n} action${s(n)} à approuver ou à vérifier` },
  { id: 'croissance', quoi: 'Contenus à valider', phrase: (n) => `${n} contenu${s(n)} à valider` },
  { id: 'idees', quoi: 'Idées à trier', phrase: (n) => `${n} idée${s(n)} à trier` },
  { id: 'agenda', quoi: 'Rendez-vous qui se chevauchent aujourd\'hui ou demain', phrase: (n) => `${n} chevauchement${s(n)} de rendez-vous` },
  { id: 'maj', quoi: 'Nouvelle version de Brain OS', phrase: () => 'une mise à jour à installer' },
];

/** Un compte qui échoue ne doit jamais empêcher l'interface de s'ouvrir : il vaut zéro. */
function sur(compter) { try { return Math.max(0, Math.floor(Number(compter()) || 0)); } catch { return 0; } }

/** Le réglage gardé dans l'apparence : tout couper, ou couper espace par espace. */
export function reglagePastilles(brain) {
  const p = lireApparence(brain).pastilles;
  return { actif: p.actif, sans: p.sans };
}

/**
 * Les comptes de chaque espace.
 * `journee` vient de l'interface (copie locale de Google déjà lue pour l'accueil) : { relie, courrier: { a_traiter }, conflits }.
 * Sans compte Google relié, les mails et l'agenda n'ont pas de pastille du tout.
 * `miseAJour` : le numéro de la version disponible, ou vide.
 */
export function comptesPastilles(brain, { journee = null, miseAJour = '', aujourdhui = dateLocale() } = {}) {
  const relie = Boolean(journee && journee.relie);
  const n = {
    aujourdhui: sur(() => listerRelances(brain).relances.length),
    taches: sur(() => lister(brain, 'taches', ['statut=ouvert']).filter((t) => t.echeance && String(t.echeance).slice(0, 10) <= aujourdhui).length),
    routines: sur(() => listerRoutines(brain).filter((r) => r.actif && r.dernier_statut === 'echec').length),
    // Une stack vide n'a rien à régler : on ne demande pas le chiffre d'affaires à quelqu'un qui n'a rien rangé.
    outils: sur(() => (lireStack(brain).outils.some((o) => !o.archive) ? audit(brain, aujourdhui).constats.filter((c) => c.niveau === 'a-faire').length : 0)),
    confiance: sur(() => lireActions(brain, { jours: 30 }).filter((x) => x.statut === 'incertain').length) + sur(() => listerAccords(brain, { statut: 'en-attente' }).length),
    croissance: sur(() => vueEnsemble(brain).reduce((t, e) => t + (Number(e.a_valider) || 0), 0)),
    idees: sur(() => tableauDeBord(brain).a_trier),
    maj: miseAJour ? 1 : 0,
  };
  if (relie) {
    n.mails = sur(() => journee.courrier.a_traiter);
    n.agenda = sur(() => journee.conflits);
  }
  const { actif, sans } = reglagePastilles(brain);
  return {
    actif,
    espaces: PASTILLES.filter((p) => n[p.id] !== undefined).map((p) => ({ id: p.id, n: n[p.id], texte: n[p.id] ? p.phrase(n[p.id]) : '', quoi: p.quoi, coupe: sans.includes(p.id) })),
  };
}

/** Ce qui s'écrit dans la pastille : le chiffre, « 99+ » au-delà, rien à zéro. La même règle vit dans l'interface. */
export function chiffrePastille(n) { const v = Math.floor(Number(n) || 0); return v <= 0 ? '' : v > 99 ? '99+' : String(v); }
