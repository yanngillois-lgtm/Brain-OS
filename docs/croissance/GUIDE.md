# Croissance : le guide de démarrage

Croissance est la partie de Brain OS qui t'aide à publier régulièrement pour chacune de tes entreprises : de l'idée au contenu publié, puis à ce qui marche. Ce guide dit ce qu'il te faut, par où commencer, ce qui est gratuit ou payant, et ce que Croissance ne fait pas.

## Ce qu'il te faut

- Brain OS installé (voir `INSTALLATION.md`), en version 1.57.0 ou plus récente.
- Le pack « Croissance » : dans l'interface, **Mon Brain → Packs → Croissance**.
- Pour la vidéo : `ffmpeg`. La page **Croissance → Démarrer** te dit s'il manque et donne la commande.
- Rien d'autre n'est obligatoire. Tout le reste se branche quand tu en as besoin.

## Par où commencer

Ouvre **Croissance**, choisis ton entreprise, puis l'onglet **Démarrer**. Il te montre ton parcours et la prochaine étape. Ou dis simplement à ton assistant : « je commence avec Croissance ».

1. **Réglages** : tes réseaux et ton rythme.
2. **Marque** : qui tu aides, ton ton, tes preuves. La moitié des rubriques suffit pour commencer.
3. **Idées et campagnes** : une idée, un ou deux formats, ton assistant écrit les scripts.
4. **Tu relis et tu approuves.** Rien n'avance sans ton accord.
5. **Studio** : importer une vidéo, la monter, la sous-titrer.
6. **Publier** : relier ton compte Instagram, programmer un reel approuvé.
7. **Ce qui marche** : à partir de 3 contenus mesurés, Brain OS commence à comparer.

## Ce qui est à toi, et à toi seul

Chaque personne a son propre Brain, sur son ordinateur. Rien n'est partagé avec l'auteur de Brain OS ni avec un autre élève.

| Ce que tu relies | Ce que tu dois créer toi-même | Coût |
|---|---|---|
| Instagram | Un compte professionnel, et une application sur developers.facebook.com | Gratuit |
| Publicité Meta | Un compte publicitaire, la même application | L'outil est gratuit ; tes publicités sont payées à Meta |
| Treg (relever tes concurrents) | Un compte sur treg.to | Payant à l'usage, environ 0,001 $ par relevé, sous tes plafonds |
| Serveur (publier ordinateur éteint) | Un petit serveur loué | Quelques euros par mois |

Tes jetons et tes clés se collent dans l'interface. Ils restent dans le dossier privé de ton ordinateur (`~/.brain-os`), hors du Brain : ils ne partent ni dans ta sauvegarde ni sur GitHub. Ton assistant ne te les demande jamais dans la conversation.

## Étudier les tunnels de tes concurrents

L'espace **Content → Tunnels concurrents** garde les tunnels de vente de tes concurrents, page par page. Colle les liens des pages dans l'ordre (opt-in, merci, vente, paiement…) et note à qui le tunnel appartient : chaque page a son aperçu, et des filtres (propriétaire, niche, type de page, étiquette) les retrouvent. Le bouton **Scanner** fait analyser le parcours par l'IA de ton Brain : le type de chaque page, le plan de ses sections (promesse, problème, preuve, offre, garantie, FAQ, CTA…) et la logique du copywriting. Son coût s'affiche avant le clic (quelques centimes par page, plafonné) et compte dans ton budget IA du mois.

Seules les pages publiques sont lues : rien ne se connecte, aucun formulaire n'est rempli, et le texte des pages n'est pas gardé. La bibliothèque sert à comprendre la logique, pas à recopier : adapte les mécanismes à ta façon.

## Ce que ton ordinateur doit pouvoir faire

La page **Démarrer** le mesure pour toi.

- **Moins de 10 Go de mémoire** : tout marche, mais un seul montage à la fois.
- **Sans ffmpeg** : tu as les idées, les scripts et la semaine, pas le montage.
- **Sans la transcription** : tu montes, mais sans sous-titres automatiques.

## Qui publie à l'heure dite

- **Local** (réglage de départ) : ton ordinateur publie, tant que l'interface est ouverte. S'il est éteint à l'heure dite, la publication part à la réouverture.
- **Hybride** : un serveur à toi publie, même ordinateur éteint. Il faut le pack « 24 h sur 24 », lancer une fois `brain croissance poste serveur` sur le serveur, et y relier aussi tes comptes. Ton ordinateur ne publie alors plus : une seule machine publie, pour qu'un contenu ne parte jamais deux fois.

## Ce que Croissance ne fait pas

- Seuls les **reels Instagram** partent tout seuls. Carrousels, stories, posts, TikTok, YouTube et LinkedIn se publient à la main ; tu peux noter leurs chiffres dans « Ce qui marche ».
- La **publicité** se lit, se met en pause et se règle sous tes plafonds. Brain OS ne crée ni audience ni annonce et ne lance jamais une campagne.
- « **Ce qui marche** » compte, il ne devine pas : sans au moins 3 contenus mesurés, il ne dit rien.
- Rien n'est publié, programmé ou dépensé sans ton clic.

## Ce qui n'a pas encore été essayé en vrai

L'auteur a testé chaque partie contre de faux services qui parlent comme les vrais (Instagram, Meta Ads, Treg). Au 8 décembre 2026, la publication sur un vrai compte Instagram, la publicité sur un vrai compte, Treg avec un vrai compte, le mode hybride sur un vrai serveur et l'installation sur macOS par un élève n'ont pas encore été essayés. Si quelque chose bloque, le message d'erreur dit quoi faire ; sinon, dis-le à ton assistant.

## Mettre à jour

Dis « mets à jour Brain OS ». Tes contenus, tes réglages et tes comptes reliés ne sont pas touchés : seul le moteur change, et l'ancienne version est gardée pour pouvoir revenir en arrière.
