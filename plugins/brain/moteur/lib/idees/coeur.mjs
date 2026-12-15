// Brain OS — Idées : le cœur. La seule porte pour écrire une idée : il vérifie, puis confie l'écriture aux tableaux.
// Les idées vivent dans le tableau « idees » ; les idées de contenu dans « contenus », que Croissance utilise.
// Rien n'est déplacé ni réécrit d'office : une ligne ancienne, sans catégorie, est simplement « à trier ».
import fs from 'node:fs';
import path from 'node:path';
import { erreur, slug } from '../base.mjs';
import { ajouter as ajouterLignes, lireTable, modifier as modifierLigne, retirer as retirerLigne } from '../donnees.mjs';
import { listerDomaines, listerProjets } from '../registre.mjs';
import { A_TRIER, listerCategories, trouverCategorie } from './categories.mjs';

export const STATUTS = {
  idees: ['nouvelle', 'gardee', 'planifiee', 'realisee', 'en-sommeil', 'abandonnee', 'a-trier'],
  contenus: ['idee', 'en-production', 'pret', 'publie', 'abandonnee'],
};
const FINIS = ['realisee', 'abandonnee', 'publie'];
export const PRIORITES = ['haute', 'moyenne', 'basse'];
export const GENRES_DE_LIEN = ['ressemble', 'depend-de', 'contredit', 'nee-de', 'complete'];
export const PROFONDEUR_MAX = 4;
const PLAFOND_AUTOMATIQUE = 20;
// Ce qu'une idée peut porter. Tout autre champ est refusé : une faute de frappe ne crée pas une colonne fantôme.
const CHAMPS_CONNUS = new Set(['titre', 'resume', 'phrase_origine', 'categorie', 'sous_categorie', 'etiquettes', 'statut', 'priorite',
  'domaine', 'projet', 'certitude', 'a_confirmer', 'type', 'prochain_pas', 'source', 'origine', 'reveil', 'parent', 'ordre', 'champs', 'liens',
  'accroche', 'format', 'nature', 'canal', 'offre_liee', 'date_prevue']);

const tableauDe = (id) => (String(id).startsWith('c-') ? 'contenus' : 'idees');
const texte = (v) => (typeof v === 'string' ? v.trim() : '');
const plat = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Toutes les idées des deux tableaux, chacune avec sa catégorie (« à trier » si elle n'en a pas). */
function toutes(brain) {
  return [
    ...lireTable(brain, 'idees').map((l) => ({ ...l, categorie: l.categorie || A_TRIER })),
    ...lireTable(brain, 'contenus').map((l) => ({ ...l, categorie: 'contenu' })),
  ];
}
function journaliser(brain, genre, id, extra = {}) {
  const f = path.join(brain, '04_espace-de-travail', 'idees-evenements.jsonl');
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.appendFileSync(f, JSON.stringify({ quand: new Date().toISOString(), genre, id, canal: process.env.BRAIN_OS_CANAL || (process.env.BRAIN_OS_AUTOMATIQUE ? 'routine' : 'session'), ...extra }) + '\n');
  } catch { /* le journal ne doit jamais empêcher de ranger une idée */ }
}

/** Vérifie ce qu'on veut écrire. `fusion` est l'idée telle qu'elle sera ; `donnees` ce qui change. Rend les données mises au propre. */
function verifier(brain, donnees, fusion, { id = null, existantes, actuelle = null }) {
  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) erreur('Une idée est un objet JSON, par exemple {"titre": "…", "categorie": "projet"}.');
  const inconnus = Object.keys(donnees).filter((k) => !CHAMPS_CONNUS.has(k));
  if (inconnus.length) erreur(`Champ inconnu : ${inconnus.join(', ')}. Ce qui est propre à une catégorie va dans "champs", par exemple {"champs": {"objectif": "…"}}.`);
  const propre = { ...donnees };

  if ('titre' in donnees || !id) {
    propre.titre = texte(donnees.titre);
    if (!propre.titre) erreur('Il manque le titre de l\'idée.');
    if (propre.titre.length > 300) erreur('Le titre est trop long (300 caractères au plus). Mets le détail dans "resume".');
  }
  // La catégorie
  let categorie = null;
  const idCategorie = 'categorie' in donnees ? slug(String(donnees.categorie || A_TRIER)) : (fusion.categorie || A_TRIER);
  if (idCategorie !== A_TRIER) {
    categorie = trouverCategorie(brain, idCategorie);
    if (!categorie) erreur(`Catégorie inconnue : « ${donnees.categorie} ». Les catégories : ${listerCategories(brain, { toutes: true }).map((c) => c.id).join(', ')}.`);
  }
  if ('categorie' in donnees) propre.categorie = idCategorie === A_TRIER ? null : idCategorie;
  const tableau = categorie ? categorie.tableau : 'idees';
  if (id && tableau !== tableauDe(id)) erreur('Une idée de contenu ne se transforme pas encore en une autre sorte d\'idée, ni l\'inverse : crée une nouvelle idée et abandonne l\'ancienne.');

  if (donnees.sous_categorie !== undefined && donnees.sous_categorie !== null && donnees.sous_categorie !== '') {
    if (!categorie) erreur('Choisis d\'abord la catégorie, puis la sous-catégorie.');
    const s = slug(String(donnees.sous_categorie));
    if (!categorie.sous.some((x) => x.id === s)) erreur(`« ${donnees.sous_categorie} » n'est pas une sous-catégorie de ${categorie.nom}. Choix : ${categorie.sous.map((x) => x.id).join(', ')}.`);
    propre.sous_categorie = s;
  } else if ('sous_categorie' in donnees || ('categorie' in donnees && id && fusion.sous_categorie)) propre.sous_categorie = null;

  if (donnees.statut !== undefined) {
    if (!STATUTS[tableau].includes(donnees.statut)) erreur(`Statut inconnu : « ${donnees.statut} ». Choix : ${STATUTS[tableau].join(', ')}.`);
  }
  if (donnees.priorite !== undefined && donnees.priorite !== null && !PRIORITES.includes(donnees.priorite)) erreur(`Priorité inconnue : « ${donnees.priorite} ». Choix : ${PRIORITES.join(', ')}.`);

  // L'entreprise et le projet : ils doivent exister dans le Brain.
  const domaine = 'domaine' in donnees ? texte(donnees.domaine) : texte(fusion.domaine);
  if ('domaine' in donnees && domaine) {
    const domaines = listerDomaines(brain);
    if (!domaines.some((d) => d.dossier === domaine)) erreur(`Aucune entreprise « ${domaine} » dans ce Brain. Celles qui existent : ${domaines.map((d) => d.dossier).join(', ') || 'aucune'}.`);
    propre.domaine = domaine;
  } else if ('domaine' in donnees) propre.domaine = null;
  if (categorie && categorie.entreprise && !domaine && (!id || 'domaine' in donnees)) erreur(`Une idée de la catégorie ${categorie.nom} se rattache toujours à une entreprise : ajoute "domaine".`);
  if (texte(donnees.projet)) {
    const projets = listerProjets(brain).filter((p) => !domaine || p.domaine === domaine);
    if (!projets.some((p) => p.id === texte(donnees.projet))) erreur(`Aucun projet « ${donnees.projet} »${domaine ? ` dans ${domaine}` : ''}. Ceux qui existent : ${projets.map((p) => p.id).join(', ') || 'aucun'}.`);
    propre.projet = texte(donnees.projet);
  } else if ('projet' in donnees) propre.projet = null;

  // Les champs propres à la catégorie
  if (donnees.champs !== undefined && donnees.champs !== null) {
    if (typeof donnees.champs !== 'object' || Array.isArray(donnees.champs)) erreur('"champs" est un objet, par exemple {"objectif": "…"}.');
    if (!categorie) erreur('Choisis d\'abord la catégorie : ses champs en dépendent.');
    const permis = categorie.champs.map((c) => c.id);
    const refuses = Object.keys(donnees.champs).filter((k) => !permis.includes(k));
    if (refuses.length) erreur(`${categorie.nom} n'a pas de champ « ${refuses.join(', ') } ». Ses champs : ${permis.join(', ') || 'aucun pour l\'instant'}.`);
    const gardes = actuelle && actuelle.champs && typeof actuelle.champs === 'object' && !('categorie' in donnees) ? actuelle.champs : {};
    const reunis = { ...gardes, ...donnees.champs };
    for (const k of Object.keys(reunis)) if (reunis[k] === null || reunis[k] === '') delete reunis[k];
    propre.champs = Object.keys(reunis).length ? reunis : null;
  } else if ('champs' in donnees || (actuelle && 'categorie' in donnees && idCategorie !== (actuelle.categorie || A_TRIER) && actuelle.champs)) propre.champs = null; // changer de catégorie retire les champs de l'ancienne
  if (donnees.etiquettes !== undefined && donnees.etiquettes !== null) {
    if (!Array.isArray(donnees.etiquettes)) erreur('"etiquettes" est une liste de mots, par exemple ["jardin", "été"].');
    propre.etiquettes = [...new Set(donnees.etiquettes.map((e) => slug(String(e))).filter((e) => e !== 'sans-nom'))];
  }

  // La sous-idée : son parent existe, et l'arbre ne tourne pas en rond.
  if (donnees.parent !== undefined && donnees.parent !== null && donnees.parent !== '') {
    const parent = existantes.find((x) => x.id === donnees.parent);
    if (!parent) erreur(`Aucune idée ${donnees.parent} : impossible d'y accrocher une sous-idée.`);
    let niveau = 1; let curseur = parent;
    while (curseur) {
      if (id && curseur.id === id) erreur('Une idée ne peut pas être la sous-idée d\'une de ses propres sous-idées.');
      niveau += 1;
      if (niveau > PROFONDEUR_MAX) erreur(`Pas plus de ${PROFONDEUR_MAX} niveaux de sous-idées : au-delà, c'est un projet.`);
      curseur = curseur.parent ? existantes.find((x) => x.id === curseur.parent) : null;
    }
    propre.parent = parent.id;
  } else if ('parent' in donnees) propre.parent = null;

  if (donnees.liens !== undefined && donnees.liens !== null) {
    if (!Array.isArray(donnees.liens)) erreur('"liens" est une liste, par exemple [{"vers": "i-0002", "genre": "ressemble"}].');
    propre.liens = donnees.liens.map((l) => {
      if (!l || !existantes.some((x) => x.id === l.vers) || l.vers === id) erreur(`Lien impossible vers « ${l && l.vers} » : cette idée n'existe pas.`);
      if (!GENRES_DE_LIEN.includes(l.genre)) erreur(`Genre de lien inconnu : « ${l.genre} ». Choix : ${GENRES_DE_LIEN.join(', ')}.`);
      return { vers: l.vers, genre: l.genre };
    });
  }
  return { propre, tableau };
}

/** Range une ou plusieurs idées. Une idée déjà connue n'est pas recopiée : son signal monte. */
export function ajouterIdees(brain, entree, { origine } = {}) {
  const liste = Array.isArray(entree) ? entree : [entree];
  if (!liste.length) erreur('Aucune idée à ranger.');
  if (process.env.BRAIN_OS_AUTOMATIQUE && liste.length > PLAFOND_AUTOMATIQUE) erreur(`Pas plus de ${PLAFOND_AUTOMATIQUE} idées à la fois sans la personne.`);
  const existantes = toutes(brain);
  const parTableau = { idees: [], contenus: [] };
  for (let x of liste) {
    // Une sous-idée suit son parent : même entreprise, même projet, sauf si on dit autre chose.
    const parent = x && x.parent ? existantes.find((p) => p.id === x.parent) : null;
    if (parent) x = { ...(parent.domaine && !('domaine' in x) ? { domaine: parent.domaine } : {}), ...(parent.projet && !('projet' in x) && !('domaine' in x) ? { projet: parent.projet } : {}), ...x };
    const { propre, tableau } = verifier(brain, x, x || {}, { existantes });
    for (const k of Object.keys(propre)) if (propre[k] === null) delete propre[k];
    parTableau[tableau].push({ ...propre, statut: propre.statut || (tableau === 'contenus' ? 'idee' : 'nouvelle'), ...(origine && !propre.origine ? { origine } : {}) });
  }
  const ajoutees = []; const doublons = [];
  for (const [tableau, lignes] of Object.entries(parTableau)) {
    if (!lignes.length) continue;
    const r = ajouterLignes(brain, tableau, lignes);
    ajoutees.push(...r.ajoutees.map((l) => ({ ...l, categorie: tableau === 'contenus' ? 'contenu' : (l.categorie || A_TRIER) })));
    doublons.push(...r.doublons);
  }
  for (const l of ajoutees) journaliser(brain, l.parent ? 'sous-idee' : 'ajout', l.id, { categorie: l.categorie });
  for (const d of doublons) journaliser(brain, 'signal', d.id, { signal: d.signal });
  return { ajoutees, doublons, a_trier: ajoutees.filter((l) => l.categorie === A_TRIER).length };
}

const PLAFOND_CAPTURE = 30;
/** Un texte, plusieurs idées : une idée par ligne. Les puces et les numéros de début de ligne sont retirés. */
export function decouperTexte(texte_) {
  const lignes = String(texte_ || '').split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-*•–—·]+|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
  const vues = new Set();
  return lignes.filter((l) => { const k = plat(l); if (vues.has(k)) return false; vues.add(k); return true; }).map((l) => l.slice(0, 300));
}

/** La capture rapide : chaque ligne du texte devient une idée, à trier sauf si une catégorie est donnée. */
export function capturerIdees(brain, texte_, { categorie, domaine, origine } = {}) {
  const titres = decouperTexte(texte_);
  if (!titres.length) erreur('Écris au moins une idée.');
  if (titres.length > PLAFOND_CAPTURE) erreur(`Pas plus de ${PLAFOND_CAPTURE} idées à la fois : envoie-les en deux fois.`);
  return ajouterIdees(brain, titres.map((titre) => ({ titre, ...(categorie ? { categorie } : {}), ...(domaine ? { domaine } : {}) })), { origine });
}

/** Une idée devient une idée de contenu : elle passe dans le tableau des contenus, rattachée à une entreprise.
 *  L'idée d'origine part dans la corbeille du tableau des idées (rien n'est perdu). */
export function passerEnContenu(brain, id, { domaine } = {}) {
  if (tableauDe(id) !== 'idees') erreur('C\'est déjà une idée de contenu.');
  const existantes = toutes(brain);
  const idee = existantes.find((x) => x.id === id);
  if (!idee) erreur(`Aucune idée ${id}.`);
  if (existantes.some((x) => x.parent === id)) erreur('Cette idée a des sous-idées : range-les d\'abord, ou garde-la dans une autre catégorie.');
  const ou = domaine || idee.domaine;
  if (!ou) erreur('Une idée de contenu se rattache à une entreprise : choisis laquelle.');
  const garde = {};
  for (const k of ['titre', 'resume', 'phrase_origine', 'prochain_pas', 'priorite', 'etiquettes', 'source', 'origine']) if (idee[k] !== undefined && idee[k] !== '') garde[k] = idee[k];
  const r = ajouterIdees(brain, { ...garde, categorie: 'contenu', domaine: ou, ...(idee.projet && ou === idee.domaine ? { projet: idee.projet } : {}) });
  retirerLigne(brain, 'idees', id);
  const contenu = r.ajoutees[0] || r.doublons[0];
  journaliser(brain, 'en-contenu', id, { vers: contenu && contenu.id });
  return { contenu, doublon: !r.ajoutees.length };
}

/** Change une idée : sa catégorie, son entreprise, son statut, ses champs… Mettre un champ à null le retire. */
export function modifierIdee(brain, id, changement) {
  const existantes = toutes(brain);
  const actuelle = existantes.find((x) => x.id === id);
  if (!actuelle) erreur(`Aucune idée ${id}.`);
  if (!changement || typeof changement !== 'object' || !Object.keys(changement).length) erreur('Rien à changer : donne au moins un champ.');
  const { propre, tableau } = verifier(brain, changement, { ...actuelle, ...changement }, { id, existantes, actuelle });
  const ligne = modifierLigne(brain, tableau, id, propre);
  journaliser(brain, 'modification', id, { champs: Object.keys(propre) });
  return { ...ligne, categorie: tableau === 'contenus' ? 'contenu' : (ligne.categorie || A_TRIER) };
}

/** Les idées, filtrées. `q` cherche dans le titre, le résumé et la phrase d'origine. */
export function listerIdees(brain, { categorie, domaine, projet, statut, parent, q, actives = false, racines = false } = {}) {
  const mots = q ? plat(q).split(/[^a-z0-9]+/).filter(Boolean) : [];
  return toutes(brain).filter((l) => {
    if (categorie && l.categorie !== slug(String(categorie))) return false;
    if (domaine && l.domaine !== domaine) return false;
    if (projet && l.projet !== projet) return false;
    if (statut && l.statut !== statut) return false;
    if (parent && l.parent !== parent) return false;
    if (racines && l.parent) return false;
    if (actives && FINIS.includes(l.statut)) return false;
    if (mots.length) { const ou = plat(`${l.titre || ''} ${l.resume || ''} ${l.phrase_origine || ''} ${(l.etiquettes || []).join(' ')}`); if (!mots.every((m) => ou.includes(m))) return false; }
    return true;
  });
}

/** Une idée avec ce qui l'entoure : ses sous-idées, son parent, sa catégorie. */
export function lireIdee(brain, id) {
  const existantes = toutes(brain);
  const idee = existantes.find((x) => x.id === id);
  if (!idee) erreur(`Aucune idée ${id}.`);
  const ancetres = [];
  for (let c = idee; c.parent && ancetres.length < PROFONDEUR_MAX + 1;) { c = existantes.find((x) => x.id === c.parent); if (!c) break; ancetres.unshift({ id: c.id, titre: c.titre }); }
  const sousIdees = existantes.filter((x) => x.parent === id).sort((a, b) => (a.ordre ?? 1e9) - (b.ordre ?? 1e9) || String(a.id).localeCompare(String(b.id)));
  return { idee, categorie: idee.categorie === A_TRIER ? null : trouverCategorie(brain, idee.categorie), ancetres, sous_idees: sousIdees };
}

/** Les catégories avec le nombre d'idées en cours dans chacune, et la boîte « à trier ». */
export function tableauDeBord(brain) {
  const idees = toutes(brain).filter((l) => !FINIS.includes(l.statut));
  const compter = (id) => idees.filter((l) => l.categorie === id).length;
  return {
    a_trier: compter(A_TRIER),
    categories: listerCategories(brain).map((c) => ({ id: c.id, nom: c.nom, resume: c.resume, en_cours: compter(c.id), entreprise_obligatoire: c.entreprise, sous: c.sous, champs: c.champs })),
    total: idees.length,
  };
}
