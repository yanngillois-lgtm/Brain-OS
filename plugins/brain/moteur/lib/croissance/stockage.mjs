// Brain OS — Croissance : où vivent les données d'une entreprise.
// Tout ce qui touche à une entreprise est dans SON dossier (01_domaines/<entreprise>/croissance/). Chaque fonction
// prend l'entreprise en argument et ne lit que ce dossier : c'est ce qui empêche deux entreprises de se mélanger.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dateLocale, ecrire, ecrireJson, erreur, existe, lire, lireJson } from '../base.mjs';
import { listerDomaines } from '../registre.mjs';

export const TABLEAUX = { campagnes: 'cp', declinaisons: 'dc', publications: 'pb', validations: 'va', medias: 'md', montages: 'mt', clips: 'cl', commentaires: 'cm', mesures: 'ms', concurrents: 'cc', reperes: 'rp', pubs: 'pu', propositions: 'pr', essais: 'es', recommandations: 'rc' };
const NOM_DOMAINE = /^entreprise-[a-z0-9-]{1,60}$/;

/** Les entreprises du Brain (les domaines « entreprise-… »), dans l'ordre du dossier. */
export function listerEntreprises(brain) {
  return listerDomaines(brain).filter((d) => NOM_DOMAINE.test(d.dossier)).map((d) => ({ id: d.dossier, nom: d.nom, resume: d.resume }));
}
/** Vérifie que l'entreprise existe et rend son dossier « croissance ». Un nom inventé ou un chemin piégé est refusé. */
export function dossierCroissance(brain, entreprise) {
  if (typeof entreprise !== 'string' || !NOM_DOMAINE.test(entreprise)) erreur('Indique l\'entreprise, par exemple « entreprise-mon-activite ».');
  const racine = path.join(brain, '01_domaines', entreprise);
  if (!existe(path.join(racine, 'domaine.md'))) erreur(`L'entreprise « ${entreprise} » n'existe pas dans ce Brain.`);
  return path.join(racine, 'croissance');
}
const fichier = (brain, entreprise, tableau) => {
  if (!TABLEAUX[tableau]) erreur(`Tableau inconnu : ${tableau}.`);
  return path.join(dossierCroissance(brain, entreprise), `${tableau}.jsonl`);
};

export function lireLignes(brain, entreprise, tableau) {
  const f = fichier(brain, entreprise, tableau);
  if (!existe(f)) return [];
  return lire(f).split(/\r?\n/).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
export function ecrireLignes(brain, entreprise, tableau, lignes) {
  ecrire(fichier(brain, entreprise, tableau), lignes.map((l) => JSON.stringify(l)).join('\n') + (lignes.length ? '\n' : ''), { ecraser: true });
}
export function ajouterLigne(brain, entreprise, tableau, objet) {
  const lignes = lireLignes(brain, entreprise, tableau);
  const prefixe = TABLEAUX[tableau];
  const max = lignes.reduce((m, l) => Math.max(m, Number(String(l.id || '').split('-')[1]) || 0), 0);
  const ligne = { id: `${prefixe}-${String(max + 1).padStart(4, '0')}`, ...objet, cree: dateLocale(), maj: dateLocale() };
  lignes.push(ligne);
  ecrireLignes(brain, entreprise, tableau, lignes);
  return ligne;
}
export function trouverLigne(brain, entreprise, tableau, id) {
  const l = lireLignes(brain, entreprise, tableau).find((x) => x.id === id);
  if (!l) erreur(`Je ne trouve pas « ${id} » dans cette entreprise.`);
  return l;
}
export function modifierLigne(brain, entreprise, tableau, id, changement) {
  const lignes = lireLignes(brain, entreprise, tableau);
  const l = lignes.find((x) => x.id === id);
  if (!l) erreur(`Je ne trouve pas « ${id} » dans cette entreprise.`);
  Object.assign(l, changement, { id: l.id, maj: dateLocale() });
  ecrireLignes(brain, entreprise, tableau, lignes);
  return l;
}

export function lireReglage(brain, entreprise, nom, defaut) {
  return lireJson(path.join(dossierCroissance(brain, entreprise), `${nom}.json`), defaut);
}
export function ecrireReglage(brain, entreprise, nom, objet) {
  const d = dossierCroissance(brain, entreprise);
  fs.mkdirSync(d, { recursive: true });
  ecrireJson(path.join(d, `${nom}.json`), objet);
  return objet;
}

export const empreinte = (texte) => `sha256:${crypto.createHash('sha256').update(String(texte), 'utf8').digest('hex')}`;

/** Chaque action qui compte (valider, planifier, lancer l'assistant) laisse une ligne dans le journal des actions. Jamais de secret. */
export function journaliser(brain, entreprise, action, detail = {}) {
  const f = path.join(brain, '04_espace-de-travail/actions.jsonl');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(f, `${JSON.stringify({ t: 'croissance', quand: new Date().toISOString(), entreprise, action, ...detail })}\n`);
}
