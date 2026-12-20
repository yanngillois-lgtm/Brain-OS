#!/usr/bin/env node
// Un faux planificateur pour les tests : il joue schtasks, launchctl, crontab, whoami et powershell.
// Le moteur l'appelle à la place du vrai quand BRAIN_OS_PLANIFICATEUR pointe ici : rien ne touche à l'ordinateur.
// Les « tâches » sont de simples fichiers dans <dossier privé>/faux-planificateur/, et chaque appel est noté dans journal.txt.
import fs from 'node:fs';
import path from 'node:path';

const [cmd, ...args] = process.argv.slice(2);
const dossier = process.env.FAUX_PLANIFICATEUR_DOSSIER || path.join(process.env.BRAIN_OS_PRIVE || '.', 'faux-planificateur');
fs.mkdirSync(dossier, { recursive: true });
fs.appendFileSync(path.join(dossier, 'journal.txt'), `${cmd} ${args.join(' ')}\n`);
const apres = (drapeau) => args[args.indexOf(drapeau) + 1];
const tache = (nom) => path.join(dossier, `${nom}.tache`);

if (cmd === 'whoami') { process.stdout.write('ORDI-ESSAI\\léa\n'); process.exit(0); }
if (cmd === 'schtasks') {
  const nom = apres('/TN');
  if (args.includes('/Create')) {
    if (process.env.FAUX_PLANIFICATEUR_REFUSE) { process.stderr.write('Accès refusé.\n'); process.exit(1); }
    const source = args.includes('/XML') ? apres('/XML') : null;
    if (source && !fs.existsSync(source)) { process.stderr.write('Fichier XML introuvable.\n'); process.exit(1); }
    fs.writeFileSync(tache(nom), source ? fs.readFileSync(source) : apres('/TR'));
    process.exit(0);
  }
  if (args.includes('/Query')) process.exit(fs.existsSync(tache(nom)) ? 0 : 1);
  if (args.includes('/Delete')) { const la = fs.existsSync(tache(nom)); fs.rmSync(tache(nom), { force: true }); if (!la) process.stderr.write('Tâche introuvable.\n'); process.exit(la ? 0 : 1); }
}
if (cmd === 'crontab' && args[0] === '-l') { process.exit(1); }
// launchctl, crontab -, powershell : acceptés sans rien faire.
process.exit(0);
