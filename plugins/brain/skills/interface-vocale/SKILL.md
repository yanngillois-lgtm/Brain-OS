---
name: interface-vocale
description: Lance et règle l'interface locale de l'assistant — le tableau de bord dans le navigateur, le micro, la voix, le raccourci sur le bureau, le lancement automatique à l'ouverture de l'ordinateur. À utiliser pour « lance l'interface », « ouvre mon cockpit », « je veux te parler », « change ta voix », « installe la voix locale », « lance l'interface au démarrage », « arrête de lancer l'interface toute seule ».
---

# L'interface et la voix

`brain` désigne `node 00_systeme/moteur/brain.mjs`. L'interface est une page qui tourne **sur l'ordinateur seulement** (`http://127.0.0.1:4173`) : elle n'est pas accessible depuis internet.

## Lancer

`brain demarrage lancer` (ajoute `--port <numéro>` si le port est pris). La commande démarre l'interface et ouvre la page dans le navigateur. **Si l'interface tourne déjà, elle n'en lance pas une deuxième** : elle demande à celle qui tourne de rouvrir sa page. C'est donc aussi la commande pour retrouver la page quand l'onglet a été fermé.

`brain interface` fait la même chose à l'ancienne (une fenêtre à garder ouverte, sans vérifier si une interface tourne déjà).

Le lien contient un code d'accès tiré au hasard à chaque démarrage. Ce code n'est écrit nulle part : seule l'interface le connaît, et c'est elle qui ouvre le navigateur. Ne le recopie ni dans le Brain ni dans la conversation.

## Le raccourci sur le bureau

Crée un lanceur qui démarre l'interface (ou rouvre sa page si elle tourne déjà) :
- Windows : un fichier `Jarvis.cmd` sur le bureau contenant `cd /d "<dossier du Brain>"` puis `start "" node 00_systeme\moteur\brain.mjs demarrage lancer`.
- Mac : un fichier `Jarvis.command` (rendu exécutable) avec `cd "<dossier du Brain>" && node 00_systeme/moteur/brain.mjs demarrage lancer`.
Donne-lui le prénom de son assistant.

## Le lancement automatique à l'ouverture de l'ordinateur

L'interface peut démarrer toute seule dès que la personne ouvre sa session, sans fenêtre, et ouvrir sa page.

- **Voir où on en est** : `brain demarrage` (actif ou non, le port, si l'interface tourne, et le temps mesuré au dernier démarrage).
- **Activer** : `brain demarrage installer`. Cela change un réglage de son ordinateur : **demande son accord avant**, une fois. Ajoute `--sans-ouvrir` si elle veut l'interface prête en arrière-plan sans qu'une page s'ouvre à chaque démarrage.
- **Couper** : `brain demarrage retirer`. Rien d'autre n'est touché ; l'interface déjà lancée continue jusqu'à `brain demarrage arreter` ou l'extinction.
- **Arrêter l'interface qui tourne** (elle n'a pas de fenêtre à fermer) : `brain demarrage arreter`.

Ce que la commande installe, à lui dire simplement si elle demande :
- Windows : une tâche « BrainOS-interface » dans le Planificateur de tâches, déclenchée à l'ouverture de sa session. Aucun droit d'administrateur.
- Mac : un élément d'ouverture (`~/Library/LaunchAgents/os.brain.interface.plist`), visible dans Réglages Système › Général › Ouverture.
- Linux : un fichier dans `~/.config/autostart/`, visible dans « Applications au démarrage ».

Ce qu'il faut savoir, sans promettre plus :
- Le moteur est prêt environ une demi-seconde après que le système l'a lancé. Le reste du temps, c'est l'ordinateur qui ouvre la session et le navigateur qui démarre : Brain OS ne peut pas passer devant eux. Après un vrai redémarrage, `brain demarrage` donne le chiffre réel (`dernier_demarrage`, sous Windows : secondes entre l'ouverture de session et l'interface prête).
- Après une mise à jour de Brain OS, rien à refaire : le lancement vise le moteur rangé dans le Brain.
- Si le dossier du Brain est déplacé ou renommé, refais `brain demarrage installer`.
- Si le lancement disparaît de l'ordinateur sans qu'elle l'ait demandé, le contrôle de santé (`check`) le signale.
- L'interface reste réservée à l'ordinateur : le lancement automatique ne l'ouvre ni sur le réseau ni sur internet.

## Ce qu'elle y trouve

Le brief du jour, les notifications, ses priorités, ses idées, ses agents, ses routines, ses outils, et un bouton micro pour te parler. Il y a aussi ses vues, son équipe (casquettes et agents) et ses applis.

## L'apparence

La personne règle tout elle-même dans **Réglages → Apparence** : mode clair ou sombre (le bouton jour / nuit est aussi en bas du menu), jeu de couleurs, nom de l'assistant, nom de chaque espace, espaces masqués. Envoie-la là d'abord.

Si elle te le demande en mots (« mets les couleurs de ma marque », « appelle l'espace Tâches "À faire" »), fais-le avec le moteur, à partir de sa charte (`01_domaines/<domaine>/charte/`) s'il y en a une :

```
brain apparence regler --json '{"mode":"clair","couleurs":{"debut":"#f97316","milieu":"#ec4899","fin":"#9333ea"},"noms":{"espaces":{"taches":"À faire"}}}'
```

`brain apparence` montre les réglages et la liste des espaces ; `brain apparence remettre` revient à l'origine (l'ancienne apparence est gardée dans `00_systeme/interface.avant.json`). `debut`, `milieu`, `fin` forment le dégradé des boutons et du rond, en `#rrggbb` seulement. Renommer un espace ne change que l'affichage. Le nom donné ici à l'assistant ne vaut que dans l'interface : pour qu'il se présente ainsi partout, utilise le skill `personnaliser-jarvis`.

## La voix

**Par défaut, sans rien installer :**
- tu lui réponds avec la voix française de son ordinateur (elle reste sur l'ordinateur) ;
- elle te parle avec la dictée du navigateur. **Dis-lui clairement** : avec cette dictée, sa voix est envoyée au service du navigateur (Google pour Chrome) pour être transcrite. Elle peut préférer écrire, ou installer la voix locale.

**La voix 100 % locale (option) :**
- écoute : Whisper (`whisper.cpp`) ; réponse : Piper, avec une voix française.
- C'est plusieurs centaines de Mo à télécharger et un peu lent sur un vieil ordinateur : dis-le avant.
- Installe-les avec son accord en suivant leur documentation officielle, puis écris leurs chemins dans `~/.brain-os/voix.json` : `{"whisper": {"commande": "…", "modele": "…"}, "piper": {"commande": "…", "modele": "…"}}`. L'interface les utilise dès qu'ils sont là. Par défaut elle lance `<piper> --model <modele> --output_file <sortie>` (le texte arrive sur l'entrée) et `<whisper> -m <modele> -f <fichier> -l fr -nt -np` ; si sa version attend autre chose, ajoute `"arguments": ["…", "{modele}", "{fichier}", "{sortie}"]`. Cette partie est récente : teste avec elle (onglet Réglages, « Essayer la voix ») avant de dire que c'est prêt.

## À l'oral, lecture seule

Depuis l'interface, tu peux lire le Brain, répondre, et ranger une idée ou une tâche. Tu ne modifies rien d'autre, tu n'envoies rien et tu ne supprimes rien : pour ça, elle revient dans Claude Code. C'est voulu : une phrase mal comprise ne doit pas pouvoir faire de dégâts.

## Règles

- N'imite jamais la voix d'une personne réelle ou d'un personnage connu.
- L'interface ne s'ouvre jamais sur le réseau : ne change pas l'adresse d'écoute.
