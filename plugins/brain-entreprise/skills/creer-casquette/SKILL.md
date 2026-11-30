---
name: creer-casquette
description: Crée une casquette — un rôle durable de l'entreprise, comme directeur marketing ou responsable des ventes — avec sa mission, ses limites et ses sources. À utiliser pour « crée une casquette pour… », « j'ai besoin d'un rôle de… », « ajoute la casquette ventes ».
---

# Créer une casquette

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

**Casquette ou agent ?** La casquette est un rôle durable : elle dit *comment* on travaille dans ce rôle (mission, responsabilités, règles de décision). L'agent exécute des missions pour elle. Une casquette peut avoir plusieurs agents ; elle reste quand les agents changent.

1. **Regarde ce qui existe** : `05_registre/casquettes.md`, et `archives/`. Une casquette proche existe : propose de la compléter.
2. **Choisis un modèle** : `ceo`, `marketing`, `ventes`, `produit`, `finances`, `operations`, `strategie`, `contenu`, `copywriter`, `communaute`, `relation-client`, `assistant-direction`, `pedagogie`, `tech-ia`, `juridique`. Aucun ne convient : le moteur part d'une fiche vierge.
3. **Crée** : `brain casquette creer --id <id> [--nom "<Nom lisible>"] [--domaine <dossier>]`
4. **Personnalise `role.md`** avec ce qu'elle dit, en trois questions au plus : ce que ce rôle doit savoir de particulier sur son entreprise ; ce qu'il ne fait jamais sans son accord ; un exemple de travail qu'elle a aimé.
5. Vérifie les **sources de vérité** : la casquette doit pointer vers des départements qui existent. Elle contient des façons de faire, jamais des faits d'entreprise.
6. Ajoute ses « Demandes types » à `00_systeme/routage.md` si elle les emploie souvent.

Propose ensuite, sans forcer : un premier agent pour cette casquette (skill `atelier-agents`).

## Règles

- Pas plus de 5 casquettes actives par entreprise au début.
- Deux casquettes qui se recouvrent : précise le périmètre de chacune dans leur `role.md`.
