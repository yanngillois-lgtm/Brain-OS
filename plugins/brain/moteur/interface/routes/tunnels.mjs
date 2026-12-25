// Brain OS — l'interface : les routes de la bibliothèque des tunnels concurrents (/api/v1/tunnels…).
// Elles ne font que passer par lib/tunnels.mjs, qui vérifie chaque lien et chaque nom avant de toucher au disque ou au réseau.
// Rend `undefined` si l'adresse n'est pas une des siennes.
import { ErreurBrain } from '../../lib/base.mjs';
import { ajouterPage, archiver, capturer, capturerManquantes, creer, deplacerPage, fichierApercu, lire, lister, listerArchives, modifier, modifierPage, restaurer, retirerPage, scanner } from '../../lib/tunnels.mjs';

export const RACINE_TUNNELS = '/api/v1/tunnels';
/** L'adresse qu'une balise <img> doit pouvoir lire : elle accepte le code d'accès dans l'adresse. */
export const APERCU_TUNNEL = `${RACINE_TUNNELS}/apercu`;

const texte = (x, max = 400) => typeof x === 'string' && x.length <= max;
const invalide = () => { throw new ErreurBrain('Demande invalide.'); };

export function lireTunnels(brain, chemin, params) {
  if (chemin === RACINE_TUNNELS) return lister(brain);
  if (chemin === `${RACINE_TUNNELS}/fiche`) return lire(brain, String(params.get('id') || '').slice(0, 100));
  if (chemin === `${RACINE_TUNNELS}/archives`) return { archives: listerArchives(brain) };
  return undefined;
}
export function apercuAEnvoyer(brain, params) {
  return fichierApercu(brain, String(params.get('tunnel') || '').slice(0, 100), String(params.get('page') || '').slice(0, 20));
}

export async function ecrireTunnels(brain, chemin, corps) {
  const c = corps && typeof corps === 'object' && !Array.isArray(corps) ? corps : {};
  const id = () => (texte(c.id, 100) ? c.id : invalide());
  const page = () => (texte(c.page, 20) ? c.page : invalide());
  const etiquettes = () => (c.etiquettes === undefined ? undefined : Array.isArray(c.etiquettes) && c.etiquettes.length <= 40 && c.etiquettes.every((e) => texte(e, 80)) ? c.etiquettes : invalide());
  if (chemin === `${RACINE_TUNNELS}/creer`) {
    if (!texte(c.proprietaire, 200) || (c.nom !== undefined && !texte(c.nom, 200)) || (c.niche !== undefined && !texte(c.niche, 120)) || (c.notes !== undefined && !texte(c.notes, 4000))) invalide();
    if (c.pages !== undefined && !(Array.isArray(c.pages) && c.pages.length <= 30 && c.pages.every((p) => texte(p, 1500)))) invalide();
    const f = creer(brain, { proprietaire: c.proprietaire, nom: c.nom, niche: c.niche, notes: c.notes, etiquettes: etiquettes(), pages: c.pages || [] });
    capturerManquantes(brain, f.id).catch(() => {});
    return lire(brain, f.id);
  }
  if (chemin === `${RACINE_TUNNELS}/modifier`) {
    const ch = {};
    for (const [k, max] of [['proprietaire', 200], ['nom', 200], ['niche', 120], ['notes', 4000]]) if (c[k] !== undefined) { if (!texte(c[k], max)) invalide(); ch[k] = c[k]; }
    if (c.etiquettes !== undefined) ch.etiquettes = etiquettes();
    modifier(brain, id(), ch);
    return lire(brain, c.id);
  }
  if (chemin === `${RACINE_TUNNELS}/page/ajouter`) {
    if (!texte(c.url, 1500) || (c.position !== undefined && !Number.isInteger(c.position))) invalide();
    const r = ajouterPage(brain, id(), { url: c.url, position: c.position });
    capturer(brain, c.id, r.page.id).catch(() => {});
    return lire(brain, c.id);
  }
  if (chemin === `${RACINE_TUNNELS}/page/modifier`) {
    if ((c.type !== undefined && !texte(c.type, 40)) || (c.url !== undefined && !texte(c.url, 1500))) invalide();
    const avant = lire(brain, id()).pages.find((p) => p.id === page());
    modifierPage(brain, c.id, c.page, { type: c.type, url: c.url });
    if (avant && c.url !== undefined && lire(brain, c.id).pages.find((p) => p.id === c.page).url !== avant.url) capturer(brain, c.id, c.page).catch(() => {});
    return lire(brain, c.id);
  }
  if (chemin === `${RACINE_TUNNELS}/page/deplacer`) { if (!Number.isInteger(c.vers)) invalide(); deplacerPage(brain, id(), page(), c.vers); return lire(brain, c.id); }
  if (chemin === `${RACINE_TUNNELS}/page/retirer`) { retirerPage(brain, id(), page()); return lire(brain, c.id); }
  if (chemin === `${RACINE_TUNNELS}/page/capturer`) {
    capturer(brain, id(), page(), { forcerOg: c.og === true }).catch(() => {});
    return lire(brain, c.id);
  }
  if (chemin === `${RACINE_TUNNELS}/scanner`) {
    // Le scan coûte : la demande doit dire que la personne a vu le coût et l'a accepté.
    const r = scanner(brain, id(), { confirme: c.confirme === true });
    r.fini.catch(() => {});
    return lire(brain, c.id);
  }
  if (chemin === `${RACINE_TUNNELS}/archiver`) { if (c.confirme !== true) invalide(); return archiver(brain, id()); }
  if (chemin === `${RACINE_TUNNELS}/restaurer`) { if (!texte(c.nom, 120)) invalide(); return restaurer(brain, c.nom); }
  return undefined;
}
