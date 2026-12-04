---
name: vues
description: Crée et affiche des vues sur mesure dans l'interface du Brain — tableau, kanban, calendrier, cartes de chiffres — à partir des tableaux du Brain, comme un petit ERP interne. À utiliser pour « montre-moi mon pipeline », « fais-moi une vue de mes clients », « affiche mes contenus en calendrier », « je veux un tableau de bord de… ».
---

# Les vues de l'interface

À ne pas confondre avec le cockpit d'une entreprise (son site, skill `cockpit-entreprise`) : une entreprise reliée à son cockpit y a déjà ses vues, ses clients et ses ventes. Une vue du Brain sert aux tableaux qui vivent dans le Brain.

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

Une vue est une **façon de regarder un tableau** du Brain. Elle ne copie aucune donnée : elle se met à jour toute seule. Une vue = un petit fichier `02_partage/vues/<nom>.json`, que l'interface affiche dans l'onglet « Vues ».

## Créer une vue

1. **Quel tableau ?** `brain donnees tables` montre ceux qui existent (`idees`, `contenus`, `taches`, `clients`, `opportunites`, `ventes`…). Le tableau n'existe pas : crée-le d'abord avec `donnees-erp`.
2. **Quelle forme ?**
   | Forme | Pour | Réglages |
   | --- | --- | --- |
   | `tableau` | une liste à trier | `colonnes`, `tri` |
   | `kanban` | des étapes à faire avancer | `grouper_par`, `ordre` |
   | `calendrier` | ce qui a une date | `date` |
   | `chiffres` | des totaux en un coup d'œil | `chiffres` |
3. **Écris le fichier** :

```json
{
  "nom": "pipeline",
  "titre": "Mon pipeline de ventes",
  "icone": "🤝",
  "tableau": "opportunites",
  "type": "kanban",
  "filtres": ["domaine=entreprise-mon-ecole", "statut!=perdu"],
  "colonnes": ["titre", "client", "montant", "prochaine_action"],
  "grouper_par": "statut",
  "ordre": ["nouveau", "contacte", "proposition", "gagne"],
  "tri": "-montant",
  "chiffres": [
    { "titre": "En cours", "calcul": "somme", "champ": "montant", "unite": "€" },
    { "titre": "Opportunités", "calcul": "compte" }
  ]
}
```

- `filtres` : comme `brain donnees lister` (`champ=valeur`, `champ!=valeur`, `champ~texte`).
- `tri` : un champ, avec `-` devant pour l'ordre décroissant.
- `chiffres` : `compte`, `somme` ou `moyenne` (avec `champ`). Ils s'affichent en cartes au-dessus de toute forme de vue.

4. **Montre-la** : `brain interface` si l'interface ne tourne pas, onglet « Vues ». Demande ce qu'elle veut changer et ajuste le fichier.

## Dans l'interface, elle peut

Trier, filtrer, changer le statut d'une ligne dans un kanban, ajouter une ligne. Ces changements s'écrivent dans le tableau du Brain, comme si tu l'avais fait avec `brain donnees`.

## Les vues de départ à proposer

- **Mes priorités** : `taches`, kanban par `statut`.
- **Mon calendrier de contenus** : `contenus`, calendrier sur `date_prevue`.
- **Mes idées** : `idees`, tableau trié par `-signal`.
- **Mes clients** et **Mon pipeline**, quand les tableaux `clients` et `opportunites` existent.

## Règles

- Une vue par question qu'elle se pose vraiment. Dix vues que personne n'ouvre sont du bruit : propose d'archiver celles qui ne servent plus.
- Jamais de tableau sensible (finances perso, santé) dans une vue : ces parties ne sont pas des tableaux partagés.
- Pas de montant inventé : une vue montre ce qui est dans le tableau, rien de plus.
