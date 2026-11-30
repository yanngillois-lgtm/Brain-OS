---
name: interface-vocale
description: Lance et règle l'interface locale de l'assistant — le cockpit dans le navigateur, le micro, la voix, le raccourci sur le bureau. À utiliser pour « lance l'interface », « ouvre mon cockpit », « je veux te parler », « change ta voix », « installe la voix locale ».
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

Le brief du jour, les notifications, ses priorités, ses idées, ses agents, ses routines, ses outils, et un bouton micro pour te parler. Les couleurs viennent de `00_systeme/interface.json` : reprends celles de sa charte (`01_domaines/<domaine>/charte/`) si elle en a une.

## La voix

**Par défaut, sans rien installer :**
- tu lui réponds avec la voix française de son ordinateur (elle reste sur l'ordinateur) ;
- elle te parle avec la dictée du navigateur. **Dis-lui clairement** : avec cette dictée, sa voix est envoyée au service du navigateur (Google pour Chrome) pour être transcrite. Elle peut préférer écrire, ou installer la voix locale.

**La voix 100 % locale (option) :**
- écoute : Whisper (`whisper.cpp`) ; réponse : Piper, avec une voix française.
- C'est plusieurs centaines de Mo à télécharger et un peu lent sur un vieil ordinateur : dis-le avant.
- Installe-les avec son accord en suivant leur documentation officielle, puis écris leurs chemins dans `~/.brain-os/voix.json` : `{"whisper": {"commande": "…", "modele": "…"}, "piper": {"commande": "…", "modele": "…"}}`. L'interface les utilise dès qu'ils sont là.

**Une voix plus naturelle (option payante)** : un service de synthèse vocale. La clé se colle dans l'onglet Réglages de l'interface, jamais dans la conversation.

## À l'oral, lecture seule

Depuis l'interface, tu peux lire le Brain, répondre, et ranger une idée ou une tâche. Tu ne modifies rien d'autre, tu n'envoies rien et tu ne supprimes rien : pour ça, elle revient dans Claude Code. C'est voulu : une phrase mal comprise ne doit pas pouvoir faire de dégâts.

## Règles

- N'imite jamais la voix d'une personne réelle ou d'un personnage connu.
- L'interface ne s'ouvre jamais sur le réseau : ne change pas l'adresse d'écoute.
