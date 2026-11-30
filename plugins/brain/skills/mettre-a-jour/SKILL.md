---
name: mettre-a-jour
description: Met à jour Brain OS comme un logiciel — va chercher la nouvelle version, explique ce qui change, demande l'accord élément par élément, installe sans toucher aux données, et sait revenir en arrière. À utiliser pour « mets à jour Brain OS », « y a-t-il une nouvelle version ? », « reviens à la version d'avant », « plus tard » après une alerte de mise à jour.
---

# Mettre à jour Brain OS

`brain` désigne `node 00_systeme/moteur/brain.mjs`. La routine `verifier-les-mises-a-jour` regarde chaque jour s'il existe une nouvelle version et prévient. Rien ne s'installe sans l'accord de la personne.

## 1. Chercher

`brain maj verifier`. À jour : dis-le et arrête-toi.

## 2. Récupérer la nouvelle version

`claude plugin marketplace update brain-os`, puis `claude plugin update brain@brain-os` et de même pour chaque pack installé (`claude plugin list`). Le nouveau moteur est alors dans le plugin : `<dossier de ce skill>/../../moteur`. Appelle-le `NOUVEAU`.

## 3. Expliquer, avec la phrase qui rassure

`node NOUVEAU/brain.mjs maj nouveautes --brain . --depuis NOUVEAU`

Présente ainsi :

> 🆕 **Brain OS X.Y est disponible.**
> Tes fichiers, ta mémoire et tes données ne sont pas touchés : seul le moteur change, pour un Brain plus efficace.

Puis la liste, en mots simples, un élément par ligne : **Nouveau**, **Amélioration**, ou **Sécurité (recommandé)**. Un élément d'un pack qu'elle n'a pas se présente comme une option.

## 4. Demander, élément par élément

Pour chaque élément : **installer · pas maintenant · jamais**. Les correctifs de sécurité sont cochés d'avance : elle peut les refuser, déconseille-le en une phrase.

Elle répond « plus tard » à tout : `brain maj reporter --jours 7`. Elle veut ignorer cette version : `brain maj reporter --ignorer X.Y.Z`.

## 5. Installer

1. `brain synchroniser` d'abord : une sauvegarde avant de changer quoi que ce soit.
2. `node NOUVEAU/brain.mjs maj appliquer --brain . --depuis NOUVEAU --elements <ids choisis> --jamais <ids refusés pour toujours> --refuses <correctifs de sécurité refusés>`
   Le moteur garde l'ancien moteur dans `archives/moteur/`, remplace seulement `00_systeme/moteur/`, et ajoute les éléments choisis sans jamais écraser un de ses fichiers.
3. `brain check --rapide --rapport` : la preuve que tout va bien.

## 6. Le bilan

Trois lignes : ce qui a été ajouté, ce qu'elle peut essayer tout de suite (la phrase à dire), et « si quelque chose ne te plaît pas, dis "reviens à la version d'avant" ».

## Revenir en arrière

`brain maj revenir` remet le moteur précédent. Ses données n'ont pas bougé dans un sens ni dans l'autre. Pour les plugins : `claude plugin install brain@brain-os` à la version voulue si besoin.

## Règles

- Ses fichiers personnalisés (agents, personnalité, routines, casquettes) ne sont jamais écrasés. Si un modèle a changé et qu'elle a modifié le sien, montre les deux versions et laisse-la choisir.
- Une mise à jour ne s'installe jamais pendant une routine : seulement quand elle est là.
