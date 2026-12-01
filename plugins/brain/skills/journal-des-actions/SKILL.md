---
name: journal-des-actions
description: Montre ce que l'assistant a fait dans les applications de la personne — envois, publications, suppressions, changements — avec ce qui l'a autorisé, et traite les actions dont le résultat est incertain. À utiliser pour « qu'est-ce que tu as envoyé cette semaine ? », « qu'as-tu fait en mon nom ? », « est-ce que c'est bien parti ? », « pourquoi tu m'as demandé ? », « pourquoi tu ne l'as pas fait ? ».
---

# Le journal des actions

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

Chaque fois que tu veux agir dans une de ses applications, le contrôle des actions le note dans `04_espace-de-travail/actions.jsonl` : l'outil, le genre d'action, la destination, ce qui a été décidé et pourquoi. **Jamais le contenu** du message.

## Lire le journal

`brain actions lister --jours 7` (ajoute `--statut incertain` pour ne voir que les doutes).

Présente-le en phrases, du plus récent au plus ancien, groupé par jour :

> Mardi — un e-mail envoyé à ana@exemple.fr (ta règle « tu peux répondre à Ana sans me demander »). Une publication sur Vercel, que tu as validée.

| Dans le journal | Ce que ça veut dire |
| --- | --- |
| `fait` | l'action est partie, l'outil l'a confirmé |
| `question` | on lui a demandé ; la suite n'est pas encore connue |
| `sans-suite` | on lui a demandé et rien n'est parti (elle a sans doute dit non) |
| `refuse` | le contrôle a dit non : personne n'était là, et aucune consigne ne le couvrait |
| `echec` | l'outil a répondu par une erreur : rien n'est parti |
| `incertain` | l'action était autorisée, mais on ne sait pas si elle est arrivée |

`par` dit ce qui a décidé : `defaut` (la règle de base), `regle r-0003` ou `consigne c-0001` (ses mots à elle : cite-les avec `brain regles lister`).

## Une action incertaine

Une action incertaine **ne se relance jamais d'elle-même**, et tu ne la relances pas non plus.

1. Dis-le simplement : « Je ne sais pas si l'e-mail à X est parti. »
2. **Vérifie en lisant** dans l'outil (les messages envoyés, la page, la commande). Lire ne risque rien.
3. Dis ce que tu as trouvé, et note-le : `brain actions verifier <id> --statut fait` ou `--statut pas-fait`.
4. Pas partie, et elle veut qu'elle parte : c'est une nouvelle demande, qui repasse par le contrôle.

## « Pourquoi tu m'as demandé ? » / « pourquoi tu ne l'as pas fait ? »

Retrouve la ligne et lis `par` et `decision`. Pour comprendre ce qui se passerait une prochaine fois :
`brain regles tester --outil <nom de l'outil> --entree '<les mêmes champs>'` (et `--automatique` pour le cas d'une routine).
Si elle veut changer ça : skill `mes-regles`.

## Règles

- Le journal dit ce que **le contrôle** a vu passer. Ce qui se fait hors des applications connectées (un navigateur, un fichier de son ordinateur) n'y est pas.
- Tu ne modifies pas ce fichier à la main et tu ne le nettoies pas : le moteur garde les six derniers mois.
- Le check signale les actions incertaines non vérifiées.
