// Brain OS — le suivi des rendez-vous, façon CRM : pour chaque réunion de l'agenda Google, le contact lié, un statut
// (prévu, fait, annulé, absent), des notes, un résultat et une prochaine étape (une relance ou une tâche).
//
// Règles :
// - tout vit dans le Brain (tableau « rendez-vous ») : rien n'est écrit dans Google, rien n'est envoyé à personne ;
// - « annulé » ici est une note pour soi : le rendez-vous n'est pas supprimé de l'agenda ;
// - le contact lié vient de l'espace Contacts (un contact direct ou celui d'un cockpit) : rien ne s'invente ;
// - la prochaine étape passe par les tableaux qui existent déjà (« taches », « relances ») ;
// - on garde le titre et les horaires de la réunion, pour la retrouver quand elle a quitté la copie locale de l'agenda.
import { erreur, slug } from './base.mjs';
import { ajouter, lireTable, modifier } from './donnees.mjs';
import { listerContacts, mailPropre } from './contacts.mjs';
import { preparer } from './relances.mjs';
import { STATUTS_RDV } from './reunions.mjs';

export const TABLE_RDV = 'rendez-vous';
const texte = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, n);
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const CLE = /^[^|\s]{1,254}\|[^|\s]{1,300}$/;

function horaire(v) {
  const t = String(v || '');
  const d = new Date(t);
  return t && !Number.isNaN(d.getTime()) ? t.slice(0, 40) : '';
}
export function lireSuivis(brain) { return lireTable(brain, TABLE_RDV); }
function trouverSuivi(brain, cle) { return lireSuivis(brain).find((x) => x.cle === cle) || null; }

/** Les contacts que l'on peut lier, et ceux qui sont invités à la réunion en premier. */
export function contactsPourRdv(brain, { invites = [], q = '' } = {}) {
  const emails = new Set((invites || []).map((x) => mailPropre(x)).filter(Boolean));
  const tous = listerContacts(brain, { q });
  const court = (c) => ({ id: c.id, nom: c.nom, email: c.email, societe: c.societe || '', invite: emails.has(c.email) });
  return [...tous.filter((c) => emails.has(c.email)).map(court), ...tous.filter((c) => !emails.has(c.email)).slice(0, 30).map(court)];
}

/**
 * Enregistre le suivi d'une réunion. Seul ce qui est donné change (contact vide = plus de contact lié).
 * `rdv` : { cle, titre, debut, fin } de la réunion, gardés pour la retrouver plus tard.
 */
export function enregistrerSuivi(brain, rdv = {}, champs = {}) {
  const cle = String(rdv.cle || '');
  if (!CLE.test(cle)) erreur('Quelle réunion ? Sa clé est invalide.');
  const ligne = {};
  if (champs.statut !== undefined) {
    if (!STATUTS_RDV.includes(champs.statut)) erreur(`Statut inconnu. Choisis : ${STATUTS_RDV.join(', ')}.`);
    ligne.statut = champs.statut;
  }
  if (champs.contact !== undefined) {
    const id = String(champs.contact || '');
    if (!id) Object.assign(ligne, { contact_id: '', contact_nom: '', contact_email: '' });
    else {
      const c = listerContacts(brain).find((x) => x.id === id || (x.liens || []).some((l) => l.id === id));
      if (!c) erreur('Ce contact n\'est pas dans tes contacts.');
      Object.assign(ligne, { contact_id: c.id, contact_nom: texte(c.nom, 160), contact_email: c.email || '' });
    }
  }
  if (champs.notes !== undefined) ligne.notes = texte(champs.notes, 4000);
  if (champs.resultat !== undefined) ligne.resultat = texte(champs.resultat, 1000);
  if (champs.domaine !== undefined) ligne.domaine = slug(texte(champs.domaine, 120)) === 'sans-nom' ? '' : texte(champs.domaine, 120);
  if (!Object.keys(ligne).length) erreur('Rien à enregistrer.');
  const reperes = { titre: texte(rdv.titre, 300) || '(sans titre)', debut: horaire(rdv.debut), fin: horaire(rdv.fin) };
  const existant = trouverSuivi(brain, cle);
  if (existant) return { suivi: modifier(brain, TABLE_RDV, existant.id, { ...reperes, ...ligne }) };
  return { suivi: ajouter(brain, TABLE_RDV, { cle, statut: 'prevu', contact_id: '', contact_nom: '', contact_email: '', notes: '', resultat: '', ...reperes, ...ligne }).ajoutees[0] };
}

/**
 * La prochaine étape après une réunion : une tâche (tableau « taches ») ou une relance préparée (tableau « relances »).
 * Elle est rattachée au suivi de la réunion. Rien n'est envoyé : une relance reste à valider par la personne.
 */
export function prochaineEtape(brain, rdv = {}, { type, titre, echeance = '' } = {}) {
  const cle = String(rdv.cle || '');
  if (!CLE.test(cle)) erreur('Quelle réunion ? Sa clé est invalide.');
  if (!['tache', 'relance'].includes(type)) erreur('Prochaine étape : une tâche ou une relance.');
  const t = texte(titre, 120);
  if (!t) erreur('Dis en quelques mots ce qu\'il faut faire.');
  const e = texte(echeance, 10);
  if (e && !JOUR.test(e)) erreur('Échéance invalide : choisis une date.');
  const suivi = trouverSuivi(brain, cle) || enregistrerSuivi(brain, rdv, { statut: 'prevu' }).suivi;
  const quand = suivi.debut ? new Date(suivi.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  const avec = suivi.contact_nom ? ` avec ${suivi.contact_nom}` : '';
  let etape;
  if (type === 'tache') {
    const r = ajouter(brain, 'taches', { titre: t, statut: 'ouvert', etape: 'a-faire', priorite: 'moyenne', ...(e ? { echeance: e } : {}), ...(suivi.domaine ? { domaine: suivi.domaine } : {}), origine: 'reunion', source: `Réunion « ${suivi.titre} »${quand ? ` du ${quand}` : ''}${avec}` });
    const ligne = r.ajoutees[0] || (r.doublons && r.doublons[0]) || {};
    etape = { type, id: ligne.id || '', titre: t, echeance: e };
  } else {
    const r = preparer(brain, {
      cle: `rdv-${slug(suivi.titre).slice(0, 40)}-${suivi.id}`, titre: t,
      constat: `Après la réunion « ${suivi.titre} »${quand ? ` du ${quand}` : ''}${avec}${suivi.resultat ? ` : ${suivi.resultat}` : ''}.`.slice(0, 400),
      ...(e ? { echeance: e } : {}), ...(suivi.domaine ? { domaine: suivi.domaine } : {}), source: 'reunion',
    });
    etape = { type, id: (r.relance && r.relance.id) || r.id || '', titre: t, echeance: e };
  }
  modifier(brain, TABLE_RDV, suivi.id, { etape });
  return { etape };
}
