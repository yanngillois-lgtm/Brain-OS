---
name: interface-vocale
description: Lance et règle l'interface locale de l'assistant — le tableau de bord dans le navigateur, le micro, la voix, le raccourci sur le bureau. À utiliser pour « lance l'interface », « ouvre mon cockpit », « je veux te parler », « change ta voix », « installe la voix locale ».
---

# L'interface et la voix

`brain` désigne `node 00_systeme/moteur/brain.mjs`. L'interface est une page qui tourne **sur l'ordinateur seulement** (`http://127.0.0.1:4173`) : elle n'est pas accessible depuis internet.

## Lancer

`brain interface` (ajoute `--port <numéro>` si le port est pris). La commande affiche l'adresse à ouvrir, avec un code d'accès dans le lien : ouvre-la dans Chrome ou Edge. Laisse la commande tourner : la fermer arrête l'interface.

## Le raccourci sur le bureau

Crée un lanceur qui démarre l'interface et ouvre la page :
- Windows : un fichier `Jarvis.cmd` sur le bureau contenant `cd /d "<dossier du Brain>"` puis `start "" node 00_systeme\moteur\brain.mjs interface`.
- Mac : un fichier `Jarvis.command` (rendu exécutable) avec `cd "<dossier du Brain>" && node 00_systeme/moteur/brain.mjs interface`.
Donne-lui le prénom de son assistant. Propose de le lancer au démarrage de l'ordinateur, seulement si elle le veut.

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
