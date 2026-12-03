// Brain OS — le kit : la copie du dépôt de l'auteur gardée sur l'ordinateur, les plugins installés, les packs.
//
// Le Brain d'un élève ne dépend ni d'une étiquette de version ni du terminal pour savoir qu'une mise à jour existe :
// le moteur regarde la branche principale du dépôt avec git, en garde une copie dans le dossier privé de l'ordinateur
// (~/.brain-os/kit, hors du Brain), et y lit la version, les nouveautés et le nouveau moteur.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DOSSIER_MOTEUR, comparerVersions, config, dossierPrive, erreur, existe, lireJson, sauverConfig, versionMoteur } from './base.mjs';

export const DEPOT = 'https://github.com/yanngillois-lgtm/Brain-OS';
export const MARKETPLACE = 'brain-os';
const DEPOT_COURT = 'yanngillois-lgtm/Brain-OS';

export const depotDe = (brain, depot) => depot || process.env.BRAIN_OS_DEPOT || (brain && config(brain).depot) || DEPOT;
export const dossierKit = () => path.join(dossierPrive(), 'kit');
export const moteurDuKit = () => path.join(dossierKit(), 'plugins', 'brain', 'moteur');

function git(args, options = {}) {
  // Jamais de fenêtre ni de question : sans accès au dépôt, on échoue tout de suite et proprement.
  return spawnSync('git', args, { encoding: 'utf8', timeout: 90000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }, ...options });
}

// Met la copie du kit à jour si le dépôt a bougé. Ne touche jamais au Brain.
export function rafraichirKit(brain, { depot } = {}) {
  const source = depotDe(brain, depot);
  const r = git(['ls-remote', source, 'HEAD']);
  if (r.error && r.error.code === 'ENOENT') return { joignable: false, raison: 'git n\'est pas installé sur cet ordinateur.' };
  const sha = r.status === 0 ? (/^([0-9a-f]{40})\s+HEAD/m.exec(r.stdout) || [])[1] : '';
  if (!sha) return { joignable: false, raison: 'Le dépôt de Brain OS est injoignable : pas d\'internet, ou ce compte GitHub n\'y a pas (ou plus) accès.' };
  const kit = dossierKit();
  const marque = path.join(kit, '.brain-os-kit.json');
  const vu = lireJson(marque, {}) || {};
  if (vu.sha !== sha || vu.depot !== source || !existe(path.join(moteurDuKit(), 'VERSION'))) {
    // On télécharge à côté, puis on remplace d'un coup : une coupure en route ne laisse pas un kit à moitié copié.
    fs.mkdirSync(dossierPrive(), { recursive: true });
    const neuf = fs.mkdtempSync(path.join(dossierPrive(), 'kit-neuf-'));
    const c = git(['clone', '--depth', '1', '--quiet', source, neuf]);
    if (c.status !== 0 || !existe(path.join(neuf, 'plugins', 'brain', 'moteur', 'VERSION'))) {
      fs.rmSync(neuf, { recursive: true, force: true, maxRetries: 3 });
      return { joignable: false, raison: 'Le téléchargement du kit a échoué. Réessaie dans un moment.' };
    }
    fs.rmSync(path.join(neuf, '.git'), { recursive: true, force: true, maxRetries: 3 });
    fs.writeFileSync(path.join(neuf, '.brain-os-kit.json'), `${JSON.stringify({ sha, depot: source, date: new Date().toISOString() })}\n`);
    fs.rmSync(kit, { recursive: true, force: true, maxRetries: 3 });
    fs.renameSync(neuf, kit);
  }
  return { joignable: true, sha, version: versionMoteur(moteurDuKit()), moteur: moteurDuKit() };
}

// Le moteur le plus récent que l'on a sous la main pour une mise à jour : le kit téléchargé, sinon celui du plugin.
export function sourceDeMiseAJour() {
  return existe(path.join(moteurDuKit(), 'VERSION')) ? moteurDuKit() : DOSSIER_MOTEUR;
}

// ---------- Claude Code : la commande, les plugins installés ----------

const binaireClaude = () => process.env.BRAIN_OS_CLAUDE || 'claude';
function claude(args, delai = 120000) {
  const r = spawnSync(binaireClaude(), args, { encoding: 'utf8', timeout: delai, shell: process.platform === 'win32', env: { ...process.env } });
  return { ok: !r.error && r.status === 0, sortie: `${r.stdout || ''}${r.stderr || ''}`.trim().split(/\r?\n/).slice(-3).join(' ').slice(0, 300), introuvable: Boolean(r.error && r.error.code === 'ENOENT') || (process.platform === 'win32' && r.status === 1 && /n'est pas reconnu|not recognized/i.test(r.stderr || '')) };
}
export function claudeDisponible() {
  const r = claude(['--version'], 20000);
  return r.ok && !r.introuvable;
}
const dossierClaude = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
export function pluginsInstalles() {
  const d = lireJson(path.join(dossierClaude(), 'plugins', 'installed_plugins.json'), null);
  if (!d || !d.plugins) return null; // inconnu : Claude Code n'a pas encore de plugin, ou range ses fichiers ailleurs
  const liste = {};
  for (const [cle, installations] of Object.entries(d.plugins)) {
    const m = /^(brain(?:-[a-z0-9]+)?)@brain-os$/.exec(cle);
    if (m && Array.isArray(installations) && installations[0]) liste[m[1]] = { version: String(installations[0].version || ''), dossier: String(installations[0].installPath || '') };
  }
  return liste;
}

// Les commandes à donner quand Claude Code ne peut pas être piloté d'ici : le guide pas à pas s'appuie dessus.
export function commandesPlugins(plugins, retires = []) {
  return [`claude plugin marketplace update ${MARKETPLACE}`, ...plugins.filter((p) => !retires.includes(p)).map((p) => `claude plugin update ${p}@${MARKETPLACE}`), ...retires.map((p) => `claude plugin uninstall ${p}@${MARKETPLACE}`)];
}

// Un plugin installé qui ne figure plus dans le kit publié a été retiré : il se désinstalle avec la mise à jour.
// On ne se fie qu'à la liste du kit téléchargé, la plus récente ; sans elle, on ne retire rien.
export function pluginsRetires(installes = pluginsInstalles()) {
  const m = lireJson(path.join(dossierKit(), '.claude-plugin', 'marketplace.json'), null);
  const publies = m && Array.isArray(m.plugins) ? m.plugins.map((p) => p.name) : [];
  if (!installes || !publies.includes('brain')) return [];
  return Object.keys(installes).filter((n) => !publies.includes(n));
}

// Met à jour les plugins (les skills et le contrôle des actions). C'est la moitié « Claude Code » d'une mise à jour.
export function mettreAJourPlugins(brain) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Une mise à jour ne s\'installe que lorsque la personne est là.');
  const installes = pluginsInstalles();
  const retires = pluginsRetires(installes);
  const noms = (installes ? Object.keys(installes) : ['brain']).filter((n) => !retires.includes(n));
  if (!noms.length) noms.push('brain');
  if (!claudeDisponible()) return { cli: false, commandes: commandesPlugins(noms, retires), raison: 'La commande « claude » n\'est pas accessible depuis ici.' };
  const marche = claude(['plugin', 'marketplace', 'update', MARKETPLACE]);
  const resultats = noms.map((p) => ({ plugin: p, ...claude(['plugin', 'update', `${p}@${MARKETPLACE}`]) }));
  // Les plugins retirés du kit partent ; ce que la personne a rangé dans son Brain reste en place.
  const partis = retires.map((p) => ({ plugin: p, ...claude(['plugin', 'uninstall', `${p}@${MARKETPLACE}`]) }));
  for (const p of partis) if (p.ok) noter(brain, p.plugin.replace(/^brain-/, ''), false);
  return { cli: true, marketplace: marche.ok, plugins: resultats.map(({ plugin, ok, sortie }) => ({ plugin, ok, sortie })), retires: partis.map(({ plugin, ok }) => ({ plugin, ok })), ok: resultats.every((x) => x.ok) && partis.every((x) => x.ok), commandes: commandesPlugins(noms, retires), redemarrer: 'Ferme puis rouvre Claude Code pour que les nouveaux skills soient pris en compte.' };
}

// ---------- Les packs ----------

// Le catalogue : celui du kit téléchargé s'il est plus récent que celui de ce moteur.
export function catalogue() {
  const ici = lireJson(path.join(DOSSIER_MOTEUR, 'packs.json'), { packs: [] }) || { packs: [] };
  const kit = existe(path.join(moteurDuKit(), 'packs.json')) && comparerVersions(versionMoteur(moteurDuKit()), versionMoteur(DOSSIER_MOTEUR)) > 0 ? lireJson(path.join(moteurDuKit(), 'packs.json'), null) : null;
  return (kit && Array.isArray(kit.packs) ? kit : ici).packs;
}
export function listerPacks(brain) {
  const installes = pluginsInstalles();
  const voulus = (brain && config(brain).packs) || [];
  return {
    claude: claudeDisponible(),
    etat_connu: Boolean(installes),
    essentiel: installes && installes.brain ? installes.brain.version : '',
    packs: catalogue().map((p) => ({
      ...p,
      installe: installes ? Boolean(installes[p.plugin]) : null,
      version: installes && installes[p.plugin] ? installes[p.plugin].version : '',
      note: voulus.includes(p.id),
      commande: `claude plugin install ${p.plugin}@${MARKETPLACE}`,
    })),
    si_le_kit_manque: `claude plugin marketplace add ${DEPOT_COURT}`,
  };
}
// Le Brain note les packs qu'il a : les nouveautés d'une mise à jour s'en servent pour dire ce qui le concerne.
function noter(brain, id, present) {
  if (!brain) return;
  const c = config(brain); const avant = c.packs || ['essentiel'];
  const apres = present ? [...new Set([...avant, id])] : avant.filter((x) => x !== id);
  if (apres.length !== avant.length) { c.packs = apres; sauverConfig(brain, c); }
}
export function installerPack(brain, nom) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Un pack ne s\'installe que lorsque la personne est là.');
  const id = String(nom || '').replace(/^brain-/, '');
  const pack = catalogue().find((p) => p.id === id);
  if (!pack) erreur(`Pack inconnu : ${nom}. Les packs : ${catalogue().map((p) => p.id).join(', ')}.`);
  const commande = `claude plugin install ${pack.plugin}@${MARKETPLACE}`;
  if (!claudeDisponible()) return { installe: false, cli: false, pack: pack.id, commande, raison: 'La commande « claude » n\'est pas accessible depuis ici : suis le guide, c\'est une ligne à copier.' };
  let r = claude(['plugin', 'install', `${pack.plugin}@${MARKETPLACE}`]);
  if (!r.ok && /marketplace/i.test(r.sortie)) {
    // Le catalogue de plugins n'est pas (ou plus) connu de Claude Code : on le remet, puis on réessaie une fois.
    claude(['plugin', 'marketplace', 'add', DEPOT_COURT]);
    r = claude(['plugin', 'install', `${pack.plugin}@${MARKETPLACE}`]);
  }
  if (!r.ok) return { installe: false, cli: true, pack: pack.id, commande, raison: r.sortie || 'Claude Code a refusé l\'installation.' };
  noter(brain, pack.id, true);
  return { installe: true, cli: true, pack: pack.id, titre: pack.titre, essayer: pack.essayer, redemarrer: 'Ferme puis rouvre Claude Code : le pack sera prêt.' };
}

export function retirerPack(brain, nom) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Un pack ne se retire que lorsque la personne est là.');
  const id = String(nom || '').replace(/^brain-/, '');
  const pack = catalogue().find((p) => p.id === id);
  if (!pack) erreur(`Pack inconnu : ${nom}. Les packs : ${catalogue().map((p) => p.id).join(', ')}.`);
  const commande = `claude plugin uninstall ${pack.plugin}@${MARKETPLACE}`;
  if (!claudeDisponible()) return { retire: false, cli: false, pack: pack.id, commande, raison: 'La commande « claude » n\'est pas accessible depuis ici : c\'est une ligne à copier.' };
  const r = claude(['plugin', 'uninstall', `${pack.plugin}@${MARKETPLACE}`]);
  if (!r.ok) return { retire: false, cli: true, pack: pack.id, commande, raison: r.sortie || 'Claude Code a refusé.' };
  noter(brain, pack.id, false);
  return { retire: true, cli: true, pack: pack.id, titre: pack.titre, donnees: 'Tes fichiers et tes données restent en place : seuls les savoir-faire du pack sont retirés.', redemarrer: 'Ferme puis rouvre Claude Code.' };
}
