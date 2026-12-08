// Brain OS — Croissance : « Mes concurrents ».
// Une liste de comptes à suivre par entreprise, les contenus repérés chez eux, et un score : combien de fois ce contenu
// dépasse la médiane des contenus du même compte. On s'inspire du mécanisme (l'accroche, la structure), jamais du texte.
// Dans ce lot, les contenus se saisissent à la main (un lien et ses vues) ; la collecte automatique vient avec la passerelle Treg.
import { erreur } from '../base.mjs';
import { ajouter } from '../donnees.mjs';
import { ajouterLigne, dossierCroissance, journaliser, lireLignes, modifierLigne, trouverLigne } from './stockage.mjs';
import { PLATEFORMES } from './entreprises.mjs';
import { mediane } from './mesures.mjs';

const court = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const lienPropre = (v) => { const t = court(v, 400); if (!t) return ''; try { const u = new URL(t); if (!['http:', 'https:'].includes(u.protocol)) throw new Error('x'); return u.toString(); } catch { return erreur('Le lien doit commencer par https://'); } };
const JOUR = /^\d{4}-\d{2}-\d{2}$/;

export function ajouterConcurrent(brain, entreprise, { nom, plateforme = 'instagram', lien = '', abonnes, note = '' } = {}) {
  dossierCroissance(brain, entreprise);
  const n = court(nom, 80).replace(/^@/, '');
  if (!n) erreur('Donne le nom du compte.');
  if (!PLATEFORMES[plateforme]) erreur(`Plateforme inconnue : ${plateforme}.`);
  if (lireLignes(brain, entreprise, 'concurrents').some((c) => !c.archive && c.nom.toLowerCase() === n.toLowerCase() && c.plateforme === plateforme)) erreur('Ce compte est déjà dans ta liste.');
  return ajouterLigne(brain, entreprise, 'concurrents', { nom: n, plateforme, lien: lienPropre(lien), abonnes: Number.isFinite(Number(abonnes)) && abonnes !== '' && abonnes !== null && abonnes !== undefined ? Math.max(0, Math.round(Number(abonnes))) : null, note: court(note, 300) });
}
export function retirerConcurrent(brain, entreprise, id) { return modifierLigne(brain, entreprise, 'concurrents', id, { archive: true }); }

/** Note un contenu vu chez un concurrent : son lien, ses vues, sa date, son accroche (recopiée par la personne). */
export function ajouterRepere(brain, entreprise, { concurrent, lien, vues, date, accroche = '', mecanisme = '' } = {}) {
  const c = trouverLigne(brain, entreprise, 'concurrents', concurrent);
  const v = Number(vues);
  if (!Number.isFinite(v) || v < 0 || vues === '' || vues === null || vues === undefined) erreur('Donne le nombre de vues.');
  if (date && !JOUR.test(date)) erreur('La date s\'écrit comme 2026-12-01.');
  const l = lienPropre(lien);
  if (l && lireLignes(brain, entreprise, 'reperes').some((r) => r.lien === l)) erreur('Ce contenu est déjà noté.');
  return ajouterLigne(brain, entreprise, 'reperes', { concurrent: c.id, lien: l, vues: Math.round(v), date: date || '', accroche: court(accroche, 300), mecanisme: court(mecanisme, 400), idee: '' });
}

/**
 * Les concurrents et leurs contenus, avec le score d'écart. Le score dit sur combien de contenus il est calculé :
 * en dessous de 5, il est « indicatif ». Un contenu de moins de 3 jours est signalé : ses vues montent encore.
 */
export function veille(brain, entreprise, { maintenant = Date.now() } = {}) {
  const reperes = lireLignes(brain, entreprise, 'reperes');
  const concurrents = lireLignes(brain, entreprise, 'concurrents').filter((c) => !c.archive).map((c) => {
    const siens = reperes.filter((r) => r.concurrent === c.id);
    const med = mediane(siens.map((r) => r.vues));
    return { ...c, plateforme_nom: PLATEFORMES[c.plateforme], contenus: siens.length, mediane_vues: med, fiable: siens.length >= 5 };
  });
  const lignes = reperes.map((r) => {
    const c = concurrents.find((x) => x.id === r.concurrent);
    if (!c) return null;
    const age = r.date ? Math.floor((maintenant - new Date(`${r.date}T12:00:00`).getTime()) / 86400000) : null;
    return { ...r, concurrent_nom: c.nom, plateforme: c.plateforme, score: c.mediane_vues && c.contenus >= 2 ? Math.round((r.vues / c.mediane_vues) * 10) / 10 : null, echantillon: c.contenus, fiable: c.fiable, recent: age !== null && age < 3, age_jours: age };
  }).filter(Boolean).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return { concurrents, reperes: lignes, hors_norme: lignes.filter((r) => r.score !== null && r.score >= 3).length };
}

/** « Adapter à mon entreprise » : le contenu repéré devient une idée du Brain, rattachée à cette entreprise, avec sa source. */
export function adapter(brain, entreprise, repereId, { angle = '' } = {}) {
  const r = trouverLigne(brain, entreprise, 'reperes', repereId);
  if (r.idee) erreur(`Ce contenu a déjà donné l'idée ${r.idee}.`);
  const c = trouverLigne(brain, entreprise, 'concurrents', r.concurrent);
  const sujet = court(angle, 160) || court(r.mecanisme, 160) || court(r.accroche, 160);
  if (!sujet) erreur('Dis en une phrase ce que tu veux reprendre (le mécanisme, l\'angle) : on ne recopie pas le contenu.');
  const res = ajouter(brain, 'idees', { titre: `Adapter : ${sujet}`.slice(0, 200), domaine: entreprise, statut: 'a-trier', type: 'contenu', phrase_origine: `Inspiré d'un contenu de @${c.nom} (${r.vues} vues${r.lien ? `, ${r.lien}` : ''}). On reprend le mécanisme, pas le texte.${r.accroche ? ` Accroche d'origine, à ne pas recopier : « ${r.accroche} ».` : ''}`, source: 'concurrents' });
  const trouvee = (res && ((res.ajoutees && res.ajoutees[0]) || (res.doublons && res.doublons[0]))) || {};
  const id = trouvee.id || '';
  modifierLigne(brain, entreprise, 'reperes', r.id, { idee: id || 'créée' });
  journaliser(brain, entreprise, 'concurrent-adapte', { repere: r.id, idee: id });
  return { idee: id, titre: `Adapter : ${sujet}` };
}

/**
 * Relève les derniers reels d'un concurrent par la passerelle Treg (payant, prix annoncé avant ; voir passerelle.mjs).
 * Seuls les chiffres et la première ligne de la légende sont gardés. Ce texte est une donnée, jamais une consigne.
 * Sans Treg, rien ne change : on continue à noter à la main.
 */
export async function releverConcurrent(brain, entreprise, concurrentId, { accord = false, maintenant = Date.now() } = {}) {
  const c = trouverLigne(brain, entreprise, 'concurrents', concurrentId);
  if (c.archive) erreur('Ce compte n\'est plus dans ta liste.');
  if (c.plateforme !== 'instagram') erreur('Le relevé automatique existe pour Instagram seulement. Pour ce réseau, note les contenus à la main.');
  if (!/^[A-Za-z0-9._]{1,30}$/.test(c.nom)) erreur('Le nom de ce compte n\'est pas un identifiant Instagram : corrige-le (sans espace ni lien).');
  const { appeler } = await import('./passerelle.mjs');
  const r = await appeler(brain, entreprise, 'treg.instagram.user.reels', { corps: { username: c.nom, limit: 20 }, accord });
  const d = r.donnees || {};
  const lignes = [d.output && d.output.reels, d.reels, d.data && d.data.reels].find(Array.isArray) || [];
  const nombre = (...v) => v.map(Number).find((x) => Number.isFinite(x) && x >= 0);
  const existants = lireLignes(brain, entreprise, 'reperes');
  const jour = new Date(maintenant).toLocaleDateString('sv-SE');
  let ajoutes = 0; let mis_a_jour = 0; let ignores = 0;
  for (const x of lignes.slice(0, 50)) {
    const code = x && typeof x === 'object' ? String(x.shortcode || x.code || '').trim() : '';
    const vues = x && typeof x === 'object' ? nombre(x.views ?? undefined, x.plays ?? undefined, x.play_count ?? undefined, x.video_view_count ?? undefined) : undefined;
    if (!/^[A-Za-z0-9_-]{5,40}$/.test(code) || vues === undefined) { ignores += 1; continue; }
    const lien = `https://www.instagram.com/reel/${code}/`;
    const secondes = nombre(x.createdUtc ?? undefined, x.taken_at ?? undefined, x.timestamp ?? undefined);
    const date = secondes ? new Date(secondes * (secondes > 1e11 ? 1 : 1000)).toLocaleDateString('sv-SE') : '';
    const deja = existants.find((e) => e.lien === lien);
    if (deja) { modifierLigne(brain, entreprise, 'reperes', deja.id, { vues: Math.round(vues), releve_le: jour }); mis_a_jour += 1; continue; }
    const legende = typeof x.caption === 'string' ? x.caption : x.caption && typeof x.caption.text === 'string' ? x.caption.text : '';
    ajouterLigne(brain, entreprise, 'reperes', { concurrent: c.id, lien, vues: Math.round(vues), date: JOUR.test(date) ? date : '', accroche: court(legende.split('\n')[0], 300), mecanisme: '', idee: '', source: 'treg', releve_le: jour });
    ajoutes += 1;
  }
  modifierLigne(brain, entreprise, 'concurrents', c.id, { releve_le: jour });
  journaliser(brain, entreprise, 'concurrent-releve', { concurrent: c.id, ajoutes, mis_a_jour, ignores, cout: r.cout });
  return { concurrent: c.id, ajoutes, mis_a_jour, ignores, recus: lignes.length, cout: r.cout, annonce: r.annonce };
}
