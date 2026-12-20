// Brain OS — le check : la partie mécanique de l'analyse du Brain.
// Le moteur trouve ce qui se vérifie sans réfléchir (doublons exacts, liens cassés, secrets, rangement).
// Les incohérences de sens (deux prix différents pour la même offre) sont cherchées par l'assistant, dans le skill « check ».
import { lireActions } from './garde.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { CHEMINS_SENSIBLES, CONSENTEMENTS, config, etat, sauverEtat, existe, lire, parcourir, slug, dateLocale, versionMoteur } from './base.mjs';
import { etatDemarrage } from './demarrage.mjs';
import { listerAgents, listerProjets, indexManquants } from './registre.mjs';
import { chercherSecrets, cleExiste } from './coffre.mjs';
import { lireTable } from './donnees.mjs';

const POIDS = { rouge: 10, orange: 4, vert: 1 };
const jours = (date) => (date ? Math.floor((Date.now() - new Date(date).getTime()) / 86400000) : Infinity);

export function check(brain, { rapide = false } = {}) {
  const constats = [];
  const noter = (gravite, categorie, message, chemin = '', correction = '') => constats.push({ gravite, categorie, message, chemin, correction });
  const c = config(brain);
  const e = etat(brain);

  // 1. Structure de base.
  for (const f of ['AGENTS.md', '00_systeme/orchestrateur.md', '00_systeme/routage.md', '00_systeme/conventions.md', '00_systeme/moi/identite.md', '05_registre/agents.md', '00_systeme/moteur/brain.mjs']) {
    if (!existe(path.join(brain, f))) noter('rouge', 'structure', `Fichier de base manquant : ${f}`, f, 'Le recréer depuis les modèles du moteur.');
  }

  // 2. Secrets en clair.
  for (const s of chercherSecrets(brain)) {
    noter('rouge', 'securite', `${s.type} écrit en clair, ligne ${s.ligne}`, s.chemin, 'Retirer la valeur du fichier : elle reste dans l\'outil qui la garde.');
  }

  // 3. Parties sensibles : consentements et protection.
  const gitignore = existe(path.join(brain, '.gitignore')) ? lire(path.join(brain, '.gitignore')).split(/\r?\n/) : [];
  for (const p of CHEMINS_SENSIBLES) {
    if (existe(path.join(brain, p)) && !gitignore.includes('/' + p)) {
      noter('rouge', 'securite', 'Partie sensible non protégée : elle pourrait partir en clair sur GitHub', p, 'Lancer « synchroniser » : il ajoute la protection.');
    }
  }
  for (const [cle, def] of Object.entries(CONSENTEMENTS)) {
    const accord = ((c.consentements || {})[cle] || {}).accord;
    if (accord === 'oui') continue;
    for (const p of def.chemins) {
      const abs = path.join(brain, p);
      const rempli = existe(abs) && (fs.statSync(abs).isFile() || fs.readdirSync(abs).some((f) => f !== '_index.md'));
      // « vie-perso » contient « sante » : on ne signale le parent que si aucun de ses enfants consentis ne l'explique.
      if (rempli && !(cle === 'vie-perso' && ((c.consentements || {}).sante || {}).accord === 'oui')) {
        noter('rouge', 'consentement', `Des données existent pour « ${def.titre} » alors que l'accord n'est pas donné (${accord || 'jamais demandé'})`, p, 'Demander au dirigeant : donner l\'accord, archiver chiffré, ou effacer.');
      }
    }
  }
  if (!cleExiste() && CHEMINS_SENSIBLES.some((p) => existe(path.join(brain, p)))) {
    noter('orange', 'securite', 'Des parties sensibles existent mais aucune clé de coffre n\'est créée sur cet ordinateur', '', 'Lancer « coffre cle » et imprimer le kit de récupération.');
  }

  // 4. Sauvegarde.
  const s = e.sauvegarde || {};
  if (!s.derniere) noter('orange', 'sauvegarde', 'Aucune sauvegarde chiffrée n\'a encore été faite', '', 'Lancer « sauvegarde creer --vers <dossier> ».');
  else if (jours(s.derniere) > 7) noter('orange', 'sauvegarde', `Dernière sauvegarde chiffrée il y a ${jours(s.derniere)} jours`, '', 'Relancer la sauvegarde et vérifier la routine.');
  if (s.derniere && (!s.test || jours(s.test.date) > 90)) noter('orange', 'sauvegarde', 'La restauration n\'a pas été testée depuis plus de 3 mois', '', 'Lancer « sauvegarde tester ».');
  if (s.test && s.test.ok === false) noter('rouge', 'sauvegarde', 'Le dernier test de restauration a échoué', '', 'Refaire une sauvegarde puis un test.');

  // 5. Agents et registre.
  const agents = listerAgents(brain);
  const registre = existe(path.join(brain, '05_registre/agents.md')) ? lire(path.join(brain, '05_registre/agents.md')) : '';
  for (const a of agents) {
    for (const f of ['contexte.md', 'memoire.md', 'exemples.md']) {
      if (!existe(path.join(brain, a.chemin, f))) noter('orange', 'agents', `Agent incomplet : il manque ${f}`, a.chemin, 'Recréer le fichier depuis le modèle.');
    }
    if (!registre.includes(`| ${a.nom} |`) && !existe(path.join(brain, `05_registre/agents-${a.domaine}.md`))) {
      noter('orange', 'registre', `L'agent « ${a.nom} » n'est pas au registre`, a.chemin, 'Lancer « registre ».');
    }
    if (a.exemples > 10) noter('vert', 'agents', `L'agent « ${a.nom} » a ${a.exemples} exemples : au-delà de 10 il se disperse`, a.chemin, 'Proposer de retirer les plus anciens.');
    if (!a.declencheurs) noter('vert', 'agents', `L'agent « ${a.nom} » n'a pas de mots-déclencheurs : il sera plus dur à trouver`, a.chemin, 'Compléter « declencheurs » dans agent.md.');
  }
  for (const ligne of registre.split(/\r?\n/).filter((l) => l.startsWith('| ') && !l.startsWith('| Agent') && !l.startsWith('| ---'))) {
    const nom = ligne.split('|')[1].trim();
    if (nom && !agents.some((a) => a.nom === nom)) noter('orange', 'registre', `Le registre cite l'agent « ${nom} » qui n'existe plus`, '05_registre/agents.md', 'Lancer « registre ».');
  }

  // 6. Projets endormis.
  for (const p of listerProjets(brain)) {
    if (p.statut !== 'actif') continue;
    let dernier = 0;
    for (const f of parcourir(path.join(brain, p.chemin))) if (!f.dossier) dernier = Math.max(dernier, fs.statSync(f.abs).mtimeMs);
    const age = Math.floor((Date.now() - dernier) / 86400000);
    if (age > 90) noter('orange', 'projets', `Le projet « ${p.nom} » est actif mais rien n'a bougé depuis ${age} jours`, p.chemin, 'Proposer de le mettre en pause ou de l\'archiver.');
  }

  // 7. Tableaux : éléments en attente et doublons.
  const idees = lireTable(brain, 'idees');
  const aConfirmer = idees.filter((i) => i.a_confirmer === true || i.certitude === 'basse').length;
  if (aConfirmer) noter('vert', 'idees', `${aConfirmer} idée(s) « à confirmer » attendent le choix du dirigeant`, '02_partage/donnees/idees.jsonl', 'Poser les questions d\'un coup.');
  for (const [table, cle] of [['clients', 'email'], ['clients', 'nom']]) {
    const vus = new Map();
    for (const l of lireTable(brain, table)) {
      const k = slug(l[cle] || '');
      if (!k || k === 'sans-nom') continue;
      if (vus.has(k)) noter('orange', 'doublons', `Deux lignes « ${l[cle]} » dans le tableau ${table} (${vus.get(k)} et ${l.id})`, `02_partage/donnees/${table}.jsonl`, 'Proposer de les fusionner.');
      else vus.set(k, l.id);
    }
  }
  const fichesReseau = new Map();
  for (const f of parcourir(path.join(brain, '02_partage/reseau'))) {
    if (f.dossier || f.rel.endsWith('_index.md')) continue;
    const k = slug(path.basename(f.rel, '.md').replace(/-\d+$/, ''));
    if (fichesReseau.has(k)) noter('orange', 'doublons', `Deux fiches pour le même contact : ${fichesReseau.get(k)} et ${f.rel}`, `02_partage/reseau/${f.rel}`, 'Proposer de les fusionner.');
    else fichesReseau.set(k, f.rel);
  }

  if (!rapide) {
    // 8. Rangement : noms, dossiers vides, fichiers en double, liens cassés, index.
    const empreintes = new Map();
    for (const f of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', '.brouillons', 'moteur', 'sauvegardes', 'archives']) })) {
      // La médiathèque range ses propres fichiers (noms, doublons, dossiers) : le check n'y lit que les fiches.
      if (/^02_partage\/mediatheque\/[^/]+\/./.test(f.rel) && !/^02_partage\/mediatheque\/[^/]+\/studio(\/|$)/.test(f.rel) && path.basename(f.rel) !== 'catalogue.jsonl') continue;
      const nom = path.basename(f.rel);
      if (/[^\x00-\x7F]|\s/.test(nom) && !f.rel.includes('/productions/') && !f.rel.includes('/travail/') && !f.rel.startsWith('04_espace-de-travail/boite-de-reception/')) {
        noter('vert', 'rangement', 'Nom avec accent ou espace', f.rel, `Renommer en « ${slug(nom.replace(/\.[^.]+$/, ''))}${path.extname(nom)} ».`);
      }
      if (f.dossier) {
        if (!fs.readdirSync(f.abs).length) noter('vert', 'rangement', 'Dossier vide', f.rel, 'Le retirer (un dossier se crée avec son premier fichier).');
        continue;
      }
      const taille = fs.statSync(f.abs).size;
      if (taille > 200 && taille < 5 * 1024 * 1024 && !/(^|\/)(_index|memoire|decisions|exemples|contexte)\.md$/.test(f.rel)) {
        const h = crypto.createHash('sha1').update(fs.readFileSync(f.abs)).digest('hex');
        if (empreintes.has(h)) noter('orange', 'doublons', `Fichier en double : identique à ${empreintes.get(h)}`, f.rel, 'Garder un seul exemplaire et faire un lien.');
        else empreintes.set(h, f.rel);
      }
      if (f.rel.endsWith('.md')) {
        const texte = lire(f.abs).replace(/```[\s\S]*?```/g, '');
        for (const m of texte.matchAll(/\]\((?!https?:|mailto:|#|tel:)([^)\s]+?)(?:#[^)]*)?\)/g)) {
          const cible = decodeURIComponent(m[1]);
          if (cible.includes('<') || cible.includes('…')) continue;
          const abs = cible.startsWith('/') ? path.join(brain, cible) : path.resolve(path.dirname(f.abs), cible);
          if (!existe(abs)) noter('orange', 'liens', `Lien cassé vers « ${cible} »`, f.rel, 'Corriger le chemin ou retirer le lien.');
        }
      }
    }
    for (const d of indexManquants(brain)) noter('vert', 'index', 'Dossier sans `_index.md`', d, 'Lancer « index ».');

    // 9. Mémoire : hypothèses dont la date de révision est passée.
    for (const f of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', 'moteur', 'archives']) })) {
      if (f.dossier || path.basename(f.rel) !== 'memoire.md') continue;
      for (const m of lire(f.abs).matchAll(/^- (\d{4}-\d{2}-\d{2}) \[hypothese\].*?revoir: (\d{4}-\d{2}-\d{2})/gm)) {
        if (m[2] < dateLocale()) noter('vert', 'memoire', `Hypothèse à revoir depuis le ${m[2]}`, f.rel, 'La confirmer avec le dirigeant ou la barrer.');
      }
    }
  }

  // 10. Santé du système.
  const outils = (JSON.parse(existe(path.join(brain, '00_systeme/outils/outils.json')) ? lire(path.join(brain, '00_systeme/outils/outils.json')) : '{"outils":[]}').outils || []);
  for (const o of outils) {
    if (o.etat === 'expire') noter('orange', 'outils', `La connexion à ${o.nom} a expiré`, '00_systeme/outils/README.md', 'Relancer la connexion avec « connecter-outil ».');
    if (o.etat === 'a-finir') noter('vert', 'outils', `${o.nom} reste à finir à la main`, '00_systeme/outils/a-finir.md', 'Suivre le pas-à-pas.');
  }
  // Les actions dont on ne sait pas si elles sont parties : à vérifier par la personne, jamais à relancer.
  try {
    const incertaines = lireActions(brain, { jours: 30 }).filter((x) => x.statut === 'incertain');
    if (incertaines.length) noter('orange', 'actions', `${incertaines.length} action(s) au résultat incertain${incertaines[0].cible ? ` (dont une vers ${incertaines[0].cible})` : ''}`, '04_espace-de-travail/actions.jsonl', 'Vérifier dans l\'outil si elles sont parties, puis le noter : skill « journal-des-actions ».');
  } catch { /* journal illisible : le check des fichiers le signalera */ }
  if (e.planification && e.tic) {
    const jours = Math.floor((Date.now() - new Date(e.tic).getTime()) / 86400000);
    if (jours >= 3) noter('orange', 'routines', `Les routines n'ont pas tourné depuis ${jours} jours`, '00_systeme/routines', 'Vérifier que l\'ordinateur a été allumé, puis rebrancher les routines : « routines planifier --installer ».');
  }
  // Le lancement automatique de l'interface : demandé par la personne, il doit toujours être connu du système.
  if (e.demarrage && !process.env.BRAIN_OS_VPS) {
    try {
      const d = etatDemarrage(brain);
      if (!d.actif) noter('orange', 'interface', `L'interface ne se lance plus toute seule à l'ouverture de session. ${d.probleme || ''}`.trim(), '', 'Le remettre : « demarrage installer ». Ou y renoncer : « demarrage retirer ».');
    } catch { /* le système n'a pas répondu : on ne conclut rien */ }
  }
  for (const [nom, r] of Object.entries(e.routines || {})) {
    if (r.dernier_statut === 'echec') noter('orange', 'routines', `La routine « ${nom} » a échoué à sa dernière exécution`, `00_systeme/routines/${nom}.md`, 'Relancer la routine et lire son erreur.');
  }
  const g = spawnSync('git', ['status', '--porcelain'], { cwd: brain, encoding: 'utf8' });
  if (g.status === 0 && g.stdout.trim() && e.synchronisation && jours(e.synchronisation.date) > 7) {
    noter('vert', 'sauvegarde', 'Des changements attendent d\'être envoyés sur GitHub depuis plus de 7 jours', '', 'Lancer « synchroniser ».');
  }

  const total = { rouge: 0, orange: 0, vert: 0 };
  for (const k of constats) total[k.gravite] += 1;
  const score = Math.max(0, 100 - total.rouge * POIDS.rouge - total.orange * POIDS.orange - total.vert * POIDS.vert);
  constats.sort((a, b) => POIDS[b.gravite] - POIDS[a.gravite]);
  e.check = { date: new Date().toISOString(), score, ...total, rapide };
  sauverEtat(brain, e);
  return { score, total, constats, rapide, version: versionMoteur(path.join(brain, '00_systeme/moteur')) };
}

export function rapportCheck(r) {
  const icone = { rouge: '🔴', orange: '🟠', vert: '🟢' };
  if (!r.constats.length) return `✅ Ton Brain est en pleine forme. Score de santé : ${r.score}/100.\n`;
  let t = `# Check du Brain — score de santé : ${r.score}/100\n\n🔴 ${r.total.rouge} à corriger · 🟠 ${r.total.orange} à vérifier · 🟢 ${r.total.vert} suggestion(s)\n\n`;
  for (const k of r.constats) t += `- ${icone[k.gravite]} **${k.categorie}** — ${k.message}${k.chemin ? ` (\`${k.chemin}\`)` : ''}${k.correction ? `\n  → ${k.correction}` : ''}\n`;
  return t;
}
