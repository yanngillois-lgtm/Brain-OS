# Growth Engine — audit et architecture

Sprint 0 du PRD « Jarvis Growth Engine ». Ce document dit ce qui existe, ce qu'on réutilise, et comment le Growth Engine s'y branche. Rien n'est codé à ce stade.

Nom dans le produit : **Croissance** (page de l'interface) et pack **`brain-croissance`**. « Growth Engine » reste le nom du projet.

## 1. Audit de l'existant

### Ce qu'est Brain OS aujourd'hui (version 1.5.0)

| Sujet | Ce qui existe | Conséquence pour le Growth Engine |
| --- | --- | --- |
| Langage | Node 20+, **aucune dépendance**, modules `.mjs` | on garde : pas de `npm install` chez l'élève |
| Moteur | `plugins/brain/moteur/brain.mjs` (392 lignes) + 19 modules dans `lib/` | on ajoute `lib/croissance/` |
| Interface | serveur HTTP local `interface/serveur.mjs` (127.0.0.1:4173, code d'accès dans l'en-tête `x-brain-code`), page unique `public/app.js` en JS pur, 16 pages | on ajoute une page « Croissance » et ses sous-onglets |
| Données | tableaux `.jsonl` dans `02_partage/donnees/` (`idees`, `contenus`, `taches`, `executions`, `valeur`), une ligne JSON par élément, champ `domaine` | on réutilise `idees` et `contenus` comme source ; pas de PostgreSQL |
| Entreprises | un dossier par entreprise : `01_domaines/entreprise-<nom>/` avec `departements/`, `casquettes/`, `projets/`, `charte/` | l'entreprise du PRD = le **domaine**. Déjà multi-entreprises |
| Utilisateurs | un Brain = une personne, sur son ordinateur (et son serveur si elle en loue un) | le « tenant » du PRD = **le Brain**. Deux élèves n'ont aucun stockage commun |
| Secrets | dossier privé `~/.brain-os/` hors du Brain et hors des sauvegardes ; l'assistant n'a pas le droit de le lire ; contrôle `brain secrets` avant chaque synchronisation | les jetons des réseaux et de Meta y vont, par entreprise |
| Connexion à un service | `lib/google.mjs` : OAuth PKCE sur une adresse locale, la personne crée son propre « client » Google, jetons dans le dossier privé, reprises sur quota | même modèle pour Meta, YouTube, TikTok, LinkedIn |
| Contrôle des actions | `lib/garde.mjs` : sept niveaux (`lire`, `brouillon`, `modifier`, `envoyer`, `publier`, `payer`, `supprimer`), règles, consignes permanentes, journal `actions.jsonl` | publier et dépenser passent par la garde, sans exception |
| Tâches de fond | `lib/routines.mjs` : routines planifiées (cron, launchd, Planificateur Windows), `lancerClaude` pour confier un travail à l'assistant, plafond de dépense, `executions.jsonl` | la veille, la collecte des mesures et le plan de la semaine sont des routines |
| Cockpits | `lib/cockpits.mjs`, contrat `cockpit-bridge/1` (un cockpit branché : yann-assistant-web.fr) | la vue « par entreprise pontée » lit la liste des cockpits ; le contrat pourra exposer les contenus publiés |
| Vues | `02_partage/vues/*.json` : tableau, kanban, calendrier, cartes | la Semaine de contenu réutilise ces rendus |
| Vidéo | skill `studio-video` (script, découpage, sous-titres avec ffmpeg) et `mediatheque` dans le pack `brain-studio` | point de départ du Studio |
| Distribution | six plugins Claude Code, `packs.json`, mises à jour avec retour arrière, `nouveautes.json` | le Growth Engine est un septième pack |
| Tests | `tests/*.test.mjs` (27 tests), joués sur Linux, macOS, Windows | chaque lot ajoute les siens |
| Serveur 24 h/24 | pack `brain-24h` (VPS, Telegram) | sert aux publications programmées ordinateur éteint |

### Ce qui est déjà sur l'ordinateur de l'auteur, hors Brain OS

Les skills de `Melvynx/video-agent-skills` sont installés dans `~/.claude/skills` (`studio-setup`, `studio-script`, `insta-audit`, `outliers`, `short-editing`, `clips`, `broll`, `steal`, `codex-images`, `vox`, `publish`, `short-translate`, `editing`). `ffmpeg`, `ffprobe` et `yt-dlp` sont installés ; `whisper.cpp` ne l'est pas encore. Les élèves, eux, n'ont rien de tout cela par défaut.

### Ce qui manque

Pas de modèle « campagne / déclinaison / publication », pas de calendrier éditorial, pas de fiche de marque structurée, pas de connecteur social ni publicitaire, pas de file de travaux longs, pas de moteur de montage dans le moteur, pas de mesure de performance.

## 2. Les écarts assumés avec le PRD

Le PRD recommande PostgreSQL, Redis, un stockage S3, n8n et une API multi-utilisateurs. Il dit aussi : « ne pas imposer une deuxième infrastructure si Brain OS possède déjà des équivalents fiables ». On applique cette seconde règle.

| Le PRD demande | On fait | Pourquoi |
| --- | --- | --- |
| PostgreSQL multi-tenant | fichiers `.jsonl` par entreprise, dans le Brain de la personne | un élève installe Brain OS sans serveur ni Docker ; l'isolation entre élèves est physique (un Brain par personne) |
| Redis + workers | une file de travaux en fichiers et un **ouvrier** (processus Node séparé) | survit à la fermeture de l'interface, sans rien installer |
| Stockage S3 | la médiathèque du Brain (`02_partage/mediatheque/`), lourds fichiers hors sauvegarde Git | déjà en place ; un stockage distant devient une option du mode serveur |
| n8n | les routines et l'assistant (`lancerClaude`) | déjà en place |
| API `/api/v1/...` avec comptes | routes locales `/api/croissance/...` derrière le code d'accès | il n'y a qu'un utilisateur par Brain |
| Rôles et « memberships » | un seul rôle : le dirigeant. Les droits portent sur les **agents** (qui peut publier, qui peut dépenser) | pas d'équipe dans un Brain aujourd'hui |

Si un jour Brain OS devient un service hébergé pour plusieurs clients sur un même serveur, le modèle de données (section DATABASE) porte déjà `domaine` partout et se transpose en tables SQL. Ce n'est pas l'objet de cette version.

## 3. L'architecture cible

```
Interface (navigateur, 127.0.0.1)
  page Croissance : Vue d'ensemble · Semaine · Idées · Studio · Concurrents
                    Organique · Publicité · Intelligence · Réglages
        │  routes /api/croissance/*  (code d'accès, validation des entrées)
        ▼
Moteur — lib/croissance/
  entreprises.mjs   fiche de marque, objectifs, rythme, garde-fous de budget
  campagnes.mjs     idée → campagne → déclinaisons → publications (traçabilité)
  semaine.mjs       calendrier, statuts, conflits, plan de la semaine
  travaux.mjs       file de travaux longs + ouvrier (reprises, clé d'idempotence)
  medias/           contrat MoteurMedia + implémentations (ffmpeg, whisper, atelier)
  veille.mjs        concurrents, contenus repérés, score d'écart à la médiane
  connecteurs/      un fichier par plateforme, capacités déclarées
  passerelle.mjs    Treg et autres outils externes : prix, plafond, journal
  publicite.mjs     Meta Ads : lecture, préparation, exécution sous garde-fous
  intelligence.mjs  bilans, comparaisons, recommandations
        │
        ├── Brain (fichiers) : 01_domaines/<entreprise>/croissance/…  02_partage/donnees/…
        ├── Dossier privé ~/.brain-os/croissance/<entreprise>/ : jetons, file de travaux
        └── Assistant (Claude Code) : skills du pack brain-croissance, agents par pôle
```

### Les deux pôles

- **Organique** (source principale configurable, Instagram par défaut) et **Publicité** (source principale configurable, Meta Ads par défaut) ont chacun leurs fichiers, leurs agents, leurs droits et leur page.
- Ils ne se lisent pas l'un l'autre. Seul **Intelligence** lit les deux, en lecture seule, et écrit des recommandations que chaque pôle choisit de suivre.

### Les agents

Ce sont des agents Brain OS ordinaires (dossier `agents/<nom>/` sous une casquette), créés à l'installation du pack. Deux casquettes par entreprise : `community-manager` (organique) et `media-buyer` (publicité), plus `studio` et `intelligence`. Chaque agent a sa liste d'outils autorisés ; la garde refuse le reste. Un agent de veille ne peut pas publier ; un agent d'analyse publicitaire ne peut pas toucher aux budgets.

### Les travaux longs

Transcrire, monter, découper, collecter : jamais dans la requête web. L'interface dépose un travail dans la file ; l'ouvrier le prend, écrit son avancement, réessaie avec un délai croissant (au plus 4 fois), puis le range en « échec » avec la raison lisible. Sur un ordinateur à peu de mémoire, un seul rendu à la fois.

### Le moteur média

Un contrat unique (`inspecter`, `transcrire`, `creerProjet`, `rendre`, `etat`, `annuler`), plusieurs implémentations :

1. **ffmpeg** (base, obligatoire pour le Studio) : inspecter, couper, assembler, recadrer en vertical, incruster les sous-titres, normaliser le son, extraire une image.
2. **whisper.cpp** (optionnel, proposé à l'installation) : transcription locale, gratuite.
3. **L'atelier vidéo** (optionnel) : si les skills `video-agent-skills` sont installés, l'assistant peut leur confier un montage « stylé ». Brain OS ne copie pas leur code.

Un montage est un **projet** (`montage.json` : sources, transcription, segments gardés, sous-titres, habillage, réglages d'export, versions), pas seulement un MP4. Une consigne en langage naturel modifie le projet, puis on rend à nouveau.

### Les connecteurs

Chaque connecteur déclare ce qu'il sait réellement faire **pour ce compte, maintenant** (`peutLireProfil`, `peutLireMesures`, `peutPublierVideo`, `peutProgrammer`, `peutGererPubs`…), calculé à partir des droits accordés. L'interface n'affiche un bouton que si la capacité est vraie ; sinon elle affiche « À connecter » avec la marche à suivre. Aucun chiffre n'est affiché s'il ne vient pas de la plateforme.

## 4. Les trois modes

| Mode | Où tourne quoi | Ce qui marche |
| --- | --- | --- |
| Local | tout sur l'ordinateur | tout, tant que l'ordinateur est allumé à l'heure d'une publication |
| Hybride | interface et montage sur l'ordinateur, routines et publications sur le serveur (`brain-24h`) | publications et veille 24 h/24 |
| Serveur | tout sur le serveur | pour plus tard ; le montage demande un serveur plus gros |

## 5. Composants réutilisés, sans les réécrire

`donnees.mjs` (tableaux), `garde.mjs` (accords et journal), `routines.mjs` (planification, assistant), `google.mjs` (modèle de connexion ; il servira tel quel à YouTube), `cockpits.mjs` (liste des entreprises pontées), `coffre.mjs` (contrôle des secrets), le rendu des vues (kanban, calendrier), la feuille de style, `studio-video` et `mediatheque`, le mécanisme de packs et de mises à jour.

## 6. Dépendances à installer

| Outil | Obligatoire ? | Pour quoi | Licence |
| --- | --- | --- | --- |
| Node 20+ | déjà requis | tout | MIT |
| ffmpeg / ffprobe | pour le Studio | montage | LGPL ou GPL selon la version ; on l'appelle, on ne le redistribue pas |
| whisper.cpp + un modèle | optionnel | transcription locale | MIT |
| yt-dlp | optionnel | lire une vidéo publique donnée par la personne | Unlicense |
| Treg | optionnel | veille sociale, publication multi-réseaux | service tiers, voir INTEGRATIONS |

Aucun paquet npm n'entre dans le moteur.
