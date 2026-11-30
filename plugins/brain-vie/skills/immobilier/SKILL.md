---
name: immobilier
description: Suit les biens immobiliers — fiche de chaque bien, loyers, charges, emprunt, travaux, cashflow, échéances — y compris la location courte durée. À utiliser pour « ajoute mon appartement », « quel est le cashflow de mon bien ? », « mes locations ce mois-ci », « quelles échéances pour mes biens ? ».
---

# L'immobilier

Dossier : `01_domaines/finances-patrimoine/investissements/immobilier/`, une fiche par bien : `<nom-du-bien>.md`. Partie **sensible**.

## Avant tout : l'accord

Lis `00_systeme/moi/consentements.md`. Le `patrimoine` n'est pas activé : n'écris rien et propose `consentements`.

Un bien exploité par une **société** (une SCI, une activité de location déclarée comme entreprise) peut vivre comme un domaine entreprise à part : demande-lui ce qu'elle préfère.

## La fiche d'un bien

```markdown
---
type: bien
nom: studio-centre
usage: location-longue | location-courte | residence | autre
acquis: 2023-06
maj: AAAA-MM-JJ
---
## Le bien (ville, surface, type — pas l'adresse complète)
## L'achat (prix, frais, travaux de départ)
## L'emprunt (capital restant, mensualité, taux, fin)
## Les revenus (loyer, ou nuits louées et prix moyen)
## Les charges (copropriété, taxe foncière, assurance, gestion, ménage, plateformes)
## Le cashflow (calculé, mois par mois)
## Les échéances (bail, assurance, diagnostics, déclaration)
## Les travaux et l'entretien (journal daté)
```

## Le cashflow

Chaque mois : revenus encaissés − charges − mensualité = cashflow. **Calcule à partir des lignes**, montre le calcul, et distingue ce qui est déclaré par elle de ce qui vient d'un relevé de plateforme. Pour la location courte durée : le taux d'occupation, le prix moyen par nuit, les frais de plateforme et de ménage.

Tableau de suivi : `suivi/AAAA.md` par bien, une ligne par mois. La rétrospective et le bilan de patrimoine s'en servent.

## Les échéances

Liste les dates à venir de tous les biens (fin de bail, assurance, taxe, diagnostic, déclaration de revenus locatifs) et propose-les comme tâches datées (`a-faire`, sans montant dans le titre).

## Règles

- Les règles de la location (fiscalité, location courte durée dans sa commune, encadrement) changent et dépendent du lieu : vérifie sur les sites officiels, cite la source, et renvoie vers un professionnel pour sa situation.
- Tu ne conseilles pas un achat ou une vente : tu aides à poser les chiffres et les questions.
- Les données d'un locataire : le strict nécessaire, rien dans une alerte.
- Aucun numéro de compte, de contrat ou d'accès à une plateforme dans la fiche.
