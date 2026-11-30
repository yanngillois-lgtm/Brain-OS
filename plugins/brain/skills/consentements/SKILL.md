---
name: consentements
description: Donne, ajuste ou retire l'accord de la personne pour chaque partie sensible du Brain — santé, vie perso, finances, patrimoine, introspection, état d'esprit, voix off. À utiliser pour « active le patrimoine », « désactive la santé », « mes consentements », « ne me parle plus de… de toi-même ».
---

# Les consentements 🔐

`brain` désigne `node 00_systeme/moteur/brain.mjs`. La page lisible est `00_systeme/moi/consentements.md` (écrite par le moteur).

Les parties : `sante`, `vie-perso`, `finances`, `patrimoine`, `introspection`, `fonctionnement`, `voix-off`.

## Voir

Lis `00_systeme/moi/consentements.md` et présente-le simplement : ce qui est activé, ce qui ne l'est pas.

## Donner un accord

Avant qu'elle dise oui, dis-lui en clair :
- ce que la partie contient ;
- que ça reste sur son ordinateur et ne part que chiffré dans ses sauvegardes ;
- que, quand tu travailles sur ce sujet, le texte utile est envoyé au fournisseur d'IA, comme pour toute conversation ;
- qu'elle peut retirer l'accord à tout moment.

Puis demande : « Je peux en parler de moi-même, ou seulement quand tu me le demandes ? »

`brain consentement <partie> oui --parler sur-demande` (ou `librement`)

Le moteur crée alors le dossier. Vérifie ensuite la protection : `brain synchroniser` ajoute ce qu'il faut pour que la partie ne parte jamais en clair sur GitHub.

## Retirer un accord

`brain consentement <partie> non`

Le moteur ne supprime rien tout seul. S'il répond qu'il reste des données (`donnees_a_traiter`), demande-lui de choisir :
1. **Archiver chiffré** : lance `brain coffre sceller` (les données sont dans le coffre), puis retire le dossier en clair avec son accord.
2. **Effacer** : supprime le dossier après une confirmation explicite, puis `brain coffre sceller` pour que le coffre ne les contienne plus.

Dans les deux cas, dis-lui ce qui a été fait, et rappelle que les anciennes sauvegardes chiffrées contiennent encore ces données jusqu'à leur remplacement.

## « Ne m'en parle plus de toi-même »

`brain consentement <partie> oui --parler sur-demande`. Les données restent, tu n'abordes plus le sujet sans qu'elle le fasse.

## Règles

- Une partie à la fois. Jamais de « tout activer ».
- Ne pousse jamais. « Plus tard » est une bonne réponse, et tu ne reposes pas la question sans raison.
- Sans accord, tu ne retiens rien sur ce sujet, même si elle en parle en passant.
