---
name: charte-graphique
description: Importe, range et tient à jour la charte graphique de chaque entreprise à partir d'un site, d'un dépôt GitHub, d'un Design System Claude, de Figma ou de Canva, pour que tous les visuels la respectent. À utiliser pour « importe la charte de… », « voici mon site, récupère mes couleurs », « sauvegarde mon design system », « quelles sont mes couleurs ? ».
---

# La charte graphique

Dossier : `01_domaines/<domaine>/charte/`. Une charte par entreprise.

## 1. La première question, toujours

**« À quelle entreprise correspond cette charte ? »** Propose la liste de `05_registre/domaines.md`. Ne devine pas, même s'il n'y a qu'une entreprise évidente : confirme en une ligne.

## 2. Importer

| Source | Comment |
| --- | --- |
| L'adresse d'un site | Lis la page et ses feuilles de style : couleurs, typographies, rayons, espacements, boutons. Regarde la page d'accueil en priorité. |
| Un dépôt GitHub | Cherche la configuration du thème (`tailwind.config`, variables CSS, fichiers de tokens) et les composants de base. |
| Un Design System Claude | Lis l'artifact avec le connecteur d'artifacts s'il est disponible, sinon demande-lui de l'exporter. |
| Figma | Avec le connecteur Figma : les variables et les styles. |
| Canva | Avec le connecteur ou l'outil Canva : le kit de marque. |
| Des fichiers | Logos, PDF de charte, captures : lis-les et range les logos dans `charte/logos/`. |

Relève ce qui est **réellement utilisé**, pas tout ce qui existe : la couleur la plus fréquente pour les boutons compte plus qu'une couleur déclarée et jamais employée.

## 3. Ranger, au même format qu'un design system Claude

- `README.md` : la marque en quelques lignes, son ton visuel, ce qu'il faut et ne faut pas faire, d'où vient la charte et à quelle date.
- `tokens.json` : les couleurs (clair et sombre), avec leur rôle (`fond`, `texte`, `principale`, `accent`, `succes`, `alerte`), les typographies et leur échelle, les espacements, les rayons.
- `composants.md` : boutons, cartes, titres, formulaires, avec un petit aperçu en HTML pour chacun.
- `logos/` : les fichiers de logo, avec leurs règles d'usage dans le README.

Montre-lui un aperçu (une page avec les couleurs, les typographies et deux composants) et corrige ce qu'elle veut. Une couleur dont tu n'es pas sûr est notée « à confirmer ».

## 4. S'en servir

Tout ce qui se voit suit la charte du domaine concerné : les visuels, les vidéos, les pages, les vues de l'interface, le cockpit de l'entreprise. Ajoute le lien vers `charte/README.md` dans le `contexte.md` des agents qui créent du visuel. Pour l'interface de l'assistant : recopie les couleurs principales dans `00_systeme/interface.json`.

Exporter vers Claude, Figma ou Canva : avec le connecteur correspondant, à sa demande.

## Règles

- Tu importes **sa** marque. Reprendre les couleurs d'un site est une chose ; n'importe ni le logo, ni les illustrations, ni les polices payantes d'une marque qui n'est pas la sienne.
- Une police payante se note par son nom, avec une police de remplacement libre.
- La charte vit à un seul endroit : ailleurs, on y renvoie.
- Le logo, la couleur, le sigle, la phrase et le site affichés dans la page « Dirigeant » de l'interface vivent dans `charte/identite.json` et `charte/logos/logo.*`. La personne les règle avec « Personnaliser » sur la carte de l'entreprise ; toi, avec `brain identite <domaine> --couleur … --phrase … --site …`. Après un import de charte, propose d'y reporter sa couleur principale.
