// Brain OS — Idées : retrouver une idée, et repérer celles qui se ressemblent.
// Tout se calcule à la demande à partir des tableaux : pas d'index à tenir, rien à reconstruire, rien hors du Brain.
// (Mesuré sur 5 000 idées : une recherche prend quelques dizaines de millisecondes. Un index ne se justifie pas à ce volume.)
import { erreur } from '../base.mjs';
import { lireTable, modifier, retirer } from '../donnees.mjs';
import { listerIdees } from './coeur.mjs';

const VIDES = new Set(['le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'd', 'l', 'et', 'ou', 'a', 'au', 'aux', 'en', 'dans', 'sur', 'pour', 'par', 'avec', 'sans', 'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'que', 'qui', 'quoi', 'est', 'il', 'elle', 'on', 'je', 'tu', 'nous', 'vous', 'se', 'ne', 'pas', 'plus', 'faire', 'fait', 'the', 'of', 'to', 'and']);
const plat = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Un mot ramené à sa forme simple : « jardins » et « jardin » se retrouvent. */
const RACINES = new Map();
function racine(m) {
  if (m.length <= 4) return m;
  let r = RACINES.get(m);
  if (r === undefined) { r = m.replace(/[sx]$/, ''); if (RACINES.size < 50000) RACINES.set(m, r); }
  return r;
}
const mots = (v) => plat(v).split(/[^a-z0-9]+/).filter(Boolean);
const motsUtiles = (v) => [...new Set(mots(v).filter((m) => m.length > 1 && !VIDES.has(m)).map(racine))];

// Où chercher, et ce que vaut une trouvaille à cet endroit.
const ZONES = [['titre', 6], ['etiquettes', 4], ['resume', 3], ['phrase_origine', 3], ['prochain_pas', 2], ['accroche', 2], ['champs', 1], ['pieces', 1], ['id', 8]];
/** Les mots d'une idée, chacun avec ce qu'il vaut là où il pèse le plus. */
function motsPeses(l, pieces) {
  const poids = new Map();
  const verser = (texte, p) => { for (const m of mots(texte)) if ((poids.get(m) || 0) < p) poids.set(m, p); };
  for (const [zone, p] of ZONES) {
    if (zone === 'id') poids.set(plat(l.id), p);
    else if (zone === 'etiquettes') verser((l.etiquettes || []).join(' '), p);
    else if (zone === 'champs') verser(Object.values(l.champs || {}).join(' '), p);
    else if (zone === 'pieces') verser(pieces.join(' '), p);
    else verser(l[zone], p);
  }
  return poids;
}
function extrait(l, demandes) {
  for (const cle of ['resume', 'phrase_origine', 'prochain_pas', 'accroche']) {
    const t = String(l[cle] || ''); const p = plat(t);
    const ou = demandes.map((d) => p.indexOf(d)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    if (ou === undefined) continue;
    const debut = Math.max(0, ou - 40);
    return `${debut ? '…' : ''}${t.slice(debut, debut + 140).trim()}${debut + 140 < t.length ? '…' : ''}`;
  }
  return '';
}

/** Cherche dans toutes les idées (titre, résumé, mots d'origine, étiquettes, cases propres, noms des pièces jointes).
 *  Chaque mot peut être un début de mot. Le meilleur résultat d'abord. */
export function chercherIdees(brain, q, { limite = 20, categorie, domaine, actives = false } = {}) {
  // Un numéro d'idée (i-0042) se cherche tel quel.
  const numero = /^[a-z]-\d+$/.test(plat(q).trim());
  const demandes = numero ? [plat(q).trim()] : [...new Set(mots(q).filter((m) => m.length > 1 || /\d/.test(m)).filter((m) => !VIDES.has(m)))].slice(0, 12);
  if (!demandes.length) return { q: String(q || ''), total: 0, resultats: [] };
  const parIdee = new Map();
  for (const p of lireTable(brain, 'pieces')) { if (!parIdee.has(p.idee)) parIdee.set(p.idee, []); parIdee.get(p.idee).push(p.nom || ''); }
  const demandees = demandes.map((d) => [d, racine(d)]);
  const toutesTrouvees = [];
  for (const l of listerIdees(brain, { categorie, domaine, actives })) {
    const poids = motsPeses(l, parIdee.get(l.id) || []);
    let score = 0; let vus = 0;
    for (const [d, r] of demandees) {
      let meilleur = poids.get(d) || 0;
      if (!meilleur) for (const [m, p] of poids) { const v = m.startsWith(d) ? p * 0.7 : racine(m) === r ? p * 0.9 : 0; if (v > meilleur) meilleur = v; }
      if (meilleur) { vus += 1; score += meilleur; }
    }
    // À score égal : l'idée qui revient souvent, puis la plus récente.
    if (vus) toutesTrouvees.push({ l, vus, score: score * (vus / demandes.length) + Math.min((l.signal || 1) - 1, 3) * 0.2 });
  }
  // D'abord les idées qui ont tous les mots ; s'il n'y en a pas, celles qui en ont une partie.
  let trouvees = toutesTrouvees.filter((x) => x.vus === demandes.length); const partiel = !trouvees.length && toutesTrouvees.length > 0;
  if (partiel) trouvees = toutesTrouvees;
  const ordre = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  trouvees.sort((a, b) => b.score - a.score || ordre(String(b.l.cree || ''), String(a.l.cree || '')) || ordre(String(b.l.id), String(a.l.id)));
  return {
    q: String(q || ''), total: trouvees.length, partiel,
    resultats: trouvees.slice(0, Math.max(1, Math.min(Number(limite) || 20, 100))).map(({ l, score }) => ({
      id: l.id, titre: l.titre || '', categorie: l.categorie, statut: l.statut || '', domaine: l.domaine || '', projet: l.projet || '', parent: l.parent || '', signal: l.signal || 1,
      extrait: extrait(l, demandes), score: Number(score.toFixed(2)),
    })),
  };
}

const SEUIL = 0.6;
const tableauDe = (id) => (String(id).startsWith('c-') ? 'contenus' : 'idees');
/** Les idées qui se ressemblent assez pour être peut-être la même. Avec `id` : seulement les jumelles de cette idée.
 *  Deux idées déclarées distinctes ne sont plus proposées. Une idée et sa sous-idée ne sont jamais des jumelles.
 *  Les idées de contenu ne sont pas comparées : la banque de contenus a sa propre vie (campagnes, publications). */
export function ideesJumelles(brain, { id, limite = 50 } = {}) {
  const lignes = listerIdees(brain, { actives: true }).filter((l) => tableauDe(l.id) === 'idees').map((l) => ({ l, m: motsUtiles(l.titre) })).filter((x) => x.m.length >= 2);
  // Un répertoire mot → idées : on compte, pour chaque idée, les mots qu'elle partage avec les autres.
  const parMot = new Map();
  lignes.forEach((x, i) => { for (const m of x.m) { if (!parMot.has(m)) parMot.set(m, []); parMot.get(m).push(i); } });
  const paires = []; const communs = new Uint16Array(lignes.length);
  const cibles = id ? lignes.map((x, i) => (x.l.id === id ? i : -1)).filter((i) => i >= 0) : lignes.map((_, i) => i);
  for (const i of cibles) {
    const a = lignes[i]; const touches = [];
    // Sans idée précise, chaque paire n'est regardée qu'une fois (l'autre vient après dans la liste).
    for (const m of a.m) for (const j of parMot.get(m)) { if (j === i || (!id && j < i)) continue; if (!communs[j]) touches.push(j); communs[j] += 1; }
    for (const j of touches) {
      const c = communs[j]; communs[j] = 0;
      const b = lignes[j];
      const r = c / (a.m.length + b.m.length - c);
      if (r < SEUIL) continue;
      if (a.l.parent === b.l.id || b.l.parent === a.l.id) continue;
      if ((a.l.distinctes || []).includes(b.l.id) || (b.l.distinctes || []).includes(a.l.id)) continue;
      paires.push({ a: a.l, b: b.l, r });
    }
  }
  paires.sort((x, y) => y.r - x.r || (x.a.id < y.a.id ? -1 : x.a.id > y.a.id ? 1 : 0));
  const court = (l) => ({ id: l.id, titre: l.titre || '', categorie: l.categorie, statut: l.statut || '', domaine: l.domaine || '', signal: l.signal || 1, cree: l.cree || '' });
  return paires.slice(0, limite).map((p) => {
    // Quand on demande les jumelles d'une idée, c'est toujours « l'autre » qu'on rend en second.
    const [un, deux] = id && p.b.id === id ? [p.b, p.a] : [p.a, p.b];
    return { ressemblance: Number(p.r.toFixed(2)), a: court(un), b: court(deux) };
  });
}

function deux(brain, a, b) {
  if (!a || !b || a === b) erreur('Donne deux idées différentes.');
  // La banque de contenus sert aussi au pack Croissance (campagnes, plan de la semaine) : on n'y fusionne rien d'ici.
  if (tableauDe(a) !== 'idees' || tableauDe(b) !== 'idees') erreur('Les idées de contenu ne se fusionnent pas ici : elles peuvent être prises dans une campagne.');
  const lignes = lireTable(brain, tableauDe(a));
  const la = lignes.find((x) => x.id === a); const lb = lignes.find((x) => x.id === b);
  if (!la) erreur(`Aucune idée ${a}.`);
  if (!lb) erreur(`Aucune idée ${b}.`);
  return { table: tableauDe(a), la, lb };
}

/** Dit que deux idées ne sont pas la même : elles ne seront plus proposées ensemble. */
export function declarerDistinctes(brain, a, b) {
  const { table, la, lb } = deux(brain, a, b);
  modifier(brain, table, a, { distinctes: [...new Set([...(la.distinctes || []), b])] });
  modifier(brain, table, b, { distinctes: [...new Set([...(lb.distinctes || []), a])] });
  return { distinctes: [a, b] };
}

/** Fusionne `autre` dans `garde` : ce qui manque à `garde` est repris, les signaux s'ajoutent, les sous-idées et les
 *  pièces jointes suivent. `autre` part dans la corbeille de son tableau (rien n'est perdu). Jamais sans la personne. */
export function fusionnerIdees(brain, garde, autre) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Fusionner deux idées se décide avec la personne, pas dans une routine.');
  const { table, la, lb } = deux(brain, garde, autre);
  // Pas de boucle : on ne fusionne pas une idée dans une de ses propres sous-idées.
  const lignes = lireTable(brain, table);
  for (let c = la, n = 0; c && c.parent && n < 10; n += 1) { if (c.parent === autre) erreur('Cette idée est une sous-idée de l\'autre : fusionne dans l\'autre sens.'); c = lignes.find((x) => x.id === c.parent); }
  const changement = { signal: (la.signal || 1) + (lb.signal || 1) };
  for (const cle of ['resume', 'phrase_origine', 'prochain_pas', 'priorite', 'domaine', 'projet', 'categorie', 'sous_categorie', 'accroche', 'format', 'canal', 'nature', 'offre_liee', 'date_prevue', 'reveil']) {
    if ((la[cle] === undefined || la[cle] === '') && lb[cle] !== undefined && lb[cle] !== '') changement[cle] = lb[cle];
  }
  // Un projet ne se reprend qu'avec son entreprise ; une sorte qu'avec sa catégorie.
  if ('projet' in changement && la.domaine && la.domaine !== lb.domaine) delete changement.projet;
  if ('sous_categorie' in changement && la.categorie && la.categorie !== lb.categorie) delete changement.sous_categorie;
  const etiquettes = [...new Set([...(la.etiquettes || []), ...(lb.etiquettes || [])])];
  if (etiquettes.length) changement.etiquettes = etiquettes;
  if ((!la.categorie || la.categorie === lb.categorie) && lb.champs) changement.champs = { ...lb.champs, ...(la.champs || {}) };
  if (plat(lb.titre) !== plat(la.titre)) changement.autres_titres = [...new Set([...(la.autres_titres || []), lb.titre, ...(lb.autres_titres || [])])].slice(0, 10);
  const ligne = modifier(brain, table, garde, changement);
  let sousIdees = 0; let pieces = 0;
  for (const x of lireTable(brain, 'idees')) if (x.parent === autre && x.id !== garde) { modifier(brain, 'idees', x.id, { parent: garde }); sousIdees += 1; }
  for (const p of lireTable(brain, 'pieces')) if (p.idee === autre) { modifier(brain, 'pieces', p.id, { idee: garde }); pieces += 1; }
  retirer(brain, table, autre);
  return { gardee: ligne, retiree: autre, sous_idees: sousIdees, pieces };
}
