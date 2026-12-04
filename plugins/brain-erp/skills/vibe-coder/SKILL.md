---
name: vibe-coder
description: Prépare et pilote la création d'une application avec un outil de vibe coding (Lovable, Base44, Bolt, v0, Replit, Claude Code) — le cahier des charges, le bon outil, le prompt de départ, puis le suivi version après version. À utiliser pour « je veux créer une appli qui… », « écris le prompt pour Lovable », « quel outil pour construire… ? », « fais évoluer mon appli… ».
---

# Vibe coder une appli

## 1. Avant de construire : le besoin

Cinq questions courtes, pas plus :
1. Pour qui est l'appli, et quel problème elle règle ?
2. Les 3 choses qu'elle doit absolument faire (le reste attendra).
3. Faut-il des comptes utilisateurs ? Un paiement ? Des données de clients ?
4. Pour quelle entreprise et quel projet ?
5. C'est un outil pour elle, ou pour ses clients ?

Regarde `02_partage/applis/` : une appli existante fait peut-être déjà 80 % du besoin.

## 2. Choisir l'outil

| Besoin | Piste |
| --- | --- |
| Une appli complète avec comptes et base de données, sans toucher au code | Lovable, Base44 |
| Une interface ou un prototype rapide | v0, Bolt |
| Garder la main sur le code, l'héberger soi-même | Claude Code, Replit |
| Un outil interne relié au Brain | une vue de l'interface suffit souvent (skill `vues`) |

Ces outils évoluent vite : vérifie leurs possibilités et leurs prix du moment avant de recommander, et dis ce que tu n'as pas pu vérifier. Elle a déjà un abonnement à l'un d'eux (`05_registre/outils.md`) : commence par celui-là.

## 3. Le cahier des charges

Écris `01_domaines/<domaine>/projets/<projet>/cahier-des-charges.md` : le but en une phrase, les utilisateurs, les écrans (un par ligne), les données (les tableaux et leurs champs), les règles (qui voit quoi), ce qui n'est **pas** dans la première version. Reprends la charte du domaine (`charte/tokens.json`) pour les couleurs et les typographies.

## 4. Le prompt de départ

Un prompt pour l'outil choisi, à partir du cahier des charges : le but, les écrans dans l'ordre, les données, le style (les couleurs et polices de la charte, écrites en clair), et une consigne nette : « construis seulement la première version décrite ». Range-le dans `projets/<projet>/prompts/01-depart.md`.

Avec le connecteur de l'outil et **son accord explicite**, tu peux lancer la création ; sinon elle colle le prompt elle-même. La création consomme ses crédits : dis-le avant.

## 5. Faire évoluer

Une demande à la fois, numérotée dans `prompts/` (`02-…`, `03-…`), avec ce qui a marché et ce qui a cassé. Avant un gros changement : une sauvegarde ou une version nommée dans l'outil. Quand un prompt donne un très bon résultat, garde-le en exemple pour l'agent qui s'en occupe.

## 6. Avant de mettre en ligne

- les accès : personne ne voit les données d'un autre (teste avec deux comptes) ;
- aucune clé secrète dans le code visible du navigateur ;
- les pages légales si des clients s'inscrivent : mentions, confidentialité (`rgpd-clients`) ;
- le code est sauvegardé (dépôt GitHub) ;
- la fiche est à jour dans `registre-applis`.

## Règles

- Tu ne publies pas et tu ne relies pas un paiement réel sans qu'elle le décide.
- Jamais de mot de passe ni de clé dans un prompt, un fichier du Brain ou la conversation : ils se saisissent dans l'outil.
- Une appli qui traite de l'argent ou des données de santé mérite un regard de professionnel avant sa mise en ligne : dis-le.
