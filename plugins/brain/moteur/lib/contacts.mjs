// Brain OS — la base de contacts générale : tous les contacts de toutes les entreprises, dans une seule vue.
//
// Deux sources, jamais mélangées sur le disque :
// - les contacts des cockpits (action « bridge.contacts » du contrat cockpit-bridge/1) : une COPIE en
//   lecture seule, gardée dans le dossier privé de cet ordinateur comme l'agenda. Le cockpit fait foi : on ne les
//   modifie pas ici, et rien n'est renvoyé au cockpit. La copie garde aussi l'accord email de chaque contact
//   (« peut recevoir » ou non), tel que le cockpit le donne : le Brain ne le décide jamais lui-même ;
// - les contacts directs, ajoutés à la main : ils vivent dans le Brain, tableau « contacts ».
// Chaque contact est rattaché à son entreprise. Une même adresse mail présente dans plusieurs entreprises donne une
// seule fiche, qui liste ses entreprises.
import fs from 'node:fs';
import path from 'node:path';
import { dossierPrive, ecrireJson, erreur, lireJson, slug } from './base.mjs';
import { appelerCockpit, cockpitsRelies, evenementsCockpits } from './cockpits.mjs';
import { ajouter, lireTable, modifier, retirer } from './donnees.mjs';
import { listerDomaines } from './registre.mjs';

const TABLE = 'contacts';
const PAR_PAGE = 500;
const PAGES_MAX = 40; // 20 000 contacts par cockpit, largement de quoi faire
const dossier = () => path.join(dossierPrive(), 'cockpits');
const fichierContacts = (id) => path.join(dossier(), `contacts-${id}.json`);
const texte = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const MAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/;
/** Une adresse mail propre, en minuscules, ou une chaîne vide si elle n'en est pas une. */
export function mailPropre(v) { const a = texte(v, 254).toLowerCase(); return MAIL.test(a) ? a : ''; }

function nomDomaine(brain) {
  const m = new Map(listerDomaines(brain).map((d) => [d.dossier, d.nom]));
  return (dossierDomaine) => m.get(dossierDomaine) || '';
}

// ---------- Les contacts des cockpits ----------

const ACCORDS = ['abonne', 'desabonne', 'plainte', 'rebond', 'aucun'];
function normaliserCockpit(c, lien) {
  // Les noms de champs du contrat, et leurs équivalents français qu'un cockpit peut envoyer à la place.
  const nom = texte(c.name || [c.first_name || c.prenom, c.last_name].filter(Boolean).join(' ') || c.full_name || c.nom, 160);
  const email = mailPropre(c.email);
  const telephone = texte(c.phone || c.telephone, 40);
  if (!nom && !email && !telephone) return null;
  const accord = ACCORDS.includes(c.accord) ? c.accord : '';
  return {
    id: `cockpit:${lien.id}:${texte(c.id, 120)}`, source: 'cockpit', cockpit: lien.id, domaine: lien.domaine,
    nom: nom || email || telephone, email, telephone, societe: texte(c.company || c.organisation || c.organization || c.entreprise, 160),
    statut: texte(c.status || c.stage || c.type || c.statut, 40), etiquettes: (Array.isArray(c.tags) ? c.tags : []).slice(0, 12).map((t) => texte(t, 40)).filter(Boolean),
    // L'accord email vient du cockpit. null = le cockpit ne le dit pas : on n'en déduit rien.
    accord, peut_recevoir: c.peut_recevoir === true ? true : c.peut_recevoir === false ? false : null,
    cree: texte(c.created_at || c.inscrit_le, 40), maj: texte(c.updated_at, 40),
  };
}

const ZERO = () => ({ nouveaux: 0, partis: 0, ne_recoivent_plus: 0, recoivent_de_nouveau: 0 });
const total = (c) => c.nouveaux + c.partis + c.ne_recoivent_plus + c.recoivent_de_nouveau;
/** Ce qui a changé entre deux copies d'un même cockpit. Un accord inconnu avant ne compte pas comme un changement. */
export function comparerCopies(avant, apres) {
  const c = ZERO();
  const hier = new Map((avant || []).map((x) => [x.id, x]));
  const ids = new Set();
  for (const x of apres) {
    ids.add(x.id);
    const a = hier.get(x.id);
    if (!a) { c.nouveaux += 1; continue; }
    if (a.peut_recevoir === true && x.peut_recevoir === false) c.ne_recoivent_plus += 1;
    if (a.peut_recevoir === false && x.peut_recevoir === true) c.recoivent_de_nouveau += 1;
  }
  for (const id of hier.keys()) if (!ids.has(id)) c.partis += 1;
  return c;
}

/**
 * Recopie sur cet ordinateur les contacts de chaque cockpit relié. Lecture seule : rien n'est écrit dans le cockpit.
 * Chaque passage note ce qui a changé depuis la copie d'avant ; ce qui n'a pas encore été signalé s'additionne dans
 * « a_signaler », que la routine vide en prévenant (voir signalerChangementsContacts).
 */
export async function synchroniserContactsCockpits(brain) {
  const faits = []; const erreurs = [];
  for (const lien of cockpitsRelies(brain)) {
    const contacts = []; let curseur = ''; let probleme = '';
    for (let page = 0; page < PAGES_MAX; page += 1) {
      const r = await appelerCockpit(lien, { action: 'bridge.contacts', limit: PAR_PAGE, ...(curseur ? { cursor: curseur } : {}) });
      if (!r.ok) {
        const pasEncore = r.code === 'UNKNOWN_ACTION' || /inconnue|unknown/i.test(r.message || '');
        probleme = pasEncore ? 'Ce cockpit ne partage pas encore ses contacts (action bridge.contacts absente).'
          : r.statut === 'droit-manquant' ? 'La clé de ce cockpit n\'a pas le droit de lire les contacts.' : r.message;
        break;
      }
      // Le contrat : { contacts: { items, next_cursor } }. Une simple liste est lue aussi, en une page.
      const brut = r.corps && r.corps.contacts;
      const bloc = Array.isArray(brut) ? { items: brut } : (brut && typeof brut === 'object' ? brut : null);
      if (!bloc || !Array.isArray(bloc.items)) {
        // Une réponse « réussie » mais illisible ne doit pas passer pour « aucun contact ».
        probleme = 'Ce cockpit a répondu, mais pas dans le format attendu pour les contacts. Mets à jour le cockpit ou Brain OS.';
        break;
      }
      for (const c of bloc.items.slice(0, PAR_PAGE)) { const n = c && typeof c === 'object' ? normaliserCockpit(c, lien) : null; if (n) contacts.push(n); }
      curseur = typeof bloc.next_cursor === 'string' ? bloc.next_cursor.slice(0, 300) : '';
      if (!curseur) break;
    }
    const avant = lireJson(fichierContacts(lien.id), null);
    fs.mkdirSync(dossier(), { recursive: true, mode: 0o700 });
    // Un échec garde la copie d'avant : on ne vide jamais une base parce qu'un site n'a pas répondu. On note seulement le souci.
    if (probleme) {
      erreurs.push({ cockpit: lien.id, erreur: probleme });
      ecrireJson(fichierContacts(lien.id), { releve_le: '', cockpit: lien.id, nom: lien.nom, domaine: lien.domaine, contacts: [], ...(avant || {}), erreur: { le: new Date().toISOString(), message: texte(probleme, 300) } });
      continue;
    }
    const maintenant = new Date().toISOString();
    // La toute première copie n'est pas un « changement » : on ne prévient pas pour chaque contact déjà là.
    const premiere = !avant || !avant.releve_le;
    const changements = premiere ? ZERO() : comparerCopies(avant.contacts, contacts);
    const attente = { ...ZERO(), ...((avant && avant.a_signaler) || {}) };
    for (const k of Object.keys(changements)) attente[k] = (Number(attente[k]) || 0) + changements[k];
    if (total(changements) && !attente.depuis) attente.depuis = maintenant;
    ecrireJson(fichierContacts(lien.id), {
      releve_le: maintenant, cockpit: lien.id, nom: lien.nom, domaine: lien.domaine, contacts,
      a_signaler: attente,
      dernier_changement: total(changements) ? { le: maintenant, ...changements } : ((avant && avant.dernier_changement) || null),
    });
    faits.push({ cockpit: lien.id, contacts: contacts.length, premiere, changements });
  }
  return { faits, erreurs };
}

const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
/** La phrase qui dit ce qu'un passage a changé. Des nombres seulement : jamais un nom ni une adresse. */
export function phraseChangements(c) {
  const p = [];
  if (c.nouveaux) p.push(pluriel(c.nouveaux, 'nouveau contact', 'nouveaux contacts'));
  if (c.partis) p.push(pluriel(c.partis, 'contact retiré', 'contacts retirés'));
  if (c.ne_recoivent_plus) p.push(pluriel(c.ne_recoivent_plus, 'ne reçoit plus tes emails', 'ne reçoivent plus tes emails'));
  if (c.recoivent_de_nouveau) p.push(pluriel(c.recoivent_de_nouveau, 'accepte de nouveau tes emails', 'acceptent de nouveau tes emails'));
  return p.join(', ');
}
/**
 * Pour la routine : ce qui a changé dans les contacts des cockpits depuis le dernier message, puis remise à zéro.
 * Rend « RIEN » s'il n'y a rien à dire. Aucun nom de contact dans le message (il peut partir sur le téléphone).
 */
export function signalerChangementsContacts(brain) {
  const lignes = [];
  for (const lien of cockpitsRelies(brain)) {
    const d = lireJson(fichierContacts(lien.id), null);
    if (!d || !d.a_signaler) continue;
    const c = { ...ZERO(), ...d.a_signaler };
    if (!total(c)) continue;
    lignes.push(`${lien.nom} : ${phraseChangements(c)}.`);
    ecrireJson(fichierContacts(lien.id), { ...d, a_signaler: ZERO() });
  }
  return lignes.length ? `Contacts mis à jour. ${lignes.join(' ')}` : 'RIEN';
}

function contactsCockpits(brain) {
  // Seuls les cockpits encore reliés comptent : la copie d'un cockpit retiré n'est plus montrée.
  return cockpitsRelies(brain).flatMap((lien) => { const d = lireJson(fichierContacts(lien.id), null); return d && Array.isArray(d.contacts) ? d.contacts.map((c) => ({ ...c, releve_le: d.releve_le })) : []; });
}
/** À appeler quand un cockpit est retiré : sa copie de contacts quitte l'ordinateur. */
export function oublierContactsCockpit(id) { try { fs.rmSync(fichierContacts(slug(id)), { force: true }); } catch { /* rien à retirer */ } }

// ---------- Les contacts directs (dans le Brain) ----------

function verifierDirect(brain, c, { partiel = false } = {}) {
  const propre = {};
  if (!partiel || c.nom !== undefined) { propre.nom = texte(c.nom, 160); }
  if (!partiel || c.email !== undefined) {
    const brut = texte(c.email, 254);
    propre.email = mailPropre(brut);
    if (brut && !propre.email) erreur(`« ${brut.slice(0, 80)} » n'est pas une adresse mail.`);
  }
  if (!partiel || c.telephone !== undefined) propre.telephone = texte(c.telephone, 40);
  if (!partiel || c.societe !== undefined) propre.societe = texte(c.societe, 160);
  if (!partiel || c.note !== undefined) propre.note = texte(c.note, 1000);
  if (!partiel || c.domaine !== undefined) {
    const v = slug(texte(c.domaine, 120));
    if (!c.domaine) propre.domaine = '';
    else {
      const d = listerDomaines(brain).find((x) => [x.dossier, x.dossier.replace(/^entreprise-/, ''), slug(x.nom)].includes(v));
      if (!d) erreur('Entreprise inconnue dans ton Brain. Choisis-en une de la liste, ou laisse vide.');
      propre.domaine = d.dossier;
    }
  }
  return propre;
}

export function ajouterContact(brain, c = {}) {
  const propre = verifierDirect(brain, c);
  if (!propre.nom && !propre.email) erreur('Donne au moins un nom ou une adresse mail.');
  if (!propre.nom) propre.nom = propre.email;
  const existants = lireTable(brain, TABLE);
  const jumeau = propre.email ? existants.find((l) => l.email === propre.email && (l.domaine || '') === propre.domaine) : null;
  if (jumeau) erreur(`${propre.email} est déjà dans tes contacts${propre.domaine ? ' pour cette entreprise' : ''}.`);
  const r = ajouter(brain, TABLE, { ...propre, source: 'direct' });
  return { ajoute: r.ajoutees[0] };
}
function ligneDirecte(brain, id) {
  const l = lireTable(brain, TABLE).find((x) => x.id === id);
  if (!l) erreur(String(id).startsWith('cockpit:') ? 'Ce contact vient d\'un cockpit : il se modifie dans le cockpit de son entreprise.' : 'Contact introuvable.');
  return l;
}
export function modifierContact(brain, id, c = {}) {
  const avant = ligneDirecte(brain, id);
  const propre = verifierDirect(brain, c, { partiel: true });
  const apres = { ...avant, ...propre };
  if (!apres.nom && !apres.email) erreur('Un contact garde au moins un nom ou une adresse mail.');
  return { modifie: modifier(brain, TABLE, id, propre) };
}
/** Retire un contact direct : il part dans la corbeille du tableau, rien n'est effacé. */
export function retirerContact(brain, id) { ligneDirecte(brain, id); return { retire: retirer(brain, TABLE, id).retire.id }; }

// ---------- La vue générale ----------

/**
 * Tous les contacts, réunis par adresse mail, chacun avec ses entreprises. Filtres : q (texte), domaine, source,
 * accord (« oui » : au moins une entreprise peut lui écrire ; « non » : une entreprise ne le peut plus ou pas).
 * L'accord email se lit entreprise par entreprise, dans « liens » : il ne se transmet pas d'une entreprise à l'autre.
 */
export function listerContacts(brain, { q = '', domaine = '', source = '', accord = '' } = {}) {
  const nomDe = nomDomaine(brain);
  const directs = lireTable(brain, TABLE).map((l) => ({ id: l.id, source: 'direct', cockpit: '', domaine: l.domaine || '', nom: texte(l.nom, 160), email: mailPropre(l.email), telephone: texte(l.telephone, 40), societe: texte(l.societe, 160), statut: '', etiquettes: [], note: texte(l.note, 1000), cree: l.cree || '', maj: l.maj || '' }));
  const fiches = new Map();
  for (const c of [...directs, ...contactsCockpits(brain)]) {
    const cle = c.email || c.id;
    const lien = { id: c.id, source: c.source, cockpit: c.cockpit || '', domaine: c.domaine || '', entreprise: nomDe(c.domaine) || '', statut: c.statut || '', ...(c.source === 'cockpit' ? { accord: c.accord || '', peut_recevoir: c.peut_recevoir === true ? true : c.peut_recevoir === false ? false : null } : {}) };
    const f = fiches.get(cle);
    if (!f) { fiches.set(cle, { id: c.id, nom: c.nom, email: c.email, telephone: c.telephone, societe: c.societe, note: c.note || '', etiquettes: [...c.etiquettes], modifiable: c.source === 'direct', liens: [lien] }); continue; }
    // La fiche garde ce que chaque source apporte ; un contact direct reste modifiable.
    f.liens.push(lien);
    f.telephone = f.telephone || c.telephone; f.societe = f.societe || c.societe; f.note = f.note || c.note || '';
    f.etiquettes = [...new Set([...f.etiquettes, ...c.etiquettes])].slice(0, 12);
    if (c.source === 'direct' && !f.modifiable) { f.modifiable = true; f.id = c.id; }
  }
  const cherche = texte(q, 80) ? slug(texte(q, 80)).replace(/-/g, ' ') : '';
  const d = texte(domaine, 120) ? slug(texte(domaine, 120)) : '';
  let liste = [...fiches.values()];
  if (d) liste = liste.filter((f) => f.liens.some((l) => (d === 'sans' ? !l.domaine : [l.domaine, l.domaine.replace(/^entreprise-/, '')].includes(d))));
  if (source === 'direct' || source === 'cockpit') liste = liste.filter((f) => f.liens.some((l) => l.source === source));
  if (accord === 'oui') liste = liste.filter((f) => f.liens.some((l) => l.peut_recevoir === true));
  if (accord === 'non') liste = liste.filter((f) => f.liens.some((l) => l.peut_recevoir === false));
  if (cherche) liste = liste.filter((f) => slug(`${f.nom} ${f.email} ${f.societe} ${f.telephone}`).replace(/-/g, ' ').includes(cherche));
  liste.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
  return liste;
}

/** L'état de la base : combien de contacts par entreprise, et de quand date chaque copie. */
export function etatContacts(brain) {
  const nomDe = nomDomaine(brain);
  const tous = listerContacts(brain);
  const parDomaine = new Map();
  for (const f of tous) for (const dmn of new Set(f.liens.map((l) => l.domaine))) parDomaine.set(dmn, (parDomaine.get(dmn) || 0) + 1);
  return {
    total: tous.length, avec_mail: tous.filter((f) => f.email).length, directs: tous.filter((f) => f.liens.some((l) => l.source === 'direct')).length,
    // L'accord email, tel que les cockpits le donnent. Un contact sans réponse du cockpit n'est compté nulle part.
    peuvent_recevoir: tous.filter((f) => f.liens.some((l) => l.peut_recevoir === true)).length,
    ne_recoivent_pas: tous.filter((f) => f.liens.some((l) => l.peut_recevoir === false)).length,
    entreprises: [...parDomaine.entries()].map(([dmn, n]) => ({ domaine: dmn, nom: nomDe(dmn) || 'Sans entreprise', contacts: n })).sort((a, b) => b.contacts - a.contacts),
    cockpits: cockpitsRelies(brain).map((lien) => {
      const c = lireJson(fichierContacts(lien.id), null); const liste = c && Array.isArray(c.contacts) ? c.contacts : [];
      return {
        id: lien.id, nom: lien.nom, domaine: lien.domaine, contacts: liste.length, releve_le: c ? c.releve_le || '' : '',
        accords_connus: liste.some((x) => x.peut_recevoir === true || x.peut_recevoir === false),
        dernier_changement: c && c.dernier_changement ? { le: c.dernier_changement.le, phrase: phraseChangements({ ...ZERO(), ...c.dernier_changement }) } : null,
        erreur: c && c.erreur ? c.erreur : null,
      };
    }),
    domaines: listerDomaines(brain).filter((x) => x.type === 'entreprise').map((x) => ({ dossier: x.dossier, nom: x.nom })),
  };
}

/** Les rendez-vous d'un contact : ceux des cockpits qui portent son adresse, et ceux de l'agenda où il est invité. */
export function rendezVousDuContact(email, evenementsAgenda = []) {
  const a = mailPropre(email);
  if (!a) return [];
  const court = (e, origine) => ({ titre: e.titre, debut: e.debut, fin: e.fin, origine, domaine: e.domaine || '', agenda: e.calendrier_nom || '' });
  const cockpit = evenementsCockpits().filter((e) => e.contact_email === a).map((e) => court(e, 'cockpit'));
  const google = evenementsAgenda.filter((e) => !e.cockpit && (e.invites || []).some((i) => String(i.email).toLowerCase() === a)).map((e) => court(e, 'agenda'));
  return [...cockpit, ...google].sort((x, y) => String(y.debut).localeCompare(String(x.debut)));
}
