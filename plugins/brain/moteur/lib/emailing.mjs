// Brain OS — le pont vers le moteur d'emailing (lot 1) : chaque entreprise dont le dirigeant a dit oui envoie à son
// espace en ligne (l'incubateur, ou tout site qui parle « cockpit-bridge/1 » avec l'action bridge.contexte) un résumé
// AUTORISÉ de ce que le Brain sait d'elle : objectifs, offres, projets en cours, décisions marquées « partage: oui ».
// Ce résumé sert à écrire des newsletters fidèles à l'entreprise ; il ne contient jamais de contact.
//
// Ce qui est où :
// - dans le Brain, 00_systeme/emailing.json : l'adresse du pont et les entreprises dont le partage est accordé. Rien de secret.
// - dans le dossier privé de l'ordinateur (hors du Brain, jamais sauvegardé) : la clé du pont.
// - dans 04_espace-de-travail/emailing-envois.jsonl : le journal des envois (date, entreprise, empreinte, taille), sans contenu.
//
// Ce qui ne sort jamais : la vie perso, les finances, le patrimoine, la santé, l'introspection (parties sensibles), les
// contacts, les tâches, les mails. Seules les entreprises sont partageables, une par une, et seulement par le dirigeant.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { dateLocale, dossierPrive, ecrireJson, enTete, erreur, estSensible, existe, lire, lireJson, slug } from './base.mjs';
import { listerDomaines, listerProjets } from './registre.mjs';
import { appelerPont, cockpitDuDomaine } from './cockpits.mjs';
import { lireTable } from './donnees.mjs';

export const FORMAT = 'brain-contexte/1';
const LIMITES = { objectifs: 6000, liste: 50, nom: 120, resume: 500, type: 40, titre: 200, decision: 1000 };

const fichierLien = (brain) => path.join(brain, '00_systeme', 'emailing.json');
const fichierCle = () => path.join(dossierPrive(), 'emailing', 'cle.json');
const fichierJournal = (brain) => path.join(brain, '04_espace-de-travail', 'emailing-envois.jsonl');

function lireLien(brain) {
  const l = lireJson(fichierLien(brain), null) || {};
  return { url: l.url || null, contrat: l.contrat || null, relie_le: l.relie_le || null, entreprises: l.entreprises && typeof l.entreprises === 'object' ? l.entreprises : {} };
}
function ecrireLien(brain, l) { ecrireJson(fichierLien(brain), l); }
function lireCle() { const c = lireJson(fichierCle(), null); return c && c.cle ? c.cle : null; }
function ecrireCle(cle) {
  fs.mkdirSync(path.dirname(fichierCle()), { recursive: true, mode: 0o700 });
  fs.writeFileSync(fichierCle(), JSON.stringify({ cle, enregistree_le: dateLocale() }, null, 2) + '\n', { mode: 0o600 });
  try { fs.chmodSync(fichierCle(), 0o600); } catch { /* Windows : le dossier personnel suffit */ }
}
function sansPersonne(quoi) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur(`${quoi} seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.`);
}

function verifierAdresse(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { erreur('Adresse du pont invalide. Copie-la telle quelle depuis « Connexion de mon Brain » dans ton espace en ligne.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) erreur('L\'adresse du pont doit commencer par https:// (la clé ne voyage jamais en clair).');
  if (u.username || u.password || u.search || u.hash) erreur('L\'adresse du pont ne doit contenir ni identifiant, ni paramètre : la clé se donne à part.');
  if (u.pathname === '/' || !u.pathname) erreur('C\'est l\'adresse du site, pas celle du pont. Copie l\'adresse complète (ex. https://mon-site.fr/functions/brainBridge).');
  return u.toString();
}
function verifierCle(cle) {
  const c = String(cle || '').trim();
  if (!/^[A-Za-z0-9_\-.]{20,200}$/.test(c)) erreur('Cette clé ne ressemble pas à une clé de pont. Crée-la dans « Connexion de mon Brain » et colle-la sans espace.');
  return c;
}

// L'entreprise du Brain qui correspond à une valeur (dossier, nom ou nom court) ; seules les entreprises se partagent.
function entreprise(brain, valeur) {
  const v = slug(String(valeur || ''));
  const d = v && listerDomaines(brain).find((x) => [x.dossier, x.dossier.replace(/^entreprise-/, ''), slug(x.nom)].includes(v));
  if (!d) erreur('Entreprise inconnue dans ton Brain. Indique-la avec --domaine (son nom ou son dossier).');
  if (d.type !== 'entreprise' || estSensible(d.chemin)) erreur('Seule une entreprise se partage : ta vie perso, tes finances et ton patrimoine ne sortent jamais du Brain.');
  return d;
}

// ---------- Ce qui part : le résumé autorisé ----------

// Retire des textes ce qui ne doit jamais partir : adresses mail, téléphones, clés.
export function nettoyer(texte, max) {
  let t = String(texte ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[adresse masquée]')
    .replace(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, '[téléphone masqué]')
    .replace(/\b(?:sk|pk|rk|ghp|gho|xox[abp]|bos|AKIA)[-_A-Za-z0-9]{12,}\b/g, '[clé masquée]')
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, '[clé masquée]')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (max && t.length > max) t = t.slice(0, max - 1).trimEnd() + '…';
  return t;
}
const empreinte = (texte) => crypto.createHash('sha256').update(texte).digest('hex');

// Les décisions d'un fichier decisions.md que le dirigeant a marquées « - partage: oui » et qui sont encore actives.
function decisionsPartagees(texte) {
  const sortie = [];
  const blocs = String(texte).split(/\r?\n(?=## \d{4}-\d{2}-\d{2} )/);
  for (const b of blocs) {
    const m = /^## (\d{4}-\d{2}-\d{2}) (.+)/.exec(b.trim());
    if (!m) continue;
    const champ = (nom) => { const x = new RegExp(`^- ${nom}\\s*:\\s*(.+)$`, 'im').exec(b); return x ? x[1].trim() : ''; };
    if (!/^oui$/i.test(champ('partage'))) continue;
    if (champ('statut') && !/^active$/i.test(champ('statut'))) continue;
    sortie.push({ date: m[1], titre: nettoyer(m[2], LIMITES.titre), decision: nettoyer(champ('Décision') || champ('Decision'), LIMITES.decision) });
  }
  return sortie;
}

/** Construit le résumé autorisé d'une entreprise, sans rien envoyer. */
export function construireContexte(brain, domaine) {
  const d = entreprise(brain, domaine);
  const sources = [];
  const lu = (relatif) => {
    if (estSensible(relatif)) return null;
    const f = path.join(brain, relatif);
    if (!existe(f)) return null;
    const t = lire(f);
    sources.push({ chemin: relatif, empreinte: empreinte(t) });
    return t;
  };

  const objectifsBruts = lu(`${d.chemin}/departements/direction/objectifs.md`);
  const objectifs = objectifsBruts ? nettoyer(enTete(objectifsBruts).corps, LIMITES.objectifs) : '';

  // Les offres : pour une entreprise qui a son cockpit, elles vivent dans le cockpit (rien à recopier ici).
  const offres = cockpitDuDomaine(brain, d.dossier) ? [] : lireTable(brain, 'produits')
    .filter((p) => p.domaine === d.dossier && String(p.statut || '') !== 'archive')
    .slice(0, LIMITES.liste)
    .map((p) => ({
      nom: nettoyer(p.nom, LIMITES.nom),
      prix: Number.isFinite(Number(p.prix)) && p.prix !== '' && p.prix != null ? Number(p.prix) : null,
      type: nettoyer(p.type, LIMITES.type),
      statut: nettoyer(p.statut, LIMITES.type),
      description: nettoyer(p.description, LIMITES.resume),
    }));

  const projets = [];
  const decisions = [];
  const d0 = lu(`${d.chemin}/decisions.md`);
  if (d0) decisions.push(...decisionsPartagees(d0));
  for (const p of listerProjets(brain).filter((x) => x.domaine === d.dossier)) {
    if (estSensible(p.chemin)) continue;
    const t = lu(`${p.chemin}/projet.md`);
    const f = t ? enTete(t).donnees : {};
    const statut = String(f.statut || p.statut || 'actif');
    if (/^(termine|terminé|archive|archivé|abandonne|abandonné)$/i.test(statut)) continue;
    const resume = /^projet vierge$/i.test(String(f.resume || '').trim()) ? '' : f.resume;
    if (projets.length < LIMITES.liste) projets.push({ nom: nettoyer(f.nom || p.nom, LIMITES.nom), resume: nettoyer(resume, LIMITES.resume), statut: nettoyer(statut, LIMITES.type), echeance: f.echeance ? String(f.echeance).slice(0, 20) : null });
    const dp = lu(`${p.chemin}/decisions.md`);
    if (dp) decisions.push(...decisionsPartagees(dp));
  }

  const corps = {
    format: FORMAT,
    entreprise: { id: slug(d.dossier.replace(/^entreprise-/, '')).slice(0, 80), nom: nettoyer(d.nom, LIMITES.nom) },
    objectifs,
    offres,
    projets,
    decisions: decisions.slice(0, LIMITES.liste),
    sources: sources.slice(0, 200),
  };
  // L'empreinte ne dépend que du contenu : un résumé inchangé n'est pas recopié en ligne.
  return { ...corps, genere_le: new Date().toISOString(), empreinte: empreinte(JSON.stringify(corps)) };
}

// ---------- Relier, accorder le partage, envoyer ----------

/** Relie le Brain à son espace en ligne (pont + clé). Vérifie que le pont accepte bridge.contexte. */
export async function relier(brain, { url, cle }) {
  sansPersonne('Le pont de l\'emailing se relie');
  const adresse = verifierAdresse(url);
  const k = verifierCle(cle);
  const r = await appelerPont(adresse, k, { action: 'bridge.hello' });
  if (!r.ok) erreur(`Le pont a refusé la connexion : ${r.message}`);
  if (!String(r.corps.contract || '').startsWith('cockpit-bridge/1')) erreur('Ce site ne parle pas le contrat cockpit-bridge/1.');
  if (!(r.corps.actions || []).includes('bridge.contexte')) erreur('Ce site ne sait pas recevoir le résumé des entreprises (action bridge.contexte absente).');
  const l = lireLien(brain);
  ecrireLien(brain, { ...l, url: adresse, contrat: String(r.corps.contract), relie_le: dateLocale() });
  ecrireCle(k);
  return { relie: true, url: adresse, app: r.corps.app || null, note: 'La clé est gardée dans le dossier privé de cet ordinateur, jamais dans ton Brain. Rien n\'est encore partagé : accorde le partage entreprise par entreprise (« emailing partager --domaine … »).' };
}

/** Accorde (ou retire) le partage d'une entreprise. Seulement par le dirigeant. */
export function partager(brain, domaine, oui = true) {
  sansPersonne(oui ? 'Le partage d\'une entreprise s\'accorde' : 'Le partage d\'une entreprise se retire');
  const d = entreprise(brain, domaine);
  const l = lireLien(brain);
  const entreprises = { ...l.entreprises };
  if (oui) entreprises[d.dossier] = { partage: true, depuis: dateLocale() };
  else delete entreprises[d.dossier];
  ecrireLien(brain, { ...l, entreprises });
  return { entreprise: d.nom, partage: oui, note: oui ? 'Son résumé partira au prochain envoi (« emailing envoyer », ou le bouton Synchroniser). Vérifie d\'abord avec « emailing apercu ».' : 'Plus rien ne partira pour elle. Ce qui a déjà été envoyé reste dans ton espace en ligne : supprime-le là-bas si tu le souhaites.' };
}

/** Ce qui partirait pour une entreprise, exactement. */
export function apercu(brain, domaine) {
  const c = construireContexte(brain, domaine);
  const accorde = Boolean(lireLien(brain).entreprises[entreprise(brain, domaine).dossier]);
  return { partage_accorde: accorde, octets: Buffer.byteLength(JSON.stringify(c)), contexte: c };
}

function noter(brain, ligne) {
  const f = fichierJournal(brain);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.appendFileSync(f, JSON.stringify({ date: new Date().toISOString(), ...ligne }) + '\n');
}

/** Envoie le résumé de chaque entreprise accordée (ou d'une seule). Fonctionne aussi depuis une routine : n'envoie que ce que le dirigeant a accordé. */
export async function envoyer(brain, { domaine } = {}) {
  const l = lireLien(brain);
  if (!l.url) erreur('Le Brain n\'est relié à aucun espace en ligne. Relie-le d\'abord : « emailing relier --url … --cle @fichier ».');
  const cle = lireCle();
  if (!cle) erreur('La clé du pont n\'est pas sur cet ordinateur. Relie de nouveau le Brain.');
  let cibles = Object.keys(l.entreprises).filter((k) => l.entreprises[k] && l.entreprises[k].partage);
  if (domaine) {
    const d = entreprise(brain, domaine);
    if (!cibles.includes(d.dossier)) erreur(`Le partage n'est pas accordé pour « ${d.nom} ». Accorde-le d'abord : « emailing partager --domaine ${d.dossier} ».`);
    cibles = [d.dossier];
  }
  const connues = new Set(listerDomaines(brain).map((d) => d.dossier));
  const faits = []; const erreurs = [];
  for (const dossier of cibles) {
    if (!connues.has(dossier)) { erreurs.push({ entreprise: dossier, erreur: 'entreprise introuvable dans le Brain' }); continue; }
    let contexte;
    try { contexte = construireContexte(brain, dossier); } catch (e) { erreurs.push({ entreprise: dossier, erreur: e.message }); continue; }
    const octets = Buffer.byteLength(JSON.stringify(contexte));
    const r = await appelerPont(l.url, cle, { action: 'bridge.contexte', contexte });
    if (r.ok) {
      const recu = r.corps.recu || {};
      faits.push({ entreprise: contexte.entreprise.nom, version: recu.version ?? null, identique: Boolean(recu.identique), octets });
      noter(brain, { entreprise: dossier, statut: 'ok', version: recu.version ?? null, identique: Boolean(recu.identique), octets, empreinte: contexte.empreinte });
    } else {
      erreurs.push({ entreprise: contexte.entreprise.nom, erreur: r.message, statut: r.statut });
      noter(brain, { entreprise: dossier, statut: r.statut, octets, empreinte: contexte.empreinte });
    }
  }
  return { envoyes: faits.length, faits, erreurs };
}

/** L'état du pont : relié ou non, entreprises accordées, dernier envoi de chacune. */
export function etatEmailing(brain) {
  const l = lireLien(brain);
  const derniers = {};
  if (existe(fichierJournal(brain))) {
    for (const ligne of lire(fichierJournal(brain)).split('\n')) {
      if (!ligne.trim()) continue;
      try { const x = JSON.parse(ligne); derniers[x.entreprise] = x; } catch { /* ligne abîmée */ }
    }
  }
  const noms = Object.fromEntries(listerDomaines(brain).map((d) => [d.dossier, d.nom]));
  return {
    relie: Boolean(l.url && lireCle()),
    url: l.url,
    relie_le: l.relie_le,
    entreprises: Object.keys(l.entreprises).map((k) => ({ dossier: k, nom: noms[k] || k, depuis: l.entreprises[k].depuis, dernier_envoi: derniers[k] ? { date: derniers[k].date, statut: derniers[k].statut, version: derniers[k].version ?? null } : null })),
  };
}

/** Retire le lien (adresse et clé). Les entreprises accordées restent notées, au cas où tu relies de nouveau. */
export function delier(brain) {
  sansPersonne('Le pont de l\'emailing se retire');
  const l = lireLien(brain);
  ecrireLien(brain, { ...l, url: null, contrat: null, relie_le: null });
  try { fs.rmSync(fichierCle(), { force: true }); } catch { /* déjà absente */ }
  return { delie: true, note: 'La clé est retirée de cet ordinateur. Révoque-la aussi dans ton espace en ligne.' };
}
