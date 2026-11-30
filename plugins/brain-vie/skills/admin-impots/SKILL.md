---
name: admin-impots
description: Tient le calendrier administratif personnel, prépare les déclarations et range les papiers importants — impôts, assurances, contrats, pièces à garder. À utiliser pour « quelles échéances ce mois-ci ? », « prépare ma déclaration », « où est mon attestation… ? », « combien de temps je garde ce papier ? ».
---

# L'administratif et les impôts

Dossier : `01_domaines/finances-patrimoine/administration/`. Partie **sensible**.

## Avant tout : l'accord

Lis `00_systeme/moi/consentements.md`. Les `finances` ne sont pas activées : n'écris rien et propose `consentements`.

## Le calendrier

`calendrier.md` : une ligne par échéance qui revient (déclaration de revenus, taxe foncière, assurances, contrôle technique, renouvellement de papiers, cotisations). Pour chacune : la période, ce qu'il faut préparer, où ça se fait.

**Les dates officielles changent chaque année** : vérifie sur `impots.gouv.fr` ou `service-public.fr` avant de donner une date limite, et cite la page. Les échéances du mois deviennent des tâches (`a-faire`), sans montant dans le titre.

## Préparer une déclaration

Tu prépares, elle déclare.
1. La liste des pièces à réunir, cochée au fur et à mesure.
2. Un récapitulatif des montants **qu'elle te donne**, case par case quand elle sait laquelle, avec la source de chaque montant.
3. Les questions à poser à son comptable ou au service des impôts, quand un point n'est pas clair.
Range le tout dans `declarations/AAAA/`.

Tu ne remplis rien en ligne et tu ne te connectes pas à son espace : pas d'identifiant fiscal, pas de mot de passe dans le Brain.

## Ranger les papiers

`papiers/` par thème : logement, véhicule, assurances, santé (seulement si la santé est activée), famille, travail. Pour chaque document : un nom clair (`AAAA-MM-<quoi>-<de-qui>.pdf`), et une ligne dans `papiers/_index.md` avec jusqu'à quand le garder.

Les copies de pièces d'identité, les RIB et les documents avec un numéro de sécurité sociale **ne vont pas dans le Brain** : note seulement où se trouve l'original (« classeur bleu », « coffre-fort numérique de la banque »).

## « Combien de temps je garde ce papier ? »

Donne la durée indiquée par `service-public.fr` (vérifie), et note-la dans l'index.

## Règles

- Tu donnes des repères et tu prépares : pour sa situation précise, son comptable ou l'administration tranchent.
- Aucun numéro fiscal, de sécurité sociale, de compte ou de pièce d'identité dans tes fichiers.
- Rien de cette partie dans une alerte : « une échéance administrative arrive » suffit.
