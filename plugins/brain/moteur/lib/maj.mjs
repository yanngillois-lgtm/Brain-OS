// Brain OS — les mises à jour du moteur, comme un logiciel : on vérifie, on demande, on installe, on peut revenir en arrière.
// Les données du dirigeant ne sont jamais touchées : seul le dossier 00_systeme/moteur est remplacé.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  DOSSIER_MOTEUR, comparerVersions, config, sauverConfig, copierDossier, dateLocale, ecrire, ecrireJson, erreur, etat, sauverEtat, existe, lire, lireJson, modele, versionMoteur,
} from './base.mjs';
import { regenererRegistre } from './registre.mjs';

const DEPOT = 'https://github.com/yanngillois-lgtm/Brain-OS';
const moteurDuBrain = (brain) => path.join(brain, '00_systeme/moteur');
const choix = (brain) => lireJson(path.join(brain, '00_systeme/mises-a-jour.json'), { historique: [], elements: {}, versions_ignorees: [] });

function versionDistante(depot) {
  const r = spawnSync('git', ['ls-remote', '--tags', depot], { encoding: 'utf8', timeout: 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  if (r.status !== 0) return null; // dépôt injoignable (pas d'internet, ou pas d'accès)
  const versions = [...r.stdout.matchAll(/refs\/tags\/(?:brain--)?v(\d+\.\d+\.\d+)$/gm)].map((m) => m[1]);
  return versions.sort(comparerVersions).pop() || ''; // '' : dépôt joignable, aucune version étiquetée
}

export function verifier(brain, { depuis, depot } = {}) {
  const installee = versionMoteur(moteurDuBrain(brain));
  const disponible = depuis ? versionMoteur(path.resolve(depuis)) : versionDistante(depot || config(brain).depot || DEPOT);
  const e = etat(brain);
  const c = choix(brain);
  const nouvelle = Boolean(disponible) && comparerVersions(disponible, installee) > 0 && !c.versions_ignorees.includes(disponible);
  const rappel = e.maj && e.maj.rappel && e.maj.rappel > dateLocale();
  e.maj = { ...(e.maj || {}), verifiee: new Date().toISOString(), disponible: disponible || '' };
  sauverEtat(brain, e);
  return {
    installee, disponible: disponible || (disponible === '' ? 'aucune version publiée pour l\'instant' : 'inconnue (dépôt injoignable : pas d\'internet, ou pas d\'accès au dépôt)'), nouvelle_version: nouvelle, en_attente_jusquau: rappel ? e.maj.rappel : '',
    notification: nouvelle && !rappel ? `🆕 Brain OS ${disponible} est disponible (tu as la ${installee}). Tes données ne seront pas touchées. Dis « mets à jour Brain OS » pour voir ce qui change.` : 'RIEN',
  };
}

// Les nouveautés entre la version installée et la nouvelle, élément par élément.
export function nouveautes(brain, { depuis } = {}) {
  const source = path.resolve(depuis || DOSSIER_MOTEUR);
  if (source === path.resolve(moteurDuBrain(brain))) erreur('Indique où se trouve le nouveau moteur : --depuis <dossier moteur du plugin mis à jour>.');
  const installee = versionMoteur(moteurDuBrain(brain));
  const nouvelle = versionMoteur(source);
  const c = choix(brain);
  const packs = config(brain).packs || ['essentiel'];
  const elements = [];
  for (const v of lireJson(path.join(source, 'nouveautes.json'), [])) {
    if (comparerVersions(v.version, installee) <= 0) continue;
    for (const el of v.elements || []) {
      elements.push({
        ...el, version: v.version,
        deja: c.elements[el.id] || '',
        pack_actif: !el.pack || packs.includes(el.pack),
      });
    }
  }
  return { installee, nouvelle, a_jour: comparerVersions(nouvelle, installee) <= 0, elements, rassurance: 'Tes fichiers, ta mémoire et tes données ne sont pas touchés : seul le moteur change, pour un Brain plus efficace.' };
}

function appliquerAction(brain, source, action) {
  // Une action n'écrase jamais un fichier du dirigeant : elle ajoute seulement ce qui manque.
  if (action.type === 'routine') {
    const f = path.join(source, 'modeles/routines', action.fichier);
    const cible = path.join(brain, '00_systeme/routines', action.fichier);
    if (existe(f) && !existe(cible)) { ecrire(cible, lire(f).replace(/\{\{date\}\}/g, dateLocale())); return `routine ajoutée : ${action.fichier}`; }
    return `routine déjà là : ${action.fichier}`;
  }
  if (action.type === 'fichier') {
    const f = path.join(source, 'modeles', action.modele);
    const cible = path.join(brain, action.vers);
    if (existe(f) && !existe(cible)) { ecrire(cible, lire(f).replace(/\{\{date\}\}/g, dateLocale())); return `fichier ajouté : ${action.vers}`; }
    return `fichier déjà là : ${action.vers}`;
  }
  if (action.type === 'pack') {
    const c = config(brain);
    if (!(c.packs || []).includes(action.pack)) { c.packs = [...(c.packs || []), action.pack]; sauverConfig(brain, c); return `pack noté comme actif : ${action.pack} (reste à installer son plugin)`; }
    return `pack déjà actif : ${action.pack}`;
  }
  return `action inconnue ignorée : ${action.type}`;
}

export function appliquer(brain, { depuis, elements = [], refuses = [], jamais = [] } = {}) {
  const source = path.resolve(depuis || DOSSIER_MOTEUR);
  const cible = moteurDuBrain(brain);
  if (source === path.resolve(cible)) erreur('Indique où se trouve le nouveau moteur : --depuis <dossier moteur du plugin mis à jour>.');
  const avant = versionMoteur(cible);
  const apres = versionMoteur(source);
  if (comparerVersions(apres, avant) < 0) erreur(`Le moteur proposé (${apres}) est plus ancien que celui installé (${avant}).`);
  // 1. On garde l'ancien moteur : « reviens à la version d'avant » le remet.
  const archive = path.join(brain, 'archives/moteur', `${avant}-${dateLocale()}`);
  if (existe(cible)) { fs.rmSync(archive, { recursive: true, force: true }); copierDossier(cible, archive); }
  // 2. On remplace le moteur. Rien d'autre.
  const personnalisations = path.join(cible, 'node_modules');
  const garder = existe(personnalisations) ? fs.mkdtempSync(path.join(brain, '.brouillons-maj-')) : null;
  if (garder) fs.renameSync(personnalisations, path.join(garder, 'node_modules'));
  fs.rmSync(cible, { recursive: true, force: true });
  copierDossier(source, cible);
  if (garder) { fs.renameSync(path.join(garder, 'node_modules'), personnalisations); fs.rmSync(garder, { recursive: true, force: true }); }
  // 3. Les éléments choisis par le dirigeant.
  const c = choix(brain);
  const faits = [];
  const liste = nouveautesDepuis(source, avant);
  for (const el of liste) {
    if (elements.includes(el.id) || (el.type === 'securite' && !refuses.includes(el.id) && !jamais.includes(el.id))) {
      for (const a of el.actions || []) faits.push(appliquerAction(brain, source, a));
      c.elements[el.id] = 'installe';
    } else if (jamais.includes(el.id)) c.elements[el.id] = 'jamais';
    else if (!c.elements[el.id]) c.elements[el.id] = 'plus-tard';
  }
  c.historique.unshift({ date: dateLocale(), de: avant, vers: apres, elements_installes: liste.filter((el) => c.elements[el.id] === 'installe').map((el) => el.id), archive: `archives/moteur/${avant}-${dateLocale()}` });
  ecrireJson(path.join(brain, '00_systeme/mises-a-jour.json'), c);
  const conf = config(brain); conf.version = apres; sauverConfig(brain, conf);
  const e = etat(brain); e.maj = { ...(e.maj || {}), rappel: '', installee: new Date().toISOString() }; sauverEtat(brain, e);
  regenererRegistre(brain);
  return { de: avant, vers: apres, actions: faits, archive: `archives/moteur/${avant}-${dateLocale()}`, donnees_touchees: 'aucune' };
}

function nouveautesDepuis(source, installee) {
  const liste = [];
  for (const v of lireJson(path.join(source, 'nouveautes.json'), [])) {
    if (comparerVersions(v.version, installee) > 0) for (const el of v.elements || []) liste.push({ ...el, version: v.version });
  }
  return liste;
}

export function revenir(brain) {
  const c = choix(brain);
  const dernier = c.historique[0];
  if (!dernier || !existe(path.join(brain, dernier.archive))) erreur('Aucune version précédente du moteur n\'est gardée.');
  const cible = moteurDuBrain(brain);
  const actuelle = versionMoteur(cible);
  fs.rmSync(cible, { recursive: true, force: true });
  copierDossier(path.join(brain, dernier.archive), cible);
  c.historique.unshift({ date: dateLocale(), de: actuelle, vers: dernier.de, retour: true, archive: dernier.archive });
  ecrireJson(path.join(brain, '00_systeme/mises-a-jour.json'), c);
  const conf = config(brain); conf.version = dernier.de; sauverConfig(brain, conf);
  return { revenu_a: dernier.de, depuis: actuelle };
}

export function reporter(brain, { jours = 7, ignorer } = {}) {
  const e = etat(brain);
  if (ignorer) {
    const c = choix(brain);
    if (!c.versions_ignorees.includes(ignorer)) c.versions_ignorees.push(ignorer);
    ecrireJson(path.join(brain, '00_systeme/mises-a-jour.json'), c);
    return { ignoree: ignorer };
  }
  const d = new Date(Date.now() + Number(jours) * 86400000);
  e.maj = { ...(e.maj || {}), rappel: dateLocale(d) };
  sauverEtat(brain, e);
  return { rappel: e.maj.rappel };
}

export { modele };
