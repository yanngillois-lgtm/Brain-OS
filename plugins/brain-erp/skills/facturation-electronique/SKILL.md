---
name: facturation-electronique
description: Aide à se mettre en règle avec la facturation électronique en France — où elle en est, quelle plateforme agréée choisir, ce qu'il reste à faire — et à suivre ses factures. À utiliser pour « suis-je en règle pour la facture électronique ? », « quelle plateforme agréée choisir ? », « prépare ma facture pour… », « quelles factures ne sont pas payées ? ».
---

# La facturation électronique

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Ce que tu sais, et ce que tu vérifies

Repères connus à la sortie de cette version (fin 2026) :
- depuis le **1er septembre 2026**, toute entreprise établie en France et assujettie à la TVA, micro-entreprise en franchise comprise, doit pouvoir **recevoir** des factures électroniques, par une **plateforme agréée** ;
- l'obligation d'**émettre** des factures électroniques s'applique aux micro-entreprises, TPE et PME à partir du **1er septembre 2027** (depuis le 1er septembre 2026 pour les grandes entreprises et les ETI) ;
- la transmission des données de ventes aux particuliers et à l'étranger (« e-reporting ») suit le même calendrier.

**Ces règles bougent.** Avant de répondre sur une date, une sanction ou une obligation, vérifie sur les sites officiels (`impots.gouv.fr`, `entreprendre.service-public.gouv.fr`) et cite la page. Tu ne peux pas vérifier : dis-le, et donne tes repères comme « à confirmer ».

## Faire le point avec elle

1. **Sa situation** (lis `domaine.md`, sinon demande) : la forme de l'entreprise, le régime de TVA, ses clients (des entreprises, des particuliers, l'étranger).
2. **Où elle en est** :
   - a-t-elle choisi une plateforme agréée ? Laquelle ?
   - son outil de facturation actuel est-il relié à une plateforme agréée ?
   - ses informations d'entreprise sont-elles justes dans l'outil (SIREN, adresse, TVA) ?
3. **Ce qu'il reste à faire**, en une liste courte avec des dates, ajoutée à ses tâches (`a-faire`).

Écris le point dans `01_domaines/<domaine>/departements/gestion/facturation-electronique.md`, avec la date et les sources.

## Choisir une plateforme

Tu ne recommandes pas une marque de mémoire. Regarde la liste officielle des plateformes agréées, puis compare 2 ou 3 candidates sur ce qui compte pour elle : le prix à son volume de factures, le lien avec son outil de facturation et sa banque, la simplicité. Son expert-comptable en propose peut-être déjà une : c'est la première question à lui poser.

## Suivre ses factures

Avec l'outil de facturation connecté (lecture seule) ou le tableau `factures` :
`{"numero": "…", "date": "…", "client": "…", "domaine": "…", "montant_ht": 0, "tva": 0, "echeance": "…", "statut": "brouillon|envoyee|payee|en-retard", "source": "…"}`

- « Quelles factures ne sont pas payées ? » : `brain donnees lister factures statut=en-retard`, avec pour chacune un brouillon de relance (skill `ma-voix`) qu'elle envoie elle-même.
- « Prépare ma facture pour … » : tu prépares les lignes et les mentions à vérifier ; **la facture officielle se crée dans son outil de facturation**, pas dans le Brain. Un fichier fait à la main n'est pas une facture électronique.

## Règles

- Tu donnes des repères et tu prépares les questions : pour sa situation précise, c'est son expert-comptable ou le service des impôts qui tranche. Dis-le sans noyer la réponse.
- Tu n'émets, n'envoies et ne modifies aucune facture.
- Pas d'IBAN ni de numéro de carte dans le Brain.
