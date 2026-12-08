# Growth Engine — intégrations, licences et risques

État au 2026-12-07. Les faits sur les dépôts ont été vérifiés dans leur code et leur fichier LICENSE. Les règles des plateformes (Meta, TikTok, YouTube) sont notées « à vérifier au branchement » : elles changent, et on les relira dans la documentation officielle au moment de coder chaque connecteur.

## 1. Les dépôts de référence

| Dépôt | Licence vérifiée | Ce que c'est vraiment | Décision |
| --- | --- | --- | --- |
| `Melvynx/video-agent-skills` | MIT | 16 skills Claude Code + un moteur de rendu (canvas dans Chrome piloté par `playwright-core`, WebCodecs, ffmpeg ; whisper.cpp pour les sous-titres). Un fichier `spec.js` par vidéo, un dossier `video-agent/` par projet. Publication et veille passent par Treg | **S'appuyer dessus comme atelier optionnel** : Brain OS sait l'installer et lui confier un montage. On ne recopie pas son moteur dans le nôtre (il a des dépendances npm, le nôtre n'en a pas). Reprise d'idées libre ; si on copie un fichier, on garde la notice MIT |
| `superdesigndev/treg` | Apache 2.0 **avec clauses ajoutées** : interdit d'héberger le logiciel ou de l'intégrer comme composant d'un produit vendu sans accord écrit | Registre d'outils + passerelle qui garde les clés côté serveur ; CLI ; MCP `/mcp/` (complet) et `/mcp/v2/` (catalogue seul, sans génération) | **Appeler le service treg.to** avec le compte de chaque élève (permis par leur README). **Ne pas embarquer** leur code ni leurs skills dans un pack vendu |
| `WhiteTowerAI/cut-as-code` | MIT | 10 skills, pile Python (faster-whisper, HyperFrames), éditeur web, timeline canonique `timeline.json` | **S'inspirer du format de timeline** (plages source et programme, vitesse, raison de la coupe, révisions). Ne pas reprendre les « recettes » d'animation : licences tierces mélangées |
| `roammgmt/postiz` | — | copie figée et en retard ; l'officiel est `gitroomhq/postiz-app`, **AGPL-3.0** | **Connecteur optionnel par son API HTTP** (`/public/v1` : posts programmés, envoi de fichiers, mesures). Ne jamais embarquer ni modifier son code. L'auto-hébergement demande Docker, Postgres, Redis, Temporal : trop lourd pour un élève, donc réservé à ceux qui ont déjà un Postiz |
| Remotion | gratuite jusqu'à 3 salariés, interdit de vendre un dérivé | — | **Écarté** du produit distribué |
| whisper.cpp | MIT | transcription locale | **Retenu**, installé chez l'élève |
| ffmpeg | LGPL ou GPL selon la version | — | **Appelé**, installé par l'élève, jamais redistribué |

Ce que la vidéo de vente d'« Editing IA Pro » montre en plus du dépôt gratuit (un enregistreur avec prompteur, un studio de revue, un outil de miniatures) n'est pas dans le code ouvert : on le construit nous-mêmes.

## 2. Les plateformes : ce qui est réellement possible

Principe : chaque élève crée **sa propre application développeur** chez la plateforme, comme il crée déjà son « client » Google pour l'agenda. Une application en mode développement fonctionne pour les comptes de son propriétaire sans validation. C'est ce qui rend le produit installable sans que l'auteur porte la responsabilité des comptes des élèves.

| Plateforme | Lire ses mesures | Publier | Programmer | Limites connues (à vérifier au branchement) |
| --- | --- | --- | --- | --- |
| **Instagram** (API Graph de Meta, compte professionnel) | oui | reels, images, carrousels | par nous : on garde le fichier et on publie à l'heure | la vidéo doit être joignable par Meta (adresse publique ou envoi par morceaux) ; quota de publications par jour |
| **Facebook** (page) | oui | oui | oui, côté Meta | — |
| **YouTube** (API Data, même connexion Google que l'agenda) | oui | oui | oui (`publishAt`) | tant que le projet Google n'est pas audité, les vidéos envoyées par API peuvent rester **privées** ; quota journalier faible (quelques envois par jour) |
| **TikTok** (Content Posting API) | partiel | oui | non | sans audit de l'application, les publications restent **privées** |
| **LinkedIn** | limité | oui (profil) ; page = accès « Marketing » à demander | par nous | accès aux mesures restreint |
| **Meta Ads** (Marketing API) | campagnes, ensembles, annonces, mesures | créer, modifier, mettre en pause, budgets | — | accès standard suffisant pour son propre compte publicitaire ; hiérarchie campagne › ensemble › création › annonce à respecter |
| **Concurrents** (comptes publics) | via Treg (≈ 0,001 $ la page de reels, prix annoncé avant) ou la liste saisie à la main | — | — | pas d'API officielle pour lire les reels d'un tiers : on ne passe que par un fournisseur qui en répond, ou par ce que la personne colle |

Trois chemins de publication, derrière un même contrat `Publieur`, choisis par plateforme dans les réglages :

1. **direct** (application de l'élève) — Instagram, Facebook, YouTube, Meta Ads en priorité ;
2. **Treg** — pour TikTok et pour ceux qui ne veulent pas créer d'application ; Treg ne programme pas Instagram ni TikTok, donc c'est notre ouvrier qui déclenche à l'heure ;
3. **Postiz** — pour ceux qui en ont déjà un.

La programmation « par nous » demande que l'ouvrier tourne à l'heure dite : ordinateur allumé, ou serveur (`brain-24h`). L'interface le dit clairement avant de programmer.

Le serveur MCP `meta-unified` configuré sur le poste de l'auteur ne se connecte pas aujourd'hui (« Connection closed ») : on ne s'appuie pas dessus.

## 3. Treg, la passerelle

- Connexion : `treg login` chez l'élève ; le moteur appelle le CLI ou l'API avec l'en-tête `X-Treg-Token`, jeton dans le dossier privé.
- Découverte : le moteur interroge le catalogue (`treg catalog`) au lieu d'une liste codée en dur ; il met le résultat en cache une journée.
- Prix : lu dans le catalogue avant l'appel ; plafond passé à Treg (`X-Treg-Route-Max-Cost`) **et** vérifié chez nous ; une réponse 402 (solde insuffisant) devient un message clair.
- États affichés : non installé · non connecté · connecté (solde) · désactivé. Désactiver ne supprime rien.
- Mode dégradé : sans Treg, la veille marche à partir de liens collés par la personne et de ses propres mesures.
- MCP : `/mcp/` pour l'assistant dans Claude Code ; l'interface passe par notre propre service, jamais par le plugin Claude.

## 4. L'assistant et les modèles

Les scripts, analyses et plans sont écrits par l'assistant de la personne (Claude Code, via `lancerClaude`), avec son abonnement : pas de clé d'API à saisir. La génération d'images (miniatures) passe par l'outil que la personne a connecté (Codex, Canva, Gamma…) ou reste manuelle ; aucun fournisseur n'est imposé.

## 5. Risques

| Risque | Gravité | Parade |
| --- | --- | --- |
| Audits TikTok et YouTube : publications bloquées en privé | forte | capacités déclarées par compte ; chemin Treg ; export « prêt à poster » en dernier recours, annoncé comme tel |
| Créer une application Meta est intimidant pour un élève | forte | pas-à-pas illustré dans le skill d'installation, vérification automatique des droits obtenus |
| Les règles des plateformes changent | moyenne | un fichier par connecteur, version d'API épinglée, test de santé quotidien, message « à reconnecter » |
| Licence Treg : pas de redistribution dans un produit vendu | moyenne | on appelle le service, on ne livre aucun fichier de Treg ; à confirmer par écrit auprès d'eux si le pack est vendu avec Treg mis en avant |
| Une dépense publicitaire non voulue | forte | campagnes créées en pause, plafonds vérifiés dans le moteur, arrêt d'urgence, autonomie niveau 1 par défaut |
| Copie d'un contenu concurrent | moyenne | on garde le mécanisme, pas le texte ; contrôle de ressemblance ; vidéos sources effacées après analyse |
| Montage lourd sur un petit ordinateur (8 Go) | moyenne | un rendu à la fois, modèle de transcription léger par défaut, avancement visible |
| Montage par ffmpeg seul moins « stylé » que l'atelier de référence | moyenne | modèles d'habillage simples aux couleurs de la charte ; l'atelier optionnel pour aller plus loin |
| Ampleur du projet | forte | lots livrables un par un ; chaque lot sert seul |
| Attribution des ventes à un contenu | moyenne | on ne montre une conversion que si une source de suivi la donne (lien marqué, cockpit, Meta) ; sinon « non mesuré » |

## État réel au 8 décembre 2026 (version 1.8.0)

- **Instagram, connexion Instagram** (`graph.instagram.com`, v27.0) : écrit et testé contre un faux serveur. Jeton généré par la personne dans sa propre application Meta, collé dans l'interface, gardé dans `~/.brain-os/croissance/comptes/`, prolongé tout seul après 7 jours. Reels seulement, envoyés depuis le fichier local. **Jamais encore essayé sur un vrai compte.**
- Point à lever au premier essai réel : Meta documente l'envoi direct du fichier (`rupload.facebook.com`), mais une page le réserve aux applications « connexion Facebook ». Si Meta refuse, il faudra soit une adresse publique temporaire pour la vidéo, soit passer par Treg.
- Tous les autres réseaux : rien d'écrit. L'interface les affiche « Pas encore ».

## Treg : état réel au 8 décembre 2026 (version 1.9.0)

- Appel direct de `https://treg.to` avec l'en-tête `X-Treg-Token` (pas de CLI : son installeur est un script `sh`, Windows n'est pas documenté). Remplace l'état « non installé » prévu plus haut par « à relier de nouveau ».
- Lu sur le vrai service (sans compte) : `GET /catalog/endpoints/{id}` → `endpoint.cost.usd`, `cost.type`, `cost.varies`, `endpoint.method`. Lu dans leur documentation : `/call/{id}`, `X-Treg-Route-Max-Cost`, `X-Treg-Cost-Micro`, 402 `insufficient_balance` / `route_max_cost`, un refus ne facture rien.
- Non documenté, donc lu avec prudence : la forme de `/auth/me` et de `/billing` (on y cherche `balance_micro`), et les champs des reels (`shortcode|code`, `views|plays|play_count`, `createdUtc|taken_at`).
- Licence : leur README autorise l'appel de l'API hébergée depuis un produit tiers. Aucun fichier de Treg n'est livré.
- Outil branché : `treg.instagram.user.reels` (environ 0,0009 $ l'appel, jusqu'à 0,008 $ selon le fournisseur, relevé le 8 décembre 2026).

## Meta Ads : état réel au 8 décembre 2026 (version 1.10.0)

- Appel direct de `https://graph.facebook.com/v27.0`, jeton dans l'en-tête `Authorization: Bearer`, jamais dans l'adresse. Aucune bibliothèque de Meta n'est livrée.
- La personne colle un jeton et le numéro de son compte publicitaire. Autorisations : `ads_read` pour lire, `ads_management` pour agir. L'accès standard suffit pour son propre compte. Pas de renouvellement automatique : il demanderait le secret de l'application, que Brain OS ne garde pas. Le guide conseille un jeton d'utilisateur système (longue durée).
- Lu dans la documentation de Meta : les champs du compte (`name`, `currency`, `account_status`, `min_daily_budget`), la liste des campagnes, les mesures par `date_preset`, la création d'une campagne (`special_ad_categories` obligatoire, `status`, objectifs `OUTCOME_*`), les codes d'erreur 190, 200, 17, 613, 80000, 80004.
- Supposé, à confirmer au premier essai réel : le paramètre `level=campaign` des mesures, la modification d'une campagne par `POST` sur son identifiant (`status`, `daily_budget`), et l'unité de `daily_budget` (lue en centimes, monnaies à deux décimales seulement).
- Écritures limitées exprès à trois : mettre en pause, changer le budget par jour d'une campagne, créer une campagne en pause. Pas d'ensemble de publicités : en Europe il exige le bénéficiaire et le payeur (DSA) et une audience.
- Création sans doublon : un repère `[pu-xxxx]` est mis dans le nom de la campagne ; après une coupure, Brain OS la cherche avant de recréer.
