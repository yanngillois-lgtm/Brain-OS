#!/usr/bin/env node
// Brain OS — le moteur. Une seule commande, sans dépendance : node 00_systeme/moteur/brain.mjs <commande>
// Les réponses sont en JSON pour que l'assistant les lise sans se tromper. Les erreurs sont des phrases en français.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ErreurBrain, erreur, lireArgs, lireValeur, trouverBrain, versionMoteur, DOSSIER_MOTEUR, config, etat, parcourir, existe, dossierPrive, tailleLisible } from './lib/base.mjs';

const AIDE = `Brain OS ${versionMoteur()} — le moteur

  installer <dossier> [--profil @profil.json]      crée un Brain
  domaine creer --nom "…" [--resume "…"] [--niveau starter|structuration|croissance|scale]
  casquette creer --id marketing [--domaine …]
  projet creer --nom "…" [--domaine …] [--modele lancer-offre]
  agent creer --nom … --casquette … --role "…" [--declencheurs "a, b"] [--modele recherche] [--temporaire] [--agit --accord]
  agent lister | agent modeles | agent archiver --nom … | agent carte <nom>   (la carte d'agent au format A2A, refaite à chaque registre dans 05_registre/cartes/)
  agent journal [<nom>] [--jours 30]   (qui a fait quoi : sans nom, une ligne par agent ; avec un nom, ses missions, ses actions et ses demandes d'accord)
  agent budget [<nom>] [--mission 0.50] [--mois 10]   (ce que chaque agent a dépensé ce mois-ci ; régler : par mission, par mois, 0 = pas de plafond)
  mission creer --agent … --titre "…" [--demande "…"] [--livrable "…"] [--avec a,b]
  mission plan --mission … --etapes @etapes.json [--critere "réussi quand…"] | etape-ajouter --mission … --titre "…" [--outil … --verification "…"]
  mission etape --mission … --etape e1 --statut en-cours|fait|echec|saute [--resultat "…"] [--cout 0.05] | verifier --mission … [--etape e1] --ok oui|non --preuve "…"
  mission budget --mission … [--montant 1.50]   (voir ou relever le budget d'une mission ouverte)
  mission rapport --mission … | mission terminer --mission … [--resultat "…"] [--decisions "a|b"] [--cout 0.12] [--abandonnee]   (terminée = étapes finies + résultat vérifié)
  exemple garder --mission … --pourquoi "…"
  consentement <partie> <oui|non|plus-tard> [--parler librement|sur-demande]
  registre | index
  check [--rapide] [--rapport]
  donnees ajouter|lister|modifier|retirer|tables <tableau> …
  idees [tableau] | categories | ajouter <json|@fichier|-> | lister [--categorie … --domaine … --statut … --parent … --q … --actives] | lire <id>
  idees pieces dossier [<chemin>] | lien <id> <adresse> | fichier <id> <chemin> | lister <id> | detacher <id-pièce>   (pièces jointes ; le fichier va dans le dossier de ton cloud)
  idees decouper <id> [--garder <json>]   (l'assistant propose des sous-idées ; rien n'est écrit sans --garder '[{"titre":"…"}]')
  idees capturer "<une idée par ligne>" [--categorie …] | en-contenu <id> --domaine …   (capture rapide ; passer une idée en idée de contenu)
  idees modifier <id> <json> | rattacher <id> --domaine … [--projet …] | sous-idee <id-parent> <json>   (catégories, sous-idées, entreprise ; les contenus restent dans « contenus »)
  journal session [--titre "…"] | journal dernieres
  outils regler <nom> --etat connecte|expire|a-finir [--skill …] [--cli …] [--sert-a "…"] [--exemples "a|b|c"] | outils lister
  budget | valeur [--periode 2026-11]
  coffre cle | coffre sceller | coffre ouvrir
  sauvegarde creer [--vers <dossier>] | sauvegarde tester | sauvegarde restaurer --depuis … --vers …
  synchroniser [--message "…"] | secrets
  synchro [lancer] [--seulement agenda,mails] [--sauf sauvegarde] [--avec-ia] [--sans-pousser] | synchro etat | synchro elements   (toutes les synchros du Brain d'un coup : connexions, cockpits, agenda, mails, Croissance, outils, mises à jour, alertes, registre, sauvegarde ; un état par élément)
  routines lister | lancer <nom> | tic | planifier [--installer] | retirer | creer <nom> --demande "…" --quand "…" | regler <nom> --quand "…"
  notifier --titre "…" --texte "…"
  regles lister | ajouter --effet demander|autoriser --action envoyer|publier|payer|supprimer|modifier|lire|tout [--outil …] [--cible …] --texte "ses mots" | retirer <id>
  regles lecture --outil gmail --auto oui|non | regles tester --outil mcp__Gmail__send_message [--entree '{"to":"…"}'] [--automatique]
  consignes lister | ajouter --quand "…" --action envoyer|publier|modifier|brouillon --outil … --cible … --texte "ses mots" | regler <id> --actif oui|non | retirer <id>
  actions lister [--jours 7] [--statut incertain] [--agent …] [--mission …] | actions verifier <id> --statut fait|pas-fait
  accords [lister] [--statut en-attente|approuve|refuse|utilise|expire] | voir <id> | proposer --outil … --entree @parametres.json --pourquoi "…" [--mission …] | repondre <id> --oui|--non [--note "…"]   (la file des actions qui attendent ton oui)
  alertes [lister] [--non-lues] | evaluer | lu <id…|tout> | catalogue | regler <id> [--actif oui|non] [--canaux cloche,brief,telegram] [--niveau info|important|urgent] [--valeur N] | reinitialiser <id> | brief
  alertes rappel ajouter --texte "…" --quand "2027-01-15 09:00|chaque-jour 08:00|chaque-semaine lundi 08:00|chaque-mois 1 09:00" [--canaux …] [--niveau …] | rappel retirer <id>   (les alertes programmables : 00_systeme/alertes.json)
  relances preparer --cle … --titre "…" --constat "…" [--question "…"] [--brouillon @fichier] [--incertain "…"] [--change "…"]
  relances lister [--toutes] | repondre [id] --reponse montrer|reporter|faite|ecartee|utile|pas-utile [--jusqua ce-soir|demain|semaine|3h] | pause | reprendre
  telegram jeton @fichier | associer | envoyer --texte "…" | ecouter
  maj verifier | etat | nouveautes | appliquer [--elements a,b] [--jamais c] [--refuses d] | ajouter <élément> | plugins | revenir | reporter [--jours 7] [--ignorer X.Y.Z]
  packs lister | installer <entreprise|erp|24h|studio|croissance|vie> | retirer <pack>
  equipes lister | voir <équipe> | installer <équipe> [--domaine …] [--fichier equipe.json] | retirer <équipe>   (équipes d'agents prêtes : casquettes, agents, process, règles)
  competences [lister] [--rayon … --type outil|connaissance|process --q …] | voir <nom>   (la bibliothèque des skills, rangée par rayon)
  process lister | voir <id> | enregistrer @plan.json | archiver <id>   (les missions : des skills enchaînés, dessinés en Gantt dans l'interface)
  apparence [voir] | regler --json '{"mode":"clair","palette":"ocean","noms":{"espaces":{"taches":"À faire"}}}' | remettre   (l'habillage de l'interface)
  webinaire [etat] | inscrits <webinaire> | contacts <webinaire> [--domaine … --presents]   (pack Webinaire : le serveur de webinaire relié)
  stack [etat] | audit | catalogue <mot> | ajouter --nom … [--catalogue canva --site … --formule mensuel --montant 12 --prelevement 2026-12-15 --usage semaine] | modifier --id … | factures   (les outils et abonnements, leur coût, l'audit ; « factures » liste celles repérées dans les mails, sans rien télécharger)
  identite [<domaine>] [--couleur #7c5cff --sigle … --phrase … --site …]   (le logo, la couleur et la phrase de chaque entreprise ; le logo se pose dans la page Dirigeant)
  contacts [liste] [--q … --domaine … --accord oui|non] | etat | synchroniser | ajouter --nom … --email … [--domaine …] | modifier --id … | retirer --id …   (la base de contacts générale)
  cockpits lister | ajouter --domaine … --url … --cle @fichier | cle <id> --cle @fichier | retirer <id>
  emailing etat | relier --url … --cle @fichier | partager --domaine … | ne-plus-partager --domaine … | apercu --domaine … | envoyer [--domaine …] | delier   (le résumé autorisé de chaque entreprise vers ton espace en ligne, pour le moteur d'emailing)
  cockpits etat [<id>] [--periode 7j|30j|90j] | vue | tache <id> --titre "…" [--pole …] [--priorite …] [--echeance AAAA-MM-JJ] [--ref …]
  google client --fichier @client.json | connecter [--domaine …] | comptes | compte <email> [--domaine …] [--services agenda,mails] | deconnecter <email>
  agenda synchroniser | jour [--date AAAA-MM-JJ] | semaine [--date …] | conflits [--du … --au …] | creneaux [--date …] [--duree 30] [--de 09:00 --a 18:00]
  annee [voir] [--annee 2027] | objectif --titre "Chiffre d'affaires" --montant 30000 [--unite €] | mois <1-12> [--theme … --resultat 35000 --priorite … --action …] | objectif-du-mois <1-12>
  annee action ajouter --titre "…" --du AAAA-MM-JJ [--au …] [--type tache|preparation|lancement|vente|rendez-vous] [--objectif] [--hebdo --jusqua …] [--lieu …] [--note …] | action modifier <id> … | action fait <id> [--date …] [--non]
  annee planner mois <1-12> | planner semaine [--date …] | tableau   (« Mon année » : un objectif découpé en paliers, les actions du planner, le tableau de vision)
  agenda creer --compte … --agenda … --titre "…" --debut … --fin … [--lieu …] [--meet | --webinaire --lien https://…] [--description …] [--invites a@x.fr,b@y.fr [--inviter]] | modifier --compte … --agenda … --id … [--titre … --debut … --fin … --lieu … --lien … --description … --invites … --prevenir] | deplacer --compte … --agenda … --id … --debut … --fin … | annuler --compte … --agenda … --id …
  courrier synchroniser | resume | lister [--vue prioritaires|a-repondre|boite|newsletters|…] [--compte …] [--max 30] | lire --compte … --id …
  courrier analyser [--max 25] | mode observation|assiste [--jours 3-60] | agir --action lu|archiver|corbeille|restaurer|ranger|… --cibles compte:id,compte:id
  courrier brouillon --compte … --id … --texte @fichier   (range une réponse dans les brouillons de Gmail ; n'envoie rien)
  tri inventaire --compte … | etat [--recherche …] | compter|agir --compte … --expediteur …|--paquet … --action archiver|lu|corbeille | annuler --compte …   (le grand tri de toute la boîte)
  croissance entreprises | marque <entreprise> [--json @fichier] | regler <entreprise> --json '{"plateformes":["instagram"],"rythme":{"instagram":4}}'
  croissance idees <entreprise> | campagne <entreprise> --idee i-0001 --formats reel,carrousel [--objectif "…"] | campagnes <entreprise>
  croissance script <entreprise> <id> --texte @fichier [--accroches "a|b|c"] | scripts <entreprise> <campagne> | statut <entreprise> <id> <statut> | tracer <entreprise> <id>
  croissance semaine <entreprise> [--date AAAA-MM-JJ] | planifier <entreprise> <id> --date … [--heure 18:00] | retirer <entreprise> <publication> | plan <entreprise> [--date …] [--appliquer]
  croissance ensemble | travaux [--entreprise …] | ouvrier   (valider un script ou un montage se fait dans l'interface, par toi)
  croissance comptes <entreprise> | annuler <entreprise> <publication> | publier-dus | mesures <entreprise> | bilan <entreprise>   (relier un compte et programmer une publication se font dans l'interface, par toi)
  croissance concurrents <entreprise> | concurrent <entreprise> --nom "@compte" [--lien https://…] [--abonnes 12000] | repere <entreprise> <concurrent> --vues 90000 [--lien …] [--date AAAA-MM-JJ] [--accroche "…"] [--mecanisme "…"] | adapter <entreprise> <repère> [--angle "…"]
  croissance treg [etat|diagnostic|depenses|desactiver] | treg prix <outil> | relever <entreprise> <concurrent>   (relier Treg, régler les plafonds et accepter un prix au-dessus du seuil se font dans l'interface, par toi)
  croissance demarrer [<entreprise>] | capacites | mode [local|hybride] | poste [ordinateur|serveur]   (poste serveur : à lancer une fois sur le serveur)
  croissance ce-qui-marche <entreprise> | bilan-contenu <entreprise> <contenu> | noter-resultat <entreprise> <contenu> --date 2026-12-01 --vues 1200 [--heure 18:00] [--lien …] [--enregistrements 4] [--partages 2] [--commentaires 1] [--comptes-touches 900]
  croissance essai creer <entreprise> --a <contenu> --b <contenu> --variable accroche|format|heure|legende|miniature|sujet --hypothese "…" [--indicateur vues] [--jours 7] [--ecart 20] | essai arreter <entreprise> --essai <id>
  croissance reco suivre|ecarter <entreprise> --cle "<clé de la recommandation>"   (suivre prépare au plus un brouillon)
  croissance pub etat <entreprise> | pub relever <entreprise> [--periode 7j|30j|mois] | pub proposer <entreprise> --action pause|budget --campagne <id> [--valeur 12] [--nom "…"] [--raison "…"] | pub arret <entreprise>
      (relier le compte publicitaire, régler les garde-fous, approuver, créer une campagne et lever l'arrêt se font dans l'interface, par toi)
  mediatheque [etat] | lister [--espace <entreprise|commun>] [--type image|video|son|document] [--etiquette …] [--q "…"] | ranger <fichier> --espace <entreprise|commun> [--dossier …] [--nom "…"] [--etiquettes a,b] [--origine genere --outil … --prompt "…"]
  mediatheque dossier <entreprise|commun> <nom> [--dans <dossier>] | etiqueter <chemin…> --ajouter a,b [--retirer c] | deplacer <chemin…> --espace … [--dossier …] | archiver <chemin…> | archives | restaurer <chemin…> | copier [--vers <dossier hors du Brain>]
  croissance studio outils | installer-transcription | medias <entreprise> | importer <entreprise> <fichier> [--nom "…"] | transcrire <entreprise> <média>
  croissance studio montage <entreprise> <média> [--cadre vertical|carre|horizontal] [--de 12 --a 48] [--accroche "…"] [--contenu dc-0001] | consigne <entreprise> <montage> --texte "…" | rendre <entreprise> <montage>
  croissance studio clips <entreprise> <média> [--chercher] | clip <entreprise> <clip> | miniature <entreprise> <média> --texte "…" [--t 12] [--variantes] | attacher <entreprise> <montage> <contenu>
  desinstaller inventaire | demander --mode 1|2|3 --phrase "…" | annuler | confirmer
  demarrage [etat] | installer [--sans-ouvrir] [--port 4173] | retirer | lancer | arreter   (l'interface se lance toute seule à l'ouverture de session)
  mcp [servir] | installer | retirer | etat   (le serveur MCP du Brain, local : les agents IA lisent le Brain et y mènent leurs missions, sans réseau)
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

  if (cmd === 'mcp' && (!sous || sous === 'servir')) {
    // Le serveur MCP parle par l'entrée et la sortie : rien d'autre ne doit y être écrit. Sans Brain, il répond par des erreurs claires.
    let ici = null;
    try { ici = trouverBrain(opt.brain !== true ? opt.brain : undefined); } catch { ici = null; }
    const { servir } = await import('./lib/mcp.mjs');
    await servir(ici);
    return undefined;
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
      if (sous === 'carte') {
        const ag = (await R()).trouverAgent(brain, String(opt.nom || reste[0] || ''));
        if (!ag) erreur(`Agent introuvable : ${opt.nom || reste[0] || '(aucun nom)'}`);
        const carte = (await import('./lib/cartes.mjs')).carteAgent(brain, ag);
        if (!carte) erreur('Cet agent est dans une partie sensible du Brain : il n\'a pas de carte, il ne sort pas du Brain.');
        return dire(carte);
      }
      if (sous === 'journal') {
        const at = await import('./lib/attribution.mjs');
        const { lireActions } = await import('./lib/garde.mjs');
        const jours = Math.min(365, Math.max(1, Number(opt.jours) || 30));
        const nom = String(opt.nom || reste[0] || '');
        if (!nom) return dire(at.quiAFaitQuoi(brain, { jours, lireActions }));
        const j = at.journalAgent(brain, nom, { jours, lireActions, listerAccords: (await import('./lib/accords.mjs')).listerAccords, listerMissions: a.listerMissions });
        if (!j) erreur(`Agent introuvable : ${nom}.`);
        return dire(j);
      }
      if (sous === 'budget') {
        const bu = await import('./lib/budgets.mjs');
        const nom = String(opt.nom || reste[0] || '');
        if (!nom) return dire(bu.budgetsAgents(brain));
        const val = (v) => (v === undefined || v === true ? undefined : v);
        if (val(opt.mission) === undefined && val(opt.mois) === undefined) return dire(bu.budgetAgent(brain, nom));
        return dire(bu.reglerBudgetAgent(brain, nom, { parMission: val(opt.mission), mois: val(opt.mois) }));
      }
      erreur('Commandes : agent creer | lister | modeles | archiver | carte <nom> | budget [<nom> --mission 0.50 --mois 10]');
      break;
    }
    case 'mission': {
      const a = await A();
      if (sous === 'creer') return dire(a.creerMission(brain, { ...opt, demande: lireValeur(opt.demande), livrable: lireValeur(opt.livrable) }));
      const mi = await import('./lib/missions.mjs');
      const m = opt.mission || reste[0];
      const texteOpt = (v) => (v === undefined || v === true ? undefined : lireValeur(v));
      const ouiNon = (v) => (['oui', 'true', '1', 'ok'].includes(String(v)) ? true : ['non', 'false', '0'].includes(String(v)) ? false : undefined);
      if (sous === 'plan') {
        if (opt.etapes === undefined || opt.etapes === true) erreur('Il faut --etapes @fichier.json : une liste [{"titre": "…", "outil": "…", "verification": "…"}].');
        let etapes; try { etapes = JSON.parse(lireValeur(opt.etapes)); } catch (e) { erreur(`Étapes illisibles (JSON) : ${e.message}`); }
        return dire(mi.planifier(brain, m, { etapes, critere: texteOpt(opt.critere) }));
      }
      if (sous === 'etape-ajouter') return dire(mi.ajouterEtape(brain, m, { titre: texteOpt(opt.titre), outil: texteOpt(opt.outil), verification: texteOpt(opt.verification) }));
      if (sous === 'etape') return dire(mi.avancerEtape(brain, m, opt.etape, { statut: opt.statut, resultat: texteOpt(opt.resultat), cout: opt.cout === true ? undefined : opt.cout }));
      if (sous === 'verifier') return dire(mi.verifier(brain, m, { etape: opt.etape === true ? undefined : opt.etape, ok: ouiNon(opt.ok), preuve: texteOpt(opt.preuve) }));
      if (sous === 'rapport') return dire(mi.rapport(brain, m));
      if (sous === 'budget') {
        const bu = await import('./lib/budgets.mjs');
        const dossier = a.missionVisible(brain, m);
        return dire(opt.montant === undefined || opt.montant === true ? bu.budgetMission(brain, dossier) : bu.reglerBudgetMission(brain, dossier, opt.montant));
      }
      if (sous === 'terminer') return dire(mi.cloturer(brain, m, { resultat: texteOpt(opt.resultat), decisions: texteOpt(opt.decisions), cout: opt.cout === true ? undefined : opt.cout, abandonnee: Boolean(opt.abandonnee) }));
      erreur('Commandes : mission creer | plan | etape-ajouter | etape | verifier | rapport | budget | terminer');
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
    case 'mediatheque': {
      const m = await import('./lib/mediatheque.mjs');
      const t = (v) => (typeof v === 'string' ? v : undefined);
      if (!sous || sous === 'etat') { const l = m.lister(brain); return dire({ total: l.total, taille: tailleLisible(l.taille), archives: l.archives, copie: l.copie, espaces: l.espaces.map((e) => ({ id: e.id, nom: e.nom, medias: e.n, dossiers: e.dossiers.map((d) => d.chemin) })) }); }
      if (sous === 'lister') {
        const q = String(t(opt.q) || '').toLowerCase();
        const liste = m.lister(brain).medias.filter((x) => (!t(opt.espace) || x.espace === opt.espace) && (!t(opt.type) || x.type === opt.type) && (!t(opt.etiquette) || x.etiquettes.includes(opt.etiquette)) && (!q || `${x.nom} ${x.fichier} ${x.etiquettes.join(' ')} ${x.note}`.toLowerCase().includes(q)));
        return dire({ trouves: liste.length, medias: liste.slice(0, Number(opt.limite) || 50).map((x) => ({ chemin: `${m.DOSSIER}/${x.chemin}`, nom: x.nom, type: x.type, etiquettes: x.etiquettes, droits: x.droits, taille: tailleLisible(x.taille), ajoute: x.ajoute })) });
      }
      const dansLaMediatheque = (c) => String(c || '').replace(/\\/g, '/').replace(new RegExp(`^${m.DOSSIER}/`), '');
      if (sous === 'ranger') return dire(await m.ranger(brain, reste[0], { espace: t(opt.espace) || m.COMMUN, dossier: t(opt.dossier) || '', nom: t(opt.nom), etiquettes: t(opt.etiquettes), origine: t(opt.origine) || 'depot', outil: t(opt.outil), prompt: t(opt.prompt), droits: t(opt.droits), note: t(opt.note) }));
      if (sous === 'dossier') return dire(m.creerDossier(brain, reste[0], reste[1], t(opt.dans) || ''));
      const chemins = () => { if (!reste.length) erreur('Donne le chemin d\'au moins un média (celui que « mediatheque lister » affiche).'); return reste.map(dansLaMediatheque); };
      if (sous === 'etiqueter') return dire(m.etiqueter(brain, chemins(), { ajouter: t(opt.ajouter), retirer: t(opt.retirer) }));
      if (sous === 'deplacer') return dire(m.deplacer(brain, chemins(), { espace: t(opt.espace), dossier: t(opt.dossier) || '' }));
      if (sous === 'archiver') return dire(m.archiver(brain, chemins()));
      if (sous === 'archives') return dire(m.listerArchives(brain));
      if (sous === 'restaurer') return dire(m.restaurer(brain, chemins()));
      if (sous === 'copier') { const r = await m.copier(brain, { vers: t(opt.vers) }); return dire({ ...r, taille: tailleLisible(r.taille) }); }
      return erreur('Commande inconnue. Essaie : mediatheque etat | lister | ranger | dossier | etiqueter | deplacer | archiver | archives | restaurer | copier.');
    }
    case 'idees': {
      const i = await import('./lib/idees/coeur.mjs');
      const t = (v) => (typeof v === 'string' ? v : undefined);
      const json = (v) => { const brut = lireValeur(v); if (brut === undefined) erreur('Il manque les données, en JSON, dans un fichier avec @chemin, ou sur l\'entrée avec -.'); try { return JSON.parse(brut); } catch (e) { return erreur(`Ce n'est pas du JSON valide : ${e.message}`); } };
      if (!sous || sous === 'tableau') return dire(i.tableauDeBord(brain));
      if (sous === 'categories') return dire((await import('./lib/idees/categories.mjs')).listerCategories(brain, { toutes: Boolean(opt.toutes) }));
      if (sous === 'ajouter') return dire(i.ajouterIdees(brain, json(reste[0] ?? opt.donnees), { origine: t(opt.origine) }));
      if (sous === 'lister') return dire(i.listerIdees(brain, { categorie: t(opt.categorie), domaine: t(opt.domaine), projet: t(opt.projet), statut: t(opt.statut), parent: t(opt.parent), q: t(opt.q), actives: Boolean(opt.actives), racines: Boolean(opt.racines) }));
      if (sous === 'lire') return dire(i.lireIdee(brain, String(reste[0] || '')));
      if (sous === 'modifier') return dire(i.modifierIdee(brain, String(reste[0] || ''), json(reste[1] ?? opt.donnees)));
      if (sous === 'rattacher') return dire(i.modifierIdee(brain, String(reste[0] || ''), { ...(t(opt.domaine) ? { domaine: opt.domaine } : {}), ...(t(opt.projet) ? { projet: opt.projet } : {}), a_confirmer: null }));
      if (sous === 'sous-idee') { const x = json(reste[1] ?? opt.donnees); return dire(i.ajouterIdees(brain, (Array.isArray(x) ? x : [x]).map((y) => ({ ...y, parent: String(reste[0] || '') })))); }
      if (sous === 'pieces') {
        const p = await import('./lib/idees/pieces.mjs'); const quoi = reste[0];
        if (quoi === 'dossier') return dire(reste[1] !== undefined || opt.retirer ? p.reglerDossier(brain, opt.retirer ? '' : reste.slice(1).join(' ')) : p.etatPieces(brain));
        if (quoi === 'lien') return dire(p.joindreLien(brain, String(reste[1] || ''), { url: String(reste[2] || ''), nom: t(opt.nom) }));
        if (quoi === 'fichier') { const f = path.resolve(String(reste[2] || '')); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) erreur(`Fichier introuvable : ${f}`); return dire(p.joindreFichier(brain, String(reste[1] || ''), { nom: t(opt.nom) || path.basename(f), contenu: fs.readFileSync(f) })); }
        if (quoi === 'detacher') return dire(p.detacherPiece(brain, String(reste[1] || '')));
        if (quoi === 'lister' || /^[a-z]-\d+$/.test(quoi || '')) return dire(p.listerPieces(brain, quoi === 'lister' ? String(reste[1] || '') : quoi));
        erreur('Commandes : idees pieces dossier [<chemin> | --retirer] | lien <id-idée> <adresse> [--nom …] | fichier <id-idée> <chemin> | lister <id-idée> | detacher <id-pièce>');
      }
      if (sous === 'decouper') { const d = await import('./lib/idees/decoupage.mjs'); return dire(opt.garder ? d.garderDecoupage(brain, String(reste[0] || ''), json(opt.garder)) : await d.proposerDecoupage(brain, String(reste[0] || ''))); }
      if (['chercher', 'jumelles', 'fusionner', 'distinctes'].includes(sous)) {
        const r = await import('./lib/idees/recherche.mjs');
        if (sous === 'chercher') return dire(r.chercherIdees(brain, reste.join(' '), { categorie: t(opt.categorie), domaine: t(opt.domaine), actives: Boolean(opt.actives), limite: Number(opt.limite) || 20 }));
        if (sous === 'jumelles') return dire(r.ideesJumelles(brain, { id: reste[0] ? String(reste[0]) : undefined }));
        if (sous === 'fusionner') return dire(r.fusionnerIdees(brain, String(reste[0] || ''), String(reste[1] || '')));
        return dire(r.declarerDistinctes(brain, String(reste[0] || ''), String(reste[1] || '')));
      }
      if (sous === 'capturer') return dire(i.capturerIdees(brain, reste.join('\n'), { categorie: opt.categorie, domaine: opt.domaine, origine: opt.origine }));
      if (sous === 'en-contenu') return dire(i.passerEnContenu(brain, String(reste[0] || ''), { domaine: opt.domaine }));
      erreur('Commandes : idees tableau | categories | ajouter | capturer | lister | chercher <mots> | jumelles [<id>] | fusionner <id-gardée> <id-autre> | distinctes <id> <id> | lire <id> | modifier <id> | rattacher <id> --domaine … | sous-idee <id-parent> | en-contenu <id> --domaine … | decouper <id>');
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
    case 'synchro': {
      // Tout le Brain d'un geste (le bouton de l'interface fait la même chose). Lire et sauvegarder : rien n'est publié ni envoyé.
      const y = await import('./lib/synchro.mjs');
      if (sous === 'etat') return dire(y.derniereSynchro(brain));
      if (sous === 'elements') return dire(y.ELEMENTS);
      if (sous && sous !== 'lancer') erreur('Commandes : synchro [lancer] [--seulement a,b] [--sauf a,b] [--avec-ia] [--sans-pousser] | synchro etat | synchro elements');
      const r = await y.synchroniserBrain(brain, { seulement: liste(opt.seulement), sauf: liste(opt.sauf), avecIa: Boolean(opt['avec-ia']) && !routine, pousser: !opt['sans-pousser'] });
      if (routine) return notification(r.deja ? 'RIEN' : r.bilan.echec ? `Synchro du Brain : ${r.elements.filter((x) => x.statut === 'echec').map((x) => `${x.nom} (${x.raison})`).join(' ; ')}` : 'RIEN');
      return dire(r);
    }
    case 'secrets': return dire((await C()).chercherSecrets(brain));
    case 'routines': {
      const t = await T();
      if (!sous || sous === 'lister') return dire(t.listerRoutines(brain).map(({ demande, ...r }) => ({ ...r, demande: demande.slice(0, 120) })));
      if (sous === 'lancer') return dire(t.lancerRoutine(brain, reste[0], { force: Boolean(opt.force) }));
      if (sous === 'tic') {
        const r = t.tic(brain);
        // Après les routines et les relances : le passage des alertes (sans IA), qui envoie aussi ce que les heures calmes retenaient.
        try { const x = await (await import('./lib/alertes.mjs')).evaluer(brain); r.alertes = { nouvelles: x.nouvelles.length, envoyees: x.envoyees }; } catch (e) { r.alertes = { erreur: e.message }; }
        return dire(r);
      }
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
        if (typeof opt.agent === 'string') a = a.filter((x) => x.agent === opt.agent);
        if (typeof opt.mission === 'string') a = a.filter((x) => x.mission && (x.mission === opt.mission || x.mission.endsWith(`/${opt.mission}`)));
        return dire({ actions: a.slice(0, 200).map(({ empreinte, appel, ...x }) => x), total: a.length });
      }
      if (sous === 'verifier') return dire(g.verifierAction(brain, reste[0] || opt.id, opt.statut));
      erreur('Commandes : actions lister | verifier');
      break;
    }
    case 'accords': {
      const ac = await import('./lib/accords.mjs');
      if (!sous || sous === 'lister') return dire(ac.listerAccords(brain, { statut: opt.statut === true ? undefined : opt.statut }).map(ac.apercu));
      if (sous === 'voir') return dire(ac.lireAccord(brain, reste[0] || opt.id));
      if (sous === 'proposer') {
        let entree = {};
        if (opt.entree !== undefined && opt.entree !== true) { try { entree = JSON.parse(lireValeur(opt.entree)); } catch (e) { erreur(`Paramètres illisibles (JSON) : ${e.message}`); } }
        return dire(ac.apercu(ac.mettreEnFile(brain, { outil: opt.outil, entree, pourquoi: lireValeur(opt.pourquoi), mission: opt.mission === true ? '' : opt.mission, origine: process.env.BRAIN_OS_AUTOMATIQUE ? 'routine' : 'session' })));
      }
      if (sous === 'repondre') {
        if (Boolean(opt.oui) === Boolean(opt.non)) erreur('Réponds --oui ou --non.');
        return dire(ac.apercu(ac.repondreAccord(brain, reste[0] || opt.id, { oui: Boolean(opt.oui), note: lireValeur(opt.note) })));
      }
      erreur('Commandes : accords [lister] | voir <id> | proposer | repondre <id> --oui|--non');
      break;
    }
    case 'alertes': {
      const A = await import('./lib/alertes.mjs');
      const oui = (v) => (v === undefined ? undefined : v === true || /^(oui|true|1)$/i.test(String(v)));
      if (!sous || sous === 'lister') return dire(A.listerAlertes(brain, { nonLues: Boolean(opt['non-lues']), max: opt.max }));
      if (sous === 'evaluer') { const x = await A.evaluer(brain); return dire({ nouvelles: x.nouvelles.map((a) => ({ titre: a.titre, texte: a.texte, niveau: a.niveau })), envoyees: x.envoyees }); }
      if (sous === 'lu') return dire(A.marquerLues(brain, reste.length ? reste : 'tout'));
      if (sous === 'catalogue') return dire(A.catalogue(brain));
      if (sous === 'regler') return dire(A.reglerAlerte(brain, reste[0], { actif: oui(opt.actif), canaux: opt.canaux === undefined ? undefined : liste(opt.canaux), niveau: opt.niveau === undefined ? undefined : String(opt.niveau), valeur: opt.valeur === undefined ? undefined : opt.valeur }));
      if (sous === 'reinitialiser') return dire(A.reinitialiserAlerte(brain, reste[0]));
      if (sous === 'brief') return dire(await A.pourBrief(brain));
      if (sous === 'rappel' && reste[0] === 'ajouter') return dire(A.ajouterRappel(brain, { texte: lireValeur(opt.texte), quand: opt.quand, canaux: liste(opt.canaux).length ? liste(opt.canaux) : undefined, niveau: opt.niveau }));
      if (sous === 'rappel' && reste[0] === 'retirer') return dire(A.retirerRappel(brain, reste[1]));
      erreur('Commandes : alertes lister | evaluer | lu | catalogue | regler | reinitialiser | brief | rappel ajouter | rappel retirer');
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
    case 'equipes': {
      const q = await import('./lib/equipes.mjs');
      const id = reste[0] || opt.equipe;
      if (!sous || sous === 'lister') return dire(q.listerEquipes(brain));
      if (sous === 'voir') return dire(q.voirEquipe(brain, { id, fichier: opt.fichier }));
      if (sous === 'installer') return dire(q.installerEquipe(brain, { id, fichier: opt.fichier, domaine: opt.domaine }));
      if (sous === 'retirer') return dire(q.retirerEquipe(brain, { id }));
      erreur('Commandes : equipes lister | voir <équipe> | installer <équipe> [--domaine …] [--fichier equipe.json] | retirer <équipe>');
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
    case 'competences': {
      const c = await import('./lib/competences.mjs');
      if (sous === 'voir') return dire(c.ficheCompetence(brain, String(reste[0] || opt.nom || '')));
      if (sous && sous !== 'lister') erreur('Commandes : competences [lister] | voir <nom>');
      const b = c.bibliotheque(brain); const q = String(opt.q || '').toLowerCase();
      return dire({ ...b, competences: b.competences.filter((x) => (!opt.rayon || x.categorie === opt.rayon) && (!opt.type || x.type === opt.type) && (!q || `${x.nom} ${x.titre} ${x.resume} ${x.quand}`.toLowerCase().includes(q))) });
    }
    case 'process': {
      const p = await import('./lib/process.mjs');
      if (!sous || sous === 'lister') return dire(p.listerProcess(brain));
      if (sous === 'voir') return dire(p.lireProcess(brain, String(reste[0] || opt.id || '')));
      if (sous === 'enregistrer') { const c = await import('./lib/competences.mjs'); return dire(p.enregistrerProcess(brain, JSON.parse(lireValeur(reste[0] || opt.plan) || '{}'), c.donneesBibliotheque().competences)); }
      if (sous === 'archiver') return dire(p.archiverProcess(brain, String(reste[0] || opt.id || '')));
      erreur('Commandes : process lister | voir <id> | enregistrer @plan.json | archiver <id>');
      break;
    }
    case 'apparence': {
      // L'apparence de l'interface : mode clair ou sombre, couleurs, noms de l'assistant et des espaces.
      const a = await import('./lib/apparence.mjs');
      if (!sous || sous === 'voir') return dire(a.apparence(brain));
      if (sous === 'regler') { let ch; try { ch = JSON.parse(lireValeur(opt.json)); } catch { erreur('Donne les changements en JSON : --json \'{"mode":"clair"}\' ou --json @fichier.'); } return dire(a.reglerApparence(brain, ch)); }
      if (sous === 'remettre') return dire(a.remettreApparence(brain));
      return erreur('apparence : voir | regler --json … | remettre');
    }
    case 'webinaire': {
      const w = await import('./lib/webinaires.mjs');
      if (sous === 'etat' || !sous) { const e = await w.etatWebinaires(); return dire({ lien: e.lien, erreur: e.erreur, courrier: e.courrier, webinaires: (e.webinaires || []).map((x) => ({ slug: x.slug, titre: x.titre, mode: x.mode, debut: x.debut, phase: x.etat.phase, ...x.bilan })) }); }
      if (sous === 'inscrits') return dire(await w.inscritsWebinaire(String(reste[0] || '')));
      if (sous === 'contacts') return dire(await w.verserInscrits(brain, String(reste[0] || ''), { domaine: typeof opt.domaine === 'string' ? opt.domaine : '', presentsSeulement: Boolean(opt.presents) }));
      return erreur('webinaire : etat | inscrits <webinaire> | contacts <webinaire> [--domaine …] [--presents]');
    }
    case 'stack': {
      // La stack technique : les outils et abonnements, leur coût, l'audit, les factures repérées dans les mails.
      const st = await import('./lib/stack.mjs');
      const t = (v) => (typeof v === 'string' ? v : undefined);
      if (!sous || sous === 'etat') { const e = st.etatStack(brain, { avecLogo: false }); return dire({ totaux: e.totaux, par_categorie: e.par_categorie, outils: e.outils.map((o) => ({ id: o.id, nom: o.nom, site: o.site, categorie: o.categorie_nom, formule: o.formule || '', montant: o.montant || 0, mensuel: o.mensuel, prochain: o.prochain, usage: o.usage || '', statut: o.statut, archive: Boolean(o.archive) })), factures: e.factures.length }); }
      if (sous === 'audit') return dire(st.audit(brain));
      if (sous === 'catalogue') return dire(st.chercherCatalogue(reste.join(' ')).map((c) => ({ slug: c.slug, nom: c.nom, site: c.site, categorie: c.categorie, phrase: c.phrase })));
      const c = {}; for (const k of ['nom', 'site', 'phrase', 'categorie', 'formule', 'montant', 'prelevement', 'debut', 'usage', 'statut', 'plan', 'domaine', 'catalogue', 'type', 'notes']) if (t(opt[k]) !== undefined) c[k] = opt[k];
      if (sous === 'ajouter') return dire({ ...(await st.ajouterOutil(brain, c)), logo: undefined });
      if (sous === 'modifier') return dire({ ...st.modifierOutil(brain, t(opt.id) || '', c), logo: undefined });
      if (sous === 'factures') { const f = await import('./lib/stack-factures.mjs'); return dire(await f.chercherFactures(brain)); }
      erreur('Commandes : stack [etat] | audit | catalogue <mot> | ajouter --nom … | modifier --id … | factures');
    }
    case 'identite': {
      // L'identité d'une entreprise dans l'interface : couleur, sigle, phrase, site. Le logo se pose depuis la page Dirigeant.
      const i = await import('./lib/identites.mjs');
      const t = (v) => (typeof v === 'string' ? v : undefined);
      if (!sous) return dire(i.identites(brain, { avecLogo: false }));
      const c = {}; for (const k of ['couleur', 'sigle', 'phrase', 'site']) if (t(opt[k]) !== undefined) c[k] = opt[k];
      const r = Object.keys(c).length ? i.reglerIdentite(brain, sous, c) : i.identite(brain, sous);
      return dire({ ...r, logo: undefined });
    }
    case 'contacts': {
      // La base de contacts générale : les contacts des cockpits (copie en lecture seule) et les contacts directs.
      const c = await import('./lib/contacts.mjs');
      const t = (v) => (typeof v === 'string' ? v : undefined);
      if (!sous || sous === 'liste') return dire(c.listerContacts(brain, { q: t(opt.q) || reste[0] || '', domaine: t(opt.domaine) || '', source: t(opt.source) || '', accord: t(opt.accord) || '' }));
      if (sous === 'etat') return dire(c.etatContacts(brain));
      if (sous === 'synchroniser') {
        const r = await c.synchroniserContactsCockpits(brain);
        // Depuis la routine : une phrase seulement s'il y a du nouveau, avec des nombres et aucun nom.
        if (routine) return notification(c.signalerChangementsContacts(brain));
        return dire(r);
      }
      if (sous === 'ajouter') return dire(c.ajouterContact(brain, { nom: t(opt.nom), email: t(opt.email), telephone: t(opt.telephone), societe: t(opt.societe), domaine: t(opt.domaine), note: t(opt.note) }));
      if (sous === 'modifier') return dire(c.modifierContact(brain, String(opt.id || reste[0] || ''), { nom: t(opt.nom), email: t(opt.email), telephone: t(opt.telephone), societe: t(opt.societe), domaine: t(opt.domaine), note: t(opt.note) }));
      if (sous === 'retirer') return dire(c.retirerContact(brain, String(opt.id || reste[0] || '')));
      return erreur('contacts : liste [--q … --domaine … --source direct|cockpit --accord oui|non] | etat | synchroniser | ajouter --nom … --email … [--telephone … --societe … --domaine … --note …] | modifier --id … | retirer --id …');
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
    case 'emailing': {
      // Le pont vers le moteur d'emailing : un résumé autorisé par entreprise, jamais de contact ni de partie sensible.
      const e = await import('./lib/emailing.mjs');
      if (!sous || sous === 'etat') return dire(e.etatEmailing(brain));
      if (sous === 'relier') { if (typeof opt.cle !== 'string' || !opt.cle.startsWith('@')) erreur('Donne la clé dans un fichier : --cle @chemin. Jamais dans la conversation.'); return dire(await e.relier(brain, { url: opt.url, cle: lireValeur(opt.cle) })); }
      if (sous === 'partager') return dire(e.partager(brain, opt.domaine, true));
      if (sous === 'ne-plus-partager') return dire(e.partager(brain, opt.domaine, false));
      if (sous === 'apercu') return dire(e.apercu(brain, opt.domaine));
      if (sous === 'envoyer') return dire(await e.envoyer(brain, { domaine: opt.domaine !== true ? opt.domaine : undefined }));
      if (sous === 'delier') return dire(e.delier(brain));
      erreur('Commandes : emailing etat | relier | partager | ne-plus-partager | apercu | envoyer | delier');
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
    case 'google': {
      const g = await import('./lib/google.mjs');
      if (sous === 'client') { if (typeof opt.fichier !== 'string' || !opt.fichier.startsWith('@')) erreur('Donne le fichier téléchargé : --fichier @chemin/client.json'); return dire(g.enregistrerClient(lireValeur(opt.fichier))); }
      if (sous === 'connecter') {
        const { url, fin } = await g.demarrerConnexion({ domaine: opt.domaine !== true ? opt.domaine : '' });
        process.stdout.write(`Ouvre cette page pour relier ton compte Google (elle s'ouvre toute seule) :\n\n  ${url}\n\n`);
        g.ouvrirNavigateur(url);
        return dire(await fin);
      }
      if (!sous || sous === 'comptes') return dire({ client: g.clientConfigure(), comptes: g.listerComptes() });
      if (sous === 'compte') return dire(g.reglerCompte(reste[0], { domaine: opt.domaine !== true ? opt.domaine : undefined, services: opt.services ? liste(opt.services) : undefined }));
      if (sous === 'deconnecter') return dire(await g.deconnecter(reste[0]));
      erreur('Commandes : google client | connecter | comptes | compte | deconnecter');
      break;
    }
    case 'agenda': {
      const a = await import('./lib/agenda.mjs');
      const jour = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date().toLocaleDateString('sv-SE'));
      const plus = (j, n) => { const d = new Date(`${j}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
      const court = (e) => ({ debut: e.debut, fin: e.fin, journee: e.journee, titre: e.titre, agenda: e.calendrier_nom, compte: e.compte, lieu: e.lieu, visio: Boolean(e.visio), participants: e.participants, id: e.id, calendrier: e.calendrier });
      if (sous === 'synchroniser') { const k = await import('./lib/cockpits.mjs'); const r = await a.synchroniserTousLesAgendas(); const c = await k.synchroniserAgendasCockpits(brain); return dire({ ...r, cockpits: c.faits, erreurs: [...r.erreurs, ...c.erreurs] }); }
      if (!sous || sous === 'jour') { const j = jour(opt.date); const l = a.evenements({ du: j, au: plus(j, 1) }); return dire({ date: j, rendez_vous: l.map(court), conflits: a.conflits(l).map((c) => ({ a: c.a.titre, b: c.b.titre, minutes: c.minutes })), agendas: a.etatAgendas().map((x) => ({ email: x.email, derniere: x.derniere })) }); }
      if (sous === 'semaine') { const j = jour(opt.date); const l = a.evenements({ du: j, au: plus(j, 7) }); return dire({ du: j, au: plus(j, 7), rendez_vous: l.map(court), conflits: a.conflits(l).length }); }
      if (sous === 'conflits') { const du = jour(opt.du); const l = a.evenements({ du, au: typeof opt.au === 'string' ? opt.au : plus(du, 14) }); return dire(a.conflits(l).map((c) => ({ a: court(c.a), b: court(c.b), minutes: c.minutes }))); }
      if (sous === 'creneaux') return dire(a.creneaux({ date: jour(opt.date), duree: Number(opt.duree) || 30, debutJour: typeof opt.de === 'string' ? opt.de : '09:00', finJour: typeof opt.a === 'string' ? opt.a : '18:00' }));
      if (sous === 'creer') return dire(await a.creerEvenement(String(opt.compte || ''), String(opt.agenda || ''), { titre: lireValeur(opt.titre), debut: opt.debut, fin: opt.fin, lieu: typeof opt.lieu === 'string' ? opt.lieu : '', type: opt.webinaire ? 'webinaire' : opt.meet ? 'meet' : 'rendez-vous', lien: typeof opt.lien === 'string' ? opt.lien : '', description: typeof opt.description === 'string' ? lireValeur(opt.description) : '', invites: typeof opt.invites === 'string' ? opt.invites : '', inviter: Boolean(opt.inviter) }));
      if (sous === 'modifier') { const t = (v) => (typeof v === 'string' ? v : undefined); return dire(await a.modifierEvenement(String(opt.compte || ''), String(opt.agenda || ''), String(opt.id || ''), { titre: typeof opt.titre === 'string' ? lireValeur(opt.titre) : undefined, debut: t(opt.debut), fin: t(opt.fin), lieu: t(opt.lieu), lien: t(opt.lien), description: typeof opt.description === 'string' ? lireValeur(opt.description) : undefined, invites: t(opt.invites), prevenir: Boolean(opt.prevenir) })); }
      if (sous === 'deplacer') return dire(await a.deplacerEvenement(String(opt.compte || ''), String(opt.agenda || ''), String(opt.id || ''), { debut: opt.debut, fin: opt.fin }));
      if (sous === 'annuler') return dire(await a.annulerEvenement(String(opt.compte || ''), String(opt.agenda || ''), String(opt.id || '')));
      erreur('Commandes : agenda synchroniser | jour | semaine | conflits | creneaux | creer | deplacer | annuler');
      break;
    }
    case 'annee': {
      const m = await import('./lib/mon-annee.mjs');
      const an = opt.annee && opt.annee !== true ? Number(opt.annee) : m.anneeParDefaut();
      const t = (v) => (typeof v === 'string' ? lireValeur(v) : undefined);
      if (!sous || sous === 'voir') return dire(m.vueAnnee(brain, an));
      if (sous === 'objectif') return dire(m.reglerObjectif(brain, an, { titre: t(opt.titre), montant: opt.montant !== undefined && opt.montant !== true ? opt.montant : undefined, unite: t(opt.unite) }));
      if (sous === 'mois') {
        const champs = { theme: t(opt.theme), priorite: t(opt.priorite), prochaine_action: t(opt.action) };
        if (opt.resultat !== undefined) champs.resultat = opt.resultat === true ? '' : String(opt.resultat);
        for (const k of Object.keys(champs)) if (champs[k] === undefined) delete champs[k];
        return dire(m.reglerMois(brain, an, reste[0] || opt.mois, champs));
      }
      if (sous === 'objectif-du-mois') { const v = m.vueObjectif(brain, an, reste[0] || opt.mois || new Date().getMonth() + 1); return dire({ ...v, phrase: m.phrasePreparer(v) }); }
      if (sous === 'action') {
        const [quoi, id] = reste;
        const champs = { titre: t(opt.titre), type: t(opt.type), lieu: t(opt.lieu), note: t(opt.note), du: t(opt.du), au: t(opt.au), jusqu_au: t(opt.jusqua) };
        if (opt.objectif !== undefined) champs.vers_objectif = opt.objectif !== 'non';
        if (opt.hebdo !== undefined) champs.hebdo = opt.hebdo !== 'non';
        for (const k of Object.keys(champs)) if (champs[k] === undefined) delete champs[k];
        if (quoi === 'ajouter') return dire(m.ajouterAction(brain, champs));
        if (quoi === 'modifier') return dire(m.modifierAction(brain, id, champs));
        if (quoi === 'fait') return dire(m.cocherAction(brain, id, { fait: !opt.non, date: t(opt.date) }));
        erreur('Commandes : annee action ajouter | modifier <id> | fait <id> [--date …] [--non]');
      }
      if (sous === 'planner') {
        if (reste[0] === 'semaine') return dire(m.vueSemaine(brain, t(opt.date) || new Date().toLocaleDateString('sv-SE')));
        if (reste[0] === 'mois') return dire(m.vueMois(brain, an, reste[1] || opt.mois || new Date().getMonth() + 1));
        erreur('Commandes : annee planner mois <1-12> | planner semaine [--date …]');
      }
      if (sous === 'tableau') return dire(m.vueTableau(brain, an));
      erreur('Commandes : annee [voir] | objectif | mois <1-12> | objectif-du-mois <1-12> | action … | planner mois|semaine | tableau');
      break;
    }
    case 'tri': {
      const m = await import('./lib/grand-tri.mjs');
      const cible = { compte: String(opt.compte || ''), expediteur: opt.expediteur !== true ? opt.expediteur : undefined, paquet: opt.paquet !== true ? opt.paquet : undefined, action: String(opt.action || '') };
      if (sous === 'inventaire') return dire(await m.inventorier(String(opt.compte || '')));
      if (!sous || sous === 'etat') return dire(m.etatTri({ recherche: opt.recherche !== true ? opt.recherche : '', max: Number(opt.max) || 30 }));
      if (sous === 'compter') return dire(await m.compterTri(cible));
      if (sous === 'agir') return dire(await m.agirTri(brain, cible));
      if (sous === 'annuler') return dire(await m.annulerTri(brain, String(opt.compte || '')));
      erreur('Commandes : tri inventaire | etat | compter | agir | annuler');
      break;
    }
    case 'courrier': {
      const m = await import('./lib/courrier.mjs');
      if (sous === 'synchroniser') return dire(await m.synchroniserTousLesCourriers(brain));
      if (!sous || sous === 'resume') { const r = m.resumeCourrier(brain); return dire({ ...r, importants: r.importants.map((x) => ({ compte: x.compte, id: x.id, de: x.de, objet: x.objet, resume: x.analyse ? x.analyse.resume : x.extrait.slice(0, 160), priorite: x.priorite, suspect: Boolean(x.analyse && x.analyse.suspect) })) }); }
      if (sous === 'lister') return dire(m.listerCourrier({ vue: opt.vue !== true ? opt.vue : undefined, compte: opt.compte !== true ? opt.compte : '', max: Number(opt.max) || 30 }).map((x) => ({ compte: x.compte, id: x.id, date: x.date, de: x.de, objet: x.objet, extrait: x.extrait.slice(0, 200), categorie: x.categorie, priorite: x.priorite, analyse: x.analyse || null })));
      if (sous === 'lire') return dire(await m.lireMessage(String(opt.compte || ''), String(opt.id || '')));
      if (sous === 'analyser') return dire(await m.analyserCourrier(brain, { max: Number(opt.max) || 25 }));
      if (sous === 'mode') return dire(m.reglerCourrier(brain, { mode: reste[0], ...(opt.jours !== undefined ? { jours: opt.jours } : {}) }));
      if (sous === 'agir') return dire(await m.agirCourrier(brain, String(opt.action || ''), liste(opt.cibles).map((x) => { const i = x.lastIndexOf(':'); return { compte: x.slice(0, i), id: x.slice(i + 1) }; })));
      if (sous === 'brouillon') { if (typeof opt.texte !== 'string' || !opt.texte.startsWith('@')) erreur('Donne la réponse dans un fichier : --texte @chemin'); return dire(await m.creerBrouillon(String(opt.compte || ''), String(opt.id || ''), lireValeur(opt.texte))); }
      erreur('Commandes : courrier synchroniser | resume | lister | lire | analyser | mode | agir | brouillon');
      break;
    }
    case 'croissance': {
      const e = await import('./lib/croissance/entreprises.mjs');
      const c = await import('./lib/croissance/campagnes.mjs');
      const s = await import('./lib/croissance/semaine.mjs');
      const t = await import('./lib/croissance/travaux.mjs');
      const [ent, id, valeur] = reste;
      const json = () => { try { return JSON.parse(lireValeur(opt.json)); } catch { return erreur('Donne les changements en JSON : --json @fichier.'); } };
      const date = typeof opt.date === 'string' ? opt.date : undefined;
      if (!sous || sous === 'entreprises') return dire(e.entreprises(brain));
      if (sous === 'ensemble') return dire(s.vueEnsemble(brain, { du: date }));
      if (sous === 'marque') return dire(opt.json ? e.ecrireMarque(brain, ent, json()) : e.lireMarque(brain, ent));
      if (sous === 'regler') return dire(opt.json ? e.reglerEntreprise(brain, ent, json()) : e.lireReglages(brain, ent));
      if (sous === 'idees') return dire(s.ideesDisponibles(brain, ent));
      if (sous === 'campagne') return dire(c.creerCampagne(brain, ent, { idee: opt.idee !== true ? opt.idee : undefined, titre: lireValeur(opt.titre), objectif: lireValeur(opt.objectif), pilier: lireValeur(opt.pilier), offre: lireValeur(opt.offre), formats: liste(opt.formats) }));
      if (sous === 'campagnes') return dire(c.listerCampagnes(brain, ent));
      if (sous === 'script') { if (typeof opt.texte !== 'string') erreur('Donne le script : --texte @fichier'); return dire(c.ecrireScript(brain, ent, id, { script: lireValeur(opt.texte), accroches: typeof opt.accroches === 'string' ? opt.accroches.split('|') : undefined }, { par: 'assistant' })); }
      if (sous === 'scripts') return dire(await c.ecrireScripts(brain, ent, id));
      if (sous === 'statut') return dire(c.changerStatut(brain, ent, id, valeur));
      if (sous === 'decliner') return dire(c.decliner(brain, ent, id, valeur));
      if (sous === 'tracer') return dire(c.tracer(brain, ent, id));
      if (sous === 'semaine') return dire(s.semaine(brain, ent, { du: date }));
      if (sous === 'planifier') return dire(s.planifier(brain, ent, id, { date, heure: typeof opt.heure === 'string' ? opt.heure : undefined }));
      if (sous === 'retirer') return dire(s.retirerDuPlan(brain, ent, id));
      if (sous === 'plan') return dire(s.proposerPlan(brain, ent, { du: date, appliquer: Boolean(opt.appliquer) }));
      if (['demarrer', 'capacites', 'mode', 'poste'].includes(sous)) {
        const dm = await import('./lib/croissance/demarrage.mjs');
        if (sous === 'demarrer') return dire(dm.demarrage(brain, ent || undefined));
        if (sous === 'capacites') return dire(dm.capacites(brain));
        if (sous === 'mode') return dire(ent ? dm.reglerMode(brain, ent) : dm.mode(brain));
        if (ent) dm.reglerPoste(ent);
        return dire(dm.mode(brain));
      }
      if (sous === 'travaux') return dire(t.listerTravaux(brain, { entreprise: opt.entreprise !== true ? opt.entreprise : undefined }));
      if (sous === 'ouvrier') return dire(await t.ouvrier(brain));
      if (['comptes', 'annuler', 'publier-dus', 'mesures', 'bilan', 'concurrents', 'concurrent', 'repere', 'adapter', 'relever', 'treg', 'pub', 'ce-qui-marche', 'bilan-contenu', 'noter-resultat', 'essai', 'reco'].includes(sous)) {
        const co = await import('./lib/croissance/comptes.mjs');
        const pu = await import('./lib/croissance/publication.mjs');
        const ms = await import('./lib/croissance/mesures.mjs');
        const cc = await import('./lib/croissance/concurrents.mjs');
        const txt = (v) => (typeof v === 'string' ? lireValeur(v) : undefined);
        if (sous === 'comptes') return dire({ comptes: co.listerComptes(brain, ent), plateformes: co.catalogue().map(({ id, nom, pret }) => ({ id, nom, pret })) });
        if (sous === 'annuler') return dire(pu.annulerProgrammation(brain, ent, id));
        if (sous === 'publier-dus') return dire(await pu.battement(brain));
        if (sous === 'mesures') return dire(await ms.collecter(brain, ent));
        if (sous === 'bilan') return dire(ms.bilan(brain, ent));
        if (sous === 'concurrents') return dire(cc.veille(brain, ent));
        if (sous === 'concurrent') return dire(cc.ajouterConcurrent(brain, ent, { nom: txt(opt.nom), plateforme: txt(opt.plateforme) || 'instagram', lien: txt(opt.lien) || '', abonnes: txt(opt.abonnes), note: txt(opt.note) || '' }));
        if (sous === 'repere') return dire(cc.ajouterRepere(brain, ent, { concurrent: id, lien: txt(opt.lien) || '', vues: txt(opt.vues), date: date || '', accroche: txt(opt.accroche) || '', mecanisme: txt(opt.mecanisme) || '' }));
        if (sous === 'adapter') return dire(cc.adapter(brain, ent, id, { angle: txt(opt.angle) || '' }));
        if (sous === 'relever') return dire(await cc.releverConcurrent(brain, ent, id));
        if (['ce-qui-marche', 'bilan-contenu', 'noter-resultat', 'essai', 'reco'].includes(sous)) {
          const it = await import('./lib/croissance/intelligence.mjs');
          if (sous === 'ce-qui-marche') return dire(it.analyser(brain, ent));
          if (sous === 'bilan-contenu') return dire(it.bilanContenu(brain, ent, id));
          if (sous === 'noter-resultat') return dire(it.noterResultat(brain, ent, id, { date: date || '', heure: txt(opt.heure) || '12:00', lien: txt(opt.lien) || '', vues: txt(opt.vues), comptes_touches: txt(opt['comptes-touches']), enregistrements: txt(opt.enregistrements), partages: txt(opt.partages), commentaires: txt(opt.commentaires) }));
          if (sous === 'essai' && ent === 'creer') return dire(it.creerEssai(brain, id, { hypothese: txt(opt.hypothese), variable: txt(opt.variable), a: txt(opt.a), b: txt(opt.b), indicateur: txt(opt.indicateur) || 'vues', jours: Number(txt(opt.jours) || 7), ecart_min: Number(txt(opt.ecart) || 20) }));
          if (sous === 'essai' && ent === 'arreter') return dire(it.arreterEssai(brain, id, txt(opt.essai) || ''));
          if (sous === 'reco' && ent === 'suivre') return dire(it.suivre(brain, id, txt(opt.cle) || ''));
          if (sous === 'reco' && ent === 'ecarter') return dire(it.ecarter(brain, id, txt(opt.cle) || ''));
          erreur('Commandes : croissance ce-qui-marche | bilan-contenu | noter-resultat | essai creer|arreter | reco suivre|ecarter');
        }
        if (sous === 'pub') {
          const pb = await import('./lib/croissance/publicite.mjs');
          if (ent === 'etat') { const e = pb.etat(brain, id); return dire({ compte: e.compte, garde: e.garde, releve: e.releve, propositions: e.propositions, preparees: e.preparees }); }
          if (ent === 'relever') return dire(await pb.relever(brain, id, { periode: txt(opt.periode) || '7j' }));
          if (ent === 'proposer') return dire(await pb.proposer(brain, id, { action: txt(opt.action), campagne: txt(opt.campagne), nom: txt(opt.nom) || '', valeur: txt(opt.valeur), raison: txt(opt.raison) || '' }));
          if (ent === 'arret') return dire(await pb.arretUrgence(brain, id));
          erreur('Commandes : croissance pub etat | relever | proposer | arret <entreprise>');
        }
        if (sous === 'treg') {
          const tg = await import('./lib/croissance/passerelle.mjs');
          if (!ent || ent === 'etat') return dire(tg.etat(brain));
          if (ent === 'diagnostic') return dire(await tg.diagnostic(brain));
          if (ent === 'depenses') return dire(tg.depenses(brain, { mois: typeof opt.mois === 'string' ? opt.mois : undefined }));
          if (ent === 'desactiver') return dire(tg.activer(brain, false));
          if (ent === 'prix') return dire(await tg.devis(brain, id));
          erreur('Commandes : croissance treg etat | diagnostic | depenses | desactiver | prix <outil>');
        }
      }
      if (sous === 'studio') {
        const [action, se, sid, sval] = reste;
        const ou = await import('./lib/croissance/outillage.mjs');
        const me = await import('./lib/croissance/medias.mjs');
        const tc = await import('./lib/croissance/transcription.mjs');
        const mo = await import('./lib/croissance/montage.mjs');
        const cl = await import('./lib/croissance/clips.mjs');
        const mi = await import('./lib/croissance/miniatures.mjs');
        const txt = (v) => (typeof v === 'string' ? lireValeur(v) : undefined);
        const nb = (v) => (typeof v === 'string' && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
        if (!action || action === 'outils') return dire(ou.outils());
        if (action === 'installer-transcription') return dire(await ou.installerTranscription({ dire: (m) => process.stderr.write(`${m}\n`) }));
        if (action === 'medias') return dire(me.listerMedias(brain, se, { type: txt(opt.type), recherche: txt(opt.recherche) }));
        if (action === 'importer') return dire(await me.importer(brain, se, sid, { nom: txt(opt.nom), droits: txt(opt.droits), etiquettes: typeof opt.etiquettes === 'string' ? opt.etiquettes.split(',') : undefined }));
        if (action === 'archiver') return dire(me.archiverMedia(brain, se, sid));
        if (action === 'transcrire') return dire(await tc.transcrire(brain, se, sid, { langue: txt(opt.langue) || 'fr' }));
        if (action === 'transcription') return dire(tc.lireTranscription(brain, se, sid));
        if (action === 'montage') return dire(await mo.creerMontage(brain, se, { media: sid, titre: txt(opt.titre), cadre: txt(opt.cadre) || 'vertical', de: nb(opt.de), a: nb(opt.a), accroche: txt(opt.accroche), couper_silences: !opt['garder-silences'], declinaison: txt(opt.contenu) || '' }));
        if (action === 'montages') return dire(mo.listerMontages(brain, se));
        if (action === 'modifier') return dire(mo.modifierMontage(brain, se, sid, json()));
        if (action === 'consigne') return dire(await mo.appliquerConsigne(brain, se, sid, txt(opt.texte) || sval || ''));
        if (action === 'revenir') return dire(mo.revenirVersion(brain, se, sid, sval));
        if (action === 'rendre') return dire(await mo.rendre(brain, se, sid));
        if (action === 'clips') return dire(opt.chercher ? await cl.proposerClips(brain, se, sid, { nombre: nb(opt.nombre) }) : cl.listerClips(brain, se, sid));
        if (action === 'clip') return dire(await cl.retenirClip(brain, se, sid, { cadre: txt(opt.cadre) || 'vertical' }));
        if (action === 'miniature') return dire(opt.variantes ? await mi.variantes(brain, se, { media: sid, t: nb(opt.t), texte: txt(opt.texte), couleur: txt(opt.couleur) }) : await mi.creerMiniature(brain, se, { media: sid, t: nb(opt.t), texte: txt(opt.texte), modele: txt(opt.modele) || 'bandeau', couleur: txt(opt.couleur) }));
        if (action === 'commenter') return dire(mo.commenter(brain, se, sid, { t: nb(opt.t) || 0, texte: txt(opt.texte) }));
        if (action === 'attacher') return dire(mo.attacher(brain, se, sid, sval));
        erreur('Commandes : croissance studio outils | installer-transcription | medias | importer | archiver | transcrire | transcription | montage | montages | modifier | consigne | revenir | rendre | clips | clip | miniature | commenter | attacher');
      }
      erreur('Commandes : croissance entreprises | ensemble | marque | regler | idees | campagne | campagnes | script | scripts | statut | decliner | tracer | semaine | planifier | retirer | plan | travaux | ouvrier | comptes | annuler | publier-dus | mesures | bilan | concurrents | concurrent | repere | adapter | relever | treg | pub | ce-qui-marche | essai | reco | studio …');
      break;
    }
    case 'demarrage': {
      // Le lancement automatique de l'interface à l'ouverture de session, et le point d'entrée unique « lancer ».
      const d = await import('./lib/demarrage.mjs');
      const regle = (etat(brain).demarrage || {}).port;
      const port = Number(opt.port) || regle || d.PORT;
      if (!sous || sous === 'etat') return dire({ ...d.etatDemarrage(brain), en_marche: (await d.appelLocal(port, 'etat')).ok === true });
      if (sous === 'installer') return dire(d.installer(brain, { port, ouvrir: !opt['sans-ouvrir'] }));
      if (sous === 'retirer') return dire(d.retirer(brain));
      if (sous === 'arreter') return dire(await d.arreter(brain, { port }));
      if (sous === 'lancer') {
        const r = await d.lancer(brain, { port, ouvrir: !opt['sans-ouvrir'] && !process.env.BRAIN_OS_AUTOMATIQUE });
        if (!r.demarrer) return dire(r);
        // Rien ne tourne : ce programme devient l'interface (un seul démarrage de Node, c'est le plus rapide).
        try { const m = await import('node:module'); if (m.enableCompileCache) m.enableCompileCache(path.join(dossierPrive(), 'cache-moteur')); } catch { /* Node plus ancien : sans cache */ }
        if (!opt.port) process.argv.push('--port', String(port));
        if (opt.session) process.env.BRAIN_OS_DEMARRAGE = 'session';
        await import('./interface/serveur.mjs');
        return undefined;
      }
      erreur('Commandes : demarrage [etat] | installer [--sans-ouvrir] [--port 4173] | retirer | lancer [--sans-ouvrir] | arreter');
      break;
    }
    case 'mcp': {
      const m = await import('./lib/mcp.mjs');
      if (sous === 'installer') return dire(m.installer(brain));
      if (sous === 'retirer') return dire(m.retirer(brain));
      if (sous === 'etat') return dire(m.etatMcp(brain));
      erreur('Commandes : mcp [servir] | installer | retirer | etat');
      break;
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
