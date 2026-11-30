---
name: journal
description: Écrit le journal de fin de session — ce qui a été fait et dit, les décisions, les tâches, les idées — et range chaque élément à sa place pour que la session suivante reprenne au bon endroit. À utiliser pour « à demain », « on s'arrête là », « journal du jour », à la fin de toute session de travail, ou pour « qu'est-ce qu'on a fait hier ? ».
---

# Le journal de session 📓

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## À la fin d'une session

Fais-le de toi-même quand elle dit « à demain » ou « on s'arrête », ou quand le travail est terminé. N'attends pas qu'elle le demande.

1. `brain journal session --titre "<le sujet principal>"` : le moteur crée le fichier et te donne son chemin.
2. Remplis chaque partie, court et précis :
   - **Ce qui a été fait** : les résultats, pas le récit.
   - **Ce qui a été dit d'important** : ses mots quand ils comptent.
   - **Décisions prises** : chacune va aussi dans le `decisions.md` qu'elle concerne (skill `decisions`).
   - **Fichiers créés ou modifiés**.
   - **Tâches repérées** : chacune va dans le tableau `taches` (skill `a-faire`).
   - **Idées repérées** : chacune va dans `idees` ou `contenus` (skill `idees`).
   - **Questions restées en suspens**.
   - **Pour reprendre la prochaine fois** : une ou deux phrases. C'est la partie la plus utile.
3. Ce qu'elle t'a appris sur elle (une préférence, une correction) : skill `memoire`.
4. `brain synchroniser`.

Dis-lui en une ligne ce qui est noté. Ne récite pas le journal.

## Au début d'une session

`brain journal dernieres`, lis « Pour reprendre la prochaine fois » de la plus récente, et dis en une phrase où on en était.

## Règles

- Une session par fichier. Plusieurs sessions le même jour : le moteur les numérote.
- Rien de sensible dans le journal si elle n'a pas donné l'accord correspondant : note « sujet personnel abordé » sans le détail.
- Le journal ne remplace pas la mémoire ni les décisions : il dit ce qui s'est passé, eux disent ce qui reste vrai.
