---
type: departement
nom: Finance
resume: Chiffres, charges, marge, prix et investissements
pole: gestion
statut: actif
maj: {{date}}
domaine: {{domaine}}
---

# Département : Finance

Source de vérité pour : les chiffres de l'entreprise, les charges, la marge et les investissements.

## Neurones à remplir
Un neurone = un fichier de ce dossier, créé quand l'information existe, jamais vide. Coche la ligne quand il est rempli.

- [ ] `chiffres.md` : chiffre d'affaires et résultat, mois par mois
- [ ] `couts.md` : charges fixes, abonnements, coût des outils
- [ ] `marges.md` : marge par offre, seuil de rentabilité
- [ ] `investissements.md` : investissements faits et prévus, retour attendu
- [ ] `impots.md` : régime fiscal, échéances, provisions à prévoir

## Casquettes qui s'en servent
finances, ceo

## Règles
- Un fait vit dans un seul neurone. Les projets et les casquettes y renvoient, ils ne le recopient pas.
- Chaque neurone commence par la date de sa dernière mise à jour et dit d'où vient l'information.
- Une information non confirmée par le dirigeant est notée comme hypothèse.
- Quand ce département est ajouté, les neurones qu'il reprend quittent `gestion/` pour venir ici : jamais deux versions du même fait.
