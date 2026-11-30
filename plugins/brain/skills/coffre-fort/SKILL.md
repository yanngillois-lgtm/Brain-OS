---
name: coffre-fort
description: Sécurise le Brain — chiffrement du disque, clé du coffre et kit de récupération, protection des parties sensibles, compte GitHub verrouillé, droits de l'assistant. À utiliser pour « sécurise mon brain », « est-ce que mes données sont protégées ? », « crée mon kit de récupération », « j'ai perdu ma clé ».
---

# Le coffre-fort

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Trois lignes de défense : l'ordinateur, les données, les comptes. Fais-les dans l'ordre, une à la fois, en expliquant chacune en une phrase.

## 1. Protéger l'ordinateur

- **Chiffrement du disque.** Sans lui, quelqu'un qui vole l'ordinateur lit tout. Vérifie : Windows `manage-bde -status C:` (ou Paramètres › Confidentialité et sécurité › Chiffrement de l'appareil) ; Mac `fdesetup status`. S'il est désactivé, écris le pas-à-pas pour l'activer : c'est elle qui le fait, et elle doit garder sa clé de récupération Windows ou Mac en lieu sûr.
- **Session avec mot de passe** et verrouillage automatique.
- **Les droits de l'assistant.** L'installation crée `.claude/settings.json` dans le Brain : il interdit de lire `~/.ssh`, `~/.brain-os` et les fichiers `.env`. Vérifie qu'il est toujours là et que ces lignes n'ont pas été retirées (`permissions.deny`) ; sinon, propose de les remettre.

## 2. Protéger les données

- **La clé du coffre** : `brain coffre cle`. Elle est créée dans le dossier privé de l'ordinateur, hors du Brain.
- **Le kit de récupération** : le moteur donne le chemin d'une page à imprimer. Dis-lui de l'ouvrir dans son navigateur, de l'imprimer et de la ranger chez elle. **N'ouvre pas ce fichier toi-même et ne lui demande jamais d'en lire le contenu** : la clé ne passe pas par la conversation.
  Sans ce kit, une sauvegarde chiffrée est perdue si l'ordinateur disparaît. Ne continue pas tant qu'elle n'a pas confirmé l'avoir imprimé.
- **Les parties sensibles** : `brain synchroniser` vérifie qu'elles sont exclues de GitHub et les scelle dans `sauvegardes/sensibles.coffre`.
- **Les secrets** : `brain secrets` cherche une clé ou un mot de passe écrit en clair. S'il en trouve, aide-la à le retirer du fichier, et rappelle qu'une clé déjà envoyée sur GitHub doit être changée dans l'outil concerné.

## 3. Protéger les comptes

Écris le pas-à-pas, c'est elle qui agit :
- GitHub : double authentification (une clé d'accès, « passkey », si possible), et revue des applications autorisées.
- Le compte de son fournisseur d'IA et celui de sa messagerie : double authentification aussi.
- Un jeton d'accès se limite au seul dépôt du Brain et porte une date d'expiration.

## « J'ai perdu ma clé » / nouvel ordinateur

Avec le kit : elle recopie elle-même les 64 caractères dans le fichier `cle-coffre` du dossier privé (`~/.brain-os/`). Dis-lui où est ce fichier, ne lui demande pas de te dicter la clé. Puis `brain coffre ouvrir` remet les parties sensibles, ou `brain sauvegarde restaurer` remet tout.
Sans le kit et sans l'ancien ordinateur : les sauvegardes chiffrées ne peuvent plus être ouvertes. Dis-le franchement.

## Pour finir

`brain check --rapide --rapport` et dis ce qui est protégé, ce qui reste à faire, et la date du prochain contrôle (la routine `check-rapide`, chaque lundi).
