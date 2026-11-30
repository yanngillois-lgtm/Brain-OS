---
name: retrospective
description: Raconte le parcours de la personne sur la période de son choix — jour, semaine, mois, trimestre, année, depuis le début ou entre deux dates — avec les chiffres, les victoires, les leçons et trois conseils. À utiliser pour « ma rétrospective du mois », « revue de la semaine », « qu'est-ce que j'ai accompli cette année ? », « bilan du 1er mars au 15 avril ».
---

# La rétrospective

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## 1. La période

Si elle ne l'a pas dite, demande-la en une question : aujourd'hui · cette semaine · ce mois · ce trimestre · cette année · depuis le début · deux dates.

## 2. Ce que tu relis, pour cette période seulement

- Le journal : `04_espace-de-travail/journal/` (les sessions de la période).
- Les décisions : les `decisions.md` des domaines et des projets actifs.
- La mémoire datée : les lignes de la période.
- Les tableaux : `idees` (nées, réalisées, abandonnées), `taches` (faites), `contenus` (publiés), `executions` et `valeur` (`brain valeur --periode AAAA-MM`).
- Les projets : avancée des feuilles de route, bilans des projets terminés.
- Les objectifs : `00_systeme/moi/objectifs.md`.
- L'historique git, pour les longues périodes : `git log --since … --until … --stat` montre ce qui a vraiment bougé.
- Les parties sensibles : seulement si l'accord est donné **et** qu'elle a autorisé son assistant à en parler de lui-même.

Pour une longue période, appuie-toi sur les rétrospectives déjà écrites (`00_systeme/moi/retrospectives/`) au lieu de tout relire.

## 3. Ce que tu racontes

1. **Le chemin** : d'où elle partait, où elle en est. Deux ou trois phrases.
2. **Les chiffres**, comparés à la période d'avant quand elle existe. Seulement ceux qui sont dans le Brain.
3. **Les victoires.**
4. **Ce qui n'a pas marché, et ce que ça lui a appris.**
5. **Les décisions clés** et les idées devenues réelles.
6. **Ses objectifs** : où elle en est.
7. **Trois conseils** pour la suite, concrets, tirés de ce que tu viens de lire.

Sois honnête : une période difficile se dit simplement, sans dramatiser ni enjoliver.

## 4. Où tu la ranges

`00_systeme/moi/retrospectives/<période>.md` : `2026-11-30.md` (jour), `2026-S48.md` (semaine), `2026-11.md` (mois), `2026-T4.md` (trimestre), `2026.md` (année). Propose aussi : la lire à voix haute en 2 minutes, ou en faire un document à garder.

## Règles

- Aucun chiffre inventé, aucune victoire gonflée.
- Les leçons qui valent pour la suite vont aussi dans la mémoire concernée (skill `memoire`).
