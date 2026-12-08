# Growth Engine — plan par lots

Chaque lot se livre seul, avec ses tests, et sert sans attendre le suivant. On ne passe au lot suivant que si ses critères sont atteints. Aucun délai promis.

## Lot 0 — Audit et architecture (ce dossier)

Livré : `ARCHITECTURE`, `DATABASE`, `INTEGRATIONS`, `SECURITY`, `ROADMAP`, `ACCEPTANCE-TESTS`.
Validation : l'auteur approuve les écarts avec le PRD (fichiers au lieu de PostgreSQL, un Brain = un tenant) et l'ordre des lots.

## Lot 1 — Le socle : marque, idées, campagnes, semaine

Ce que la personne peut faire à la fin : choisir une entreprise, remplir sa fiche de marque, transformer une idée du tableau `idees` en campagne, choisir les formats, obtenir les scripts écrits dans sa voix, les valider, et voir sa **semaine de contenu** par entreprise (y compris les entreprises pontées par un cockpit).

| Ticket | Contenu |
| --- | --- |
| 1.1 | `lib/croissance/entreprises.mjs` : fiche de marque, réglages (plateformes, rythme 3 à 5 vidéos par semaine et par plateforme, source principale de chaque pôle), lecture de la charte |
| 1.2 | `campagnes.mjs` : idée → campagne → déclinaisons, statuts et transitions gardées, traçabilité |
| 1.3 | `semaine.mjs` : calendrier (semaine, mois, liste, kanban), déplacer, dupliquer, décliner, conflits (trop rapprochées, doublons) ; proposition de plan de la semaine |
| 1.4 | `travaux.mjs` : file et ouvrier (utilisés ici pour l'écriture des scripts par l'assistant) |
| 1.5 | validations (`validations.jsonl`), journal par la garde |
| 1.6 | Interface : page **Croissance** — sélecteur d'entreprise, Vue d'ensemble, Semaine, Idées → campagne, fiche de marque |
| 1.7 | Commandes `brain croissance …`, skills `plan-de-la-semaine` et `idee-en-campagne`, routine hebdomadaire (désactivée par défaut) |
| 1.8 | Tests : isolation de deux entreprises, traçabilité, transitions, conflits, reprise d'un travail |

Critères : AC-01 à AC-05, AC-08, AC-15, AC-17, AC-18 (pour ce périmètre). Parcours A et B joués de bout en bout dans l'interface.

## Lot 2 — Le Studio

**Livré en 1.7.0** (tickets 2.1 à 2.9). Restes notés : calques libres dans les miniatures (trois modèles pour l'instant), recadrage vertical centré (pas encore de suivi du visage), passerelle vers `video-agent-skills` limitée à la détection et au renvoi vers ses skills.

Importer, transcrire, monter un court, découper un long en clips, faire une miniature, relire et valider.

| Ticket | Contenu |
| --- | --- |
| 2.1 | Médiathèque indexée (durée, orientation, date, entreprise, droits, étiquettes) |
| 2.2 | Contrat `MoteurMedia` + implémentation ffmpeg ; détection de l'outillage et pas-à-pas d'installation |
| 2.3 | Transcription whisper.cpp (installation guidée, modèle léger par défaut) |
| 2.4 | `montage.json` : silences, coupes, recadrage vertical, sous-titres incrustés, titre d'accroche, normalisation du son ; consigne en langage naturel → nouvelle version |
| 2.5 | Du long au court : sujets, passages autonomes, score, accroches, clips reliés à leur source |
| 2.6 | Enregistreur dans le navigateur : caméra, micro, écran, prompteur, prises multiples |
| 2.7 | Miniatures : image extraite, texte, calques, modèles de marque, variantes, export 1280×720 |
| 2.8 | Revue : lecteur, commentaires horodatés, versions, validation avec empreinte |
| 2.9 | Passerelle vers l'atelier `video-agent-skills` quand il est installé |

Critères : AC-06, AC-07, AC-08 ; parcours C. Test de rendu réel sur une courte vidéo de synthèse.

## Lot 3 — Organique

**Livré en partie en 1.8.0** : 3.1 (contrat de connecteur, comptes par entreprise), 3.2 pour **Instagram seulement et les reels seulement**, la publication programmée sans doublon, les mesures et « Mes concurrents » en saisie à la main. **Pas faits** : Facebook, YouTube (3.3), TikTok, LinkedIn ; images et carrousels Instagram (ils demandent une adresse publique) ; collecte automatique chez les concurrents (lot 4, Treg). **À confirmer sur un vrai compte** : l'envoi direct du fichier (`upload_type=resumable`) pour une application « connexion Instagram ». Aucune publication réelle n'a encore été faite.

| Ticket | Contenu |
| --- | --- |
| 3.1 | Contrat `Connecteur` + capacités ; gestion des comptes par entreprise |
| 3.2 | Instagram et Facebook (direct) : connexion, publication, mesures |
| 3.3 | YouTube (réutilise la connexion Google) : envoi, programmation, mesures |
| 3.4 | Publication programmée par l'ouvrier, idempotente, avec reprises et alertes |
| 3.5 | **Mes concurrents** : liste par entreprise, collecte, score d'écart à la médiane (avec ancienneté et taille d'échantillon), analyse, « Adapter à mon entreprise » → idée |
| 3.6 | Tableau de bord organique ; bilan après publication |
| 3.7 | TikTok et LinkedIn |

Critères : AC-09, AC-10, AC-11 ; parcours D. Les tests automatiques utilisent de faux serveurs de plateformes ; un essai réel est fait à la main par l'auteur sur son compte, avec son accord, avant de dire « opérationnel ».

## Lot 4 — La passerelle Treg

**Livré en partie en 1.9.0** : connexion par clé (appel direct du service, sans le programme `treg`), quatre états, diagnostic, prix avant appel, plafonds, accord, journal des dépenses, désactivation, mode dégradé, relevé des reels Instagram d'un concurrent. **Pas faits** : publication TikTok par Treg, relevé TikTok, découverte libre du catalogue (un seul outil est branché). **Jamais essayé avec un vrai compte Treg.**

Connexion, état, catalogue, prix avant appel, plafonds, journal, désactivation, mode dégradé. Branchement de la veille et de la publication TikTok dessus.
Critères : AC-12, AC-13.

## Lot 5 — Publicité

**Livré en partie en 1.10.0** : connexion Meta Ads par jeton, lecture des campagnes et de leurs mesures, tableau de bord, garde-fous de budget, trois niveaux d'autonomie, pause et budget d'une campagne, campagne créée en pause à partir d'un contenu approuvé, arrêt d'urgence. **Pas faits** : lecture et création des ensembles de publicités et des annonces (donc pas de campagne complète ni de lancement depuis Brain OS), budgets réglés par ensemble, monnaies sans centimes. **Jamais essayé sur un vrai compte publicitaire** : testé contre un faux Meta Ads.

Connexion Meta Ads, lecture (campagnes, ensembles, annonces, mesures), tableau de bord, garde-fous de budget, préparation d'une campagne à partir d'un contenu, exécution selon le niveau d'autonomie, arrêt d'urgence.
Critères : AC-14, AC-15 ; parcours E. Jamais de compte publicitaire réel dans les tests automatiques.

## Lot 6 — Intelligence

**Livré en partie en 1.11.0** : comparaisons par format, sujet, type d'accroche, jour et moment, avec fiabilité et contenus cités ; recommandations « observé / supposé » ; essais A/B ; bilan de chaque contenu ; contenus durables à reprendre ; passerelles organique → publicité et retour (des brouillons) ; chiffres notés à la main. **Pas faits** : comparaison par durée, analyse du texte des accroches par un modèle, comparaisons sur un autre chiffre que les vues, reprogrammation automatique (une reprise est un brouillon à relire). **Essayé seulement avec de faux contenus.**

Ce qui marche pour chaque marque (accroches, sujets, formats, durées), avec un niveau de fiabilité ; essais A/B ; bilan de chaque contenu ; contenus durables à reprogrammer ; passerelles organique → publicité et retour.
Critères : chaque recommandation cite ses données et distingue « observé » de « supposé ».

## Lot 7 — Distribution aux élèves

**Livré en partie en 1.12.0** : pack `brain-croissance` complet (7 skills), démarrage guidé (onglet « Démarrer », skill `demarrer-croissance`), détection des capacités de l'ordinateur, modes local et hybride avec une seule machine qui publie, guide de l'élève, tests de distribution (AC-16, Brain neuf, Brain d'une version d'avant). **Pas faits** : l'installation jouée par un élève volontaire sur Windows et macOS ; l'essai du mode hybride sur un vrai serveur ; les agents par pôle créés à l'installation (les skills en tiennent lieu).

Pack `brain-croissance` (skills versionnés), commande d'installation guidée, détection des capacités de l'ordinateur, modes local et hybride, documentation, entrée dans `nouveautes.json`.
Critères : AC-16 ; installation jouée sur Windows et macOS par un élève volontaire.

## Dépendances entre lots

```
0 → 1 → 2 → 3 → 6
        │    ├→ 4
        │    └→ 5 → 6
        └────────────→ 7 (une première version du pack sort dès la fin du lot 1)
```

## Ce qui n'est pas prévu dans cette version

Brain OS en service hébergé pour plusieurs clients sur un même serveur ; les équipes et rôles humains ; Pinterest et X ; la réponse automatique aux commentaires ; la génération de vidéos par IA.
