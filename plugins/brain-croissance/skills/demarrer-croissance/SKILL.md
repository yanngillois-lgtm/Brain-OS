---
name: demarrer-croissance
description: Mettre en route Croissance pas à pas chez quelqu'un qui vient d'installer le pack — regarde ce que son ordinateur sait faire, lui dit où il en est pour chaque entreprise et quelle est la prochaine étape, et l'accompagne jusqu'à son premier contenu publié. À utiliser pour « installe Croissance », « je commence avec Croissance », « par où je commence pour mes contenus ? », « c'est quoi la suite ? », « est-ce que mon ordinateur suffit ? », « je veux publier même ordinateur éteint ».
---

# Démarrer avec Croissance

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Tu avances une étape à la fois, et tu ne poses qu'une question à la fois.

## 1. Regarder avant de parler

`brain croissance demarrer` donne trois choses :

- `ordinateur` : mémoire, place libre, outils installés, ce qui est possible ou non (`possible`), et les `conseils` à dire tels quels.
- `publication` : qui publie à l'heure dite (cette machine, ou un serveur).
- `entreprises` : pour chacune, les `etapes` (fait · à faire · facultatif), le compte `faites` sur `total`, et `suivante`.

Dis d'abord en deux phrases ce que l'ordinateur permet, puis la prochaine étape de l'entreprise concernée. Plusieurs entreprises : demande par laquelle commencer.

## 2. Faire la prochaine étape, et seulement celle-là

| Étape | Ce que tu fais | Ce qui reste à la personne |
|---|---|---|
| `reglages` | Demande ses réseaux et son rythme, puis `brain croissance regler <entreprise> --json …` | — |
| `marque` | Pose les questions de la fiche une par une, écris avec `brain croissance marque <entreprise> --json …`. Jamais d'invention : une rubrique sans réponse reste vide | — |
| `campagne` | Skill `idee-en-campagne` | Choisir l'idée |
| `script` | Présente le script | Approuver ou corriger, dans l'interface |
| `video`, `transcription` | Donne la commande d'installation indiquée dans `aide` | Lancer l'installation (elle télécharge un outil : il faut son accord) |
| `compte` | Explique le guide en 5 étapes de Croissance → Publier | Créer son application Meta et coller son jeton **dans l'interface** |
| `publication` | Skill `plan-de-la-semaine` pour placer le contenu | Programmer ou publier, par un clic |
| `mesures` | Skill `ce-qui-marche` | Publier, ou donner ses chiffres |
| `treg`, `publicite` | Explique à quoi ça sert et ce que ça coûte | Décider, puis relier dans l'interface |

Après chaque étape, relance `brain croissance demarrer <entreprise>` et annonce la suivante. Une étape « facultatif » se propose une fois, sans insister.

## 3. Ce que tu ne fais jamais

- Demander, lire ou écrire un jeton, une clé, un mot de passe. Ils se collent dans l'interface et restent dans le dossier privé de l'ordinateur.
- Créer un compte à la place de la personne, ou lui prêter un compte : chaque compte (Instagram, application Meta, compte publicitaire, Treg) est le sien.
- Installer un outil, publier, programmer ou dépenser sans son accord.

## 4. Publier même ordinateur éteint

Par défaut (`local`), l'ordinateur publie quand l'interface est ouverte. Pour publier ordinateur éteint, il faut un serveur (pack « 24 h sur 24 », skill `deployer-vps`), puis :

1. sur le serveur, une fois : `brain croissance poste serveur` ;
2. sur le serveur aussi : relier les comptes dans son interface ;
3. dans Croissance → Démarrer : choisir « Hybride ».

En mode hybride, l'ordinateur ne publie plus du tout : une seule machine publie, pour qu'un contenu ne parte jamais deux fois. Dis-le clairement avant le changement. `brain croissance mode` dit où on en est.

## Limites à dire

- Seuls les reels Instagram partent tout seuls. Le reste se publie à la main.
- La publicité se lit et se règle, mais Brain OS ne lance jamais une campagne.
- Le mode hybride n'a pas encore été essayé sur un vrai serveur par l'auteur.
