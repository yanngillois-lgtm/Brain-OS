---
name: studio-video
description: Prépare et monte des vidéos courtes — script, découpage, sous-titres, montage simple avec les médias de la médiathèque — et range le résultat par entreprise et par projet. À utiliser pour « fais un réel sur… », « monte cette vidéo », « ajoute les sous-titres », « découpe ce live en extraits ».
---

# Le studio vidéo

Travail dans `01_domaines/<domaine>/projets/<projet>/videos/<date-titre>/` (ou `departements/contenu/videos/` hors projet). Les fichiers finis vont dans la médiathèque (skill `mediatheque`).

## 1. Le brief, en quatre questions

Pour quelle entreprise et quelle offre · le format (réel vertical 9:16, vidéo YouTube 16:9, story) et la durée · le message en une phrase · ce qu'elle a déjà (une voix off, des images, un live à découper). Si l'idée vient de la banque de contenus, reprends sa ligne (`contenus`) et passe son statut à `en-production`.

## 2. Le script

Écris `script.md` : l'accroche (les 2 premières secondes), le déroulé plan par plan, la phrase de fin. Dans **sa** façon de parler (`00_systeme/moi/ma-voix/`). Un plan = une ligne : ce qu'on voit, ce qu'on entend, le texte à l'écran, la durée. Fais valider le script avant de monter.

## 3. Les matières

- **Ses images et vidéos** : cherche d'abord dans la médiathèque.
- **Sa voix** : elle enregistre la voix off elle-même. Tu ne fabriques pas une voix qui imite la sienne sans son consentement « voix off » (skill `consentements`), et jamais celle de quelqu'un d'autre.
- **Images générées** : avec l'outil qu'elle a connecté ; garde le prompt dans le catalogue.
- **Musique** : seulement une musique dont elle a les droits (bibliothèque de la plateforme, licence achetée). Pas de titre du commerce.

## 4. Le montage

Avec ce qui est installé (`05_registre/outils.md`) :
- **ffmpeg** pour couper, assembler, recadrer en vertical, incruster des sous-titres, normaliser le son ;
- **un outil de montage piloté par code** (Remotion, par exemple) pour des titres animés aux couleurs de la charte ;
- **un outil en ligne connecté** (Canva, CapCut) si elle préfère finir à la main.
Rien n'est installé : propose de l'installer avec `connecter-outil`, ou donne-lui le découpage prêt à monter dans son outil habituel.

Les couleurs, les polices et le logo viennent de la charte du domaine (`charte/`).

## 5. Les sous-titres

Transcris la voix (outil local si possible), corrige les noms propres et les mots de son métier, coupe en lignes courtes (2 lignes au plus, lisibles sur téléphone). Garde le fichier `.srt` à côté de la vidéo.

## 6. Découper un long format

Un live ou un podcast : à partir de la transcription, propose 5 extraits qui tiennent seuls (une idée, une accroche, une fin), avec leurs minutages. Elle choisit, tu découpes.

## 7. Vérifier et ranger

Regarde la vidéo exportée avant de la lui montrer (image, son, sous-titres synchronisés, marges de sécurité pour les textes). Range le fichier final dans la médiathèque, mets la ligne de `contenus` à `pret`, et garde le script et les réglages dans le dossier de travail : la prochaine vidéo du même style ira plus vite. Si elle aime le résultat, propose de le garder en exemple pour l'agent qui l'a produit.

## Règles

- **Tu ne publies pas** : elle poste elle-même, ou valide l'envoi vers l'outil de publication.
- Pas de visage ni de voix d'une personne réelle sans son accord ; pas de personnage, de musique ou d'extrait protégés.
- Une vidéo générée par IA qui pourrait passer pour réelle est signalée comme telle.
- Les fichiers de travail lourds se nettoient à la fin (avec son accord) : on garde le final, le script et les sources utiles.
