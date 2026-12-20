// Brain OS — la bibliothèque des compétences : tous les skills de l'assistant, rangés par rayon, avec leur état.
// D'où vient la liste :
// - les skills des plugins : `competences.json`, livré avec le moteur (fabriqué par scripts/catalogue.mjs depuis le dépôt).
//   Le texte complet d'un skill vit dans Claude Code (le dossier du plugin installé) : il n'est lu que pour la fiche,
//   et à défaut dans la copie du dépôt gardée sur l'ordinateur (le kit). Un plugin pas installé est montré « disponible ».
// - les skills créés pour ce Brain (`03_skills/`, et ceux réservés à un agent) ; leur rayon vient de leur en-tête
//   (`categorie:`, `type:`) s'il y est, sinon ils sont « à ranger ».
// - les process (`03_skills/process/`) : les missions dessinées dans l'interface.
// Lecture seule : cette bibliothèque montre et explique ; elle n'installe et ne retire rien.
import path from 'node:path';
import { DOSSIER_MOTEUR, comparerVersions, enTete, erreur, existe, lire, lireJson, versionMoteur } from './base.mjs';
import { MARKETPLACE, catalogue, dossierKit, moteurDuKit, pluginsInstalles } from './kit.mjs';
import { listerSkillsPerso } from './registre.mjs';
import { DOSSIER_PROCESS, listerProcess } from './process.mjs';

const NOM = /^[a-z0-9][a-z0-9-]{0,63}$/;
const TAILLE_FICHE = 20000;

// Le fichier du kit s'il est plus récent que celui de ce moteur (comme le catalogue des packs).
export function donneesBibliotheque() {
  const ici = lireJson(path.join(DOSSIER_MOTEUR, 'competences.json'), null);
  const f = path.join(moteurDuKit(), 'competences.json');
  const kit = existe(f) && comparerVersions(versionMoteur(moteurDuKit()), versionMoteur(DOSSIER_MOTEUR)) > 0 ? lireJson(f, null) : null;
  const d = kit && Array.isArray(kit.competences) ? kit : ici;
  return d && Array.isArray(d.competences) ? d : { categories: [], types: [], competences: [] };
}

const lisible = (nom) => { const t = String(nom).replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
// La phrase d'essai : la première phrase complète citée (sans « … » au bout), sinon la première.
export const phraseEssai = (quand) => { const l = [...String(quand).matchAll(/«\s*([^»]+?)\s*»/g)].map((m) => m[1]); return l.find((p) => !/[…:]$/.test(p) && !/^\W+$/u.test(p.replace(/…/g, ''))) || l[0] || ''; };
function decouper(description) {
  const d = String(description || '').replace(/\s+/g, ' ').trim();
  const i = d.search(/\s+À utiliser/);
  const quand = i < 0 ? '' : d.slice(i).trim();
  return { resume: (i < 0 ? d : d.slice(0, i)).trim().replace(/\s*[—-]\s*$/, ''), quand, essayer: phraseEssai(quand) };
}

export function bibliotheque(brain) {
  const d = donneesBibliotheque();
  const installes = pluginsInstalles();
  const ids = { categories: new Set(d.categories.map((c) => c.id)), types: new Set(d.types.map((t) => t.id)) };
  const packs = [{ id: 'essentiel', titre: 'Essentiel (le socle)' }, ...catalogue().map((p) => ({ id: p.id, titre: `Pack ${p.titre}` }))];
  const titrePack = (id) => (packs.find((p) => p.id === id) || { titre: id }).titre;
  const competences = d.competences.map((c) => ({
    ...c, origine: c.pack, origine_titre: titrePack(c.pack),
    installe: installes ? Boolean(installes[c.plugin]) : null,
    commande: c.plugin === 'brain' ? '' : `claude plugin install ${c.plugin}@${MARKETPLACE}`,
  }));
  // Les skills créés pour ce Brain : toujours là, puisqu'ils vivent dans le Brain.
  for (const s of listerSkillsPerso(brain)) {
    const f = enTete(lire(path.join(brain, s.chemin, 'SKILL.md'))).donnees;
    competences.push({ nom: s.nom, titre: lisible(s.nom), plugin: '', pack: 'perso', ...decouper(s.description),
      categorie: ids.categories.has(f.categorie) ? f.categorie : 'a-ranger', type: ids.types.has(f.type) ? f.type : '',
      origine: 'perso', origine_titre: s.agent ? `Créée pour ce Brain · agent ${s.agent}` : 'Créée pour ce Brain', installe: true, commande: '', chemin: s.chemin });
  }
  for (const p of listerProcess(brain)) {
    competences.push({ nom: p.id, titre: p.nom, plugin: '', pack: 'perso', resume: p.but || `Mission en ${p.etapes} étapes.`, quand: '', essayer: p.declencheur || `lance la mission ${p.nom}`,
      categorie: 'missions', type: 'process', origine: 'perso', origine_titre: 'Tes missions', installe: true, commande: '', chemin: `${DOSSIER_PROCESS}/${p.id}`, mission: { etapes: p.etapes, skills: p.skills, total: p.total } });
  }
  const categories = [
    ...(competences.some((c) => c.categorie === 'missions') ? [{ id: 'missions', titre: 'Tes missions', aide: 'Les process que tu as dessinés : plusieurs compétences qui s\'enchaînent.' }] : []),
    ...d.categories,
    ...(competences.some((c) => c.categorie === 'a-ranger') ? [{ id: 'a-ranger', titre: 'À ranger', aide: 'Créées pour ce Brain, sans rayon : ajoute « categorie: » dans leur en-tête.' }] : []),
  ];
  const origines = [...packs, ...(competences.some((c) => c.origine === 'perso') ? [{ id: 'perso', titre: 'Créées pour ce Brain' }] : [])];
  return { etat_connu: Boolean(installes), categories, types: d.types, origines, competences };
}

/** La fiche d'une compétence : sa ligne de la bibliothèque, et le texte de son skill quand on peut le lire. */
export function ficheCompetence(brain, nom) {
  if (typeof nom !== 'string' || !NOM.test(nom)) erreur('Compétence inconnue.');
  const b = bibliotheque(brain);
  const c = b.competences.find((x) => x.nom === nom);
  if (!c) erreur('Compétence inconnue.');
  const essais = [];
  if (c.chemin) essais.push(['brain', path.join(brain, c.chemin, 'SKILL.md')]);
  else {
    const installes = pluginsInstalles();
    const ou = installes && installes[c.plugin] && installes[c.plugin].dossier;
    if (ou) essais.push(['installe', path.join(ou, 'skills', nom, 'SKILL.md')]);
    essais.push(['kit', path.join(dossierKit(), 'plugins', c.plugin, 'skills', nom, 'SKILL.md')]);
    // Le moteur lancé depuis le dépôt lui-même (essais, développement).
    essais.push(['depot', path.join(DOSSIER_MOTEUR, '..', '..', c.plugin, 'skills', nom, 'SKILL.md')]);
  }
  for (const [source, f] of essais) {
    if (!existe(f)) continue;
    const corps = enTete(lire(f)).corps.trim();
    return { ...c, source, corps: corps.length > TAILLE_FICHE ? `${corps.slice(0, TAILLE_FICHE)}\n\n…` : corps };
  }
  return { ...c, source: '', corps: '' };
}
