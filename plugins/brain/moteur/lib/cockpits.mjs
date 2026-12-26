// Brain OS — les cockpits d'entreprise : relier chaque entreprise du Brain à son cockpit (son site), selon le contrat
// ouvert « cockpit-bridge/1 ». Un cockpit = une entreprise = un nom de domaine, quel que soit l'outil qui l'a construit.
//
// Ce qui est où :
// - dans le Brain, 00_systeme/cockpits.json : quelle entreprise a quel cockpit, et son adresse. Rien de secret.
// - dans le dossier privé de l'ordinateur (hors du Brain, jamais sauvegardé) : la clé de chaque cockpit, et le dernier
//   relevé de son état. Les chiffres d'une entreprise restent dans son cockpit ; le Brain n'en garde pas de copie.
//
// Les niveaux d'orchestration (00_systeme/niveaux-orchestration.md) : le cockpit fait foi pour son entreprise. Le Brain
// lit son état et y dépose des tâches ; il ne recopie ni ses clients, ni ses ventes, ni ses tâches d'exécution.
import { identite } from './identites.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { dateLocale, dossierPrive, ecrireJson, erreur, lireJson, slug } from './base.mjs';
import { listerAgents, listerDomaines } from './registre.mjs';

export const CONTRAT = 'cockpit-bridge/1';
const PERIODES = ['7j', '30j', '90j'];
const PRIORITES = ['basse', 'moyenne', 'haute'];
// Ces tableaux du pack ERP ne se tiennent pas dans le Brain pour une entreprise qui a son cockpit : le cockpit fait foi.
export const TABLES_DU_COCKPIT = ['clients', 'opportunites', 'ventes', 'produits'];

const fichierLiens = (brain) => path.join(brain, '00_systeme', 'cockpits.json');
const dossierCockpits = () => path.join(dossierPrive(), 'cockpits');
const fichierCles = () => path.join(dossierCockpits(), 'cles.json');
const fichierReleve = (id) => path.join(dossierCockpits(), `releve-${id}.json`);
export const fichierAgenda = (id) => path.join(dossierCockpits(), `agenda-${id}.json`);

function lireLiens(brain) { const l = lireJson(fichierLiens(brain), { cockpits: [] }); return Array.isArray(l.cockpits) ? l.cockpits : []; }
function ecrireLiens(brain, cockpits) { ecrireJson(fichierLiens(brain), { cockpits }); }
function lireCles() { return lireJson(fichierCles(), {}) || {}; }
function ecrireCles(cles) {
  fs.mkdirSync(dossierCockpits(), { recursive: true, mode: 0o700 });
  fs.writeFileSync(fichierCles(), JSON.stringify(cles, null, 2) + '\n', { mode: 0o600 });
  try { fs.chmodSync(fichierCles(), 0o600); } catch { /* Windows : le dossier personnel suffit */ }
}
function sansPersonne(quoi) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur(`${quoi} seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.`);
}

// L'entreprise du Brain qui correspond à une valeur (dossier, nom ou nom court).
function trouverDomaine(brain, valeur) {
  const v = slug(String(valeur || ''));
  if (!v) return null;
  return listerDomaines(brain).find((d) => [d.dossier, d.dossier.replace(/^entreprise-/, ''), slug(d.nom)].includes(v)) || null;
}
// Le cockpit relié à une entreprise, s'il y en a un (utilisé par les tableaux et par les skills).
export function cockpitDuDomaine(brain, valeur) {
  const d = trouverDomaine(brain, valeur);
  return d ? lireLiens(brain).find((c) => c.domaine === d.dossier) || null : null;
}

function verifierAdresse(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { erreur('Adresse du pont invalide. Copie-la telle quelle depuis la page « Connexion du Brain » de ton cockpit.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) erreur('L\'adresse du pont doit commencer par https:// (la clé ne voyage jamais en clair).');
  if (u.username || u.password || u.search || u.hash) erreur('L\'adresse du pont ne doit contenir ni identifiant, ni paramètre : la clé se donne à part.');
  if (u.pathname === '/' || !u.pathname) erreur('C\'est l\'adresse du site, pas celle du pont. Copie l\'adresse complète affichée dans ton cockpit (ex. https://mon-site.fr/functions/cockpit).');
  return u.toString();
}
function verifierCle(cle) {
  const c = String(cle || '').trim();
  if (!/^[A-Za-z0-9_\-.]{20,200}$/.test(c)) erreur('Cette clé ne ressemble pas à une clé de cockpit. Crée-la dans ton cockpit (« Connexion du Brain ») et colle-la sans espace.');
  return c;
}

// Un appel au pont. Rend toujours un objet : { ok, statut, code, message, corps }.
async function appeler(url, cle, corps) {
  let reponse;
  try {
    reponse = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-cockpit-key': cle }, body: JSON.stringify(corps), signal: AbortSignal.timeout(20000), redirect: 'error' });
  } catch (e) {
    return { ok: false, statut: 'injoignable', message: `Le cockpit ne répond pas (${e.name === 'TimeoutError' ? 'délai dépassé' : 'connexion impossible'}).` };
  }
  let json = null;
  try { json = await reponse.json(); } catch { json = null; }
  if (reponse.ok && json && json.success) return { ok: true, statut: 'ok', corps: json };
  const code = (json && json.code) || '';
  const message = (json && typeof json.error === 'string' && json.error.slice(0, 300)) || `Le cockpit a répondu ${reponse.status}.`;
  const statut = reponse.status === 423 || code === 'COCKPIT_STOPPED' ? 'arret-urgence'
    : reponse.status === 401 ? 'cle-refusee'
      : reponse.status === 403 ? 'droit-manquant'
        : reponse.status === 429 ? 'limite-du-jour'
          : 'erreur';
  return { ok: false, statut, code, message };
}

/** Un appel à un pont cockpit-bridge/1 quelconque (adresse et clé données). Sert aussi au pont de l'emailing. */
export { appeler as appelerPont };

/** Les cockpits reliés (sans leur clé). */
export function cockpitsRelies(brain) { return lireLiens(brain); }
/** Un appel au pont d'un cockpit relié, avec la clé gardée sur cet ordinateur. Rend { ok, statut, code, message, corps }. */
export async function appelerCockpit(lien, corps) {
  const cle = lireCles()[lien.id];
  if (!cle) return { ok: false, statut: 'sans-cle', message: 'Aucune clé sur cet ordinateur.' };
  return appeler(lien.url, cle.cle, corps);
}

// ---------- Relier, changer la clé, retirer ----------

export async function ajouterCockpit(brain, { domaine, url, cle }) {
  sansPersonne('Un cockpit se relie');
  const d = trouverDomaine(brain, domaine);
  if (!d) erreur('Entreprise inconnue dans ton Brain. Indique-la avec --domaine (son nom ou son dossier), ou crée-la d\'abord (skill creer-entreprise).');
  if (d.type !== 'entreprise') erreur('Seule une entreprise se relie à un cockpit : ta vie perso et ton patrimoine restent pilotés dans le Brain.');
  const liens = lireLiens(brain);
  if (liens.some((c) => c.domaine === d.dossier)) erreur(`« ${d.nom} » a déjà son cockpit. Une entreprise = un cockpit : pour changer de clé, « cockpits cle » ; pour changer d'adresse, retire-le puis relie-le.`);
  const adresse = verifierAdresse(url);
  if (liens.some((c) => c.url === adresse)) erreur('Ce cockpit est déjà relié à une autre entreprise de ton Brain.');
  const k = verifierCle(cle);
  const r = await appeler(adresse, k, { action: 'bridge.hello' });
  if (!r.ok) erreur(`Le cockpit a refusé la connexion : ${r.message}`);
  if (!String(r.corps.contract || '').startsWith('cockpit-bridge/1')) erreur('Ce site ne parle pas le contrat cockpit-bridge/1 : ce n\'est pas un cockpit compatible.');
  const nom = (r.corps.entreprise && r.corps.entreprise.name) || d.nom;
  let id = slug(nom) || d.dossier; let n = 2;
  while (liens.some((c) => c.id === id)) id = `${slug(nom)}-${n++}`;
  const lien = { id, nom, domaine: d.dossier, url: adresse, contrat: String(r.corps.contract), ajoute_le: dateLocale() };
  ecrireLiens(brain, [...liens, lien]);
  ecrireCles({ ...lireCles(), [id]: { cle: k, enregistree_le: dateLocale() } });
  return { relie: true, ...lien, droits: (r.corps.cle && r.corps.cle.scopes) || [], actions: r.corps.actions || [], expire_le: (r.corps.cle && r.corps.cle.expires_at) || null,
    note: 'La clé est gardée dans le dossier privé de cet ordinateur, jamais dans ton Brain.' };
}

export async function changerCle(brain, id, cle) {
  sansPersonne('La clé d\'un cockpit se change');
  const lien = lireLiens(brain).find((c) => c.id === id);
  if (!lien) erreur(`Cockpit inconnu : ${id}. Voir « cockpits lister ».`);
  const k = verifierCle(cle);
  const r = await appeler(lien.url, k, { action: 'bridge.hello' });
  if (!r.ok) erreur(`Le cockpit refuse cette clé : ${r.message}`);
  ecrireCles({ ...lireCles(), [id]: { cle: k, enregistree_le: dateLocale() } });
  return { cle_changee: true, id, droits: (r.corps.cle && r.corps.cle.scopes) || [] };
}

export function retirerCockpit(brain, id) {
  sansPersonne('Un cockpit se retire');
  const liens = lireLiens(brain);
  const lien = liens.find((c) => c.id === id);
  if (!lien) erreur(`Cockpit inconnu : ${id}.`);
  ecrireLiens(brain, liens.filter((c) => c.id !== id));
  const cles = lireCles(); delete cles[id]; ecrireCles(cles);
  fs.rmSync(fichierReleve(id), { force: true });
  fs.rmSync(fichierAgenda(id), { force: true });
  fs.rmSync(path.join(dossierCockpits(), `contacts-${id}.json`), { force: true });
  return { retire: true, id, note: 'Pense à révoquer aussi la clé dans le cockpit (« Connexion du Brain »).' };
}

export function listerCockpits(brain) {
  const cles = lireCles();
  return lireLiens(brain).map((c) => {
    const r = lireJson(fichierReleve(c.id), null);
    return { ...c, cle: cles[c.id] ? 'enregistrée sur cet ordinateur' : 'absente sur cet ordinateur', dernier_releve: r ? r.releve_le : null, statut: r ? r.statut : 'jamais-lu' };
  });
}

// ---------- Lire l'état ----------

// Les chiffres qui comptent, sans connaître d'avance les indicateurs du cockpit (chaque outil peut avoir les siens) :
// d'abord les montants de la période, puis les nombres de la période, puis l'état présent ; jamais une valeur inconnue.
function chiffresCles(indicateurs, combien = 6) {
  const rang = (k) => (k.unit === 'eur' ? 0 : 1) + (k.kind === 'periode' ? 0 : 2);
  return (Array.isArray(indicateurs) ? indicateurs : [])
    .filter((k) => k && k.value !== null && k.value !== undefined && k.value !== 0)
    .sort((a, b) => rang(a) - rang(b))
    .slice(0, combien)
    .map((k) => ({ id: k.id, label: k.label, valeur: k.value, unite: k.unit, pole: k.pole }));
}

function resumer(lien, releve) {
  const base = { id: lien.id, nom: lien.nom, domaine: lien.domaine, statut: releve ? releve.statut : 'jamais-lu', releve_le: releve ? releve.releve_le : null, message: releve ? releve.message || '' : '' };
  const e = releve && releve.etat;
  if (!e) return base;
  const alertes = Array.isArray(e.alertes) ? e.alertes : [];
  return {
    ...base,
    arret_urgence: e.emergency_stop === true,
    periode: e.periode || null,
    chiffres_cles: chiffresCles(e.indicateurs),
    alertes: alertes.map((a) => ({ id: a.id, priorite: a.priority, titre: a.title, pole: a.pole })),
    nouvelles_alertes: releve.nouvelles_alertes || [],
    objectifs: (e.objectifs || []).map((o) => ({ titre: o.title, avancement: o.progress_pct, echeance: o.deadline, en_retard: o.late })),
    travail: e.travail || {},
    ia: { agents: e.agents || {}, automatisations_en_erreur: ((e.automatisations || {}).en_erreur || []).map((a) => a.label) },
  };
}

export async function etatCockpits(brain, { id, periode } = {}) {
  const liens = lireLiens(brain).filter((c) => !id || c.id === id);
  if (id && !liens.length) erreur(`Cockpit inconnu : ${id}.`);
  const p = PERIODES.includes(periode) ? periode : '30j';
  const cles = lireCles();
  const resultats = [];
  for (const lien of liens) {
    const avant = lireJson(fichierReleve(lien.id), null);
    if (!cles[lien.id]) { resultats.push({ ...resumer(lien, avant), statut: 'sans-cle', message: 'Aucune clé sur cet ordinateur : relie de nouveau ce cockpit (« cockpits cle »).' }); continue; }
    const r = await appeler(lien.url, cles[lien.id].cle, { action: 'bridge.etat', period: p });
    let releve;
    if (r.ok) {
      const connues = new Set(((avant && avant.etat && avant.etat.alertes) || []).map((a) => a.id));
      const nouvelles = (r.corps.alertes || []).filter((a) => !connues.has(a.id)).map((a) => a.title);
      releve = { releve_le: new Date().toISOString(), statut: 'ok', etat: r.corps, nouvelles_alertes: avant ? nouvelles : [] };
    } else {
      // On garde le dernier état réussi, en disant qu'il est ancien.
      releve = { ...(avant || {}), statut: r.statut, message: r.message, essai_le: new Date().toISOString() };
    }
    fs.mkdirSync(dossierCockpits(), { recursive: true, mode: 0o700 });
    ecrireJson(fichierReleve(lien.id), releve);
    resultats.push(resumer(lien, releve));
  }
  return { periode: p, cockpits: resultats };
}

// ---------- L'agenda de chaque cockpit (action bridge.agenda, droit « lire ») ----------
// Recopié dans le dossier privé de cet ordinateur, comme les agendas Google, pour s'afficher dans l'agenda général et y
// repérer les conflits. En lecture seule : le Brain n'écrit rien dans l'agenda d'un cockpit.
const https = (u) => (/^https:\/\//.test(String(u || '')) ? String(u).slice(0, 300) : '');
export async function synchroniserAgendasCockpits(brain) {
  const cles = lireCles();
  const faits = []; const erreurs = [];
  for (const lien of lireLiens(brain)) {
    if (!cles[lien.id]) { erreurs.push({ cockpit: lien.id, erreur: 'Aucune clé sur cet ordinateur.' }); continue; }
    const r = await appeler(lien.url, cles[lien.id].cle, { action: 'bridge.agenda' });
    if (!r.ok) {
      const pasEncore = r.code === 'UNKNOWN_ACTION' || /inconnue|unknown/i.test(r.message || '');
      erreurs.push({ cockpit: lien.id, erreur: pasEncore ? 'Ce cockpit ne partage pas encore son agenda (action bridge.agenda absente).' : r.message });
      continue;
    }
    const a = (r.corps && r.corps.agenda) || {};
    const evenements = (Array.isArray(a.events) ? a.events : []).slice(0, 1500).filter((e) => e && e.starts_at && !Number.isNaN(Date.parse(e.starts_at))).map((e) => ({
      id: String(e.id || '').slice(0, 120), ical: `cockpit:${lien.id}:${String(e.id || '').slice(0, 120)}`, calendrier: `cockpit:${lien.id}`,
      calendrier_nom: `Cockpit · ${lien.nom}`, couleur: '#8b5cf6', compte: `cockpit:${lien.id}`, cockpit: lien.id, domaine: lien.domaine,
      titre: String(e.title || 'Rendez-vous').slice(0, 300), debut: String(e.starts_at), fin: String(e.ends_at || e.starts_at), journee: e.all_day === true,
      lieu: String(e.location || '').slice(0, 300), visio: https(e.meeting_url), lien: '', reponse: '', occupe: e.blocking !== false, participants: 0,
      organisateur: '', moi_organisateur: true, recurrent: false, modifiable: false, source: String(e.source || 'agenda').slice(0, 30), maj: '',
      // Le client du rendez-vous, si le cockpit le donne : il relie le rendez-vous à sa fiche dans la base de contacts.
      contact_nom: String((e.contact && e.contact.name) || '').slice(0, 160), contact_email: /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/i.test(String((e.contact && e.contact.email) || '').trim()) ? String(e.contact.email).trim().toLowerCase() : '',
    }));
    fs.mkdirSync(dossierCockpits(), { recursive: true, mode: 0o700 });
    ecrireJson(fichierAgenda(lien.id), { releve_le: new Date().toISOString(), cockpit: lien.id, nom: lien.nom, domaine: lien.domaine, evenements });
    faits.push({ cockpit: lien.id, evenements: evenements.length });
  }
  return { faits, erreurs };
}
/** Tous les rendez-vous recopiés des cockpits (sans appel réseau). */
export function evenementsCockpits() {
  let fichiers = [];
  try { fichiers = fs.readdirSync(dossierCockpits()).filter((f) => /^agenda-[\w-]+\.json$/.test(f)); } catch { return []; }
  return fichiers.flatMap((f) => ((lireJson(path.join(dossierCockpits(), f), {}) || {}).evenements) || []);
}

// Pour la routine : ne parler que de ce qui a changé et qui compte.
export function notificationCockpits(r) {
  const lignes = [];
  for (const c of r.cockpits) {
    if (c.statut === 'arret-urgence') lignes.push(`${c.nom} : le cockpit est à l'arrêt d'urgence.`);
    else if (c.statut === 'cle-refusee' || c.statut === 'sans-cle') lignes.push(`${c.nom} : la clé du cockpit n'est plus acceptée. Dis « reconnecte mon cockpit ».`);
    else if (c.nouvelles_alertes && c.nouvelles_alertes.length) lignes.push(`${c.nom} : ${c.nouvelles_alertes.length} nouvelle(s) alerte(s) dans le cockpit.`);
  }
  return lignes.join(' ') || 'RIEN';
}

// ---------- Déposer une tâche ----------

export async function deposerTache(brain, id, { titre, description, pole, priorite, echeance, ref }) {
  sansPersonne('Une tâche se dépose dans un cockpit');
  const lien = lireLiens(brain).find((c) => c.id === id);
  if (!lien) erreur(`Cockpit inconnu : ${id}. Voir « cockpits lister ».`);
  const cle = lireCles()[id];
  if (!cle) erreur('Aucune clé pour ce cockpit sur cet ordinateur.');
  const t = String(titre || '').trim();
  if (t.length < 3) erreur('Donne un titre à la tâche (--titre "…").');
  if (echeance && !/^\d{4}-\d{2}-\d{2}$/.test(String(echeance))) erreur('L\'échéance s\'écrit AAAA-MM-JJ.');
  const tache = { title: t.slice(0, 200), description: String(description || '').slice(0, 2000), pole: String(pole || ''), priority: PRIORITES.includes(priorite) ? priorite : 'moyenne', ...(echeance ? { due_date: String(echeance) } : {}), ref: String(ref || '').slice(0, 120) };
  const r = await appeler(lien.url, cle.cle, { action: 'bridge.tache', tache });
  if (!r.ok) erreur(r.statut === 'droit-manquant' ? 'La clé de ce cockpit n\'a pas le droit de déposer des tâches. Crée une clé avec « Déposer des tâches » dans le cockpit.' : `Le cockpit a refusé : ${r.message}`);
  return { deposee: true, cockpit: lien.nom, deja_presente: Boolean(r.corps.tache && r.corps.tache.deja_presente), id_dans_le_cockpit: r.corps.tache && r.corps.tache.id };
}

// ---------- La vue dirigeant : toutes les entreprises et toutes les IA, sans appel réseau ----------

export function vueDirigeant(brain) {
  const liens = lireLiens(brain);
  const domaines = listerDomaines(brain);
  const agentsBrain = listerAgents(brain);
  const entreprises = domaines.filter((d) => d.type === 'entreprise').map((d) => {
    const lien = liens.find((c) => c.domaine === d.dossier);
    const agents = agentsBrain.filter((a) => a.domaine === d.dossier).length;
    if (!lien) return { domaine: d.dossier, nom: d.nom, identite: identite(brain, d), cockpit: null, pilotee: 'dans le Brain', agents_brain: agents };
    return { domaine: d.dossier, nom: d.nom, identite: identite(brain, d), pilotee: 'par son cockpit', agents_brain: agents, cockpit: resumer(lien, lireJson(fichierReleve(lien.id), null)) };
  });
  const relies = entreprises.filter((e) => e.cockpit && e.cockpit.travail);
  const somme = (f) => relies.reduce((s, e) => s + (Number(f(e.cockpit)) || 0), 0);
  return {
    entreprises,
    autres_domaines: domaines.filter((d) => d.type !== 'entreprise').map((d) => ({ domaine: d.dossier, nom: d.nom, pilote: 'dans le Brain' })),
    a_arbitrer: {
      validations: somme((c) => c.travail.validations_en_attente),
      missions: somme((c) => c.travail.missions_a_arbitrer),
      alertes_hautes: somme((c) => (c.alertes || []).filter((a) => a.priorite === 'haute').length),
      arrets_urgence: relies.filter((e) => e.cockpit.arret_urgence).length,
    },
    ia: {
      brain: { agents: agentsBrain.length },
      cockpits: relies.map((e) => ({ nom: e.nom, agents_actifs: (e.cockpit.ia.agents || {}).actifs || 0, en_pause: (e.cockpit.ia.agents || {}).en_pause || 0, automatisations_en_erreur: e.cockpit.ia.automatisations_en_erreur.length })),
    },
  };
}
