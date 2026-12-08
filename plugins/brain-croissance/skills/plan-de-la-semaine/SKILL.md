---
name: plan-de-la-semaine
description: Construit et tient la semaine de contenu d'une entreprise — ce qui est prévu jour par jour, ce qui reste à placer, le rythme tenu ou non, les conflits, et une proposition de plan. À utiliser pour « mes contenus de la semaine », « planifie ma semaine de contenu », « qu'est-ce que je publie cette semaine ? », « où en est mon rythme ? », et par la routine du plan de la semaine.
---

# La semaine de contenu

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Voir

- Toutes les entreprises, en compteurs : `brain croissance ensemble`.
- Une entreprise : `brain croissance semaine <entreprise> [--date AAAA-MM-JJ]` — sept jours, les contenus à placer, le rythme par plateforme (prévus sur objectif), les conflits.

Réponds court : ce qui est prévu, ce qui manque pour tenir le rythme, ce qui attend sa validation. Ne récite pas le tableau.

## Proposer un plan

`brain croissance plan <entreprise>` propose où poser les contenus qui n'ont pas de place, sans dépasser le rythme voulu, en les étalant sur la semaine. Il ne crée rien et dit ce qui manque (« il manque 2 contenus pour Instagram »), avec les idées qui pourraient les combler.

1. Montre la proposition et ce qui manque.
2. Elle est d'accord : `brain croissance plan <entreprise> --appliquer`.
3. Il manque des contenus : propose de transformer une idée (skill `idee-en-campagne`). N'impose pas un rythme qu'elle ne peut pas tenir : mieux vaut baisser l'objectif (`brain croissance regler`) que rater chaque semaine.

## Déplacer, retirer

- `brain croissance planifier <entreprise> <dc-…> --date … [--heure 18:00]` pose ou déplace (un contenu n'a qu'une place).
- `brain croissance retirer <entreprise> <pb-…>` l'enlève du plan.
- Un conflit signalé (deux contenus à moins de 3 heures sur le même réseau, la même campagne deux fois) : propose un autre créneau.

## En routine

Le lundi matin : pour chaque entreprise réglée, lis la semaine et le plan proposé, **n'applique rien**, et notifie en une phrase : « Semaine de <entreprise> : 3 contenus prêts à placer, il en manque 2 pour Instagram. »

## Règles

- Un contenu dans la semaine est **prévu**, pas publié. La publication vers les réseaux arrive avec la connexion des comptes ; d'ici là, elle poste elle-même.
- Tu ne valides pas un script ni un montage à sa place.
