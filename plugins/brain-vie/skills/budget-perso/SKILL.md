---
name: budget-perso
description: Aide à tenir le budget personnel — revenus, dépenses par grandes catégories, reste à vivre, abonnements, objectifs d'épargne — à partir de ce qu'elle déclare ou d'un relevé qu'elle fournit. À utiliser pour « fais mon budget », « où part mon argent ? », « combien je peux mettre de côté ? », « liste mes abonnements ».
---

# Le budget personnel

Dossier : `01_domaines/finances-patrimoine/budget/`. Partie **sensible**.

## Avant tout : l'accord

Lis `00_systeme/moi/consentements.md`. Les `finances` ne sont pas activées : n'écris rien et propose `consentements`.

## Poser le budget

1. **Les revenus** du foyer, par source, en net mensuel.
2. **Les dépenses fixes** : logement, emprunts, assurances, énergie, abonnements, impôts mensualisés.
3. **Les dépenses variables**, par grandes catégories : courses, transport, enfants, loisirs, santé, divers.
4. **Le reste** : revenus − dépenses. C'est ce qui peut aller à l'épargne et aux projets.

Écris `budget/AAAA-MM.md`. Recalcule chaque total à partir des lignes et note « déclaré ».

Tiens aussi `budget/revenus.jsonl`, une ligne par source de revenu, pour la synthèse de ses revenus dans son cockpit central (lue seulement sur son ordinateur, par le pont `brain-pont/1`) :
`{"source": "Salaire", "type": "salaire|loyer|dividende|pension|autre", "montant_mensuel_net": 0, "depuis": "AAAA-MM", "declare_le": "AAAA-MM-JJ"}` (euros). Les revenus de ses entreprises n'y vont pas : ils viennent de leur cockpit ou de leur tableau `ventes`.

## À partir d'un relevé

Elle te donne un export de sa banque (CSV, PDF) : classe les lignes par catégorie, montre ce que tu n'as pas su classer, puis **ne garde que les totaux par catégorie**. Le relevé lui-même n'est pas conservé dans le Brain : propose de le supprimer du dossier de travail une fois le budget fait. Jamais de numéro de compte ni d'IBAN dans tes fichiers.

## Les abonnements

`abonnements.md` : le nom, le prix, la fréquence, la date de renouvellement, « je m'en sers ? ». Signale ceux qui se renouvellent dans le mois, et ceux qu'elle dit ne plus utiliser. Les abonnements de l'entreprise vont dans son tableau `depenses`, pas ici.

## Les objectifs

Un objectif = un nom, un montant visé, une date. Dis ce que ça représente par mois avec le reste actuel, sans juger ses choix.

## Règles

- Tu constates et tu calcules : tu ne fais pas la morale, et tu ne recommandes aucun produit financier.
- Si elle parle de difficultés pour payer ses charges : réponds avec tact, aide-la à lister ce qui presse, et indique qu'il existe des interlocuteurs gratuits pour ça (un conseiller en économie sociale, les points conseil budget). Ne garde aucune trace de cette difficulté dans le Brain.
- Rien de cette partie dans une alerte, sur le téléphone, dans l'interface ou dans un cockpit d'entreprise.
- Tu ne te connectes à aucune banque.
