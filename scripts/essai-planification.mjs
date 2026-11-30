#!/usr/bin/env node
// Essai réel de la planification des routines sur la machine en cours (utilisé par les tests automatiques).
// Installe un Brain dans un dossier temporaire, branche les routines, vérifie que le système les connaît,
// déclenche la tâche une fois quand le système le permet, puis retire tout.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-os-plan-'));
const brain = path.join(tmp, 'Mon Brain');
const env = { ...process.env, BRAIN_OS_PRIVE: path.join(tmp, 'prive'), BRAIN_OS_AUTOMATIQUE: '' };
const moteur = (dans, ...args) => {
  const r = spawnSync(process.execPath, [dans, ...args], { encoding: 'utf8', env, cwd: fs.existsSync(brain) ? brain : tmp });
  let j = null; try { j = JSON.parse(r.stdout); } catch { /* texte */ }
  return { code: r.status, json: j, sortie: r.stdout + r.stderr };
};
const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const echec = (m) => { process.stderr.write(`✗ ${m}\n`); process.exitCode = 1; };

moteur(path.join(RACINE, 'plugins/brain/moteur/brain.mjs'), 'installer', brain);
const local = path.join(brain, '00_systeme/moteur/brain.mjs');
// On coupe toutes les routines sauf le battement : cet essai ne doit appeler aucune IA.
for (const f of fs.readdirSync(path.join(brain, '00_systeme/routines'))) if (f !== '_index.md') moteur(local, 'routines', 'regler', f.replace(/\.md$/, ''), '--actif', 'non');

const p = moteur(local, 'routines', 'planifier', '--installer');
process.stdout.write(`planifier → ${(p.json && p.json.resultats || []).map((x) => `${x.commande.split(' ')[0]} ${x.ok ? 'ok' : `ÉCHEC ${x.erreur}`}`).join(' · ')}\n`);
if (p.json && p.json.avis && p.json.avis.length) echec(`réglage facultatif non appliqué : ${p.json.avis.join(' ')}`);
if (!p.json || !p.json.installe) echec(`la planification a échoué : ${p.sortie}`);

let vu = '';
if (process.platform === 'win32') vu = spawnSync('schtasks', ['/Query', '/TN', 'BrainOS-routines', '/V', '/FO', 'LIST'], { encoding: 'utf8' }).stdout;
else if (process.platform === 'darwin') vu = spawnSync('launchctl', ['list'], { encoding: 'utf8' }).stdout.split('\n').filter((l) => l.includes('os.brain.routines')).join('\n');
else vu = spawnSync('crontab', ['-l'], { encoding: 'utf8' }).stdout;
process.stdout.write(`le système connaît la tâche :\n${vu.trim().split('\n').filter((l) => /TaskName|Task To Run|Power Management|os\.brain|brain-os/.test(l)).join('\n')}\n`);
if (!/BrainOS-routines|os\.brain\.routines|brain-os/.test(vu)) echec('le système ne connaît pas la tâche');

// Déclencher une fois, pour vérifier que la tâche lance vraiment le moteur (le battement s'écrit dans etat.json).
const etat = () => JSON.parse(fs.readFileSync(path.join(brain, '00_systeme/etat.json'), 'utf8'));
if (process.platform === 'win32') spawnSync('schtasks', ['/Run', '/TN', 'BrainOS-routines'], { encoding: 'utf8' });
else if (process.platform === 'darwin') spawnSync('launchctl', ['start', 'os.brain.routines'], { encoding: 'utf8' });
if (process.platform === 'win32' || process.platform === 'darwin') {
  let battu = false;
  for (let i = 0; i < 30 && !battu; i += 1) { dormir(1000); battu = Boolean(etat().tic); }
  process.stdout.write(battu ? `la tâche a lancé le moteur : battement à ${etat().tic}\n` : '');
  if (!battu) echec('la tâche planifiée n\'a pas lancé le moteur en 30 secondes');
} else process.stdout.write('cron : la ligne est en place (cron ne se déclenche pas à la demande).\n');

const r = moteur(local, 'routines', 'retirer');
if (!r.json || !r.json.installe) echec(`le retrait a échoué : ${r.sortie}`);
process.stdout.write(process.exitCode ? '\nÉchec.\n' : '\n✓ Planification réelle validée sur ce système.\n');
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* le dossier temporaire sera nettoyé par le système */ }
