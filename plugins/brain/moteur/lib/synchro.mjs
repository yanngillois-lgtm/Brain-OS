// Brain OS — la synchronisation de tout le Brain, d'un seul geste (bouton de l'interface ou « brain synchro »).
// Chaque élément tourne à part : s'il échoue, les autres continuent. À la fin, un état par élément : ok, echec (avec la raison) ou ignore.
// Synchroniser, c'est LIRE (agendas, mails, mesures, état des connexions) et SAUVEGARDER (registre, git). Rien n'est publié, rien
// n'est envoyé à personne : les alertes Telegram trouvées pendant la synchro attendent le passage habituel des alertes.
// L'analyse des mails par l'IA coûte de l'argent : elle n'est faite que sur demande (--avec-ia) et sous le garde-budget.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { DOSSIER_MOTEUR, config, etat, existe, sauverEtat } from './base.mjs';

// L'ordre compte : on rafraîchit les connexions avant de lire, on lit avant de calculer les alertes, on sauvegarde en dernier.
export const ELEMENTS = [
  { id: 'connexions', nom: 'Connexions', fait: 'Vérifie les comptes Google, Telegram et Treg, et prolonge les jetons des réseaux sociaux qui vieillissent.', cout: 'gratuit' },
  { id: 'cockpits', nom: 'Cockpits', fait: 'Relit l\'état, l\'agenda et les contacts de chaque cockpit d\'entreprise.', cout: 'gratuit' },
  { id: 'emailing', nom: 'Résumés pour l\'emailing', fait: 'Envoie à ton espace en ligne le résumé de chaque entreprise dont tu as accordé le partage (objectifs, offres, projets). Jamais de contact.', cout: 'gratuit' },
  { id: 'agenda', nom: 'Google Agenda', fait: 'Relit chaque agenda suivi, un par un.', cout: 'gratuit' },
  { id: 'mails', nom: 'Mails', fait: 'Recopie les nouveaux mails de chaque boîte Gmail. Ne touche à rien dans Gmail.', cout: 'gratuit' },
  { id: 'analyse', nom: 'Tri des mails par l\'IA', fait: 'Fait lire par l\'IA les mails pas encore triés.', cout: 'payant : 0,30 $ au plus par passage, sous le garde-budget', ia: true },
  { id: 'croissance', nom: 'Résultats Croissance', fait: 'Relève les chiffres des contenus publiés et des publicités.', cout: 'gratuit' },
  { id: 'outils', nom: 'Outils', fait: 'Vérifie que chaque outil connecté est toujours là.', cout: 'gratuit' },
  { id: 'maj', nom: 'Mises à jour', fait: 'Regarde si une nouvelle version de Brain OS est sortie. N\'installe rien.', cout: 'gratuit' },
  { id: 'alertes', nom: 'Alertes', fait: 'Recalcule les alertes avec les données fraîches.', cout: 'gratuit' },
  { id: 'registre', nom: 'Registre', fait: 'Refait la carte du Brain (agents, projets, outils).', cout: 'gratuit' },
  { id: 'sauvegarde', nom: 'Sauvegarde', fait: 'Enregistre le Brain dans git et l\'envoie sur GitHub (bloquée si un secret traîne).', cout: 'gratuit' },
];

// Aucune clé ni aucun jeton dans ce qui est rendu : on masque tout ce qui y ressemble, et on coupe court.
export function masquer(texte, max = 240) {
  return String(texte ?? '')
    .replace(/(bearer|token|jeton|cl[ée]|key|secret|password|mot de passe|access_token|refresh_token)(["'\s:=]+)[^\s"',;]+/gi, '$1$2•••')
    .replace(/https?:\/\/[^\s@/]*:[^\s@/]*@/gi, 'https://•••@')
    .replace(/[A-Za-z0-9_\-+=]{24,}(?:\.[A-Za-z0-9_\-+=]{6,})*/g, '•••')
    .replace(/\s+/g, ' ').trim().slice(0, max);
}

const ok = (detail) => ({ statut: 'ok', detail: masquer(detail) });
const echec = (raison, detail = '') => ({ statut: 'echec', raison: masquer(raison), detail: masquer(detail) });
const ignore = (raison) => ({ statut: 'ignore', raison: masquer(raison) });
const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

// Une commande du moteur lancée à part (git, téléchargements) : l'interface reste réactive et une commande bloquée est coupée.
function lancerMoteur(brain, args, { delai = 4 * 60 * 1000 } = {}) {
  return new Promise((resoudre) => {
    execFile(process.execPath, [path.join(DOSSIER_MOTEUR, 'brain.mjs'), ...args, '--brain', brain], { timeout: delai, windowsHide: true, maxBuffer: 8 * 1024 * 1024, env: { ...process.env, BRAIN_OS_SYNCHRO: '1' } }, (err, sortie, erreurs) => {
      let json = null; try { json = JSON.parse(sortie); } catch { /* pas du JSON */ }
      if (json) return resoudre({ ok: true, json });
      const dernier = String(erreurs || (err && err.message) || sortie || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || 'la commande n\'a rien répondu';
      resoudre({ ok: false, raison: err && err.killed ? 'trop long : arrêté' : dernier });
    });
  });
}

// Un exécutable est-il sur cet ordinateur ? On le cherche, on ne le lance pas.
function trouverExecutable(cli) {
  const brut = String(cli || '').trim();
  if (!brut) return null;
  const premier = /^"([^"]+)"/.exec(brut)?.[1] || brut.split(/\s+/)[0];
  if (/[\\/]/.test(premier)) return existe(premier.replace(/^~(?=[\\/])/, process.env.USERPROFILE || process.env.HOME || '~'));
  const exts = process.platform === 'win32' ? ['', ...(process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').toLowerCase().split(';')] : [''];
  for (const d of String(process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const e of exts) if (existe(path.join(d, premier + e))) return true;
  }
  return false;
}

// ---------- Les éléments ----------

const ETAPES = {
  async connexions(brain) {
    const morceaux = []; const soucis = [];
    const g = await import('./google.mjs');
    const comptes = g.listerComptes();
    if (comptes.length) {
      const casses = comptes.filter((c) => c.statut && c.statut !== 'ok');
      morceaux.push(`Google : ${pluriel(comptes.length, 'compte')}`);
      for (const c of casses) soucis.push(`le compte Google ${c.email} est à relier de nouveau`);
    }
    try { const t = await import('./telegram.mjs'); if (t.telegramExiste()) { morceaux.push(t.telegramConfigure() ? 'Telegram relié' : 'Telegram pas encore associé'); } } catch { /* Telegram absent */ }
    if ((config(brain).packs || []).includes('croissance')) {
      const r = await (await import('./croissance/comptes.mjs')).entretenir(brain);
      if (r.length) morceaux.push(`réseaux sociaux : ${pluriel(r.filter((x) => x.prolonge).length, 'jeton prolongé', 'jetons prolongés')}`);
      for (const x of r.filter((y) => !y.prolonge)) soucis.push(`le compte ${x.plateforme} de ${x.entreprise} est à relier de nouveau`);
      const p = await import('./croissance/passerelle.mjs');
      if (p.etat(brain).etat !== 'non-relie') {
        const d = await p.diagnostic(brain);
        if (d.etat === 'a-reconnecter' || d.joignable === false) soucis.push(`Treg : ${d.message}`); else morceaux.push(d.etat === 'desactive' ? 'Treg désactivé' : 'Treg répond');
      }
    }
    if (!morceaux.length && !soucis.length) return ignore('Aucun service relié pour l\'instant.');
    return soucis.length ? echec(soucis.join(' ; '), morceaux.join(' · ')) : ok(morceaux.join(' · '));
  },

  async cockpits(brain) {
    const k = await import('./cockpits.mjs');
    if (!k.listerCockpits(brain).length) return ignore('Aucun cockpit d\'entreprise relié.');
    const soucis = [];
    const e = await k.etatCockpits(brain);
    for (const c of e.cockpits) if (c.statut !== 'ok') soucis.push(`${c.nom || c.id} : ${c.message || c.statut}`);
    const a = await k.synchroniserAgendasCockpits(brain);
    for (const x of a.erreurs) soucis.push(`agenda de ${x.cockpit} : ${x.erreur}`);
    try { await (await import('./contacts.mjs')).synchroniserContactsCockpits(brain); } catch (x) { soucis.push(`contacts : ${x.message}`); }
    const detail = `${pluriel(e.cockpits.length, 'cockpit')}, ${pluriel(a.faits.reduce((s, x) => s + x.evenements, 0), 'rendez-vous')}`;
    return soucis.length ? echec(soucis.join(' ; '), detail) : ok(detail);
  },

  async emailing(brain) {
    const e = await import('./emailing.mjs');
    const etat = e.etatEmailing(brain);
    if (!etat.relie) return ignore('Aucun espace d\'emailing relié.');
    if (!etat.entreprises.length) return ignore('Aucune entreprise partagée avec l\'espace d\'emailing.');
    const r = await e.envoyer(brain);
    const detail = pluriel(r.envoyes, 'résumé envoyé', 'résumés envoyés');
    return r.erreurs.length ? echec(r.erreurs.map((x) => `${x.entreprise} : ${x.erreur}`).join(' ; '), detail) : ok(detail);
  },

  async agenda() {
    const g = await import('./google.mjs');
    if (!g.listerComptes().some((c) => !c.services || c.services.includes('agenda'))) return ignore('Aucun compte Google relié pour l\'agenda.');
    const a = await import('./agenda.mjs');
    const r = await a.synchroniserTousLesAgendas();
    const agendas = r.faits.reduce((s, x) => s + (x.suivis || 0), 0);
    const detail = `${pluriel(agendas, 'agenda relu', 'agendas relus')}, ${pluriel(r.faits.reduce((s, x) => s + (x.evenements || 0), 0), 'rendez-vous')}`;
    return r.erreurs.length ? echec(r.erreurs.map((x) => x.erreur).join(' ; '), detail) : ok(detail);
  },

  async mails(brain) {
    const g = await import('./google.mjs');
    if (!g.listerComptes().some((c) => !c.services || c.services.includes('mails'))) return ignore('Aucun compte Google relié pour les mails.');
    const r = await (await import('./courrier.mjs')).synchroniserTousLesCourriers(brain);
    const detail = `${pluriel(r.faits.length, 'boîte relue', 'boîtes relues')}, ${pluriel(r.faits.reduce((s, x) => s + (x.dans_la_boite || 0), 0), 'mail')} dans la boîte de réception`;
    return r.erreurs.length ? echec(r.erreurs.map((x) => `${x.email} : ${x.erreur}`).join(' ; '), detail) : ok(detail);
  },

  async analyse(brain, { avecIa }) {
    if (!avecIa) return ignore('Coûte de l\'IA : lance-le depuis la page Mails, ou avec « synchro --avec-ia ».');
    const c = await import('./courrier.mjs');
    const r = await c.analyserCourrier(brain);
    if (r.raison) return r.raison.includes('budget') ? echec(`Pas lancé : ${r.raison}.`) : ignore(r.raison);
    return ok(r.analyses ? `${pluriel(r.analyses, 'mail trié', 'mails triés')} par l'IA` : 'Aucun mail à trier.');
  },

  async croissance(brain) {
    if (!(config(brain).packs || []).includes('croissance')) return ignore('Le pack Croissance n\'est pas installé.');
    const ents = (await import('./croissance/entreprises.mjs')).entreprises(brain);
    const cpt = await import('./croissance/comptes.mjs');
    const mes = await import('./croissance/mesures.mjs');
    const pub = await import('./croissance/publicite.mjs');
    let contenus = 0; let releves = 0; let touchees = 0; const soucis = [];
    for (const e of ents) {
      const comptes = cpt.listerComptes(brain, e.id) || [];
      const avecPub = (() => { try { return pub.compte(brain, e.id); } catch { return null; } })();
      if (!comptes.length && !avecPub) continue;
      touchees += 1;
      if (comptes.length) {
        try { const b = await mes.collecter(brain, e.id); contenus += b.contenus; for (const x of b.erreurs) soucis.push(`${e.nom || e.id} : ${x}`); } catch (x) { soucis.push(`${e.nom || e.id} : ${x.message}`); }
      }
      if (avecPub) {
        try { await pub.relever(brain, e.id, { periode: (pub.etat(brain, e.id).releve || {}).periode || '7j' }); releves += 1; } catch (x) { soucis.push(`publicité de ${e.nom || e.id} : ${x.message}`); }
      }
    }
    if (!touchees) return ignore('Aucun compte de réseau social ni de publicité relié.');
    const detail = `${pluriel(contenus, 'contenu mesuré', 'contenus mesurés')}${releves ? `, ${pluriel(releves, 'compte publicitaire relevé', 'comptes publicitaires relevés')}` : ''}`;
    return soucis.length ? echec(soucis.join(' ; '), detail) : ok(detail);
  },

  async outils(brain) {
    const outils = (await import('./registre.mjs')).listerOutils(brain);
    if (!outils.length) return ignore('Aucun outil connecté pour l\'instant.');
    const introuvables = []; const expires = []; const aFinir = [];
    for (const o of outils) {
      if (o.etat === 'expire') expires.push(o.nom);
      else if (o.etat === 'a-finir') aFinir.push(o.nom);
      else if (o.cli && trouverExecutable(o.cli) === false) introuvables.push(o.nom);
    }
    const detail = `${pluriel(outils.length, 'outil')}${aFinir.length ? `, à finir : ${aFinir.join(', ')}` : ''}`;
    const soucis = [...(expires.length ? [`à reconnecter : ${expires.join(', ')}`] : []), ...(introuvables.length ? [`introuvable sur cet ordinateur : ${introuvables.join(', ')}`] : [])];
    return soucis.length ? echec(soucis.join(' ; '), detail) : ok(detail);
  },

  async maj(brain) {
    const r = await lancerMoteur(brain, ['maj', 'verifier'], { delai: 2 * 60 * 1000 });
    if (!r.ok) return echec(r.raison);
    if (!r.json.joignable) return echec(`Le dépôt de Brain OS ne répond pas (${r.json.disponible}).`);
    return ok(r.json.nouvelle_version ? `La version ${r.json.disponible} est disponible (tu as la ${r.json.installee}) : rien n'est installé sans toi.` : `À jour (${r.json.installee}).`);
  },

  async alertes(brain, { depuisInterface }) {
    const r = await (await import('./alertes.mjs')).evaluer(brain, { interface: depuisInterface, sansEnvoi: true });
    return ok(r.nouvelles.length ? `${pluriel(r.nouvelles.length, 'nouvelle alerte', 'nouvelles alertes')} dans la cloche` : 'Rien de nouveau.');
  },

  async registre(brain) {
    (await import('./registre.mjs')).regenererRegistre(brain);
    return ok('Carte du Brain refaite.');
  },

  async sauvegarde(brain, { pousser }) {
    if (!existe(path.join(brain, '.git'))) return ignore('Ce Brain n\'est pas encore suivi par git : la sauvegarde GitHub n\'est pas en place.');
    const r = await lancerMoteur(brain, ['synchroniser', ...(pousser ? [] : ['--sans-pousser'])], { delai: 5 * 60 * 1000 });
    if (!r.ok) return echec(r.raison);
    const j = r.json;
    if (j.secrets) return echec(`Rien n'est parti : ${pluriel(j.secrets.length, 'secret trouvé', 'secrets trouvés')} dans tes fichiers. Dis « cherche les secrets » à ton assistant.`);
    if (!j.envoye) return /rien de nouveau/i.test(j.raison || '') ? ok('Rien de nouveau à sauvegarder.') : echec(j.raison || 'Sauvegarde impossible.');
    if (/échoué/.test(j.resultat || '')) return echec(j.resultat, `${pluriel(j.fichiers, 'fichier')} enregistrés dans git`);
    return ok(`${pluriel(j.fichiers, 'fichier')} : ${j.resultat}.`);
  },
};

// ---------- Le verrou : une seule synchro à la fois, qu'elle vienne du bouton ou d'une commande ----------
// Hors du Brain (sinon la sauvegarde git l'emporterait) : dans le dossier temporaire, un nom par Brain.
const fichierVerrou = (brain) => path.join(os.tmpdir(), `brain-os-synchro-${crypto.createHash('sha1').update(path.resolve(brain).toLowerCase()).digest('hex').slice(0, 12)}.verrou`);
function prendreVerrou(brain) {
  const f = fichierVerrou(brain);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  try {
    // Un verrou de plus de 20 minutes vient d'une synchro interrompue : on le reprend.
    if (existe(f) && Date.now() - fs.statSync(f).mtimeMs > 20 * 60 * 1000) fs.rmSync(f, { force: true });
    fs.writeFileSync(f, JSON.stringify({ pid: process.pid, debut: new Date().toISOString() }), { flag: 'wx' });
    return true;
  } catch { return false; }
}
const rendreVerrou = (brain) => { try { fs.rmSync(fichierVerrou(brain), { force: true }); } catch { /* déjà parti */ } };
export const synchroEnCours = (brain) => existe(fichierVerrou(brain));

const DELAIS = { sauvegarde: 6 * 60 * 1000, maj: 3 * 60 * 1000 };
function avecDelai(promesse, ms) {
  let minuteur;
  return Promise.race([promesse, new Promise((_, non) => { minuteur = setTimeout(() => non(new Error('trop long : arrêté au bout de quelques minutes')), ms); })]).finally(() => clearTimeout(minuteur));
}

/**
 * Lance toutes les synchronisations, dans l'ordre, chacune isolée.
 * `seulement` / `sauf` : des identifiants d'ELEMENTS. `surEtape(element)` est appelé à chaque élément fini (pour l'interface).
 * Rend { debut, fin, duree_s, bilan: { ok, echec, ignore }, elements: [{ id, nom, statut, detail?, raison?, duree_s }] }.
 */
export async function synchroniserBrain(brain, { seulement = [], sauf = [], avecIa = false, pousser = true, depuisInterface = false, surEtape, remplacer = {} } = {}) {
  if (!prendreVerrou(brain)) return { deja: true, raison: 'Une synchronisation tourne déjà : attends qu\'elle finisse.' };
  const debut = new Date();
  const elements = [];
  try {
    for (const el of ELEMENTS) {
      const t0 = Date.now();
      let r;
      if ((seulement.length && !seulement.includes(el.id)) || sauf.includes(el.id)) r = ignore('Pas demandé cette fois.');
      else {
        if (surEtape) { try { surEtape({ id: el.id, nom: el.nom, statut: 'en-cours' }); } catch { /* l'affichage ne bloque rien */ } }
        try { r = await avecDelai(Promise.resolve((remplacer[el.id] || ETAPES[el.id])(brain, { avecIa, pousser, depuisInterface })), DELAIS[el.id] || 3 * 60 * 1000); } catch (e) { r = echec(e && e.message ? e.message : 'erreur inconnue'); }
      }
      const fait = { id: el.id, nom: el.nom, ...r, duree_s: Math.round((Date.now() - t0) / 100) / 10 };
      elements.push(fait);
      if (surEtape) { try { surEtape(fait); } catch { /* idem */ } }
    }
  } finally { rendreVerrou(brain); }
  const fin = new Date();
  const bilan = { ok: 0, echec: 0, ignore: 0 };
  for (const x of elements) bilan[x.statut] += 1;
  const resultat = { debut: debut.toISOString(), fin: fin.toISOString(), duree_s: Math.round((fin - debut) / 1000), bilan, elements };
  try { const e = etat(brain); e.synchro_brain = resultat; sauverEtat(brain, e); } catch { /* le résultat est quand même rendu */ }
  return resultat;
}

/** La dernière synchro complète, pour l'interface (heure et résumé). */
export function derniereSynchro(brain) {
  const s = etat(brain).synchro_brain;
  return { en_cours: synchroEnCours(brain), derniere: s || null, elements: ELEMENTS.map(({ id, nom, fait, cout }) => ({ id, nom, fait, cout })) };
}
