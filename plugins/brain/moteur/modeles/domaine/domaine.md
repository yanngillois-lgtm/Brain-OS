---
type: domaine
type_domaine: entreprise
nom: "{{nom}}"
resume: {{resume}}
niveau: {{niveau}}
statut: actif
maj: {{date}}
---

# {{nom}}

{{resume}}

## Identité
- Activité :
- Clients visés :
- Statut juridique : {{statut_juridique}}
- Créée en :
- Site et réseaux :

## Niveau
- Niveau de maturité : {{niveau}} (🟢 starter · 🔵 structuration · 🟣 croissance · 🟠 scale)
- Prochaine marche : À remplir

## Où trouver quoi
- `departements/` : les faits de l'entreprise, rangés par département. C'est la source de vérité.
- `casquettes/` : les rôles durables (direction, marketing, ventes…). Chaque casquette a ses `agents/`, chaque agent ses `missions/`.
- `projets/` : les objectifs avec une fin, un dossier par projet.
- `charte/` : la charte graphique (créée par le skill `charte-graphique`).
- `ecosysteme.md` : l'arbre de l'écosystème IA de cette entreprise (créé par le skill `ecosysteme-ia`).
- `memoire.md` : ce que l'assistant a appris sur cette entreprise. `decisions.md` : les décisions et leurs raisons.

## État actuel
- Créée dans le Brain le {{date}}.
