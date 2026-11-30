---
name: reseau
description: Tient les fiches des personnes et des organisations qui comptent, l'historique des échanges et les engagements pris, et trouve qui peut aider. À utiliser pour « ajoute X à mon réseau », « qui peut m'aider pour… ? », « qu'est-ce que j'ai promis à… ? », « à qui je n'ai pas parlé depuis longtemps ? ».
---

# Le réseau

Dossier : `02_partage/reseau/`, avec `personnes/` et `organisations/`. Une personne, une fiche. Les modèles sont dans `00_systeme/moteur/modeles/reseau/`.

## Ajouter

1. **Cherche d'abord** si la fiche existe (par le nom, et par l'organisation). Si oui, complète-la.
2. Crée `personnes/<prenom-nom>.md` à partir du modèle. Remplis seulement ce qu'elle a dit : la catégorie (client, prospect, partenaire, mentor, prestataire, pair), son rôle, les entreprises concernées (`domaines`), ce qu'elle peut apporter et recevoir, et la `source`.
3. Une organisation : même chose dans `organisations/`, avec le lien vers ses personnes.

## Après un échange

Ajoute une ligne datée à l'historique : le sujet en quelques mots, et les engagements pris des deux côtés. Un engagement d'elle devient aussi une tâche (skill `a-faire`). Mets `dernier_contact` à jour.

## « Qui peut m'aider pour… ? »

Cherche dans `peut_aider_pour`, les rôles et les historiques. Propose 3 personnes au plus, avec pour chacune : pourquoi elle, la date du dernier échange, et ce qu'elle pourrait lui apporter en retour. Propose un brouillon de message (avec `ma-voix`) : elle l'envoie elle-même.

## Entretenir

« À qui je n'ai pas parlé depuis longtemps ? » : les fiches dont `dernier_contact` date de plus de 3 mois, classées par proximité. Les engagements non tenus : les cases non cochées des fiches.

## Règles

- **Seulement ce qui sert la relation.** Aucune donnée sensible sur une personne : santé, opinions, religion, vie privée, numéros d'identité ou de compte. Si elle t'en dicte une, ne la note pas et dis pourquoi.
- Chaque information a sa `source`.
- Une personne peut demander à ne plus figurer dans ses fichiers : « oublie cette personne » supprime vraiment la fiche (voir aussi `rgpd-clients`, pack ERP).
- Tu ne contactes personne : tu prépares.
