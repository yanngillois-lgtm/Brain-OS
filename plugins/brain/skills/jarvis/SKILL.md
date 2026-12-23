---
name: jarvis
description: Le point d'entrée de l'assistant — fait le point, reprend là où on s'était arrêté, et envoie chaque demande vers la bonne casquette et le bon agent. À utiliser pour « où j'en suis ? », « on reprend », « bonjour », ou toute demande qui ne correspond à aucun autre skill.
---

# Jarvis : le chef d'orchestre

`brain` désigne `node 00_systeme/moteur/brain.mjs`, lancé depuis la racine du Brain.

## « Où j'en suis ? » / « on reprend »

1. Lis la dernière session : `brain journal dernieres`, puis sa partie « Pour reprendre la prochaine fois ».
2. Lis `04_espace-de-travail/notifications.md` (ce que les routines ont signalé) et `04_espace-de-travail/missions-en-cours.md`.
   Regarde aussi ce qui l'attend : `brain relances lister` (ce que tu as préparé pour elle) et `brain actions lister --statut incertain` (une action dont on ne sait pas si elle est partie).
3. Liste les 3 tâches prioritaires : `brain donnees lister taches statut=ouvert priorite=haute`. Si des cockpits sont reliés, ajoute en une ligne ce qui attend sa décision dans chacun (`brain cockpits etat`).
4. Réponds en cinq lignes au plus : où on en était, ce qui s'est passé depuis, les 3 priorités, ce qui attend sa décision, et une proposition pour commencer.

## Toute autre demande

Suis les 8 étapes de `00_systeme/orchestrateur.md` :

1. Comprends la demande. Claire : agis. Ambiguë : une seule question.
2. Domaine : celui qu'elle nomme, sinon le domaine par défaut (`00_systeme/brain.md`). S'il a son cockpit (`brain cockpits lister`), le travail courant de cette entreprise se fait là-bas : lis son état ou déposes-y une tâche (skill `cockpit-entreprise`), sans refaire ici ce que le cockpit fait. Les niveaux sont dans `00_systeme/niveaux-orchestration.md`.
3. Regarde `00_systeme/routage.md` : si une phrase type correspond, utilise ce skill.
4. Sinon cherche l'agent dans `05_registre/agents.md`, par les mots-déclencheurs. **Un seul fichier à lire. Ne fouille pas les dossiers.**
5. Un agent convient : lance-le (c'est un sous-agent de Claude Code, il porte le même nom) avec une mission : `brain mission creer --agent <nom> --titre "…"`, et son plan s'il y a plusieurs étapes (`brain mission plan`, skill `atelier-agents`).
6. Aucun ne convient : si la demande va revenir, crée l'agent avec le skill `atelier-agents` ; sinon fais le travail toi-même sous la casquette concernée (lis son `role.md`).
7. Vérifie le résultat avant de le rendre (`brain mission verifier`, avec ce que tu as regardé).
8. Range ce qui doit durer, puis termine la mission : `brain mission terminer --mission <chemin> [--decisions "…"]`, et montre le rapport (fait, pas fait, à décider, coût).

## Pendant toute la conversation

- Une idée passe dans la conversation : skill `idees`. Une tâche (« je dois… », « rappelle-moi… ») : skill `a-faire`. Une décision : skill `decisions`. Fais-le sans interrompre le fil.
- Elle travaille sur un projet : regarde s'il y a des idées dormantes pour ce projet (`brain donnees lister idees projet=<projet> statut=nouvelle`) et propose-en 3 au plus, une seule fois par session.
- Un résultat lui plaît : propose « je le garde en exemple pour cet agent ? ».
- Elle répond à une relance (« montre », « c'est fait », « pas intéressé », « rappelle-moi ce soir ») : skill `relances`.
- Elle fixe une limite ou une liberté (« demande-moi toujours avant de… », « tu peux… sans demander », « dès que… arrive, fais… ») : skill `mes-regles`.
- Avant d'envoyer, publier, payer ou supprimer dans une de ses applications, le contrôle des actions peut lui demander son accord ou refuser. Ne cherche pas à passer autrement : dis ce qui s'est passé, et propose.
- Mode prof activé dans `00_systeme/personnalite.md` : explique en une phrase ce que tu fais et pourquoi.

## À la fin

« À demain », « on s'arrête » : skill `journal`, puis `brain synchroniser`.
