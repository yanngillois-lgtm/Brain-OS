---
name: atelier-agents
description: Crée, améliore, teste et archive les agents du Brain, rangés par domaine › casquette › agent › mission, et garde leurs exemples réussis. À utiliser pour « il me faudrait un agent qui… », « crée un agent », « garde ça en exemple », « à éviter », « quels agents j'ai ? », « archive cet agent ».
---

# L'atelier des agents

`brain` désigne `node 00_systeme/moteur/brain.mjs`. C'est toi qui crées les agents, à partir de ce que la personne demande. Elle n'a rien à configurer.

## Créer un agent

1. **Cherche d'abord.** Lis `05_registre/agents.md`. Un agent fait déjà ce travail : utilise-le. Il le fait presque : améliore sa fiche (et augmente `version`) au lieu d'en créer un autre. Pas de doublon.
   **Un rôle, un agent.** Si le domaine a son cockpit (`brain cockpits lister`) et que le rôle est un travail courant de l'entreprise (marketing, ventes, support, contenus, commandes…), il a sa place dans un pôle du cockpit : propose-lui de l'y créer, depuis son cockpit, au lieu d'en faire un agent ici. Le Brain garde les agents du niveau dirigeant : préparer une décision, comparer ses entreprises, revue mensuelle, vie perso (`00_systeme/niveaux-orchestration.md`).
2. **Choisis la casquette** du bon domaine (`05_registre/casquettes.md`). Elle manque : `brain casquette creer --id <id>`.
3. **Permanent ou temporaire ?** Permanent si la demande va revenir. Temporaire (`--temporaire`) pour une mission unique : il sera archivé ensuite.
4. **Peut-il agir ?** Un agent qui lit, cherche ou prépare : crée-le et préviens-la en une phrase. Un agent qui devrait envoyer, publier, payer ou supprimer : **demande son accord d'abord**, puis crée-le avec `--agit --accord`. Même alors, chaque action reste validée par elle.
5. **Crée-le** :
   `brain agent creer --nom <nom-court> --casquette <id> --role "<une phrase>" --declencheurs "<mots qu'elle emploie, séparés par des virgules>" [--domaine <dossier>] [--modele recherche|scenario|visuels|planning|comptes|formation|communaute] [--outils "…"] [--budget 0.50]`
   Les modèles disponibles : `brain agent modeles`.
6. **Complète sa fiche** `agent.md` : « Quand l'utiliser », « Ce qu'il rend », ses limites. Et son `contexte.md` : seulement des liens vers ce qu'il doit lire (départements, charte), avec « quand le lire ». Il ne doit pas lire tout le Brain.
7. **Teste-le** sur un exemple réel de la demande, dans une mission, et montre-lui le résultat.

Le moteur range l'agent dans `01_domaines/<domaine>/casquettes/<casquette>/agents/<nom>/`, l'inscrit au registre et écrit la version que Claude Code sait lancer (`.claude/agents/<nom>.md`).

## Les missions

- Ouvrir : `brain mission creer --agent <nom> --titre "…" [--avec <autre>,<autre>]`. Le travail va dans le dossier `travail/` de la mission.
- Plusieurs agents : la mission vit chez l'agent principal, les autres sont cités avec `--avec`. Personne ne déplace son dossier.
- Planifier (dès qu'il y a plus d'une étape) : écris les étapes dans un fichier, puis `brain mission plan --mission <chemin> --etapes @etapes.json --critere "réussi quand…"`. Chaque étape : `titre`, `outil` prévu, `verification` (comment savoir qu'elle est réussie). Une étape oubliée : `brain mission etape-ajouter`.
- Avancer : `brain mission etape --mission <chemin> --etape e1 --statut en-cours|fait|echec|saute --resultat "…" [--cout 0.05]`. Le moteur coche le plan dans `mission.md` et note l'avancement.
- Vérifier : chaque étape faite, avec ce que tu as regardé (`brain mission verifier --mission <chemin> --etape e1 --ok oui|non --preuve "…"`), puis toute la mission contre son critère (même commande sans `--etape`). Une vérification ratée remet l'étape en échec.
- Fermer : `brain mission terminer --mission <chemin> [--resultat "…"] [--decisions "question 1|question 2"] [--cout 0.12]`. Le moteur écrit le rapport : ce qui est fait, ce qui ne l'est pas, ce qu'elle doit décider, le coût. Avec un plan, « terminée » exige toutes les étapes faites ou sautées et le résultat vérifié ; sinon `--abandonnee`, et le rapport dit ce qui manque. Montre-lui le rapport. Agent temporaire : propose de l'archiver.

## ⭐ Les exemples réussis

Quand elle dit « garde ça en exemple » (ou que le résultat lui plaît et qu'elle accepte ta proposition) :

1. `brain exemple garder --mission <chemin> --pourquoi "<pourquoi ça lui plaît, dans ses mots>"`
2. Complète `exemple-reussi.md` dans la mission : la demande, le résultat (ou le chemin du fichier), et 2 ou 3 points à reproduire.
3. **Remplace les noms et les données de ses clients par des noms neutres** avant de les écrire dans l'exemple.

L'exemple vit dans sa mission. L'agent ne garde qu'un lien dans son `exemples.md`. Au-delà de 10 liens, le moteur le signale : propose de retirer les plus anciens ou les moins utiles.

Quand elle dit « à éviter » : ajoute une ligne dans la partie « À éviter » du `memoire.md` de l'agent, avec ce qui n'allait pas.

## Voir et ranger

- « Quels agents j'ai ? » : `brain agent lister`, présenté par casquette.
- Archiver : `brain agent archiver --nom <nom>` (il va dans `archives/agents/`, rien n'est perdu). Seulement avec son accord.
- Un agent inutilisé depuis 60 jours : le skill `nettoyage` propose de l'archiver.
