# L'architecture de Brain OS

## Deux choses distinctes

| | Où | Qui le modifie |
| --- | --- | --- |
| **Le kit** (ce dépôt) : les skills et le moteur | installé par Claude Code, comme un logiciel | l'auteur, par les mises à jour |
| **Le Brain** : le dossier de la personne | `Documents/Brain OS` sur son ordinateur | la personne et son assistant |

Une mise à jour ne remplace que le moteur (`00_systeme/moteur/`). Le reste du Brain appartient à la personne.

## Les quatre niveaux

```
domaine  ›  casquette  ›  agent  ›  mission
```

- **Domaine** : une entreprise, la vie perso, ou les finances et le patrimoine. `01_domaines/entreprise-<nom>/`
- **Casquette** : un rôle durable (marketing, ventes, finances). Elle porte les méthodes, pas les faits. `casquettes/<id>/role.md`
- **Agent** : un exécutant créé par l'assistant à la demande, rangé sous sa casquette. `casquettes/<id>/agents/<nom>/`
- **Mission** : un travail daté confié à un agent. `agents/<nom>/missions/<date-titre>/`

Et à côté :
- **Département** : ce qui est *vrai* dans l'entreprise (offres, clients, chiffres). Les casquettes y lisent leurs faits. `departements/<id>/`
- **Projet** : ce qui a un début et une fin. `projets/<nom>/`

## Le dossier d'un agent

```
agents/veilleur/
├── agent.md        son rôle, ses limites, ses outils, son format de sortie
├── contexte.md     ce qu'il doit lire avant de travailler
├── memoire.md      ce qu'il apprend
├── exemples.md     la liste de ses exemples réussis (10 au plus)
└── missions/
    └── 2026-12-01-veille-concurrents/
        ├── mission.md           la demande, le résultat attendu
        ├── travail/             ce qu'il produit
        └── exemple-reussi.md    créé quand la personne dit « garde ça en exemple »
```

L'exemple vit **dans la mission** : il montre la demande et le résultat qui a plu, ensemble. `.claude/agents/<nom>.md` est un simple renvoi vers ce dossier, pour que Claude Code puisse lancer l'agent.

## Trouver sans tout lire

- `05_registre/` : un annuaire généré par le moteur (`domaines.md`, `casquettes.md`, `agents.md`, `skills.md`, `outils.md`). L'assistant y lit une ligne par agent — son rôle, ses déclencheurs, son chemin — avant d'ouvrir quoi que ce soit.
- `_index.md` dans chaque dossier : à quoi il sert, ce qu'on y met, ce qu'on n'y met pas.
- `00_systeme/routage.md` : « telle demande → telle casquette ».

## Le squelette complet

```
Mon Brain/
├── AGENTS.md  CLAUDE.md          le mode d'emploi lu par l'assistant à chaque session
├── .claude/settings.json         ce que l'assistant n'a pas le droit de lire (clés, secrets)
├── 00_systeme/
│   ├── brain.json                réglages (prénom, assistant, budget, consentements)
│   ├── orchestrateur.md  routage.md  conventions.md  personnalite.md
│   ├── moi/                      le profil du dirigeant
│   │   ├── identite · vision · objectifs · competences · gouts · problematiques · memoire
│   │   ├── ma-voix/              son écriture (corrigée ou gardée telle quelle), sa voix off 🔐
│   │   ├── consentements.md
│   │   └── introspection/ 🔐     ikigai, valeurs, croyances, blocages, check-up
│   ├── routines/                 une routine = un fichier
│   ├── outils/                   les outils connectés, et le pas-à-pas de ce qui reste à faire à la main
│   └── moteur/                   le moteur (remplacé par les mises à jour)
├── 01_domaines/
│   ├── entreprise-<nom>/         domaine.md, memoire.md, decisions.md, ecosysteme.md, charte/,
│   │                             departements/, casquettes/, projets/
│   ├── vie-perso/ 🔐
│   └── finances-patrimoine/ 🔐
├── 02_partage/
│   ├── donnees/                  les tableaux (.jsonl) : idees, contenus, taches, clients…
│   ├── vues/                     les vues de l'interface
│   ├── reseau/                   personnes et organisations
│   ├── connaissances/            méthodes, notes, apprentissage
│   ├── mediatheque/              images, vidéos, sons, documents, par entreprise et par dossier (fichiers hors de git)
│   ├── applis/                   le registre des applis
│   └── ecosysteme/               la vue d'ensemble de toutes les entreprises
├── 03_skills/                    les savoir-faire propres à la personne
├── 04_espace-de-travail/         boite-de-reception/, journal/, brief.md, notifications.md
├── 05_registre/                  l'annuaire généré
├── archives/                     rien n'est supprimé : tout s'archive
└── sauvegardes/sensibles.coffre  les parties 🔐, chiffrées
```

🔐 = partie sensible : créée seulement avec l'accord de la personne, jamais envoyée en clair.

## Les tableaux

Un tableau est un fichier `02_partage/donnees/<nom>.jsonl` : une ligne JSON par élément. C'est lisible, ça se sauvegarde bien, et ça ne demande aucun logiciel.

| Tableau | Sert à |
| --- | --- |
| `idees` | toutes les idées, rattachées à une entreprise et un projet. Une idée qui revient n'est pas recopiée : son `signal` monte. |
| `contenus` | la banque d'idées de contenu (organique et publicité) |
| `taches` | la liste unique des choses à faire |
| `executions` | chaque passage d'une routine, avec son coût |
| `valeur` | le temps et l'argent gagnés, quand c'est mesuré |
| `clients`, `opportunites`, `ventes`… | pack ERP |

## Le moteur

Node 20+, aucune dépendance. Il fait tout ce qui doit être exact et répétable ; les skills disent à l'assistant quand l'appeler.

```
node 00_systeme/moteur/brain.mjs aide
```

| Famille | Commandes |
| --- | --- |
| Créer | `installer`, `domaine creer`, `casquette creer`, `projet creer`, `agent creer`, `mission creer`, `exemple garder` |
| Ranger | `registre`, `index`, `donnees ajouter/lister/modifier/retirer`, `journal session`, `outils regler` |
| Protéger | `consentement`, `coffre cle/sceller/ouvrir`, `sauvegarde creer/tester/restaurer`, `secrets`, `synchroniser` |
| Vérifier | `check`, `diagnostic`, `budget`, `valeur` |
| Automatiser | `routines lister/lancer/tic/planifier/creer/regler`, `notifier`, `telegram …` |
| Faire évoluer | `maj verifier/etat/nouveautes/appliquer/ajouter/plugins/revenir/reporter`, `packs lister/installer/retirer`, `desinstaller …` |
| Faire confiance | `regles lister/ajouter/retirer/lecture/tester`, `consignes …`, `actions lister/verifier`, `relances preparer/lister/repondre/pause`, `garde` |
| Voir | `interface` |

### Les routines

Une seule tâche planifiée par l'ordinateur (toutes les 15 minutes) lance `routines tic`, qui regarde quelles routines sont dues. Une routine est un fichier de `00_systeme/routines/` :

```
quand: chaque-jour 07:30 | toutes-les 30min 08:00-20:00 | chaque-semaine lundi 08:00 |
       chaque-mois 1 09:00 | chaque-trimestre 1 09:00 | chaque-annee 01-02 09:00 | a-la-demande
```

Une routine `moteur:` lance une commande du moteur, sans IA (sauvegarde, check rapide). Les autres lancent l'assistant avec des droits limités (`reglages/routine.json`) et un plafond de dépense. Une routine manquée (ordinateur éteint) est rattrapée une fois au démarrage.

### Le contrôle des actions (version 1.1)

Le plugin `brain` embarque des hooks (`plugins/brain/hooks/hooks.json`). Avant chaque appel d'outil, Claude Code lance `brain garde` et lui passe l'outil et ses arguments. Le moteur :

1. regarde si l'on est dans un Brain (sinon il ne fait rien) ;
2. reconnaît le genre d'action au nom de l'outil : `lire`, `brouillon`, `modifier`, `envoyer`, `publier`, `payer`, `supprimer` ;
3. lit `00_systeme/regles.json` (les règles, les consignes permanentes, les outils que les routines peuvent lire) ;
4. répond : laisser faire, demander à la personne, ou refuser ;
5. note l'action dans `04_espace-de-travail/actions.jsonl`, sans son contenu. Après l'appel, un second hook note si elle est partie.

| Contexte | Lire | Brouillon | Modifier | Envoyer, publier, supprimer | Payer |
| --- | --- | --- | --- | --- | --- |
| La personne est là | passe | passe | fonctionnement habituel de Claude Code | **demandé**, sauf règle « sans demander » qui nomme l'outil et la destination | **toujours demandé** |
| Une routine | seulement les outils ouverts aux routines | refusé | refusé | refusé, sauf **consigne permanente** qui nomme l'action et la destination | **jamais** |
| La voix, le téléphone | le Brain seulement | refusé | refusé | refusé | jamais |

Une règle « toujours demander » l'emporte sur tout le reste. Une même action déjà faite dans les 24 heures n'est pas refaite sans la personne ; si son résultat est inconnu, elle est marquée « incertaine » et doit être vérifiée.

### Les relances préparées (version 1.1)

Le tableau `relances` tient une ligne par **affaire**, repérée par une clé stable. Le pouls (une routine avec IA) prépare le travail et l'enregistre (`relances preparer`). Le battement des routines (`tic`, sans IA) signale chaque affaire **une fois**, hors des heures calmes, puis les rappels demandés. Seule la personne peut la fermer, l'écarter ou la reporter ; une affaire écartée ne revient que si quelque chose change vraiment. Les brouillons sont dans `04_espace-de-travail/preparations/`.

### L'interface

`brain interface` ouvre une page sur `127.0.0.1` : le brief, les priorités, les idées, les tâches, les vues, l'équipe, les routines, les outils, la confiance, les packs, le pack 24 h sur 24 (à part : téléphone et serveur), les mises à jour et la voix. Le menu range ces rubriques en trois axes repliables. Depuis cette page, l'assistant lit le Brain et range une idée ou une tâche — rien d'autre (`reglages/voix.json`).

`brain demarrage installer` la fait démarrer toute seule à l'ouverture de session (tâche planifiée sous Windows, agent de lancement sous macOS, `~/.config/autostart` sous Linux). `brain demarrage lancer` est le point d'entrée unique : si une interface tourne déjà, il lui demande de rouvrir sa page (jeton local du dossier privé, sans accès aux données) ; sinon il devient l'interface. Le code d'accès n'est jamais écrit sur le disque (`lib/demarrage.mjs`).

### Les mises à jour et les packs (version 1.2)

- **Repérer.** `maj verifier` interroge la branche principale du dépôt (`git ls-remote`). Si elle a avancé, le moteur en garde une copie dans le dossier privé de l'ordinateur (`~/.brain-os/kit`, hors du Brain) et y lit `VERSION` et `nouveautes.json`. Aucune étiquette n'est nécessaire. Rien n'est installé à cette étape.
- **Installer.** `maj appliquer` archive l'ancien moteur dans `archives/moteur/`, remplace `00_systeme/moteur/` par celui du kit, ajoute les éléments choisis sans écraser un fichier de la personne. `maj plugins` met à jour les plugins de Claude Code (`claude plugin update`). Ce qui est décoché reste de côté (`maj ajouter`).
- **Dans l'interface**, l'onglet « Mises à jour » enchaîne ces étapes ; après l'installation, le serveur libère son port et relance l'interface avec le nouveau moteur, sur le même port et avec le même code d'accès : la page ouverte revient d'elle-même.
- **Les packs.** `packs.json` (fabriqué par `scripts/catalogue.mjs` à partir des skills) décrit chaque pack. `packs installer` appelle `claude plugin install` ; si la commande `claude` n'est pas accessible, l'interface et le skill donnent la ligne à copier. L'état installé se lit dans `installed_plugins.json` de Claude Code.
- **Jamais sans la personne** : `maj appliquer`, `maj plugins`, `maj ajouter`, `packs installer` et `packs retirer` refusent de tourner depuis une routine, la voix ou le téléphone.

### Les cockpits d'entreprise (version 1.3)

Un cockpit = une entreprise = un nom de domaine. C'est le site de l'entreprise, avec ses pôles, ses processus et ses agents, construit avec n'importe quel outil qui parle le contrat ouvert `cockpit-bridge/1` (le premier est construit avec Base44). Il fait foi pour son entreprise.

| Où | Quoi |
| --- | --- |
| `00_systeme/cockpits.json` (dans le Brain) | quelle entreprise a quel cockpit, et l'adresse de son pont. Rien de secret. |
| `~/.brain-os/cockpits/cles.json` (hors du Brain) | la clé de chaque cockpit, lisible par le seul compte de la personne |
| `~/.brain-os/cockpits/releve-<id>.json` (hors du Brain) | le dernier relevé de son état : les chiffres d'une entreprise ne se recopient pas dans le Brain |

- `cockpits etat` lit `bridge.etat` de chaque cockpit (brief, pouls, page « Dirigeant ») et repère les alertes nouvelles depuis le dernier relevé.
- `cockpits tache` appelle `bridge.tache`.
- `cockpits vue` assemble la vue dirigeant sans appel réseau.
- Le **serveur de webinaire** (pack Webinaire, `moteur/webinaire/`) est un programme à part, sans dépendance, posé sur le VPS de la personne : pages publiques (inscription, salle, replay) et régie sous `/api/admin/`, protégée par une clé dont le serveur ne garde que l'empreinte. Ses données (webinaires, inscrits, chat) restent sur le VPS, dans `~/.brain-os/webinaire-serveur/`. Jarvis le pilote par `lib/webinaires.mjs` ; l'adresse et la clé sont dans `~/.brain-os/webinaire.json`, hors du Brain. La vidéo est un direct YouTube affiché dans la salle. Mettre en ligne, démarrer, montrer l'offre refusent de tourner depuis une routine, la voix ou le téléphone.
- `contacts synchroniser` lit `bridge.contacts` (droit « lire », réponse `{ contacts: { items: [{ id, name ou first_name + last_name, email, phone, company, status, tags, created_at }], next_cursor } }`, appelée avec `limit` et `cursor`) et garde une **copie en lecture seule** dans `~/.brain-os/cockpits/contacts-<id>.json`, hors du Brain. Le cockpit fait foi : rien n'y est renvoyé. Les contacts ajoutés à la main vivent dans le Brain, tableau `contacts`. Chaque contact peut porter `accord` (`abonne`, `desabonne`, `plainte`, `rebond`, `aucun`) et `peut_recevoir` (vrai ou faux) : le Brain les garde tels quels, par entreprise, et ne déduit rien quand ils manquent. Chaque passage compare la nouvelle copie à l'ancienne (nouveaux, retirés, accords perdus ou retrouvés) ; ce qui n'a pas encore été dit attend dans `a_signaler`, que la routine sans IA `contacts-des-cockpits` (`contacts synchroniser --routine`) transforme en un message sans nom ni adresse. Un échec garde la copie et note `erreur` pour la page Contacts. Un rendez-vous de `bridge.agenda` peut porter `contact: { name, email }` : il est alors relié à la fiche du client.
- Relier, changer une clé, retirer et déposer une tâche refusent de tourner depuis une routine, la voix ou le téléphone.

Les niveaux d'orchestration (`00_systeme/niveaux-orchestration.md`) :

```
Niveau 1 · Dirigeant    Jarvis (le Brain)          priorités entre entreprises, vie, patrimoine
Niveau 2 · Entreprise   le cockpit + Super Agent   missions qui traversent les pôles d'UNE entreprise
Niveau 3 · Exécution    agents de pôle / du Brain  une tâche précise
```

Jarvis lit l'état d'un cockpit et y dépose des tâches ; il ne pilote pas ses agents. Le moteur refuse les tableaux `clients`, `opportunites`, `ventes` et `produits` d'une entreprise reliée.

## Les liens entre skills

- La **fin de session** (`journal`) nourrit les tâches, les idées, la mémoire et la rétrospective.
- Les **idées** ressortent quand la personne ouvre le projet concerné, et dans le brief du lundi.
- Le **check** signale ; le **nettoyage** range ; le **registre** se régénère après chaque création.
- Un travail qui plaît devient un **exemple réussi** de l'agent, qui le relit avant sa prochaine mission.
- La **charte** d'une entreprise sert à tout ce qui se voit : visuels, vidéos, vues, interface.
- Chaque routine passe par le **garde-budget**, et chaque alerte par les heures calmes.
