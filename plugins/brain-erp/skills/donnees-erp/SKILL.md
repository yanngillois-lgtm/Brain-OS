---
name: donnees-erp
description: Crée et tient les tableaux de gestion de l'entreprise — clients, opportunités, ventes, dépenses, produits, prestataires — et les relie entre eux. À utiliser pour « ajoute ce client », « crée un tableau de… », « importe mon fichier de clients », « quelles opportunités sont en cours ? ».
---

# Les données de gestion

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Un tableau = un fichier `02_partage/donnees/<nom>.jsonl`, une ligne par élément. Chaque ligne porte son `domaine` : un seul tableau `clients` pour toutes les entreprises.

## Les tableaux de base

| Tableau | Une ligne = | Champs utiles |
| --- | --- | --- |
| `clients` | un client ou un prospect | `nom`, `type` (prospect, client, ancien), `domaine`, `email`, `source`, `offres`, `depuis`, `fiche` (lien vers `02_partage/reseau/`) |
| `opportunites` | une vente possible | `titre`, `client`, `domaine`, `offre`, `montant`, `statut` (nouveau, contacte, proposition, gagne, perdu), `prochaine_action`, `date_relance` |
| `ventes` | une vente faite | `date`, `client`, `domaine`, `offre`, `montant`, `source_paiement`, `facture` |
| `depenses` | une dépense de l'entreprise | `date`, `domaine`, `fournisseur`, `categorie`, `montant`, `recurrent` |
| `produits` | une offre au catalogue | `nom`, `domaine`, `prix`, `type`, `statut` |
| `prestataires` | un prestataire | `nom`, `metier`, `domaine`, `tarif`, `fiche` |

Ne crée que ceux dont elle a besoin aujourd'hui. Un tableau vide n'aide personne.

**Une entreprise qui a son cockpit** (`brain cockpits lister`) y garde ses clients, opportunités, ventes et offres : le Brain n'en tient pas de copie, et le moteur refuse d'en ajouter pour elle. Pour les voir : skill `cockpit-entreprise`. Ces tableaux servent aux entreprises sans cockpit.

## Les gestes

- **Ajouter** : `brain donnees ajouter <tableau> '<json>'` (ou `@fichier` pour plusieurs lignes). Dans `clients`, deux lignes de même nom sont un doublon : le moteur le signale au lieu de recopier.
- **Chercher** : `brain donnees lister <tableau> statut=proposition domaine=<domaine>`.
- **Modifier** : `brain donnees modifier <tableau> <id> '<json>'`.
- **Retirer** : `brain donnees retirer <tableau> <id>` (la ligne va à la corbeille du tableau).
- **Voir les tableaux** : `brain donnees tables`.

## Relier

Une ligne en cite une autre par son `id` ou son nom exact : une vente cite son client, une opportunité gagnée devient une vente (propose-le, ne le fais pas seul). Une personne garde sa fiche dans `02_partage/reseau/` ; le tableau `clients` y renvoie, il ne la recopie pas.

## Importer un fichier

Elle te donne un export (CSV, Excel) : lis-le, montre les 5 premières lignes et la correspondance des colonnes que tu proposes, attends son accord, puis ajoute. Dis combien de lignes ont été ajoutées et combien étaient des doublons. Range l'original dans `02_partage/donnees/imports/`.

Un outil connecté fait foi (l'outil de paiement pour les ventes) : préfère le lire avec `tableau-de-bord` plutôt que de recopier ses données à la main.

## Règles

- **Données de clients = données personnelles.** Seulement ce qui sert la relation commerciale. Jamais de numéro de carte, de compte ou de pièce d'identité, jamais de donnée de santé. Voir `rgpd-clients`.
- Ces tableaux aident à piloter : ils ne remplacent pas la comptabilité. Les factures officielles se font dans un outil prévu pour (`facturation-electronique`).
- Un montant vient d'une source (l'outil, une facture, ce qu'elle dit) : note laquelle dans `source`.
- Pour les regarder autrement qu'en liste : skill `vues`.
