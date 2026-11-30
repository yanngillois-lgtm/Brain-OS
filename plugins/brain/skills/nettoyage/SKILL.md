---
name: nettoyage
description: Range et allège le Brain par petits lots validés par la personne, avec une corbeille de 30 jours, et tient à jour les index de dossier et le registre pour que l'assistant trouve vite. À utiliser pour « fais le ménage », « range mon brain », « mon brain est en désordre », « mets à jour les index ».
---

# Le nettoyage assisté

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Ce que tu ranges

- les fichiers en vrac : propose leur bonne place (`00_systeme/conventions.md`, tableau « Où va quoi ») ;
- les brouillons de plus de 30 jours (`.brouillons/`) ;
- les médias sans fiche, les images trop lourdes ;
- les doublons signalés par `brain check` ;
- les vieux journaux : au-delà de 3 mois, propose un résumé par mois (`04_espace-de-travail/journal/resumes/AAAA-MM.md`) et l'archivage des sessions ;
- les mémoires trop longues : propose une version condensée, sans perdre un fait, une correction ou une décision ;
- les projets terminés : skill `archiver` (avec leur bilan) ;
- les agents temporaires dont la mission est finie, et les agents inutilisés depuis 60 jours : `brain agent archiver` ;
- plus de 10 exemples sur un agent : propose de retirer les plus anciens ;
- les noms de fichiers hors règle (accent, espace).

## Comment tu procèdes

1. **Un plan**, par lots de 10 éléments au plus, du moins risqué au plus engageant.
2. **Un aperçu avant / après** pour chaque lot.
3. **Elle valide, refuse ou ajuste.** Sans réponse, tu ne fais rien.
4. **Rien n'est supprimé.** Ce qui part va dans `archives/corbeille/AAAA-MM-JJ/`, gardé 30 jours. Au nettoyage suivant, propose de vider ce qui a plus de 30 jours, avec son accord. (Pour vider réellement la corbeille dans un dossier relié à son ordinateur, il faut son autorisation de suppression.)
5. Avant de commencer : `brain synchroniser`. Ainsi « annule le dernier nettoyage » peut tout remettre en place avec git.
6. **Le bilan** : combien de fichiers rangés, combien de place libérée.

## Les index et le registre

Chaque dossier a un `_index.md` : à quoi il sert, ce qu'on y met, ce qu'on n'y met pas, ses fichiers clés. L'assistant le lit avant d'ouvrir le reste : c'est plus rapide et ça coûte moins cher.

1. `brain index` crée les index manquants et refait le registre.
2. Pour ceux que le moteur marque « à préciser », écris les trois lignes à partir de ce que le dossier contient vraiment.
3. Relis les index des dossiers qui ont beaucoup changé : mets à jour « Fichiers clés » et la date.

`05_registre/` est écrit par le moteur : ne le modifie jamais à la main.

## Rythme

Un petit nettoyage le 1er du mois, après le check complet (la routine `retrospective-du-mois` le propose). Dix minutes suffisent quand c'est régulier.
