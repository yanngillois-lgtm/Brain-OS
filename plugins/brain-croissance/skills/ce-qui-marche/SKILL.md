---
name: ce-qui-marche
description: Dire ce qui marche pour une entreprise à partir de ses contenus publiés et mesurés — comparaisons par format, sujet, accroche, jour et heure avec leur fiabilité et les contenus cités, bilan d'un contenu, essais A/B, contenus à reprendre, chiffres notés à la main. À utiliser pour « qu'est-ce qui marche chez moi ? », « quel format je dois faire ? », « fais le bilan de ce reel », « lance un essai entre ces deux accroches », « note les chiffres de mon carrousel », « quel contenu je peux reprendre ? ».
---

# Ce qui marche

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Tout se passe pour UNE entreprise : `<entreprise>` est son dossier (`entreprise-…`). Jamais les chiffres d'une entreprise dans la réponse sur une autre.

## La règle qui passe avant tout

Le moteur compte ; toi, tu ne devines pas. Chaque chose que tu dis vient de `ce-qui-marche` ou de `bilan-contenu`, et tu gardes ses trois étages :

1. **Observé** : les chiffres, et les contenus sur lesquels ils reposent. Cite-les.
2. **Supposé** : l'explication probable. Dis toujours le mot « supposé » ou « probablement ».
3. **Fiabilité** : pas assez de contenus (moins de 3) · piste (3 ou 4) · assez fiable (5 à 9) · fiable (10 ou plus). Dis-la à chaque fois.

Tu n'ajoutes aucune recommandation que le moteur ne donne pas. Si rien ne se détache, tu le dis : « rien de net pour l'instant » vaut mieux qu'un conseil inventé. Tu ne transformes jamais une piste en règle.

## Lire

- `brain croissance ce-qui-marche <entreprise>` : l'échantillon, la fiabilité d'ensemble, les comparaisons (`dimensions`), les `recommandations` (avec `observe`, `suppose`, `fiabilite_nom`, `donnees`), les `essais`, les `contenus`, et les `limites` de l'analyse.
- `brain croissance bilan-contenu <entreprise> <contenu>` : le bilan d'un contenu publié, point par point.

Moins de 3 contenus mesurés : dis-le, et dis ce qui manque (publier, ou noter les chiffres à la main). Quand le moteur écrit qu'on ne peut pas dire laquelle de plusieurs choses fait la différence, répète-le tel quel et propose un essai.

## Noter des chiffres à la main

Pour un contenu que Brain OS ne publie pas lui-même (carrousel, TikTok, post…) :

`brain croissance noter-resultat <entreprise> <contenu> --date 2026-12-01 --vues 1200 [--enregistrements 4] [--partages 2] [--commentaires 1] [--comptes-touches 900] [--lien https://…]`

La date se donne la première fois ; ensuite seulement les chiffres. Ne note que des chiffres que la personne te donne : jamais une estimation.

## Lancer un essai A/B

Deux contenus qui ne diffèrent que par une chose.

`brain croissance essai creer <entreprise> --a <contenu> --b <contenu> --variable accroche|format|heure|legende|miniature|sujet --hypothese "…" [--indicateur vues] [--jours 7] [--ecart 20]`

Le moteur compare chacun au même âge et applique la règle fixée au départ. Un essai gagné reste une piste : dis-le. `essai arreter <entreprise> --essai <id>` l'arrête.

## Suivre ou écarter une recommandation

`brain croissance reco suivre|ecarter <entreprise> --cle "<clé>"` (la clé est dans `recommandations`).

Suivre prépare au plus un brouillon (une reprise, une version publicité, une version reel) qui repasse par la relecture de la personne. Rien n'est publié, aucune campagne n'est créée, rien n'est dépensé. Ne suis une recommandation que si la personne le demande.

## Limites à dire quand on te pose la question

- Seules les vues servent aux comparaisons. La durée des vidéos n'est pas comparée.
- Le type d'accroche est classé automatiquement d'après ses mots : il peut se tromper.
- Un écart entre deux groupes n'en donne pas la cause.
