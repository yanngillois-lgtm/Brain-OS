// Brain OS — Croissance : programmer et publier un contenu approuvé.
// Programmer est un geste de la personne (jamais d'une routine). À l'heure dite, l'ouvrier publie ce qui a été approuvé,
// tel qu'il a été approuvé : si le fichier a changé depuis, rien ne part. Une reprise ne publie jamais deux fois.
import path from 'node:path';
import { ErreurBrain, erreur, existe } from '../base.mjs';
import { alerter } from '../routines.mjs';
import { journaliser, lireLignes, listerEntreprises, modifierLigne, trouverLigne } from './stockage.mjs';
import { empreinteRevue, changerStatut } from './campagnes.mjs';
import { planifier } from './semaine.mjs';
import { compteComplet, connecteur, marquerSouci } from './comptes.mjs';

const ESSAIS_MAX = 4;
const JOUR = /^\d{4}-\d{2}-\d{2}$/; const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const quand = (date, heure) => new Date(`${date}T${heure}:00`);

/** Ce qui manque pour que ce contenu puisse partir. Une liste vide = prêt. */
export function verifierAvantEnvoi(brain, entreprise, d, { legende } = {}) {
  const manques = [];
  let c = null;
  try { c = connecteur(d.plateforme); } catch (e) { return [e.message]; }
  let compte = null;
  try { compte = compteComplet(brain, entreprise, d.plateforme); } catch (e) { manques.push(e.message); }
  if (compte && compte.etat === 'a-reconnecter') manques.push(`Le compte ${c.NOM} est à relier de nouveau.`);
  const fichier = (d.fichiers || [])[0] || '';
  const media = fichier ? lireLignes(brain, entreprise, 'medias').find((m) => m.fichier === fichier) || null : null;
  if (fichier && !existe(path.resolve(brain, fichier))) manques.push('Le fichier de ce contenu a disparu du disque.');
  const souci = c.controler({ format: d.format, fichier, media, legende: legende ?? d.legende ?? '' });
  if (souci) manques.push(souci);
  if (media && media.droits === 'a-verifier') manques.push('Les droits de la vidéo d\'origine sont « à vérifier » : confirme-les dans le Studio avant de publier.');
  return manques;
}

/** La personne programme un contenu approuvé. `maintenant: true` = dès que possible. */
export function programmer(brain, entreprise, declinaisonId, { date, heure, legende, maintenant = false, horloge = () => new Date() } = {}) {
  if (process.env.BRAIN_OS_AUTOMATIQUE) erreur('Programmer une publication se décide seulement quand tu es là : jamais depuis une routine, la voix ou le téléphone.');
  const d = trouverLigne(brain, entreprise, 'declinaisons', declinaisonId);
  if (!['approuve', 'programme', 'echec-publication'].includes(d.statut)) erreur('Seul un contenu approuvé se programme : relis-le et approuve-le d\'abord.');
  const texte = String(legende ?? d.legende ?? '').replace(/\r/g, '').trim();
  if (!texte) erreur('Écris la légende qui accompagnera la publication.');
  const manques = verifierAvantEnvoi(brain, entreprise, d, { legende: texte });
  if (manques.length) erreur(manques[0]);
  const instant = horloge();
  const jour = maintenant ? instant.toLocaleDateString('sv-SE') : date; const h = maintenant ? instant.toTimeString().slice(0, 5) : heure;
  if (!JOUR.test(jour || '') || !HEURE.test(h || '')) erreur('Donne le jour (2026-12-14) et l\'heure (18:00).');
  if (!maintenant && quand(jour, h).getTime() < instant.getTime() - 60000) erreur('Cette heure est déjà passée.');
  if (quand(jour, h).getTime() > instant.getTime() + 60 * 86400000) erreur('On programme au plus 60 jours à l\'avance.');
  // « Programmé » n'est accordé que si l'approbation vaut toujours pour le fichier d'aujourd'hui.
  if (d.statut === 'echec-publication') modifierLigne(brain, entreprise, 'declinaisons', d.id, { statut: 'approuve' });
  if (d.statut !== 'programme') changerStatut(brain, entreprise, d.id, 'programme');
  modifierLigne(brain, entreprise, 'declinaisons', d.id, { legende: texte });
  const existante = lireLignes(brain, entreprise, 'publications').find((p) => p.cle === `${entreprise}:${d.id}` && p.statut === 'prevue');
  if (existante && existante.envoi === 'publiee') erreur('Ce contenu est déjà publié.');
  if (existante && existante.envoi === 'en-cours') erreur('Ce contenu est en train de partir.');
  if (existante && existante.envoi) modifierLigne(brain, entreprise, 'publications', existante.id, { envoi: '' });
  const p = planifier(brain, entreprise, d.id, { date: jour, heure: h });
  const maj = modifierLigne(brain, entreprise, 'publications', p.id, { envoi: 'programmee', legende: texte, empreinte: empreinteRevue(brain, { ...d, legende: texte }), essais: 0, erreur: '', etapes: existante && existante.envoi === 'echec' && existante.etapes && existante.etapes.conteneur && !existante.etapes.media ? existante.etapes : {}, programme_le: new Date().toISOString() });
  journaliser(brain, entreprise, 'publication-programmee', { publication: maj.id, declinaison: d.id, plateforme: d.plateforme, date: jour, heure: h });
  return maj;
}
export function annulerProgrammation(brain, entreprise, publicationId) {
  const p = trouverLigne(brain, entreprise, 'publications', publicationId);
  if (p.envoi !== 'programmee' && p.envoi !== 'echec') erreur(p.envoi === 'publiee' ? 'Ce contenu est déjà publié : il se retire sur le réseau lui-même.' : p.envoi === 'en-cours' ? 'Ce contenu est en train de partir.' : 'Ce contenu n\'est pas programmé.');
  const maj = modifierLigne(brain, entreprise, 'publications', p.id, { envoi: '', erreur: '' });
  const d = lireLignes(brain, entreprise, 'declinaisons').find((x) => x.id === p.declinaison);
  if (d && ['programme', 'echec-publication'].includes(d.statut)) modifierLigne(brain, entreprise, 'declinaisons', d.id, { statut: 'approuve' });
  journaliser(brain, entreprise, 'publication-annulee', { publication: p.id });
  return maj;
}

/** Les publications dont l'heure est venue, toutes entreprises confondues (seulement des identifiants). */
export function dues(brain, { maintenant = Date.now() } = {}) {
  const liste = [];
  for (const e of listerEntreprises(brain)) for (const p of lireLignes(brain, e.id, 'publications')) {
    if (p.statut === 'prevue' && ['programmee', 'en-cours'].includes(p.envoi) && quand(p.date, p.heure).getTime() <= maintenant) liste.push({ entreprise: e.id, publication: p.id, titre: p.declinaison });
  }
  return liste;
}

function echouer(brain, entreprise, p, d, message) {
  modifierLigne(brain, entreprise, 'publications', p.id, { envoi: 'echec', erreur: message });
  if (d) modifierLigne(brain, entreprise, 'declinaisons', d.id, { statut: 'echec-publication', statut_avant: 'programme' });
  journaliser(brain, entreprise, 'publication-echec', { publication: p.id, raison: message.slice(0, 160) });
  try { alerter(brain, 'publication-ratee', { titre: 'Publication non partie', texte: `« ${d ? d.titre : p.id} » n'a pas été publié : ${message}`, cle: `${p.id}|${p.essais || 0}|${message.slice(0, 60)}`, lien: { page: 'croissance' } }); } catch { /* la notification n'est pas vitale */ }
  return { publie: false, echec: true, erreur: message };
}

/**
 * Publie UNE publication programmée. Appelé par l'ouvrier. Une erreur passagère est relancée (4 essais) ; une erreur
 * définitive (jeton expiré, fichier changé, format refusé) arrête tout de suite et prévient la personne.
 */
export async function publier(brain, entreprise, publicationId, { options = {} } = {}) {
  const p = trouverLigne(brain, entreprise, 'publications', publicationId);
  if (p.envoi === 'publiee') return { publie: true, deja: true, lien: p.lien || '' };
  if (!['programmee', 'en-cours'].includes(p.envoi)) return { publie: false, raison: 'pas programmée' };
  const d = lireLignes(brain, entreprise, 'declinaisons').find((x) => x.id === p.declinaison);
  if (!d || d.statut !== 'programme') return echouer(brain, entreprise, p, d, 'Le contenu n\'est plus à l\'étape « Programmé ».');
  // Ce qui part est exactement ce qui a été approuvé et programmé.
  if (empreinteRevue(brain, { ...d, legende: p.legende }) !== p.empreinte || d.legende !== p.legende) return echouer(brain, entreprise, p, d, 'Le fichier ou le texte a changé depuis que tu l\'as programmé : relis-le et programme-le de nouveau.');
  const manques = verifierAvantEnvoi(brain, entreprise, d, { legende: p.legende });
  if (manques.length) return echouer(brain, entreprise, p, d, manques[0]);
  const c = connecteur(p.plateforme); const compte = compteComplet(brain, entreprise, p.plateforme);
  const essais = (p.essais || 0) + 1;
  modifierLigne(brain, entreprise, 'publications', p.id, { envoi: 'en-cours', essais });
  try {
    const etapes = await c.publier({ compte, fichier: path.resolve(brain, d.fichiers[0]), legende: p.legende, etapes: p.etapes || {}, noter: (e) => modifierLigne(brain, entreprise, 'publications', p.id, { etapes: e }), ...options });
    modifierLigne(brain, entreprise, 'publications', p.id, { envoi: 'publiee', externe: etapes.media, lien: etapes.lien || '', publie_le: new Date().toISOString(), compte: compte.compte, erreur: '', etapes });
    modifierLigne(brain, entreprise, 'declinaisons', d.id, { statut: 'publie', statut_avant: 'programme' });
    journaliser(brain, entreprise, 'publication-faite', { publication: p.id, declinaison: d.id, plateforme: p.plateforme, compte: compte.compte, externe: etapes.media });
    try { alerter(brain, 'publication-partie', { titre: 'Contenu publié', texte: `« ${d.titre} » est en ligne sur ${c.NOM} (@${compte.compte}).`, cle: p.id, lien: { page: 'croissance' } }); } catch { /* pas vital */ }
    return { publie: true, lien: etapes.lien || '', externe: etapes.media };
  } catch (e) {
    const message = e instanceof ErreurBrain ? e.message : 'Une erreur inattendue a interrompu la publication.';
    if (e && e.reconnecter) marquerSouci(brain, entreprise, p.plateforme, message);
    if ((e && e.definitif) || essais >= ESSAIS_MAX) return echouer(brain, entreprise, trouverLigne(brain, entreprise, 'publications', p.id), d, message);
    modifierLigne(brain, entreprise, 'publications', p.id, { erreur: message });
    throw e;
  }
}

/**
 * Le battement : dépose un travail pour chaque publication dont l'heure est venue, puis réveille l'ouvrier.
 * Une fois par jour, il demande aussi les mesures et prolonge les accès. Appelé par l'interface (chaque minute) ou par une routine.
 */
const mesuresDemandees = new Set(); // une demande par entreprise et par jour, même si le relevé échoue
export async function battement(brain, { maintenant = Date.now() } = {}) {
  const { deposer, lancerOuvrier } = await import('./travaux.mjs');
  const { entretenir, listerComptes } = await import('./comptes.mjs');
  // Une seule machine publie : cet ordinateur en mode local, le serveur en mode hybride. Jamais les deux.
  const { doitPublier } = await import('./demarrage.mjs');
  if (!doitPublier(brain)) return { publications: 0, mesures: 0, acces: 0, attente: 'Cette machine ne publie pas : voir Croissance → Démarrer.' };
  const aFaire = dues(brain, { maintenant });
  for (const x of aFaire) deposer(brain, { type: 'publication', entreprise: x.entreprise, titre: 'Publication programmée', entree: { publication: x.publication }, cle: `publication:${x.entreprise}:${x.publication}` });
  let mesures = 0;
  const jour = new Date(maintenant).toLocaleDateString('sv-SE');
  for (const e of listerEntreprises(brain)) {
    if (!listerComptes(brain, e.id).length || !lireLignes(brain, e.id, 'publications').some((p) => p.envoi === 'publiee')) continue;
    if (mesuresDemandees.has(`${brain}|${e.id}|${jour}`) || lireLignes(brain, e.id, 'mesures').some((m) => m.jour === jour)) continue;
    mesuresDemandees.add(`${brain}|${e.id}|${jour}`);
    const t = deposer(brain, { type: 'mesures', entreprise: e.id, titre: 'Relever les mesures', entree: { jour }, cle: `mesures:${e.id}:${jour}` });
    if (!t.deja) mesures += 1;
  }
  let acces = [];
  try { acces = await entretenir(brain, { maintenant }); } catch { /* on réessaiera */ }
  if (aFaire.length || mesures) lancerOuvrier(brain);
  return { publications: aFaire.length, mesures, acces: acces.length };
}
