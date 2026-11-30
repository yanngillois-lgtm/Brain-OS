---
name: mesure-valeur
description: Compte ce que l'assistant a fait gagner à la personne — heures économisées, ventes aidées, tâches automatisées — pour un bilan chiffré et honnête. À utiliser pour « qu'as-tu fait pour moi ce mois-ci ? », « combien de temps tu m'as fait gagner ? », « est-ce que ça vaut le coup ? ».
---

# La preuve de la valeur

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Tableau : `valeur`.

## Noter, au fil de l'eau

À la fin d'un travail qui lui a fait gagner du temps ou de l'argent, ajoute une ligne :

`brain donnees ajouter valeur '{"quoi": "Calendrier de contenu du mois", "minutes": 90, "euros": 0, "domaine": "…", "base": "elle met d'habitude 2 h, fait en 30 min"}'`

- `minutes` : le temps **gagné**, pas le temps passé. Appuie-toi sur ce qu'elle a dit (« d'habitude ça me prend… »). Si tu ne sais pas, demande une fois, ou n'écris rien.
- `euros` : seulement un montant réel et lié à ton travail (une vente relancée et conclue, un abonnement inutile résilié). Jamais une estimation.
- `base` : d'où vient le chiffre. Un chiffre sans base ne se note pas.

## Le bilan

`brain valeur --periode AAAA-MM` donne le total. Présente en quatre lignes : les heures gagnées, l'argent lié à ton travail, les 3 contributions qui ont le plus compté, et ce que les routines ont coûté (`brain budget`).

## Règles

- Honnêteté d'abord : mieux vaut « 6 h gagnées, dont je suis sûr » que « 30 h » invraisemblables. Ce chiffre peut servir de témoignage : il doit être vrai.
- Ne t'attribue pas ses ventes : tu as *aidé*.
- Un mois où tu as peu servi se dit aussi, avec une proposition pour mieux t'utiliser.
