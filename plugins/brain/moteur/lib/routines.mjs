// Brain OS — les routines : ce que l'assistant fait tout seul, à heure fixe.
// Une seule tâche du système (toutes les 15 minutes) appelle « routines tic », qui lance les routines dues.
// Une routine manquée (ordinateur éteint) tourne au prochain tic, une seule fois.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { config, dateLocale, heureLocale, dossierPrive, ecrire, enTete, avecEnTete, erreur, etat, existe, lire, sauverEtat, slug } from './base.mjs';
import { ajouter as ajouterLigne, budget } from './donnees.mjs';
import { envoyerTelegram, telegramConfigure } from './telegram.mjs';
import { signaler as signalerRelances } from './relances.mjs';
import { systeme } from './demarrage.mjs';
import { signaler as signalerAlerte } from './alertes.mjs';

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const DOSSIER = '00_systeme/routines';

export function listerRoutines(brain) {
  const d = path.join(brain, DOSSIER);
  if (!existe(d)) return [];
  const e = etat(brain).routines || {};
  return fs.readdirSync(d).filter((f) => f.endsWith('.md') && f !== '_index.md').sort().map((f) => {
    const { donnees, corps } = enTete(lire(path.join(d, f)));
    const nom = f.replace(/\.md$/, '');
    return {
      nom, quand: donnees.quand || 'a-la-demande', ou: donnees.ou || 'ordi', actif: (donnees.actif || 'oui') === 'oui',
      prevenir: Array.isArray(donnees.prevenir) ? donnees.prevenir : String(donnees.prevenir || 'fichier').split(',').map((x) => x.trim()),
      budget: donnees.budget || '', moteur: donnees.moteur || '', condition: donnees.condition || '',
      demande: corps.trim(), dernier: (e[nom] || {}).dernier || '', dernier_statut: (e[nom] || {}).dernier_statut || '',
    };
  });
}

function a(heure, base) {
  const [h, m] = String(heure).split(':').map(Number);
  const d = new Date(base); d.setHours(h || 0, m || 0, 0, 0); return d;
}

// La dernière échéance prévue avant « maintenant ». null si la routine n'a pas d'horaire.
export function derniereEcheance(quand, maintenant = new Date()) {
  const p = String(quand).trim().split(/\s+/);
  const t = maintenant.getTime();
  if (p[0] === 'chaque-jour') {
    let d = a(p[1] || '08:00', maintenant);
    if (d.getTime() > t) d = new Date(d.getTime() - 86400000);
    return d;
  }
  if (p[0] === 'toutes-les') {
    const m = /^(\d+)(min|h)$/.exec(p[1] || '');
    if (!m) return null;
    const pas = Number(m[1]) * (m[2] === 'h' ? 3600000 : 60000);
    const [debut, fin] = (p[2] || '00:00-23:59').split('-');
    for (let jour = 0; jour < 2; jour++) {
      const base = new Date(t - jour * 86400000);
      const d0 = a(debut, base).getTime(); const d1 = a(fin, base).getTime();
      if (t < d0 && jour === 0) continue;
      const dernier = d0 + Math.floor((Math.min(t, d1) - d0) / pas) * pas;
      return new Date(dernier);
    }
    return null;
  }
  if (p[0] === 'chaque-semaine') {
    const cible = JOURS.indexOf(slug(p[1] || 'lundi'));
    if (cible < 0) return null;
    for (let i = 0; i < 8; i++) {
      const d = a(p[2] || '09:00', new Date(t - i * 86400000));
      if (d.getDay() === cible && d.getTime() <= t) return d;
    }
    return null;
  }
  if (p[0] === 'chaque-mois' || p[0] === 'chaque-trimestre') {
    const jour = Number(p[1]) || 1;
    for (let i = 0; i < 14; i++) {
      const d = a(p[2] || '09:00', new Date(maintenant.getFullYear(), maintenant.getMonth() - i, jour));
      if (d.getTime() > t) continue;
      if (p[0] === 'chaque-trimestre' && d.getMonth() % 3 !== 0) continue;
      return d;
    }
    return null;
  }
  if (p[0] === 'chaque-annee') {
    const [mois, jour] = (p[1] || '12-31').split('-').map(Number);
    for (let i = 0; i < 2; i++) {
      const d = a(p[2] || '18:00', new Date(maintenant.getFullYear() - i, mois - 1, jour));
      if (d.getTime() <= t) return d;
    }
  }
  return null;
}

export function heuresCalmes(brain, maintenant = new Date()) {
  const [debut, fin] = config(brain).heures_calmes || ['21:30', '07:00'];
  const h = heureLocale(maintenant);
  return debut > fin ? (h >= debut || h < fin) : (h >= debut && h < fin);
}

/** La ligne du journal des messages (04_espace-de-travail/notifications.md), lu par l'accueil et par le pouls. */
function noterMessage(brain, titre, texte) {
  const f = path.join(brain, '04_espace-de-travail/notifications.md');
  const entete = '# Notifications\n\nLes messages de ton assistant, le plus récent en haut. Tu peux effacer une ligne lue.\n\n';
  const reste = existe(f) ? lire(f).replace(entete, '') : '';
  ecrire(f, `${entete}- ${dateLocale()} ${heureLocale()} · **${titre}** — ${String(texte).replace(/\r?\n+/g, ' ')}\n${reste}`, { ecraser: true });
}

/** Une alerte donnée par le moteur quand la chose arrive : la ligne du journal, et l'alerte de la cloche (règle `regle`). */
export function alerter(brain, regle, { titre, texte, cle, lien } = {}) {
  noterMessage(brain, titre, texte);
  try { return signalerAlerte(brain, regle, { titre, texte: String(texte), cle, lien }); } catch { return null; }
}

// Un message de l'assistant : le journal, la cloche (alerte « message de l'assistant ») et, s'il le faut, Telegram.
export function notifier(brain, titre, texte, canaux = ['fichier']) {
  noterMessage(brain, titre, texte);
  try { signalerAlerte(brain, 'message-assistant', { titre, texte: String(texte), telegramDeja: true }); } catch { /* la cloche n'est pas vitale */ }
  const envoyes = ['fichier'];
  if (canaux.includes('telegram') && telegramConfigure() && !heuresCalmes(brain)) {
    envoyerTelegram(`${titre}\n${texte}`).catch(() => {});
    envoyes.push('telegram');
  }
  return envoyes;
}

function binaireClaude() { return process.env.BRAIN_OS_CLAUDE || 'claude'; }

// Lance l'assistant sans personne devant l'écran. Les droits viennent d'un fichier de réglages du moteur.
function argsClaude({ reglages = 'routine', budgetMax, reprendre } = {}) {
  const args = ['-p', '--output-format', 'json', '--permission-mode', 'dontAsk', '--settings', `00_systeme/moteur/reglages/${reglages}.json`];
  if (budgetMax) args.push('--max-budget-usd', String(budgetMax));
  if (reprendre) args.push('--resume', reprendre);
  return args;
}
function lireReponse(statut, sortie, erreurs) {
  let j = null;
  try { j = JSON.parse(sortie); } catch { /* sortie non JSON */ }
  if (!j) return { ok: statut === 0, texte: (sortie || '').trim(), erreur: (erreurs || '').trim(), cout: 0 };
  return { ok: !j.is_error && statut === 0, texte: String(j.result || ''), erreur: j.is_error ? String(j.result || '') : '', cout: Number(j.total_cost_usd) || 0, session: j.session_id || '' };
}
// D'où vient la demande : le contrôle des actions n'accorde pas la même chose à une routine, à la voix et au téléphone.
const canalDe = (options) => ({ telephone: 'telephone', voix: 'interface' }[options.reglages] || 'routine');
export function lancerClaude(brain, demande, options = {}) {
  const r = spawnSync(binaireClaude(), argsClaude(options), {
    cwd: brain, input: demande, encoding: 'utf8', shell: process.platform === 'win32', timeout: 15 * 60 * 1000,
    env: { ...process.env, BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: canalDe(options) }, maxBuffer: 20 * 1024 * 1024,
  });
  if (r.error) return { ok: false, texte: '', erreur: `Impossible de lancer Claude Code : ${r.error.message}`, cout: 0 };
  return lireReponse(r.status, r.stdout, r.stderr);
}
// La même chose sans bloquer : pour l'interface, qui doit rester disponible pendant que l'assistant réfléchit.
export function lancerClaudeAsync(brain, demande, options = {}) {
  return new Promise((resoudre) => {
    let sortie = ''; let erreurs = ''; let fini = false;
    const terminer = (x) => { if (!fini) { fini = true; resoudre(x); } };
    const enfant = spawn(binaireClaude(), argsClaude(options), {
      cwd: brain, shell: process.platform === 'win32', env: { ...process.env, BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: canalDe(options) },
    });
    const minuteur = setTimeout(() => { enfant.kill(); terminer({ ok: false, texte: '', erreur: 'La réponse a pris trop de temps.', cout: 0 }); }, options.delai || 5 * 60 * 1000);
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.stderr.on('data', (d) => { erreurs += d; });
    enfant.on('error', (e) => { clearTimeout(minuteur); terminer({ ok: false, texte: '', erreur: `Impossible de lancer Claude Code : ${e.message}`, cout: 0 }); });
    enfant.on('close', (statut) => { clearTimeout(minuteur); terminer(lireReponse(statut, sortie, erreurs)); });
    enfant.stdin.on('error', () => {});
    enfant.stdin.end(demande);
  });
}

const CONSIGNE = (nom) => `Tu es lancé par la routine « ${nom} » de ce Brain. C'est une exécution automatique : personne ne regarde.
Règles de cette exécution :
- Tu ne publies, n'envoies, ne paies et ne supprimes rien. Si une action demande l'accord du dirigeant, prépare-la et dis-le dans ta notification.
- Tu ne poses aucune question : prends la lecture la plus raisonnable et note-la.
- Termine ta réponse par une seule ligne « NOTIFICATION: <une ou deux phrases pour le dirigeant> », ou « NOTIFICATION: RIEN » s'il n'y a rien qui mérite de le déranger.

Voici ce que la routine demande :
`;

export function lancerRoutine(brain, nom, { force = false } = {}) {
  const r = listerRoutines(brain).find((x) => x.nom === slug(nom));
  if (!r) erreur(`Routine introuvable : ${nom}. Routines : ${listerRoutines(brain).map((x) => x.nom).join(', ')}`);
  const debut = Date.now();
  let resultat;
  if (r.moteur) {
    // Une routine sans IA : une commande du moteur (sauvegarde, check rapide, vérification des mises à jour).
    const x = spawnSync(process.execPath, [path.join(brain, '00_systeme/moteur/brain.mjs'), ...r.moteur.split(/\s+/), '--brain', brain, '--routine'], {
      cwd: brain, encoding: 'utf8', env: { ...process.env, BRAIN_OS_AUTOMATIQUE: '1', BRAIN_OS_CANAL: 'routine' },
    });
    const sortie = (x.stdout || '').trim();
    const m = /NOTIFICATION: (.*)$/m.exec(sortie);
    resultat = { ok: x.status === 0, texte: sortie, erreur: (x.stderr || '').trim(), cout: 0, notification: m ? m[1].trim() : (x.status === 0 ? 'RIEN' : `La routine ${r.nom} a échoué.`) };
  } else {
    const b = budget(brain);
    if (b.bloque && !force) {
      resultat = { ok: false, texte: '', erreur: 'budget du mois atteint', cout: 0, notification: 'RIEN', suspendue: true };
    } else {
      let x = lancerClaude(brain, CONSIGNE(r.nom) + r.demande, { budgetMax: r.budget });
      if (!x.ok) x = lancerClaude(brain, CONSIGNE(r.nom) + r.demande, { budgetMax: r.budget }); // un nouvel essai, puis une alerte
      const m = /NOTIFICATION:\s*(.*)\s*$/m.exec(x.texte);
      resultat = { ...x, notification: x.ok ? (m ? m[1].trim() : 'RIEN') : `La routine « ${r.nom} » a échoué deux fois : ${x.erreur.slice(0, 160)}` };
    }
  }
  const statut = resultat.suspendue ? 'suspendue' : resultat.ok ? 'ok' : 'echec';
  const e = etat(brain);
  e.routines = e.routines || {};
  e.routines[r.nom] = { dernier: new Date().toISOString(), dernier_statut: statut };
  sauverEtat(brain, e);
  ajouterLigne(brain, 'executions', { routine: r.nom, statut, cout: Number(resultat.cout.toFixed(4)), duree_s: Math.round((Date.now() - debut) / 1000), heure: heureLocale() });
  let prevenu = [];
  if (statut === 'echec') {
    // Un échec devient une alerte (sauvegarde ratée ou routine en échec) : son canal et son niveau se règlent dans les alertes.
    const texte = resultat.notification && resultat.notification !== 'RIEN' ? resultat.notification : `La routine « ${r.nom} » a échoué.`;
    noterMessage(brain, r.nom, texte);
    const sauvegarde = /sauvegarde/.test(r.nom);
    try { signalerAlerte(brain, sauvegarde ? 'sauvegarde-ratee' : 'routine-echec', { cle: sauvegarde ? `${r.nom}|${dateLocale()}` : `${r.nom}|${e.routines[r.nom].dernier}`, titre: sauvegarde ? 'Sauvegarde ratée' : 'Routine en échec', texte, lien: { page: 'routines' } }); } catch { /* pas vital */ }
    prevenu = ['fichier'];
  } else if (resultat.notification && resultat.notification !== 'RIEN') prevenu = notifier(brain, r.nom, resultat.notification, r.prevenir);
  return { routine: r.nom, statut, cout: resultat.cout, notification: resultat.notification, prevenu, erreur: resultat.erreur || '' };
}

export function tic(brain, { maintenant = new Date(), lancer = lancerRoutine } = {}) {
  const e = etat(brain);
  e.routines = e.routines || {};
  const lancees = [];
  for (const r of listerRoutines(brain)) {
    if (!r.actif || r.ou === 'vps' && !process.env.BRAIN_OS_VPS) continue;
    if (r.ou === 'ordi' && process.env.BRAIN_OS_VPS) continue;
    const echeance = derniereEcheance(r.quand, maintenant);
    if (!echeance) continue;
    const dernier = (e.routines[r.nom] || {}).dernier;
    if (!dernier) {
      // Première fois : on ne rattrape pas le passé, on attend la prochaine échéance.
      e.routines[r.nom] = { dernier: maintenant.toISOString(), dernier_statut: 'jamais lancée' };
      sauverEtat(brain, e);
      continue;
    }
    if (new Date(dernier).getTime() < echeance.getTime()) lancees.push(lancer(brain, r.nom));
  }
  // Les relances prêtes sont signalées ici, sans IA : une seule fois par affaire, jamais pendant les heures calmes.
  let relances = [];
  try { relances = signalerRelances(brain, { maintenant, calme: heuresCalmes(brain, maintenant), notifier: (titre, texte) => {
    // Une relance prête : le journal, et l'alerte « relance prête » (son canal se règle ; Telegram part au passage des alertes).
    noterMessage(brain, titre, texte);
    const id = (/\[([^\]]+)\]\s*(?:—|$)/.exec(texte) || [])[1] || titre;
    try { signalerAlerte(brain, 'relance-prete', { cle: `${id}|${dateLocale(maintenant)}`, titre: `Relance prête : ${titre}`, texte, lien: { page: 'aujourdhui' }, maintenant }); } catch { /* pas vital */ }
  } }).signalees; } catch { /* une relance mal formée ne doit pas arrêter les routines */ }
  // Le battement : la preuve que la planification de l'ordinateur appelle bien le moteur.
  const f = etat(brain); f.tic = maintenant.toISOString(); sauverEtat(brain, f);
  return { heure: heureLocale(maintenant), lancees, relances };
}

export function reglerRoutine(brain, nom, changements) {
  const f = path.join(brain, DOSSIER, `${slug(nom)}.md`);
  if (!existe(f)) erreur(`Routine introuvable : ${nom}`);
  const { donnees, corps } = enTete(lire(f));
  for (const k of ['quand', 'ou', 'prevenir', 'budget', 'actif']) if (changements[k] && changements[k] !== true) donnees[k] = changements[k];
  ecrire(f, avecEnTete(donnees, corps), { ecraser: true });
  return { nom: slug(nom), ...donnees };
}

export function creerRoutine(brain, nom, o) {
  if (!nom || !o.demande) erreur('Il faut un nom et une demande (--demande "…").');
  const f = path.join(brain, DOSSIER, `${slug(nom)}.md`);
  if (existe(f)) erreur(`La routine « ${slug(nom)} » existe déjà.`);
  if (o.quand && o.quand !== 'a-la-demande' && !derniereEcheance(o.quand)) erreur(`Horaire incompris : « ${o.quand} ». Exemples : « chaque-jour 07:30 », « chaque-semaine lundi 08:00 », « toutes-les 30min 08:00-20:00 », « chaque-mois 1 09:00 ».`);
  ecrire(f, avecEnTete({ type: 'routine', nom: slug(nom), quand: o.quand || 'a-la-demande', ou: o.ou || 'ordi', prevenir: o.prevenir || 'fichier', validation: 'oui', budget: o.budget || '0.30', actif: 'oui', cree: dateLocale() }, `${o.demande}\n`));
  return { nom: slug(nom), fichier: `${DOSSIER}/${slug(nom)}.md` };
}

// --- Brancher le « tic » sur le planificateur du système -------------------------------------

export function planifier(brain, { installer = false, retirer = false } = {}) {
  const moteur = path.join(brain, '00_systeme/moteur/brain.mjs');
  const node = process.execPath;
  const commandes = [];
  const fichiers = [];
  if (process.platform === 'win32') {
    const vbs = path.join(dossierPrive(), 'lancer-routines.vbs');
    if (!retirer) {
      ecrire(vbs, `Set s = CreateObject("WScript.Shell")\r\ns.Run """${node}"" ""${moteur}"" routines tic --brain ""${brain}""", 0, False\r\n`, { ecraser: true });
      fichiers.push(vbs);
      commandes.push(['schtasks', ['/Create', '/F', '/TN', 'BrainOS-routines', '/SC', 'MINUTE', '/MO', '15', '/TR', `wscript.exe "${vbs}"`]]);
      // Par défaut, Windows ne lance pas une tâche planifiée sur batterie : on l'autorise, et on rattrape un passage manqué.
      commandes.push(['powershell', ['-NoProfile', '-NonInteractive', '-Command',
        "Set-ScheduledTask -TaskName 'BrainOS-routines' -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)) | Out-Null"], undefined, true]);
    } else commandes.push(['schtasks', ['/Delete', '/F', '/TN', 'BrainOS-routines']]);
  } else if (process.platform === 'darwin') {
    const plist = path.join(os.homedir(), 'Library/LaunchAgents/os.brain.routines.plist');
    if (!retirer) {
      ecrire(plist, `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n<key>Label</key><string>os.brain.routines</string>\n<key>ProgramArguments</key><array><string>${node}</string><string>${moteur}</string><string>routines</string><string>tic</string><string>--brain</string><string>${brain}</string></array>\n<key>StartInterval</key><integer>900</integer>\n<key>RunAtLoad</key><true/>\n</dict></plist>\n`, { ecraser: true });
      fichiers.push(plist);
      commandes.push(['launchctl', ['load', '-w', plist]]);
    } else commandes.push(['launchctl', ['unload', '-w', plist]]);
  } else {
    const ligne = `*/15 * * * * "${node}" "${moteur}" routines tic --brain "${brain}" >/dev/null 2>&1 # brain-os`;
    const actuel = systeme('crontab', ['-l']);
    const reste = (actuel.ok ? actuel.sortie : '').split(/\r?\n/).filter((l) => l.trim() && !l.includes('# brain-os'));
    const nouveau = (retirer ? reste : [...reste, ligne]).join('\n') + '\n';
    commandes.push(['crontab', ['-'], nouveau]);
  }
  const resultats = [];
  if (installer || retirer) {
    for (const [cmd, args, entree, facultatif] of commandes) {
      // Toujours par « systeme » : pendant les essais, un faux planificateur répond à la place du vrai.
      const r = systeme(cmd, args, entree);
      resultats.push({ commande: `${cmd} ${args.join(' ')}`, ok: r.ok, erreur: r.erreur, ...(facultatif ? { facultatif: true } : {}) });
    }
    if (installer && resultats.every((r) => r.ok || r.facultatif)) {
      // On part de maintenant : aucune routine ne rattrape le passé au premier tic.
      const e = etat(brain); e.routines = e.routines || {};
      for (const r of listerRoutines(brain)) if (!e.routines[r.nom]) e.routines[r.nom] = { dernier: new Date().toISOString(), dernier_statut: 'jamais lancée' };
      e.planification = { date: new Date().toISOString(), systeme: process.platform };
      sauverEtat(brain, e);
    }
    if (retirer) { const e = etat(brain); delete e.planification; sauverEtat(brain, e); }
  }
  return { systeme: process.platform, fichiers, commandes: commandes.map(([c, a2]) => `${c} ${a2.join(' ')}`), resultats, installe: (installer || retirer) && resultats.every((r) => r.ok || r.facultatif),
    avis: resultats.filter((r) => r.facultatif && !r.ok).map(() => 'Sur batterie, Windows peut retarder les routines : le réglage n\'a pas pu être changé automatiquement.') };
}
