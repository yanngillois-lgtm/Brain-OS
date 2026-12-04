---
name: registre-applis
description: Tient le registre de toutes les applications créées avec des outils de vibe coding (Lovable, Base44, Bolt, v0, Replit, Claude Code…) — où elles sont, à quoi elles servent, leur état, leurs accès — et les ouvre depuis l'interface. À utiliser pour « liste mes applis », « ajoute mon appli Lovable », « où en est mon appli… ? », « quelles applis je paie ? ».
---

# Le registre des applis

Dossier : `02_partage/applis/`. Une appli, une fiche `02_partage/applis/<nom>.md`. L'interface les affiche dans l'onglet « Applis », avec un bouton pour les ouvrir.

## Une fiche

```markdown
---
type: appli
nom: espace-membre
titre: Espace membre de l'école
plateforme: lovable        # lovable | base44 | bolt | v0 | replit | claude-code | autre
domaine: entreprise-mon-ecole
projet: accueil-client
statut: en-ligne           # idee | en-construction | en-ligne | en-pause | arretee
adresse: https://…
adresse_edition: https://…
depot: https://github.com/…
donnees: supabase          # où vivent les données
cout_mensuel: 25
utilisateurs: clients      # moi | equipe | clients | public
maj: 2026-01-15
---

## À quoi elle sert
## Ce qu'elle fait aujourd'hui
## Ce qui reste à faire
## Comment elle est reliée au reste (paiement, e-mails, automatisations)
## Les accès : qui a un compte admin, et où est rangé le mot de passe (jamais ici)
```

## Remplir le registre

1. **Avec les connecteurs** quand ils existent (Lovable, Base44, Vercel, Supabase) : liste ses projets et propose de créer les fiches. Lecture seule.
2. **Sinon avec elle** : le nom, la plateforme, l'adresse, à quoi ça sert. Trois questions, pas plus.
3. Rattache chaque appli à son entreprise et, si possible, à un projet. Ajoute la brique correspondante dans `ecosysteme.md` du domaine (skill `ecosysteme-ia`).

## Faire le point

« Où en sont mes applis ? » : pour chacune, l'état, la date de la dernière mise à jour, le coût, et ce qui cloche :
- une appli en ligne sans sauvegarde de son code (pas de `depot`) ;
- une appli que personne n'a ouverte depuis 3 mois et qui coûte encore ;
- deux applis qui font la même chose ;
- une appli qui garde des données de clients sans page de confidentialité (voir `rgpd-clients`).

Le total des `cout_mensuel` va dans le point budget.

## Règles

- **Aucun mot de passe, aucune clé dans la fiche.** On note seulement où le secret est rangé (le gestionnaire de mots de passe).
- Tu ne publies, ne supprimes et ne modifies aucune appli depuis ce skill : pour construire ou changer, c'est `vibe-coder`.
- Le code de l'appli vit dans son dépôt ou sur sa plateforme : le Brain garde la fiche et le lien, pas une copie du code.
