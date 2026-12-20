// Brain OS — la désinstallation, avec quatre verrous.
// 1. un inventaire lu par le dirigeant  2. une phrase à taper en entier  3. 24 heures de réflexion  4. une confirmation finale.
// Jamais lancée par une routine, la voix ou le téléphone : seulement par le dirigeant, sur son ordinateur.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { config, dateLocale, heureLocale, dossierPrive, ecrireJson, erreur, etat, existe, lireJson, parcourir, tailleLisible } from './base.mjs';
import { planifier } from './routines.mjs';
import { retirer as retirerDemarrage } from './demarrage.mjs';
import { sauvegarder } from './coffre.mjs';
import { listerOutils } from './registre.mjs';

export const PHRASE = 'J\'EFFACE TOUT MON BRAIN';
const DELAI_MS = 24 * 3600 * 1000;
const MODES = { 1: 'désinstaller l\'assistant et garder mes fichiers', 2: 'exporter une archive chiffrée puis tout effacer', 3: 'tout effacer, sans copie' };
const verrou = () => path.join(dossierPrive(), 'desinstallation.json');

function refuserSiAutomatique() {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('La désinstallation ne peut pas être lancée par une routine, la voix ou le téléphone. Seul le dirigeant peut la demander, depuis son ordinateur.');
}

export function inventaire(brain) {
  let taille = 0; let fichiers = 0;
  for (const f of parcourir(brain, { ignorer: new Set(['.git']) })) if (!f.dossier) { taille += fs.statSync(f.abs).size; fichiers += 1; }
  const distant = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: brain, encoding: 'utf8' });
  const e = etat(brain);
  const outils = listerOutils(brain);
  return {
    dossier_local: { chemin: brain, fichiers, taille: tailleLisible(taille) },
    depot_github: distant.status === 0 ? distant.stdout.trim() : 'aucun',
    sauvegardes_chiffrees: (e.sauvegarde && e.sauvegarde.lieu) || 'aucune enregistrée',
    planification_des_routines: e.planification ? `active (${e.planification.systeme})` : 'aucune',
    lancement_automatique_de_l_interface: e.demarrage ? `actif (${e.demarrage.systeme})` : 'aucun',
    dossier_prive: existe(dossierPrive()) ? `${dossierPrive()} (clé du coffre, kit de récupération, jeton Telegram)` : 'aucun',
    outils_connectes: outils.map((o) => o.nom),
    serveur_vps: outils.some((o) => /vps|hostinger/i.test(o.nom)) ? 'à effacer chez l\'hébergeur (voir le certificat)' : 'aucun noté',
    a_savoir: [
      'Certains services gardent une corbeille quelques jours après une suppression.',
      'Un disque externe s\'efface à la main.',
      'Ce qui a déjà été envoyé au fournisseur d\'IA suit sa propre politique de conservation.',
    ],
    modes: MODES,
  };
}

export function demander(brain, { mode, phrase } = {}) {
  refuserSiAutomatique();
  if (!MODES[mode]) erreur(`Choisis un mode : ${Object.entries(MODES).map(([k, v]) => `${k} = ${v}`).join(' · ')}`);
  if (String(mode) !== '1' && String(phrase || '').trim() !== PHRASE) {
    erreur(`Pour ce mode, le dirigeant doit taper lui-même, en entier, la phrase : ${PHRASE}`);
  }
  const quand = Date.now();
  ecrireJson(verrou(), { brain, mode: String(mode), demande: new Date(quand).toISOString(), possible_a_partir_de: new Date(quand + (String(mode) === '1' ? 0 : DELAI_MS)).toISOString() });
  return {
    mode: MODES[mode],
    suite: String(mode) === '1'
      ? 'Tu peux confirmer tout de suite : tes fichiers restent sur ton ordinateur.'
      : `Rien ne bouge pendant 24 heures. Tu pourras confirmer à partir du ${dateLocale(new Date(quand + DELAI_MS))} à ${heureLocale(new Date(quand + DELAI_MS))}. D'ici là, « annule la désinstallation » arrête tout.`,
  };
}

export function annuler() {
  if (!existe(verrou())) return { annulee: false, raison: 'aucune désinstallation n\'était demandée' };
  fs.rmSync(verrou());
  return { annulee: true };
}

export function confirmer(brain, { export_vers } = {}) {
  refuserSiAutomatique();
  const v = lireJson(verrou(), null);
  if (!v) erreur('Aucune désinstallation n\'a été demandée. Commence par « desinstaller demander ».');
  if (path.resolve(v.brain) !== path.resolve(brain)) erreur('La demande de désinstallation concerne un autre Brain.');
  if (Date.now() < new Date(v.possible_a_partir_de).getTime()) {
    erreur(`Le délai de réflexion n'est pas fini. Confirmation possible à partir du ${v.possible_a_partir_de.slice(0, 16).replace('T', ' à ')} (heure universelle).`);
  }
  const lignes = [];
  const fait = (ok, texte, aLaMain = '') => lignes.push({ ok, texte, a_la_main: aLaMain });
  const inv = inventaire(brain);
  const prenom = config(brain).prenom || '';

  // 1. Arrêter les routines.
  const p = planifier(brain, { retirer: true });
  fait(p.installe || inv.planification_des_routines === 'aucune', 'Routines arrêtées (plus rien ne se lance tout seul)', p.installe ? '' : 'Ouvre le planificateur de tâches de ton système et supprime « BrainOS-routines ».');

  if (inv.lancement_automatique_de_l_interface !== 'aucun') {
    const d = retirerDemarrage(brain);
    fait(d.retire, 'Lancement automatique de l\'interface retiré', d.retire ? '' : 'Ouvre le planificateur de tâches de ton système et supprime « BrainOS-interface ».');
  }

  if (v.mode === '1') {
    fait(true, `Tes fichiers sont gardés tels quels dans ${brain}`);
    fait(false, 'Retirer les plugins Brain OS de Claude Code', 'Dans un terminal : claude plugin marketplace remove brain-os');
  } else {
    // 2. L'archive chiffrée (mode 2).
    if (v.mode === '2') {
      const cible = path.resolve(export_vers || path.join(os.homedir(), 'brain-os-export'));
      const s = sauvegarder(brain, { vers: cible, garder: 100 });
      fait(true, `Archive chiffrée créée : ${s.fichier} (${s.taille}). Elle ne s'ouvre qu'avec ton kit de récupération.`);
    }
    // 3. Ce qui est hors de l'ordinateur : le moteur ne supprime rien chez un tiers, il dit exactement quoi faire.
    if (inv.depot_github !== 'aucun') fait(false, `Supprimer le dépôt GitHub ${inv.depot_github}`, `Dans un terminal : gh repo delete ${inv.depot_github.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')} --yes   (GitHub te redemande ta connexion)`);
    if (inv.sauvegardes_chiffrees !== 'aucune enregistrée') fait(false, `Vider les sauvegardes chiffrées : ${inv.sauvegardes_chiffrees}`, 'Supprime ce dossier, puis vide la corbeille de ton service de stockage (toutes les versions).');
    if (inv.serveur_vps !== 'aucun noté') fait(false, 'Effacer le serveur VPS et ses instantanés', 'Dans le panneau de ton hébergeur : supprime les instantanés, puis le serveur.');
    for (const o of inv.outils_connectes) fait(false, `Révoquer la connexion à ${o}`, `Dans ${o} : réglages, applications connectées ou clés d'API, puis « révoquer ».`);
    fait(false, 'Retirer les plugins Brain OS de Claude Code', 'Dans un terminal : claude plugin marketplace remove brain-os');
    // 4. Le dossier privé (clé du coffre, jetons) : gardé en mode 2, car la clé ouvre l'archive.
    if (v.mode === '3' && existe(dossierPrive())) {
      for (const f of fs.readdirSync(dossierPrive())) if (f !== 'desinstallation.json') fs.rmSync(path.join(dossierPrive(), f), { recursive: true, force: true });
      fait(true, 'Clé du coffre, kit de récupération et jetons effacés de cet ordinateur');
    } else if (v.mode === '2') fait(true, 'Clé du coffre gardée : elle ouvre ton archive. Garde aussi ton kit de récupération imprimé.');
    // 5. Le dossier local, en dernier.
    process.chdir(os.homedir());
    fs.rmSync(brain, { recursive: true, force: true, maxRetries: 3 });
    fait(!existe(brain), `Dossier du Brain effacé : ${brain}`, existe(brain) ? 'Ferme les programmes qui l\'utilisent, puis supprime le dossier à la main.' : '');
  }
  if (existe(verrou())) fs.rmSync(verrou());

  const certificat = path.join(os.homedir(), `brain-os-certificat-${dateLocale()}.md`);
  const texte = `# Certificat de désinstallation de Brain OS\n\n${prenom ? `Pour : ${prenom}\n` : ''}Date : ${dateLocale()} à ${heureLocale()}\nChoix : ${MODES[v.mode]}\n\n## Ce qui est fait\n\n`
    + lignes.filter((l) => l.ok).map((l) => `- ✅ ${l.texte}`).join('\n')
    + '\n\n## Ce qu\'il te reste à faire à la main\n\n'
    + (lignes.filter((l) => !l.ok).map((l) => `- ⚠️ ${l.texte}\n  → ${l.a_la_main}`).join('\n') || '- Rien.')
    + '\n\n## À savoir\n\n' + inv.a_savoir.map((x) => `- ${x}`).join('\n') + '\n';
  fs.writeFileSync(certificat, texte, 'utf8');
  return { certificat, fait: lignes.filter((l) => l.ok).length, a_la_main: lignes.filter((l) => !l.ok).length };
}
