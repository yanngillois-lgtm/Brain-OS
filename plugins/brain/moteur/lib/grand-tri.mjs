// Brain OS — le grand tri : toute la boîte Gmail (des milliers de mails), regroupée par expéditeur et par paquets,
// pour ranger en masse d'un clic.
//
// Règles :
// - l'inventaire ne garde que des chiffres par expéditeur (adresse, nom, nombre, non lus, dates) dans ~/.brain-os/courrier,
//   jamais l'objet ni le texte d'un mail ;
// - chaque geste part d'un clic de la personne, après le nombre exact de mails concernés ;
// - jamais d'effacement définitif : « corbeille » = corbeille de Gmail (30 jours) ; les mails suivis (étoile) et ceux
//   que Gmail juge importants ne vont jamais à la corbeille par ce chemin ;
// - le dernier geste de chaque compte peut être annulé.
import path from 'node:path';
import { dossierPrive, erreur, heureLocale, lireJson } from './base.mjs';
import { ajouter } from './donnees.mjs';
import { URLS, appelGoogle, cleCompte, ecrirePrive, listerComptes, sert, trouverCompte } from './google.mjs';

const fInventaire = (email) => path.join(dossierPrive(), 'courrier', `${cleCompte(email)}-inventaire.json`);
const fDernier = (email) => path.join(dossierPrive(), 'courrier', `${cleCompte(email)}-dernier-geste.json`);
const MAX = 50000;

export const PAQUETS = {
  promotions: { titre: 'Promotions', q: 'category:promotions' },
  reseaux: { titre: 'Réseaux sociaux', q: 'category:social' },
  notifications: { titre: 'Notifications et mises à jour', q: 'category:updates' },
  forums: { titre: 'Forums et listes de diffusion', q: 'category:forums' },
  'non-lus-1-an': { titre: 'Non lus depuis plus d\'un an', q: 'is:unread older_than:1y' },
  'plus-de-3-ans': { titre: 'Plus de 3 ans', q: 'older_than:3y' },
  lourds: { titre: 'Mails de plus de 5 Mo', q: 'larger:5M' },
};
// Chaque geste ne touche que les mails où il change quelque chose.
export const GESTES = {
  archiver: { titre: 'archiver (sortir de la boîte de réception, le mail reste dans Gmail)', q: 'in:inbox' },
  lu: { titre: 'marquer comme lus', q: 'is:unread -in:trash' },
  corbeille: { titre: 'mettre à la corbeille de Gmail (récupérable 30 jours)', q: '-in:trash -is:starred -is:important' },
};
const ADRESSE = /^[^\s"()<>,;:\\[\]]+@[^\s"()<>,;:\\[\]]+\.[a-z]{2,}$/i;
const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

function compteMails(email) {
  const c = trouverCompte(email);
  if (!sert(c, 'mails')) erreur(`Les mails de ${email} ne sont pas suivis.`);
  return c;
}

/** La recherche Gmail d'un geste : ce qui est visé (un expéditeur ou un paquet) + ce que le geste change. */
export function recherche({ expediteur, paquet, action }) {
  if (!GESTES[action]) erreur(`Geste inconnu : ${action}. Gestes : ${Object.keys(GESTES).join(', ')}. (L'effacement définitif n'existe pas ici.)`);
  let cible;
  if (expediteur) {
    const a = String(expediteur).trim().toLowerCase();
    if (!ADRESSE.test(a)) erreur('Adresse d\'expéditeur invalide.');
    cible = `from:(${a})`;
  } else if (paquet) {
    if (!PAQUETS[paquet]) erreur(`Paquet inconnu : ${paquet}. Paquets : ${Object.keys(PAQUETS).join(', ')}.`);
    cible = PAQUETS[paquet].q;
  } else erreur('Dis ce qui est visé : un expéditeur ou un paquet.');
  return `${cible} ${GESTES[action].q}`;
}

async function identifiants(email, q, max = MAX) {
  const ids = []; let page;
  do {
    const r = await appelGoogle(email, 'GET', `${URLS.gmail}/users/me/messages`, { params: { q, maxResults: 500, pageToken: page } });
    for (const m of r.messages || []) ids.push(m.id);
    page = r.nextPageToken;
  } while (page && ids.length < max);
  return ids.slice(0, max);
}

// ---------- L'inventaire de toute la boîte ----------

const enCours = new Map(); // email -> { lus, total, debut }
export const avancement = () => Object.fromEntries([...enCours].map(([e, v]) => [e, { ...v }]));

function expediteurDe(valeur) {
  const v = String(valeur || '');
  const m = /<([^>]+)>/.exec(v);
  const adresse = (m ? m[1] : v).trim().toLowerCase();
  const nom = (m ? v.slice(0, m.index) : '').replace(/"/g, '').trim();
  return { adresse, nom: nom || adresse };
}
const CATEGORIES_GMAIL = { CATEGORY_PROMOTIONS: 'promotions', CATEGORY_SOCIAL: 'reseaux', CATEGORY_UPDATES: 'notifications', CATEGORY_FORUMS: 'forums' };

/** Passe toute la boîte en revue (hors corbeille et indésirables) : quelques minutes pour 10 000 mails. */
export async function inventorier(email, { lot = 8, attente = 250 } = {}) {
  compteMails(email);
  if (enCours.has(email)) erreur('L\'inventaire de ce compte est déjà en cours.');
  const suivi = { lus: 0, total: 0, debut: new Date().toISOString(), etape: 'liste' };
  enCours.set(email, suivi);
  try {
    const ids = await identifiants(email, '-in:trash -in:spam');
    suivi.total = ids.length; suivi.etape = 'lecture';
    const parAdresse = new Map();
    for (let i = 0; i < ids.length; i += lot) {
      const lus = await Promise.all(ids.slice(i, i + lot).map((id) => appelGoogle(email, 'GET', `${URLS.gmail}/users/me/messages/${encodeURIComponent(id)}`, {
        params: { format: 'metadata', metadataHeaders: ['From', 'List-Unsubscribe'], fields: 'id,labelIds,internalDate,sizeEstimate,payload/headers' },
      }).catch((e) => { if (e.statut === 404) return null; throw e; })));
      for (const m of lus) {
        if (!m) continue;
        const t = {}; for (const x of (m.payload && m.payload.headers) || []) t[x.name.toLowerCase()] = x.value;
        const { adresse, nom } = expediteurDe(t.from);
        if (!adresse) continue;
        const l = m.labelIds || [];
        const date = new Date(Number(m.internalDate) || 0).toISOString().slice(0, 10);
        const e = parAdresse.get(adresse) || { adresse, nom, total: 0, non_lus: 0, boite: 0, liste: false, taille: 0, plus_ancien: date, plus_recent: date, categories: {} };
        e.total += 1;
        if (l.includes('UNREAD')) e.non_lus += 1;
        if (l.includes('INBOX')) e.boite += 1;
        if (t['list-unsubscribe']) e.liste = true;
        e.taille += Number(m.sizeEstimate) || 0;
        if (date < e.plus_ancien) e.plus_ancien = date;
        if (date > e.plus_recent) { e.plus_recent = date; if (nom !== adresse) e.nom = nom; }
        const cat = l.map((x) => CATEGORIES_GMAIL[x]).find(Boolean) || 'principal';
        e.categories[cat] = (e.categories[cat] || 0) + 1;
        parAdresse.set(adresse, e);
      }
      suivi.lus = Math.min(ids.length, i + lot);
      if (i + lot < ids.length) await pause(attente); // doucement : Google limite les demandes par minute
    }
    suivi.etape = 'paquets';
    const paquets = {};
    for (const [id, p] of Object.entries(PAQUETS)) paquets[id] = { total: (await identifiants(email, `${p.q} -in:trash -in:spam`)).length, boite: (await identifiants(email, `${p.q} in:inbox`)).length };
    const expediteurs = [...parAdresse.values()].map((e) => ({ ...e, categorie: Object.entries(e.categories).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.total - a.total);
    const inv = { email, date: new Date().toISOString(), total: ids.length, complet: ids.length < MAX, expediteurs, paquets };
    ecrirePrive(fInventaire(email), inv);
    return { email, total: inv.total, expediteurs: expediteurs.length };
  } finally { enCours.delete(email); }
}

/** L'inventaire de chaque compte : les expéditeurs les plus fréquents (filtrés par une recherche) et les paquets. */
export function etatTri({ recherche: r = '', max = 300 } = {}) {
  const q = String(r || '').toLowerCase().trim();
  return listerComptes().filter((c) => sert(c, 'mails')).map((c) => {
    const inv = lireJson(fInventaire(c.email), null);
    const dernier = lireJson(fDernier(c.email), null);
    const base = { email: c.email, en_cours: enCours.get(c.email) || null, dernier: dernier && !dernier.annule ? { action: dernier.action, cible: dernier.cible, nombre: dernier.ids.length, date: dernier.date } : null };
    if (!inv) return { ...base, inventaire: null };
    const l = q ? inv.expediteurs.filter((e) => e.adresse.includes(q) || e.nom.toLowerCase().includes(q)) : inv.expediteurs;
    return {
      ...base,
      inventaire: {
        date: inv.date, total: inv.total, complet: inv.complet, nb_expediteurs: inv.expediteurs.length,
        paquets: Object.entries(PAQUETS).map(([id, p]) => ({ id, titre: p.titre, ...(inv.paquets[id] || { total: 0, boite: 0 }) })),
        expediteurs: l.slice(0, Math.min(1000, Math.max(1, Number(max) || 300))).map(({ categories, ...e }) => e),
      },
    };
  });
}

// ---------- Les gestes en masse ----------

/** Combien de mails un geste toucherait : pour que la confirmation dise le nombre exact. */
export async function compterTri({ compte, expediteur, paquet, action }) {
  compteMails(compte);
  const q = recherche({ expediteur, paquet, action });
  return { compte, action, nombre: (await identifiants(compte, q)).length };
}

async function modifierEnMasse(email, ids, ajout, retrait) {
  for (let i = 0; i < ids.length; i += 1000) {
    await appelGoogle(email, 'POST', `${URLS.gmail}/users/me/messages/batchModify`, { corps: { ids: ids.slice(i, i + 1000), addLabelIds: ajout, removeLabelIds: retrait } });
  }
}
async function unParUn(email, ids, chemin) {
  for (let i = 0; i < ids.length; i += 10) {
    await Promise.all(ids.slice(i, i + 10).map((id) => appelGoogle(email, 'POST', `${URLS.gmail}/users/me/messages/${encodeURIComponent(id)}/${chemin}`)));
    if (i + 10 < ids.length) await pause(200);
  }
}

function majInventaire(email, { expediteur, paquet, action }, nombre) {
  const inv = lireJson(fInventaire(email), null);
  if (!inv) return;
  const e = expediteur && inv.expediteurs.find((x) => x.adresse === String(expediteur).trim().toLowerCase());
  if (e) {
    if (action === 'archiver') e.boite = 0;
    if (action === 'lu') e.non_lus = 0;
    if (action === 'corbeille') { e.total = Math.max(0, e.total - nombre); e.boite = 0; e.non_lus = 0; if (!e.total) inv.expediteurs = inv.expediteurs.filter((x) => x !== e); }
  }
  if (paquet && inv.paquets[paquet]) {
    if (action === 'archiver') inv.paquets[paquet].boite = 0;
    if (action === 'corbeille') { inv.paquets[paquet].total = Math.max(0, inv.paquets[paquet].total - nombre); inv.paquets[paquet].boite = 0; }
  }
  ecrirePrive(fInventaire(email), inv);
}

/** Applique un geste à tous les mails d'un expéditeur ou d'un paquet. Le geste peut être annulé ensuite. */
export async function agirTri(brain, { compte, expediteur, paquet, action, attendu }) {
  compteMails(compte);
  const q = recherche({ expediteur, paquet, action });
  const ids = await identifiants(compte, q);
  // Le nombre a pu changer depuis la confirmation (nouveaux mails) : au-delà d'un petit écart, on redemande.
  if (Number.isFinite(Number(attendu)) && attendu !== undefined && ids.length > Number(attendu) + 20) erreur(`Il y a maintenant ${ids.length} mails concernés au lieu de ${attendu} : recompte et confirme à nouveau.`);
  if (!ids.length) return { action, faits: 0 };
  if (action === 'archiver') await modifierEnMasse(compte, ids, [], ['INBOX']);
  else if (action === 'lu') await modifierEnMasse(compte, ids, [], ['UNREAD']);
  else if (action === 'corbeille') {
    try { await modifierEnMasse(compte, ids, ['TRASH'], []); } catch (e) { if (e.statut !== 400) throw e; await unParUn(compte, ids, 'trash'); }
  }
  const cible = expediteur ? String(expediteur).trim().toLowerCase() : PAQUETS[paquet].titre;
  ecrirePrive(fDernier(compte), { action, cible, ids, date: new Date().toISOString() });
  majInventaire(compte, { expediteur, paquet, action }, ids.length);
  // Le journal garde le geste et le nombre de mails, jamais leur contenu ni l'expéditeur.
  ajouter(brain, 'executions', { routine: `grand-tri-${action}`, statut: 'ok', cout: 0, heure: heureLocale(), nombre: ids.length });
  return { action, cible, faits: ids.length };
}

/** Défait le dernier geste en masse d'un compte. */
export async function annulerTri(brain, compte) {
  compteMails(compte);
  const d = lireJson(fDernier(compte), null);
  if (!d || d.annule || !Array.isArray(d.ids) || !d.ids.length) erreur('Aucun geste à annuler pour ce compte.');
  if (d.action === 'archiver') await modifierEnMasse(compte, d.ids, ['INBOX'], []);
  else if (d.action === 'lu') await modifierEnMasse(compte, d.ids, ['UNREAD'], []);
  else if (d.action === 'corbeille') {
    try { await modifierEnMasse(compte, d.ids, [], ['TRASH']); } catch (e) { if (e.statut !== 400) throw e; await unParUn(compte, d.ids, 'untrash'); }
  }
  ecrirePrive(fDernier(compte), { ...d, annule: new Date().toISOString() });
  ajouter(brain, 'executions', { routine: `grand-tri-annuler-${d.action}`, statut: 'ok', cout: 0, heure: heureLocale(), nombre: d.ids.length });
  return { annule: d.action, cible: d.cible, nombre: d.ids.length, note: 'Les chiffres de l\'inventaire se remettront à jour au prochain inventaire.' };
}
