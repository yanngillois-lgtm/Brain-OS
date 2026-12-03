---
name: mettre-a-jour
description: Met à jour Brain OS comme un logiciel — va chercher la nouvelle version, explique ce qui change, demande l'accord élément par élément, installe sans toucher aux données, met à jour les skills, et sait revenir en arrière. À utiliser pour « mets à jour Brain OS », « y a-t-il une nouvelle version ? », « ajoute ce que j'avais mis de côté », « reviens à la version d'avant », « plus tard » après une alerte de mise à jour.
---

# Mettre à jour Brain OS

`brain` désigne `node 00_systeme/moteur/brain.mjs`. La routine `verifier-les-mises-a-jour` regarde chaque jour si le dépôt de Brain OS a avancé et prévient. Rien ne s'installe sans l'accord de la personne.

Elle peut aussi tout faire à la souris : l'onglet **Mises à jour** de l'interface (« lance l'interface ») fait la même chose que ce skill. Propose-le si elle préfère cliquer.

## 1. Chercher

`brain maj verifier`. Le moteur regarde le dépôt et, s'il a avancé, en garde une copie dans le dossier privé de l'ordinateur (hors du Brain). Rien n'est installé à cette étape.

- `nouvelle_version: false` : dis-lui qu'elle est à jour et arrête-toi.
- `joignable: false` : donne la raison telle qu'elle est écrite (pas d'internet, ou le compte GitHub de cet ordinateur n'a pas accès au dépôt). Ne contourne pas ; voir « Si le dépôt ne répond pas ».

## 2. Expliquer, avec la phrase qui rassure

`brain maj etat` donne la version installée, la version disponible, les éléments, et l'état des plugins.

Présente ainsi :

> 🆕 **Brain OS X.Y est disponible.**
> Tes fichiers, ta mémoire et tes données ne sont pas touchés : seul le moteur change, pour un Brain plus efficace.

Puis la liste, en mots simples, un élément par ligne : **Nouveau**, **Amélioration**, ou **Sécurité (recommandé)**. Un élément sans `actions` fait partie du moteur : il arrive avec lui, dis-le simplement. Un élément d'un pack qu'elle n'a pas (`pack_actif: false`) se présente comme une option.

## 3. Demander, élément par élément

Pour chaque élément qui a des `actions` : **installer · pas maintenant · jamais**. Les correctifs de sécurité sont cochés d'avance : elle peut les refuser, déconseille-le en une phrase.

Elle répond « plus tard » à tout : `brain maj reporter --jours 7`. Elle veut ignorer cette version : `brain maj reporter --ignorer X.Y.Z`.

## 4. Installer

1. `brain synchroniser` d'abord : une sauvegarde avant de changer quoi que ce soit.
2. `brain maj appliquer --elements <ids choisis> --jamais <ids refusés pour toujours> --refuses <correctifs de sécurité refusés>`
   Le moteur garde l'ancien moteur dans `archives/moteur/`, remplace seulement `00_systeme/moteur/`, et ajoute les éléments choisis sans jamais écraser un de ses fichiers.
3. `brain maj plugins` : met à jour les skills et le contrôle des actions dans Claude Code. Un pack qui a été retiré du kit est désinstallé à cette étape (`retires` dans la réponse) : dis-le-lui en une phrase, et que ce qu'elle a rangé dans son Brain reste en place. Si la réponse dit `cli: false`, donne-lui les lignes de `commandes` à coller dans un terminal, une par une.
4. `brain check --rapide --rapport` : la preuve que tout va bien.

## 5. Le bilan

Trois lignes : ce qui a été ajouté, ce qu'elle peut essayer tout de suite (la phrase à dire), et « si quelque chose ne te plaît pas, dis "reviens à la version d'avant" ». Puis : **ferme et rouvre Claude Code**, pour que les nouveaux skills soient pris en compte.

## « Ajoute ce que j'avais mis de côté »

`brain maj etat` liste dans `en_attente` ce qu'elle a remis à plus tard. Pour chacun qu'elle veut maintenant : `brain maj ajouter <id>`.

## Revenir en arrière

`brain maj revenir` remet le moteur précédent. Ses données n'ont pas bougé dans un sens ni dans l'autre.

## Si le dépôt ne répond pas

Le dépôt de Brain OS est privé : l'ordinateur doit être connecté à un compte GitHub qui y est invité. Si `brain maj verifier` ne le joint pas mais que Claude Code, lui, met ses plugins à jour (`claude plugin marketplace update brain-os`, puis `claude plugin update brain@brain-os`), le nouveau moteur est dans le plugin : `<dossier de ce skill>/../../moteur`, appelé `NOUVEAU`. Alors : `node NOUVEAU/brain.mjs maj nouveautes --brain . --depuis NOUVEAU`, puis `node NOUVEAU/brain.mjs maj appliquer --brain . --depuis NOUVEAU --elements …`.

## Règles

- Ses fichiers personnalisés (agents, personnalité, routines, casquettes) ne sont jamais écrasés. Si un modèle a changé et qu'elle a modifié le sien, montre les deux versions et laisse-la choisir.
- Une mise à jour ne s'installe jamais pendant une routine, ni depuis le téléphone : seulement quand elle est là. Le moteur le refuse de lui-même.
- Tu n'installes rien qu'elle n'a pas choisi : un élément « pas maintenant » reste de côté.
