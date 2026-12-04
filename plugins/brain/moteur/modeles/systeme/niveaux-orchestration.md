---
type: systeme
maj: {{date}}
---

# Les niveaux d'orchestration : qui pilote quoi

{{assistant}} n'est pas seul à faire travailler des IA. Dès qu'une entreprise a son **cockpit** (son site, avec ses pôles et
ses agents), il y a trois niveaux. Chaque chose a **un seul** pilote et **une seule** source : rien n'est fait deux fois,
rien n'est recopié.

| Niveau | Qui | Son terrain | Il ne fait pas |
| --- | --- | --- | --- |
| 1 · Dirigeant | {{assistant}}, dans ce Brain | les priorités entre les entreprises, la vie perso, le patrimoine ; la stratégie, les décisions et les idées du dirigeant | le travail courant d'une entreprise qui a son cockpit |
| 2 · Entreprise | le cockpit de l'entreprise et son Super Agent | les missions qui traversent plusieurs pôles de **cette** entreprise | ce qui touche une autre entreprise ou la vie du dirigeant |
| 3 · Exécution | les agents d'un pôle du cockpit ; les agents du Brain pour ce qui n'a pas de cockpit | une tâche précise, dans leur pôle ou leur casquette | décider à la place du dirigeant |

## Une seule source

| Chose | Entreprise **avec** cockpit | Entreprise **sans** cockpit, vie, patrimoine |
| --- | --- | --- |
| Clients, ventes, offres, commandes | le cockpit (le Brain n'en tient pas de tableau) | les tableaux du Brain (pack ERP) |
| Chiffres et indicateurs | le cockpit, lu par `cockpits etat` | les outils connectés et les tableaux du Brain |
| Tâches d'exécution | le cockpit, déposées par `cockpits tache` | le tableau `taches` |
| Décisions, idées, stratégie, mémoire du dirigeant | le Brain (`decisions.md`, `idees`, `memoire.md`) | le Brain |
| Processus, automatisations, agents de pôle | le cockpit | les casquettes et les agents du Brain |
| Alertes | le cockpit ; le Brain les montre sans en refaire des relances | le pouls et les relances du Brain |

Le relevé d'un cockpit est gardé dans le dossier privé de l'ordinateur, pas dans le Brain : les chiffres d'une entreprise
ne se recopient pas.

## Les règles

1. **Une tâche vit à un seul endroit.** Le travail d'une entreprise reliée va dans son cockpit. Restent dans `taches` :
   ce que le dirigeant décide lui-même, ce qui touche plusieurs domaines, et ce qui est perso.
2. **Un rôle, un agent.** Avant de créer un agent du Brain pour une entreprise reliée, on regarde si ce rôle est un pôle
   du cockpit. Si oui, l'agent se crée dans le cockpit, pas ici. Le Brain garde les agents du niveau dirigeant
   (préparer une décision, comparer les entreprises, revue mensuelle).
3. **{{assistant}} ne pilote pas les agents d'un cockpit.** Il dépose une tâche ; le dirigeant la confie, s'il le veut,
   au Super Agent ou à un agent de pôle, depuis le cockpit.
4. **Pas de double alerte.** Une alerte du cockpit se signale dans le brief et le pouls en une ligne (« 2 nouvelles
   alertes dans le cockpit de … »), sans relance préparée en double.
5. **L'arrêt d'urgence d'un cockpit se respecte.** Le Brain ne réessaie pas : il le dit au dirigeant, une fois.
6. **La vie perso et le patrimoine ne montent jamais dans un cockpit.**
