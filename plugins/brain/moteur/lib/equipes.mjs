// Brain OS — les équipes d'agents : un écosystème prêt à l'emploi (casquettes, agents, process, règles) qui s'installe en une commande.
// Une équipe est un fichier JSON : celles du kit sont dans modeles/equipes/, une équipe achetée ou reçue s'installe avec --fichier.
// Ce qu'une équipe ne peut jamais faire : autoriser une action d'avance, faire payer, toucher aux données de la personne.
import fs from 'node:fs';
import path from 'node:path';
import {
  DOSSIER_MODELES, config, dateLocale, enTete, avecEnTete, ecrire, ecrireJson, erreur, existe, lire, lireJson, sauverConfig, slug,
} from './base.mjs';
import { creerCasquette, resoudreDomaine } from './squelette.mjs';
import { creerAgent, archiverAgent } from './agents.mjs';
import { trouverAgent, regenererRegistre } from './registre.mjs';
import { enregistrerProcess, archiverProcess, listerProcess } from './process.mjs';
import { reglerBudgetAgent } from './budgets.mjs';
import { lireRegles } from './garde.mjs';

const DOSSIER = path.join(DOSSIER_MODELES, 'equipes');
const ID = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
const ACTIONS_REGLE = new Set(['envoyer', 'publier', 'supprimer', 'modifier', 'payer', 'tout']);

function texte(v, quoi, max, { vide = false } = {}) {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') erreur(`${quoi} : il faut un texte.`);
  const t = v.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f<>`]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t && !vide) erreur(`${quoi} : à remplir.`);
  if (t.length > max) erreur(`${quoi} : ${max} caractères au plus.`);
  return t;
}
const liste = (v, quoi, max) => { if (v === undefined) return []; if (!Array.isArray(v)) erreur(`${quoi} : il faut une liste.`); if (v.length > max) erreur(`${quoi} : ${max} au plus.`); return v; };
const montant = (v, quoi) => { if (v === undefined || v === null || v === '') return undefined; const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 10000) erreur(`${quoi} : un montant en euros, de 0 à 10 000.`); return Math.round(n * 100) / 100; };

/** Vérifie et nettoie une équipe venue du kit ou d'un fichier reçu : rien n'y passe qui pourrait donner plus de droits. */
export function nettoyerEquipe(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) erreur('Équipe invalide.');
  if (typeof o.id !== 'string' || !ID.test(o.id)) erreur('Équipe : identifiant invalide (minuscules, chiffres, tirets).');
  const casquettes = liste(o.casquettes, 'Les casquettes', 10).map((c, i) => {
    const id = slug(texte(c && c.id, `Casquette ${i + 1}`, 40));
    return { id, nom: texte(c.nom, `Casquette ${id}, le nom`, 80, { vide: true }) || id };
  });
  const noms = new Set();
  const agents = liste(o.agents, 'Les agents', 12).map((a, i) => {
    if (!a || typeof a !== 'object') erreur(`Agent ${i + 1} invalide.`);
    const nom = slug(texte(a.nom, `Agent ${i + 1}, le nom`, 60));
    if (noms.has(nom)) erreur(`L'agent « ${nom} » est en double.`);
    noms.add(nom);
    const casquette = slug(texte(a.casquette, `Agent ${nom}, la casquette`, 40));
    if (!casquettes.some((c) => c.id === casquette)) erreur(`L'agent « ${nom} » est rangé dans une casquette que l'équipe ne crée pas : ${casquette}.`);
    return {
      nom, casquette,
      role: texte(a.role, `Agent ${nom}, le rôle`, 200),
      declencheurs: liste(a.declencheurs, `Agent ${nom}, les déclencheurs`, 12).map((d) => texte(d, `Agent ${nom}, un déclencheur`, 40)).join(', '),
      rend: texte(a.rend, `Agent ${nom}, ce qu'il rend`, 400, { vide: true }),
      outils: texte(a.outils, `Agent ${nom}, les outils`, 200, { vide: true }),
      facon: liste(a.facon, `Agent ${nom}, sa façon de travailler`, 10).map((f) => texte(f, `Agent ${nom}, une consigne`, 300)),
      agit: a.agit === true,
      budget: montant(a.budget, `Agent ${nom}, le budget par mission`),
      budget_mois: montant(a.budget_mois, `Agent ${nom}, le budget du mois`),
    };
  });
  if (!agents.length) erreur('Une équipe a au moins un agent.');
  const process = liste(o.process, 'Les process', 5);
  for (const p of process) if (!p || typeof p !== 'object' || typeof p.nom !== 'string') erreur('Process invalide dans l\'équipe.');
  // Une équipe ne peut que rendre l'assistant plus prudent : jamais d'autorisation d'avance.
  const regles = liste(o.regles, 'Les règles', 10).map((r, i) => {
    if (!r || typeof r !== 'object') erreur(`Règle ${i + 1} invalide.`);
    if (r.effet !== undefined && r.effet !== 'demander') erreur('Une équipe ne peut ajouter que des règles « toujours me demander avant » : autoriser d\'avance reste la décision de la personne.');
    const action = r.action || 'tout';
    if (!ACTIONS_REGLE.has(action)) erreur(`Règle ${i + 1} : action inconnue.`);
    return { effet: 'demander', action, outil: texte(r.outil, `Règle ${i + 1}, l'outil`, 60, { vide: true }).toLowerCase(), cible: texte(r.cible, `Règle ${i + 1}, la cible`, 120, { vide: true }).toLowerCase(), texte: texte(r.texte, `Règle ${i + 1}, le texte`, 300) };
  });
  return {
    id: o.id,
    titre: texte(o.titre, 'Le titre', 80),
    version: texte(o.version, 'La version', 20, { vide: true }) || '1.0.0',
    auteur: texte(o.auteur, 'L\'auteur', 80, { vide: true }),
    pour_qui: texte(o.pour_qui, 'Pour qui', 300, { vide: true }),
    resume: texte(o.resume, 'Le résumé', 600, { vide: true }),
    essayer: texte(o.essayer, 'La phrase à essayer', 200, { vide: true }),
    outils_conseilles: liste(o.outils_conseilles, 'Les outils conseillés', 12).map((x) => texte(x, 'Un outil conseillé', 60)),
    casquettes, agents, process, regles,
  };
}

function installees(brain) { const e = config(brain).equipes; return e && typeof e === 'object' && !Array.isArray(e) ? e : {}; }
function lireEquipeDuKit(id) {
  if (typeof id !== 'string' || !ID.test(id)) erreur('Équipe inconnue. Lance « equipes lister ».');
  const f = path.join(DOSSIER, `${id}.json`);
  if (!existe(f)) erreur(`Équipe inconnue : ${id}. Lance « equipes lister ».`);
  return nettoyerEquipe(lireJson(f, null));
}
function lireEquipeFichier(fichier) {
  const f = path.resolve(String(fichier));
  if (!existe(f)) erreur(`Fichier introuvable : ${f}`);
  if (fs.statSync(f).size > 200000) erreur('Ce fichier est trop gros pour une équipe (200 Ko au plus).');
  let o; try { o = JSON.parse(lire(f)); } catch { erreur('Ce fichier n\'est pas une équipe lisible (JSON).'); }
  return nettoyerEquipe(o);
}
const apercu = (e, deja) => ({
  id: e.id, titre: e.titre, version: e.version, auteur: e.auteur, pour_qui: e.pour_qui, resume: e.resume, essayer: e.essayer,
  outils_conseilles: e.outils_conseilles,
  casquettes: e.casquettes.map((c) => c.id),
  agents: e.agents.map((a) => ({ nom: a.nom, casquette: a.casquette, role: a.role, agit: a.agit, budget: a.budget ?? null, budget_mois: a.budget_mois ?? null })),
  process: e.process.map((p) => p.nom),
  regles: e.regles.map((r) => r.texte),
  installee: deja ? { domaine: deja.domaine, le: deja.le, version: deja.version } : null,
});

/** Les équipes du kit, et celles déjà installées dans ce Brain. */
export function listerEquipes(brain) {
  const ici = installees(brain);
  const kit = existe(DOSSIER) ? fs.readdirSync(DOSSIER).filter((f) => f.endsWith('.json')).sort() : [];
  const equipes = [];
  for (const f of kit) { try { const e = lireEquipeDuKit(f.slice(0, -5)); equipes.push(apercu(e, ici[e.id])); } catch { /* fichier abîmé : ignoré */ } }
  for (const [id, x] of Object.entries(ici)) if (!equipes.some((e) => e.id === id)) equipes.push({ id, titre: x.titre || id, version: x.version, installee: { domaine: x.domaine, le: x.le, version: x.version }, hors_kit: true });
  return equipes;
}
export function voirEquipe(brain, { id, fichier } = {}) {
  const e = fichier ? lireEquipeFichier(fichier) : lireEquipeDuKit(id);
  return apercu(e, installees(brain)[e.id]);
}

function laPersonne(parLaPersonne) {
  if (process.env.BRAIN_OS_AUTOMATIQUE && !parLaPersonne) erreur('Une équipe d\'agents ne s\'installe ou ne se retire que par la personne, dans une session où elle est là. Une routine, la voix ou le téléphone ne le peuvent pas.');
}

function completerFiche(brain, chemin, a, equipe) {
  const f = path.join(brain, chemin, 'agent.md');
  const { donnees, corps } = enTete(lire(f));
  donnees.equipe = equipe.id;
  let c = corps;
  const section = (titre, contenu) => {
    const re = new RegExp(`(## ${titre}\\r?\\n)([\\s\\S]*?)(?=\\r?\\n## |$)`);
    c = re.test(c) ? c.replace(re, `$1${contenu}\n`) : `${c.trimEnd()}\n\n## ${titre}\n${contenu}\n`;
  };
  if (a.rend) section('Ce qu\'il rend', a.rend);
  if (a.outils) section('Outils autorisés', a.outils);
  if (a.facon.length) {
    const bloc = `## Sa façon de travailler\n${a.facon.map((x) => `- ${x}`).join('\n')}\n\n`;
    c = /## Sa façon de travailler\r?\n/.test(c) ? c.replace(/## Sa façon de travailler\r?\n[\s\S]*?(?=\r?\n## |$)/, bloc.trimEnd() + '\n') : c.replace(/## Limites/, `${bloc}## Limites`);
  }
  c = c.replace(/(## Limites\r?\n)/, `$1- Fait partie de l'équipe « ${equipe.titre} » : il travaille dans la mission de l'équipe et laisse son résultat là où l'étape suivante le prend.\n`);
  ecrire(f, avecEnTete(donnees, c), { ecraser: true });
}

/**
 * Installe une équipe : crée les casquettes qui manquent, les agents (un agent qui existe déjà est gardé tel quel),
 * le process de l'équipe et ses règles de prudence. Rend tout ce qui a été fait, et ce qui a été laissé.
 */
export function installerEquipe(brain, { id, fichier, domaine, parLaPersonne = false } = {}) {
  laPersonne(parLaPersonne);
  const e = fichier ? lireEquipeFichier(fichier) : lireEquipeDuKit(id);
  if (installees(brain)[e.id]) erreur(`L'équipe « ${e.titre} » est déjà installée. Pour la réinstaller, retire-la d'abord (« equipes retirer ${e.id} »).`);
  const dom = resoudreDomaine(brain, domaine);
  const fait = { casquettes: [], agents: [], process: [], regles: [] };
  const laisse = { casquettes: [], agents: [], process: [] };
  for (const c of e.casquettes) {
    if (existe(path.join(brain, `01_domaines/${dom}/casquettes/${c.id}/role.md`))) { laisse.casquettes.push(c.id); continue; }
    creerCasquette(brain, { domaine: dom, id: c.id, nom: c.nom }, { silencieux: true });
    fait.casquettes.push(c.id);
  }
  for (const a of e.agents) {
    if (trouverAgent(brain, a.nom)) { laisse.agents.push(a.nom); continue; }
    const r = creerAgent(brain, { nom: a.nom, casquette: a.casquette, domaine: dom, role: a.role, declencheurs: a.declencheurs, budget: a.budget !== undefined ? String(a.budget) : undefined, agit: a.agit, accord: true, outils: a.outils || undefined });
    completerFiche(brain, r.chemin, a, e);
    if (a.budget_mois !== undefined) reglerBudgetAgent(brain, a.nom, { mois: a.budget_mois, parLaPersonne: true });
    fait.agents.push(a.nom);
  }
  const existants = new Set(listerProcess(brain).map((p) => p.nom));
  for (const p of e.process) {
    if (existants.has(p.nom)) { laisse.process.push(p.nom); continue; }
    const { id: _ignore, ...plan } = p;
    fait.process.push(enregistrerProcess(brain, plan).id);
  }
  if (e.regles.length) {
    const fr = path.join(brain, '00_systeme/regles.json');
    const brut = lireJson(fr, {}) || {};
    const r = lireRegles(brain);
    let max = r.regles.reduce((m, x) => Math.max(m, Number(String(x.id || '').split('-')[1]) || 0), 0);
    for (const x of e.regles) {
      const regle = { id: `r-${String(++max).padStart(4, '0')}`, ...x, equipe: e.id, cree: dateLocale() };
      r.regles.push(regle);
      fait.regles.push(regle.id);
    }
    ecrireJson(fr, { ...brut, regles: r.regles, consignes: r.consignes, lecture_auto: r.lecture_auto });
  }
  const c = config(brain);
  c.equipes = { ...installees(brain), [e.id]: { titre: e.titre, version: e.version, domaine: dom, le: dateLocale(), ...fait } };
  sauverConfig(brain, c);
  if (fait.casquettes.length && !fait.agents.length) regenererRegistre(brain);
  return { equipe: e.id, titre: e.titre, domaine: dom, installe: fait, deja_la: laisse, essayer: e.essayer, outils_conseilles: e.outils_conseilles };
}

/** Retire une équipe : ses agents et son process partent dans les archives, ses règles de prudence sont retirées. Rien n'est effacé. */
export function retirerEquipe(brain, { id, parLaPersonne = false } = {}) {
  laPersonne(parLaPersonne);
  const ici = installees(brain);
  const x = ici[id];
  if (!x) erreur(`L'équipe « ${id} » n'est pas installée.`);
  const archive = { agents: [], process: [], regles: [] };
  for (const nom of x.agents || []) { if (trouverAgent(brain, nom)) { archiverAgent(brain, { nom }); archive.agents.push(nom); } }
  for (const p of x.process || []) { try { archiverProcess(brain, p); archive.process.push(p); } catch { /* déjà retiré */ } }
  if ((x.regles || []).length) {
    const fr = path.join(brain, '00_systeme/regles.json');
    const brut = lireJson(fr, {}) || {};
    const r = lireRegles(brain);
    const avant = r.regles.length;
    r.regles = r.regles.filter((g) => !(x.regles.includes(g.id) && g.equipe === id));
    archive.regles = x.regles.slice(0, avant - r.regles.length);
    ecrireJson(fr, { ...brut, regles: r.regles, consignes: r.consignes, lecture_auto: r.lecture_auto });
  }
  const c = config(brain);
  delete ici[id];
  c.equipes = ici;
  sauverConfig(brain, c);
  return { equipe: id, archive, casquettes_gardees: x.casquettes || [], note: 'Les casquettes restent en place. Chaque agent part dans archives/agents avec ses missions : rien n\'est effacé.' };
}
