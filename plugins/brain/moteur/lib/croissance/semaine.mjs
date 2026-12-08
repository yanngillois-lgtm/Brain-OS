// Brain OS — Croissance : la semaine de contenu. Un contenu posé dans la semaine est une « publication prévue » :
// rien ne part vers un réseau depuis ce fichier, c'est un plan.
import { erreur } from '../base.mjs';
import { lireTable } from '../donnees.mjs';
import { ajouterLigne, journaliser, lireLignes, listerEntreprises, modifierLigne, trouverLigne } from './stockage.mjs';
import { PLATEFORMES, lireMarque, lireReglages } from './entreprises.mjs';
import { FORMATS, NOMS_STATUTS, STATUTS } from './campagnes.mjs';

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const iso = (d) => d.toLocaleDateString('sv-SE');
const plus = (jour, n) => { const d = new Date(`${jour}T12:00:00`); d.setDate(d.getDate() + n); return iso(d); };
/** Le lundi de la semaine d'un jour donné (ou d'aujourd'hui). */
export function lundiDe(jour) {
  const d = new Date(`${JOUR.test(jour || '') ? jour : iso(new Date())}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}
const prevues = (brain, entreprise) => lireLignes(brain, entreprise, 'publications').filter((p) => p.statut !== 'retiree');
const minutes = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Pose (ou déplace) un contenu dans le calendrier. Un contenu n'a qu'une place : le reposer le déplace, sans doublon. */
export function planifier(brain, entreprise, declinaisonId, { date, heure } = {}) {
  const d = trouverLigne(brain, entreprise, 'declinaisons', declinaisonId);
  if (d.statut === 'annule') erreur('Ce contenu est annulé.');
  if (!JOUR.test(date || '') || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) erreur('La date s\'écrit comme 2026-12-14.');
  const h = heure === undefined || heure === '' ? lireReglages(brain, entreprise).heure : heure;
  if (!HEURE.test(h)) erreur('L\'heure s\'écrit comme 18:00.');
  const cle = `${entreprise}:${d.id}`;
  const existante = prevues(brain, entreprise).find((p) => p.cle === cle && p.statut === 'prevue');
  if (existante && existante.envoi && existante.envoi !== 'echec') erreur(existante.envoi === 'publiee' ? 'Ce contenu est déjà publié.' : 'Ce contenu est programmé : annule d\'abord sa programmation pour le déplacer.');
  const p = existante
    ? modifierLigne(brain, entreprise, 'publications', existante.id, { date, heure: h })
    : ajouterLigne(brain, entreprise, 'publications', { declinaison: d.id, plateforme: d.plateforme, date, heure: h, cle, statut: 'prevue' });
  journaliser(brain, entreprise, existante ? 'contenu-deplace' : 'contenu-planifie', { publication: p.id, declinaison: d.id, date, heure: h });
  return p;
}
export function retirerDuPlan(brain, entreprise, publicationId) {
  const p = trouverLigne(brain, entreprise, 'publications', publicationId);
  if (p.statut !== 'prevue' || (p.envoi && p.envoi !== 'echec')) erreur('Ce contenu est programmé ou publié : il ne se retire pas du plan. Annule d\'abord sa programmation.');
  journaliser(brain, entreprise, 'contenu-retire-du-plan', { publication: p.id });
  return modifierLigne(brain, entreprise, 'publications', p.id, { statut: 'retiree', cle: `${p.cle}:retiree:${p.id}` });
}

/** Ce qui cloche dans une liste de contenus prévus : deux contenus trop proches sur un même réseau, ou la même campagne deux fois sur un réseau. */
export function conflits(contenus) {
  const liste = [];
  const tries = [...contenus].sort((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`));
  for (let i = 0; i < tries.length; i += 1) {
    for (let j = i + 1; j < tries.length; j += 1) {
      const a = tries[i]; const b = tries[j];
      if (a.plateforme !== b.plateforme) continue;
      if (a.date === b.date && Math.abs(minutes(a.heure) - minutes(b.heure)) < 180) liste.push({ type: 'trop-rapproches', a: a.publication, b: b.publication, texte: `Deux contenus à moins de 3 heures d'écart sur ${PLATEFORMES[a.plateforme] || a.plateforme} le ${a.date}.` });
      if (a.campagne === b.campagne && a.format === b.format && !a.copie) liste.push({ type: 'doublon', a: a.publication, b: b.publication, texte: `La même campagne est prévue deux fois au même format sur ${PLATEFORMES[a.plateforme] || a.plateforme}.` });
    }
  }
  return liste;
}

const carte = (d, p) => ({
  id: d.id, publication: p ? p.id : '', date: p ? p.date : '', heure: p ? p.heure : '', titre: d.titre, format: d.format, format_nom: (FORMATS[d.format] || {}).nom || d.format,
  plateforme: d.plateforme, pole: d.pole || 'organique', statut: d.statut, statut_nom: NOMS_STATUTS[d.statut] || d.statut, campagne: d.campagne, copie: Boolean(d.copie_de),
  script: Boolean(d.script), a_corriger: d.a_corriger || '', envoi: p ? p.envoi || '' : '', lien: p ? p.lien || '' : '', erreur_envoi: p ? p.erreur || '' : '', legende: p ? p.legende || '' : '',
});

/** La semaine d'une entreprise : sept jours, les contenus à placer, le rythme tenu ou non, les conflits. */
export function semaine(brain, entreprise, { du } = {}) {
  const lundi = lundiDe(du);
  const dimanche = plus(lundi, 6);
  const r = lireReglages(brain, entreprise);
  const dec = lireLignes(brain, entreprise, 'declinaisons');
  const pubs = prevues(brain, entreprise);
  const places = pubs.filter((p) => p.date >= lundi && p.date <= dimanche).map((p) => { const d = dec.find((x) => x.id === p.declinaison); return d ? carte(d, p) : null; }).filter(Boolean)
    .sort((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`));
  const dejaPlaces = new Set(pubs.map((p) => p.declinaison));
  const aPlacer = dec.filter((d) => !dejaPlaces.has(d.id) && !['annule', 'publie', 'analyse'].includes(d.statut)).map((d) => carte(d, null));
  const rythme = r.plateformes.map((p) => ({ plateforme: p, nom: PLATEFORMES[p], prevus: places.filter((c) => c.plateforme === p).length, objectif: r.rythme[p] || 0 }));
  return {
    entreprise, du: lundi, au: dimanche,
    jours: Array.from({ length: 7 }, (_, i) => { const date = plus(lundi, i); return { date, contenus: places.filter((c) => c.date === date) }; }),
    a_placer: aPlacer, rythme, conflits: conflits(places),
    a_valider: dec.filter((d) => ['script-a-valider', 'revue'].includes(d.statut)).length,
  };
}

/** Les idées qu'on peut transformer en campagne pour cette entreprise : les siennes, et celles qui ne sont rattachées à rien. */
export function ideesDisponibles(brain, entreprise) {
  lireReglages(brain, entreprise);
  return lireTable(brain, 'idees').filter((i) => (!i.domaine || i.domaine === entreprise) && !['planifiee', 'realisee', 'abandonnee'].includes(i.statut))
    .sort((a, b) => (b.signal || 1) - (a.signal || 1) || ({ haute: 0, moyenne: 1, basse: 2 }[a.priorite] ?? 1) - ({ haute: 0, moyenne: 1, basse: 2 }[b.priorite] ?? 1) || String(b.cree || '').localeCompare(String(a.cree || '')))
    .map((i) => ({ id: i.id, titre: i.titre, signal: i.signal || 1, priorite: i.priorite || '', projet: i.projet || '', a_rattacher: !i.domaine, note: i.prochain_pas || '' }));
}

/**
 * Propose où poser dans la semaine les contenus qui n'ont pas encore de place, réseau par réseau, sans dépasser le rythme voulu,
 * en espaçant les jours. C'est un calcul, pas une invention : il ne crée aucun contenu, il dit ce qui manque.
 */
export function proposerPlan(brain, entreprise, { du, appliquer = false } = {}) {
  const s = semaine(brain, entreprise, { du });
  const r = lireReglages(brain, entreprise);
  if (!r.plateformes.length) erreur('Choisis d\'abord tes plateformes et ton rythme dans les réglages de l\'entreprise.');
  const propositions = []; const manques = [];
  for (const p of r.plateformes) {
    const objectif = r.rythme[p] || 0;
    const pris = new Set(s.jours.filter((j) => j.contenus.some((c) => c.plateforme === p)).map((j) => j.date));
    let reste = objectif - s.rythme.find((x) => x.plateforme === p).prevus;
    // Les plus avancés d'abord : un contenu approuvé passe avant un script pas encore écrit.
    const candidats = s.a_placer.filter((c) => c.plateforme === p).sort((a, b) => STATUTS.indexOf(b.statut) - STATUTS.indexOf(a.statut));
    // Les jours libres, pris de façon à s'étaler sur la semaine plutôt qu'à se suivre.
    const libres = s.jours.map((j) => j.date).filter((d) => !pris.has(d));
    const pas = reste > 0 ? Math.max(1, Math.floor(libres.length / reste)) : 1;
    let i = 0;
    while (reste > 0 && candidats.length && i < libres.length) {
      const c = candidats.shift();
      propositions.push({ declinaison: c.id, titre: c.titre, format_nom: c.format_nom, plateforme: p, date: libres[i], heure: r.heure, statut_nom: c.statut_nom });
      i += pas; reste -= 1;
    }
    if (reste > 0) manques.push({ plateforme: p, nom: PLATEFORMES[p], manque: reste });
  }
  if (appliquer) for (const x of propositions) planifier(brain, entreprise, x.declinaison, { date: x.date, heure: x.heure });
  return { du: s.du, au: s.au, propositions, manques, idees: manques.length ? ideesDisponibles(brain, entreprise).slice(0, 5) : [], applique: Boolean(appliquer) };
}

/** La vue de toutes les entreprises : seulement des compteurs, jamais le contenu d'une entreprise à côté d'une autre. */
export function vueEnsemble(brain, { du } = {}) {
  return listerEntreprises(brain).map((e) => {
    const s = semaine(brain, e.id, { du });
    const m = lireMarque(brain, e.id);
    const prevus = s.jours.reduce((n, j) => n + j.contenus.length, 0);
    const objectif = s.rythme.reduce((n, x) => n + x.objectif, 0);
    return { id: e.id, nom: e.nom, du: s.du, prevus, objectif, a_placer: s.a_placer.length, a_valider: s.a_valider, conflits: s.conflits.length, marque: { remplies: m.remplies, total: m.total } };
  });
}
