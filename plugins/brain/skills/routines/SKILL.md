---
name: routines
description: Gère ce que l'assistant fait tout seul à heure fixe — voir, créer, décaler, mettre en pause, lancer, et dire ce qui a tourné. À utiliser pour « montre mes routines », « chaque lundi à 8h, fais… », « décale le brief à 7h », « mets le pouls en pause », « qu'est-ce qui a tourné cette nuit ? ».
---

# Les routines

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Une routine = un fichier dans `00_systeme/routines/`. Tout se règle en parlant.

## Voir

`brain routines lister` : présente un tableau simple (routine, quand, active ou non, dernière exécution et son résultat).
« Qu'est-ce qui a tourné cette nuit ? » : `brain donnees lister executions` (les lignes récentes) et `04_espace-de-travail/notifications.md`.

## Créer

`brain routines creer <nom> --demande "<ce que tu dois faire, en français>" --quand "<horaire>" [--prevenir "fichier, telegram"] [--budget 0.30]`

Les horaires que le moteur comprend :
- `chaque-jour 07:30`
- `toutes-les 30min 08:00-20:00` · `toutes-les 2h`
- `chaque-semaine lundi 08:00`
- `chaque-mois 1 09:00` · `chaque-trimestre 2 10:00` · `chaque-annee 12-31 18:00`
- `a-la-demande`

Écris la demande comme une consigne complète : la routine démarre sans le fil de la conversation. Dis ce qu'elle doit lire, ce qu'elle doit rendre et où le ranger. Teste-la une fois (`brain routines lancer <nom>`) et montre le résultat avant de la laisser tourner.

## Régler

- Décaler : `brain routines regler <nom> --quand "chaque-jour 07:00"`
- Pause ou reprise : `brain routines regler <nom> --actif non` (ou `oui`)
- Lancer maintenant : `brain routines lancer <nom>`
- La demande elle-même : modifie le texte du fichier.

## Brancher ou débrancher les routines sur l'ordinateur

Une seule tâche du système, toutes les 15 minutes, lance les routines dues. Avec son accord :
- `brain routines planifier --installer`
- `brain routines retirer`

`brain routines planifier` seul montre ce qui serait fait, sans rien installer.

## Ce qu'il faut lui dire

- **Ordinateur éteint** : une routine manquée tourne au prochain démarrage, une seule fois.
- **Heures calmes** : aucune alerte sur le téléphone la nuit (réglable dans `00_systeme/brain.json`, `heures_calmes`).
- **Une routine ne publie, n'envoie, ne paie et ne supprime rien.** Elle prépare, puis demande.
- **Le budget** : chaque routine a un coût maximum par exécution, et le total du mois est plafonné (skill `garde-budget`). Les routines marquées « aucune IA » ne coûtent rien.
- **24 h/24** : une routine qui doit tourner ordinateur éteint a besoin d'un serveur (skill `deployer-vps`, pack brain-24h).
