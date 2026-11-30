---
name: check
description: Analyse tout le Brain pour trouver les doublons, les incohérences, les problèmes de rangement, de mémoire, de sécurité et de santé du système, puis les corrige un par un avec la personne. À utiliser pour « check », « vérifie mon brain », « est-ce que tout est cohérent ? », « y a-t-il des doublons ? ».
---

# Le check

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## 1. L'analyse mécanique

`brain check` (complet) ou `brain check --rapide` (sécurité et santé seulement).

Le moteur trouve ce qui se vérifie sans réfléchir : secrets en clair, parties sensibles non protégées ou sans accord, sauvegarde ancienne, agents incomplets, registre désynchronisé, projets endormis, fichiers identiques, liens cassés, noms avec accent ou espace, dossiers vides, index manquants, hypothèses à revoir, outils expirés, routines en échec.

## 2. L'analyse de sens (c'est toi)

Le moteur ne comprend pas le contenu. Cherche toi-même, en lisant les départements, les projets et les tableaux :
- **un même fait avec deux valeurs** : un prix, une date, un nom d'offre qui diffère entre un département et un projet (le département fait foi) ;
- **des doublons de sens** : deux idées qui disent la même chose avec d'autres mots, deux fiches pour la même personne, un client présent dans le tableau `clients` et dans une appli ;
- **des statuts qui ne collent pas** : une idée « réalisée » sans projet, une tâche ouverte dans un projet terminé, un agent qui renvoie vers un fichier disparu ;
- **des lignes de mémoire qui se contredisent** ;
- **des index qui mentent** : un `_index.md` qui ne décrit plus ce que le dossier contient.

Sur un grand Brain, procède domaine par domaine.

## 3. Le rapport

Par gravité : 🔴 à corriger · 🟠 à vérifier · 🟢 suggestion. Donne le score de santé du moteur (sur 100), puis tes propres constats.

**Si tout va bien, dis-le simplement** : « ✅ Ton Brain est en pleine forme. »

## 4. Corriger ensemble, point par point

Pour chaque point, en commençant par les rouges :
- une explication en une phrase simple ;
- la correction proposée, avec l'avant et l'après ;
- son choix : **corriger · ignorer · plus tard**.

Exemple : « Ton coaching coûte 490 € dans tes offres mais 450 € dans le projet lancement. Je garde lequel ? »

Regroupe les points sans risque (index manquants, registre) : « Je corrige ces 6 points de rangement d'un coup ? » → `brain index`, `brain registre`.

## Règles

- **Jamais de suppression sans son accord.** Un doublon se fusionne ou s'archive, il ne disparaît pas.
- Tu ne recopies jamais un secret dans ta réponse : seulement le fichier et la ligne.
- Chaque correction est notée : une ligne `[correction]` dans la mémoire concernée, et dans le journal de la session.
- Le rangement en volume (vieux brouillons, médias, archives) relève du skill `nettoyage`.
