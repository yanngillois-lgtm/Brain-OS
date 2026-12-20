// Brain OS — le lancement automatique : l'interface démarre toute seule à l'ouverture de session.
//
// Le principe, le même sur les trois systèmes : un seul point d'entrée, « demarrage lancer ».
// - si l'interface tourne déjà, il lui demande d'ouvrir sa page et s'arrête là (jamais deux exemplaires) ;
// - sinon il devient l'interface.
// Le code d'accès ne quitte jamais le programme de l'interface : c'est elle qui ouvre le navigateur.
// Pour lui parler, « demarrage lancer » présente un jeton local, rangé dans le dossier privé de la machine.
// Ce jeton ne donne accès à aucune donnée : il sert seulement à dire « ouvre ta page » ou « arrête-toi ».
//
// Ce qui lance « demarrage lancer » à l'ouverture de session :
// - Windows : une tâche planifiée « à l'ouverture de session » (pas de délai imposé, priorité normale) ;
// - macOS   : un agent de lancement (LaunchAgent) ;
// - Linux   : un fichier de démarrage automatique du bureau (~/.config/autostart).
// Le lanceur vise le moteur rangé dans le Brain : une mise à jour le remplace sur place, le lanceur reste bon.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { dossierPrive, erreur, etat, existe, lireJson, sauverEtat } from './base.mjs';

export const TACHE = 'BrainOS-interface';
export const PORT = 4173;
const ETIQUETTE = 'os.brain.interface';

// Pour les essais : un faux planificateur reçoit la commande du système et ses arguments, et rien ne touche au vrai.
export function systeme(cmd, args, entree) {
  const faux = process.env.BRAIN_OS_PLANIFICATEUR;
  const r = faux
    ? spawnSync(process.execPath, [faux, cmd, ...args], { encoding: 'utf8', input: entree })
    : spawnSync(cmd, args, { encoding: 'utf8', input: entree, windowsHide: true });
  return { ok: r.status === 0, sortie: r.stdout || '', erreur: (r.stderr || (r.error && r.error.message) || '').trim() };
}

function contexte(c = {}) {
  // Avec un faux planificateur, les fichiers « du système » vont eux aussi dans le dossier d'essai.
  const maison = c.maison || (process.env.BRAIN_OS_PLANIFICATEUR ? path.join(dossierPrive(), 'maison') : os.homedir());
  return { plateforme: c.plateforme || process.platform, maison, executer: c.executer || systeme, node: c.node || process.execPath, tache: c.tache || TACHE, env: c.env || process.env };
}

function fichiersDe(c) {
  if (c.plateforme === 'win32') return { lanceur: path.join(dossierPrive(), 'lancer-interface.vbs'), xml: path.join(dossierPrive(), 'tache-interface.xml') };
  if (c.plateforme === 'darwin') return { lanceur: path.join(c.maison, 'Library', 'LaunchAgents', `${ETIQUETTE}.plist`) };
  const config = c.env.XDG_CONFIG_HOME && !process.env.BRAIN_OS_PLANIFICATEUR ? c.env.XDG_CONFIG_HOME : path.join(c.maison, '.config');
  return { lanceur: path.join(config, 'autostart', 'brain-os-interface.desktop') };
}

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Windows lit un fichier .vbs ou .xml en UTF-16 : un dossier avec un accent reste lisible.
const utf16 = (texte) => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(texte, 'utf16le')]);
function poser(f, contenu) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, contenu); }
function lireLanceur(f) {
  if (!existe(f)) return '';
  const b = fs.readFileSync(f);
  return b[0] === 0xff && b[1] === 0xfe ? b.subarray(2).toString('utf16le') : b.toString('utf8');
}

function compteWindows(c) {
  const r = c.executer('whoami', []);
  const nom = r.ok ? r.sortie.trim().split(/\r?\n/)[0] : '';
  return nom || [c.env.USERDOMAIN, c.env.USERNAME || os.userInfo().username].filter(Boolean).join('\\');
}

function vbs(c, moteur, args) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const suite = [moteur, ...args].map((a) => (/[\s"]/.test(a) ? `"${a}"` : a)).join(' ');
  return [
    "' Brain OS : lance l'interface sans fenêtre. Écrit par « demarrage installer », retiré par « demarrage retirer ».",
    'Set f = CreateObject("Scripting.FileSystemObject")',
    `n = ${q(c.node)}`,
    'If Not f.FileExists(n) Then n = "node"',
    `If Not f.FileExists(${q(moteur)}) Then WScript.Quit 0`,
    'Set s = CreateObject("WScript.Shell")',
    // Un dossier privé choisi à la main (BRAIN_OS_PRIVE) doit rester le même au démarrage automatique.
    ...(c.env.BRAIN_OS_PRIVE ? [`s.Environment("Process")("BRAIN_OS_PRIVE") = ${q(c.env.BRAIN_OS_PRIVE)}`] : []),
    `s.Run """" & n & """ " & ${q(suite)}, 0, False`,
    '',
  ].join('\r\n');
}

function tacheXml(c, lanceur) {
  const compte = xml(compteWindows(c));
  // Priorité 4 : par défaut une tâche planifiée tourne au ralenti (priorité basse), ce qui retarde le démarrage.
  // PT0S : pas de limite de durée, l'interface reste ouverte toute la journée.
  return `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>Brain OS : lance l'interface de l'assistant à l'ouverture de session.</Description></RegistrationInfo>
  <Triggers><LogonTrigger><Enabled>true</Enabled><UserId>${compte}</UserId></LogonTrigger></Triggers>
  <Principals><Principal id="Author"><UserId>${compte}</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>false</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>
    <IdleSettings><StopOnIdleEnd>false</StopOnIdleEnd><RestartOnIdle>false</RestartOnIdle></IdleSettings>
    <AllowStartOnDemand>true</AllowStartOnDemand>
    <Enabled>true</Enabled>
    <Hidden>false</Hidden>
    <RunOnlyIfIdle>false</RunOnlyIfIdle>
    <WakeToRun>false</WakeToRun>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <Priority>4</Priority>
  </Settings>
  <Actions Context="Author"><Exec><Command>wscript.exe</Command><Arguments>"${xml(lanceur)}"</Arguments></Exec></Actions>
</Task>
`.replace(/\n/g, '\r\n');
}

function plist(c, moteur, args) {
  const s = (v) => `<string>${xml(v)}</string>`;
  // Un agent de lancement démarre avec un PATH minimal : on lui donne celui d'aujourd'hui, pour que l'interface trouve Claude Code.
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key>${s(ETIQUETTE)}
<key>ProgramArguments</key><array>${[c.node, moteur, ...args].map(s).join('')}</array>
<key>EnvironmentVariables</key><dict><key>PATH</key>${s(c.env.PATH || '/usr/local/bin:/usr/bin:/bin')}${c.env.BRAIN_OS_PRIVE ? `<key>BRAIN_OS_PRIVE</key>${s(c.env.BRAIN_OS_PRIVE)}` : ''}</dict>
<key>RunAtLoad</key><true/>
<key>ProcessType</key><string>Interactive</string>
</dict></plist>
`;
}

// Règles du champ Exec d'un fichier .desktop : \ devant " ` $ \, et % doublé.
const echapperExec = (v) => String(v).replace(/(["`$\\])/g, '\\$1').replace(/%/g, '%%');
function desktop(c, moteur, args) {
  const q = (v) => `"${echapperExec(v)}"`;
  return `[Desktop Entry]
Type=Application
Name=Brain OS
Comment=Lance l'interface de l'assistant à l'ouverture de session
Exec=${[...(c.env.BRAIN_OS_PRIVE ? ['env', `BRAIN_OS_PRIVE=${c.env.BRAIN_OS_PRIVE}`] : []), c.node, moteur, ...args].map(q).join(' ')}
Terminal=false
X-GNOME-Autostart-enabled=true
`;
}

/** Ce que le système sait du lancement automatique : la tâche (ou le fichier) est-elle là, et vise-t-elle ce Brain ? */
export function presence(brain, ctx) {
  const c = contexte(ctx);
  const f = fichiersDe(c);
  const texte = lireLanceur(f.lanceur);
  const lanceur = Boolean(texte);
  const tache = c.plateforme === 'win32' ? c.executer('schtasks', ['/Query', '/TN', c.tache]).ok : lanceur;
  return { tache, lanceur, ce_brain: lanceur && texte.includes(xmlOuBrut(c, brain)) };
}
// Le chemin du Brain tel qu'il est écrit dans le lanceur de chaque système.
function xmlOuBrut(c, brain) { return c.plateforme === 'darwin' ? xml(brain) : c.plateforme === 'win32' ? brain : echapperExec(brain); }

export function installer(brain, { port = PORT, ouvrir = true } = {}, ctx) {
  const c = contexte(ctx);
  const moteur = path.join(brain, '00_systeme', 'moteur', 'brain.mjs');
  if (!existe(moteur)) erreur(`Le moteur n'est pas dans ce Brain (${moteur}). Lance d'abord l'installation ou une mise à jour.`);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) erreur('Le port doit être un nombre entre 1024 et 65535.');
  const args = ['demarrage', 'lancer', '--brain', brain, '--port', String(port), '--session', ...(ouvrir ? [] : ['--sans-ouvrir'])];
  const f = fichiersDe(c);
  const resultats = [];
  const passer = (cmd, a, facultatif = false) => { const r = c.executer(cmd, a); resultats.push({ commande: `${cmd} ${a.join(' ')}`, ok: r.ok, erreur: r.ok ? '' : r.erreur, ...(facultatif ? { facultatif: true } : {}) }); return r.ok; };
  if (c.plateforme === 'win32') {
    poser(f.lanceur, utf16(vbs(c, moteur, args)));
    poser(f.xml, utf16(tacheXml(c, f.lanceur)));
    passer('schtasks', ['/Create', '/F', '/TN', c.tache, '/XML', f.xml]);
  } else if (c.plateforme === 'darwin') {
    if (existe(f.lanceur)) passer('launchctl', ['unload', f.lanceur], true);
    poser(f.lanceur, plist(c, moteur, args));
    passer('launchctl', ['load', '-w', f.lanceur]);
  } else {
    poser(f.lanceur, desktop(c, moteur, args));
  }
  const installe = resultats.every((r) => r.ok || r.facultatif);
  if (installe) {
    const e = etat(brain);
    e.demarrage = { ...(e.demarrage || {}), date: new Date().toISOString(), systeme: c.plateforme, port, ouvrir };
    sauverEtat(brain, e);
  }
  return {
    installe, systeme: c.plateforme, port, ouvre_la_page: ouvrir, fichiers: Object.values(f), resultats,
    pour_couper: 'demarrage retirer',
    a_savoir: installe
      ? [c.plateforme === 'darwin' ? 'Sur macOS, l\'interface vient aussi de démarrer.' : 'L\'interface se lancera à la prochaine ouverture de session. Pour l\'avoir tout de suite : « demarrage lancer ».']
      : ['Le système a refusé. Rien n\'est changé côté Brain ; relis l\'erreur ci-dessus.'],
  };
}

export function retirer(brain, ctx) {
  const c = contexte(ctx);
  const f = fichiersDe(c);
  const resultats = [];
  const passer = (cmd, a) => { const r = c.executer(cmd, a); resultats.push({ commande: `${cmd} ${a.join(' ')}`, ok: r.ok, erreur: r.ok ? '' : r.erreur }); };
  if (c.plateforme === 'win32') {
    if (c.executer('schtasks', ['/Query', '/TN', c.tache]).ok) passer('schtasks', ['/Delete', '/F', '/TN', c.tache]);
  } else if (c.plateforme === 'darwin') {
    if (existe(f.lanceur)) passer('launchctl', ['unload', '-w', f.lanceur]);
  }
  const retire = resultats.every((r) => r.ok);
  if (retire) {
    // Ces fichiers ont été écrits par « installer » : les enlever fait partie du retrait.
    for (const x of Object.values(f)) fs.rmSync(x, { force: true });
    const e = etat(brain); delete e.demarrage; sauverEtat(brain, e);
  }
  return { retire, systeme: c.plateforme, resultats, a_savoir: retire ? ['L\'interface ne se lancera plus toute seule. Celle qui tourne en ce moment continue : « demarrage arreter » pour l\'arrêter.'] : [] };
}

/** L'état du lancement automatique, sans rien changer. */
export function etatDemarrage(brain, ctx) {
  const c = contexte(ctx);
  const e = etat(brain).demarrage || null;
  const p = presence(brain, c);
  const actif = p.tache && p.lanceur && p.ce_brain;
  return {
    systeme: c.plateforme,
    actif,
    demande: Boolean(e),
    ...(e ? { depuis: e.date, port: e.port, ouvre_la_page: e.ouvrir !== false } : {}),
    ...(e && !actif ? { probleme: !p.tache ? 'Le système ne connaît plus le lancement automatique.' : !p.lanceur ? 'Le fichier qui lance l\'interface a disparu.' : 'Le lancement automatique vise un autre dossier que ce Brain.' } : {}),
    ...(!e && p.tache && p.ce_brain ? { probleme: 'Le système lance l\'interface à l\'ouverture de session, mais ce Brain ne le sait pas.' } : {}),
    ...(e && e.dernier ? { dernier_demarrage: e.dernier } : {}),
    commandes: { activer: 'demarrage installer', couper: 'demarrage retirer', ouvrir_la_page: 'demarrage lancer', arreter: 'demarrage arreter' },
  };
}

// ---------- Un seul exemplaire : parler à l'interface qui tourne ----------

const fichierPresence = (port) => path.join(dossierPrive(), `interface-${port}.json`);

/** L'interface note qu'elle est là, avec le jeton local. Le fichier n'est lisible que par la personne. */
export function noterPresence(port, infos) {
  try {
    fs.mkdirSync(dossierPrive(), { recursive: true });
    fs.writeFileSync(fichierPresence(port), JSON.stringify(infos), { mode: 0o600 });
    if (process.platform !== 'win32') fs.chmodSync(fichierPresence(port), 0o600);
  } catch { /* sans ce fichier, l'interface marche ; seul « ouvre ta page » ne marchera pas */ }
}
export function effacerPresence(port, pid) {
  try { const p = lireJson(fichierPresence(port), null); if (p && p.pid === pid) fs.rmSync(fichierPresence(port), { force: true }); } catch { /* rien à effacer */ }
}

/** Demande quelque chose à l'interface de ce port : « etat », « ouvrir » ou « arreter ». Ne lève jamais d'erreur. */
export function appelLocal(port, action, { delai = 1500 } = {}) {
  const p = lireJson(fichierPresence(port), null);
  return new Promise((ok) => {
    const req = http.request({ host: '127.0.0.1', port, path: `/api/local/${action}`, method: 'POST', timeout: delai, headers: { 'x-brain-local': (p && p.jeton) || '-', 'content-length': 0 } }, (res) => {
      let s = '';
      res.setEncoding('utf8');
      res.on('data', (d) => { s += d; });
      res.on('end', () => {
        let j = null; try { j = JSON.parse(s); } catch { /* pas du JSON : ce n'est pas Brain OS */ }
        if (res.statusCode === 200 && j && j.brain_os) return ok({ repond: true, ok: true, ...j });
        return ok({ repond: true, ok: false, brain_os: Boolean(j && typeof j.erreur === 'string'), statut: res.statusCode });
      });
    });
    req.on('timeout', () => { req.destroy(); ok({ repond: false }); });
    req.on('error', () => ok({ repond: false }));
    req.end();
  });
}

/**
 * Le point d'entrée unique. Rend { demarrer: true } quand rien ne tourne : à l'appelant de devenir l'interface.
 * Sinon l'interface en marche ouvre sa page (si on le veut), et on rend ce qui s'est passé.
 */
export async function lancer(brain, { port = PORT, ouvrir = true } = {}) {
  const s = await appelLocal(port, 'etat');
  if (!s.repond) return { demarrer: true, port };
  if (!s.ok) {
    return { deja: true, port, ouvert: false, message: s.brain_os
      ? `Une interface Brain OS tourne déjà sur le port ${port}, mais elle ne se laisse pas piloter d'ici (version plus ancienne, ou lancée par un autre compte). Rouvre le lien affiché à son lancement.`
      : `Un autre programme occupe le port ${port}. Choisis-en un autre : « demarrage installer --port ${port + 1} ».` };
  }
  if (path.resolve(s.brain) !== path.resolve(brain)) return { deja: true, port, ouvert: false, message: `L'interface qui tourne sur le port ${port} est celle d'un autre Brain (${s.brain}).` };
  if (!ouvrir) return { deja: true, port, ouvert: false, message: 'L\'interface tourne déjà.' };
  const o = await appelLocal(port, 'ouvrir');
  return { deja: true, port, ouvert: Boolean(o.ok), message: o.ok ? 'L\'interface tournait déjà : sa page vient de s\'ouvrir dans ton navigateur.' : 'L\'interface tourne déjà, mais sa page n\'a pas pu s\'ouvrir.' };
}

export async function arreter(brain, { port = PORT } = {}) {
  const s = await appelLocal(port, 'etat');
  if (!s.repond) return { arretee: false, message: `Aucune interface ne tourne sur le port ${port}.` };
  if (!s.ok || path.resolve(s.brain) !== path.resolve(brain)) return { arretee: false, message: `Ce qui tourne sur le port ${port} n'est pas l'interface de ce Brain : rien n'a été arrêté.` };
  const a = await appelLocal(port, 'arreter');
  return { arretee: Boolean(a.ok), message: a.ok ? 'L\'interface est arrêtée.' : 'L\'interface n\'a pas répondu à la demande d\'arrêt.' };
}

// ---------- La mesure : combien de temps entre l'ouverture de session et l'interface prête ----------

/**
 * Appelée par l'interface quand elle écoute, si elle a été lancée par l'ouverture de session.
 * Note le temps de démarrage du moteur, puis (Windows) le délai depuis l'ouverture de session, lu plus tard pour ne rien ralentir.
 */
export function noterDemarrage(brain, { pret_ms, maintenant = new Date(), attente = 20000 } = {}) {
  const ecrire = (plus) => { try { const e = etat(brain); if (!e.demarrage) return; e.demarrage.dernier = { ...(e.demarrage.dernier || {}), ...plus }; sauverEtat(brain, e); } catch { /* une mesure ratée ne gêne personne */ } };
  ecrire({ date: maintenant.toISOString(), moteur_pret_ms: pret_ms, depuis_ouverture_session_s: null });
  if (process.platform !== 'win32' || process.env.BRAIN_OS_PLANIFICATEUR) return;
  setTimeout(() => {
    try {
      // L'heure de démarrage du bureau (explorer) de cette session : c'est le moment où la session s'ouvre vraiment.
      const ps = "$s=(Get-Process -Id $PID).SessionId; (Get-Process explorer | Where-Object SessionId -eq $s | Sort-Object StartTime | Select-Object -First 1).StartTime.ToUniversalTime().ToString('o')";
      let sortie = '';
      const enfant = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
      enfant.stdout.on('data', (d) => { sortie += d; });
      enfant.on('error', () => {});
      enfant.on('close', () => {
        const session = new Date(sortie.trim());
        const s = (maintenant.getTime() - session.getTime()) / 1000;
        if (Number.isFinite(s) && s >= 0 && s < 1800) ecrire({ depuis_ouverture_session_s: Math.round(s * 10) / 10 });
      });
    } catch { /* PowerShell absent : on garde le temps du moteur */ }
  }, attente).unref();
}
