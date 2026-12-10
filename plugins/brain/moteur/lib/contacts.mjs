// Brain OS — la base de contacts générale : tous les contacts de toutes les entreprises, dans une seule vue.
//
// Deux sources, jamais mélangées sur le disque :
// - les contacts des cockpits (action « bridge.contacts » du contrat cockpit-bridge/1, droit « lire ») : une COPIE en
//   lecture seule, gardée dans le dossier privé de cet ordinateur comme l'agenda. Le cockpit fait foi : on ne les
//   modifie pas ici, et rien n'est renvoyé au cockpit ;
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

function normaliserCockpit(c, lien) {
  const nom = texte(c.name || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.full_name, 160);
  const email = mailPropre(c.email);
  const telephone = texte(c.phone || c.telephone, 40);
  if (!nom && !email && !telephone) return null;
  return {
    id: `cockpit:${lien.id}:${texte(c.id, 120)}`, source: 'cockpit', cockpit: lien.id, domaine: lien.domaine,
    nom: nom || email || telephone, email, telephone, societe: texte(c.company || c.organisation || c.organization, 160),
    statut: texte(c.status || c.stage || c.type, 40), etiquettes: (Array.isArray(c.tags) ? c.tags : []).slice(0, 12).map((t) => texte(t, 40)).filter(Boolean),
    cree: texte(c.created_at, 40), maj: texte(c.updated_at, 40),
  };
}

/** Recopie sur cet ordinateur les contacts de chaque cockpit relié. Lecture seule : rien n'est écrit dans le cockpit. */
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
      const bloc = (r.corps && r.corps.contacts) || {};
      for (const c of (Array.isArray(bloc.items) ? bloc.items : []).slice(0, PAR_PAGE)) { const n = c && typeof c === 'object' ? normaliserCockpit(c, lien) : null; if (n) contacts.push(n); }
      curseur = typeof bloc.next_cursor === 'string' ? bloc.next_cursor.slice(0, 300) : '';
      if (!curseur) break;
    }
    // Un échec garde la copie d'avant : on ne vide jamais une base parce qu'un site n'a pas répondu.
    if (probleme) { erreurs.push({ cockpit: lien.id, erreur: probleme }); continue; }
    fs.mkdirSync(dossier(), { recursive: true, mode: 0o700 });
    ecrireJson(fichierContacts(lien.id), { releve_le: new Date().toISOString(), cockpit: lien.id, nom: lien.nom, domaine: lien.domaine, contacts });
    faits.push({ cockpit: lien.id, contacts: contacts.length });
  }
  return { faits, erreurs };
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

/** Tous les contacts, réunis par adresse mail, chacun avec ses entreprises. Filtres : q (texte), domaine, source. */
export function listerContacts(brain, { q = '', domaine = '', source = '' } = {}) {
  const nomDe = nomDomaine(brain);
  const directs = lireTable(brain, TABLE).map((l) => ({ id: l.id, source: 'direct', cockpit: '', domaine: l.domaine || '', nom: texte(l.nom, 160), email: mailPropre(l.email), telephone: texte(l.telephone, 40), societe: texte(l.societe, 160), statut: '', etiquettes: [], note: texte(l.note, 1000), cree: l.cree || '', maj: l.maj || '' }));
  const fiches = new Map();
  for (const c of [...directs, ...contactsCockpits(brain)]) {
    const cle = c.email || c.id;
    const lien = { id: c.id, source: c.source, cockpit: c.cockpit || '', domaine: c.domaine || '', entreprise: nomDe(c.domaine) || '', statut: c.statut || '' };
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
    entreprises: [...parDomaine.entries()].map(([dmn, n]) => ({ domaine: dmn, nom: nomDe(dmn) || 'Sans entreprise', contacts: n })).sort((a, b) => b.contacts - a.contacts),
    cockpits: cockpitsRelies(brain).map((lien) => { const c = lireJson(fichierContacts(lien.id), null); return { id: lien.id, nom: lien.nom, domaine: lien.domaine, contacts: c ? c.contacts.length : 0, releve_le: c ? c.releve_le : '' }; }),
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
