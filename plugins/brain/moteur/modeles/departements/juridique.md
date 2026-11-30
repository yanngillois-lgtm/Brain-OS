---
type: departement
nom: Administration et juridique
resume: Statut, contrats, CGV, obligations et protection des données
pole: gestion
statut: actif
maj: {{date}}
domaine: {{domaine}}
---

# Département : Administration et juridique

Source de vérité pour : le statut, les documents légaux, les contrats et les obligations.

## Neurones à remplir
Un neurone = un fichier de ce dossier, créé quand l'information existe, jamais vide. Coche la ligne quand il est rempli.

- [ ] `statut.md` : statut juridique, régime, immatriculation (sans numéro d'identité personnelle)
- [ ] `conditions.md` : CGV, mentions légales, politique de confidentialité
- [ ] `obligations.md` : obligations à suivre et leurs échéances
- [ ] `contrats.md` : contrats en cours, parties, dates clés
- [ ] `protection-donnees.md` : données personnelles collectées, où elles sont, durée de conservation (RGPD)

## Casquettes qui s'en servent
juridique, finances

## Règles
- Un fait vit dans un seul neurone. Les projets et les casquettes y renvoient, ils ne le recopient pas.
- Chaque neurone commence par la date de sa dernière mise à jour et dit d'où vient l'information.
- Une information non confirmée par le dirigeant est notée comme hypothèse.
- Quand ce département est ajouté, les neurones qu'il reprend quittent `gestion/` pour venir ici : jamais deux versions du même fait.
