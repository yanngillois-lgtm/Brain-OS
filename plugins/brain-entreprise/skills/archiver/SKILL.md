---
name: archiver
description: Archive un projet, une casquette ou une entreprise avec son bilan, et sait le restaurer. À utiliser pour « archive le projet X », « ce projet est terminé », « restaure le projet… », « mets cette entreprise de côté ».
---

# Archiver et restaurer

Archiver, c'est déplacer : rien n'est supprimé, tout peut revenir.

## Archiver un projet

1. **Écris le bilan** `bilan.md` dans le projet, avec elle, en cinq questions courtes : le résultat (face à l'objectif chiffré) · ce qui a marché · ce qui n'a pas marché · ce qu'on referait autrement · ce qui reste à faire, s'il y en a.
2. **Sauve les leçons** : celles qui valent pour la suite vont dans le `memoire.md` du domaine (`[lecon]`).
3. **Range ce qui doit durer** : un fait appris sur l'offre ou les clients va dans son département ; un livrable réutilisable va dans `ressources/` du domaine.
4. **Ferme les fils** : les tâches ouvertes du projet (`taches`) sont faites, reportées ailleurs ou abandonnées ; ses missions en cours sont terminées.
5. **Déplace** le dossier dans `archives/projets/AAAA-MM-<projet>/` et mets `statut: archive` dans `projet.md`.
6. `node 00_systeme/moteur/brain.mjs registre`.

## Archiver une casquette ou un agent

Une casquette : ses agents sont archivés d'abord (`brain agent archiver --nom …`), puis son dossier va dans `archives/casquettes/`. Sa mémoire part avec elle.

## Archiver une entreprise

Seulement à sa demande explicite. Un bilan d'abord, puis le dossier entier va dans `archives/domaines/`. Si c'était le domaine par défaut, demande lequel le remplace.

## Restaurer

Remets le dossier à sa place d'origine, repasse le statut à `actif`, relance `registre`, et dis-lui ce qui a changé depuis (les faits de l'entreprise ont pu évoluer).

## Règles

- Jamais d'archivage sans son accord, jamais sans bilan pour un projet.
- Un projet abandonné mérite aussi son bilan : c'est souvent celui qui apprend le plus.
