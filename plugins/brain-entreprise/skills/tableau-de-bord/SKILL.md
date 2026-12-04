---
name: tableau-de-bord
description: Donne les chiffres d'une entreprise — chiffre d'affaires, ventes, clients, indicateurs — à partir des outils connectés et des tableaux du Brain. À utiliser pour « mes chiffres du mois », « combien j'ai vendu ? », « comment va mon activité ? », « compare avec le mois dernier ».
---

# Le tableau de bord

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## D'où viennent les chiffres

Dans cet ordre :
0. **Le cockpit de l'entreprise**, si elle en a un (`brain cockpits lister`) : il fait foi. `brain cockpits etat <id> --periode 7j|30j|90j` ; les montants `eur` sont en centimes. Ne recalcule pas ses chiffres à partir d'un autre outil : deux sources pour un même chiffre, c'est deux chiffres différents.
1. **Un outil connecté** (`05_registre/outils.md`) : l'outil de paiement, la boutique, l'outil de formation. Interroge-le en lecture seule, sur la période demandée.
2. **Les tableaux du Brain** : `ventes`, `clients` (pack ERP), `contenus`.
3. **Ce qu'elle te dit** : note-le dans `departements/finances/chiffres.md` avec la date et « source : déclaré ».

Aucune source : dis-le et propose de connecter un outil. **Ne donne jamais un chiffre estimé comme s'il était mesuré.**

## Ce que tu présentes

Pour le domaine et la période demandés (le mois en cours par défaut) :
- le chiffre d'affaires, le nombre de ventes, le panier moyen ;
- les 3 offres qui vendent le plus ;
- les nouveaux clients ;
- la comparaison avec la période d'avant, en valeur et en pourcentage ;
- un fait marquant et une question à se poser.

Recalcule les totaux à partir des lignes : ne recopie pas un total sans le vérifier. Indique la source et la date de chaque chiffre.

Plusieurs entreprises : une ligne par entreprise, puis le total. Ne mélange pas leurs chiffres.

## Garder la trace

Écris le point du mois dans `01_domaines/<domaine>/departements/finances/chiffres.md` (ou `gestion/` si le département finances n'existe pas) : c'est ce que la rétrospective relira.

## Règles

- Lecture seule : tu ne rembourses, ne factures et ne modifies rien dans l'outil de paiement.
- Les montants restent dans le Brain et dans la conversation : pas dans une alerte sur le téléphone, sauf si elle l'a demandé.
- Tu donnes des faits et des calculs. Une décision d'investissement ou de fiscalité se prend avec un professionnel.
