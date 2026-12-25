// Brain OS — le registre (05_registre) et les index de dossier (_index.md).
// Le registre est la carte du Brain : l'assistant lit un seul fichier au lieu de fouiller les dossiers.
import fs from 'node:fs';
import path from 'node:path';
import { ecrireCartes } from './cartes.mjs';
import { config, dateLocale, ecrire, enTete, existe, lire, lireJson, parcourir, versionMoteur } from './base.mjs';

function dossiers(d) {
  try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort(); }
  catch { return []; }
}
function fiche(f) { return existe(f) ? enTete(lire(f)).donnees : null; }
function texte(v) { return Array.isArray(v) ? v.join(', ') : (v || ''); }

export function listerDomaines(brain) {
  return dossiers(path.join(brain, '01_domaines')).map((d) => {
    const f = fiche(path.join(brain, '01_domaines', d, 'domaine.md')) || {};
    return { dossier: d, nom: f.nom || d, type: f.type_domaine || (d.startsWith('entreprise-') ? 'entreprise' : 'vie'), niveau: f.niveau || '', resume: f.resume || '', chemin: `01_domaines/${d}` };
  });
}
export function listerCasquettes(brain) {
  const liste = [];
  for (const d of listerDomaines(brain)) {
    for (const c of dossiers(path.join(brain, d.chemin, 'casquettes'))) {
      const f = fiche(path.join(brain, d.chemin, 'casquettes', c, 'role.md')) || {};
      liste.push({ id: c, nom: f.nom || c, resume: f.resume || '', domaine: d.dossier, domaineNom: d.nom, chemin: `${d.chemin}/casquettes/${c}` });
    }
  }
  return liste;
}
export function listerAgents(brain) {
  const liste = [];
  for (const c of listerCasquettes(brain)) {
    for (const a of dossiers(path.join(brain, c.chemin, 'agents'))) {
      const f = fiche(path.join(brain, c.chemin, 'agents', a, 'agent.md'));
      if (!f) continue;
      const exemples = existe(path.join(brain, c.chemin, 'agents', a, 'exemples.md'))
        ? (lire(path.join(brain, c.chemin, 'agents', a, 'exemples.md')).match(/^- \[/gm) || []).length : 0;
      liste.push({
        nom: a, role: f.role || '', declencheurs: texte(f.declencheurs), statut: f.statut || 'permanent',
        domaine: c.domaine, domaineNom: c.domaineNom, casquette: c.id, exemples,
        missions: dossiers(path.join(brain, c.chemin, 'agents', a, 'missions')).length,
        chemin: `${c.chemin}/agents/${a}`,
      });
    }
  }
  return liste;
}
export function trouverAgent(brain, nom) {
  return listerAgents(brain).find((a) => a.nom === nom) || null;
}
export function listerProjets(brain) {
  const liste = [];
  for (const d of listerDomaines(brain)) {
    for (const p of dossiers(path.join(brain, d.chemin, 'projets'))) {
      const f = fiche(path.join(brain, d.chemin, 'projets', p, 'projet.md')) || {};
      liste.push({ id: p, nom: f.nom || p, statut: f.statut || 'actif', echeance: f.echeance || '', domaine: d.dossier, domaineNom: d.nom, chemin: `${d.chemin}/projets/${p}` });
    }
  }
  return liste;
}
export function listerSkillsPerso(brain) {
  const liste = [];
  for (const s of dossiers(path.join(brain, '03_skills'))) {
    const f = fiche(path.join(brain, '03_skills', s, 'SKILL.md'));
    if (f) liste.push({ nom: s, description: f.description || '', chemin: `03_skills/${s}` });
  }
  for (const a of listerAgents(brain)) {
    for (const s of dossiers(path.join(brain, a.chemin, 'skills'))) {
      const f = fiche(path.join(brain, a.chemin, 'skills', s, 'SKILL.md'));
      if (f) liste.push({ nom: s, description: f.description || '', chemin: `${a.chemin}/skills/${s}`, agent: a.nom });
    }
  }
  return liste;
}
export function listerOutils(brain) {
  return (lireJson(path.join(brain, '00_systeme/outils/outils.json'), { outils: [] }).outils || []);
}

const ENTETE = (titre) => `---\ntype: registre\nmaj: ${dateLocale()}\n---\n\n# ${titre}\n\nPage écrite par le moteur (\`registre\`). Ne la modifie pas à la main : elle est refaite à chaque changement.\n\n`;
function tableau(colonnes, lignes) {
  if (!lignes.length) return '_Rien pour l\'instant._\n';
  const propre = (x) => String(x ?? '').replace(/\|/g, '/').replace(/\r?\n/g, ' ');
  return `| ${colonnes.join(' | ')} |\n| ${colonnes.map(() => '---').join(' | ')} |\n` + lignes.map((l) => `| ${l.map(propre).join(' | ')} |`).join('\n') + '\n';
}

export function regenererRegistre(brain) {
  const c = config(brain);
  const domaines = listerDomaines(brain);
  const casquettes = listerCasquettes(brain);
  const agents = listerAgents(brain);
  const projets = listerProjets(brain);
  const skills = listerSkillsPerso(brain);
  const outils = listerOutils(brain);
  const R = (f, t) => ecrire(path.join(brain, '05_registre', f), t, { ecraser: true });

  R('domaines.md', ENTETE('Registre des domaines') + tableau(['Domaine', 'Type', 'Niveau', 'En une ligne', 'Chemin'],
    domaines.map((d) => [d.nom, d.type, d.niveau, d.resume, d.chemin]))
    + '\n## Projets\n\n' + tableau(['Projet', 'Domaine', 'Statut', 'Échéance', 'Chemin'], projets.map((p) => [p.nom, p.domaineNom, p.statut, p.echeance, p.chemin])));
  R('casquettes.md', ENTETE('Registre des casquettes') + tableau(['Casquette', 'Domaine', 'Fait quoi', 'Chemin'],
    casquettes.map((x) => [x.nom, x.domaineNom, x.resume, x.chemin])));
  const parAgent = (liste) => tableau(['Agent', 'Domaine › casquette', 'Fait quoi', 'Mots-déclencheurs', 'Statut', 'Chemin'],
    liste.map((a) => [a.nom, `${a.domaineNom} › ${a.casquette}`, a.role, a.declencheurs, a.statut, a.chemin]));
  if (agents.length > 50) {
    // Au-delà de 50 agents : un sommaire court, puis un registre par domaine.
    let sommaire = ENTETE('Registre des agents') + 'Plus de 50 agents : ouvre seulement le registre du domaine concerné.\n\n';
    for (const d of domaines) {
      const liste = agents.filter((a) => a.domaine === d.dossier);
      if (!liste.length) continue;
      R(`agents-${d.dossier}.md`, ENTETE(`Agents : ${d.nom}`) + parAgent(liste));
      sommaire += `- ${d.nom} : ${liste.length} agents → \`05_registre/agents-${d.dossier}.md\`\n`;
    }
    R('agents.md', sommaire);
  } else {
    R('agents.md', ENTETE('Registre des agents')
      + 'Pour trouver le bon agent : lis cette page, choisis la ligne dont les mots-déclencheurs correspondent à la demande, puis ouvre seulement son `agent.md`.\n\n' + parAgent(agents));
  }
  R('skills.md', ENTETE('Registre des skills perso')
    + 'Les skills de Brain OS arrivent avec les plugins. Ici ne figurent que les skills créés pour ce Brain.\n\n'
    + tableau(['Skill', 'Sert à', 'Réservé à l\'agent', 'Chemin'], skills.map((s) => [s.nom, s.description, s.agent || '', s.chemin])));
  R('outils.md', ENTETE('Registre des outils')
    + tableau(['Outil', 'État', 'Skill ou commande', 'Sert à', 'Exemples de demandes'],
      outils.map((o) => [o.nom, o.etat || '', o.skill || o.cli || '', o.sert_a || '', (o.exemples || []).join(' · ')])));

  // La fiche d'identité du Brain.
  const lignes = [
    `---\ntype: brain\nmaj: ${dateLocale()}\n---\n`,
    `# Le Brain de ${c.prenom || '…'}\n`,
    'Page écrite par le moteur. C\'est la fiche d\'identité du Brain : ce qu\'il contient, en un coup d\'œil.\n',
    `- Assistant : **${c.assistant || 'Jarvis'}**`,
    `- Version du moteur : ${versionMoteur(path.join(brain, '00_systeme/moteur'))}`,
    `- Packs actifs : ${(c.packs || []).join(', ') || 'essentiel'}`,
    `- Domaine par défaut : ${c.domaine_par_defaut || 'aucun'}`,
    `- Domaines : ${domaines.length} · Casquettes : ${casquettes.length} · Agents : ${agents.length} · Projets : ${projets.length} · Outils connectés : ${outils.filter((o) => o.etat === 'connecte').length}`,
    '',
    '## Domaines',
    ...domaines.map((d) => `- **${d.nom}** (\`${d.chemin}\`) : ${d.resume || 'à remplir'}`),
    '',
  ];
  ecrire(path.join(brain, '00_systeme/brain.md'), lignes.join('\n'), { ecraser: true });
  // Les cartes d'agent (format A2A), pour qu'un autre agent sache qui fait quoi.
  const cartes = ecrireCartes(brain, agents);
  return { cartes, domaines: domaines.length, casquettes: casquettes.length, agents: agents.length, projets: projets.length, skills: skills.length, outils: outils.length };
}

// --- Index de dossier ---------------------------------------------------------------------

const ROLES = [
  [/^00_systeme$/, 'Les règles de l\'assistant, le profil du dirigeant, les routines, les outils et le moteur.', 'ce qui fait fonctionner le Brain', 'les faits d\'une entreprise (→ `01_domaines/`)'],
  [/^00_systeme\/moi$/, 'Le profil du dirigeant : qui il est, sa vision, ses compétences, sa voix, sa mémoire.', 'une fiche par sujet', 'les faits d\'une entreprise (→ son domaine)'],
  [/^00_systeme\/moi\/ma-voix$/, 'La façon d\'écrire et de parler du dirigeant.', '`ecriture.md`, et `voix-off/` s\'il a donné son accord', 'des brouillons de contenu'],
  [/^00_systeme\/moi\/retrospectives$/, 'Les rétrospectives du dirigeant, une par période.', 'un fichier par période', 'le journal des sessions (→ `04_espace-de-travail/journal/`)'],
  [/^00_systeme\/routines$/, 'Ce que l\'assistant fait tout seul, à heure fixe. Une routine = un fichier.', 'une routine par fichier', 'des tâches ponctuelles (→ `a-faire`)'],
  [/^00_systeme\/outils$/, 'Les outils connectés, leur état et ce qu\'il reste à finir à la main.', '`outils.json`, `README.md`, `a-finir.md`', 'des clés ou des mots de passe (jamais dans le Brain)'],
  [/^01_domaines$/, 'Les grands territoires : une entreprise par domaine, plus la vie perso et les finances si le dirigeant y consent.', 'un dossier par domaine', 'ce qui sert à tous les domaines (→ `02_partage/`)'],
  [/^01_domaines\/[^/]+\/departements$/, 'Les faits de l\'entreprise, rangés par département. C\'est la source de vérité.', 'un dossier par département', 'des livrables (→ `productions/` du projet)'],
  [/^01_domaines\/[^/]+\/casquettes$/, 'Les rôles durables de ce domaine. Chaque casquette a ses agents.', 'un dossier par casquette, avec `role.md`', 'des faits d\'entreprise (→ `departements/`)'],
  [/^01_domaines\/[^/]+\/casquettes\/[^/]+\/agents$/, 'Les agents de cette casquette : ceux qui exécutent les missions.', 'un dossier par agent', 'des agents d\'une autre casquette'],
  [/^01_domaines\/[^/]+\/projets$/, 'Les objectifs avec une fin. Un dossier par projet.', '`projet.md`, `feuille-de-route.md`, `memoire.md`, `decisions.md`, `productions/`', 'les faits durables (→ `departements/`)'],
  [/^01_domaines\/[^/]+\/charte$/, 'La charte graphique de ce domaine.', 'couleurs, typographies, logos, composants', 'les visuels produits (→ `productions/` du projet)'],
  [/^02_partage$/, 'Ce qui sert à tous les domaines.', 'connaissances, références, réseau, données, médiathèque, automatisations, applis, écosystème', 'ce qui ne concerne qu\'un seul domaine'],
  [/^02_partage\/donnees$/, 'Les tableaux du Brain : idées, contenus, tâches, clients, exécutions. Un fichier `.jsonl` par tableau.', 'une ligne par élément, écrite par le moteur', 'des notes libres (→ `connaissances/`)'],
  [/^02_partage\/reseau$/, 'Les personnes et les organisations qui comptent. Une fiche chacune.', '`personnes/` et `organisations/`', 'des données sensibles sur les personnes'],
  [/^02_partage\/connaissances$/, 'Les connaissances valables pour tous les domaines.', 'notes, études, méthodes', 'les faits d\'une seule entreprise'],
  [/^02_partage\/mediatheque$/, 'Les images, vidéos, sons et documents, rangés par entreprise (page Médiathèque de l\'interface). Les fichiers restent sur l\'ordinateur ; seules leurs fiches (catalogue.jsonl) vont dans git.', 'un dossier par entreprise, une fiche par média', 'les fichiers lourds dans git ou dans le coffre (ils ont leur copie : brain mediatheque copier)'],
  [/^02_partage\/tunnels-concurrents$/, 'Les tunnels de vente des concurrents (page Tunnels de l\'interface) : un dossier par tunnel, sa fiche et l\'aperçu de ses pages. Les aperçus restent sur l\'ordinateur.', 'un dossier par tunnel, avec `fiche.json`', 'le texte recopié des pages concurrentes'],
  [/^02_partage\/automatisations$/, 'Les workflows réutilisables, dont les exports n8n.', 'un fichier par workflow', 'les routines (→ `00_systeme/routines/`)'],
  [/^02_partage\/applis$/, 'Le registre des applications créées avec un outil de vibe coding.', 'une fiche `app.md` par appli', 'le code des applis'],
  [/^02_partage\/ecosysteme$/, 'L\'écosystème général : les liens entre les entreprises et son historique.', '`general.md` et `historique/`', 'l\'écosystème d\'une seule entreprise (→ son domaine)'],
  [/^03_skills$/, 'Les skills créés pour ce Brain. Ceux de Brain OS arrivent avec les plugins.', 'un dossier par skill, avec `SKILL.md`', 'une copie des skills de Brain OS'],
  [/^04_espace-de-travail$/, 'Le travail en cours : ce qui arrive, ce qui se fait, ce qui s\'est dit.', 'boîte de réception, journal, missions en cours, notifications', 'ce qui doit durer (→ domaines ou partage)'],
  [/^04_espace-de-travail\/boite-de-reception$/, 'Les dépôts bruts du dirigeant, non triés.', 'tout ce qui arrive, tel quel', 'ce qui est déjà trié'],
  [/^04_espace-de-travail\/journal$/, 'Le journal : un fichier par session de travail.', 'un fichier par session', 'les décisions durables seules (elles vont aussi dans `decisions.md`)'],
  [/^05_registre\/cartes$/, 'Les cartes d\'agent au format A2A, écrites par le moteur : ce que chaque agent sait faire, pour les autres agents.', 'un fichier `.json` par agent, rien à la main', 'les agents des parties sensibles'],
  [/^05_registre$/, 'La carte du Brain, écrite par le moteur : domaines, casquettes, agents, skills, outils.', 'rien à la main', 'des notes'],
  [/^archives$/, 'Ce qui est terminé ou mis de côté, toujours récupérable.', 'des dossiers datés', 'du travail en cours'],
];

function racinesAIndexer(brain) {
  const liste = [];
  for (const e of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', '.brouillons', 'moteur', 'missions', '.claude', 'sauvegardes']), profondeurMax: 5 })) {
    if (!e.dossier) continue;
    if (/(^|\/)(travail|executions)(\/|$)/.test(e.rel)) continue;
    if (/^01_domaines\/[^/]+\/casquettes\/[^/]+\/agents\/[^/]+/.test(e.rel)) continue; // un agent se décrit par agent.md
    if (/^01_domaines\/[^/]+\/projets\/[^/]+/.test(e.rel)) continue; // un projet se décrit par projet.md
    if (/^01_domaines\/[^/]+\/casquettes\/[^/]+$/.test(e.rel)) continue; // une casquette se décrit par role.md
    if (/^01_domaines\/[^/]+$/.test(e.rel)) continue; // un domaine se décrit par domaine.md
    if (/^03_skills\/.+/.test(e.rel)) continue;
    if (/^02_partage\/mediatheque\/.+/.test(e.rel)) continue; // les dossiers de médias se décrivent par leur catalogue
    if (/^02_partage\/tunnels-concurrents\/.+/.test(e.rel)) continue; // un tunnel se décrit par sa fiche
    liste.push(e);
  }
  return liste;
}

const DOSSIERS_DE_BASE = ['00_systeme', '00_systeme/moi', '00_systeme/routines', '00_systeme/outils', '01_domaines', '02_partage',
  '02_partage/donnees', '03_skills', '04_espace-de-travail', '04_espace-de-travail/boite-de-reception', '05_registre'];

// Écrit l'index d'un dossier s'il n'existe pas. Rend true s'il a été créé, et dit si son rôle est connu.
export function ecrireIndex(brain, relatif) {
  const f = path.join(brain, relatif, '_index.md');
  if (existe(f)) return { cree: false, connu: true };
  const connu = ROLES.find(([r]) => r.test(relatif));
  const t = `---\ntype: index\nmaj: ${dateLocale()}\n---\n\n# ${relatif.split('/').pop()}\n\n`
    + `- **À quoi sert ce dossier** : ${connu ? connu[1] : 'À préciser.'}\n`
    + `- **On y met** : ${connu ? connu[2] : 'À préciser.'}\n`
    + `- **On n'y met pas** : ${connu ? connu[3] : 'À préciser.'}\n`
    + '- **Fichiers clés** : à compléter au fil de l\'eau.\n';
  ecrire(f, t);
  return { cree: true, connu: Boolean(connu) };
}

export function creerIndex(brain, { base = false } = {}) {
  const crees = [];
  const manquants = [];
  if (base) for (const d of DOSSIERS_DE_BASE) if (ecrireIndex(brain, d).cree) crees.push(`${d}/_index.md`);
  for (const d of racinesAIndexer(brain)) {
    if (existe(path.join(d.abs, '_index.md'))) continue;
    if (!fs.readdirSync(d.abs).length) continue; // les dossiers vides relèvent du check
    const r = ecrireIndex(brain, d.rel);
    if (r.cree) crees.push(`${d.rel}/_index.md`);
    if (!r.connu) manquants.push(d.rel);
  }
  return { crees, a_preciser: manquants };
}

export function indexManquants(brain) {
  return racinesAIndexer(brain).filter((d) => !existe(path.join(d.abs, '_index.md')) && fs.readdirSync(d.abs).length).map((d) => d.rel);
}
