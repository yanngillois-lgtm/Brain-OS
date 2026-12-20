#!/usr/bin/env node
// Brain OS — vérification du dépôt avant de publier. Lancer : node scripts/verifier.mjs
// Contrôle les manifestes, chaque skill (en-tête, nom, description), les commandes du moteur citées dans les skills,
// les liens entre skills, et que rien de secret ou de personnel ne traîne dans le dépôt.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const soucis = []; const avis = [];
const souci = (ou, quoi) => soucis.push(`✗ ${ou} — ${quoi}`);
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\r\n/g, '\n');
const unix = (...p) => path.join(...p).split(path.sep).join('/');
const json = (f) => { try { return JSON.parse(lire(f)); } catch (e) { souci(f, `JSON illisible : ${e.message}`); return null; } };

// 1. La marketplace et les plugins
const marche = json('.claude-plugin/marketplace.json') || { plugins: [] };
const version = lire('plugins/brain/moteur/VERSION').trim();
const skills = new Map(); // nom → { plugin, dossier }
for (const p of marche.plugins) {
  const dossier = unix('plugins', p.name);
  if (p.source !== `./${dossier}`) souci(p.name, `source inattendue : ${p.source}`);
  const m = json(unix(dossier, '.claude-plugin/plugin.json'));
  if (!m) continue;
  if (m.name !== p.name) souci(p.name, `le nom du manifeste (${m.name}) ne correspond pas`);
  if (m.version !== version) souci(p.name, `version ${m.version}, alors que le moteur est en ${version}`);
  const ds = path.join(RACINE, dossier, 'skills');
  if (!fs.existsSync(ds) || !fs.readdirSync(ds).length) { souci(p.name, 'aucun skill'); continue; }
  for (const s of fs.readdirSync(ds)) {
    const f = unix(dossier, 'skills', s, 'SKILL.md');
    if (!fs.existsSync(path.join(RACINE, f))) { souci(f, 'SKILL.md manquant'); continue; }
    const texte = lire(f);
    const tete = /^---\n([\s\S]*?)\n---\n/.exec(texte);
    if (!tete) { souci(f, 'pas d\'en-tête'); continue; }
    const nom = (/^name:\s*(.+)$/m.exec(tete[1]) || [])[1];
    const description = (/^description:\s*(.+)$/m.exec(tete[1]) || [])[1] || '';
    if (nom !== s) souci(f, `name « ${nom} » différent du dossier « ${s} »`);
    if (description.length < 60) souci(f, 'description trop courte pour que l\'assistant sache quand l\'utiliser');
    if (description.length > 1024) souci(f, 'description de plus de 1024 caractères');
    if (!/À utiliser/.test(description)) avis.push(`· ${f} — la description ne dit pas « À utiliser pour… »`);
    if (skills.has(s)) souci(f, `le skill « ${s} » existe déjà dans ${skills.get(s).plugin}`);
    skills.set(s, { plugin: p.name, fichier: f, texte });
    if (texte.length > 9000) avis.push(`· ${f} — ${texte.length} caractères : pense à déplacer le détail dans references/`);
  }
}

// 2. Les commandes du moteur citées dans les skills existent
const aide = spawnSync(process.execPath, [path.join(RACINE, 'plugins/brain/moteur/brain.mjs'), 'aide'], { encoding: 'utf8' }).stdout;
const connues = new Set([...aide.matchAll(/^ {2}([a-z]+)/gm)].map((m) => m[1]));
['diagnostic', 'interface', 'version', 'registre', 'index', 'budget', 'valeur', 'synchroniser', 'secrets', 'garde'].forEach((c) => connues.add(c));
for (const [nom, s] of skills) {
  for (const m of s.texte.matchAll(/`(?:brain|node (?:MOTEUR|NOUVEAU\/brain\.mjs|00_systeme\/moteur\/brain\.mjs)) ([a-z]+)[^`]*`/g)) {
    if (!connues.has(m[1])) souci(s.fichier, `commande du moteur inconnue : ${m[0]}`);
  }
  // 3. Les skills cités existent (« skill `nom` », « (skill `nom`) »)
  for (const m of s.texte.matchAll(/skills? `([a-z0-9-]+)`/g)) {
    if (!skills.has(m[1])) souci(s.fichier, `cite le skill « ${m[1]} », qui n'existe pas`);
  }
  void nom;
}

// 4. Rien de secret ni de personnel dans le dépôt
const MOTIFS = [/sk-ant-[A-Za-z0-9_-]{20,}/, /ghp_[A-Za-z0-9]{30,}/, /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
(function parcourir(d) {
  for (const e of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) {
    if (['.git', 'node_modules', 'vendor', 'polices'].includes(e.name)) continue;
    const f = unix(d, e.name);
    if (e.isDirectory()) { parcourir(f); continue; }
    if (!/\.(md|mjs|js|json|txt|html|css|yml)$/.test(e.name)) continue;
    const t = lire(f);
    if (MOTIFS.some((m) => m.test(t))) souci(f, 'contient ce qui ressemble à un secret');
  }
})('.');

// 4 bis. Les hooks du plugin : du JSON valide, des événements connus, et le moteur qu'ils appellent existe
const hooks = json('plugins/brain/hooks/hooks.json');
if (hooks) {
  for (const [evenement, groupes] of Object.entries(hooks.hooks || {})) {
    if (!['PreToolUse', 'PostToolUse', 'PostToolUseFailure'].includes(evenement)) souci('hooks.json', `événement inattendu : ${evenement}`);
    for (const g of groupes) {
      try { new RegExp(g.matcher); } catch { souci('hooks.json', `matcher invalide : ${g.matcher}`); }
      for (const h of g.hooks || []) {
        const cible = `${h.command || ''} ${(h.args || []).join(' ')}`;
        if (!cible.includes('${CLAUDE_PLUGIN_ROOT}/moteur/brain.mjs') || !/\bgarde\b/.test(cible)) souci('hooks.json', `un hook n'appelle pas le contrôle du moteur : ${cible}`);
        // Sans Node, le hook doit se taire : sinon chaque appel d'outil afficherait une erreur, dans tous les projets.
        if (!/command -v node/.test(cible) || !/\|\| true\s*$/.test(cible)) souci('hooks.json', 'un hook ne se tait pas quand Node est absent');
      }
    }
  }
  if (!fs.existsSync(path.join(RACINE, 'plugins/brain/moteur/lib/garde.mjs'))) souci('hooks.json', 'le contrôle (lib/garde.mjs) est introuvable');
}

// 4 ter. Le catalogue des packs (ce que l'espace « Packs » affiche) suit les skills du dépôt
const cat = spawnSync(process.execPath, [path.join(RACINE, 'scripts/catalogue.mjs'), '--verifier'], { encoding: 'utf8' });
if (cat.status !== 0) souci('packs.json / competences.json', (cat.stderr || '').replace(/^✗\s*/, '').trim() || 'le catalogue n\'est plus à jour : lance « node scripts/catalogue.mjs »');

// 5. Les nouveautés annoncent bien la version en cours
const nouveautes = json('plugins/brain/moteur/nouveautes.json') || [];
if (!nouveautes.some((n) => n.version === version)) souci('nouveautes.json', `rien pour la version ${version}`);

process.stdout.write(`Brain OS ${version} — ${marche.plugins.length} plugins, ${skills.size} skills\n`);
if (avis.length) process.stdout.write(`\nÀ regarder :\n${avis.join('\n')}\n`);
if (soucis.length) { process.stdout.write(`\n${soucis.join('\n')}\n\n${soucis.length} point(s) à corriger.\n`); process.exit(1); }
process.stdout.write('\n✓ Tout est cohérent.\n');
