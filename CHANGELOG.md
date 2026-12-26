# Journal des versions

## 1.61.0 — 26 décembre 2026

L'accueil : des instruments vivants à la place de la rangée de 6 chiffres.

- **Pourquoi** : la rangée « rendez-vous, mails à traiter, tâches ouvertes, idées à trier, budget IA, dernière sauvegarde » était fade, et quatre de ses chiffres répétaient les pastilles des ronds juste au-dessus.
- **Cinq cartes** (`interface/public/app.js`, `style.css`), chacune avec sa couleur, toute la carte cliquable vers sa page :
  - **Et maintenant ?** (la grande carte) : la prochaine réunion du jour avec un compte à rebours, l'outil, les participants et le bouton « Rejoindre » ; sinon la prochaine échéance (une tâche en retard passe devant) avec « C'est fait » ; sinon la tâche la plus prioritaire ; sinon « Rien de prévu ».
  - **Ta semaine** : les tâches terminées chacun des 7 derniers jours, en petites barres, et l'écart avec les 7 jours d'avant. Le jour d'une tâche terminée est celui de sa dernière modification.
  - **Budget IA du mois** : la dépense cumulée jour après jour, la ligne du rythme du plafond, « dans le rythme », « plus vite que le plafond » ou « plafond atteint », et l'estimation de fin de mois (après 3 jours).
  - **Mon mois** : l'anneau d'avancée du palier du mois de « Mon année », le thème et la prochaine action ; sans objectif fixé, la carte le dit et mène à « Mon année ».
  - **À décider** : les actions qui attendent ton oui (envoyer, publier, payer, supprimer), les alertes urgentes non lues, la sauvegarde si elle a plus de 2 jours ; sinon « Rien n'attend ta décision ».
- **Les données** (`lib/instruments.mjs`, champ `instruments` de `/api/etat`) : un seul passage, sans IA ni réseau, à partir des tableaux `taches` et `executions`, de « Mon année », de la file des accords et des alertes. Un instrument qui échoue ne bloque pas l'accueil ; une donnée absente est dite, jamais inventée. Pas de courbe des mails traités : le Brain n'en garde pas l'historique.
- **Le dessin** : micro-graphiques en SVG faits par le navigateur, sans bibliothèque ; arrivée en cascade avec la navigation de la 1.54 ; modes clair et sombre ; une colonne sur téléphone ; « moins d'animations » coupe les mouvements. Respecte `script-src 'self'`. Lecteurs d'écran : chaque graphique est résumé en une phrase.

## 1.60.0 — 26 décembre 2026

Premier lot du moteur d'emailing : le résumé autorisé de chaque entreprise part vers ton espace en ligne.

- **Pourquoi** : le moteur d'emailing (dans l'incubateur) doit écrire des newsletters à partir de ce que le Brain sait de chaque entreprise, sans recopier le Brain ni ouvrir l'ordinateur sur Internet.
- **La commande** (`lib/emailing.mjs`) : `brain emailing etat | relier --url … --cle @fichier | partager --domaine … | ne-plus-partager --domaine … | apercu --domaine … | envoyer [--domaine …] | delier`. Le pont parle `cockpit-bridge/1` (actions `bridge.hello` et `bridge.contexte`, format `brain-contexte/1`) ; `appeler` de `lib/cockpits.mjs` est réutilisé (`appelerPont`).
- **Ce qui part** : objectifs (`departements/direction/objectifs.md`), offres du tableau `produits` de l'entreprise (rien si elle a son cockpit : il fait foi), projets en cours, décisions actives marquées `- partage: oui` (sans leur « pourquoi »), et la liste des fichiers lus avec leur empreinte. Adresses mail, téléphones, clés et commentaires HTML sont retirés. Une empreinte du contenu évite de recopier un résumé inchangé.
- **Ce qui ne part jamais** : les contacts, les tâches, les mails, et toute partie sensible (`estSensible`). Seules les entreprises se partagent, une par une.
- **Accord** : relier, accorder ou retirer le partage se fait seulement en présence du dirigeant (jamais depuis une routine). L'envoi, lui, peut partir de la synchro, mais seulement pour les entreprises accordées. Nouvel élément `emailing` dans `brain synchro`.
- **Où sont les choses** : l'adresse et les entreprises accordées dans `00_systeme/emailing.json` ; la clé dans le dossier privé (`emailing/cle.json`) ; le journal sans contenu dans `04_espace-de-travail/emailing-envois.jsonl`.

## 1.59.0 — 26 décembre 2026

Un bouton « Synchroniser », toujours là : tout le Brain remis à jour d'un geste.

- **Pourquoi** : les synchros étaient éparpillées (l'agenda et les mails toutes les 10 minutes dans l'interface, les résultats de la Croissance dans leur page, les mises à jour dans la leur, la sauvegarde GitHub à la fin des sessions). Il n'y avait aucun moyen de tout relancer d'un coup ni de voir ce qui coinçait.
- **Le bouton** (`interface/public/synchro.js`, `synchro.css`) : dans le menu, juste au-dessus de la bascule clair / sombre ; icône seule quand le menu est réduit ; première case de la barre du bas sur téléphone. Il montre l'heure de la dernière synchro (et le nombre de soucis). Pendant la synchro, l'icône tourne (immobile avec « moins d'animations ») et le bouton est éteint. Un petit panneau suit l'avancement, puis donne l'état de chaque élément : fait, en échec avec la raison, ou ignoré ; les échecs d'abord. Respecte `script-src 'self'`, les modes clair et sombre.
- **Un seul point d'entrée** (`lib/synchro.mjs`), utilisé par la commande `brain synchro [--seulement a,b] [--sauf a,b] [--avec-ia] [--sans-pousser] | synchro etat | synchro elements` et par la route `/api/synchro-brain` (POST lance en fond et répond tout de suite, GET donne l'avancement et le dernier résultat). Dans l'ordre : connexions (comptes Google, Telegram, Treg, jetons des réseaux sociaux prolongés), cockpits (état, agenda, contacts), Google Agenda (chaque agenda relu à part), mails (copie Gmail, sans rien toucher dans Gmail), tri des mails par l'IA, résultats Croissance (mesures des contenus, relevé des publicités), outils (connectés, expirés, introuvables sur l'ordinateur), mises à jour (vérifier seulement), alertes, registre, sauvegarde git et GitHub.
- **Chaque élément est isolé** : une erreur ou une lenteur (coupée au bout de quelques minutes) n'arrête pas les suivants. Une seule synchro à la fois, qu'elle vienne du bouton ou de la commande (verrou hors du Brain, dans le dossier temporaire) ; dans l'interface, elle attend la synchro des 10 minutes et la retient pendant qu'elle travaille. Le résultat est gardé dans `00_systeme/etat.json` (`synchro_brain`).
- **Sécurité** : synchroniser, c'est lire et sauvegarder. Rien n'est publié, rien n'est envoyé à personne ; les alertes calculées pendant la synchro attendent le passage habituel pour partir sur Telegram (`evaluer(…, { sansEnvoi: true })`). Aucune clé, aucun jeton dans les réponses : tout ce qui y ressemble est masqué. Le tri des mails par l'IA (0,30 $ au plus par passage) est ignoré par défaut ; avec `--avec-ia` il passe par le garde-budget, et jamais depuis une routine.

## 1.58.0 — 26 décembre 2026

- **« Tester mon micro »** dans la fenêtre vocale : le test ouvre ton micro quelques secondes, montre le niveau du son en direct et dit en clair ce qui coince (micro refusé, coupé, trop faible, pris par une autre application, navigateur qui ne dicte pas) et comment le régler. Préparé en décembre (1.27.3) mais resté sur une branche : il revient ici.

## 1.57.0 — 25 décembre 2026

Les tunnels concurrents : une bibliothèque visuelle des tunnels de vente des concurrents, et leur analyse par l'IA du Brain.

- **Pourquoi** : comprendre comment un concurrent vend (l'enchaînement des pages, l'ordre des arguments) demandait de tout relire à la main, page après page, sans garder de trace.
- **L'espace « Tunnels concurrents »** (univers Content, `interface/public/tunnels.js`) : une galerie de cartes (aperçu de la première page, propriétaire, niche, parcours en pastilles, étiquettes, badge « Scanné ») ; des filtres par propriétaire, niche, type de page et étiquette, et une recherche. La fiche d'un tunnel montre ses pages en rangée, dans l'ordre : aperçu (agrandissable), type (choisi à la main ou trouvé par le scan), lien, déplacer, reprendre l'aperçu, retirer ; on ajoute une page en collant son lien ; des notes ; archiver.
- **Le rangement** (`lib/tunnels.mjs`) : un dossier par tunnel dans `02_partage/tunnels-concurrents/<id>/`, avec sa fiche `fiche.json` et l'aperçu de chaque page. Les aperçus restent sur l'ordinateur (`.gitignore`) : ils se refont en un clic. 15 pages au plus par tunnel. Archiver déplace le dossier dans `archives/tunnels-concurrents/` ; rien n'est effacé.
- **L'aperçu** : Chrome (ou Edge, Chromium, Brave) sans fenêtre, sur un profil vide et jetable (aucun compte, aucun cookie, aucune extension), une capture 1280 × 2400 à la fois pour ménager la mémoire. Sans Chrome, l'image de partage de la page (`og:image`). `BRAIN_OS_CHROME` choisit le navigateur (`aucun` le coupe).
- **Le scan** : lit le texte visible de chaque page (la page telle que Chrome l'affiche, sinon la page brute), sans le code, les menus ni le texte caché, puis le fait analyser par `claude -p` avec les réglages `analyse` (aucun outil). Il rend le type de chaque page (opt-in, remerciement, webinaire, vente, paiement, order bump, upsell, downsell…), le plan de ses sections dans l'ordre (promesse, problème, preuve, offre, garantie, FAQ, CTA…), le parcours en une ligne, des constats, la logique d'architecture du copywriting et des idées à adapter. Il tourne en arrière-plan ; la page suit son avancée.
- **Le coût** : estimé et affiché avant le clic, avec un plafond (`--max-budget-usd`, de 0,28 $ pour une page à 2 $ au plus) ; refusé si le budget IA du mois est atteint ou risque d'être dépassé ; le coût réel est noté dans le tableau `executions` (`tunnel-scan`) et sur la fiche.
- **Sécurité** : seuls les liens `http(s)` vers des sites publics sont acceptés (ni l'ordinateur, ni le réseau local, ni identifiant dans l'adresse ; le nom du site est vérifié avant chaque lecture, redirections comprises). On ne se connecte à rien et aucun formulaire n'est rempli. Le texte des pages n'est jamais gardé, seule l'analyse l'est. Dans la demande faite à l'IA, chaque page est enfermée dans une balise qu'elle ne peut pas fermer, avec la règle de ne suivre aucune instruction qui s'y trouve ; les tentatives repérées s'affichent. L'analyse rendue est relue : seuls les types connus et les pages existantes sont gardés. Les aperçus sont servis comme des images isolées (`sandbox`), la page respecte `script-src 'self'`.

## 1.56.0 — 25 décembre 2026

Les alertes programmables : le Brain prévient tout seul des événements qui comptent, et la cloche devient utile.

- **Pourquoi** : les notifications n'étaient que les phrases libres des routines IA (souvent « accès refusé »), répétées, sans rien sur les rendez-vous, les anniversaires ou les échéances, et sans réglage.
- **Un moteur d'alertes sans IA** (`lib/alertes.mjs`) : un catalogue de règles par groupe (anniversaires, rendez-vous, tâches, relances, Mon année, contenus, tendances, budget, accords, missions, santé du Brain, messages de l'assistant). Allumées par défaut : anniversaire 7 jours avant, la veille, le jour même ; rendez-vous dans 1 h (cloche) et dans 15 min (cloche et téléphone) ; conflit d'agenda ; visio sans lien ; tâche du jour et en retard ; palier du mois en retard (après le 20, sous 60 %) ; action du planner du jour ; publication partie ou ratée ; budget IA à 80 % et 100 % ; budget d'agent ; arrêt d'urgence de la publicité ; accord en attente ; mission finie ou en échec ; sauvegarde ratée ou absente depuis 48 h ; routine en échec ; mise à jour disponible ; relance prête ; message de l'assistant. Les autres se rallument d'un clic. Tendances, contacts sans nouvelles et mission bloquée sont prévues (« bientôt ») ; les finances perso restent verrouillées.
- **Les réglages** vivent dans `00_systeme/alertes.json` (seulement ce qui diffère du catalogue) : allumée ou non, canaux (cloche, brief du matin, Telegram), niveau (info, important, urgent), délai. Plus les **rappels** de la personne : une fois, chaque jour, chaque semaine, chaque mois. Une routine ne peut rien régler.
- **Le passage** : au battement des routines (`routines tic`, toutes les 15 minutes) et quand l'interface est ouverte (au plus toutes les 2 minutes). Il lit seulement les copies locales (agenda, anniversaires, tableaux, accords, missions, budget, routines). Chaque alerte a une clé : donnée une fois, jamais deux. Pendant les heures calmes, rien ne part sur Telegram ; ce qui attendait part ensuite s'il compte encore (moins de 12 h, rendez-vous pas passé). Les alertes sont rangées dans `04_espace-de-travail/alertes.json` (les 300 dernières).
- **Parties sensibles** : une tâche d'un domaine sensible ne dit jamais son titre sur Telegram ni dans le brief ; les missions des parties sensibles ne sonnent pas. Aucune alerte n'envoie quoi que ce soit à un tiers.
- **La cloche** (`interface/public/alertes.js`) : non lues, toutes, « tout lire », « marquer lu » ou « remettre en non lue », et un clic ouvre l'élément concerné (tâche, réunion, anniversaire, accord, mission, routine…). Un cercle rouge signale une alerte urgente non lue. Le panneau a maintenant un fond opaque.
- **La page « Alertes »** (menu Système) : les dernières alertes, les rappels, et chaque règle réglable sur place.
- **Ligne de commande** : `brain alertes [lister] [--non-lues] | evaluer | lu <id…|tout> | catalogue | regler <id> … | reinitialiser <id> | brief | rappel ajouter … | rappel retirer <id>`.
- **Branchements** : un échec de routine devient l'alerte « sauvegarde ratée » ou « routine en échec » ; les relances prêtes, les publications, le budget d'agent et l'arrêt de la publicité passent par les alertes (leur ligne reste dans `notifications.md`). Le skill `brief-du-matin` reprend `brain alertes brief` ; le skill `pouls` ne redit plus ce que les alertes disent.

## 1.55.0 — 25 décembre 2026

Agents IA autonomes, sixième et dernier lot : les équipes d'agents, vendables et installables en une commande.

- **Une équipe d'agents** (`modeles/equipes/<id>.json`) décrit ses casquettes, ses agents (rôle, déclencheurs, ce qu'ils rendent, outils, façon de travailler, budget par mission et par mois, s'ils préparent des envois), son process et ses règles de prudence. `brain equipes installer <id> [--domaine …]` crée tout : les casquettes qui manquent, les agents avec leur fiche et leur lanceur `.claude/agents/`, le process, les règles. Un agent qui existe déjà est gardé tel quel.
- **Première équipe : Lancement de campagne.** `campagne-prospects`, `campagne-mails`, `campagne-publications`, `campagne-crm`, `campagne-rapport`, et le process « Lancement de campagne » en 8 étapes (l'étape d'envoi et de publication est marquée « accord »). Deux règles « toujours me demander avant d'envoyer / de publier ».
- **Vendable** : une équipe reçue ou achetée s'installe avec `--fichier`. Le moteur la vérifie : il refuse une règle qui autoriserait une action d'avance, un agent rangé hors des casquettes de l'équipe, un fichier de plus de 200 Ko.
- **Retirer** (`brain equipes retirer <id>`) archive les agents de l'équipe avec leurs missions et son process, retire ses règles ; les casquettes et les agents qui étaient là avant restent.
- Seule la personne installe ou retire une équipe : refusé en routine, et le contrôle des actions traite `equipes installer|retirer` et `/api/equipes/…` comme un changement de règles.
- **Interface** : carte « Équipes d'agents prêtes à l'emploi » dans la page Équipe (Installer, Retirer).
- Sous Windows, archiver un agent tout juste créé réessaie quand le dossier est tenu un instant.
- Skill `packs` : la section « Les équipes d'agents ».

## 1.54.0 — 25 décembre 2026

Interface : une navigation plus fluide, sur la logique d'un modèle d'appli de gestion de projet (menu-panneau, repère qui glisse, contenu en cascade).

- **Le repère glisse** : quand on change d'espace, la pastille claire sous l'espace ouvert glisse de l'ancienne place à la nouvelle (menu de gauche, univers du haut, barre du bas sur téléphone) au lieu de sauter. Un simple rafraîchissement du menu (pastilles) ne la fait pas bouger.
- **La page arrive en cascade** : le titre d'abord, puis chaque bloc 50 ms après le précédent ; les blocs posés côte à côte (grilles de chiffres) arrivent eux aussi un par un.
- **Le menu flotte** : sur ordinateur, la barre de gauche devient un panneau aux coins arrondis, détaché du bord, avec une ombre douce ; en mode clair, le repère est une pastille blanche en relief.
- **Le fond dérive** lentement derrière la page, et le panneau des messages (la cloche) s'ouvre depuis son bouton.
- **Moins d'animations** : si le système le demande (`prefers-reduced-motion`), aucun mouvement : ni glisse, ni cascade, ni fond qui bouge.
- Rien de nouveau à charger : tout est dans `app.js` et `style.css`, sans bibliothèque externe.

## 1.53.0 — 24 décembre 2026

Agents IA autonomes, cinquième lot : le journal par agent et par mission.

- **Chaque action porte son agent** : le contrôle des actions note `agent` et `mission` dans `actions.jsonl` quand il les connaît. L'agent vient du champ `agent_type` que Claude Code donne quand un agent du Brain (lanceur `.claude/agents/<nom>.md`) appelle un outil (un nom préfixé « plugin:nom » est reconnu), ou de `BRAIN_OS_AGENT` ; un nom qui n'est pas un agent du Brain est ignoré. La mission vient de `BRAIN_OS_MISSION` si elle appartient à cet agent, sinon de sa mission ouverte touchée en dernier.
- **Les écritures du serveur MCP** portent l'agent et la mission sur lesquels elles portent ; une action rangée dans la file des accords par une routine porte `origine: agent:<nom>` et la mission.
- **Qui a fait quoi** : `brain agent journal` (une ligne par agent sur 30 jours : actions, actions qui sortent, refus ; plus ce qui a été fait sans agent) et `brain agent journal <nom>` (ses missions, ses actions, ses demandes d'accord). `brain actions lister --agent … --mission …` et l'outil MCP `lire_journal_actions` se filtrent par agent ou par mission. Les agents des parties sensibles n'y figurent pas.
- **Interface** : « Journal » sous chaque agent de la page Équipe ; l'agent et la mission sur chaque ligne de la page Confiance.
- Skills `journal-des-actions` et `agents-ia` mis à jour. Reste le dernier lot : les packs d'agents.

## 1.52.0 — 24 décembre 2026

Correction : les visios que tu crées toi-même dans Google Agenda (avec tes élèves, ou tes coachings Zoom) n'arrivaient plus dans le pop-up des réunions.

- **La cause** : la copie locale de l'agenda se relisait d'un bloc. Si un seul des agendas suivis ne répondait plus (par exemple un calendrier importé), toute la relecture s'arrêtait et la copie restait figée : les rendez-vous créés depuis n'apparaissaient jamais, seuls les anciens restaient.
- **Chaque agenda se relit à part** : un agenda en panne garde ses rendez-vous de la copie d'avant, les autres sont à jour. Le souci est signalé avec le nom de l'agenda. Un accès Google périmé (à reconnecter) ou une coupure d'internet arrêtent toujours la relecture, comme avant.
- **Le pop-up « Réunions du jour » dit l'heure de la dernière relecture**, et prévient en couleur au-delà de 30 minutes (la copie se refait toutes les 10 minutes), avec la raison et un bouton vers l'agenda.
- Rien n'est écrit dans Google : lecture seule, comme avant.

## 1.51.0 — 24 décembre 2026

Agents IA autonomes, quatrième lot : le budget de chaque agent.

- **Par mission** : à sa création, une mission reçoit le `budget` de la fiche de son agent (en euros), gardé dans l'en-tête de `mission.md` : changer la fiche ensuite ne change pas les missions ouvertes. La dépense est la somme des coûts des étapes (le coût final une fois close).
- **Par mois** : `budget_mois` dans la fiche de l'agent (vide = pas de plafond) compte les missions créées dans le mois.
- **Les seuils** : à 80 %, une notification (« Budget d'agent ») et une ligne dans l'avancement de la mission, une seule fois par seuil. À 100 % : la mission ne démarre plus d'étape et n'en ajoute plus (finir l'étape en cours, sauter, vérifier et clore restent possibles, et un coût se note toujours), et l'agent n'ouvre plus de mission. Le rapport final écrit « sur un budget de … € » et signale un dépassement.
- **Régler** : `brain agent budget [<nom>] [--mission 0.50] [--mois 10]` et `brain mission budget --mission … [--montant 1.50]`, ou « Régler » sous chaque agent dans la page Équipe de l'interface. Refusé dans une routine ; en session, le contrôle des actions demande l'accord (comme un changement de règles). Aucun outil MCP ne relève un budget.
- **Pour les agents IA** : nouvel outil `lire_budget` (agent ou mission) ; `lire_mission` rend le budget ; `avancer_etape` rend l'état du budget et les alertes ; `creer_mission` est refusé quand l'agent a atteint son budget du mois. La carte d'agent A2A donne `budget_par_mois_eur`.
- Ce sont les coûts que les agents déclarent : un garde-fou de suivi, distinct du budget IA du mois en dollars (skill `garde-budget`, mis à jour, comme `agents-ia`). Non fait : le journal par agent et les packs d'agents viennent ensuite.

## 1.50.0 — 24 décembre 2026

Agents IA autonomes, troisième lot : la file des accords.

- **La file** : `04_espace-de-travail/accords.json`, tenue par `lib/accords.mjs`. Une action qui sort (envoyer, publier, payer, supprimer) y entre avec l'outil exact, ses paramètres exacts (64 Ko au plus), pourquoi, la mission et l'origine. Une action identique déjà en attente, déjà approuvée ou partie depuis moins d'un jour n'est pas redemandée.
- **Deux entrées** : le contrôle des actions range lui-même dans la file l'action sortante qu'il refuse à une routine (la raison du refus donne le numéro) ; un agent la propose avec l'outil MCP `proposer_action` ou `brain.mjs accords proposer --outil … --entree @parametres.json --pourquoi "…"`.
- **La réponse** : dans la page Confiance de l'interface (aperçu de ce qui partira, boutons « Oui, une fois » et « Non ») ou `brain.mjs accords repondre <id> --oui|--non` en session. La pastille Confiance compte les accords en attente.
- **Ce qu'un oui permet** : exactement cet appel (même outil, mêmes paramètres, reconnu par empreinte), une seule fois, dans les 48 heures ; le oui est alors consommé et l'action notée « par accord a-… » dans le journal des actions. Un paiement approuvé redemande la confirmation en session et ne part jamais d'une routine. Sans réponse, une demande expire au bout de 7 jours.
- **Personne ne répond à sa place** : le contrôle traite comme un changement de règles toute écriture dans `accords.json`, la commande `accords repondre` et l'adresse `/api/accords` (refusé dans une routine, demandé en session). L'interface répond parce que la personne a cliqué, avec son code d'accès.
- **Reste sur l'ordinateur** : la file garde le contenu exact des messages en attente, elle n'est donc jamais envoyée sur GitHub (ajoutée au `.gitignore` du Brain par `synchroniser`, retirée du suivi si elle y était).
- **Missions** : une action proposée est notée dans l'avancement de sa mission, et le rapport final la liste dans « À décider par toi ». `lister_accords` dit à un agent si la personne a répondu.
- Skills `agents-ia` et `mes-regles` mis à jour. Non fait : les réponses par téléphone (Telegram) ; les budgets par agent, le journal par agent et les packs d'agents viennent ensuite.

## 1.49.0 — 23 décembre 2026

Agents IA autonomes, deuxième lot : les missions de bout en bout.

- **Le plan** : `brain.mjs mission plan --etapes @etapes.json --critere "…"` pose les étapes d'une mission ouverte (20 au plus) : un titre, l'outil ou le skill prévu, la façon de vérifier. Il est rangé dans `plan.json` à côté de `mission.md`, et recopié, coché, dans la section « Plan » de la fiche. Un plan pas encore commencé se remplace ; un plan commencé reçoit des étapes (`mission etape-ajouter`).
- **Les étapes suivies** : `mission etape --etape e1 --statut en-cours|fait|echec|saute --resultat "…" --cout 0.05`. Le résultat (ou la raison d'un saut) est obligatoire, le coût s'additionne, chaque pas est noté dans l'avancement. Une étape faite ou sautée ne bouge plus ; une étape en échec peut repartir.
- **La vérification** : `mission verifier [--etape e1] --ok oui|non --preuve "…"`. Une étape faite se vérifie avec ce qu'on a regardé ; une vérification ratée la remet en échec. Toute la mission se vérifie contre son critère quand plus rien n'est à faire ni en cours. Un changement du plan remet la vérification finale à zéro.
- **Le rapport final** : `mission rapport` à tout moment, et `mission terminer [--decisions "a|b"] [--cout …]` l'écrit dans la fiche : ce qui est fait (vérifié ou non), ce qui ne l'est pas, ce que tu dois décider, la vérification, le coût total (étapes et hors étapes). Avec un plan, « terminée » exige toutes les étapes faites ou sautées et le résultat vérifié ; sinon `--abandonnee`. Une mission sans plan se clôt comme avant.
- **Pour les agents IA** : le serveur MCP du Brain gagne `planifier_mission`, `ajouter_etape`, `avancer_etape`, `verifier_mission` et `rapport_mission` ; `terminer_mission` écrit le rapport et prend les décisions à prendre ; `lire_mission` rend le plan. Les skills `atelier-agents`, `jarvis` et `agents-ia` et la fiche que Claude Code lance pour chaque agent expliquent la marche à suivre.
- Non fait dans ce lot : l'interface ne montre pas encore le plan d'une mission d'agent (il est dans la fiche) ; la file d'approbation, les budgets par agent, le journal par agent et les packs d'agents viennent ensuite.

## 1.48.0 — 23 décembre 2026

Le Brain prêt pour les agents IA autonomes, premier lot : il leur ouvre une porte, sur ton ordinateur seulement.

- **Le serveur MCP du Brain** (`brain.mjs mcp`) : MCP est le branchement standard entre un agent et ses outils. Un agent y trouve la liste de tes agents, tes missions, tes tâches, tes idées, tes contenus, tes process et le journal des actions. Il peut ouvrir une mission, y noter chaque étape, y déposer ses fichiers (.md, .txt, .csv, .json, sans jamais en écraser un), la clore avec son rapport et son coût, et ajouter une tâche ou une idée.
- **Les limites** : le serveur parle seulement aux programmes de ton ordinateur, sans aucun port réseau. Aucun outil pour envoyer, publier, payer ou supprimer. Les parties sensibles (vie perso, finances, introspection) ne sont jamais servies. Les contacts et les clients restent hors de portée. Aucun chemin ne sort du Brain. Une mission close ne bouge plus.
- **Le journal** : chaque écriture d'un agent est notée dans le journal des actions, avec le nom du programme qui l'a faite (« décision : interne »). Le contrôle des actions ne la compte pas deux fois.
- **Le brancher** : `brain.mjs mcp installer` le déclare dans le `.mcp.json` du Brain, sans toucher aux autres serveurs ; Claude Code te le propose à la session suivante et tu l'acceptes. `mcp etat` et `mcp retirer` aussi. Le skill `agents-ia` guide l'assistant.
- **Les cartes d'agent** : une fiche JSON par agent au format A2A (« Agent Card ») dans `05_registre/cartes/`, refaite à chaque registre : ce qu'il fait, ce qu'il rend, ses mots-déclencheurs, ses limites, son budget par mission. Pas d'adresse Internet : on joint l'agent par le serveur MCP. `brain.mjs agent carte <nom>` la montre.
- Non fait dans ce lot : le plan et la vérification des missions, la file d'approbation, les budgets par agent, le journal par agent et les packs d'agents arrivent dans les lots suivants. Pas d'A2A en réseau : le Brain ne s'ouvre pas sur Internet.

## 1.47.0 — 23 décembre 2026

Les raccourcis : une seule ligne de ronds sur l'accueil, et trois vues dans le portail du « + ».

- **Sur l'accueil** : les ronds tiennent sur une seule ligne, le « + » toujours au bout. Ceux qui ne tiennent pas à l'écran quittent la ligne (les premiers de la liste restent) ; le « + » les garde tous.
- **Une vue « Ronds » dans le portail** : les mêmes ronds que sur l'accueil, mais pour tous les espaces, rangés par univers, avec leurs pastilles. C'est la vue d'origine ; ton choix (Ronds, Vignettes ou 3D) reste retenu sur cet ordinateur.
- **Une vue 3D plus vivante** : tu es au centre et les affiches tournent autour de toi, sur deux étages dès qu'il y en a plus de 14. Elles arrivent du fond à l'ouverture, flottent doucement, et l'élan continue quand tu lâches. Le décor est toujours sombre (étoiles, halos, sol quadrillé), même en mode clair.
- **Comme avant** : glisser, molette, flèches, Entrée, Échap ; la recherche en haut ; les vignettes ; et la 3D laisse la place aux vignettes si ton appareil demande moins d'animations.
- Non fait : la 3D reste en CSS, sans la bibliothèque 3D de l'incubateur (rien à télécharger, et la règle de sécurité de l'interface est respectée) ; pas de zoom à la molette, elle fait tourner.

## 1.46.0 — 23 décembre 2026

Un nouvel univers « Mon année » : un seul objectif chiffré pour l'année, et tout ce qui s'organise autour.

- **Mon année** : ton objectif (par exemple « chiffre d'affaires, 30 000 € par mois ») découpé en 12 paliers qui s'additionnent (30 000, 60 000… 360 000). Le cumul réel, les mois notés, les paliers atteints, et une plante pour l'année. En décembre, l'année préparée par défaut est la suivante.
- **Mon objectif** : un mois en détail. Tu notes le résultat, la priorité du mois, la prochaine action et le thème. « Les points de chaque semaine » montrent, semaine par semaine (1–7, 8–14…), les actions prévues vers l'objectif et celles faites. Le bouton « Préparer le mois avec ton assistant » lui passe tout ce qu'il faut : il propose des actions datées et n'ajoute rien sans ton accord.
- **Planner** : la vue « Le mois » (le thème du mois, une grille du lundi au dimanche, un clic sur un jour pour ajouter) et la vue « Ma semaine » (une case à cocher par action). Une action a un nom, un type (tâche, préparation, lancement, vente, rendez-vous), un lieu, un premier et un dernier jour, une note, et trois options : « ça me rapproche de mon objectif » (★, priorité haute), « c'est fait », « revient chaque semaine jusqu'au… » (une seule action, cochée semaine par semaine). Chaque action est une tâche du Brain (tableau `taches`, origine `mon-annee`) : une seule liste de choses à faire.
- **Tableau de vision** : tes images de la médiathèque, des titres et des notes, posés comme des photos. Tu les glisses à la souris, au doigt ou aux flèches du clavier, tu les agrandis, les tournes, ou « Ranger en vrac ». Retirer une image du tableau ne la supprime pas de la médiathèque.
- **La plante** : un dessin qui pousse de la graine à la fleur. Elle suit ton résultat noté ; sans résultat, elle pousse seulement jusqu'à mi-hauteur avec tes actions faites, et la page le dit. Rien ne s'invente.
- **Pour l'assistant** : `brain.mjs annee` (voir, objectif, mois, objectif-du-mois, action ajouter / modifier / fait, planner mois / semaine, tableau). L'objectif, les mois et le tableau vivent dans le tableau `mon-annee`. Rien n'est envoyé ni écrit dans Google.
- Comme les autres espaces, ceux de « Mon année » se renomment ou se masquent dans Réglages › Apparence.

## 1.45.0 — 23 décembre 2026

Une vue « Anniversaires » dans l'univers Planning.

- **Où** : dans l'univers Planning, entre « Réunions » et « Planning stratégique » (on peut la renommer ou la masquer dans Réglages › Apparence).
- **Quoi** : les anniversaires que Google Agenda montre, c'est-à-dire ceux de tes contacts Google qui ont une date d'anniversaire (et les anniversaires de mariage ou autres dates notées sur un contact). Les 12 prochains mois, triés par prochaine date et groupés : aujourd'hui, cette semaine, ce mois-ci, plus tard. Un résumé (aujourd'hui, 7 jours, 30 jours, en tout) et une recherche par nom.
- **L'âge** : Google Agenda ne donne pas l'année de naissance. Tu peux la noter toi-même (« Noter l'année de naissance ») : l'âge s'affiche alors, et l'année reste dans ton Brain (tableau `anniversaires`). Rien ne s'invente.
- **Sans nouvelle permission** : la lecture se fait avec l'accès à l'agenda déjà donné, une fois par jour, au moment de la mise à jour de l'agenda. La copie reste sur cet ordinateur, dans le dossier privé, à côté de celle de l'agenda : aucun appel à Google à l'affichage, rien n'est créé, changé ni envoyé dans Google.

## 1.44.0 — 23 décembre 2026

Le suivi des rendez-vous, façon CRM, dans l'espace « Réunions ».

- **Une fiche « Suivi » par réunion** : le contact lié (choisi dans tes Contacts ; ceux qui sont invités à la réunion viennent en premier), un statut (prévu, fait, annulé, absent), des notes et le résultat. Sous la réunion, un résumé : « Contact : … · Résultat : … ».
- **La prochaine étape** : une tâche (elle arrive dans tes tâches, avec son échéance et la réunion d'où elle vient) ou une relance préparée (elle t'attend dans tes relances ; rien n'est envoyé tout seul). La dernière étape reste affichée sur la réunion.
- **À renseigner** : une réunion passée encore « prévue » porte l'étiquette « À renseigner » ; l'onglet « Passées » dit combien il en reste. Nouveau filtre par statut (Tous, À renseigner, Prévu, Fait, Annulé, Absent), et la recherche trouve aussi le contact lié, les notes et le résultat.
- **Rien ne se perd** : une réunion suivie qui sort de la copie locale de l'agenda (plus de 30 jours) reste dans les passées avec ce que tu as noté.
- **Tout reste dans ton Brain** (tableau `rendez-vous`) : « annulé » ici est une note pour toi, rien n'est retiré ni changé dans Google Agenda, et aucun message n'est envoyé.

## 1.43.0 — 22 décembre 2026

Un espace « Réunions » dans l'univers Planning.

- **Où** : dans l'univers Planning, entre l'Agenda et le Planning stratégique (on peut le renommer ou le masquer dans Réglages › Apparence, comme les autres espaces).
- **À venir / Passées** : les rendez-vous à heure fixe de ton agenda Google relié, les 90 prochains jours (le plus proche d'abord, avec « En cours » ou « Dans 12 min ») ou les 30 derniers jours (le plus récent d'abord), groupés par jour. Ni les journées entières, ni les rendez-vous refusés, ni les copies des cockpits d'entreprise.
- **Filtres et recherche** : « Toutes », « En visio », « Sur place », chacun avec son nombre ; une recherche par titre, lieu ou personne invitée (tous les mots doivent y être).
- **Chaque réunion** : horaires, outil de visio ou lieu, durée, agenda, participants, l'étiquette « Récurrente ». « Détails » déplie l'organisateur, les invités avec leur réponse (vient, ne vient pas, peut-être, pas répondu) et la description en texte simple (le HTML de Google n'est jamais interprété). Bouton « Rejoindre » pour une visio à venir, lien « Ouvrir dans Google ».
- **Copie locale élargie** : l'agenda est maintenant recopié de 30 jours avant (au lieu de 7) à 90 jours après aujourd'hui, pour revoir le mois passé sans rappeler Google à chaque affichage. Lecture seule : cet espace ne crée, ne modifie ni n'annule rien.

## 1.42.0 — 22 décembre 2026

Un petit encart « Réunions » au bord de l'accueil.

- **L'encart, fermé** : au bord droit de l'accueil, une petite languette avec l'icône visio et le nombre de réunions qui restent aujourd'hui (en couleur à moins de 15 minutes du début, ou pendant). Au survol, une bulle dit le nombre et la prochaine (« 4 réunions encore aujourd'hui · prochaine à 19:10 : Démo client »). Il ne prend pas de place sur la page.
- **L'encart, ouvert** (un clic ; Échap ou la croix le referment) : les réunions à heure fixe qui restent aujourd'hui (12 au plus), sans celles que tu as refusées. Pour chacune : l'heure, le décompte (« Dans 12 min », « Dans 1 h 35 », « En cours · finit à 19:13 »), la durée, l'outil ou le lieu, et les participants (4 noms, puis « et N autres »). Le lien « Tout l'agenda » mène à l'Agenda.
- **Seulement ton agenda Google** : les réunions affichées sont celles de ton agenda Google relié (sa copie locale). Les rendez-vous recopiés des cockpits d'entreprise restent dans l'Agenda mais pas dans l'encart. Rien n'est inventé ni ajouté.
- **Bouton « Rejoindre »** quand c'est une visio : il ouvre le lien dans un nouvel onglet, et le lecteur d'écran dit sur quel outil (« Rejoindre « Démo client » sur Zoom »). Le premier rendez-vous a le bouton plein.
- **Visios reconnues par règles, sans IA** (`lib/reunions.mjs`) : le lien de conférence de Google (Meet), sinon un lien d'un outil connu (Zoom, Microsoft Teams, Webex, Whereby, Jitsi, GoTo Meeting, Livestorm, FaceTime, Skype) écrit dans le lieu ou la description, même en HTML. Un autre lien de la description (un document, un site) n'est jamais pris pour une visio. L'agenda affiche aussi le nom de l'outil (`visio_outil`) au lieu de « Visio ».
- **Rien de neuf côté Google** : tout se lit dans la copie locale de l'agenda, aucun appel en plus, aucun nouveau droit.
## 1.41.0 — 20 décembre 2026

Une barre du haut plus vivante au survol.

- **Univers du haut** : au survol (ou au clavier), l'icône grossit (×1,22) avec un léger rebond, passe au rose de la marque avec une lueur, et l'onglet se soulève d'un pixel avec une ombre douce. Tout revient en place quand la souris part.
- **Ronds de droite** (cerveau, idée, « + », cloche, réglages) : même effet, le rond grossit (×1,1) avec un contour et une ombre roses.
- **Moins d'animations** : si l'appareil le demande, la couleur et l'ombre restent, sans mouvement.
- Seul `interface/public/style.css` change.

## 1.40.0 — 20 décembre 2026

Des pastilles plus discrètes, et une barre du haut au calme.

- **Plus petites, grises** : 16 px au lieu de 19, chiffre en 10 px, gris ardoise (`#475569` en sombre, `#64748b` en clair) au lieu du rouge. Le chiffre blanc reste lisible (contraste 7:1 en sombre, 4,8:1 en clair) et le lecteur d'écran le dit toujours en toutes lettres (« Mails, 4 mails à traiter »).
- **Barre du haut** : plus de pastille sur les univers (Dashboard, Work, Gestion…) ni sur le rond des réglages. Seule la cloche des messages garde son chiffre.
- **Ailleurs, inchangé sur le fond** : menu de gauche, bulles de l'accueil, affiches du portail « + » et barre du bas sur téléphone gardent leur chiffre, dans le nouveau style. Les comptes et le réglage (Réglages › Apparence) ne changent pas.

## 1.39.0 — 20 décembre 2026

Une médiathèque dans ton interface : tes images, vidéos, sons et documents rangés par entreprise, pour toi et tes élèves.

- **Espace « Médiathèque »** dans l'univers Content, et un rond sur l'accueil. On dépose en glissant des fichiers n'importe où sur la page, ou avec « Déposer des fichiers » : envoi au fil de l'eau (jamais chargé en entier en mémoire), avec sa barre de progression, 2 Go au plus par fichier.
- **Ranger** : une puce par entreprise (plus « Commun »), puis des dossiers et sous-dossiers qu'on crée, renomme ou retire (vide seulement). Le Studio vidéo de Croissance (`<entreprise>/studio/`) y paraît, en lecture seule.
- **La fiche d'un média** : aperçu (image, vidéo, son ; un document s'ouvre sur l'ordinateur), flèches ←/→, nom (renomme aussi le fichier), étiquettes, entreprise et dossier (déplace), droits, « on y reconnaît quelqu'un », note, Ouvrir, Télécharger, Archiver avec « Annuler ».
- **Sûr** : rien ne sort de la médiathèque (chaque chemin est vérifié, raccourcis compris), noms nettoyés (`AAAA-MM-JJ-sujet.ext`), programmes et pages web refusés, un fichier déjà présent est signalé. Les fichiers sont servis enfermés (`sandbox`), ce qui ne s'affiche pas part en téléchargement. Retirer, c'est archiver dans `archives/mediatheque/`.
- **Léger** : les miniatures sont faites par le navigateur et gardées dans le dossier privé de l'ordinateur ; la page affiche les vignettes par paquets de 60 et ne fabrique une miniature que quand elle devient visible.
- **Le poids** : un `.gitignore` dans la médiathèque ne laisse partir sur GitHub que les fiches (`catalogue.jsonl`) ; le coffre chiffré ne prend plus les médias et le dit. Ils se protègent par `brain mediatheque copier --vers <dossier>` (bouton « Faire une copie ») : seulement ce qui est nouveau ou a changé, rien n'est jamais effacé dans la copie.
- **Moteur** : `brain mediatheque [etat|lister|ranger|dossier|etiqueter|deplacer|archiver|archives|restaurer|copier]`, routes `/api/v1/mediatheque…`. Le skill `mediatheque` passe par ces commandes ; un seul catalogue par entreprise.

## 1.38.0 — 20 décembre 2026

Ton bras droit a sa bibliothèque : toutes ses compétences rangées par rayon, et des missions qui les enchaînent.

- **Univers « Bras droit »** dans l'interface, avec deux espaces : Compétences et Missions. Un rond « Compétences » sur l'accueil, et deux affiches dans le portail « + ».
- **Compétences** : les 80 skills des 8 plugins, plus ceux créés pour ce Brain (`03_skills/`, et ceux d'un agent), rangés en 8 rayons (S'organiser, Mémoire & savoir, Entreprise & clients, Contenu & croissance, Gestion & argent, Vie perso, Sécurité & technique, Ton assistant) et 3 types (Outil, Connaissance, Process). Une vignette par compétence : son nom lisible, ce qu'elle fait, la phrase pour la déclencher, son pack, son état (installée, à installer, créée pour toi). La fiche montre quand l'utiliser, le texte du skill quand il est lisible, les missions qui l'utilisent, et propose de dire la phrase à l'assistant. Recherche par mots, filtres par rayon, type, origine et état. Lecture seule : rien ne s'installe ni ne se retire d'ici.
- **D'où vient la liste** : `competences.json`, livré avec le moteur et fabriqué par `scripts/catalogue.mjs` depuis les en-têtes des SKILL.md ; le rayon et le type de chaque skill sont tenus dans ce script (`CLASSEMENT`), sans toucher aux en-têtes des skills. L'état « installé » vient de la liste des plugins de Claude Code ; sans elle, l'état reste « inconnu ». Un skill créé pour un Brain peut donner son rayon par `categorie:` et `type:` dans son en-tête, sinon il va dans « À ranger ».
- **Missions** (des « process » pour le moteur) : un plan d'étapes, chacune avec une compétence, ce qu'elle attend, sa durée en blocs et, si besoin, une pause pour ton accord. Le Gantt se dessine tout seul, avec les étapes qui peuvent avancer en même temps ; un lien qui ferait tourner les étapes en rond est refusé. Deux modèles pour démarrer. Chaque mission vit dans `03_skills/process/<id>/` (`process.json` et un `SKILL.md` réécrit à chaque enregistrement) ; la retirer la range dans `archives/skills/process/`.
- **Nouveau skill `missions`** : « lance la mission… » fait dérouler le plan à l'assistant, skill par skill, en s'arrêtant là où tu l'as demandé.
- **Moteur** : `brain competences [lister|voir <nom>]` et `brain process lister|voir|enregistrer|archiver`. Routes `/api/v1/competences…`.
- **Vérification** : `scripts/verifier.mjs` signale un skill sans rayon et une bibliothèque qui n'est plus à jour.

## 1.37.0 — 20 décembre 2026

L'interface se lance toute seule à l'ouverture de l'ordinateur, vite, et en un seul exemplaire.

- **Lancement automatique** : `brain demarrage installer` fait démarrer l'interface à l'ouverture de session, sans fenêtre, et ouvre sa page (`--sans-ouvrir` pour la garder en arrière-plan). `brain demarrage` montre l'état, `brain demarrage retirer` le coupe, `brain demarrage arreter` arrête l'interface qui tourne. Windows : une tâche planifiée « BrainOS-interface » à l'ouverture de session, sans droits d'administrateur. macOS : un agent de lancement. Linux : un fichier `~/.config/autostart`. Proposé pendant l'installation, jamais activé sans un oui.
- **Rapide** : sous Windows la tâche part dès l'ouverture de session, en priorité normale (une tâche planifiée tourne sinon en priorité basse), et un seul programme Node démarre. Mesuré : l'interface répond environ 0,45 s après le déclenchement de la tâche. Le reste du délai vient de l'ouverture de session et du navigateur. Après un vrai redémarrage, `brain demarrage` affiche le temps réel entre l'ouverture de session et l'interface prête (Windows).
- **Un seul exemplaire** : `brain demarrage lancer` devient le point d'entrée conseillé (raccourci du bureau compris). Si l'interface tourne déjà, il lui demande de rouvrir sa page au lieu d'en lancer une deuxième ou d'afficher « port déjà pris ».
- **Le code d'accès reste secret** : il n'est écrit nulle part. C'est l'interface qui ouvre le navigateur. Pour lui parler, le moteur présente un jeton local rangé dans le dossier privé de la machine ; ce jeton ne donne accès à aucune donnée et une page web ne peut pas s'en servir.
- **Contrôle de santé** : `check` signale un lancement automatique demandé mais disparu du système, ou qui vise un autre dossier.
- **Désinstallation** : le lancement automatique est retiré avec le reste.
- **Correction** : la suite de tests supprimait la vraie tâche planifiée des routines (« BrainOS-routines ») de l'ordinateur où elle tournait. Les tests passent maintenant par un faux planificateur (`BRAIN_OS_PLANIFICATEUR`) et ne touchent plus au système.

## 1.36.0 — 20 décembre 2026

Le cerveau : un accueil aux couleurs de l'interface, avec une illustration par catégorie.

- **Même habillage que le reste** : la page d'accueil du cerveau n'a plus son décor de nuit. Elle reprend les couleurs, les cartes, les boutons et les champs de l'interface : fond blanc en mode clair, fond sombre en mode sombre. Les fenêtres ouvertes depuis l'accueil (modifier, lire, créer, retirer) suivent le même habillage. Le voyage 3D garde son décor de nuit.
- **Une illustration par catégorie** : chacune des 27 catégories a son dessin, à sa couleur, en haut de sa vignette et en bandeau quand on l'ouvre. Les dessins sont tracés par la page : aucune image à charger, rien ne vient d'internet. Une catégorie ajoutée par la personne reçoit un dessin commun. Les catégories vides portent une étiquette « À remplir ».

## 1.35.0 — 20 décembre 2026

Des pastilles chiffrées sur les raccourcis, comme sur les applications d'un téléphone.

- **Un chiffre par espace qui a quelque chose à traiter** : Aujourd'hui (relances préparées), Tâches (en retard ou pour aujourd'hui), Mails (à traiter), Routines (dernier passage en échec), Outils (points « à faire » de l'audit de la stack, seulement si la stack n'est pas vide), Confiance (actions incertaines), Croissance (contenus à valider), Idées (à trier), Agenda (chevauchements d'aujourd'hui et de demain), Mises à jour. Un espace sans notion claire de « à traiter » n'a pas de pastille. Rien à traiter : pas de pastille. Au-delà de 99 : « 99+ ».
- **Partout où l'on navigue** : menu de gauche (au bout de la ligne, ou au coin de l'icône quand le menu est réduit), barre du haut (la somme des espaces de l'univers), rond des réglages (mise à jour), bulles de l'accueil, affiches du portail « + », barre du bas sur téléphone.
- **Un seul calcul, côté moteur** : `lib/pastilles.mjs` (`comptesPastilles`), servi dans l'état général (`pastilles` dans `/api/etat`). Aucun appel à l'IA, aucun appel réseau : les mails et l'agenda viennent de la copie locale déjà lue pour l'accueil ; sans compte Google relié, ces deux espaces n'ont pas de pastille. Un compte qui échoue vaut zéro et n'empêche jamais l'interface de s'ouvrir.
- **À jour toutes seules** : après chaque action faite dans l'interface, chaque minute, et au retour sur la page, les comptes sont relus ; le menu n'est redessiné que si un chiffre a bougé, jamais pendant qu'on y navigue au clavier.
- **La cloche** : sa pastille compte les messages arrivés depuis sa dernière ouverture (retenu sur l'ordinateur).
- **Réglable** : Réglages › Apparence › « Pastilles de notification sur le menu ». Tout couper, ou espace par espace (`pastilles: { actif, sans }` dans `00_systeme/interface.json`). « Revenir à l'apparence d'origine » les rallume.
- **Lisible par tous** : un rouge fixe et un chiffre blanc en gras, identiques en clair et en sombre et quelle que soit la palette ; le chiffre est dit en toutes lettres par le nom du bouton (« Mails, 3 mails à traiter ») pour les lecteurs d'écran.
- **Parties sensibles** : aucune n'a d'espace dans l'interface, donc aucune ne remonte de chiffre.

## 1.34.0 — 20 décembre 2026

Le portail des raccourcis : le « + » ouvre tous les espaces sur tout l'écran.

- **Un « + » à la place de la loupe** : dans la barre du haut et au bout de la rangée de ronds de l'accueil. Il ouvre le portail, comme Ctrl + K et le bouton « Aller à… » du menu. L'ancienne petite fenêtre « Aller à… » disparaît.
- **Le portail** : une fenêtre sur tout l'écran (`portail.js`, `portail.css`), avec une recherche en haut et, dessous, une affiche par espace : son icône en grand sur le dégradé de couleur de son univers. Les affiches sont rangées par univers, avec une rangée « Ouverts récemment » (les 5 derniers espaces ouverts depuis le portail, gardés sur l'ordinateur). Les espaces masqués n'ont pas d'affiche mais se trouvent toujours par la recherche.
- **La recherche** garde ce que savait faire « Aller à… » : un espace (par son nom choisi ou d'origine, sans se soucier des accents), une idée, et « Noter l'idée « … » ».
- **Deux vues, au choix** : « Vignettes », et « Portail 3D » où les affiches tournent en anneau (on glisse, on utilise la molette, les flèches ou les deux boutons). Le choix est gardé sur l'ordinateur. La 3D est faite en transformations CSS : rien à charger, pas de bibliothèque. Avec le réglage « moins d'animations » de l'appareil, les vignettes remplacent le portail 3D.
- **Au clavier et au lecteur d'écran** : le focus reste dans le portail, Échap ferme et rend la main au bouton de départ, les flèches passent d'une affiche à l'autre, Entrée ouvre, chaque affiche a un libellé lisible. La page derrière ne répond plus tant que le portail est ouvert.
- **Sur téléphone** : le portail prend la page entière, chaque univers a sa rangée qui défile au doigt, et le clavier ne monte pas tout seul.
- Non fait : pas d'image par espace (ce sont les icônes existantes, agrandies) ; sur téléphone le portail s'ouvre depuis le rond « Plus » de l'accueil, il n'a pas de bouton flottant.

## 1.33.0 — 20 décembre 2026

Le cerveau : une page d'accueil simple avant le voyage 3D.

- **Accueil en vignettes** : le bouton cerveau ouvre d'abord une page claire, « La mémoire de ton entreprise ». Les catégories (les zones du cerveau) y sont des vignettes de couleur, regroupées par grand domaine, avec leur nombre de fichiers ; celles qui sont vides sont marquées « À remplir ». On y navigue comme dans ses fichiers : catégorie, puis fichiers, avec un fil d'Ariane (et la touche Échap) pour remonter. La scène 3D n'est plus chargée à l'ouverture : le bouton « Voyage 3D » la lance, et « Accueil » en revient.
- **Trois vues** : vignettes, liste (triable par titre, catégorie, entreprise, type, dossier ou date) et tableau en colonnes. Le rangement se fait par catégories ou par dossiers du Brain.
- **Filtres** : entreprise (avec ce qui est commun à toutes), type de fichier, date de modification, et une recherche. La vue, le rangement et les filtres sont gardés dans le navigateur.
- **Modifier depuis l'accueil** : un clic sur un fichier ouvre directement la fenêtre de modification plein écran ; les fichiers tenus par le moteur (registre, consentements) s'ouvrent en lecture seule. « Retirer (archiver) » et « Voir en 3D » sont dans cette fenêtre. Les garde-fous ne changent pas : rien hors du Brain, jamais le moteur, les archives ni les parties sensibles, et retirer veut dire archiver.
- **Glisser pour ranger** : dans le tableau d'un domaine, glisser une carte d'une colonne à l'autre change la catégorie du fichier.

## 1.32.0 — 18 décembre 2026

Le cerveau : une entreprise à la fois, et un atelier vraiment plein écran.

- **Filtre par entreprise** : dès que le Brain compte deux entreprises, un menu en haut du cerveau permet d'en choisir une. La vue, les compteurs, la recherche, les dossiers et la scène 3D ne montrent alors que ses neurones, plus ceux qui sont communs à toutes (tout ce qui n'est pas dans `01_domaines/<entreprise>/` : profil, règles, partage, journal). Chaque neurone porte une étiquette avec son entreprise, ou « Commun à toutes les entreprises ». Le choix est gardé dans le navigateur ; un nouvel agent, projet ou casquette se crée par défaut dans l'entreprise filtrée.
- **Atelier plein écran** : la fenêtre « Modifier » était limitée à 1 280 × 940 px, donc petite sur un grand écran. Elle est maintenant posée à 16 px de chaque bord de la page (6 px sur téléphone), donc centrée et pleine quelle que soit la taille de l'écran.

## 1.31.0 — 18 décembre 2026

Le cerveau : explorer plus vite, modifier à l'aise.

- **Les raccourcis ouvrent leur lobe** : un clic sur « Offre », « Marketing »… fait voler la caméra vers ce lobe et ouvre son panneau, avec ses zones et tous ses neurones. Avant, le clic changeait seulement la rangée de zones.
- **L'atelier de modification** : « Modifier » ouvre une grande fenêtre centrée par-dessus le cerveau (jusqu'à 1 280 px de large, toute la hauteur). Le texte Markdown à gauche, l'aperçu à droite, mis à jour pendant la frappe ; le nombre de mots et l'état « modifications non enregistrées » en bas ; Ctrl + S enregistre. Sur téléphone, deux onglets « Écrire / Aperçu ».
- **L'emplacement du fichier** : chaque neurone affiche son chemin, étage par étage, avec « Voir le dossier » et « Copier le chemin ». Un dossier touché ouvre sa vue : ses sous-dossiers, ses fichiers, et « Ajouter un neurone ici » quand le dossier accepte des notes.
- **Créer un dossier en ajoutant un neurone** : le champ « Nouveau sous-dossier » crée un dossier (un seul niveau, nom nettoyé) dans le dossier choisi. Toujours sous un dossier permis ; les noms que le Brain tient lui-même (`agents`, `missions`, `casquettes`, `archives`…) sont refusés.

## 1.30.1 — 18 décembre 2026

Le planning stratégique, du jour à l'année.

- **Découpage par jour** : une colonne par jour (1 à 92, 14 par défaut), départ au jour choisi, le jour de la semaine en tête et le week-end en demi-teinte. Dans Google Agenda, deux jours voisins au même mot font un seul bandeau.
- **Découpage par année** : une colonne par année (1 à 20, 5 par défaut), du 1er janvier au 1er janvier suivant.
- Une date de départ qui n'existe pas (30 février) est refusée au lieu d'être décalée.

## 1.30.0 — 18 décembre 2026

Le cerveau : la mémoire du Brain en 3D, à explorer et à modifier depuis l'interface.

- **Bouton « cerveau »** : dans la barre du haut, et en bouton rond sur téléphone. Il ouvre une vue plein écran reprise de l'incubateur : le cerveau en particules, ses 6 lobes et ses 27 zones, les synapses et leurs influx. Chaque neurone est un fichier Markdown du Brain ; sa zone vient de son dossier, ou de la ligne `zone:` de son en-tête. Deux fichiers qui se citent (lien Markdown, chemin entre accents graves, `[[nom]]`) sont reliés.
- **Lire, modifier, ajouter, retirer** : un neurone touché montre son fichier ; « Modifier » change le texte et la zone (un fichier changé entre-temps n'est pas écrasé). « Nouveau neurone » crée une note dans un dossier du Brain ; un agent, un projet ou une casquette passent par le moteur, pour que le registre suive. « Retirer » déplace le fichier dans `archives/cerveau/<date>/` après confirmation ; un agent part entier par le moteur. Les fichiers de structure (`domaine.md`, `role.md`, `memoire.md`, `decisions.md`…) ne se retirent pas.
- **Tes propres zones** : en plus des 27 de l'incubateur, autant que tu veux, gardées dans `00_systeme/cerveau.json`.
- **Garde-fous** : rien ne s'écrit hors du Brain (ni `..`, ni lien vers l'extérieur), jamais dans `00_systeme/moteur/`, `archives/`, les dossiers cachés ni les parties sensibles, qui ne sont pas non plus affichées. Le registre et `consentements.md` se lisent sans se modifier. Markdown seulement, 400 Ko au plus.
- **Three.js embarqué** (`public/vendor/three.min.js`, licence MIT jointe, 520 Ko, chargé seulement à l'ouverture du cerveau) : rien ne vient d'internet, la règle `script-src 'self'` ne change pas. Sur téléphone et petites machines, la scène s'allège (pas de halo, moins de particules) ; avec « moins d'animations », elle ne bouge plus toute seule. Au-delà de 1 500 fichiers, seuls les 1 500 premiers sont affichés.
- Non repris de l'incubateur : les sons, l'import Obsidian et les outils de prompts.

## 1.29.0 — 18 décembre 2026

L'agenda vu de loin : le mois, et l'année en cycles.

- **Vue par mois dans l'agenda** : une bascule « Semaine / Mois », les flèches, le choix du mois et de l'année. Un jour touché montre ses rendez-vous ; « Voir cette semaine » ramène à la vue où l'on ajoute et modifie. La copie locale ne couvre que 7 jours avant et 90 jours après aujourd'hui : au-delà, le mois est lu chez Google en direct (lecture seule, gardé 5 minutes en mémoire), et la page le dit si Google ne répond pas.
- **Planning stratégique** (nouvel espace de l'univers Planning, bouton depuis l'Agenda) : une grille dont les colonnes sont des mois (1 à 36, départ au mois choisi) ou des semaines (1 à 53, départ au lundi), une ligne par cycle avec son nom, son sous-titre et sa couleur, un mot court par case, des cases « en retrait » pour les périodes creuses, une légende. Plusieurs plannings possibles, un exemple d'année type pour démarrer. Rangé dans le tableau `plannings` du Brain.
- **Brouillon, puis validé** : un planning se remplit en brouillon ; validé, sa grille est figée (on le repasse en brouillon pour le retoucher).
- **Envoi dans Google Agenda, seulement validé et d'un clic** : l'aperçu liste ce qui sera créé et retiré ; l'envoi redemande l'empreinte de cet aperçu et refuse si le planning a changé entre-temps. Par cycle : un bandeau sur toute la période (les cases voisines identiques fusionnent), un repère le premier jour, ou rien. Les repères sont sur la journée, marqués « libre », sans invité ni mail. Brain OS retient ce qu'il a posé : pas de doublon au deuxième envoi, reprise possible si Google lâche en route, et « Retirer de Google Agenda » n'enlève que ses propres repères. Jamais depuis une routine, la voix ou le téléphone.

## 1.28.0 — 18 décembre 2026

Retrouver une idée et repérer les jumelles (huitième lot d'IDEAS ENGINE).

- **Recherche dans toutes les idées** : `brain idees chercher <mots>`, le champ « Chercher une idée… » de l'espace Idées, et la palette « Aller à… ». Titres, résumés, mots d'origine, étiquettes, cases propres, noms des pièces jointes ; sans accents, au pluriel, par début de mot ; le meilleur résultat d'abord ; un numéro d'idée se retrouve tel quel.
- **Idées jumelles** : `brain idees jumelles [<id>]` et une carte dans « Toutes » et dans la fiche. `brain idees fusionner <gardée> <autre>` verse l'autre dans la première (ce qui manquait, sous-idées, pièces jointes, signaux ajoutés) et la range dans la corbeille ; `brain idees distinctes <id> <id>` ne les propose plus ensemble. Jamais dans une routine. Les idées de contenu ne sont ni comparées ni fusionnées (le pack Croissance s'en sert).
- **Pas d'index SQLite, contrairement au plan du lot 0** : mesuré sur 5 000 idées, la recherche calculée à la demande répond en moins d'une seconde. Il n'y a donc ni fichier d'index à reconstruire, ni dépendance à `node:sqlite`. À reprendre seulement si le volume dépasse largement ce seuil.
- Voix et téléphone : chercher et voir les jumelles, pas fusionner.

## 1.27.2 — 16 décembre 2026

- **L'écoute s'arrête toute seule** : avec l'écoute locale, ton assistant comprend que tu as fini quand tu te tais (1,5 seconde de silence), puis transcrit et répond. Plus besoin de retoucher l'hologramme.
- **Une dictée bloquée ne reste plus muette** : si le navigateur ne renvoie rien en 10 secondes, l'écoute s'arrête et la fenêtre dit pourquoi.
- **Croissance : plus de double publication** : deux ouvriers lancés au même instant ne peuvent plus prendre le même travail.

## 1.27.1 — 16 décembre 2026

- **Ton assistant te salue** dès que la fenêtre vocale s'ouvre, à voix haute, puis il t'écoute.
- **Le micro dit ce qui ne va pas** : micro refusé, dictée qui ne répond pas, rien entendu… le message s'affiche dans la fenêtre (avant, il passait derrière et on ne voyait rien).
- Ce que la dictée entend s'écrit au fil de l'eau, dans la fenêtre et dans le champ.

## 1.27.0 — 16 décembre 2026

Parler à ton assistant se fait dans une fenêtre au centre de l'écran, avec un hologramme vivant.

- **Une fenêtre, plus une page** : le rond à côté du nom de ton assistant (et le micro de l'accueil) ouvre la conversation par-dessus la page où tu es. Échap ou la croix la referme, et tu retrouves ta page.
- **Un hologramme qui vit** : il respire au repos, s'anime quand il t'écoute, tourne quand il réfléchit et vibre quand il te répond. Il se tourne vers ton pointeur. Avec l'écoute locale, sa couronne suit le vrai volume de ta voix.
- **Il t'écoute dès l'ouverture**, si tu as déjà accepté le micro. Touche l'hologramme pour finir, ou pour lui couper la parole.
- Tu peux toujours écrire, réécouter une réponse et revoir la conversation.
- « Parler » n'est plus dans le menu de gauche.
- Les animations se coupent si ton ordinateur demande moins de mouvement.

## 1.26.1 — 16 décembre 2026

- **Le micro est dans le rond de ton assistant** : en haut à gauche du menu, le rond à côté de son nom ouvre « Parler ». Le haut à droite est allégé. Sur téléphone, le micro reste en haut.

## 1.26.0 — 16 décembre 2026

Les idées en parlant à l'assistant (septième lot d'IDEAS ENGINE ; il clôt la première version utile, lots 1 à 7).

- **Le skill `idees` est réécrit** autour des commandes `brain idees …` : noter (avec catégorie, entreprise, projet), trier la boîte, retrouver et faire le point, ressortir les idées au bon moment, découper, joindre un lien ou un fichier. Il n'écrit plus dans les tableaux par `donnees ajouter`.
- **Une ligne de confirmation** après chaque rangement, avec le nombre d'idées à trier et à confirmer ; une idée qui revient fait monter son signal au lieu d'être recopiée.
- **Voix et téléphone** : l'assistant peut lire, noter et ranger les idées (tableau, catégories, lister, lire, ajouter, capturer, modifier, rattacher, sous-idée, passer en contenu, joindre un lien). Il ne peut pas lancer le découpage payant, joindre un fichier, régler le dossier du cloud ni détacher une pièce.
- Un test vérifie que chaque commande citée par le skill existe et marche.

## 1.25.0 — 16 décembre 2026

Les pièces jointes d'une idée (sixième lot d'IDEAS ENGINE).

- **« Pièces jointes » dans la fiche d'une idée** : on glisse un fichier, on en choisit un, ou on colle un lien. Chaque pièce s'ouvre d'un clic et peut être détachée.
- **Les fichiers vont dans le cloud de la personne**, par le dossier que son cloud synchronise sur l'ordinateur (Google Drive, OneDrive, pCloud, Dropbox). Le Brain y range le fichier dans `Brain OS/Idées/<idée>/` ; c'est l'application du cloud qui l'envoie. Aucune clé, aucun jeton, aucune connexion.
- **Le dossier se choisit d'un clic** : les clouds visibles sur l'ordinateur sont proposés. Ce réglage reste sur l'ordinateur (dossier privé), il ne part pas dans le Brain ni sur GitHub.
- **Sans dossier réglé**, seul un petit fichier (2 Mo au plus, jamais une vidéo, un son ou une archive) est gardé, dans `02_partage/idees/pieces/`.
- **Le Brain ne garde qu'une référence** (tableau `pieces` : nom, endroit, taille, empreinte). La fiche signale une pièce introuvable, modifiée, ou rangée sur un autre ordinateur.
- **Garde-fous** : un nom de fichier ne peut pas sortir du dossier ; un nom déjà pris est numéroté, jamais écrasé ; un programme (.exe, .bat, .lnk, .js…) est refusé ; un lien doit être en http ou https, sans identifiant dedans ; 100 Mo au plus par envoi, 30 pièces par idée ; détacher ne supprime jamais le fichier.
- Nouvelle commande `idees pieces` (dossier, lien, fichier, lister, detacher). Nouvelles routes locales sous `/api/v1/idees/`.
- **Écart avec le plan** : pas de file d'attente. Avec un dossier synchronisé, le cloud s'en charge ; si le cloud est arrêté, le dépôt est refusé avec une phrase claire. **Pas encore** : envoi direct par l'API de Google Drive (utile seulement sur un appareil sans le cloud installé), lien de partage automatique.

## 1.24.0 — 15 décembre 2026

Les contacts des cockpits se tiennent à jour tout seuls, et ton Brain sait qui accepte tes emails.

- **Une routine sans IA**, `contacts-des-cockpits` : chaque heure, de 7 h à 21 h, elle refait la copie des contacts de chaque cockpit relié, même quand l'interface est fermée. Elle ne coûte rien et n'écrit rien dans le cockpit. Elle se règle ou se met en pause comme les autres (page Routines).
- **Ce qui a changé** : nouveaux contacts, contacts retirés, personnes qui ne reçoivent plus tes emails ou les acceptent de nouveau. La routine te prévient seulement s'il y a du nouveau, avec des nombres et jamais un nom ; la page Contacts garde le dernier changement de chaque cockpit. La toute première copie ne prévient pas.
- **L'accord email** : chaque contact d'un cockpit porte ce que le cockpit en dit (accepte tes emails, désabonné, a signalé un email, adresse en erreur, sans accord). Il se lit entreprise par entreprise et ne passe jamais d'une entreprise à l'autre. Un cockpit qui ne le donne pas : rien n'est déduit. Filtre dans la page, et `brain contacts liste --accord oui|non`.
- **Un souci ne passe plus inaperçu** : quand un cockpit refuse, ne répond pas, ou répond dans un format que le Brain ne sait pas lire, la page Contacts l'écrit avec la date du dernier essai. La copie d'avant reste en place.
- Le Brain lit aussi les noms de champs français d'un cockpit (`nom`, `prenom`, `entreprise`, `statut`, `inscrit_le`) et une liste de contacts envoyée sans enveloppe.


## 1.23.0 — 15 décembre 2026

Le découpage d'une idée en sous-idées (cinquième lot d'IDEAS ENGINE ; le quatrième, entreprises et projets, était couvert par les versions 1.20.0 à 1.22.0).

- **« Proposer un découpage »** dans la fiche d'une idée : l'assistant propose 3 à 7 sous-idées, chacune avec un titre et une phrase. On coche ce qu'on garde ; rien n'est écrit avant.
- **Garde-fous** : l'assistant n'a aucun outil pour cette demande (il ne peut que répondre) ; la dépense est plafonnée à 0,30 $ par proposition et comptée dans le budget IA ; pas d'appel si le budget du mois est atteint ; une seule demande à la fois ; une réponse illisible est refusée ; les doublons (le titre de l'idée, une sous-idée déjà là) sont écartés.
- Quatre niveaux au plus : une idée au dernier niveau ne se découpe pas.
- Nouvelle commande `idees decouper <id>` (propose) et `--garder` (écrit). Nouvelles routes locales `/api/v1/idees/decouper` et `/api/v1/idees/garder-decoupage`.
- Le skill `idees` explique quand et comment découper.

## 1.22.0 — 15 décembre 2026

La capture rapide et le tri de la boîte (troisième lot d'IDEAS ENGINE).

- **Noter une idée de partout.** Un bouton ampoule dans la barre du haut, le raccourci Ctrl+I, et un bouton rond sur téléphone ouvrent une petite fenêtre : on écrit, Entrée, c'est noté, sans quitter la page. Dans « Aller à… » (Ctrl+K), ce qu'on tape peut aussi être noté comme idée.
- **Plusieurs idées d'un coup** : une par ligne. Les puces et les numéros en début de ligne sont retirés, une ligne répétée n'est notée qu'une fois, 30 idées au plus par envoi.
- **Trier une par une** : dans « À trier », une idée s'affiche en grand ; les touches 1 à 9 ou un clic la rangent, → passe à la suivante, Échap termine.
- **Une idée peut devenir une idée de contenu** (depuis la boîte, le tri ou la fiche) : elle passe dans la banque de contenus de l'entreprise choisie ; l'idée d'origine part dans la corbeille du tableau des idées. Refusé si l'idée a des sous-idées.
- Nouvelles commandes : `idees capturer` et `idees en-contenu`. Nouvelles routes locales `/api/v1/idees/capturer` et `/api/v1/idees/en-contenu`.

## 1.21.0 — 15 décembre 2026

L'univers Ideas dans l'interface (deuxième lot d'IDEAS ENGINE).

- **Un tableau par catégorie.** Dans Ideas, le menu de gauche liste « Toutes », « À trier », puis chaque catégorie avec son nombre d'idées en cours. Le tableau d'une catégorie a ses propres colonnes (Projets : vision, problème, objectif ; Business : problème du marché, client cible, marché…).
- **Une vue par étapes** pour chaque catégorie : les cartes se glissent d'une étape à l'autre. Les contenus ont leurs étapes à eux (idée, en production, prêt, publié).
- **La boîte « À trier »** : chaque idée se range d'un geste dans sa catégorie.
- **La fiche d'une idée** : titre, quelques mots, prochain pas, catégorie, sorte, étape, priorité, entreprise, projet, les cases propres à la catégorie, et les sous-idées (avec un fil pour remonter à l'idée parente).
- **Filtre par entreprise**, et saisie d'une idée directement dans la catégorie ouverte. Une idée de contenu demande son entreprise.
- Sur téléphone, les catégories s'affichent en pastilles au-dessus de la liste.
- Nouvelles routes locales `/api/v1/idees`. La page des idées vit dans son propre fichier (`idees.js`).
- **Pas encore** : les pièces jointes, la recherche. (Passer une idée en idée de contenu arrive en 1.22.0.)

## 1.20.0 — 14 décembre 2026

Le socle des idées (premier lot d'IDEAS ENGINE). L'interface ne change pas encore : c'est le moteur qui apprend.

- **12 catégories d'idées**, chacune avec ses sous-catégories et ses champs propres : projets, business, produit et fonctionnalités, contenus, offres, marketing, automatisation et IA, améliorations, connaissances, opportunités, vie personnelle, apprentissage. Elles se renomment, se masquent et se complètent dans `00_systeme/idees.json`.
- **Nouvelles commandes** `brain idees tableau | categories | ajouter | lister | lire | modifier | rattacher | sous-idee`. Chaque idée est vérifiée avant d'être écrite : une catégorie, un statut, une entreprise ou un projet qui n'existe pas est refusé avec une phrase claire.
- **Sous-idées** : une idée trop large se découpe, sur quatre niveaux au plus ; une sous-idée suit l'entreprise et le projet de son parent.
- **Les idées de contenu** restent dans la banque de contenus (que Croissance utilise) et se rattachent toujours à une entreprise.
- **Aucune migration** : les idées d'avant s'ouvrent telles quelles, dans « à trier ». Les anciennes commandes `brain donnees … idees` marchent toujours.
- **Écriture sûre de tous les tableaux** : un fichier est écrit d'un seul coup (entier ou inchangé), et un seul programme écrit à la fois. Avant, deux écritures en même temps pouvaient faire perdre une ligne.
- Un journal des idées : `04_espace-de-travail/idees-evenements.jsonl`.

## 1.19.0 — 14 décembre 2026

Deux menus qui se croisent, comme un tableau à double entrée : l'univers se choisit en haut, ses espaces s'affichent à gauche.

- **12 univers en haut** : Dashboard, Life, Work, Projects, Gestion, Offers, Content, Clients, Skools, Ideas, Planning, Coaching. Chacun a son propre menu de gauche (Work : Tâches, Mails, Équipe, Routines ; Gestion : Dirigeant, Outils, Confiance…). Revenir sur un univers rouvre le dernier espace que tu y avais ouvert.
- **Système** (Packs, 24 h sur 24, Mises à jour, Réglages) s'ouvre par le rond à ton initiale, en haut à droite.
- **Une page Projets** : les projets de chaque entreprise, avec leur statut et leur échéance.
- **Life, Skools et Coaching** ont leur onglet et une page « bientôt » : ces espaces ne sont pas encore construits. Tu peux les masquer dans les réglages, où chaque univers se renomme aussi.
- Les anciens axes « Au quotidien », « Mon assistant » et « Mon Brain » disparaissent : un nom que tu leur avais donné n'est pas repris.
- **Réparé** : la page Croissance affichait « Un souci » depuis la 1.15.0.
- Sur téléphone, la barre du bas montre toujours tous les espaces à la suite.

## 1.18.0 — 14 décembre 2026

Un menu en haut de l'écran, en plus de celui de gauche.

- **Tes espaces de tous les jours en haut** : Aujourd'hui, Agenda, Mails, Tâches, Idées, Contacts, Webinaires, Croissance, Dirigeant, Outils, avec leur compteur. Le menu reste visible quand tu fais défiler la page. Un espace masqué dans les réglages n'y figure pas, et un espace renommé y porte son nouveau nom.
- **À droite** : « Aller à… », le micro pour parler à ton assistant, la cloche qui ouvre ses derniers messages sans quitter la page, et le rond à ton initiale pour les réglages.
- Sur téléphone, rien ne change : la barre du bas fait déjà ce travail.

## 1.17.0 — 14 décembre 2026

La page « Aujourd'hui » devient un cockpit : tout ce qui compte se lit d'un coup d'œil, et tu poses ta question sans changer de page.

- **Une question, tout de suite** : la barre « Sur quoi on travaille aujourd'hui ? » envoie ce que tu écris à ton assistant, dans l'espace Parler. Le bouton micro y mène directement.
- **Des raccourcis ronds** vers tes espaces du quotidien (agenda, mails, tâches, idées, contacts…), et « Plus » pour aller partout. Un espace masqué dans les réglages n'y figure pas.
- **Six chiffres** : rendez-vous, mails à traiter, tâches ouvertes, idées à trier, budget IA du mois, dernière sauvegarde. Chacun ouvre son espace.
- **Mes entreprises** : chaque entreprise du Brain avec sa phrase et ses projets ouverts.
- **Prochain webinaire** : s'il y en a un à ton agenda dans les 90 jours, il s'affiche avec son décompte.
- Le récap du matin, les rendez-vous, les tâches, les mails, les relances et les notifications restent en dessous, inchangés.

## 1.16.0 — 11 décembre 2026

L'espace « Outils » devient ta stack technique : tes outils avec leur vrai logo, leur coût, tes factures retrouvées dans tes mails, et un audit.

- **Ma stack** : une carte par outil avec son logo officiel, sa formule, son prochain prélèvement et son coût sur 12 mois. Rangées par Abonnements, Payés à vie, Gratuits, Tarif à renseigner, Mes apps, Archives. Recherche, filtre par usage, favoris.
- **Un catalogue de 91 outils** (ChatGPT, Canva, Notion, Stripe, Brevo…) pour ajouter en un clic : le nom, le site, la description et la catégorie sont remplis. « Autre outil » et « Mon app » pour le reste.
- **Les vrais logos** : à l'ajout, Jarvis va chercher le logo officiel de l'outil à partir de son site. « Récupérer les logos officiels » complète ceux qui manquent, et tu peux importer ta propre image.
- **Coûts & abonnements** : coût par mois et par an, par usage, par outil, le prévisionnel des prélèvements sur 12 mois (clique sur un mois pour le détail), et tes dépenses réelles des 12 derniers mois d'après tes factures. Promo de départ, formule mensuelle, trimestrielle, annuelle, pack pluriannuel ou payé à vie. Un changement de tarif garde l'ancien.
- **Factures retrouvées dans tes mails** : « Chercher dans mes mails » regarde les boîtes reliées à Jarvis et liste les pièces jointes qui ressemblent à une facture, déjà rattachées au bon outil, avec le mois et un montant proposé. Tu coches, puis « Récupérer » les range dans ton Brain (`02_partage/outils/factures/<année>/`). Rien n'est téléchargé avant ton clic, et jamais depuis une routine, la voix ou le téléphone. Tu peux aussi déposer des factures à la main.
- **Audit** : un score sur 100, la part de ta stack dans ton chiffre d'affaires (repère : 10 %), les doublons payants, les outils payés mais peu utilisés, les factures du mois dernier qui manquent.
- **Rien n'est effacé** : un outil retiré, un logo remplacé ou une facture retirée partent dans les archives.
- Ce qui était dans « Outils » (outils connectés à l'assistant, applis) est dans l'onglet « Connexions ».
- **Commande** : `brain stack [etat] | audit | catalogue <mot> | ajouter … | modifier … | factures`.

## 1.15.0 — 10 décembre 2026

Dans « Dirigeant », chaque entreprise a son visage : son logo, sa couleur, sa phrase.

- **Une carte par entreprise, à ses couleurs** : son logo (ou son sigle), son nom en grand, sa phrase, son site, et un liseré à sa couleur. Deux entreprises ne se confondent plus, même sans rien régler : chacune reçoit d'office une couleur différente et un sigle tiré de son nom.
- **« Personnaliser »** sur chaque carte : choisir un logo (PNG, JPEG, WebP ou SVG, ramené à 256 px), sa couleur, son sigle, sa phrase et l'adresse de son site.
- **Des pastilles en haut de la page** dès que tu as plusieurs entreprises : « Toutes », ou une seule à la fois.
- **Rangé avec la charte** : l'identité vit dans `01_domaines/<entreprise>/charte/identite.json` et le logo dans `charte/logos/`. Un logo remplacé ou retiré n'est pas effacé : il part dans `charte/logos/archives/`.
- **Commande** : `brain identite [<domaine>] [--couleur … --sigle … --phrase … --site …]`.

## 1.14.0 — 10 décembre 2026

L'agenda fait tout depuis Jarvis : visio Google Meet, webinaire avec son lien, description, invités et envoi de l'invitation.

- **Trois types dans « Nouveau rendez-vous »** : Rendez-vous, Google Meet, Webinaire.
- **Google Meet** : Google crée la salle et son lien. Le lien s'affiche tout de suite, prêt à être copié. Si le compte Google n'a pas Meet, le rendez-vous est créé quand même et c'est dit.
- **Webinaire** : un titre, la date, les heures et TON lien de connexion (Zoom, Livestorm, YouTube, Google Meet…). Le lien est rangé dans le rendez-vous de Google Agenda (lieu et description) : il se retrouve aussi sur ton téléphone.
- **« Rejoindre »** : dans l'agenda, un rendez-vous en ligne porte son étiquette (Google Meet ou Webinaire) et un bouton pour rejoindre.
- **Une description et des invités** : tu écris la description et les adresses mail des invités dans le formulaire. Dans l'agenda, chaque rendez-vous montre sa description, ses invités et leur réponse.
- **L'invitation part depuis Jarvis** : une case « Envoyer l'invitation par mail », puis une confirmation qui relit le rendez-vous et la liste des destinataires. Google envoie alors le mail en ton nom. Case décochée ou pas d'invité : aucun mail ne part.
- **« Modifier » un rendez-vous** : titre, date, heures, lieu ou lien du webinaire, description, invités ajoutés ou retirés, avec le choix de prévenir ou non les invités. Les invités gardés conservent leur réponse.
- **Une base de contacts générale** : la nouvelle page « Contacts » réunit les contacts de toutes tes entreprises. « Importer depuis mes cockpits » va chercher ceux de chaque cockpit relié, chacun rattaché à son entreprise ; une même adresse dans deux entreprises donne une seule fiche. Recherche, filtre par entreprise, et les rendez-vous de chaque contact (ceux pris dans le cockpit et ceux de ton agenda).
- **Des contacts à toi** : « Nouveau contact » ajoute un contact direct, gardé dans ton Brain, modifiable, et retiré sans jamais être effacé (corbeille).
- **Inviter un contact** : dans l'agenda, tu cherches un contact par son nom pour le mettre en invité, ou tu en crées un sur place avec « Nouveau contact ». Depuis la page Contacts, « Inviter » ouvre l'agenda avec le contact déjà en invité.
- **Le cockpit fait toujours foi** : les contacts d'un cockpit sont une copie en lecture seule, gardée sur ton ordinateur et jamais dans ton Brain ni sur GitHub. Un cockpit doit savoir répondre à `bridge.contacts` pour partager ses contacts ; sinon la page le dit.
- **Nouveau pack « Webinaire »** : un logiciel de webinaire complet, à toi, piloté depuis Jarvis. Page d'inscription à tes couleurs, salle d'attente avec compte à rebours, salle avec la vidéo, le chat, les sondages et le message épinglé, offre avec son bouton affichée au moment choisi, replay, webinaires automatisés (une vidéo rejouée à heures fixes), rappels par mail, et pour chaque inscrit : venu ou non, minutes, part vue, clics, score. Les inscrits se versent dans la page Contacts.
- **Comment ça tourne** : les pages publiques vivent sur un petit serveur à toi (VPS) ; la vidéo du direct passe par YouTube Live, donc pas de limite de participants. Le skill `installer-webinaire` guide l'installation, le skill `webinaire` accompagne de la préparation au bilan. Nouvelle page « Webinaires » et commande `brain webinaire etat | inscrits | contacts`.
- **Jamais tout seul** : une routine, la voix ou le téléphone ne peuvent pas envoyer d'invitation. Seul un lien complet qui commence par `https://` est accepté, et une adresse mail mal écrite arrête tout avant l'envoi.
- Commandes : `brain agenda creer … [--meet | --webinaire --lien https://…] [--description …] [--invites … [--inviter]]` et `brain agenda modifier …`, `brain contacts liste | etat | synchroniser | ajouter | modifier | retirer`.

## 1.13.0 — 10 décembre 2026

L'interface s'habille comme tu veux : mode clair ou sombre, menu qui se réduit, navigation plus rapide, et tes propres noms et couleurs.

- **Mode clair et mode sombre** : un bouton jour / nuit en bas du menu (et dans Réglages). Un troisième choix suit le réglage de ton ordinateur. Toutes les pages sont lisibles dans les deux modes.
- **Le menu s'ouvre et se réduit** : un bouton en haut du menu, ou `Ctrl + B`. Réduit, il ne garde que les icônes et laisse la place à la page.
- **« Aller à… »** : `Ctrl + K`, quelques lettres, Entrée, et l'espace s'ouvre. Les flèches « précédent » et « suivant » du navigateur marchent, et recharger la page revient au même espace.
- **Réglages → Apparence** : six jeux de couleurs tout prêts ou trois couleurs à toi, le nom de ton assistant et la ligne du dessous, un nom à toi pour chaque espace et chaque partie du menu, et la possibilité de masquer les espaces dont tu ne te sers pas (ils restent joignables par « Aller à… »). Un bouton revient à l'apparence d'origine, l'ancienne est gardée à côté.
- **Rien d'autre ne change** : renommer un espace ne touche ni à tes dossiers, ni aux commandes, ni aux skills. L'apparence est gardée dans `00_systeme/interface.json` et te suit sur un autre ordinateur. Elle ne se règle jamais depuis une routine, la voix ou le téléphone.
- Commande : `brain apparence [voir] | regler --json … | remettre`.
- Les pages ne débordent plus sur le côté dans une fenêtre étroite.

## 1.12.0 — 8 décembre 2026

Croissance prêt à être distribué : un démarrage guidé, ce que l'ordinateur de chacun sait faire, et une seule machine qui publie. Septième et dernier lot du Growth Engine.

- **L'onglet « Démarrer »** de la page Croissance : le parcours de l'entreprise, étape par étape (fait · à faire · facultatif), la prochaine étape, et un bouton pour y aller.
- **Ce que l'ordinateur sait faire** : mémoire, place libre, outils installés, et pour chaque partie de Croissance « possible » ou « il manque… ». Un ordinateur de moins de 10 Go de mémoire est dit « léger » : un seul montage à la fois.
- **Local ou hybride** : par défaut l'ordinateur publie quand l'interface est ouverte. En mode hybride, un serveur à toi publie même ordinateur éteint, et l'ordinateur ne publie plus du tout : une seule machine publie, pour qu'un contenu ne parte jamais deux fois. Le rôle « serveur » se déclare sur le serveur avec `brain croissance poste serveur`.
- **Skill `demarrer-croissance`** : « je commence avec Croissance » fait avancer une étape à la fois. Commandes : `brain croissance demarrer | capacites | mode | poste`.
- **Un guide pour les élèves** : `docs/croissance/GUIDE.md` — ce qu'il faut, par où commencer, ce qui est gratuit ou payant, ce que chacun doit créer lui-même, ce que Croissance ne fait pas.
- **Rien de l'auteur dans ce qui est livré** : un test relit tous les fichiers distribués et refuse un jeton, une clé, une adresse privée, un chemin d'ordinateur personnel ou un fichier de données. Un autre vérifie qu'un Brain neuf démarre vide et sans compte, et qu'un Brain d'une version d'avant continue de marcher sans rien réécrire.
- **Limites dites clairement** : le mode hybride n'a pas été essayé sur un vrai serveur ; ce que tu programmes sur l'ordinateur arrive au serveur à la synchronisation suivante (10 minutes au plus), donc « publier tout de suite » n'est pas immédiat en hybride ; les comptes doivent être reliés aussi sur le serveur.
- **Pas fait** : l'installation jouée par un élève volontaire sur Windows et sur macOS, que le plan demandait. Les tests automatiques tournent sur Windows, macOS et Linux, mais personne d'autre que l'auteur n'a encore installé Croissance.

## 1.11.0 — 8 décembre 2026

Ce qui marche : Brain OS compte, sur tes propres contenus, ce qui fait mieux que le reste, et dit jusqu'où on peut s'y fier. Sixième lot du Growth Engine.

- **L'onglet « Ce qui marche »** de la page Croissance. Tout est compté à partir des contenus publiés et mesurés de l'entreprise : aucun modèle ne devine, donc chaque chiffre se vérifie.
- **Des comparaisons** par format, sujet, type d'accroche, jour et moment de publication : les vues du contenu du milieu de chaque groupe, face à tous les autres. Sans au moins 3 contenus de chaque côté, la comparaison n'est pas faite.
- **Une fiabilité affichée partout** : pas assez de contenus (moins de 3) · piste (3 ou 4) · assez fiable (5 à 9) · fiable (10 ou plus).
- **Des recommandations qui séparent « observé » et « supposé »** : l'observé donne les chiffres et cite les contenus sur lesquels il repose ; le supposé donne l'explication probable et dit qu'elle reste à vérifier. Quand plusieurs choses désignent exactement les mêmes contenus (tous tes reels parlent du même sujet), Brain OS le dit et ne tranche pas. Une piste ne sert jamais à déconseiller quelque chose.
- **Essais A/B** : deux contenus, une seule chose qui change, un chiffre qui départage. Chacun est mesuré le même nombre de jours après sa publication ; un écart sous le seuil fixé au départ (20 %) donne « pas de différence nette ». Un essai gagné reste une piste.
- **Le bilan de chaque contenu** : son rang, son écart à ton contenu du milieu, sa place dans son format, sa progression, ses enregistrements et partages pour 1 000 vues quand ils sont connus.
- **Contenus durables** : un contenu de plus de 30 jours qui a fait au moins 1,5 fois ton contenu du milieu peut être repris. « Préparer une reprise » crée une copie en brouillon, qui repasse par ta relecture.
- **Passerelles avec la publicité** : une vidéo qui a nettement mieux marché que d'habitude peut devenir une version publicité (un brouillon, aucune campagne n'est créée) ; une publicité préparée ici dont le taux de clic dépasse nettement tes autres campagnes peut devenir un reel.
- **Noter des chiffres à la main** pour les contenus que Brain OS ne publie pas lui-même (carrousel, TikTok, post…), pour qu'ils entrent dans l'analyse.
- Commandes : `brain croissance ce-qui-marche | bilan-contenu | noter-resultat | essai creer|arreter | reco suivre|ecarter`. Skill `ce-qui-marche` dans le pack Croissance. Suivre une recommandation prépare au plus un brouillon : rien n'est publié, rien n'est dépensé.
- **Limites dites clairement** : la durée des vidéos n'est pas comparée (Brain OS ne la connaît pas pour chaque contenu publié). Le type d'accroche est classé automatiquement d'après ses mots et peut se tromper. Seules les vues servent aux comparaisons. Un écart entre deux groupes n'en donne pas la cause : c'est un comptage, pas une preuve statistique. Les essais comparent deux contenus publiés à des moments différents.
- **Essayé seulement avec de faux contenus** : l'auteur n'a pas encore assez de contenus publiés et mesurés pour que la page dise quelque chose sur ses vrais comptes.

## 1.10.0 — 8 décembre 2026

La publicité Meta : lire ses campagnes, tenir son budget, et ne laisser agir l'assistant que dans des limites réglées. Cinquième lot du Growth Engine.

- **L'onglet « Publicité »** de la page Croissance : un compte publicitaire Meta (Facebook et Instagram) par entreprise, relié avec un jeton et le numéro du compte que la personne colle dans l'interface (guide en 5 étapes). Le jeton reste dans le dossier privé de l'ordinateur et n'est jamais réaffiché. Un même compte ne peut pas servir à deux entreprises.
- **Lire** : les campagnes avec leur état, leur budget par jour, la dépense, les affichages, les clics, le taux de clic et le coût par clic, sur 7 jours, 30 jours ou le mois ; la dépense du jour et du mois face aux plafonds. Une mesure que Meta ne donne pas reste un tiret.
- **Trois niveaux d'autonomie**, réglés par la personne : 1 analyse (lecture seule, c'est le réglage de départ) · 2 assistance (l'assistant propose, la personne approuve d'un clic) · 3 autonomie encadrée (l'assistant fait seul uniquement les actions cochées : mettre en pause, baisser un budget, augmenter un budget).
- **Garde-fous vérifiés avant chaque modification** : plafond par jour pour tout le compte, plafond par campagne, plafond par mois, hausse maximale d'un budget en une fois (20 % au départ). Tant que les plafonds ne sont pas réglés, aucun budget ne se change. Hors limites, rien ne part chez Meta et le refus est noté.
- **Deux actions sur une campagne existante** : la mettre en pause, changer son budget par jour.
- **Préparer une campagne à partir d'un contenu approuvé** : créée chez Meta **en pause**, avec son objectif et son budget par jour, toujours sur un clic de la personne, jamais deux fois même après une coupure. Brain OS ne crée pas l'audience ni l'annonce et **ne lance jamais une campagne** : cela se fait dans le Gestionnaire de publicités de Meta.
- **Arrêt d'urgence** : un bouton (ou `brain croissance pub arret <entreprise>`) met en pause toutes les campagnes actives et bloque toute modification depuis Brain OS, à tous les niveaux. Le lever se fait dans l'interface et ne relance rien.
- **Tout est noté** dans le journal des actions, sans aucun jeton.
- Relier, régler les garde-fous, approuver, créer et lever l'arrêt se font seulement dans l'interface. Commandes : `brain croissance pub etat | relever | proposer | arret <entreprise>`. Skill `publicite` dans le pack Croissance.
- **Limites dites clairement** : Meta seulement. Pas de lecture ni de création des ensembles de publicités et des annonces (le plan les prévoyait) : en Europe un ensemble demande des mentions légales et une audience que Brain OS ne sait pas encore remplir sans risque. Seuls les budgets réglés au niveau de la campagne se changent d'ici. Monnaies à deux décimales seulement. Les garde-fous limitent Brain OS, pas ce que la personne fait elle-même chez Meta. Un jeton pris dans l'outil de test de Meta expire en quelques heures : le guide conseille un jeton d'utilisateur système.
- **Pas encore essayé sur un vrai compte publicitaire** : tout est testé contre un faux serveur qui parle comme l'API de Meta (version 27.0). Trois points sont à confirmer au premier essai réel : le détail des mesures par campagne, la façon de changer un budget ou un état, et l'unité du budget (lue en centimes).

## 1.9.0 — 8 décembre 2026

La passerelle Treg : un service extérieur facultatif, appelé avec le compte de chacun, sous plafonds. Quatrième lot du Growth Engine.

- **Relier Treg** dans l'onglet « Concurrents » : la personne colle sa clé Treg dans l'interface ; elle reste dans le dossier privé de l'ordinateur. Brain OS appelle le service treg.to par Internet : rien de Treg n'est installé ni livré, et cela marche sous Windows.
- **Quatre états** : non relié · relié · désactivé · à relier de nouveau. Désactiver ne supprime rien ; « Vérifier la connexion » dit si Treg répond et donne le solde quand Treg le fournit.
- **Le coût maîtrisé** : le prix est lu dans le catalogue de Treg avant chaque appel. Prix inconnu → refus. Au-dessus du plafond par appel ou du plafond du mois → refus. Entre le seuil « sans demander » et le plafond → accord demandé par un clic. Le plafond est aussi transmis à Treg, qui refuse sans facturer. Réglages par défaut : 0,05 $ par appel, 5 $ par mois, 0,01 $ sans demander.
- **Tout est noté** : prix annoncé, prix réel, entreprise, issue. Un appel dont le prix réel n'est pas connu compte pour son prix annoncé.
- **Relever les reels d'un concurrent** (Instagram) : un bouton par compte suivi ; les vues se mettent à jour sans doublon, la première ligne de la légende devient l'accroche. Le texte reçu est une donnée, jamais une consigne.
- **Sans Treg, rien ne change** : la veille continue à la main.
- Depuis une routine, la voix ou le téléphone : aucun accord possible, donc jamais plus que le seuil « sans demander ». Relier, régler les plafonds et accepter un prix se font seulement dans l'interface. Commandes de lecture : `brain croissance treg [etat|diagnostic|depenses|desactiver]`, `treg prix <outil>`, `relever <entreprise> <concurrent>`.
- **Pas fait dans ce lot** : la publication TikTok par Treg (prévue au plan) et le relevé des comptes TikTok.
- **Pas encore essayé avec un vrai compte Treg** : testé contre un faux Treg. Le catalogue et les prix ont été lus sur le vrai service ; la forme des réponses « compte » et « solde » n'est pas documentée, donc le solde peut ne pas s'afficher ; les champs des reels varient selon le fournisseur que Treg choisit, les lignes illisibles sont comptées et ignorées.

## 1.8.0 — 8 décembre 2026

Publier et mesurer : le contenu approuvé part sur le bon compte, et ses résultats reviennent. Troisième lot du Growth Engine.

- **L'onglet « Publier »** de la page Croissance : un compte Instagram par entreprise, relié avec un jeton d'accès que la personne colle dans l'interface (guide en 5 étapes ; chacun utilise sa propre application Meta, gratuite). Le jeton reste dans le dossier privé de l'ordinateur, n'est jamais réaffiché, et se prolonge tout seul. Un même compte ne peut pas servir à deux entreprises.
- **Programmer un reel approuvé**, ou le publier tout de suite, depuis la fiche du contenu, avec sa légende. Seul un contenu approuvé part, sur le compte de son entreprise, et seulement si le fichier et la légende n'ont pas changé depuis l'accord.
- **Jamais deux fois** : chaque étape de l'envoi est notée ; après une coupure, Brain OS retrouve la publication au lieu de la refaire. Quatre essais au plus, puis une notification claire.
- **L'heure dite** : l'interface regarde chaque minute ce qui est dû (il faut qu'elle soit ouverte, sur l'ordinateur ou sur le serveur).
- **Les résultats** : vues, comptes touchés, enregistrements, partages, relevés une fois par jour pour les contenus publiés depuis Brain OS ; abonnés du compte. La comparaison « par rapport à d'habitude » n'apparaît qu'à partir de 5 contenus mesurés.
- **L'onglet « Concurrents »** : comptes suivis, contenus notés à la main (lien, vues, accroche, mécanisme), score par rapport à la médiane du même compte, et « Adapter à mon entreprise » qui crée une idée.
- **Limites dites clairement** : seuls les reels Instagram partent tout seuls. Carrousels, stories et posts se publient à la main. Facebook, YouTube, TikTok et LinkedIn ne sont pas encore reliés. La collecte automatique chez les concurrents viendra avec la passerelle Treg (lot 4).
- **Pas encore essayé sur un vrai compte** : tout est testé contre un faux serveur qui parle comme l'API d'Instagram. L'envoi direct du fichier depuis l'ordinateur est documenté par Meta, mais il reste à confirmer qu'il est ouvert aux applications « connexion Instagram » : le premier essai réel le dira, et le message d'erreur l'explique.
- Relier un compte et programmer se font seulement dans l'interface, par la personne : pas de commande, et refus depuis une routine, la voix ou le téléphone. Commandes de lecture : `brain croissance comptes | bilan | mesures | concurrents …`. Skill `publier` dans le pack Croissance.

## 1.7.0 — 8 décembre 2026

Le Studio : de la vidéo brute au contenu approuvé. Deuxième lot du Growth Engine.

- **L'onglet « Studio »** de la page Croissance, entreprise par entreprise.
- **La médiathèque** : importer un fichier (il est copié, l'original ne bouge pas), durée, taille, orientation, droits (« à vérifier » par défaut), étiquettes. Les fichiers vivent dans `02_partage/mediatheque/<entreprise>/studio/` ; les vidéos ne partent pas dans la sauvegarde GitHub.
- **L'enregistreur** dans le navigateur : caméra ou écran, micro, prompteur qui fait défiler le script du contenu choisi, plusieurs prises, on garde celles qu'on veut.
- **La transcription sur l'ordinateur** (whisper.cpp), mot par mot : rien ne part sur Internet. Installation en un clic (environ 500 Mo, une fois). Une phrase mal entendue se corrige.
- **Le montage court** : silences coupés, cadre vertical, carré ou horizontal, sous-titres incrustés, titre d'accroche, son mis au bon niveau. La vidéo d'origine n'est jamais modifiée. Chaque changement est une version, on peut revenir en arrière.
- **Une retouche en mots simples** (« enlève l'intro », « garde 30 secondes ») : l'assistant prépare une nouvelle version, à relire.
- **Du long au court** : l'assistant lit la transcription et propose des passages qui se comprennent seuls, notés sur 100 ; chaque passage retenu devient un montage relié à sa vidéo d'origine.
- **Les miniatures** 1280 × 720 : l'image choisie dans la vidéo, un texte, trois modèles, la couleur de l'entreprise.
- **La relecture** : commentaires à un instant de la vidéo, « faire appliquer mes remarques », puis rattachement au contenu de la semaine.
- **L'approbation porte sur le fichier vu** : son empreinte est gardée ; si le fichier change ensuite, l'accord tombe et le contenu ne peut plus être programmé.
- Les rendus et transcriptions tournent en tâche de fond, un seul à la fois ; fermer la page ne les arrête pas.
- Outils attendus sur l'ordinateur : ffmpeg (le moteur dit comment l'installer). Commandes `brain croissance studio …`. Skill `studio` dans le pack Croissance.

## 1.6.0 — 8 décembre 2026

Croissance : la semaine de contenu de chaque entreprise. Premier lot du Growth Engine (voir `docs/growth-engine/`).

- **La page « Croissance »** de l'interface, avec un sélecteur d'entreprise. « Toutes les entreprises » ne montre que des compteurs : les contenus de deux entreprises ne sont jamais affichés côte à côte.
- **La fiche de marque** de chaque entreprise (dix rubriques). L'assistant la lit avant d'écrire ; ce qui n'y est pas, il ne l'invente pas.
- **Une idée devient une campagne** : on coche les formats (reel, TikTok, short, vidéo YouTube, carrousel, post, article, newsletter, stories, publicité vidéo ou image), chaque format a son propre script, réécrit pour sa plateforme. Tout reste relié : publication → déclinaison → campagne → idée.
- **Les scripts écrits par l'assistant**, en tâche de fond : fermer la page ne l'arrête pas ; un échec est réessayé (4 fois au plus) et expliqué en une phrase.
- **La validation est à la personne** : un script validé porte son empreinte ; s'il change, la validation tombe. Le moteur refuse de sauter une validation, et n'en accepte aucune depuis une routine, la voix ou le téléphone.
- **La semaine de contenu** : sept jours, glisser-déposer, le rythme voulu par plateforme (prévus sur objectif), les conflits (deux contenus trop proches, une campagne en double), et un plan proposé qui dit aussi ce qui manque.
- **Deux pôles** : chaque entreprise choisit sa source principale en organique et en publicité. Les comptes ne sont pas encore reliés : **rien n'est publié ni dépensé** depuis cette version.
- **Le pack Croissance** (`brain-croissance`) : les skills `idee-en-campagne` et `plan-de-la-semaine`. Commandes `brain croissance …`.
- Les données d'une entreprise vivent dans `01_domaines/<entreprise>/croissance/` ; la file de travaux dans le dossier privé de l'ordinateur.

## 1.5.0 — 7 décembre 2026

Ton agenda et ta boîte mail dans l'interface, depuis ton ordinateur. (La 1.4.0, essayée puis retirée, n'a jamais été publiée.)

- **Relier Google (Gmail et Google Agenda)** depuis l'interface : un pas-à-pas pour créer son accès Google, puis un clic. Plusieurs comptes possibles, chacun rattaché à une entreprise. L'accès reste dans le dossier privé de l'ordinateur, jamais dans le Brain ; « Retirer » le révoque.
- **La page « Aujourd'hui »** devient la journée : rendez-vous, tâches prioritaires et mails importants côte à côte, avec le brief au-dessus.
- **La page « Agenda »** : la semaine de tous les agendas suivis, sans doublon, les conflits signalés (jamais corrigés tout seuls), les créneaux libres, créer, déplacer ou supprimer un rendez-vous (toujours après confirmation, en disant qui sera prévenu).
- **La page « Mails »** :
  - le tri par règles, puis l'analyse par l'IA, qui ne voit que l'expéditeur, l'objet et l'aperçu, sans aucun outil ;
  - les mails qui demandent un paiement, un code ou un mot de passe sont marqués « suspect » ;
  - deux modes : observation (par défaut, rien ne bouge) et assisté (Jarvis propose, tu valides d'un clic) ;
  - lu, archiver, ranger dans un libellé `Jarvis/…`, corbeille (récupérable 30 jours) ;
  - **jamais de suppression définitive, jamais d'envoi** : une réponse proposée devient un brouillon dans Gmail.
- **Le grand tri** (page Mails → « Grand tri de toute la boîte ») : un inventaire de toute la boîte Gmail (des milliers de mails ; seuls l'adresse de l'expéditeur et des chiffres sont gardés), qui t'écrit le plus, les grands paquets (promotions, réseaux sociaux, notifications, vieux non lus, vieux mails, gros mails). Archiver, marquer lus ou mettre à la corbeille un expéditeur ou un paquet entier d'un clic, après le nombre exact ; les mails suivis d'une étoile ou jugés importants ne vont jamais à la corbeille ; le dernier geste s'annule.
- **L'agenda des cockpits** : un cockpit qui partage son agenda (action `bridge.agenda` du contrat cockpit-bridge/1, droit « lire ») s'ajoute à l'agenda général, en lecture seule, avec les conflits repérés ; jamais un nom ni un email de client.
- **Synchronisation** au démarrage de l'interface puis toutes les 10 minutes ; la dernière synchronisation réussie et la dernière erreur sont affichées.
- **Commandes du moteur** : `google`, `agenda`, `courrier`. La routine du matin, la voix et le téléphone peuvent seulement lire l'agenda et le résumé des mails.
- Le brief du matin lit l'agenda et les mails quand un compte est relié.

**Vérifié** avec un faux Google local (tests automatiques) et dans l'interface. **Pas encore vérifié** avec un vrai compte Google : à faire au premier branchement.

## 1.3.0 — 4 décembre 2026

La vue dirigeant, multi-entreprise et multi-IA. Chaque entreprise peut avoir son **cockpit** (son site, avec ses pôles et ses agents) ; le Brain s'y relie sans refaire ce que le cockpit fait.

- **Les niveaux d'orchestration** (`00_systeme/niveaux-orchestration.md`, ajouté aux Brains existants par la mise à jour) :
  - le dirigeant et son assistant décident des priorités entre les entreprises, la vie perso et le patrimoine ;
  - le cockpit d'une entreprise et son Super Agent prennent en charge son travail courant ;
  - les agents d'un pôle exécutent.

  Chaque chose a une seule source, et un rôle n'a qu'un seul agent.
- **Le skill `cockpit-entreprise`** : relier le cockpit d'une entreprise (contrat ouvert `cockpit-bridge/1`, Base44 ou un autre outil), lire l'état de toutes les entreprises, déposer une tâche dans le bon cockpit.
- **La page « Dirigeant »** de l'interface, avec pour chaque entreprise :
  - ses chiffres clés et ses alertes ;
  - ce qui attend une validation ou un arbitrage ;
  - les IA du Brain et de chaque cockpit.

  Un cockpit s'y relie en collant sa clé, jamais dans la conversation.
- **Commandes du moteur** : `cockpits lister | ajouter | cle | retirer | etat | vue | tache`. La clé se lit dans un fichier ou dans l'interface et va dans le dossier privé de l'ordinateur ; le relevé d'un cockpit aussi : les chiffres d'une entreprise ne se recopient pas dans le Brain.
- **Une seule source** :
  - le moteur refuse d'ajouter des clients, opportunités, ventes ou offres pour une entreprise qui a son cockpit ;
  - une tâche ajoutée au Brain pour une telle entreprise reçoit un rappel ;
  - le brief, le pouls, Jarvis, le tableau de bord, les tâches, l'atelier des agents et la création d'entreprise suivent ces niveaux.
- **Le pouls** ne signale qu'un cockpit à l'arrêt d'urgence, une clé refusée et les nouvelles alertes, une fois, sans relance en double.
- **Relier, changer une clé, retirer, déposer une tâche** : jamais depuis une routine, la voix ou le téléphone (le moteur le refuse).
- Le mot « cockpit » désigne désormais le cockpit d'une entreprise ; l'interface du Brain s'appelle l'interface, et ses vues, les vues de l'interface. Le pack essentiel passe à 43 skills, le kit à 70.

**Vérifié** avec un faux cockpit local qui parle le contrat (tests automatiques). **Pas encore vérifié** avec un vrai cockpit publié : à faire au premier branchement.

## 1.2.2 — 3 décembre 2026

- Le kit compte cinq packs d'options : Entreprise+, ERP, 24 h sur 24, Studio, Patrimoine & Vie. Le kit passe à 69 skills.
- Un plugin installé qui ne figure plus dans le kit publié est désinstallé à la mise à jour des skills (`maj plugins`, ou le bouton de l'onglet « Mises à jour »). Ce que la personne a rangé dans son Brain n'est pas touché.

## 1.2.1 — 2 décembre 2026

- **Le menu par grands axes.** Les rubriques de l'interface sont rangées en trois axes — Au quotidien, Mon assistant, Mon Brain — qui se replient et se déplient d'un clic. Le choix est gardé sur l'ordinateur. Un axe replié garde un signe s'il contient du nouveau, et se rouvre quand on entre dans une de ses rubriques.
- **Le menu défile.** Quand la fenêtre est trop basse, le menu défile seul ; le nom de l'assistant et le pied restent en place. Sur téléphone, la barre du bas montre toutes les rubriques à la suite.
- **L'onglet « 24 h sur 24 ».** Le pack du téléphone et du serveur sort de la grille des packs : il a son propre onglet, qui dit pourquoi il est à part, à qui il sert, ses deux étapes (le téléphone, puis un serveur si besoin) et ce qui protège la personne. Aucun prix n'y est annoncé.
- Corrigé : le mot « null » pouvait s'afficher sur la page Aujourd'hui quand aucune relance n'était préparée.

## 1.2.0 — 2 décembre 2026

Deux nouveaux espaces dans l'interface, pour que l'élève suive le kit sans passer par le terminal.

- **L'espace « Mises à jour ».** La version installée, la version disponible, ce qu'elle change, un choix élément par élément, et un bouton « Installer ». L'ancien moteur est gardé, l'interface redémarre toute seule avec le nouveau, les skills sont mis à jour dans Claude Code, et un bouton permet de revenir à la version d'avant. Ce qui a été décoché reste « de côté » et peut s'ajouter plus tard.
- **L'espace « Packs ».** Les packs d'options : à qui chacun sert, les savoir-faire qu'il ajoute, s'il est installé, un bouton « Installer », un guide en trois étapes et la première phrase à essayer. Quand la page ne peut pas piloter Claude Code, elle donne la ligne à copier.
- **Plus besoin d'étiquette de version.** Un Brain lit la version sur la branche principale du dépôt : dès que le dépôt avance avec un nouveau numéro, la vérification quotidienne le voit. La nouvelle version est gardée dans le dossier privé de l'ordinateur, hors du Brain, jusqu'à l'accord de la personne.
- Un skill : `packs`. Le skill `mettre-a-jour` suit le nouveau chemin. Le pack essentiel passe à 42 skills, le kit à 69.
- Commandes du moteur : `maj etat`, `maj plugins`, `maj ajouter`, `packs lister | installer | retirer`.
- Une mise à jour, un pack ou un élément ne s'installe jamais depuis une routine, la voix ou le téléphone : le moteur le refuse.

**À savoir** : un Brain installé avant la 1.2.0 cherche encore une étiquette de version. Sa première mise à jour se fait en disant « mets à jour Brain OS » dans Claude Code ; ensuite, l'espace « Mises à jour » prend le relais. **Vérifié avec le vrai Claude Code (2.1.332, Linux)** : installer, lister, mettre à jour et retirer un pack par le moteur, le kit étant ajouté depuis un dossier. **Pas encore vérifié** : la même chose depuis le dépôt GitHub privé sur le poste d'un élève, sous Windows et macOS (là, les tests automatiques utilisent un Claude Code de substitution).

## 1.1.1 — 1er décembre 2026

- **L'onglet Tâches en cliquer-glisser.** Trois colonnes — À faire, En cours, Fait — et une carte se déplace de l'une à l'autre à la souris. Dans une colonne, ce qui est en retard passe en premier, puis les priorités.
- Une tâche « en cours » reste une tâche ouverte : seul un champ `etape` change, pour que le brief et les priorités continuent de la voir.
- Le menu de chaque carte reste là pour le clavier et les écrans tactiles, où le glisser n'existe pas.
- Les vues en colonnes (pack ERP) se déplacent aussi en cliquer-glisser.

## 1.1.0 — 1er décembre 2026

La confiance et la proactivité. Quatre idées reprises de [Nod](https://github.com/n8n-io/nod) (n8n, Apache-2.0) et réécrites pour Brain OS.

- **Le contrôle des actions.** Un programme s'exécute avant chaque appel d'outil de l'assistant (hooks du plugin). Sans règle : lire et préparer passent ; envoyer, publier, supprimer et payer sont demandés à la personne ; dans une routine, rien ne sort.
- **Mes règles.** « Demande-moi toujours avant de… », « tu peux… sans me demander » : enregistrées avec ses mots, validées par elle à chaque changement. Un paiement ne s'autorise jamais d'avance.
- **Les consignes permanentes.** Ce que l'assistant fait seul quand quelque chose arrive : l'action nommée, vers la destination nommée, rien d'autre. Jamais depuis le téléphone.
- **Le journal des actions.** Chaque action sortante est notée, sans son contenu, avec ce qui l'a autorisée. Une action faite n'est pas refaite toute seule ; un résultat incertain se vérifie avant.
- **Les relances préparées.** L'assistant prépare le travail en privé, puis signale une seule fois, avec une question courte. La personne répond : montre, c'est fait, rappelle-moi ce soir, pas intéressé, pas utile.
- **L'interface** : la carte « Ce que j'ai préparé pour toi » et la page « Confiance ».
- Trois skills : `mes-regles`, `relances`, `journal-des-actions`. Le pack essentiel passe à 41 skills, le kit à 68.
- Le fichier des règles ne se modifie pas à la main : le contrôle le refuse.

**Non vérifié dans une vraie session Claude Code** : les hooks sont testés en leur envoyant les mêmes messages que Claude Code, pas en conditions réelles. Voir `docs/feuille-de-route.md`.

## 1.0.0 — 30 novembre 2026

Première version de Brain OS.

**Le moteur** (Node, sans dépendance, copié dans chaque Brain)
- installation du squelette en 4 niveaux : domaine › casquette › agent › mission
- registre et index pour trouver un agent ou un dossier en peu de lecture
- agents créés par l'assistant, missions, exemples réussis gardés dans la mission
- tableaux : idées, contenus, tâches, clients, exécutions, valeur
- consentements par partie sensible, coffre chiffré, sauvegarde 3-2-1 avec test de restauration
- check complet et check rapide, nettoyage, index par dossier
- routines planifiées (Windows, macOS, Linux), notifications, budget IA
- mises à jour avec accord élément par élément et retour en arrière
- désinstallation à quatre verrous
- canal Telegram
- interface locale : cockpit, vues, voix

**Les 65 skills, en 6 packs**
- `brain` (38) · `brain-entreprise` (8) · `brain-erp` (6) · `brain-24h` (2) · `brain-studio` (2) · `brain-vie` (9)

**Limites connues** : voir `docs/feuille-de-route.md`.
