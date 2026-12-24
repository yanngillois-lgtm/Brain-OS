// Brain OS — les missions de bout en bout : un plan, des étapes suivies, une vérification, un rapport final.
//
// Une mission d'agent (dossier `missions/<date>-<titre>/`) peut recevoir un plan, rangé dans `plan.json` à côté de
// `mission.md`. Le moteur tient le plan à jour et le recopie, lisible, dans la section « Plan » de mission.md.
// - Chaque étape a un titre, l'outil ou le skill prévu, et la façon de vérifier qu'elle est réussie.
// - Une étape avance : à faire → en cours → faite (ou en échec, ou sautée avec sa raison). Chaque pas est noté dans
//   l'avancement de la mission, avec son coût.
// - Une étape faite se vérifie avec une preuve ; la mission entière se vérifie contre son critère de réussite.
// - Clore une mission rend le rapport : ce qui est fait, ce qui ne l'est pas, ce que le dirigeant doit décider, le coût.
//   Une mission ne se dit « terminée » que si toutes ses étapes sont faites ou sautées et que le résultat a été vérifié ;
//   sinon elle se clôt « abandonnée », et le rapport dit pourquoi.
import path from 'node:path';
import { avecEnTete, avecVerrou, dateLocale, ecrire, ecrireEntier, enTete, erreur, heureLocale, lire, lireJson, slug } from './base.mjs';
import { missionVisible, noterMission, terminerMission } from './agents.mjs';
import { listerAccords } from './accords.mjs';
import { apresCout, budgetMission, exigerBudget, seuils } from './budgets.mjs';

export const LIMITES_PLAN = { etapes: 20, titre: 120, outil: 80, verification: 300, critere: 400, resultat: 1000, preuve: 600, decision: 300, decisions: 10 };
export const STATUTS_ETAPE = ['a-faire', 'en-cours', 'fait', 'echec', 'saute'];
const FINIES = new Set(['fait', 'saute']);
const LIBELLES = { 'a-faire': 'à faire', 'en-cours': 'en cours', fait: 'faite', echec: 'en échec', saute: 'sautée' };
const DEBUT = '<!-- plan:debut (écrit par le moteur) -->';
const FIN = '<!-- plan:fin -->';

function ligne(v, quoi, max, { vide = true } = {}) {
  const t = String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t && !vide) erreur(`Il manque ${quoi}.`);
  if (t.length > max) erreur(`${quoi} : ${max} caractères au plus.`);
  return t;
}
function euros(v) {
  if (v === undefined || v === null || v === '') return 0;
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 10000) erreur('Le coût est un nombre d\'euros, de 0 à 10 000.');
  return Math.round(n * 10000) / 10000;
}
const arrondi = (n) => Math.round(n * 100) / 100;
const maintenant = () => `${dateLocale()} ${heureLocale()}`;
const fichierPlan = (brain, dossier) => path.join(brain, dossier, 'plan.json');

function missionOuverte(brain, dossier) {
  const { donnees } = enTete(lire(path.join(brain, dossier, 'mission.md')));
  if (donnees.statut && donnees.statut !== 'en-cours') erreur('Cette mission est close : son plan ne bouge plus.');
  return donnees;
}
function etapeDe(plan, id) {
  const e = plan.etapes.find((x) => x.id === id);
  if (!e) erreur(`Étape inconnue : ${id}. Étapes : ${plan.etapes.map((x) => x.id).join(', ') || 'aucune'}.`);
  return e;
}
function exigerPlan(brain, dossier) {
  const p = lireJson(fichierPlan(brain, dossier), null);
  if (!p || !Array.isArray(p.etapes)) erreur('Cette mission n\'a pas encore de plan : commence par le poser (mission plan).');
  return p;
}

// Recopie le plan, lisible, dans mission.md (entre deux repères), et la progression dans l'en-tête.
function recopier(brain, dossier, plan) {
  const f = path.join(brain, dossier, 'mission.md');
  const { donnees, corps } = enTete(lire(f));
  const r = resumer(plan);
  donnees.progression = `${r.finies}/${plan.etapes.length}`;
  const lignes = [
    DEBUT,
    '## Plan',
    plan.critere ? `Réussi quand : ${plan.critere}` : 'Réussi quand : à préciser.',
    '',
    ...plan.etapes.map((e) => {
      const coche = e.statut === 'fait' ? 'x' : ' ';
      const detail = [e.outil ? `outil : ${e.outil}` : '', e.verification ? `vérifier : ${e.verification}` : ''].filter(Boolean).join(' · ');
      const verif = e.verifie ? (e.verifie.ok ? ' · ✓ vérifiée' : ' · ✗ vérification ratée') : '';
      const cout = e.cout ? ` · ${e.cout} €` : '';
      return `- [${coche}] **${e.id}** ${e.titre} — ${LIBELLES[e.statut]}${verif}${cout}${detail ? `\n  ${detail}` : ''}${e.resultat ? `\n  → ${e.resultat}` : ''}`;
    }),
    '',
    plan.verification_finale ? `Vérification finale : ${plan.verification_finale.ok ? '✓ réussie' : '✗ ratée'} — ${plan.verification_finale.preuve}` : 'Vérification finale : pas encore faite.',
    FIN,
  ].join('\n');
  const debut = corps.indexOf(DEBUT);
  const fin = corps.indexOf(FIN);
  let nouveau;
  if (debut >= 0 && fin > debut) nouveau = `${corps.slice(0, debut)}${lignes}${corps.slice(fin + FIN.length)}`;
  else if (/^## Le travail\s*$/m.test(corps)) nouveau = corps.replace(/^## Le travail\s*$/m, (t) => `${lignes}\n\n${t}`); // le plan avant le travail
  else nouveau = `${corps.trimEnd()}\n\n${lignes}\n`;
  ecrire(f, avecEnTete(donnees, nouveau), { ecraser: true });
}
function sauver(brain, dossier, plan) {
  plan.maj = maintenant();
  ecrireEntier(fichierPlan(brain, dossier), `${JSON.stringify(plan, null, 2)}\n`);
  recopier(brain, dossier, plan);
}

/** Les chiffres d'un plan : étapes finies, restantes, coût. */
export function resumer(plan) {
  const etapes = (plan && plan.etapes) || [];
  const compte = (s) => etapes.filter((e) => e.statut === s).length;
  return {
    etapes: etapes.length,
    finies: etapes.filter((e) => FINIES.has(e.statut)).length,
    a_faire: compte('a-faire'), en_cours: compte('en-cours'), faites: compte('fait'), en_echec: compte('echec'), sautees: compte('saute'),
    cout: arrondi(etapes.reduce((s, e) => s + (Number(e.cout) || 0), 0)),
    verifiee: plan && plan.verification_finale ? plan.verification_finale.ok : null,
  };
}

/** Le plan d'une mission (ou null), avec son résumé. */
export function lirePlan(brain, m) {
  const dossier = missionVisible(brain, m);
  const p = lireJson(fichierPlan(brain, dossier), null);
  return p ? { mission: dossier, ...p, resume: resumer(p) } : null;
}

/** Pose le plan d'une mission ouverte. Un plan déjà commencé ne se remplace pas : on lui ajoute des étapes. */
export function planifier(brain, m, { etapes, critere } = {}) {
  const dossier = missionVisible(brain, m);
  missionOuverte(brain, dossier);
  if (!Array.isArray(etapes) || !etapes.length) erreur('Il faut une liste d\'étapes, par exemple [{"titre": "Trouver 10 prospects", "outil": "clay", "verification": "10 lignes avec un site"}].');
  if (etapes.length > LIMITES_PLAN.etapes) erreur(`${LIMITES_PLAN.etapes} étapes au plus : découpe en plusieurs missions.`);
  exigerBudget(brain, dossier);
  return avecVerrou(fichierPlan(brain, dossier), () => {
    const ancien = lireJson(fichierPlan(brain, dossier), null);
    if (ancien && ancien.etapes.some((e) => e.statut !== 'a-faire')) erreur('Ce plan a déjà commencé : il ne se remplace pas. Ajoute une étape (mission etape-ajouter), ou saute celles qui ne servent plus.');
    const plan = {
      critere: ligne(critere, 'Le critère de réussite', LIMITES_PLAN.critere),
      etapes: etapes.map((e, i) => nouvelleEtape(e, `e${i + 1}`)),
      verification_finale: null,
      cree: (ancien && ancien.cree) || maintenant(),
    };
    sauver(brain, dossier, plan);
    noterMission(brain, dossier, `Plan posé : ${plan.etapes.length} étape${plan.etapes.length > 1 ? 's' : ''}.`, { qui: 'plan' });
    return { mission: dossier, ...plan, resume: resumer(plan) };
  });
}
function nouvelleEtape(e, id) {
  const x = e && typeof e === 'object' && !Array.isArray(e) ? e : erreur(`Étape ${id} : il faut un objet avec au moins un titre.`);
  return {
    id,
    titre: ligne(x.titre, `le titre de l'étape ${id}`, LIMITES_PLAN.titre, { vide: false }),
    outil: ligne(x.outil, `L'outil de l'étape ${id}`, LIMITES_PLAN.outil),
    verification: ligne(x.verification, `La vérification de l'étape ${id}`, LIMITES_PLAN.verification),
    statut: 'a-faire', resultat: '', cout: 0, debut: '', fin: '', verifie: null,
  };
}

/** Ajoute une étape à la fin d'un plan, même commencé. */
export function ajouterEtape(brain, m, e) {
  const dossier = missionVisible(brain, m);
  missionOuverte(brain, dossier);
  exigerBudget(brain, dossier);
  return avecVerrou(fichierPlan(brain, dossier), () => {
    const plan = exigerPlan(brain, dossier);
    if (plan.etapes.length >= LIMITES_PLAN.etapes) erreur(`${LIMITES_PLAN.etapes} étapes au plus : découpe en plusieurs missions.`);
    const max = plan.etapes.reduce((n, x) => Math.max(n, Number(x.id.slice(1)) || 0), 0);
    const etape = nouvelleEtape(e, `e${max + 1}`);
    plan.etapes.push(etape);
    plan.verification_finale = null; // le plan a changé : le résultat se revérifie
    sauver(brain, dossier, plan);
    noterMission(brain, dossier, `Étape ajoutée : ${etape.id} ${etape.titre}.`, { qui: 'plan' });
    return { mission: dossier, etape, resume: resumer(plan) };
  });
}

/** Fait avancer une étape : en-cours, fait, echec ou saute. Le résultat (ou la raison) est obligatoire sauf pour démarrer. */
export function avancerEtape(brain, m, id, { statut, resultat, cout, qui = 'assistant' } = {}) {
  if (!['en-cours', 'fait', 'echec', 'saute'].includes(statut)) erreur('Statut d\'étape : en-cours, fait, echec ou saute.');
  const dossier = missionVisible(brain, m);
  missionOuverte(brain, dossier);
  // Démarrer une étape demande du budget ; finir une étape commencée reste possible, son coût se note toujours.
  if (statut === 'en-cours') exigerBudget(brain, dossier);
  const avant = seuils(brain, dossier);
  return avecVerrou(fichierPlan(brain, dossier), () => {
    const plan = exigerPlan(brain, dossier);
    const e = etapeDe(plan, String(id || ''));
    if (FINIES.has(e.statut)) erreur(`L'étape ${e.id} est déjà ${LIBELLES[e.statut]} : elle ne bouge plus. Ajoute une étape si quelque chose reste à faire.`);
    const texte = ligne(resultat, statut === 'saute' ? 'la raison' : 'le résultat', LIMITES_PLAN.resultat, { vide: statut === 'en-cours' });
    const prix = euros(cout);
    e.statut = statut;
    if (!e.debut) e.debut = maintenant();
    if (texte) e.resultat = texte;
    e.cout = arrondi((Number(e.cout) || 0) + prix);
    if (statut !== 'en-cours') e.fin = maintenant();
    if (statut === 'en-cours' || statut === 'echec') e.verifie = null;
    plan.verification_finale = null;
    sauver(brain, dossier, plan);
    noterMission(brain, dossier, `${e.id} ${LIBELLES[statut]}${texte ? ` : ${texte}` : ''}${prix ? ` (${prix} €)` : ''}`, { qui });
    const b = apresCout(brain, dossier, avant);
    for (const t of b.alertes) noterMission(brain, dossier, t, { qui: 'budget' });
    return { mission: dossier, etape: e, resume: resumer(plan), budget: { mission: b.mission, agent: b.agent, alertes: b.alertes } };
  });
}

/** Vérifie une étape faite (avec --etape) ou toute la mission, avec une preuve. Une vérification ratée remet l'étape en échec. */
export function verifier(brain, m, { etape, ok, preuve, qui = 'assistant' } = {}) {
  if (typeof ok !== 'boolean') erreur('Dis si la vérification est réussie : ok vrai ou faux (--ok oui|non).');
  const texte = ligne(preuve, 'la preuve (ce que tu as regardé, et ce que tu as vu)', LIMITES_PLAN.preuve, { vide: false });
  const dossier = missionVisible(brain, m);
  missionOuverte(brain, dossier);
  return avecVerrou(fichierPlan(brain, dossier), () => {
    const plan = exigerPlan(brain, dossier);
    const verifie = { ok, preuve: texte, quand: maintenant(), par: slug(qui) };
    if (etape) {
      const e = etapeDe(plan, String(etape));
      if (e.statut !== 'fait') erreur(`L'étape ${e.id} n'est pas faite (${LIBELLES[e.statut]}) : on vérifie ce qui est fait.`);
      if (ok) e.verifie = verifie;
      else { e.statut = 'echec'; e.verifie = verifie; e.fin = ''; }
      plan.verification_finale = null;
      sauver(brain, dossier, plan);
      noterMission(brain, dossier, `Vérification de ${e.id} ${ok ? 'réussie' : 'ratée'} : ${texte}`, { qui });
      return { mission: dossier, etape: e, resume: resumer(plan) };
    }
    const restent = plan.etapes.filter((e) => !FINIES.has(e.statut) && e.statut !== 'echec');
    if (restent.length) erreur(`Des étapes ne sont pas finies (${restent.map((e) => e.id).join(', ')}) : vérifie le résultat quand tout est fait, en échec ou sauté.`);
    plan.verification_finale = verifie;
    sauver(brain, dossier, plan);
    noterMission(brain, dossier, `Vérification finale ${ok ? 'réussie' : 'ratée'} : ${texte}`, { qui });
    return { mission: dossier, verification_finale: verifie, resume: resumer(plan) };
  });
}

/** Le rapport d'une mission, à tout moment : fait, pas fait, à décider, coût. */
export function rapport(brain, m, { decisions = [], cout_hors_etapes = 0 } = {}) {
  const dossier = missionVisible(brain, m);
  const { donnees } = enTete(lire(path.join(brain, dossier, 'mission.md')));
  const plan = lireJson(fichierPlan(brain, dossier), null);
  const etapes = plan ? plan.etapes : [];
  const r = resumer(plan);
  const extra = euros(cout_hors_etapes);
  return {
    mission: dossier,
    titre: donnees.titre || path.basename(dossier),
    agent: donnees.agent || '',
    statut: donnees.statut || 'en-cours',
    plan: Boolean(plan),
    critere: plan ? plan.critere : '',
    fait: etapes.filter((e) => e.statut === 'fait').map((e) => ({ id: e.id, titre: e.titre, resultat: e.resultat, verifiee: e.verifie ? e.verifie.ok : null })),
    pas_fait: etapes.filter((e) => e.statut !== 'fait').map((e) => ({ id: e.id, titre: e.titre, statut: e.statut, raison: e.resultat })),
    non_verifie: etapes.filter((e) => e.statut === 'fait' && !e.verifie).map((e) => e.id),
    a_decider: decisions,
    accords_en_attente: (() => { try { return listerAccords(brain, { statut: 'en-attente', mission: dossier }).map((a) => ({ id: a.id, action: a.action, cible: a.cible, pourquoi: a.pourquoi })); } catch { return []; } })(),
    verification_finale: plan ? plan.verification_finale : null,
    cout: { etapes: r.cout, hors_etapes: extra, total: arrondi(r.cout + extra) },
    budget: (() => { try { return budgetMission(brain, dossier).budget; } catch { return null; } })(),
  };
}

function enTexte(x, resultat) {
  const l = [];
  l.push(`### Rapport (${dateLocale()})`);
  if (resultat) l.push('', resultat);
  if (!x.plan) l.push('', '_Mission sans plan : le suivi étape par étape n\'a pas été tenu._');
  l.push('', '**Fait**', ...(x.fait.length ? x.fait.map((e) => `- ${e.id} ${e.titre}${e.resultat ? ` : ${e.resultat}` : ''}${e.verifiee === true ? ' (vérifié)' : e.verifiee === null ? ' (pas vérifié)' : ''}`) : ['- rien']));
  l.push('', '**Pas fait**', ...(x.pas_fait.length ? x.pas_fait.map((e) => `- ${e.id} ${e.titre} — ${LIBELLES[e.statut]}${e.raison ? ` : ${e.raison}` : ''}`) : ['- rien']));
  const accords = (x.accords_en_attente || []).map((a) => `- Ton accord pour ${a.action}${a.cible ? ` → ${a.cible}` : ''} (${a.id}, page Confiance)${a.pourquoi ? ` : ${a.pourquoi}` : ''}`);
  l.push('', '**À décider par toi**', ...(x.a_decider.length || accords.length ? [...x.a_decider.map((d) => `- ${d}`), ...accords] : ['- rien']));
  if (x.plan) l.push('', `**Vérification** : ${x.verification_finale ? `${x.verification_finale.ok ? 'réussie' : 'ratée'} — ${x.verification_finale.preuve}` : 'pas faite'}${x.critere ? ` (réussi quand : ${x.critere})` : ''}`);
  const surBudget = x.budget ? ` sur un budget de ${x.budget} €${x.cout.total > x.budget ? ' : **budget dépassé**' : ''}` : '';
  l.push('', `**Coût** : ${x.cout.total} € (étapes ${x.cout.etapes} €, hors étapes ${x.cout.hors_etapes} €)${surBudget}`);
  return l.join('\n');
}

/**
 * Clôt une mission avec son rapport. « Terminée » exige, quand il y a un plan, que toutes les étapes soient faites ou
 * sautées et que le résultat ait été vérifié. Sinon il faut la clore « abandonnée » : le rapport dit ce qui manque.
 */
export function cloturer(brain, m, { resultat, decisions, cout, abandonnee = false } = {}) {
  const dossier = missionVisible(brain, m);
  missionOuverte(brain, dossier);
  const liste = (Array.isArray(decisions) ? decisions : String(decisions || '').split('|'))
    .map((d, i) => ligne(d, `la décision ${i + 1}`, LIMITES_PLAN.decision)).filter(Boolean);
  if (liste.length > LIMITES_PLAN.decisions) erreur(`${LIMITES_PLAN.decisions} décisions au plus : garde l'essentiel.`);
  const texte = String(resultat ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 4000);
  const plan = lireJson(fichierPlan(brain, dossier), null);
  if (plan && !abandonnee) {
    const restent = plan.etapes.filter((e) => !FINIES.has(e.statut));
    if (restent.length) erreur(`Pas terminée : ${restent.map((e) => `${e.id} (${LIBELLES[e.statut]})`).join(', ')}. Finis ou saute ces étapes, ou clos la mission comme abandonnée.`);
    if (!plan.verification_finale) erreur('Pas terminée : le résultat n\'a pas été vérifié contre son critère (mission verifier). Vérifie d\'abord, même si c\'est raté.');
  }
  const x = rapport(brain, dossier, { decisions: liste, cout_hors_etapes: cout });
  const r = terminerMission(brain, { mission: dossier, resultat: enTexte(x, texte), cout: String(x.cout.total), abandonnee });
  return { ...r, rapport: { ...x, statut: r.statut } };
}

