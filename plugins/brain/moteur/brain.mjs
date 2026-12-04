#!/usr/bin/env node
// Brain OS — le moteur. Une seule commande, sans dépendance : node 00_systeme/moteur/brain.mjs <commande>
// Les réponses sont en JSON pour que l'assistant les lise sans se tromper. Les erreurs sont des phrases en français.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ErreurBrain, erreur, lireArgs, lireValeur, trouverBrain, versionMoteur, DOSSIER_MOTEUR, config, etat, parcourir, existe } from './lib/base.mjs';

const AIDE = `Brain OS ${versionMoteur()} — le moteur

  installer <dossier> [--profil @profil.json]      crée un Brain
  domaine creer --nom "…" [--resume "…"] [--niveau starter|structuration|croissance|scale]
  casquette creer --id marketing [--domaine …]
  projet creer --nom "…" [--domaine …] [--modele lancer-offre]
  agent creer --nom … --casquette … --role "…" [--declencheurs "a, b"] [--modele recherche] [--temporaire] [--agit --accord]
  agent lister | agent modeles | agent archiver --nom …
  mission creer --agent … --titre "…" [--avec a,b] | mission terminer --mission … [--cout 0.12]
  exemple garder --mission … --pourquoi "…"
  consentement <partie> <oui|non|plus-tard> [--parler librement|sur-demande]
  registre | index
  check [--rapide] [--rapport]
  donnees ajouter|lister|modifier|retirer|tables <tableau> …
  journal session [--titre "…"] | journal dernieres
  outils regler <nom> --etat connecte|expire|a-finir [--skill …] [--cli …] [--sert-a "…"] [--exemples "a|b|c"] | outils lister
  budget | valeur [--periode 2026-11]
  coffre cle | coffre sceller | coffre ouvrir
  sauvegarde creer [--vers <dossier>] | sauvegarde tester | sauvegarde restaurer --depuis … --vers …
  synchroniser [--message "…"] | secrets
  routines lister | lancer <nom> | tic | planifier [--installer] | retirer | creer <nom> --demande "…" --quand "…" | regler <nom> --quand "…"
  notifier --titre "…" --texte "…"
  regles lister | ajouter --effet demander|autoriser --action envoyer|publier|payer|supprimer|modifier|lire|tout [--outil …] [--cible …] --texte "ses mots" | retirer <id>
  regles lecture --outil gmail --auto oui|non | regles tester --outil mcp__Gmail__send_message [--entree '{"to":"…"}'] [--automatique]
  consignes lister | ajouter --quand "…" --action envoyer|publier|modifier|brouillon --outil … --cible … --texte "ses mots" | regler <id> --actif oui|non | retirer <id>
  actions lister [--jours 7] [--statut incertain] | actions verifier <id> --statut fait|pas-fait
  relances preparer --cle … --titre "…" --constat "…" [--question "…"] [--brouillon @fichier] [--incertain "…"] [--change "…"]
  relances lister [--toutes] | repondre [id] --reponse montrer|reporter|faite|ecartee|utile|pas-utile [--jusqua ce-soir|demain|semaine|3h] | pause | reprendre
  telegram jeton @fichier | associer | envoyer --texte "…" | ecouter
  maj verifier | etat | nouveautes | appliquer [--elements a,b] [--jamais c] [--refuses d] | ajouter <élément> | plugins | revenir | reporter [--jours 7] [--ignorer X.Y.Z]
  packs lister | installer <entreprise|erp|24h|studio|vie> | retirer <pack>
  cockpits lister | ajouter --domaine … --url … --cle @fichier | cle <id> --cle @fichier | retirer <id>
  cockpits etat [<id>] [--periode 7j|30j|90j] | vue | tache <id> --titre "…" [--pole …] [--priorite …] [--echeance AAAA-MM-JJ] [--ref …]
  pont [etat] | activer --origine https://… --vers @fichier | retirer --origine https://… | couper
  desinstaller inventaire | demander --mode 1|2|3 --phrase "…" | annuler | confirmer
  diagnostic | interface [--port 4173] | version

Ajoute --brain <dossier> si tu n'es pas dans le dossier du Brain.`;

function dire(objet) { process.stdout.write((typeof objet === 'string' ? objet : JSON.stringify(objet, null, 2)) + '\n'); }
const liste = (v) => (v && v !== true ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : []);

async function principal() {
  const { pos, opt } = lireArgs(process.argv.slice(2));
  const [cmd, sous, ...reste] = pos;
  if (!cmd || cmd === 'aide' || opt.aide) return dire(AIDE);
  if (cmd === 'version') return dire({ version: versionMoteur(), moteur: DOSSIER_MOTEUR });
  const routine = Boolean(opt.routine);
  const notification = (texte) => { if (routine) dire(`NOTIFICATION: ${texte || 'RIEN'}`); };

  if (cmd === 'garde') {
    // Appelé par Claude Code avant et après chaque appel d'outil (hooks du plugin). Jamais d'erreur vers l'extérieur :
    // si le contrôle ne peut pas répondre, il se tait et le fonctionnement habituel de Claude Code s'applique.
    try {
      const brut = fs.readFileSync(0, 'utf8');
      const { garde } = await import('./lib/garde.mjs');
      const reponse = garde(JSON.parse(brut || '{}'));
      if (reponse) process.stdout.write(JSON.stringify(reponse));
    } catch { /* silence */ }
    return undefined;
  }
  if (cmd === 'installer') {
    if (!sous) erreur('Indique le dossier où créer le Brain : installer <dossier>');
    const { installer } = await import('./lib/squelette.mjs');
    const profil = opt.profil ? JSON.parse(lireValeur(opt.profil)) : {};
    return dire(installer(sous, profil));
  }
  if (cmd === 'sauvegarde' && sous === 'restaurer') {
    const { restaurer } = await import('./lib/coffre.mjs');
    return dire(restaurer({ depuis: opt.depuis, vers: opt.vers }));
  }

  const brain = trouverBrain(opt.brain !== true ? opt.brain : undefined);
  const S = () => import('./lib/squelette.mjs');
  const R = () => import('./lib/registre.mjs');
  const A = () => import('./lib/agents.mjs');
  const D = () => import('./lib/donnees.mjs');
  const C = () => import('./lib/coffre.mjs');
  const T = () => import('./lib/routines.mjs');

  switch (cmd) {
    case 'domaine': {
      if (sous !== 'creer') erreur('Commande : domaine creer --nom "…"');
      return dire((await S()).creerDomaine(brain, { nom: opt.nom, resume: opt.resume, niveau: opt.niveau, type: opt.type, casquettes: opt.casquettes ? liste(opt.casquettes) : undefined, departements: opt.departements ? liste(opt.departements) : undefined }));
    }
    case 'casquette': {
      if (sous !== 'creer') erreur('Commande : casquette creer --id marketing');
      return dire((await S()).creerCasquette(brain, { domaine: opt.domaine, id: opt.id, nom: opt.nom }));
    }
    case 'projet': {
      if (sous !== 'creer') erreur('Commande : projet creer --nom "…"');
      return dire((await S()).creerProjet(brain, { domaine: opt.domaine, nom: opt.nom, modele: opt.modele }));
    }
    case 'agent': {
      const a = await A();
      if (sous === 'creer') return dire(a.creerAgent(brain, { ...opt, temporaire: Boolean(opt.temporaire), agit: Boolean(opt.agit), accord: Boolean(opt.accord) }));
      if (sous === 'archiver') return dire(a.archiverAgent(brain, { nom: opt.nom || reste[0] }));
      if (sous === 'modeles') return dire(a.modelesAgents());
      if (sous === 'lister') return dire((await R()).listerAgents(brain));
      erreur('Commandes : agent creer | lister | modeles | archiver');
      break;
    }
    case 'mission': {
      const a = await A();
      if (sous === 'creer') return dire(a.creerMission(brain, opt));
      if (sous === 'terminer') return dire(a.terminerMission(brain, { ...opt, mission: opt.mission || reste[0] }));
      erreur('Commandes : mission creer | terminer');
      break;
    }
    case 'exemple': {
      if (sous !== 'garder') erreur('Commande : exemple garder --mission … --pourquoi "…"');
      return dire((await A()).garderExemple(brain, { mission: opt.mission || reste[0], pourquoi: lireValeur(opt.pourquoi) }));
    }
    case 'consentement': return dire((await S()).reglerConsentement(brain, sous, reste[0], opt.parler !== true ? opt.parler : undefined));
    case 'registre': return dire((await R()).regenererRegistre(brain));
    case 'index': { const r = await R(); const x = r.creerIndex(brain, { base: true }); r.regenererRegistre(brain); return dire(x); }
    case 'check': {
      const k = await import('./lib/check.mjs');
      const r = k.check(brain, { rapide: Boolean(opt.rapide) });
      if (routine) return notification(r.total.rouge ? `Le check a trouvé ${r.total.rouge} point(s) à corriger (score ${r.score}/100). Dis « check » pour les voir.` : 'RIEN');
      return dire(opt.rapport ? k.rapportCheck(r) : r);
    }
    case 'donnees': {
      const d = await D();
      if (sous === 'tables') return dire(d.tables(brain));
      const table = reste[0];
      if (sous === 'ajouter') return dire(d.ajouter(brain, table, lireValeur(reste[1] ?? opt.donnees)));
      if (sous === 'lister') return dire(d.lister(brain, table, reste.slice(1)));
      if (sous === 'modifier') return dire(d.modifier(brain, table, reste[1], lireValeur(reste[2] ?? opt.donnees)));
      if (sous === 'retirer') return dire(d.retirer(brain, table, reste[1]));
      erreur('Commandes : donnees ajouter|lister|modifier|retirer <tableau> … | donnees tables');
      break;
    }
    case 'journal': {
      const d = await D();
      if (sous === 'session') return dire(d.nouvelleSession(brain, opt.titre !== true ? opt.titre : undefined));
      if (sous === 'dernieres') return dire(d.dernieresSessions(brain, Number(opt.combien) || 3));
      erreur('Commandes : journal session | journal dernieres');
      break;
    }
    case 'outils': {
      const d = await D();
      if (sous === 'regler') return dire(d.reglerOutil(brain, reste[0] || opt.nom, opt));
      if (sous === 'lister') return dire((await R()).listerOutils(brain));
      erreur('Commandes : outils regler <nom> … | outils lister');
      break;
    }
    case 'budget': {
      const b = (await D()).budget(brain);
      if (routine) return notification(b.alerte ? `Budget IA : ${b.alerte} (${b.depense} $ sur ${b.plafond} $).` : 'RIEN');
      return dire(b);
    }
    case 'valeur': return dire((await D()).valeur(brain, opt.periode !== true ? opt.periode : undefined));
    case 'coffre': {
      const c = await C();
      if (sous === 'cle') return dire({ ...c.creerCle(), consigne: 'Ouvre le kit dans ton navigateur, imprime-le, range-le chez toi. Ne lis pas ce fichier dans la conversation.' });
      if (sous === 'sceller') return dire(c.sceller(brain));
      if (sous === 'ouvrir') return dire(c.ouvrir(brain, { ecraser: Boolean(opt.ecraser) }));
      erreur('Commandes : coffre cle | sceller | ouvrir');
      break;
    }
    case 'sauvegarde': {
      const c = await C();
      if (sous === 'creer') { const r = c.sauvegarder(brain, { vers: opt.vers !== true ? opt.vers : undefined, garder: opt.garder }); if (routine) return notification('RIEN'); return dire(r); }
      if (sous === 'tester') { const r = c.testerRestauration(brain, { depuis: opt.depuis !== true ? opt.depuis : undefined }); if (routine) return notification(r.ok ? 'RIEN' : 'Le test de restauration de ta sauvegarde a échoué. Dis « teste ma sauvegarde » pour voir.'); return dire(r); }
      erreur('Commandes : sauvegarde creer | tester | restaurer');
      break;
    }
    case 'synchroniser': {
      const r = (await C()).synchroniser(brain, { message: opt.message !== true ? opt.message : undefined, sansPousser: Boolean(opt['sans-pousser']) });
      if (routine) return notification(r.secrets ? `La sauvegarde GitHub est bloquée : ${r.secrets.length} secret(s) trouvé(s) dans tes fichiers.` : 'RIEN');
      return dire(r);
    }
    case 'secrets': return dire((await C()).chercherSecrets(brain));
    case 'routines': {
      const t = await T();
      if (!sous || sous === 'lister') return dire(t.listerRoutines(brain).map(({ demande, ...r }) => ({ ...r, demande: demande.slice(0, 120) })));
      if (sous === 'lancer') return dire(t.lancerRoutine(brain, reste[0], { force: Boolean(opt.force) }));
      if (sous === 'tic') return dire(t.tic(brain));
      if (sous === 'planifier') return dire(t.planifier(brain, { installer: Boolean(opt.installer) }));
      if (sous === 'retirer') return dire(t.planifier(brain, { retirer: true }));
      if (sous === 'creer') return dire(t.creerRoutine(brain, reste[0], { ...opt, demande: lireValeur(opt.demande) }));
      if (sous === 'regler') return dire(t.reglerRoutine(brain, reste[0], opt));
      erreur('Commandes : routines lister | lancer | tic | planifier | retirer | creer | regler');
      break;
    }
    case 'regles': {
      const g = await import('./lib/garde.mjs');
      if (!sous || sous === 'lister') return dire(g.lireRegles(brain));
      if (sous === 'ajouter') return dire(g.ajouterRegle(brain, { ...opt, texte: lireValeur(opt.texte) }));
      if (sous === 'retirer') return dire(g.retirer(brain, 'regles', reste[0] || opt.id));
      if (sous === 'lecture') return dire(g.reglerLecture(brain, opt.outil, opt.auto));
      if (sous === 'tester') {
        if (typeof opt.outil !== 'string') erreur('Indique --outil, par exemple mcp__Gmail__send_message.');
        let entree = {}; try { entree = opt.entree && opt.entree !== true ? JSON.parse(lireValeur(opt.entree)) : {}; } catch (e) { erreur(`--entree n'est pas du JSON valide : ${e.message}`); }
        return dire({ ...g.decider(brain, opt.outil, entree, { automatique: Boolean(opt.automatique), canal: opt.automatique ? 'routine' : 'session' }), contexte: opt.automatique ? 'une routine, sans personne' : 'une session où la personne est là' });
      }
      erreur('Commandes : regles lister | ajouter | retirer | lecture | tester');
      break;
    }
    case 'consignes': {
      const g = await import('./lib/garde.mjs');
      if (!sous || sous === 'lister') return dire({ consignes: g.lireRegles(brain).consignes });
      if (sous === 'ajouter') return dire(g.ajouterConsigne(brain, { ...opt, texte: lireValeur(opt.texte) }));
      if (sous === 'retirer') return dire(g.retirer(brain, 'consignes', reste[0] || opt.id));
      if (sous === 'regler') return dire(g.reglerConsigne(brain, reste[0] || opt.id, { actif: opt.actif }));
      erreur('Commandes : consignes lister | ajouter | regler | retirer');
      break;
    }
    case 'actions': {
      const g = await import('./lib/garde.mjs');
      if (!sous || sous === 'lister') {
        let a = g.lireActions(brain, { jours: Number(opt.jours) || 7 });
        if (typeof opt.statut === 'string') a = a.filter((x) => x.statut === opt.statut);
        return dire({ actions: a.slice(0, 200).map(({ empreinte, appel, ...x }) => x), total: a.length });
      }
      if (sous === 'verifier') return dire(g.verifierAction(brain, reste[0] || opt.id, opt.statut));
      erreur('Commandes : actions lister | verifier');
      break;
    }
    case 'relances': {
      const r = await import('./lib/relances.mjs');
      if (!sous || sous === 'lister') return dire(r.lister(brain, { toutes: Boolean(opt.toutes) }));
      if (sous === 'preparer') return dire(r.preparer(brain, { ...opt, brouillon: opt.brouillon && opt.brouillon !== true ? lireValeur(opt.brouillon) : '' }));
      if (sous === 'repondre') return dire(r.repondre(brain, reste[0] || (opt.id !== true ? opt.id : undefined), opt.reponse, { jusqua: opt.jusqua }));
      if (sous === 'pause' || sous === 'reprendre') return dire(r.regler(brain, { pause: sous === 'pause' }));
      erreur('Commandes : relances preparer | lister | repondre | pause | reprendre');
      break;
    }
    case 'notifier': return dire({ prevenu: (await T()).notifier(brain, opt.titre || 'Assistant', lireValeur(opt.texte) || '', liste(opt.canaux).length ? liste(opt.canaux) : ['fichier', 'telegram']) });
    case 'telegram': {
      const g = await import('./lib/telegram.mjs');
      if (sous === 'jeton') return dire(g.enregistrerJeton(lireValeur(reste[0] ?? opt.jeton)));
      if (sous === 'associer') return dire(await g.associer());
      if (sous === 'envoyer') return dire(await g.envoyerTelegram(lireValeur(opt.texte) || ''));
      if (sous === 'ecouter') return dire(await g.ecouter(brain, (await T()).lancerClaude, { unTour: Boolean(opt['un-tour']) }));
      erreur('Commandes : telegram jeton | associer | envoyer | ecouter');
      break;
    }
    case 'maj': {
      const m = await import('./lib/maj.mjs');
      const depuis = opt.depuis !== true ? opt.depuis : undefined;
      if (sous === 'verifier') { const r = m.verifier(brain, { depuis, depot: opt.depot !== true ? opt.depot : undefined }); if (routine) return notification(r.notification); return dire(r); }
      if (sous === 'nouveautes') return dire(m.nouveautes(brain, { depuis }));
      if (sous === 'appliquer') return dire(m.appliquer(brain, { depuis, elements: liste(opt.elements), refuses: liste(opt.refuses), jamais: liste(opt.jamais) }));
      if (sous === 'revenir') return dire(m.revenir(brain));
      if (sous === 'reporter') return dire(m.reporter(brain, { jours: opt.jours, ignorer: opt.ignorer !== true ? opt.ignorer : undefined }));
      if (sous === 'etat') return dire(m.etatMaj(brain));
      if (sous === 'plugins') return dire(m.mettreAJourPlugins(brain));
      if (sous === 'ajouter') return dire(m.ajouterElement(brain, String(reste[0] ?? opt.element ?? '')));
      erreur('Commandes : maj verifier | etat | nouveautes | appliquer | ajouter <élément> | plugins | revenir | reporter');
      break;
    }
    case 'packs': {
      const k = await import('./lib/kit.mjs');
      if (!sous || sous === 'lister') return dire(k.listerPacks(brain));
      if (sous === 'installer') return dire(k.installerPack(brain, reste[0] || opt.pack));
      if (sous === 'retirer') return dire(k.retirerPack(brain, reste[0] || opt.pack));
      erreur('Commandes : packs lister | installer <pack> | retirer <pack>');
      break;
    }
    case 'cockpits': {
      // Les cockpits d'entreprise (contrat cockpit-bridge/1) : la clé se lit dans un fichier, jamais sur la ligne de commande.
      const k = await import('./lib/cockpits.mjs');
      const cleLue = () => { if (typeof opt.cle !== 'string' || !opt.cle.startsWith('@')) erreur('Donne la clé dans un fichier : --cle @chemin (ou colle-la dans l\'interface, page Dirigeant). Jamais dans la conversation.'); return lireValeur(opt.cle); };
      if (!sous || sous === 'lister') return dire(k.listerCockpits(brain));
      if (sous === 'ajouter') return dire(await k.ajouterCockpit(brain, { domaine: opt.domaine, url: opt.url, cle: cleLue() }));
      if (sous === 'cle') return dire(await k.changerCle(brain, reste[0] || opt.id, cleLue()));
      if (sous === 'retirer') return dire(k.retirerCockpit(brain, reste[0] || opt.id));
      if (sous === 'etat') {
        const r = await k.etatCockpits(brain, { id: reste[0] || (opt.id !== true ? opt.id : undefined), periode: opt.periode });
        if (routine) return notification(k.notificationCockpits(r));
        return dire(r);
      }
      if (sous === 'vue') return dire(k.vueDirigeant(brain));
      if (sous === 'tache') return dire(await k.deposerTache(brain, reste[0] || opt.id, { titre: lireValeur(opt.titre), description: lireValeur(opt.description), pole: opt.pole, priorite: opt.priorite, echeance: opt.echeance, ref: opt.ref }));
      erreur('Commandes : cockpits lister | ajouter | cle | retirer | etat | vue | tache');
      break;
    }
    case 'pont': {
      // Le pont du cockpit central (brain-pont/1). La clé s'écrit dans le fichier choisi, jamais à l'écran.
      const p = await import('./lib/pont.mjs');
      if (!sous || sous === 'etat') return dire(p.etatPont());
      if (sous === 'activer') {
        if (typeof opt.vers !== 'string' || !opt.vers.startsWith('@')) erreur("Indique où écrire la clé : --vers @chemin-du-fichier (hors du Brain). Elle ne s'affiche jamais à l'écran.");
        const cible = path.resolve(opt.vers.slice(1));
        if (path.relative(brain, cible).split(path.sep)[0] !== '..' && !path.isAbsolute(path.relative(brain, cible))) erreur('Écris la clé hors du Brain : elle ne doit pas partir dans la sauvegarde.');
        const { cle, ...reste2 } = p.activerPont({ origine: opt.origine });
        fs.writeFileSync(cible, `${cle}\n`, { mode: 0o600 });
        return dire({ ...reste2, cle_ecrite_dans: cible, consigne: 'Colle cette clé dans ton cockpit central (page Brain OS → Connexion), puis supprime le fichier.' });
      }
      if (sous === 'retirer') return dire(p.retirerOrigine(opt.origine));
      if (sous === 'couper') return dire(p.couperPont());
      erreur('Commandes : pont etat | activer | retirer | couper');
      break;
    }
    case 'desinstaller': {
      const x = await import('./lib/desinstaller.mjs');
      if (sous === 'inventaire') return dire(x.inventaire(brain));
      if (sous === 'demander') return dire(x.demander(brain, { mode: opt.mode, phrase: opt.phrase }));
      if (sous === 'annuler') return dire(x.annuler());
      if (sous === 'confirmer') return dire(x.confirmer(brain, { export_vers: opt['export-vers'] !== true ? opt['export-vers'] : undefined }));
      erreur('Commandes : desinstaller inventaire | demander | annuler | confirmer');
      break;
    }
    case 'diagnostic': {
      // Un rapport pour le support : des chiffres et des états, jamais un nom, un texte ou un contenu.
      const c = config(brain); const e = etat(brain);
      const parDossier = {};
      for (const f of parcourir(brain, { ignorer: new Set(['.git', 'node_modules', 'moteur']) })) if (!f.dossier) { const k = f.rel.split('/')[0]; parDossier[k] = (parDossier[k] || 0) + 1; }
      const k = (await import('./lib/check.mjs')).check(brain, { rapide: true });
      const parCategorie = {};
      for (const x of k.constats) parCategorie[`${x.gravite}:${x.categorie}`] = (parCategorie[`${x.gravite}:${x.categorie}`] || 0) + 1;
      const r = await R();
      return dire({
        brain_os: versionMoteur(path.join(brain, '00_systeme/moteur')), systeme: `${os.platform()} ${os.release()}`, node: process.version,
        packs: c.packs, cree_le: c.cree, fichiers_par_dossier: parDossier,
        compte: { domaines: r.listerDomaines(brain).length, casquettes: r.listerCasquettes(brain).length, agents: r.listerAgents(brain).length, projets: r.listerProjets(brain).length, outils: r.listerOutils(brain).map((o) => `${o.nom}:${o.etat}`) },
        check: { score: k.score, ...k.total, par_categorie: parCategorie },
        routines: Object.fromEntries(Object.entries(e.routines || {}).map(([n, v]) => [n, v.dernier_statut])), planification: e.planification || 'aucune',
        sauvegarde: { derniere: (e.sauvegarde || {}).derniere || 'jamais', test: ((e.sauvegarde || {}).test || {}).ok ?? 'jamais' },
        git: existe(path.join(brain, '.git')) ? 'oui' : 'non',
        note: 'Ce rapport ne contient aucun nom, aucun texte et aucune donnée personnelle.',
      });
    }
    case 'interface': {
      // Le serveur tourne dans ce même programme : fermer la fenêtre (ou Ctrl+C) l'arrête vraiment.
      await import('./interface/serveur.mjs');
      return undefined;
    }
    default: erreur(`Commande inconnue : ${cmd}\n\n${AIDE}`);
  }
  return undefined;
}

principal().catch((e) => {
  if (e instanceof ErreurBrain) { process.stderr.write(`✗ ${e.message}\n`); process.exit(1); }
  process.stderr.write(`✗ Erreur inattendue du moteur : ${e.stack || e}\n`);
  process.exit(2);
});
