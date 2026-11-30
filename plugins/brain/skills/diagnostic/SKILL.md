---
name: diagnostic
description: Produit un rapport technique anonyme à envoyer au support quand quelque chose ne marche pas — versions, états, compteurs, jamais de contenu ni de nom. À utiliser pour « /diagnostic », « ça ne marche pas, prépare un rapport », « j'ai besoin d'aide du support ».
---

# Le diagnostic pour le support

`node 00_systeme/moteur/brain.mjs diagnostic`

Le rapport contient : la version de Brain OS, le système, la version de Node, les packs, le nombre de fichiers par dossier, le nombre de domaines, casquettes, agents et projets, l'état des outils, le résultat du check par catégorie, l'état des routines et de la sauvegarde.

Il ne contient **aucun nom, aucun texte, aucune donnée personnelle**. Vérifie-le quand même avant de le lui donner : s'il y a un nom d'outil qu'elle ne veut pas partager, retire-le.

## Ce que tu fais

1. Lance la commande.
2. Ajoute en haut, en trois lignes : ce qu'elle essayait de faire, ce qui s'est passé, et le message d'erreur exact s'il y en a un (sans chemin contenant son nom, sans donnée personnelle).
3. Écris le tout dans `.brouillons/diagnostic-AAAA-MM-JJ.md` et dis-lui où il est.
4. Elle l'envoie elle-même au support : tu n'envoies rien.

Avant de préparer un rapport, essaie les réparations simples : `brain check --rapport`, `brain registre`, `brain routines lister`. Beaucoup de problèmes s'arrêtent là.
