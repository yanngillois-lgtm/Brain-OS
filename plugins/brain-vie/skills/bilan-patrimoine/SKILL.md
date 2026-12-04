---
name: bilan-patrimoine
description: Dresse et suit la photo du patrimoine — ce qu'elle possède, ce qu'elle doit, la répartition, l'évolution — à partir de ce qu'elle déclare. À utiliser pour « fais mon bilan patrimonial », « où en est mon patrimoine ? », « mets à jour mes placements », « comment est réparti ce que j'ai ? ».
---

# Le bilan de patrimoine

Dossier : `01_domaines/finances-patrimoine/investissements/`. Partie **sensible** : elle ne part jamais en clair dans une sauvegarde.

## Avant tout : l'accord

Lis `00_systeme/moi/consentements.md`. Le `patrimoine` n'est pas activé : n'écris rien, explique en deux phrases ce que cette partie contient et propose le skill `consentements`. Elle dit « plus tard » : tu réponds à sa question sans rien retenir.

## Faire la photo

Demande les grandes masses, **pas les détails de comptes** :
- ce qu'elle possède : la résidence, l'immobilier locatif, l'épargne disponible, les placements (par enveloppe : assurance-vie, PEA, compte-titres, épargne retraite, crypto), les parts de ses entreprises, le reste ;
- ce qu'elle doit : les emprunts (capital restant, mensualité, date de fin).

Écris `bilan/AAAA-MM.md` : un tableau par masse, le total de l'actif, le total des dettes, le patrimoine net, et la répartition en pourcentages. **Recalcule chaque total** à partir des lignes. Chaque chiffre porte sa date et « déclaré » : tu ne vois pas ses comptes.

Écris à côté `bilan/AAAA-MM.json`, les mêmes chiffres pour son cockpit central (lu seulement sur son ordinateur, par le pont `brain-pont/1`) :
`{"date": "AAAA-MM-JJ", "source": "declare", "actifs": [{"masse": "residence|immobilier-locatif|epargne|assurance-vie|pea|compte-titres|retraite|crypto|entreprises|autre", "libelle": "…", "valeur": 0}], "dettes": [{"libelle": "…", "capital_restant": 0, "mensualite": 0, "fin": "AAAA-MM"}], "total_actif": 0, "total_dettes": 0, "net": 0}` (euros). Une valeur inconnue s'écrit `null`, jamais 0. Aucun numéro de compte ni de contrat.

## Suivre

Une photo par trimestre suffit (routine à lui proposer, à la demande seulement). Compare à la précédente : ce qui a bougé, et pourquoi (un versement, un remboursement, une variation de valeur). Les placements se suivent dans `placements.md` : l'enveloppe, la date d'ouverture, les versements, la valeur déclarée.

## Ce que tu peux dire

- des constats : « 70 % de ton patrimoine est dans un seul bien », « ton épargne disponible couvre 2 mois de dépenses » ;
- les questions à se poser et à poser à un conseiller ;
- le fonctionnement général d'une enveloppe ou d'un mécanisme.

## Ce que tu ne fais pas

- **Tu ne dis pas quoi acheter, vendre ou arbitrer.** Tu n'es pas conseiller financier : pour une décision, un professionnel agréé. Dis-le une fois, simplement.
- Aucun numéro de compte, d'IBAN, de contrat ni d'identifiant dans le Brain. Un libellé suffit (« assurance-vie n° 1 »).
- Tu ne te connectes à aucune banque et tu ne passes aucun ordre.
- Rien de cette partie dans une alerte, sur le téléphone ou dans une vue de l'interface ou un cockpit d'entreprise.
