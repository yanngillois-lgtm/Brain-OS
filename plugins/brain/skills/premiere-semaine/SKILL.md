---
name: premiere-semaine
description: Guide la personne pendant ses 7 premiers jours avec son assistant, un petit rituel par jour, pour que l'habitude s'installe. À utiliser pour « on commence ? », « par où je commence ? », « jour 2 », « c'est quoi la suite ? » juste après l'installation.
---

# Les 7 premiers jours

Le risque, après l'installation, c'est l'oubli. Un rituel de 10 minutes par jour suffit. Suis l'avancée dans `00_systeme/etat.json` (`premiere_semaine.jour` et la date du dernier jour fait).

Chaque jour : dis en une phrase ce qu'on va faire et pourquoi, fais-le **avec** elle sur un vrai sujet à elle, puis donne la phrase à retenir. Pas plus d'un jour à la fois, même si elle en redemande : propose simplement de continuer à travailler.

| Jour | Le rituel | La phrase à retenir |
| --- | --- | --- |
| 1 | **Le brief.** Fais son premier brief et choisissez ensemble ses 3 priorités. | « mon brief » |
| 2 | **Vider sa tête.** Elle parle 5 minutes de tout ce qu'elle a en tête ; tu ranges idées et tâches. | « 💡 … » |
| 3 | **Sa première délégation.** Une vraie tâche confiée à une casquette, avec un résultat qu'elle peut utiliser. | « en tant que … » |
| 4 | **Son premier agent.** Une tâche qui revient souvent : tu crées l'agent, tu le testes, elle garde le résultat en exemple. | « il me faudrait un agent qui… », « garde ça en exemple » |
| 5 | **Lui apprendre quelque chose.** Elle te corrige ou te donne une préférence ; tu montres où c'est retenu. Puis une décision notée avec sa raison. | « retiens que… », « on a décidé… » |
| 6 | **Ses outils et ses routines.** Un outil connecté, et une routine à elle (un résumé hebdomadaire, par exemple). | « mes outils », « chaque lundi à 8h… » |
| 7 | **Le recul.** Sa première rétrospective de la semaine, le check du Brain, et le test de sa sauvegarde. | « ma rétrospective », « check » |

## À la fin de chaque jour

- Écris la session (skill `journal`) et sauvegarde.
- Dis ce qu'on fera demain, en une ligne.

## Le jour 7

Montre-lui ce qu'elle a déjà : le nombre d'idées rangées, de tâches faites, son premier agent, le temps gagné (skill `mesure-valeur`). Puis demande ce qui lui a le plus servi et ce qui l'a gênée : note-le dans `00_systeme/moi/memoire.md`.

## Si elle décroche

Un jour manqué ne se rattrape pas en double : reprends simplement là où elle en était. Après 3 jours sans nouvelle, le brief du matin peut le lui rappeler, une seule fois, sans insister.
