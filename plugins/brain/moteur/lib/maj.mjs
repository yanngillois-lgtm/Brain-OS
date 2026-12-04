// Brain OS — les mises à jour du moteur, comme un logiciel : on vérifie, on demande, on installe, on peut revenir en arrière.
// Les données du dirigeant ne sont jamais touchées : seul le dossier 00_systeme/moteur est remplacé.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  comparerVersions, config, sauverConfig, copierDossier, dateLocale, ecrire, ecrireJson, erreur, etat, sauverEtat, existe, lire, lireJson, modele, versionMoteur,
} from './base.mjs';
import { regenererRegistre } from './registre.mjs';
import { mettreAJourPlugins, pluginsInstalles, pluginsRetires, rafraichirKit, sourceDeMiseAJour } from './kit.mjs';

const moteurDuBrain = (brain) => path.join(brain, '00_systeme/moteur');
const choix = (brain) => lireJson(path.join(brain, '00_systeme/mises-a-jour.json'), { historique: [], elements: {}, versions_ignorees: [] });

export function verifier(brain, { depuis, depot } = {}) {
  const installee = versionMoteur(moteurDuBrain(brain));
  // La version disponible se lit sur la branche principale du dépôt : pas besoin d'étiquette, dès que le dépôt
  // avance avec un nouveau numéro de version, les Brains le voient.
  const kit = depuis ? null : rafraichirKit(brain, { depot });
  const disponible = depuis ? versionMoteur(path.resolve(depuis)) : (kit.joignable ? kit.version : null);
  const e = etat(brain);
  const c = choix(brain);
  const nouvelle = Boolean(disponible) && comparerVersions(disponible, installee) > 0 && !c.versions_ignorees.includes(disponible);
  const rappel = e.maj && e.maj.rappel && e.maj.rappel > dateLocale();
  e.maj = { ...(e.maj || {}), verifiee: new Date().toISOString(), disponible: disponible || '', joignable: disponible !== null, raison: kit && !kit.joignable ? kit.raison : '' };
  sauverEtat(brain, e);
  return {
    installee, disponible: disponible || `inconnue (${(kit && kit.raison) || 'dépôt injoignable'})`, joignable: disponible !== null, nouvelle_version: nouvelle, en_attente_jusquau: rappel ? e.maj.rappel : '',
    notification: nouvelle && !rappel ? `🆕 Brain OS ${disponible} est disponible (tu as la ${installee}). Tes données ne seront pas touchées. Dis « mets à jour Brain OS » pour voir ce qui change.` : 'RIEN',
  };
}

// Les nouveautés entre la version installée et la nouvelle, élément par élément.
export function nouveautes(brain, { depuis } = {}) {
  const source = path.resolve(depuis || sourceDeMiseAJour());
  const installee = versionMoteur(moteurDuBrain(brain));
  // Aucun moteur plus récent sous la main (ni kit téléchargé, ni plugin) : rien de neuf à montrer.
  if (source === path.resolve(moteurDuBrain(brain))) return { installee, nouvelle: installee, a_jour: true, elements: [], rassurance: '' };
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
    if (existe(f) && !existe(cible)) { ecrire(cible, lire(f).replace(/\{\{date\}\}/g, dateLocale()).replace(/\{\{assistant\}\}/g, config(brain).assistant || 'Ton assistant')); return `fichier ajouté : ${action.vers}`; }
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
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Une mise à jour ne s\'installe que lorsque la personne est là : jamais depuis une routine, la voix ou le téléphone.');
  const source = path.resolve(depuis || sourceDeMiseAJour());
  const cible = moteurDuBrain(brain);
  if (source === path.resolve(cible)) erreur('Aucune nouvelle version n\'a été téléchargée. Lance d\'abord « maj verifier ».');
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
    // Un élément sans fichier à ajouter fait partie du moteur : il arrive avec lui.
    if (!(el.actions || []).length || elements.includes(el.id) || (el.type === 'securite' && !refuses.includes(el.id) && !jamais.includes(el.id))) {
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

// Ce que la personne a mis de côté (« pas maintenant ») lors d'une mise à jour, et qui peut encore s'ajouter.
export function enAttente(brain) {
  const c = choix(brain);
  const liste = [];
  for (const v of lireJson(path.join(moteurDuBrain(brain), 'nouveautes.json'), []) || []) {
    for (const el of v.elements || []) if (c.elements[el.id] === 'plus-tard' && (el.actions || []).length) liste.push({ id: el.id, type: el.type, pack: el.pack || '', titre: el.titre, version: v.version });
  }
  return liste;
}
export function ajouterElement(brain, id) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Un élément ne s\'ajoute que lorsque la personne est là.');
  const source = moteurDuBrain(brain);
  const el = (lireJson(path.join(source, 'nouveautes.json'), []) || []).flatMap((v) => v.elements || []).find((x) => x.id === id);
  if (!el) erreur(`Élément inconnu : ${id}.`);
  const actions = (el.actions || []).map((a) => appliquerAction(brain, source, a));
  const c = choix(brain); c.elements[id] = 'installe';
  ecrireJson(path.join(brain, '00_systeme/mises-a-jour.json'), c);
  regenererRegistre(brain);
  return { ajoute: id, actions };
}

// L'état complet, pour l'espace « Mises à jour » de l'interface et pour le skill : où l'on en est, ce qui est nouveau,
// ce qui a déjà été fait, et si les plugins de Claude Code suivent.
export function etatMaj(brain) {
  const e = etat(brain); const c = choix(brain);
  const n = nouveautes(brain, {});
  const plugins = pluginsInstalles();
  const retires = pluginsRetires(plugins);
  const cible = n.a_jour ? n.installee : n.nouvelle;
  return {
    installee: n.installee, disponible: n.a_jour ? '' : n.nouvelle, a_jour: n.a_jour,
    verifiee: (e.maj && e.maj.verifiee) || '', joignable: !(e.maj && e.maj.joignable === false), raison: (e.maj && e.maj.raison) || '',
    rappel: (e.maj && e.maj.rappel) || '', rassurance: 'Tes fichiers, ta mémoire et tes données ne sont pas touchés : seul le moteur change, pour un Brain plus efficace.',
    elements: n.elements,
    en_attente: enAttente(brain),
    historique: c.historique.slice(0, 8),
    retour_possible: Boolean(c.historique[0] && !c.historique[0].retour && existe(path.join(brain, c.historique[0].archive))),
    // Les skills et le contrôle des actions vivent dans les plugins de Claude Code : ils doivent suivre le moteur.
    // Un plugin retiré du kit n'a plus de version à suivre : il part à la prochaine mise à jour des plugins.
    plugins: plugins ? Object.entries(plugins).map(([nom, p]) => (retires.includes(nom) ? { nom, version: p.version, a_jour: false, retire: true } : { nom, version: p.version, a_jour: comparerVersions(p.version, cible) >= 0 })) : null,
  };
}
export { mettreAJourPlugins };

export { modele };
