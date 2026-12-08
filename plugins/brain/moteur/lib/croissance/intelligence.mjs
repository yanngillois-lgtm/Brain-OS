// Brain OS — Croissance : « Ce qui marche ».
// Lit les contenus publiés d'UNE entreprise, leurs mesures et ses campagnes de publicité, en lecture seule, et en tire
// des constats. Trois règles : chaque constat cite les contenus sur lesquels il repose ; il dit sur combien de contenus
// il est calculé (sa fiabilité) ; et il sépare ce qui est OBSERVÉ (des chiffres) de ce qui est SUPPOSÉ (l'explication).
// Rien n'est demandé à un modèle : tout est compté, donc tout se vérifie.
import { erreur } from '../base.mjs';
import { ajouterLigne, journaliser, lireLignes, lireReglage, modifierLigne, trouverLigne } from './stockage.mjs';
import { FORMATS, decliner, dupliquer } from './campagnes.mjs';
import { lireReglages } from './entreprises.mjs';
import { mediane } from './mesures.mjs';

export const SEUILS = { minimum: 3, moyenne: 5, forte: 10, ecart_net: 1.3, durable_jours: 30, durable_ecart: 1.5 };
export const FIABILITES = { insuffisante: 'Pas assez de contenus', faible: 'Piste (3 ou 4 contenus)', moyenne: 'Assez fiable (5 à 9 contenus)', forte: 'Fiable (10 contenus ou plus)' };
export const DIMENSIONS = { format: 'Format', pilier: 'Sujet', type_accroche: 'Type d\'accroche', jour: 'Jour de publication', moment: 'Moment de la journée' };
export const TYPES_ACCROCHE = { question: 'Question', 'mise-en-garde': 'Mise en garde', chiffre: 'Chiffre', affirmation: 'Affirmation' };
export const VARIABLES = { accroche: 'L\'accroche', format: 'Le format', heure: 'L\'heure de publication', legende: 'La légende', miniature: 'La miniature', sujet: 'Le sujet' };
export const INDICATEURS = { vues: 'Vues', comptes_touches: 'Comptes touchés', enregistrements: 'Enregistrements', partages: 'Partages', commentaires: 'Commentaires' };
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MOMENTS = { matin: 'Matin (avant 11 h)', midi: 'Midi (11 h à 14 h)', 'apres-midi': 'Après-midi (14 h à 18 h)', soir: 'Soir (après 18 h)' };
const VIDEOS = ['reel', 'tiktok', 'short'];

const court = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const fr = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ') : '—');
const fois = (r) => String(Math.round(r * 10) / 10).replace('.', ',');
export const fiabilite = (n) => (n >= SEUILS.forte ? 'forte' : n >= SEUILS.moyenne ? 'moyenne' : n >= SEUILS.minimum ? 'faible' : 'insuffisante');

/** Range une accroche dans une famille, d'après ses mots seulement. C'est un classement automatique : il peut se tromper. */
export function typeAccroche(texte) {
  const t = court(texte, 300).toLowerCase();
  if (!t) return '';
  if (/\?\s*$/.test(t) || /^(pourquoi|comment|est-ce|qui |que |quel|quand |combien|et si )/.test(t)) return 'question';
  if (/\b(jamais|arrête|arrêtez|erreur|erreurs|évite|évitez|stop|attention|piège|pièges)\b/.test(t) || /^(ne |n')/.test(t)) return 'mise-en-garde';
  if (/\d/.test(t)) return 'chiffre';
  return 'affirmation';
}
const moment = (d) => { const h = d.getHours(); return h >= 5 && h < 11 ? 'matin' : h >= 11 && h < 14 ? 'midi' : h >= 14 && h < 18 ? 'apres-midi' : 'soir'; };
const nomValeur = (dimension, v) => (dimension === 'format' ? (FORMATS[v] || {}).nom || v : dimension === 'type_accroche' ? TYPES_ACCROCHE[v] || v : dimension === 'jour' ? JOURS[v] : dimension === 'moment' ? MOMENTS[v] : v);

/** Les contenus publiés de l'entreprise, chacun avec ce qu'on sait de lui et sa série de mesures. */
function fiches(brain, entreprise, maintenant) {
  lireReglages(brain, entreprise);
  const dec = lireLignes(brain, entreprise, 'declinaisons'); const camp = lireLignes(brain, entreprise, 'campagnes'); const mesures = lireLignes(brain, entreprise, 'mesures');
  const liste = lireLignes(brain, entreprise, 'publications').filter((p) => p.envoi === 'publiee' && p.publie_le).map((p) => {
    const d = dec.find((x) => x.id === p.declinaison) || {}; const c = camp.find((x) => x.id === d.campagne) || {};
    const serie = mesures.filter((m) => m.publication === p.id && m.valeurs).sort((a, b) => a.jour.localeCompare(b.jour)).map((m) => ({ jour: m.jour, ...m.valeurs }));
    const quand = new Date(p.publie_le); const dernier = serie.at(-1) || null;
    const accroche = court((d.accroches || [])[0] || String(p.legende || d.legende || '').split('\n')[0], 200);
    return {
      publication: p.id, declinaison: p.declinaison, titre: d.titre || p.declinaison, format: d.format || '', format_nom: (FORMATS[d.format] || {}).nom || d.format || '', plateforme: p.plateforme || '',
      pilier: court(c.pilier, 80), accroche, type_accroche: typeAccroche(accroche), publie_le: p.publie_le, jour: quand.getDay(), moment: moment(quand), age_jours: Math.floor((maintenant - quand.getTime()) / 86400000),
      a_la_main: Boolean(p.a_la_main), valeurs: dernier, mesure_le: dernier ? dernier.jour : '', serie, vues: dernier && Number.isFinite(dernier.vues) ? dernier.vues : null, ecart: null,
    };
  }).sort((a, b) => String(b.publie_le).localeCompare(String(a.publie_le)));
  const mesures_ = liste.filter((f) => f.vues !== null); const med = mediane(mesures_.map((f) => f.vues));
  for (const f of mesures_) f.ecart = med && mesures_.length >= SEUILS.moyenne ? Math.round((f.vues / med) * 100) / 100 : null;
  return { liste, mesures: mesures_, mediane: med };
}

/** Pour une dimension (le format, le jour…), compare chaque valeur au reste des contenus. */
function comparer(mesures, dimension) {
  const valeurs = [...new Set(mesures.map((f) => f[dimension]).filter((v) => v !== '' && v !== null && v !== undefined))];
  const lignes = valeurs.map((v) => {
    const groupe = mesures.filter((f) => f[dimension] === v); const reste = mesures.filter((f) => f[dimension] !== v && f[dimension] !== '' && f[dimension] !== null && f[dimension] !== undefined);
    const mg = mediane(groupe.map((f) => f.vues)); const mr = mediane(reste.map((f) => f.vues));
    const comparable = groupe.length >= SEUILS.minimum && reste.length >= SEUILS.minimum && mr > 0;
    const rapport = comparable ? Math.round((mg / mr) * 100) / 100 : null;
    const sens = rapport === null ? '' : rapport >= SEUILS.ecart_net ? 'mieux' : rapport <= 1 / SEUILS.ecart_net ? 'moins' : 'pareil';
    return { dimension, dimension_nom: DIMENSIONS[dimension], valeur: v, valeur_nom: nomValeur(dimension, v), n: groupe.length, mediane: mg, reste_n: reste.length, reste_mediane: mr, rapport, sens, fiabilite: comparable ? fiabilite(Math.min(groupe.length, reste.length)) : 'insuffisante', contenus: groupe.map((f) => ({ declinaison: f.declinaison, titre: f.titre, vues: f.vues })) };
  }).sort((a, b) => (b.mediane || 0) - (a.mediane || 0));
  return lignes;
}
const ecartDit = (r) => (r >= 1 ? `${fois(r)} fois plus` : `${fois(1 / r)} fois moins`);
const phraseConstat = (c) => `${c.valeur_nom} : ${fr(c.mediane)} vues au milieu sur ${c.n} contenus, contre ${fr(c.reste_mediane)} sur les ${c.reste_n} autres (${ecartDit(c.rapport)}).`;

// ---------- Les essais A/B ----------
/** Compare deux contenus au même âge : chacun à `jours` jours après sa publication. */
function evaluer(essai, liste, maintenant) {
  const cote = (id) => {
    const f = liste.filter((x) => x.declinaison === id).sort((a, b) => String(a.publie_le).localeCompare(String(b.publie_le)))[0];
    if (!f) return { etat: 'attente' };
    const fin = new Date(f.publie_le).getTime() + essai.jours * 86400000;
    if (maintenant < fin) return { etat: 'en-cours', reste: Math.ceil((fin - maintenant) / 86400000), titre: f.titre };
    const limite = new Date(fin).toLocaleDateString('sv-SE');
    const m = f.serie.filter((x) => x.jour <= limite && Number.isFinite(x[essai.indicateur])).at(-1);
    return m ? { etat: 'mesure', valeur: m[essai.indicateur], le: m.jour, titre: f.titre } : { etat: 'sans-mesure', titre: f.titre };
  };
  const a = cote(essai.a); const b = cote(essai.b); const nom = INDICATEURS[essai.indicateur].toLowerCase();
  const base = { a, b, gagnant: null, ecart_pct: null, fiabilite: 'insuffisante', observe: '', suppose: '' };
  if (essai.etat === 'abandonne') return { ...base, etat: 'abandonne', observe: 'Essai arrêté avant sa fin.' };
  if (a.etat === 'attente' || b.etat === 'attente') return { ...base, etat: 'attente', observe: 'Les deux contenus ne sont pas encore publiés.' };
  if (a.etat === 'en-cours' || b.etat === 'en-cours') return { ...base, etat: 'en-cours', observe: `Encore ${Math.max(a.reste || 0, b.reste || 0)} jour(s) avant de comparer : chaque contenu est mesuré ${essai.jours} jours après sa publication.` };
  if (a.etat === 'sans-mesure' || b.etat === 'sans-mesure') return { ...base, etat: 'sans-mesure', observe: `Aucune mesure relevée pendant les ${essai.jours} premiers jours pour l'un des deux contenus : l'essai ne peut pas conclure.` };
  const petit = Math.min(a.valeur, b.valeur); const grand = Math.max(a.valeur, b.valeur); const plancher = ['vues', 'comptes_touches'].includes(essai.indicateur) ? 100 : 10;
  const chiffres = `A : ${fr(a.valeur)} ${nom}, B : ${fr(b.valeur)} ${nom}, chacun ${essai.jours} jours après sa publication.`;
  if (grand < plancher) return { ...base, etat: 'conclu', observe: `${chiffres} Trop peu pour conclure.` };
  const pct = petit > 0 ? Math.round(((grand - petit) / petit) * 100) : null;
  if (pct !== null && pct < essai.ecart_min) return { ...base, etat: 'conclu', ecart_pct: pct, observe: `${chiffres} Écart de ${pct} %, sous les ${essai.ecart_min} % fixés au départ : pas de différence nette.` };
  const gagnant = a.valeur > b.valeur ? 'a' : 'b';
  return { ...base, etat: 'conclu', gagnant, ecart_pct: pct, fiabilite: 'faible', observe: `${chiffres} ${gagnant.toUpperCase()} fait ${pct === null ? 'nettement' : `${pct} %`} de mieux.`, suppose: `${VARIABLES[essai.variable]} explique l'écart. Les deux contenus n'ont pas été publiés au même moment, et un seul essai reste une piste : refais-le avant d'en faire une règle.` };
}

export function creerEssai(brain, entreprise, { hypothese, variable, a, b, indicateur = 'vues', jours = 7, ecart_min = 20 } = {}) {
  lireReglages(brain, entreprise);
  const h = court(hypothese, 300); if (!h) erreur('Écris ce que tu veux vérifier, en une phrase.');
  if (!VARIABLES[variable]) erreur('Choisis ce qui change entre les deux contenus.');
  if (!INDICATEURS[indicateur]) erreur('Choisis le chiffre qui départage.');
  const A = trouverLigne(brain, entreprise, 'declinaisons', String(a || '')); const B = trouverLigne(brain, entreprise, 'declinaisons', String(b || ''));
  if (A.id === B.id) erreur('Un essai compare deux contenus différents.');
  const j = Number(jours); const e = Number(ecart_min);
  if (!Number.isInteger(j) || j < 1 || j > 30) erreur('La durée se donne en jours, de 1 à 30.');
  if (!Number.isFinite(e) || e < 5 || e > 200) erreur('L\'écart minimum se donne en pour cent, de 5 à 200.');
  if (lireLignes(brain, entreprise, 'essais').some((x) => x.etat !== 'abandonne' && [x.a, x.b].sort().join() === [A.id, B.id].sort().join())) erreur('Un essai compare déjà ces deux contenus.');
  const ligne = ajouterLigne(brain, entreprise, 'essais', { hypothese: h, variable, a: A.id, b: B.id, indicateur, jours: j, ecart_min: e, etat: 'ouvert' });
  journaliser(brain, entreprise, 'essai-cree', { essai: ligne.id, variable, a: A.id, b: B.id });
  return ligne;
}
export function arreterEssai(brain, entreprise, id) {
  const l = modifierLigne(brain, entreprise, 'essais', id, { etat: 'abandonne' });
  journaliser(brain, entreprise, 'essai-arrete', { essai: id });
  return l;
}

// ---------- L'analyse ----------
/** Tout ce que Brain OS peut dire de ce qui marche pour cette entreprise, avec ses preuves. */
export function analyser(brain, entreprise, { maintenant = Date.now() } = {}) {
  const { liste, mesures, mediane: med } = fiches(brain, entreprise, maintenant);
  const dec = lireLignes(brain, entreprise, 'declinaisons');
  const dimensions = Object.keys(DIMENSIONS).map((d) => ({ dimension: d, nom: DIMENSIONS[d], lignes: comparer(mesures, d) }));
  const constats = dimensions.flatMap((d) => d.lignes).filter((c) => c.sens === 'mieux' || c.sens === 'moins').map((c) => ({ ...c, observe: phraseConstat(c) }));
  const essais = lireLignes(brain, entreprise, 'essais').map((e) => ({ ...e, variable_nom: VARIABLES[e.variable], indicateur_nom: INDICATEURS[e.indicateur], a_titre: (dec.find((d) => d.id === e.a) || {}).titre || e.a, b_titre: (dec.find((d) => d.id === e.b) || {}).titre || e.b, resultat: evaluer(e, liste, maintenant) })).reverse();

  const recos = [];
  const ARTICLES = { format: 'le format', pilier: 'le sujet', type_accroche: "le type d'accroche", jour: 'le jour de publication', moment: 'le moment de la journée' };
  const autresCauses = (c) => `C'est bien ${ARTICLES[c.dimension]} qui fait la différence. Ces contenus diffèrent aussi par d'autres choses (sujet, date, montage) : seul un essai A/B le confirmerait.`;
  // Deux constats qui reposent exactement sur les mêmes contenus n'en font qu'un : on ne peut pas dire lequel compte.
  const groupes = new Map();
  for (const c of constats) { const k = `${c.sens}|${c.contenus.map((x) => x.declinaison).sort().join(',')}`; if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(c); }
  for (const g of groupes.values()) {
    const c = g[0]; const seul = g.length === 1;
    // Le jour et le moment ont beaucoup de valeurs : sur peu de contenus, le hasard suffit à en faire sortir une. On attend 5 contenus.
    if (seul && ['jour', 'moment'].includes(c.dimension) && c.fiabilite === 'faible') continue;
    if (c.sens === 'moins' && c.fiabilite === 'faible') continue;
    const noms = g.map((x) => `${x.dimension_nom.toLowerCase()} « ${x.valeur_nom} »`);
    const quoi = seul ? `${c.dimension_nom} « ${c.valeur_nom} »` : `Tes contenus qui ont en commun : ${noms.join(', ')}`;
    const suppose = seul ? autresCauses(c) : `L'une de ces ${g.length} choses fait la différence, mais ce sont exactement les mêmes contenus : impossible de dire laquelle. Un essai A/B qui n'en change qu'une le dirait.`;
    recos.push({ cle: `${c.sens === 'mieux' ? 'refaire' : 'eviter'}:${c.dimension}:${c.valeur}`, type: c.sens === 'mieux' ? 'refaire' : 'eviter', titre: `${quoi} : ça marche ${c.sens === 'mieux' ? 'mieux' : 'moins bien'} que le reste`, observe: `${fr(c.mediane)} vues au milieu sur ${c.n} contenus, contre ${fr(c.reste_mediane)} sur les ${c.reste_n} autres (${ecartDit(c.rapport)}).`, suppose, fiabilite: c.fiabilite, donnees: c.contenus, action: null, communs: g.map((x) => ({ dimension: x.dimension, valeur: x.valeur })) });
  }
  // Les contenus durables : anciens, nettement au-dessus de l'habitude, pas encore repris.
  const forts = mesures.filter((f) => f.ecart !== null && f.ecart >= SEUILS.durable_ecart);
  const durables = forts.filter((f) => f.age_jours >= SEUILS.durable_jours && !dec.some((d) => d.copie_de === f.declinaison)).map((f) => ({ declinaison: f.declinaison, titre: f.titre, format_nom: f.format_nom, vues: f.vues, ecart: f.ecart, age_jours: f.age_jours, publie_le: f.publie_le }));
  for (const f of [...durables].sort((x, y) => y.ecart - x.ecart).slice(0, 3)) recos.push({ cle: `reprendre:${f.declinaison}`, type: 'reprendre', titre: `« ${f.titre} » peut être repris`, observe: `Publié il y a ${f.age_jours} jours, ${fr(f.vues)} vues : ${fois(f.ecart)} fois ton contenu du milieu (calculé sur ${mesures.length} contenus).`, suppose: 'Le sujet intéresse toujours, et ceux qui te suivent depuis ne l\'ont pas vu.', fiabilite: mesures.length >= SEUILS.forte ? 'moyenne' : fiabilite(mesures.length), donnees: [{ declinaison: f.declinaison, titre: f.titre, vues: f.vues }], action: { nom: 'reprendre', libelle: 'Préparer une reprise' } });
  // De l'organique vers la publicité : une vidéo qui a nettement mieux marché que d'habitude.
  // Deux au plus, les plus nets. Rien ici ne mesure la publicité : c'est toujours une piste.
  for (const f of forts.filter((x) => VIDEOS.includes(x.format) && !dec.some((d) => d.declinee_de === x.declinaison && d.pole === 'publicite')).sort((x, y) => y.ecart - x.ecart).slice(0, 2)) recos.push({ cle: `en-pub:${f.declinaison}`, type: 'en-pub', titre: `« ${f.titre} » pourrait devenir une publicité`, observe: `${fr(f.vues)} vues sans payer : ${fois(f.ecart)} fois ton contenu du milieu (calculé sur ${mesures.length} contenus).`, suppose: 'Ce qui a plu à ceux qui te suivent plaira aussi à des inconnus. Ce n\'est pas garanti : une publicité touche un autre public.', fiabilite: 'faible', fiabilite_nom: 'Piste (rien ne mesure encore ce contenu en publicité)', donnees: [{ declinaison: f.declinaison, titre: f.titre, vues: f.vues }], action: { nom: 'en-pub', libelle: 'Créer la version publicité' } });
  // De la publicité vers l'organique : une campagne préparée ici dont le taux de clic dépasse nettement les autres.
  const releve = lireReglage(brain, entreprise, 'pub-releve', null); const locales = lireLignes(brain, entreprise, 'pubs').filter((l) => l.id_meta && l.declinaison);
  const mesurees = ((releve && releve.campagnes) || []).filter((c) => c.mesures && Number.isFinite(c.mesures.ctr) && Number.isFinite(c.mesures.impressions) && c.mesures.impressions >= 1000);
  const medCtr = mediane(mesurees.map((c) => c.mesures.ctr));
  if (mesurees.length >= SEUILS.minimum && medCtr > 0) {
    for (const c of mesurees.filter((x) => x.mesures.ctr / medCtr >= SEUILS.ecart_net)) {
      const l = locales.find((x) => x.id_meta === c.id); if (!l || dec.some((d) => d.declinee_de === l.declinaison && d.pole === 'organique')) continue;
      const d = dec.find((x) => x.id === l.declinaison); if (!d) continue;
      recos.push({ cle: `en-organique:${d.id}`, type: 'en-organique', titre: `La publicité « ${d.titre} » pourrait devenir un contenu`, observe: `Taux de clic de ${fois(c.mesures.ctr)} % sur ${fr(c.mesures.impressions)} affichages, contre ${fois(medCtr)} % au milieu de tes ${mesurees.length} campagnes mesurées.`, suppose: 'Son accroche arrête aussi les gens quand on ne paie pas pour la montrer.', fiabilite: 'faible', fiabilite_nom: `Piste (${mesurees.length} campagnes mesurées)`, donnees: [{ declinaison: d.id, titre: d.titre, vues: null }], action: { nom: 'en-organique', libelle: 'Créer la version reel' } });
    }
  }
  for (const e of essais.filter((x) => x.resultat.gagnant)) recos.push({ cle: `essai:${e.id}`, type: 'essai', titre: `Essai « ${e.hypothese} » : ${e.resultat.gagnant === 'a' ? e.a_titre : e.b_titre} l'emporte`, observe: e.resultat.observe, suppose: e.resultat.suppose, fiabilite: 'faible', fiabilite_nom: 'Piste (un seul essai)', donnees: [{ declinaison: e.a, titre: e.a_titre, vues: null }, { declinaison: e.b, titre: e.b_titre, vues: null }], action: null });

  // D'abord ce qui propose un geste, puis le plus fiable.
  const rangF = { forte: 0, moyenne: 1, faible: 2, insuffisante: 3 };
  recos.sort((x, y) => (x.action ? 0 : 1) - (y.action ? 0 : 1) || rangF[x.fiabilite] - rangF[y.fiabilite]);
  const decisions = lireLignes(brain, entreprise, 'recommandations');
  for (const r of recos) { const d = decisions.filter((x) => x.cle === r.cle).at(-1); r.etat = d ? d.decision : 'nouvelle'; r.fiabilite_nom = r.fiabilite_nom || FIABILITES[r.fiabilite]; }
  const sansMesure = liste.length - mesures.length;
  const limites = [
    'La durée des vidéos n\'est pas encore comparée : Brain OS ne la connaît pas pour chaque contenu publié.',
    'Le type d\'accroche est classé automatiquement d\'après ses mots : il peut se tromper.',
    'Un écart entre deux groupes de contenus n\'en donne pas la cause : c\'est pour cela que chaque constat sépare « observé » et « supposé ».',
  ];
  return {
    echantillon: mesures.length, publies: liste.length, sans_mesure: sansMesure, mediane_vues: med, fiabilite: fiabilite(mesures.length), fiabilite_nom: FIABILITES[fiabilite(mesures.length)],
    message: mesures.length < SEUILS.minimum ? `Il faut au moins ${SEUILS.minimum} contenus publiés et mesurés pour comparer quoi que ce soit. Tu en as ${mesures.length}.` : mesures.length < SEUILS.moyenne ? `${mesures.length} contenus mesurés : ce qui suit n'est qu'une piste. À partir de ${SEUILS.moyenne}, ce sera plus solide.` : '',
    seuils: SEUILS, fiabilites: FIABILITES, dimensions, constats,
    recommandations: recos.filter((r) => r.etat !== 'ecartee'), ecartees: recos.filter((r) => r.etat === 'ecartee').length,
    durables, essais, variables: VARIABLES, indicateurs: INDICATEURS,
    contenus: liste.map(({ serie: _s, valeurs: _v, ...f }) => f), choix: dec.filter((d) => d.pole !== 'publicite').map((d) => ({ id: d.id, titre: d.titre, format_nom: (FORMATS[d.format] || {}).nom || d.format })).reverse().slice(0, 80), limites,
  };
}

/** Le bilan d'un seul contenu : ses chiffres dans le temps, et où il se place parmi les autres. */
export function bilanContenu(brain, entreprise, declinaisonId, { maintenant = Date.now() } = {}) {
  const { liste, mesures, mediane: med } = fiches(brain, entreprise, maintenant);
  const f = liste.find((x) => x.declinaison === declinaisonId);
  if (!f) erreur('Ce contenu n\'est pas publié : il n\'a pas encore de bilan.');
  const points = [];
  if (f.vues === null) points.push({ observe: 'Aucune mesure relevée pour ce contenu.', suppose: '' });
  else {
    const classes = [...mesures].sort((a, b) => b.vues - a.vues); const rang = classes.findIndex((x) => x.publication === f.publication) + 1;
    points.push({ observe: `${fr(f.vues)} vues relevées le ${f.mesure_le}. ${rang}ᵉ sur ${mesures.length} contenus mesurés.`, suppose: '' });
    if (f.ecart !== null) points.push({ observe: `${fois(f.ecart)} fois ton contenu du milieu (${fr(med)} vues).`, suppose: '' });
    else points.push({ observe: `Trop peu de contenus mesurés (${mesures.length}) pour dire s'il est au-dessus ou en dessous de ton habitude.`, suppose: '' });
    const memes = mesures.filter((x) => x.format === f.format && x.publication !== f.publication); const mf = mediane(memes.map((x) => x.vues));
    if (memes.length >= SEUILS.minimum && mf > 0) points.push({ observe: `Parmi tes ${memes.length} autres contenus au format ${f.format_nom}, celui du milieu fait ${fr(mf)} vues : celui-ci en fait ${fr(f.vues)}, ${f.vues / mf >= 1.1 || f.vues / mf <= 0.9 ? ecartDit(f.vues / mf) : 'à peu près pareil'}.`, suppose: '' });
    const s = f.serie.filter((x) => Number.isFinite(x.vues));
    if (s.length >= 2) { const gain = s.at(-1).vues - s[0].vues; points.push({ observe: `Entre le ${s[0].jour} et le ${s.at(-1).jour} : ${gain >= 0 ? '+' : ''}${fr(gain)} vues.`, suppose: gain > 0 && f.age_jours >= 14 ? 'Il est encore montré plus de deux semaines après sa sortie.' : '' }); }
    for (const [cle, nom] of [['enregistrements', 'enregistrement'], ['partages', 'partage']]) {
      const v = f.valeurs[cle]; if (!Number.isFinite(v) || !f.vues) continue;
      const autres = mesures.filter((x) => x.publication !== f.publication && Number.isFinite(x.valeurs[cle]) && x.vues > 0).map((x) => (x.valeurs[cle] / x.vues) * 1000); const m = mediane(autres);
      if (autres.length >= SEUILS.minimum && m > 0) points.push({ observe: `${fr(v)} ${nom}${v > 1 ? 's' : ''}, soit ${fois((v / f.vues) * 1000)} pour 1 000 vues, contre ${fois(m)} au milieu de tes ${autres.length} autres contenus.`, suppose: '' });
    }
  }
  const essais = lireLignes(brain, entreprise, 'essais').filter((e) => e.a === declinaisonId || e.b === declinaisonId).map((e) => ({ id: e.id, hypothese: e.hypothese, resultat: evaluer(e, liste, maintenant) }));
  const { valeurs: _v, ...reste } = f;
  return { ...reste, mesures: f.valeurs, echantillon: mesures.length, fiabilite: fiabilite(mesures.length), points, essais };
}

// ---------- Suivre ou écarter une recommandation ----------
/** Suivre une recommandation : au plus, cela prépare un brouillon. Rien n'est publié ni dépensé. */
export function suivre(brain, entreprise, cle) {
  const r = analyser(brain, entreprise).recommandations.find((x) => x.cle === cle);
  if (!r) erreur('Cette recommandation n\'existe plus : les chiffres ont changé.');
  let cree = null; const cible = cle.slice(cle.indexOf(':') + 1);
  if (r.action && r.action.nom === 'reprendre') cree = dupliquer(brain, entreprise, cible);
  if (r.action && r.action.nom === 'en-pub') cree = decliner(brain, entreprise, cible, 'pub-video');
  if (r.action && r.action.nom === 'en-organique') cree = decliner(brain, entreprise, cible, 'reel');
  ajouterLigne(brain, entreprise, 'recommandations', { cle, decision: 'suivie', titre: r.titre, fiabilite: r.fiabilite, cree: cree ? cree.id : '' });
  journaliser(brain, entreprise, 'recommandation-suivie', { cle, cree: cree ? cree.id : '' });
  return { cle, decision: 'suivie', cree: cree ? { id: cree.id, titre: cree.titre, format: cree.format } : null, message: cree ? 'Brouillon créé dans « Idées et campagnes ». Il repasse par ta relecture avant toute publication.' : 'Noté.' };
}
export function ecarter(brain, entreprise, cle) {
  const r = analyser(brain, entreprise).recommandations.find((x) => x.cle === cle);
  if (!r) erreur('Cette recommandation n\'existe plus.');
  ajouterLigne(brain, entreprise, 'recommandations', { cle, decision: 'ecartee', titre: r.titre, fiabilite: r.fiabilite });
  journaliser(brain, entreprise, 'recommandation-ecartee', { cle });
  return { cle, decision: 'ecartee' };
}

// ---------- Noter à la main les résultats d'un contenu publié hors de Brain OS ----------
const JOUR = /^\d{4}-\d{2}-\d{2}$/; const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Un carrousel, un TikTok, un post : publiés à la main, leurs chiffres se notent ici pour entrer dans l'analyse. */
export function noterResultat(brain, entreprise, declinaisonId, { date, heure = '12:00', lien = '', vues, comptes_touches, enregistrements, partages, commentaires, maintenant = Date.now() } = {}) {
  lireReglages(brain, entreprise);
  const d = trouverLigne(brain, entreprise, 'declinaisons', String(declinaisonId || ''));
  const valeurs = {};
  for (const [cle, v] of Object.entries({ vues, comptes_touches, enregistrements, partages, commentaires })) {
    if (v === undefined || v === null || String(v).trim() === '') continue;
    const n = Number(String(v).replace(/[\s  ]/g, '')); if (!Number.isInteger(n) || n < 0 || n > 1e10) erreur(`« ${INDICATEURS[cle]} » doit être un nombre entier.`);
    valeurs[cle] = n;
  }
  if (!Number.isFinite(valeurs.vues)) erreur('Donne au moins le nombre de vues.');
  let p = lireLignes(brain, entreprise, 'publications').find((x) => x.declinaison === d.id && x.envoi === 'publiee');
  if (p && !p.a_la_main) erreur('Ce contenu a été publié par Brain OS : ses chiffres se relèvent tout seuls.');
  if (!p) {
    if (!JOUR.test(date || '') || !HEURE.test(heure || '')) erreur('Donne le jour de publication (2026-12-14).');
    const quand = new Date(`${date}T${heure}:00`); if (Number.isNaN(quand.getTime()) || quand.getTime() > maintenant + 60000) erreur('Ce jour de publication est dans le futur.');
    let adresse = ''; if (court(lien, 400)) { try { const u = new URL(court(lien, 400)); if (!['http:', 'https:'].includes(u.protocol)) throw new Error('x'); adresse = u.toString(); } catch { erreur('Le lien doit commencer par https://'); } }
    // Si le contenu était déjà placé dans la semaine, c'est cette ligne-là qui devient « publiée ».
    const prevue = lireLignes(brain, entreprise, 'publications').find((x) => x.declinaison === d.id && x.statut === 'prevue');
    if (prevue && ['programmee', 'en-cours'].includes(prevue.envoi)) erreur('Ce contenu est programmé dans Brain OS : annule sa programmation avant de noter une publication à la main.');
    const fait = { date, heure, envoi: 'publiee', a_la_main: true, publie_le: quand.toISOString(), lien: adresse, erreur: '' };
    p = prevue ? modifierLigne(brain, entreprise, 'publications', prevue.id, fait) : ajouterLigne(brain, entreprise, 'publications', { declinaison: d.id, plateforme: d.plateforme, cle: `${entreprise}:${d.id}`, statut: 'prevue', ...fait });
    if (d.statut !== 'publie') modifierLigne(brain, entreprise, 'declinaisons', d.id, { statut: 'publie', statut_avant: d.statut });
  }
  const aujourdhui = new Date(maintenant).toLocaleDateString('sv-SE');
  const existante = lireLignes(brain, entreprise, 'mesures').find((x) => x.publication === p.id && x.jour === aujourdhui);
  if (existante) modifierLigne(brain, entreprise, 'mesures', existante.id, { valeurs }); else ajouterLigne(brain, entreprise, 'mesures', { publication: p.id, declinaison: d.id, plateforme: d.plateforme, jour: aujourdhui, valeurs, source: 'a-la-main' });
  journaliser(brain, entreprise, 'resultat-note', { declinaison: d.id, publication: p.id });
  return { publication: p.id, declinaison: d.id, jour: aujourdhui, valeurs };
}
