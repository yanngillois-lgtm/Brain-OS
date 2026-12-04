// Le pont du cockpit central (contrat brain-pont/1).
//
// Le cockpit central est un site en ligne (l'incubateur Infopreneur 3.0, ou tout site qui parle ce contrat). Quand la
// personne l'ouvre sur SON ordinateur, la page lit directement ce Brain par l'interface locale (127.0.0.1) :
// - rien ne passe par internet : le navigateur lit l'ordinateur, le site ne reçoit ni ne garde ces données ;
// - sur un autre appareil, le pont ne répond pas : la vie et le patrimoine restent fermés en ligne ;
// - tout est en lecture : le cockpit central ne modifie rien dans le Brain ;
// - seule l'adresse (origine) choisie par la personne est acceptée, avec une clé dont le Brain ne garde que l'empreinte ;
// - la vie, la santé, les finances et le patrimoine ne sont servis que si la personne y a consenti.
//
// La clé et les origines vivent dans le dossier privé de l'ordinateur (hors du Brain, jamais sauvegardé sur GitHub).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config, dateLocale, dossierPrive, erreur, existe, lire, lireJson, ecrireJson, parcourir, rel, versionMoteur } from './base.mjs';
import { lister } from './donnees.mjs';

export const CONTRAT = 'brain-pont/1';
const fichierPont = () => path.join(dossierPrive(), 'pont.json');
const empreinte = (cle) => crypto.createHash('sha256').update(String(cle)).digest('hex');

// Une origine = un site en https (ou une page locale pour les essais), sans chemin ni paramètre.
export function normaliserOrigine(valeur) {
  let u;
  try { u = new URL(String(valeur || '').trim()); } catch { erreur('Adresse du cockpit invalide. Donne l\'adresse du site, par exemple https://mon-cockpit.fr'); }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) erreur('L\'adresse du cockpit doit commencer par https://.');
  if (u.username || u.password) erreur('L\'adresse du cockpit ne doit contenir aucun identifiant.');
  return u.origin;
}

export function lirePont() { return lireJson(fichierPont(), null); }

// État sans secret : ce que l'interface et la commande peuvent montrer.
export function etatPont() {
  const p = lirePont();
  if (!p) return { contrat: CONTRAT, actif: false, origines: [] };
  return { contrat: CONTRAT, actif: true, origines: p.origines || [], cree_le: p.cree_le || '', dernier_acces: p.dernier_acces || '' };
}

function refuserAutomatique() {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Relier le cockpit central se fait seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.');
}

// Crée une nouvelle clé (l'ancienne cesse de marcher) et autorise une origine. Rend la clé UNE fois : à l'appelant de la
// montrer à la personne sans la recopier ailleurs.
export function activerPont({ origine } = {}) {
  refuserAutomatique();
  const o = normaliserOrigine(origine);
  const avant = lirePont() || {};
  const origines = Array.from(new Set([...(avant.origines || []), o]));
  const cle = crypto.randomBytes(32).toString('base64url');
  fs.mkdirSync(dossierPrive(), { recursive: true });
  ecrireJson(fichierPont(), { contrat: CONTRAT, origines, empreinte: empreinte(cle), cree_le: dateLocale() });
  try { fs.chmodSync(fichierPont(), 0o600); } catch { /* Windows : le dossier privé est déjà celui de la personne */ }
  return { ...etatPont(), cle };
}

export function retirerOrigine(origine) {
  refuserAutomatique();
  const p = lirePont();
  if (!p) erreur('Aucun cockpit central n\'est relié.');
  const o = normaliserOrigine(origine);
  ecrireJson(fichierPont(), { ...p, origines: (p.origines || []).filter((x) => x !== o) });
  return etatPont();
}

export function couperPont() {
  refuserAutomatique();
  if (existe(fichierPont())) fs.rmSync(fichierPont());
  return etatPont();
}

export function origineAutorisee(origine) {
  const p = lirePont();
  return Boolean(p && origine && (p.origines || []).includes(origine));
}

export function cleValide(cle) {
  const p = lirePont();
  if (!p || !p.empreinte || typeof cle !== 'string' || cle.length < 20 || cle.length > 200) return false;
  const a = Buffer.from(empreinte(cle)); const b = Buffer.from(p.empreinte);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function noterAcces() {
  const p = lirePont();
  if (p && p.dernier_acces !== dateLocale()) ecrireJson(fichierPont(), { ...p, dernier_acces: dateLocale() });
}

// ---------- Les données servies ----------

const consenti = (brain, partie) => {
  const c = (config(brain).consentements || {})[partie];
  return Boolean(c && c.accord === 'oui');
};

// Le fournisseur d'une IA générative, à partir du nom de l'outil noté dans la médiathèque.
const FOURNISSEURS = [
  ['anthropic', 'Claude (Anthropic)', /claude|anthropic|sonnet|opus|haiku|fable/i],
  ['google', 'Gemini (Google)', /gemini|imagen|veo|nano ?banana|google/i],
  ['openai', 'OpenAI', /chatgpt|gpt|dall-?e|sora|openai|codex/i],
  ['midjourney', 'Midjourney', /midjourney/i],
  ['higgsfield', 'Higgsfield', /higgsfield/i],
  ['runway', 'Runway', /runway/i],
  ['elevenlabs', 'ElevenLabs', /eleven ?labs/i],
  ['mistral', 'Mistral', /mistral|le chat/i],
  ['canva', 'Canva', /canva/i],
  ['base44', 'Base44', /base44|studio ia/i],
];
export function fournisseurIA(outil) {
  const t = String(outil || '');
  for (const [id, nom, re] of FOURNISSEURS) if (re.test(t)) return { id, nom };
  return t ? { id: 'autre', nom: 'Autre IA' } : { id: 'aucun', nom: 'Sans IA' };
}

function lireJsonl(f) {
  if (!existe(f)) return [];
  return lire(f).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

function medias(brain) {
  const racine = path.join(brain, '02_partage/mediatheque');
  if (!existe(racine)) return [];
  const lignes = [];
  for (const { abs: f, dossier: estDossier } of parcourir(racine, { profondeurMax: 6 })) {
    if (estDossier || path.basename(f) !== 'catalogue.jsonl') continue;
    const dossier = rel(brain, path.dirname(f)).replace(/^02_partage\/mediatheque\/?/, '');
    const [domaine = 'commun', projet = ''] = dossier.split('/');
    for (const m of lireJsonl(f)) {
      // Seulement la description : ni le fichier, ni les personnes, ni le contenu.
      lignes.push({
        fichier: path.basename(String(m.fichier || '')), type: m.type || '', sujet: m.sujet || '', mots_cles: Array.isArray(m.mots_cles) ? m.mots_cles.slice(0, 8) : [],
        origine: m.origine || '', outil: m.outil || '', fournisseur: fournisseurIA(m.origine === 'genere' ? m.outil : '').id,
        droits: m.droits || '', date: m.date || '', domaine, projet: projet === 'marque' ? '' : projet,
      });
    }
  }
  return lignes.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 500);
}

function outils(brain) {
  const o = lireJson(path.join(brain, '00_systeme/outils/outils.json'), { outils: [] }).outils || [];
  return o.map((x) => ({ nom: x.nom, etat: x.etat || '', cli: x.cli || '', skill: x.skill || '', sert_a: x.sert_a || '' }));
}

// Les revenus : ceux des entreprises (lus dans leur cockpit ou dans le tableau « ventes ») et, si la personne y a
// consenti, ses revenus perso déclarés. Montants en centimes d'euro. Une entreprise non mesurée vaut null, pas 0.
async function revenus(brain) {
  const { vueDirigeant } = await import('./cockpits.mjs');
  const v = vueDirigeant(brain);
  const depuis = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const entreprises = v.entreprises.map((e) => {
    if (e.cockpit) {
      const ca = (e.cockpit.chiffres_cles || []).find((k) => k.id === 'ca' && k.unite === 'eur');
      return { domaine: e.domaine, nom: e.nom, source: 'cockpit', periode: e.cockpit.periode || '30j', releve_le: e.cockpit.releve_le, centimes: ca ? Number(ca.valeur) : null };
    }
    const ventes = lister(brain, 'ventes', [`domaine=${e.domaine}`]).filter((x) => String(x.date || '') >= depuis);
    const total = ventes.reduce((s, x) => s + (Number(x.montant) || 0), 0);
    return { domaine: e.domaine, nom: e.nom, source: 'brain', periode: '30j', releve_le: dateLocale(), centimes: ventes.length ? Math.round(total * 100) : null };
  });
  let perso = null;
  if (consenti(brain, 'finances')) {
    const lignes = lireJsonl(path.join(brain, '01_domaines/finances-patrimoine/budget/revenus.jsonl'));
    perso = lignes.map((l) => ({ source: l.source || '', type: l.type || 'autre', centimes_par_mois: Math.round((Number(l.montant_mensuel_net) || 0) * 100), depuis: l.depuis || '', declare_le: l.declare_le || '' }));
  }
  return { entreprises, perso, consentement_finances: consenti(brain, 'finances') };
}

function patrimoine(brain) {
  if (!consenti(brain, 'patrimoine')) return { consentement: false };
  const d = path.join(brain, '01_domaines/finances-patrimoine/investissements/bilan');
  const fichiers = existe(d) ? fs.readdirSync(d).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)).sort() : [];
  const dernier = fichiers.length ? lireJson(path.join(d, fichiers[fichiers.length - 1]), null) : null;
  return { consentement: true, photos: fichiers.map((f) => f.replace('.json', '')), dernier };
}

function vie(brain) {
  const parties = { 'vie-perso': consenti(brain, 'vie-perso'), sante: consenti(brain, 'sante') };
  if (!parties['vie-perso'] && !parties.sante) return { consentement: false };
  const racine = path.join(brain, '01_domaines/vie-perso');
  const notes = [];
  if (existe(racine)) {
    for (const { abs: f, dossier: estDossier } of parcourir(racine, { profondeurMax: 4 })) {
      if (estDossier || !f.endsWith('.md') || path.basename(f) === '_index.md') continue;
      const r = rel(brain, f);
      if (r.includes('/sante/') && !parties.sante) continue;
      if (!r.includes('/sante/') && !parties['vie-perso']) continue;
      const titre = (lire(f).match(/^#\s+(.+)$/m) || [])[1] || path.basename(f, '.md');
      notes.push({ titre, partie: r.includes('/sante/') ? 'sante' : 'vie-perso', modifie_le: fs.statSync(f).mtime.toISOString().slice(0, 10) });
    }
  }
  return { consentement: true, parties, notes: notes.sort((a, b) => b.modifie_le.localeCompare(a.modifie_le)).slice(0, 50) };
}

export async function donneesPont(brain, chemin, { etatGeneral } = {}) {
  const c = config(brain);
  switch (chemin) {
    case '/pont/v1/bonjour':
      return {
        contrat: CONTRAT, version: versionMoteur(), assistant: c.assistant || 'Jarvis', prenom: c.prenom || '',
        parties: { vie: consenti(brain, 'vie-perso') || consenti(brain, 'sante'), finances: consenti(brain, 'finances'), patrimoine: consenti(brain, 'patrimoine') },
      };
    case '/pont/v1/aujourdhui': {
      const e = etatGeneral ? etatGeneral() : {};
      return {
        date: e.date, brief: e.brief || '', compteurs: e.compteurs || {}, priorites: (e.priorites || []).map((t) => ({ titre: t.titre, echeance: t.echeance || '', priorite: t.priorite || '', domaine: t.domaine || '' })),
        notifications: (e.notifications || []).slice(0, 8), sauvegarde: e.sauvegarde || null, mise_a_jour: e.mise_a_jour || '',
      };
    }
    case '/pont/v1/dirigeant': {
      const { vueDirigeant } = await import('./cockpits.mjs');
      return vueDirigeant(brain);
    }
    case '/pont/v1/revenus': return revenus(brain);
    case '/pont/v1/outils': return { outils: outils(brain) };
    case '/pont/v1/medias': return { medias: medias(brain) };
    case '/pont/v1/patrimoine': return patrimoine(brain);
    case '/pont/v1/vie': return vie(brain);
    default: return erreur('Adresse inconnue du pont.');
  }
}
