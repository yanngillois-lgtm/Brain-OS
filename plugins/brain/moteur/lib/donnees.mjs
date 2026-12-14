// Brain OS — les tableaux du Brain (idées, contenus, tâches, clients, exécutions…), le journal, les outils, le budget.
// Un tableau = un fichier 02_partage/donnees/<nom>.jsonl, une ligne JSON par élément : lisible, sans dépendance, ami de git.
import fs from 'node:fs';
import path from 'node:path';
import { avecVerrou, config, dateLocale, heureLocale, ecrire, ecrireEntier, ecrireJson, erreur, existe, lire, lireJson, slug, modele, remplir } from './base.mjs';
import { regenererRegistre } from './registre.mjs';
import { TABLES_DU_COCKPIT, cockpitDuDomaine } from './cockpits.mjs';

const DOSSIER = '02_partage/donnees';
// Les tableaux où deux lignes de même titre sont un doublon : on renforce la ligne existante au lieu d'en ajouter une.
const SANS_DOUBLON = { idees: 'titre', contenus: 'titre', taches: 'titre', clients: 'nom' };

function fichier(brain, table) {
  const t = slug(table || '');
  if (!table || t === 'sans-nom') erreur('Il faut un nom de tableau, par exemple « idees », « contenus » ou « taches ».');
  return path.join(brain, DOSSIER, `${t}.jsonl`);
}
export function lireTable(brain, table) {
  const f = fichier(brain, table);
  if (!existe(f)) return [];
  return lire(f).split(/\r?\n/).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
function ecrireTable(brain, table, lignes) {
  ecrireEntier(fichier(brain, table), lignes.map((l) => JSON.stringify(l)).join('\n') + (lignes.length ? '\n' : ''));
}
function normaliser(s) { return slug(String(s || '')).replace(/-/g, ' '); }
function prochainId(table, lignes) {
  const prefixe = slug(table).slice(0, 1);
  const max = lignes.reduce((m, l) => Math.max(m, Number(String(l.id || '').split('-')[1]) || 0), 0);
  return (n) => `${prefixe}-${String(max + n).padStart(4, '0')}`;
}
function analyser(json) {
  if (json === undefined) erreur('Il manque les données. Donne-les en JSON, ou dans un fichier avec @chemin.');
  try { return typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { erreur(`Ce n'est pas du JSON valide : ${e.message}`); }
}

export function ajouter(brain, table, json) {
  const entree = analyser(json);
  const nouvelles = Array.isArray(entree) ? entree : [entree];
  // Niveaux d'orchestration : une entreprise qui a son cockpit y garde ses clients, ses ventes et ses offres.
  if (TABLES_DU_COCKPIT.includes(slug(table))) {
    for (const x of nouvelles) {
      const c = x && typeof x === 'object' && x.domaine ? cockpitDuDomaine(brain, x.domaine) : null;
      if (c) erreur(`« ${c.nom} » a son cockpit : ses ${slug(table)} se tiennent là-bas, pas dans le Brain (une seule source). Demande « l'état de ${c.nom} » pour les voir.`);
    }
  }
  return avecVerrou(fichier(brain, table), () => {
  const lignes = lireTable(brain, table);
  const id = prochainId(table, lignes);
  const cle = SANS_DOUBLON[slug(table)];
  const ajoutees = [];
  const doublons = [];
  let n = 0;
  for (const x of nouvelles) {
    if (!x || typeof x !== 'object') erreur('Chaque élément doit être un objet JSON, par exemple {"titre": "…"}.');
    const jumeau = cle && x[cle]
      ? lignes.find((l) => normaliser(l[cle]) === normaliser(x[cle]) && !['fait', 'terminee', 'abandonnee', 'publie'].includes(l.statut))
      : null;
    if (jumeau) {
      // Une idée qui revient est un signal : on le compte au lieu de créer un doublon.
      jumeau.signal = (jumeau.signal || 1) + 1;
      jumeau.maj = dateLocale();
      doublons.push({ id: jumeau.id, [cle]: jumeau[cle], signal: jumeau.signal });
      continue;
    }
    n += 1;
    const ligne = { id: id(n), ...x, cree: x.cree || dateLocale(), maj: dateLocale() };
    lignes.push(ligne);
    ajoutees.push(ligne);
  }
  ecrireTable(brain, table, lignes);
  const relie = slug(table) === 'taches' ? ajoutees.map((l) => l.domaine && cockpitDuDomaine(brain, l.domaine)).find(Boolean) : null;
  return { table: slug(table), ajoutees, doublons, total: lignes.length,
    ...(relie ? { rappel: `« ${relie.nom} » a son cockpit : une tâche d'exécution de l'entreprise va plutôt là-bas (cockpits tache ${relie.id}). Ici restent tes décisions et ce qui touche plusieurs domaines.` } : {}) };
  });
}

export function lister(brain, table, filtres = []) {
  let lignes = lireTable(brain, table);
  for (const f of filtres) {
    const m = /^([^=!~]+)(=|!=|~)(.*)$/.exec(f);
    if (!m) erreur(`Filtre incompris : ${f}. Écris par exemple statut=ouvert, statut!=fait ou titre~webinaire.`);
    const [, k, op, val] = m;
    lignes = lignes.filter((l) => {
      const v = String(l[k] ?? '');
      if (op === '=') return v === val;
      if (op === '!=') return v !== val;
      return normaliser(v).includes(normaliser(val));
    });
  }
  return lignes;
}

export function modifier(brain, table, id, json) {
  const changement = analyser(json);
  return avecVerrou(fichier(brain, table), () => {
    const lignes = lireTable(brain, table);
    const l = lignes.find((x) => x.id === id);
    if (!l) erreur(`Aucune ligne ${id} dans le tableau ${table}.`);
    Object.assign(l, changement, { id: l.id, maj: dateLocale() });
    // Une valeur mise à null retire le champ.
    for (const k of Object.keys(l)) if (l[k] === null) delete l[k];
    ecrireTable(brain, table, lignes);
    return l;
  });
}

export function retirer(brain, table, id) {
  return avecVerrou(fichier(brain, table), () => {
  const lignes = lireTable(brain, table);
  const l = lignes.find((x) => x.id === id);
  if (!l) erreur(`Aucune ligne ${id} dans le tableau ${table}.`);
  ecrireTable(brain, table, lignes.filter((x) => x.id !== id));
  // Rien ne disparaît sans retour possible : la ligne part dans la corbeille du tableau.
  const corbeille = path.join(brain, DOSSIER, `${slug(table)}.corbeille.jsonl`);
  fs.appendFileSync(corbeille, JSON.stringify({ ...l, retire: dateLocale() }) + '\n');
  return { retire: l };
  });
}

export function tables(brain) {
  const d = path.join(brain, DOSSIER);
  if (!existe(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.jsonl') && !f.includes('.corbeille.')).map((f) => {
    const nom = f.replace(/\.jsonl$/, '');
    return { table: nom, lignes: lireTable(brain, nom).length };
  });
}

// --- Journal de session --------------------------------------------------------------------

export function nouvelleSession(brain, titre) {
  const date = dateLocale();
  const dossier = path.join(brain, '04_espace-de-travail/journal');
  fs.mkdirSync(dossier, { recursive: true });
  const deja = fs.readdirSync(dossier).filter((f) => f.startsWith(`${date}-session-`)).length;
  const nom = `${date}-session-${deja + 1}.md`;
  ecrire(path.join(dossier, nom), remplir(modele('journal/session.md'), { date, heure: heureLocale(), numero: deja + 1, titre: titre || 'À remplir' }));
  return { fichier: `04_espace-de-travail/journal/${nom}` };
}

export function dernieresSessions(brain, combien = 3) {
  const dossier = path.join(brain, '04_espace-de-travail/journal');
  if (!existe(dossier)) return [];
  return fs.readdirSync(dossier).filter((f) => /^\d{4}-\d{2}-\d{2}-session-\d+\.md$/.test(f)).sort().slice(-combien).reverse()
    .map((f) => `04_espace-de-travail/journal/${f}`);
}

// --- Outils connectés ----------------------------------------------------------------------

const ETATS = { connecte: '✅ connecté', expire: '⚠️ session expirée', 'a-finir': '📄 à finir' };

export function reglerOutil(brain, nom, o) {
  if (!nom) erreur('Il faut le nom de l\'outil.');
  if (o.etat && !ETATS[o.etat]) erreur(`État inconnu : ${o.etat}. États possibles : ${Object.keys(ETATS).join(', ')}`);
  const f = path.join(brain, '00_systeme/outils/outils.json');
  const data = lireJson(f, { outils: [] });
  let outil = data.outils.find((x) => slug(x.nom) === slug(nom));
  if (!outil) { outil = { nom, etat: 'a-finir', ajoute: dateLocale() }; data.outils.push(outil); }
  for (const k of ['etat', 'skill', 'cli', 'methode', 'compte']) if (o[k] && o[k] !== true) outil[k] = o[k];
  if (o['sert-a'] && o['sert-a'] !== true) outil.sert_a = o['sert-a'];
  if (o.exemples && o.exemples !== true) outil.exemples = String(o.exemples).split('|').map((x) => x.trim()).filter(Boolean).slice(0, 3);
  outil.verifie = dateLocale();
  data.outils.sort((a, b) => a.nom.localeCompare(b.nom));
  ecrireJson(f, data);
  ecrireOutils(brain);
  regenererRegistre(brain);
  return outil;
}

export function ecrireOutils(brain) {
  const outils = lireJson(path.join(brain, '00_systeme/outils/outils.json'), { outils: [] }).outils;
  const lignes = outils.map((o) => `| ${o.nom} | ${ETATS[o.etat] || o.etat} | ${o.skill ? `\`${o.skill}\`` : ''} | ${o.cli || o.methode || ''} | ${o.sert_a || ''} | ${(o.exemples || []).map((e) => `« ${e} »`).join(' · ')} | ${o.verifie || ''} |`);
  const t = `---\ntype: outils\nmaj: ${dateLocale()}\n---\n\n# Mes outils\n\n`
    + 'Page écrite par le moteur à partir de `outils.json`. Aucune clé ni mot de passe ici : ils restent dans l\'outil qui les garde.\n\n'
    + (lignes.length ? '| Outil | État | Skill | Commande ou méthode | Sert à | Exemples de demandes | Vérifié le |\n| --- | --- | --- | --- | --- | --- | --- |\n' + lignes.join('\n') + '\n' : '_Aucun outil connecté pour l\'instant. Dis « connecte mes outils »._\n')
    + '\nCe qu\'il reste à finir à la main est expliqué pas à pas dans `a-finir.md`.\n';
  ecrire(path.join(brain, '00_systeme/outils/README.md'), t, { ecraser: true });
}

// --- Budget IA et valeur -------------------------------------------------------------------

export function budget(brain) {
  const c = config(brain);
  const mois = dateLocale().slice(0, 7);
  const executions = lireTable(brain, 'executions').filter((e) => String(e.cree || '').startsWith(mois));
  const depense = executions.reduce((s, e) => s + (Number(e.cout) || 0), 0);
  const plafond = Number(c.budget_mensuel) || 0;
  const pourcent = plafond ? Math.round((depense / plafond) * 100) : 0;
  return {
    mois, depense: Number(depense.toFixed(2)), plafond, pourcent, executions: executions.length,
    alerte: plafond && pourcent >= 100 ? 'plafond atteint : les routines sont suspendues jusqu\'au mois prochain ou jusqu\'à ce que tu relèves le plafond'
      : plafond && pourcent >= 80 ? 'attention : 80 % du budget du mois est dépensé' : '',
    bloque: Boolean(plafond && pourcent >= 100),
  };
}

export function valeur(brain, periode) {
  const p = periode || dateLocale().slice(0, 7);
  const lignes = lireTable(brain, 'valeur').filter((l) => String(l.cree || '').startsWith(p));
  const minutes = lignes.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
  const euros = lignes.reduce((s, l) => s + (Number(l.euros) || 0), 0);
  return { periode: p, heures_gagnees: Number((minutes / 60).toFixed(1)), euros: Number(euros.toFixed(2)), elements: lignes.length };
}
