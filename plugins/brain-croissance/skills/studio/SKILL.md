---
name: studio
description: Le Studio de Croissance — importe une vidéo, la transcrit sur l'ordinateur, monte un court (silences coupés, cadre vertical, sous-titres, titre d'accroche), découpe une longue vidéo en passages, fabrique des miniatures, et rattache le résultat à un contenu de la semaine. À utiliser pour « monte cette vidéo », « fais des shorts de cette vidéo », « transcris cette vidéo », « fais-moi une miniature », « enlève l'intro de ce montage ».
---

# Le Studio

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Tout se passe pour UNE entreprise : `<entreprise>` est son dossier (`entreprise-…`). La personne peut tout faire aussi dans l'interface, page Croissance → Studio (c'est là qu'elle regarde les vidéos et s'enregistre).

## Avant

`brain croissance studio outils` dit ce qui est prêt.

- **ffmpeg manque** : donne la commande d'installation indiquée, rien d'autre.
- **La transcription manque** : explique que c'est un téléchargement d'environ 500 Mo, une seule fois, gratuit, et que rien ne part ensuite sur Internet. Avec son accord : `brain croissance studio installer-transcription`.

## Importer et transcrire

1. `brain croissance studio importer <entreprise> "<chemin du fichier>" [--nom "…"]` : le fichier est **copié** dans le Studio, l'original ne bouge pas. Un fichier importé est « droits à vérifier » : demande-lui si la vidéo est à elle et si on y reconnaît quelqu'un.
2. `brain croissance studio transcrire <entreprise> <md-…>` (long sur une grande vidéo : compte à peu près la durée de la vidéo).

## Monter un court

- Toute la vidéo : `brain croissance studio montage <entreprise> <md-…> [--cadre vertical|carre|horizontal] [--accroche "…"]`.
- Un passage : ajoute `--de 12 --a 48` (en secondes).
- Les silences sont coupés tout seuls ; les sous-titres sont mis si la vidéo est transcrite.
- Une retouche demandée en mots simples (« enlève l'intro », « plus court », « change l'accroche ») : `brain croissance studio consigne <entreprise> <mt-…> --texte "…"`. Chaque changement crée une **version** ; `revenir <entreprise> <mt-…> <n>` y retourne.
- `brain croissance studio rendre <entreprise> <mt-…>` fabrique la vidéo. Un seul rendu à la fois : les petits ordinateurs n'aiment pas deux rendus ensemble.

## Du long au court

1. La vidéo doit être transcrite et faire plus d'une minute.
2. `brain croissance studio clips <entreprise> <md-…> --chercher` : tu lis ce qui est dit et tu proposes des passages qui se comprennent seuls, avec une note sur 100 et la raison.
3. Montre-lui la liste (titre, durée, note, raison). Elle choisit : `brain croissance studio clip <entreprise> <cl-…>` en fait un montage relié à sa vidéo d'origine.

## Miniature

`brain croissance studio miniature <entreprise> <md-…> --texte "6 mots au plus" [--t 12] [--modele bandeau|gauche|haut]`, ou `--variantes` pour les trois modèles d'un coup. Format 1280 × 720.

## Rattacher au contenu de la semaine

`brain croissance studio attacher <entreprise> <mt-…> <dc-…>` : le contenu passe « À relire ». **Tu n'approuves pas à sa place** : elle regarde la vidéo dans l'interface et clique « Approuver ». L'accord porte sur le fichier exact qu'elle a vu : s'il change ensuite, l'accord tombe.

## Règles

- La vidéo d'origine n'est jamais modifiée. Rien n'est supprimé : « archiver » range le fichier dans `archives/`.
- Les vidéos ne partent pas dans la sauvegarde GitHub (trop lourdes) : elles sont couvertes par la sauvegarde chiffrée. Dis-le à la première vidéo rangée.
- N'invente ni titre ni accroche : reprends ce qui est dit dans la vidéo.
- Le visage ou la voix de quelqu'un d'autre ne se réutilise pas sans son accord ; un média « droits à vérifier » ne part pas en publicité.
- Rien n'est publié depuis le Studio.
- Pour un montage plus poussé (fond papier, B-roll, effets), l'atelier `video-agent-skills` fait mieux s'il est installé : propose-le.
