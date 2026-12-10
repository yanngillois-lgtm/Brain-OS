// Brain OS — l'identité de chaque entreprise dans l'interface : son logo, sa couleur, son sigle, sa phrase, son site.
//
// Elle vit avec la charte de l'entreprise : 01_domaines/<domaine>/charte/identite.json, et le logo dans charte/logos/.
// Un logo remplacé ou retiré n'est jamais effacé : il part dans charte/logos/archives/.
import fs from 'node:fs';
import path from 'node:path';
import { ecrireJson, erreur, lireJson } from './base.mjs';
import { listerDomaines } from './registre.mjs';

const COULEUR = /^#[0-9a-f]{6}$/i;
// Une couleur d'office pour chaque entreprise, selon son rang : deux entreprises ne se confondent pas, même sans réglage.
export const TEINTES = ['#7c5cff', '#ff8a3d', '#22b8a7', '#ff5fa2', '#3d9bff', '#e0b100', '#4ade80', '#ef6461'];
const LOGO_MAX = 400 * 1024;
const FORMATS = [
  ['png', 'image/png', (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['jpg', 'image/jpeg', (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['webp', 'image/webp', (b) => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
];

const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function entreprise(brain, domaine) {
  const d = listerDomaines(brain).find((x) => x.dossier === domaine && x.type === 'entreprise');
  return d || erreur('Entreprise inconnue.');
}
const dossierCharte = (brain, d) => path.join(brain, '01_domaines', d.dossier, 'charte');
const fichier = (brain, d) => path.join(dossierCharte(brain, d), 'identite.json');
function teinteParDefaut(brain, d) {
  const rang = listerDomaines(brain).filter((x) => x.type === 'entreprise').map((x) => x.dossier).sort().indexOf(d.dossier);
  return TEINTES[Math.max(0, rang) % TEINTES.length];
}
function sigleParDefaut(nom) {
  const mots = String(nom).replace(/[^\p{L}\p{N}\s.-]/gu, ' ').split(/[\s.-]+/).filter(Boolean);
  return (mots.length > 1 ? mots.slice(0, 3).map((m) => m[0]).join('') : (mots[0] || '?').slice(0, 2)).toUpperCase();
}
function lienPropre(v) {
  const t = String(v || '').trim(); if (!t) return '';
  const complet = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try { const u = new URL(complet); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error(); return u.href.replace(/\/$/, '').slice(0, 200); } catch { return erreur('L\'adresse du site n\'est pas valable.'); }
}
function fichierLogo(brain, d, nom) {
  if (!/^logo\.(png|jpg|webp)$/.test(nom || '')) return '';
  const f = path.join(dossierCharte(brain, d), 'logos', nom);
  return fs.existsSync(f) ? f : '';
}

/** L'identité d'une entreprise, telle que l'interface l'affiche. Le logo est rendu prêt à afficher. */
export function identite(brain, domaine, { avecLogo = true } = {}) {
  const d = typeof domaine === 'string' ? entreprise(brain, domaine) : domaine;
  const i = lireJson(fichier(brain, d), null) || {};
  const f = fichierLogo(brain, d, i.logo);
  let logo = '';
  if (f && avecLogo) { const b = fs.readFileSync(f); const format = FORMATS.find(([, , ok]) => ok(b)); if (format && b.length <= LOGO_MAX) logo = `data:${format[1]};base64,${b.toString('base64')}`; }
  return { couleur: COULEUR.test(i.couleur || '') ? i.couleur.toLowerCase() : teinteParDefaut(brain, d), couleur_choisie: COULEUR.test(i.couleur || ''), sigle: texte(i.sigle, 3) || sigleParDefaut(d.nom), sigle_choisi: Boolean(texte(i.sigle, 3)),
    phrase: texte(i.phrase, 120), site: typeof i.site === 'string' ? i.site : '', a_un_logo: Boolean(f), logo };
}
/** Règle l'identité d'une entreprise. Seuls les champs donnés changent ; un champ vide revient au réglage par défaut. */
export function reglerIdentite(brain, domaine, c = {}) {
  const d = entreprise(brain, domaine);
  const i = lireJson(fichier(brain, d), null) || {};
  if (c.couleur !== undefined) { const v = String(c.couleur || '').trim(); if (v && !COULEUR.test(v)) erreur('La couleur s\'écrit comme #7c5cff.'); i.couleur = v.toLowerCase(); }
  if (c.sigle !== undefined) i.sigle = texte(c.sigle, 3).toUpperCase();
  if (c.phrase !== undefined) i.phrase = texte(c.phrase, 120);
  if (c.site !== undefined) i.site = lienPropre(c.site);
  i.modifie_le = new Date().toISOString();
  fs.mkdirSync(dossierCharte(brain, d), { recursive: true });
  ecrireJson(fichier(brain, d), i);
  return identite(brain, d);
}
function archiverLogo(brain, d, nom) {
  const f = fichierLogo(brain, d, nom); if (!f) return;
  const archives = path.join(dossierCharte(brain, d), 'logos', 'archives'); fs.mkdirSync(archives, { recursive: true });
  const ext = path.extname(f); const tampon = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  fs.renameSync(f, path.join(archives, `logo-${tampon}${ext}`));
}
/** Pose le logo d'une entreprise (PNG, JPEG ou WebP). L'ancien logo part dans les archives de la charte. */
export function poserLogo(brain, domaine, donnees) {
  const d = entreprise(brain, domaine);
  const brut = String(donnees || '').replace(/^data:[^,]*,/, '');
  if (!brut || !/^[A-Za-z0-9+/=\s]+$/.test(brut)) erreur('Image illisible.');
  const b = Buffer.from(brut, 'base64');
  if (b.length > LOGO_MAX) erreur('Ce logo est trop lourd : 400 Ko au maximum.');
  const format = FORMATS.find(([, , ok]) => ok(b));
  if (!format) erreur('Le logo doit être une image PNG, JPEG ou WebP.');
  const i = lireJson(fichier(brain, d), null) || {};
  archiverLogo(brain, d, i.logo);
  const dossier = path.join(dossierCharte(brain, d), 'logos'); fs.mkdirSync(dossier, { recursive: true });
  i.logo = `logo.${format[0]}`; i.modifie_le = new Date().toISOString();
  fs.writeFileSync(path.join(dossier, i.logo), b);
  ecrireJson(fichier(brain, d), i);
  return identite(brain, d);
}
/** Retire le logo : le fichier part dans les archives de la charte, l'entreprise retrouve son sigle. */
export function retirerLogo(brain, domaine) {
  const d = entreprise(brain, domaine);
  const i = lireJson(fichier(brain, d), null) || {};
  archiverLogo(brain, d, i.logo);
  delete i.logo; i.modifie_le = new Date().toISOString();
  fs.mkdirSync(dossierCharte(brain, d), { recursive: true });
  ecrireJson(fichier(brain, d), i);
  return identite(brain, d);
}
/** Toutes les identités, par dossier d'entreprise. */
export function identites(brain, options) {
  return Object.fromEntries(listerDomaines(brain).filter((d) => d.type === 'entreprise').map((d) => [d.dossier, identite(brain, d, options)]));
}
