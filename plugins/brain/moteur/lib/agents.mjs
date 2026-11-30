// Brain OS — les agents, leurs missions et leurs exemples réussis.
// Architecture : domaine › casquette › agent › mission.
import fs from 'node:fs';
import path from 'node:path';
import {
  DOSSIER_MODELES, erreur, dateLocale, slug, existe, lire, ecrire, enTete, avecEnTete, modele, remplir,
} from './base.mjs';
import { resoudreDomaine, cheminSensible } from './squelette.mjs';
import { regenererRegistre, trouverAgent, listerAgents } from './registre.mjs';

const MAX_EXEMPLES = 10;

export function creerAgent(brain, o) {
  const nom = slug(o.nom || '');
  if (!o.nom || nom === 'sans-nom') erreur('Il faut un nom d\'agent (--nom), par exemple « veille-pubs ».');
  if (!o.casquette) erreur('Il faut dire dans quelle casquette ranger l\'agent (--casquette).');
  const existant = trouverAgent(brain, nom);
  if (existant) erreur(`Un agent « ${nom} » existe déjà (${existant.chemin}). Améliore-le au lieu d'en créer un double.`);
  // Un agent qui envoie, paie ou supprime ne se crée qu'avec l'accord du dirigeant.
  if (o.agit && !o.accord) {
    erreur('Cet agent peut envoyer, payer ou supprimer : demande d\'abord l\'accord du dirigeant, puis relance la commande avec --accord.');
  }
  const dom = resoudreDomaine(brain, o.domaine);
  const casquette = slug(o.casquette);
  const dossierCasquette = `01_domaines/${dom}/casquettes/${casquette}`;
  if (!existe(path.join(brain, dossierCasquette, 'role.md'))) {
    erreur(`La casquette « ${casquette} » n'existe pas dans ${dom}. Crée-la d'abord (commande « casquette creer »).`);
  }
  const base = `${dossierCasquette}/agents/${nom}`;
  const date = dateLocale();
  const source = o.modele && existe(path.join(DOSSIER_MODELES, 'agents', `${o.modele}.md`)) ? `agents/${o.modele}.md` : 'agent/agent.md';
  const v = {
    date, nom, domaine: dom, casquette,
    role: o.role || 'À remplir',
    declencheurs: o.declencheurs || '',
    statut: o.temporaire ? 'temporaire' : 'permanent',
    outils: o.outils || 'lecture et écriture dans le Brain',
    budget: o.budget || '0.50',
    agit: o.agit ? 'oui (avec validation du dirigeant à chaque fois)' : 'non',
    chemin: base,
  };
  const cree = [];
  const poser = (f, t) => { if (ecrire(path.join(brain, f), t)) cree.push(f); };
  let ficheAgent = remplir(modele(source), v);
  // Un modèle garde ses propres valeurs par défaut, mais ce que la commande précise l'emporte.
  const e = enTete(ficheAgent);
  if (o.role) e.donnees.role = o.role;
  if (o.declencheurs) e.donnees.declencheurs = `[${o.declencheurs}]`;
  e.donnees.statut = v.statut;
  ficheAgent = avecEnTete(e.donnees, e.corps);
  poser(`${base}/agent.md`, ficheAgent);
  poser(`${base}/contexte.md`, remplir(modele('agent/contexte.md'), v));
  poser(`${base}/memoire.md`, remplir(modele('agent/memoire.md'), v));
  poser(`${base}/exemples.md`, remplir(modele('agent/exemples.md'), v));
  // La version que Claude Code sait lancer : un simple renvoi vers la fiche (un fait, un seul endroit).
  const role = enTete(ficheAgent).donnees.role || v.role;
  const decl = enTete(ficheAgent).donnees.declencheurs;
  const declTexte = Array.isArray(decl) ? decl.join(', ') : (decl || '');
  if (!cheminSensible(base) || o.exposer) {
    poser(`.claude/agents/${nom}.md`, `---\nname: ${nom}\ndescription: ${String(role).replace(/\r?\n/g, ' ')}${declTexte ? ` Déclencheurs : ${declTexte}.` : ''}\n---\n\n`
      + `Tu es l'agent « ${nom} » de ce Brain (casquette ${casquette}, domaine ${dom}).\n\n`
      + `Avant tout travail, lis dans cet ordre, depuis la racine du Brain :\n`
      + `1. \`${base}/agent.md\` : ton rôle, tes limites, tes outils, ton format de sortie.\n`
      + `2. \`${base}/contexte.md\` : ouvre seulement les liens utiles à la mission.\n`
      + `3. \`${base}/memoire.md\` : ce qui marche, ce qu'il faut éviter.\n`
      + `4. \`${base}/exemples.md\` : relis la mission réussie la plus proche de la demande.\n\n`
      + `Range ton travail dans une mission : \`node 00_systeme/moteur/brain.mjs mission creer --agent ${nom} --titre "…"\`, puis écris dans son dossier \`travail/\`.\n`
      + 'Tu ne publies, n\'envoies, ne paies et ne supprimes rien sans l\'accord du dirigeant.\n');
  }
  regenererRegistre(brain);
  return { nom, chemin: base, cree, statut: v.statut, modele: source };
}

function exigerAgent(brain, nom) {
  const a = trouverAgent(brain, slug(nom || ''));
  if (!a) erreur(`Agent introuvable : ${nom}. Agents existants : ${listerAgents(brain).map((x) => x.nom).join(', ') || 'aucun'}`);
  return a;
}

export function creerMission(brain, o) {
  if (!o.titre) erreur('Il faut un titre de mission (--titre).');
  const agent = exigerAgent(brain, o.agent);
  const date = dateLocale();
  let dossier = `${agent.chemin}/missions/${date}-${slug(o.titre)}`;
  for (let i = 2; existe(path.join(brain, dossier)); i++) dossier = `${agent.chemin}/missions/${date}-${slug(o.titre)}-${i}`;
  const avec = o.avec ? String(o.avec).split(',').map((x) => slug(x)).filter(Boolean) : [];
  for (const a of avec) exigerAgent(brain, a);
  ecrire(path.join(brain, dossier, 'mission.md'), remplir(modele('mission/mission.md'), {
    date, titre: o.titre, agent: agent.nom, avec: avec.join(', '), demande: o.demande || 'À remplir : la demande du dirigeant, dans ses mots.',
    livrable: o.livrable || 'À remplir',
  }));
  const suivi = path.join(brain, '04_espace-de-travail/missions-en-cours.md');
  const entete = '# Missions en cours\n\nUne ligne par mission ouverte. Le moteur ajoute et retire les lignes.\n\n';
  const ligne = `- ${date} · **${o.titre}** · agent ${agent.nom}${avec.length ? ` (avec ${avec.join(', ')})` : ''} · \`${dossier}\`\n`;
  ecrire(suivi, (existe(suivi) ? lire(suivi) : entete) + ligne, { ecraser: true });
  return { mission: dossier, agent: agent.nom, avec };
}

function resoudreMission(brain, m) {
  if (!m) erreur('Il faut indiquer la mission (--mission), par son chemin ou son nom de dossier.');
  const direct = String(m).replace(/\\/g, '/').replace(/\/mission\.md$/, '').replace(/\/$/, '');
  if (existe(path.join(brain, direct, 'mission.md'))) return direct;
  for (const a of listerAgents(brain)) {
    const candidat = `${a.chemin}/missions/${direct}`;
    if (existe(path.join(brain, candidat, 'mission.md'))) return candidat;
  }
  erreur(`Mission introuvable : ${m}`);
}

export function terminerMission(brain, o) {
  const dossier = resoudreMission(brain, o.mission);
  const f = path.join(brain, dossier, 'mission.md');
  const { donnees, corps } = enTete(lire(f));
  donnees.statut = o.abandonnee ? 'abandonnee' : 'terminee';
  donnees.terminee = dateLocale();
  if (o.cout) donnees.cout = o.cout;
  ecrire(f, avecEnTete(donnees, corps + (o.resultat ? `\n## Résultat\n${o.resultat}\n` : '')), { ecraser: true });
  const suivi = path.join(brain, '04_espace-de-travail/missions-en-cours.md');
  if (existe(suivi)) ecrire(suivi, lire(suivi).split(/\r?\n/).filter((l) => !l.includes(`\`${dossier}\``)).join('\n'), { ecraser: true });
  const agent = trouverAgent(brain, donnees.agent);
  return { mission: dossier, statut: donnees.statut, agent_temporaire: agent ? agent.statut === 'temporaire' : false };
}

export function garderExemple(brain, o) {
  const dossier = resoudreMission(brain, o.mission);
  const { donnees } = enTete(lire(path.join(brain, dossier, 'mission.md')));
  const agent = exigerAgent(brain, donnees.agent);
  const fichier = `${dossier}/exemple-reussi.md`;
  const deja = existe(path.join(brain, fichier));
  if (!deja) {
    ecrire(path.join(brain, fichier), remplir(modele('mission/exemple-reussi.md'), {
      date: dateLocale(), titre: donnees.titre || path.basename(dossier), agent: agent.nom,
      pourquoi: o.pourquoi || 'À remplir : pourquoi ce résultat plaît, dans les mots du dirigeant.',
    }));
  }
  // L'agent ne garde qu'un lien : l'exemple n'existe qu'une fois, dans sa mission.
  const liste = path.join(brain, agent.chemin, 'exemples.md');
  let texte = existe(liste) ? lire(liste) : remplir(modele('agent/exemples.md'), { nom: agent.nom });
  const relatif = path.posix.relative(agent.chemin, fichier);
  if (!texte.includes(`(${relatif})`)) {
    const ligne = `- [${dateLocale()} · ${donnees.titre || path.basename(dossier)}](${relatif})${o.pourquoi ? ` — ${String(o.pourquoi).replace(/\r?\n/g, ' ')}` : ''}`;
    texte = /^## Mes missions réussies\s*$/m.test(texte)
      ? texte.replace(/^## Mes missions réussies\s*$/m, (t) => `${t}\n${ligne}`)
      : `${texte.trimEnd()}\n\n## Mes missions réussies\n${ligne}\n`;
    ecrire(liste, texte, { ecraser: true });
  }
  const liens = (texte.match(/^- \[/gm) || []);
  const anciens = liens.length > MAX_EXEMPLES
    ? texte.split(/\r?\n/).filter((l) => l.startsWith('- [')).slice(MAX_EXEMPLES)
    : [];
  regenererRegistre(brain);
  return { exemple: fichier, agent: agent.nom, total: liens.length, maximum: MAX_EXEMPLES, a_retirer: anciens };
}

export function archiverAgent(brain, o) {
  const agent = exigerAgent(brain, o.nom);
  const cible = `archives/agents/${dateLocale()}-${agent.nom}`;
  fs.mkdirSync(path.join(brain, 'archives/agents'), { recursive: true });
  fs.renameSync(path.join(brain, agent.chemin), path.join(brain, cible));
  const lanceur = path.join(brain, '.claude/agents', `${agent.nom}.md`);
  if (existe(lanceur)) fs.rmSync(lanceur);
  regenererRegistre(brain);
  return { nom: agent.nom, archive: cible };
}

export function modelesAgents() {
  const d = path.join(DOSSIER_MODELES, 'agents');
  return fs.readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => {
    const e = enTete(lire(path.join(d, f))).donnees;
    return { id: f.replace(/\.md$/, ''), role: e.role || '', casquette_conseillee: e.casquette_conseillee || '' };
  });
}
