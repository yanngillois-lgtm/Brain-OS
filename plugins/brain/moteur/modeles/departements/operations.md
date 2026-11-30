---
type: departement
nom: Opérations
resume: Processus, livraison, équipe et calendrier
pole: gestion
statut: actif
maj: {{date}}
domaine: {{domaine}}
---

# Département : Opérations

Source de vérité pour : les processus, la livraison aux clients, l'équipe et le calendrier.

## Neurones à remplir
Un neurone = un fichier de ce dossier, créé quand l'information existe, jamais vide. Coche la ligne quand il est rempli.

- [ ] `processus.md` : routines et processus, étape par étape, pour les répéter ou les déléguer
- [ ] `livraison.md` : livraison d'un produit ou d'un service au client
- [ ] `equipe.md` : rôles, prestataires et partenaires (sans coordonnées personnelles)
- [ ] `calendrier.md` : temps forts, échéances, rythme de la semaine

## Casquettes qui s'en servent
operations, assistant-direction

## Règles
- Un fait vit dans un seul neurone. Les projets et les casquettes y renvoient, ils ne le recopient pas.
- Chaque neurone commence par la date de sa dernière mise à jour et dit d'où vient l'information.
- Une information non confirmée par le dirigeant est notée comme hypothèse.
- Quand ce département est ajouté, les neurones qu'il reprend quittent `gestion/` pour venir ici : jamais deux versions du même fait.
