// Brain OS — les factures des outils, retrouvées dans les boîtes mail reliées à Jarvis ou déposées à la main.
//
// La recherche ne télécharge rien : elle liste les pièces jointes qui ressemblent à une facture.
// La personne coche, puis « Récupérer » range les fichiers dans 02_partage/outils/factures/<année>/.
// Récupérer ne se fait que quand elle est là : jamais depuis une routine, la voix ou le téléphone.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dateLocale, erreur, slug } from './base.mjs';
import { catalogue, dossierStack, ecrireStack, lireStack, normaliser } from './stack.mjs';
import { URLS, appelGoogle, listerComptes, sert } from './google.mjs';

const MOTS = /(factur|invoice|receipt|recu|reçu|quittance|billing|bill|abonnement|subscription|order|commande|paiement|payment)/i;
const GENERIQUES = new Set(['app', 'apps', 'pro', 'plus', 'the', 'and', 'www', 'com', 'net', 'org', 'dashboard', 'studio', 'google', 'mon', 'mes', 'les', 'des', 'online', 'cloud', 'web', 'io', 'ai', 'mail', 'team', 'billing', 'noreply', 'no', 'reply', 'support', 'hello', 'info']);
const TAILLE_MAX = 10 * 1024 * 1024;
const TYPES = [
  ['pdf', 'application/pdf', (b) => b.length > 5 && b.subarray(0, 5).toString('latin1') === '%PDF-'],
  ['png', 'image/png', (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['jpg', 'image/jpeg', (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['webp', 'image/webp', (b) => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
];
const extension = (nom) => ((/\.([a-z0-9]+)$/i.exec(String(nom)) || [])[1] || '').toLowerCase().replace('jpeg', 'jpg');
const present = (quoi) => { if (process.env.BRAIN_OS_AUTOMATIQUE) erreur(`${quoi} seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.`); };
const periodeValable = (p) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(String(p || '')) ? String(p) : '');
const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const montantPropre = (v) => { const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(1000000, Math.round(n * 100) / 100) : 0; };

// ---------- Rattacher une facture à un outil ----------
function motsCles(o) {
  const cles = new Set(); const ajouter = (m) => { const n = normaliser(m); if (n.length >= 3 && !GENERIQUES.has(n)) cles.add(n); };
  ajouter(o.nom);
  for (const m of normaliser(o.nom).split(' ')) if (m.length >= 4) ajouter(m);
  let h = ''; try { h = new URL(o.site).hostname.replace(/^www\./, ''); } catch { h = ''; }
  const morceaux = h.split('.'); if (morceaux.length >= 2) ajouter(morceaux[morceaux.length - 2]);
  for (const a of catalogue().alias[String(o.nom || '').toLowerCase()] || []) ajouter(a);
  return [...cles];
}
/** L'outil dont le nom, le site ou un alias apparaît dans un texte (expéditeur, objet, nom du fichier). */
export function outilPour(outils, ...textes) {
  const foin = ` ${normaliser(textes.join(' '))} `; let meilleur = null; let poids = 0;
  for (const o of outils) for (const c of motsCles(o)) if (foin.includes(` ${c} `) && c.length > poids) { meilleur = o; poids = c.length; }
  return meilleur;
}
/** Un montant TTC deviné dans un texte : celui qui suit « total », sinon le plus grand montant en euros. C'est une proposition, à relire. */
export function devinerMontant(t) {
  const s = String(t || ''); const nb = '(\\d{1,3}(?:[ \\u00a0.]\\d{3})*(?:[.,]\\d{2})|\\d+(?:[.,]\\d{2})?)';
  const lire = (x) => Number(x.replace(/[  ]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  // Un « sous-total » n'est pas le total : parmi les totaux annoncés, on garde le plus grand.
  const totaux = [...s.matchAll(new RegExp(`(?<!sous[- ]|sub)(?:total|montant|amount)[^\\d€$]{0,40}(?:€|eur|\\$)?\\s?${nb}`, 'gi'))].map((m) => lire(m[1])).filter((n) => n > 0);
  if (totaux.length) return Math.round(Math.max(...totaux) * 100) / 100;
  const tous = [...s.matchAll(new RegExp(`(?:${nb}\\s?(?:€|eur\\b))|(?:€\\s?${nb})`, 'gi'))].map((m) => lire(m[1] || m[2])).filter((n) => n > 0 && n < 100000);
  return tous.length ? Math.round(Math.max(...tous) * 100) / 100 : 0;
}

// ---------- Lire un mail ----------
function parties(p, l = []) { if (p) { l.push(p); for (const x of p.parts || []) parties(x, l); } return l; }
const decoder = (d) => Buffer.from(String(d || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64');
function lireMail(m) {
  const t = {}; for (const x of (m.payload && m.payload.headers) || []) t[String(x.name).toLowerCase()] = x.value;
  const toutes = parties(m.payload);
  const clair = toutes.filter((p) => p.mimeType === 'text/plain' && p.body && p.body.data && !p.filename).map((p) => decoder(p.body.data).toString('utf8')).join('\n').slice(0, 20000);
  const pieces = toutes.filter((p) => p.filename && p.body && p.body.attachmentId).map((p) => ({ nom: texte(p.filename, 200), piece: String(p.body.attachmentId), taille: Number(p.body.size) || 0 }));
  return { de: texte(t.from, 300), objet: texte(t.subject || '(sans objet)', 300), date: new Date(Number(m.internalDate) || Date.now()).toISOString(), texte: `${m.snippet || ''}\n${clair}`, pieces };
}
const comptesMail = () => listerComptes().filter((c) => sert(c, 'mails')).map((c) => c.email);

/**
 * Cherche dans les boîtes mail reliées les pièces jointes qui ressemblent à une facture. Ne télécharge rien.
 * @returns {Promise<{trouvees: object[], comptes: string[], erreurs: object[]}>}
 */
export async function chercherFactures(brain, { mois = 12, max = 60, appel = appelGoogle, comptes = comptesMail() } = {}) {
  const s = lireStack(brain); const outils = s.outils; const trouvees = []; const erreurs = [];
  const dejaLa = new Set(s.factures.filter((f) => f.mail).map((f) => `${f.mail.compte}|${f.mail.message}|${f.nom_fichier}`));
  const duree = Math.min(36, Math.max(1, Math.round(Number(mois)) || 12));
  for (const compte of comptes) {
    try {
      const r = await appel(compte, 'GET', `${URLS.gmail}/users/me/messages`, { params: { q: `(facture OR invoice OR receipt OR reçu) has:attachment newer_than:${duree}m`, maxResults: Math.min(100, max) } });
      for (const ref of (r.messages || []).slice(0, max)) {
        const m = lireMail(await appel(compte, 'GET', `${URLS.gmail}/users/me/messages/${encodeURIComponent(ref.id)}`, { params: { format: 'full' } }));
        for (const p of m.pieces) {
          const ext = extension(p.nom);
          if (!TYPES.some(([e]) => e === ext) || p.taille > TAILLE_MAX) continue;
          if (!MOTS.test(normaliser(p.nom)) && !MOTS.test(m.objet)) continue;
          const o = outilPour(outils, m.de, m.objet, p.nom);
          trouvees.push({ compte, message: ref.id, piece: p.piece, nom_fichier: p.nom, taille: p.taille, de: m.de, objet: m.objet, date: m.date.slice(0, 10), periode: m.date.slice(0, 7),
            outil: o ? o.id : '', outil_nom: o ? o.nom : '', montant: devinerMontant(m.texte), deja: dejaLa.has(`${compte}|${ref.id}|${p.nom}`) });
        }
      }
    } catch (e) { erreurs.push({ compte, message: String(e.message || e).slice(0, 200) }); }
  }
  trouvees.sort((a, b) => b.date.localeCompare(a.date));
  return { trouvees, comptes, erreurs };
}

// ---------- Ranger une facture ----------
function ranger(brain, s, { octets, nom, outil, periode, montant, date, fournisseur, source, mail }) {
  if (!octets.length || octets.length > TAILLE_MAX) erreur('Ce fichier est vide ou trop lourd : 10 Mo au plus.');
  const type = TYPES.find(([, , ok]) => ok(octets));
  if (!type) erreur('Une facture est un PDF ou une image (PNG, JPEG, WebP).');
  const p = periodeValable(periode) || erreur('Le mois de la facture s\'écrit comme 2026-12.');
  const o = outil ? s.outils.find((x) => x.id === outil) || erreur('Outil inconnu.') : null;
  const id = crypto.randomBytes(6).toString('hex'); const dossier = path.join(dossierStack(brain), 'factures', p.slice(0, 4));
  fs.mkdirSync(dossier, { recursive: true });
  const fichier = `${p}-${slug(o ? o.nom : fournisseur || 'facture').slice(0, 40) || 'facture'}-${id}.${type[0]}`;
  fs.writeFileSync(path.join(dossier, fichier), octets);
  const f = { id, outil: o ? o.id : '', outil_nom: o ? o.nom : '', fournisseur: texte(fournisseur, 80), periode: p, date: /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : '', montant: montantPropre(montant), devise: 'EUR',
    fichier: `factures/${p.slice(0, 4)}/${fichier}`, nom_fichier: texte(nom, 200), taille: octets.length, source, cree_le: new Date().toISOString() };
  if (mail) f.mail = mail;
  s.factures.push(f);
  return f;
}
/**
 * Récupère les pièces jointes choisies et les range dans le Brain. Chaque pièce est relue dans le mail avant d'être prise.
 * @param {object[]} choix chaque choix : { compte, message, piece, outil, periode, montant }
 */
export async function recupererFactures(brain, choix, { appel = appelGoogle, comptes = comptesMail() } = {}) {
  present('Récupérer des factures se fait');
  const liste = (Array.isArray(choix) ? choix : []).slice(0, 50);
  if (!liste.length) erreur('Coche au moins une facture.');
  const s = lireStack(brain); const rangees = []; const ecartees = [];
  for (const c of liste) {
    try {
      if (!comptes.includes(c.compte)) erreur('Cette boîte mail n\'est pas reliée.');
      const m = lireMail(await appel(c.compte, 'GET', `${URLS.gmail}/users/me/messages/${encodeURIComponent(String(c.message))}`, { params: { format: 'full' } }));
      const p = m.pieces.find((x) => x.piece === c.piece) || m.pieces.find((x) => x.nom === c.nom_fichier) || erreur('Pièce jointe introuvable dans ce mail.');
      if (s.factures.some((f) => f.mail && f.mail.compte === c.compte && f.mail.message === c.message && f.nom_fichier === p.nom)) { ecartees.push({ nom_fichier: p.nom, raison: 'déjà récupérée' }); continue; }
      const r = await appel(c.compte, 'GET', `${URLS.gmail}/users/me/messages/${encodeURIComponent(String(c.message))}/attachments/${encodeURIComponent(p.piece)}`);
      rangees.push(ranger(brain, s, { octets: decoder(r.data), nom: p.nom, outil: String(c.outil || ''), periode: c.periode || m.date.slice(0, 7), montant: c.montant, date: m.date.slice(0, 10), fournisseur: m.de.replace(/<[^>]*>/g, '').replace(/"/g, ''), source: 'mail', mail: { compte: c.compte, message: String(c.message) } }));
    } catch (e) { ecartees.push({ nom_fichier: texte(c.nom_fichier, 200), raison: String(e.message || e).slice(0, 200) }); }
  }
  ecrireStack(brain, s);
  return { rangees: rangees.map((f) => ({ ...f, fichier: undefined })), ecartees };
}
/** Range une facture déposée à la main. */
export function deposerFacture(brain, octets, { nom = 'facture', outil = '', periode = dateLocale().slice(0, 7), montant = 0 } = {}) {
  const s = lireStack(brain); const f = ranger(brain, s, { octets, nom, outil, periode, montant, date: '', fournisseur: '', source: 'depot' });
  ecrireStack(brain, s); return { ...f, fichier: undefined };
}
export function modifierFacture(brain, id, c = {}) {
  const s = lireStack(brain); const f = s.factures.find((x) => x.id === String(id)) || erreur('Facture inconnue.');
  if (c.outil !== undefined) { const o = c.outil ? s.outils.find((x) => x.id === c.outil) || erreur('Outil inconnu.') : null; f.outil = o ? o.id : ''; f.outil_nom = o ? o.nom : f.outil_nom; }
  if (c.periode !== undefined) f.periode = periodeValable(c.periode) || erreur('Le mois de la facture s\'écrit comme 2026-12.');
  if (c.montant !== undefined) f.montant = montantPropre(c.montant);
  if (c.fournisseur !== undefined) f.fournisseur = texte(c.fournisseur, 80);
  ecrireStack(brain, s); return { ...f, fichier: undefined };
}
/** Le chemin du fichier d'une facture, pour l'ouvrir. */
export function fichierFacture(brain, id) {
  const f = lireStack(brain).factures.find((x) => x.id === String(id)) || erreur('Facture inconnue.');
  if (!/^factures\/\d{4}\/[a-z0-9-]+\.(pdf|png|jpg|webp)$/.test(f.fichier || '')) erreur('Fichier de facture introuvable.');
  const chemin = path.join(dossierStack(brain), f.fichier);
  if (!fs.existsSync(chemin)) erreur('Fichier de facture introuvable.');
  return { chemin, type: TYPES.find(([e]) => e === extension(f.fichier))[1], nom: f.nom_fichier };
}
/** Retire une facture de la liste : son fichier part dans factures/archives/, il n'est pas effacé. */
export function retirerFacture(brain, id) {
  const s = lireStack(brain); const f = s.factures.find((x) => x.id === String(id)) || erreur('Facture inconnue.');
  const chemin = path.join(dossierStack(brain), f.fichier || '');
  if (f.fichier && fs.existsSync(chemin)) { const a = path.join(dossierStack(brain), 'factures', 'archives'); fs.mkdirSync(a, { recursive: true }); fs.renameSync(chemin, path.join(a, path.basename(chemin))); }
  s.factures = s.factures.filter((x) => x !== f); ecrireStack(brain, s);
  return { retiree: f.nom_fichier };
}
