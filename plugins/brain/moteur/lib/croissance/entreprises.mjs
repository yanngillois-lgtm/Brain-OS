// Brain OS — Croissance : la fiche de marque et les réglages de chaque entreprise.
import { dateLocale, erreur } from '../base.mjs';
import { ecrireReglage, journaliser, lireReglage, listerEntreprises } from './stockage.mjs';
import { listerCockpits } from '../cockpits.mjs';

/** Les rubriques de la fiche de marque. L'identité visuelle reste dans charte/ : un fait, un seul endroit. */
export const RUBRIQUES = [
  ['description', 'Ce que fait l\'entreprise', 'L\'activité et ce qu\'elle apporte, en deux phrases.'],
  ['positionnement', 'Sa place sur le marché', 'Pour qui, face à qui, et ce qui la rend différente.'],
  ['audiences', 'À qui elle parle', 'Une personne type par ligne.'],
  ['problemes', 'Les problèmes de ses clients', 'Un problème par ligne, avec leurs mots.'],
  ['transformation', 'Le résultat promis', 'Avant → après.'],
  ['offres', 'Ses offres', 'Une offre par ligne : nom, prix, pour qui.'],
  ['ton', 'Le ton', 'Tutoiement ou vouvoiement, sérieux ou léger, direct ou posé.'],
  ['vocabulaire', 'Les mots à utiliser', 'Expressions maison, mots du métier.'],
  ['interdits', 'Ce qu\'il ne faut jamais dire', 'Mots, promesses et sujets à éviter.'],
  ['preuves', 'Les preuves autorisées', 'Témoignages, chiffres et cas clients qu\'on a le droit de citer.'],
];
export const PLATEFORMES = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', blog: 'Blog', newsletter: 'Newsletter' };
export const SOURCES_PUB = { meta: 'Meta Ads (Facebook et Instagram)', google: 'Google Ads', tiktok: 'TikTok Ads', linkedin: 'LinkedIn Ads' };
export const OBJECTIFS = { notoriete: 'Me faire connaître', prospects: 'Trouver des prospects', ventes: 'Vendre', communaute: 'Faire grandir ma communauté' };
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const texte = (v, max = 4000) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);

export function lireMarque(brain, entreprise) {
  const m = lireReglage(brain, entreprise, 'marque', {}) || {};
  const fiche = Object.fromEntries(RUBRIQUES.map(([cle]) => [cle, texte(m[cle])]));
  const remplies = RUBRIQUES.filter(([cle]) => fiche[cle]).length;
  return { ...fiche, maj: m.maj || '', remplies, total: RUBRIQUES.length };
}
export function ecrireMarque(brain, entreprise, changement = {}) {
  const actuelle = lireReglage(brain, entreprise, 'marque', {}) || {};
  for (const [cle] of RUBRIQUES) if (changement[cle] !== undefined) actuelle[cle] = texte(changement[cle]);
  actuelle.maj = dateLocale();
  ecrireReglage(brain, entreprise, 'marque', actuelle);
  journaliser(brain, entreprise, 'marque-modifiee', { rubriques: RUBRIQUES.map(([c]) => c).filter((c) => changement[c] !== undefined) });
  return lireMarque(brain, entreprise);
}

export function lireReglages(brain, entreprise) {
  const r = lireReglage(brain, entreprise, 'reglages', {}) || {};
  const plateformes = (Array.isArray(r.plateformes) ? r.plateformes : []).filter((p) => PLATEFORMES[p]);
  const rythme = {};
  for (const p of plateformes) rythme[p] = Math.min(14, Math.max(0, Number.isFinite(Number(r.rythme && r.rythme[p])) ? Number(r.rythme[p]) : 3));
  return {
    objectif: OBJECTIFS[r.objectif] ? r.objectif : '',
    plateformes, rythme,
    source_organique: plateformes.includes(r.source_organique) ? r.source_organique : (plateformes[0] || ''),
    source_publicite: SOURCES_PUB[r.source_publicite] ? r.source_publicite : '',
    heure: HEURE.test(r.heure || '') ? r.heure : '18:00',
    configure: Boolean(r.configure),
  };
}
export function reglerEntreprise(brain, entreprise, changement = {}) {
  const r = lireReglage(brain, entreprise, 'reglages', {}) || {};
  if (changement.objectif !== undefined) { if (changement.objectif && !OBJECTIFS[changement.objectif]) erreur('Objectif inconnu.'); r.objectif = changement.objectif; }
  if (changement.plateformes !== undefined) {
    if (!Array.isArray(changement.plateformes) || changement.plateformes.some((p) => !PLATEFORMES[p])) erreur('Plateforme inconnue.');
    r.plateformes = [...new Set(changement.plateformes)];
  }
  if (changement.rythme !== undefined) {
    if (!changement.rythme || typeof changement.rythme !== 'object') erreur('Le rythme se donne par plateforme, par exemple {"instagram": 4}.');
    r.rythme = { ...(r.rythme || {}) };
    for (const [p, n] of Object.entries(changement.rythme)) {
      if (!PLATEFORMES[p] || !Number.isInteger(Number(n)) || Number(n) < 0 || Number(n) > 14) erreur('Le rythme est un nombre de contenus par semaine, entre 0 et 14.');
      r.rythme[p] = Number(n);
    }
  }
  if (changement.source_organique !== undefined) { if (changement.source_organique && !PLATEFORMES[changement.source_organique]) erreur('Source organique inconnue.'); r.source_organique = changement.source_organique; }
  if (changement.source_publicite !== undefined) { if (changement.source_publicite && !SOURCES_PUB[changement.source_publicite]) erreur('Source publicitaire inconnue.'); r.source_publicite = changement.source_publicite; }
  if (changement.heure !== undefined) { if (!HEURE.test(changement.heure)) erreur('L\'heure s\'écrit comme 18:00.'); r.heure = changement.heure; }
  r.configure = true;
  ecrireReglage(brain, entreprise, 'reglages', r);
  journaliser(brain, entreprise, 'reglages-modifies', { champs: Object.keys(changement) });
  return lireReglages(brain, entreprise);
}

/** Les entreprises, avec ce qu'il faut pour le sélecteur : marque remplie ou non, cockpit relié ou non. */
export function entreprises(brain) {
  let cockpits = [];
  try { cockpits = listerCockpits(brain); } catch { /* pas de cockpit : ce n'est pas une erreur */ }
  return listerEntreprises(brain).map((e) => {
    const m = lireMarque(brain, e.id); const r = lireReglages(brain, e.id);
    const c = cockpits.find((x) => x.domaine === e.id);
    return { ...e, marque: { remplies: m.remplies, total: m.total }, configure: r.configure, plateformes: r.plateformes, cockpit: c ? { id: c.id, nom: c.nom || c.id } : null };
  });
}
