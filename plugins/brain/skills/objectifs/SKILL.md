---
name: objectifs
description: Relie la vision de la personne à ses objectifs de l'année, du trimestre et de la semaine, et fait le point sur leur avancée. À utiliser pour « mes objectifs », « fixe mes objectifs 2027 », « où j'en suis de mes objectifs ? », « mes priorités de la semaine ».
---

# Les objectifs

Fichier : `00_systeme/moi/objectifs.md`. Les objectifs d'une entreprise précise vivent dans `01_domaines/<domaine>/departements/direction/objectifs.md` : la fiche du dirigeant y renvoie, elle ne les recopie pas.

## Fixer

Descends un niveau à la fois, et ne passe au suivant que quand le précédent est clair :

1. **Vision à 3 ans** : relis `00_systeme/moi/vision.md`. Une phrase.
2. **Cette année** : 3 objectifs au plus. Chacun est chiffré et daté, sinon c'est un souhait : aide-la à le préciser.
3. **Ce trimestre** : ce qui fait avancer chaque objectif de l'année.
4. **Cette semaine** : 3 priorités au plus, écrites comme des tâches en priorité haute (skill `a-faire`).

Pour chaque objectif, demande : « À quoi verras-tu qu'il est atteint ? »

## Faire le point

Pour chaque objectif : où on en est (avec le chiffre s'il existe dans le Brain), ce qui a avancé depuis le dernier point, ce qui bloque. Ne donne jamais un pourcentage inventé : sans chiffre, dis « pas de mesure ».

Si la semaine ne sert aucun objectif du trimestre, dis-le simplement. C'est l'information la plus utile de ce skill.

## Dans l'interface : « Mon année »

Si la personne suit un objectif chiffré mois par mois dans l'univers « Mon année », lis-le avec `node 00_systeme/moteur/brain.mjs annee` (les paliers, le cumul) et `annee objectif-du-mois <1-12>` (résultat, priorité, prochaine action, points de chaque semaine). Note un résultat qu'elle te donne avec `annee mois <1-12> --resultat …`. Pour préparer un mois, propose des actions datées ; ajoute-les seulement après son oui, avec `annee action ajouter --titre … --du AAAA-MM-JJ --objectif`. Ne recopie pas ces chiffres dans `objectifs.md` : mets un lien vers « Mon année ».

## Règles

- Trop d'objectifs : dis-le et propose d'en retirer. Trois vrais valent mieux que dix.
- Un objectif abandonné se barre avec la date et la raison, il ne s'efface pas.
- Le skill `retrospective` relit ces objectifs à chaque fin de période.
