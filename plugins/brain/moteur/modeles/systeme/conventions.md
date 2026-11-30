---
type: systeme
maj: {{date}}
---

# Les conventions du Brain

## Les noms

- Dossiers et fichiers : en français, en minuscules, avec des tirets, **sans accent ni espace** (`sante`, pas `Santé`). Ça évite les erreurs avec git, Windows et les scripts.
- Les fichiers fixes : `domaine.md`, `role.md`, `agent.md`, `mission.md`, `projet.md`, `memoire.md`, `decisions.md`, `_index.md`.
- Une date s'écrit `AAAA-MM-JJ`.
- Jamais de dossier vide : un dossier se crée avec son premier fichier.
- Pas de fichier `final-v2.md` ni de rapport d'étape : quand une tâche est finie, le résultat utile va à sa place et le reste part.

## L'en-tête d'une fiche

Chaque fiche commence par un en-tête : `type`, `statut`, `maj` (date de la dernière modification). Mets `maj` à aujourd'hui quand tu modifies la fiche.

## La mémoire (`memoire.md`)

Une ligne par élément, la plus récente en haut :

`- AAAA-MM-JJ [fait|preference|lecon|correction|hypothese] le contenu (source: d'où ça vient; confiance: haute|moyenne|basse; revoir: AAAA-MM-JJ)`

- `fait` : confirmé par le dirigeant ou par un document. `hypothese` : supposé, toujours avec une date `revoir:`.
- `correction` : ce que le dirigeant a corrigé, pour ne pas refaire l'erreur.
- Une ligne dépassée ne s'efface pas : on la barre (`~~ancienne ligne~~`) et on écrit la nouvelle au-dessus.
- On écrit dans la mémoire la plus proche du sujet : celle de l'agent, de la casquette, du projet, du domaine, ou `00_systeme/moi/memoire.md` pour ce qui concerne le dirigeant lui-même.

## Les décisions (`decisions.md`)

```markdown
## AAAA-MM-JJ Titre court
- statut: active
- Décision : ce qui a été décidé
- Pourquoi : la raison
- Options écartées : lesquelles, et pourquoi
- Concerne : projets, départements, casquettes
```

Une décision ne s'efface jamais. Remplacée : `- statut: remplacée par AAAA-MM-JJ Titre de la nouvelle`.

## Les tableaux (`02_partage/donnees/`)

Idées, contenus, tâches, clients, exécutions : un fichier `.jsonl` par tableau, une ligne par élément. On y écrit avec le moteur (`donnees ajouter`, `donnees modifier`), jamais à la main : il évite les doublons et numérote les lignes.

## Où va quoi

| Quoi | Où |
| --- | --- |
| Un fait d'une entreprise (offre, prix, client idéal, processus) | `01_domaines/<domaine>/departements/<département>/` |
| Une façon de travailler dans un rôle | `…/casquettes/<casquette>/role.md` |
| Un objectif avec une fin | `…/projets/<projet>/` |
| Le travail d'un agent | `…/agents/<agent>/missions/<date-nom>/` |
| Une idée, une tâche, une idée de contenu | les tableaux `idees`, `taches`, `contenus` |
| Une personne ou une organisation | `02_partage/reseau/` |
| Une connaissance valable partout | `02_partage/connaissances/` |
| Ce que le dirigeant dépose en vrac | `04_espace-de-travail/boite-de-reception/` |
| Ce qui s'est passé pendant une session | `04_espace-de-travail/journal/` |
| Ce qui est terminé | `archives/` |
