---
name: a-faire
description: La liste unique des tâches, reliée aux domaines, projets et agents — repère les tâches dans ce que dit la personne et ressort celles restées en suspens dans les anciennes sessions. À utiliser pour « je dois… », « rappelle-moi… », « qu'est-ce qui traîne ? », « mes tâches », « c'est fait », « délègue ça ».
---

# À faire ✅

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Toutes les tâches vivent dans un seul tableau : `taches`.

## Ajouter

Quand elle dit « je dois… », « il faudrait que… », « rappelle-moi… », ou qu'une tâche ressort d'une mission ou d'une décision :

`brain donnees ajouter taches @<fichier JSON>` avec :
`{"titre": "…", "domaine": "…", "projet": "…", "priorite": "haute|moyenne|basse", "echeance": "AAAA-MM-JJ", "statut": "ouvert", "etape": "a-faire", "origine": "04_espace-de-travail/journal/<session>.md", "delegue_a": ""}`

Rattache-la toi-même au bon domaine et au bon projet. `origine` garde le lien vers la session d'où elle vient. Ne demande une échéance que si elle compte.

**Une tâche vit à un seul endroit.** Si le domaine a son cockpit (`brain cockpits lister`) et que c'est du travail courant de l'entreprise (préparer, produire, relancer un client, publier), dépose-la dans son cockpit avec `brain cockpits tache` (skill `cockpit-entreprise`) au lieu de l'ajouter ici. Restent ici : ce qu'elle décide elle-même, ce qui touche plusieurs domaines, ce qui est perso. Le moteur te le rappelle (`rappel`) quand une tâche d'une entreprise reliée arrive dans ce tableau.

## « Qu'est-ce qui traîne ? »

1. `brain donnees lister taches statut=ouvert`.
2. Cherche les **tâches oubliées** : relis les sessions du journal qu'on n'a pas encore passées en revue (`04_espace-de-travail/journal/`, parties « Tâches repérées » et « Questions restées en suspens ») et les `feuille-de-route.md` des projets actifs. Ajoute ce qui n'est pas dans le tableau, avec son `origine`.
3. Présente en trois groupes : en retard, cette semaine, plus tard. Pour chaque tâche en retard, propose : faire maintenant, décaler, déléguer, ou abandonner.

## Mettre à jour

- « C'est fait » : `brain donnees modifier taches <id> '{"statut":"fait"}'`. Si c'est une ligne d'une feuille de route, coche-la aussi.
- « Délègue ça » : cherche l'agent dans `05_registre/agents.md`, ouvre une mission (`brain mission creer`), et note `delegue_a`.
- Jamais plus de 3 tâches en priorité haute en même temps : ce sont les priorités du brief.

## Règles

- « Je m'y mets », « c'est en cours » : `brain donnees modifier taches <id> '{"etape":"en-cours"}'`. La tâche reste ouverte (`statut: ouvert`) ; `etape` dit seulement où elle en est (`a-faire` ou `en-cours`). C'est la colonne où elle apparaît dans l'interface, où elle peut aussi la déplacer en cliquer-glisser.
- Une tâche abandonnée ne s'efface pas : `statut: abandonnee`.
- Une chose pas encore décidée est une idée (skill `idees`), pas une tâche.
