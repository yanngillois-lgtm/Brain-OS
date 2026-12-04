# Journal des versions

## 1.4.0 — 4 décembre 2026

Le cockpit central : un site en ligne (le premier, l'incubateur Infopreneur 3.0) **devient l'interface de l'assistant**. Il lit le Brain et y fait les gestes du quotidien quand la personne l'ouvre sur son ordinateur. Contrat : `docs/brain-pont.md`.

- **L'interface, c'est le cockpit** : une fois relié, le raccourci de l'assistant ouvre le cockpit central ; la page locale devient un lanceur (ouvrir le cockpit, gérer le lien) avec une interface de secours. Le cockpit fait les gestes du quotidien par les routes de l'interface, ouvertes une à une (`/pont/v1/api/…`) ; installer une mise à jour ou un pack, une clé, Telegram, le pont et le micro lui restent refusés.
- **Le pont `brain-pont/1`** dans l'interface locale : une origine choisie par la personne, une clé dont le Brain ne garde que l'empreinte (dossier privé de l'ordinateur), `Access-Control-Allow-Private-Network` pour Chrome. Huit adresses : bonjour, aujourd'hui, dirigeant, revenus, outils, médias, patrimoine, vie.
- **Rien ne passe par internet** : c'est le navigateur de la personne qui lit son ordinateur. Sur un autre appareil, le pont ne répond pas : la vie et le patrimoine restent fermés en ligne (règle 6 des niveaux d'orchestration).
- **Réglages → Cockpit central** dans l'interface, et la commande `pont` (`activer --origine … --vers @fichier`, `retirer`, `couper`) : la clé s'affiche une fois dans la page ou s'écrit dans un fichier, jamais dans le terminal ni dans le Brain ; refusé depuis une routine.
- **Revenus du dirigeant** : par entreprise (indicateur `ca` de son cockpit, sinon tableau `ventes` sur 30 jours ; `null` si non mesuré) et revenus perso déclarés (`budget/revenus.jsonl`, si les finances sont consenties).
- **Médiathèque multi-IA** : le fournisseur de chaque média généré (Claude, Gemini, OpenAI, Midjourney, Higgsfield, Runway, ElevenLabs, Mistral, Canva, Base44), sans le prompt, le fichier ni les personnes.
- Skills `bilan-patrimoine` et `budget-perso` : un petit fichier de chiffres à côté du bilan (`bilan/AAAA-MM.json`) et la liste des revenus (`revenus.jsonl`), lus par le pont.

**Vérifié** : un test lance la vraie interface et contrôle l'origine, la clé, la lecture seule, la pré-vérification réseau privé, les consentements et la coupure. **Pas encore vérifié** : depuis le cockpit publié sur internet dans Chrome et Edge sous Windows et macOS (la règle « réseau privé » des navigateurs évolue).


## 1.3.0 — 4 décembre 2026

La vue dirigeant, multi-entreprise et multi-IA. Chaque entreprise peut avoir son **cockpit** (son site, avec ses pôles et ses agents) ; le Brain s'y relie sans refaire ce que le cockpit fait.

- **Les niveaux d'orchestration** (`00_systeme/niveaux-orchestration.md`, ajouté aux Brains existants par la mise à jour) :
  - le dirigeant et son assistant décident des priorités entre les entreprises, la vie perso et le patrimoine ;
  - le cockpit d'une entreprise et son Super Agent prennent en charge son travail courant ;
  - les agents d'un pôle exécutent.

  Chaque chose a une seule source, et un rôle n'a qu'un seul agent.
- **Le skill `cockpit-entreprise`** : relier le cockpit d'une entreprise (contrat ouvert `cockpit-bridge/1`, Base44 ou un autre outil), lire l'état de toutes les entreprises, déposer une tâche dans le bon cockpit.
- **La page « Dirigeant »** de l'interface, avec pour chaque entreprise :
  - ses chiffres clés et ses alertes ;
  - ce qui attend une validation ou un arbitrage ;
  - les IA du Brain et de chaque cockpit.

  Un cockpit s'y relie en collant sa clé, jamais dans la conversation.
- **Commandes du moteur** : `cockpits lister | ajouter | cle | retirer | etat | vue | tache`. La clé se lit dans un fichier ou dans l'interface et va dans le dossier privé de l'ordinateur ; le relevé d'un cockpit aussi : les chiffres d'une entreprise ne se recopient pas dans le Brain.
- **Une seule source** :
  - le moteur refuse d'ajouter des clients, opportunités, ventes ou offres pour une entreprise qui a son cockpit ;
  - une tâche ajoutée au Brain pour une telle entreprise reçoit un rappel ;
  - le brief, le pouls, Jarvis, le tableau de bord, les tâches, l'atelier des agents et la création d'entreprise suivent ces niveaux.
- **Le pouls** ne signale qu'un cockpit à l'arrêt d'urgence, une clé refusée et les nouvelles alertes, une fois, sans relance en double.
- **Relier, changer une clé, retirer, déposer une tâche** : jamais depuis une routine, la voix ou le téléphone (le moteur le refuse).
- Le mot « cockpit » désigne désormais le cockpit d'une entreprise ; l'interface du Brain s'appelle l'interface, et ses vues, les vues de l'interface. Le pack essentiel passe à 43 skills, le kit à 70.

**Vérifié** avec un faux cockpit local qui parle le contrat (tests automatiques). **Pas encore vérifié** avec un vrai cockpit publié : à faire au premier branchement.

## 1.2.2 — 3 décembre 2026

- Le kit compte cinq packs d'options : Entreprise+, ERP, 24 h sur 24, Studio, Patrimoine & Vie. Le kit passe à 69 skills.
- Un plugin installé qui ne figure plus dans le kit publié est désinstallé à la mise à jour des skills (`maj plugins`, ou le bouton de l'onglet « Mises à jour »). Ce que la personne a rangé dans son Brain n'est pas touché.

## 1.2.1 — 2 décembre 2026

- **Le menu par grands axes.** Les rubriques de l'interface sont rangées en trois axes — Au quotidien, Mon assistant, Mon Brain — qui se replient et se déplient d'un clic. Le choix est gardé sur l'ordinateur. Un axe replié garde un signe s'il contient du nouveau, et se rouvre quand on entre dans une de ses rubriques.
- **Le menu défile.** Quand la fenêtre est trop basse, le menu défile seul ; le nom de l'assistant et le pied restent en place. Sur téléphone, la barre du bas montre toutes les rubriques à la suite.
- **L'onglet « 24 h sur 24 ».** Le pack du téléphone et du serveur sort de la grille des packs : il a son propre onglet, qui dit pourquoi il est à part, à qui il sert, ses deux étapes (le téléphone, puis un serveur si besoin) et ce qui protège la personne. Aucun prix n'y est annoncé.
- Corrigé : le mot « null » pouvait s'afficher sur la page Aujourd'hui quand aucune relance n'était préparée.

## 1.2.0 — 2 décembre 2026

Deux nouveaux espaces dans l'interface, pour que l'élève suive le kit sans passer par le terminal.

- **L'espace « Mises à jour ».** La version installée, la version disponible, ce qu'elle change, un choix élément par élément, et un bouton « Installer ». L'ancien moteur est gardé, l'interface redémarre toute seule avec le nouveau, les skills sont mis à jour dans Claude Code, et un bouton permet de revenir à la version d'avant. Ce qui a été décoché reste « de côté » et peut s'ajouter plus tard.
- **L'espace « Packs ».** Les packs d'options : à qui chacun sert, les savoir-faire qu'il ajoute, s'il est installé, un bouton « Installer », un guide en trois étapes et la première phrase à essayer. Quand la page ne peut pas piloter Claude Code, elle donne la ligne à copier.
- **Plus besoin d'étiquette de version.** Un Brain lit la version sur la branche principale du dépôt : dès que le dépôt avance avec un nouveau numéro, la vérification quotidienne le voit. La nouvelle version est gardée dans le dossier privé de l'ordinateur, hors du Brain, jusqu'à l'accord de la personne.
- Un skill : `packs`. Le skill `mettre-a-jour` suit le nouveau chemin. Le pack essentiel passe à 42 skills, le kit à 69.
- Commandes du moteur : `maj etat`, `maj plugins`, `maj ajouter`, `packs lister | installer | retirer`.
- Une mise à jour, un pack ou un élément ne s'installe jamais depuis une routine, la voix ou le téléphone : le moteur le refuse.

**À savoir** : un Brain installé avant la 1.2.0 cherche encore une étiquette de version. Sa première mise à jour se fait en disant « mets à jour Brain OS » dans Claude Code ; ensuite, l'espace « Mises à jour » prend le relais. **Vérifié avec le vrai Claude Code (2.1.332, Linux)** : installer, lister, mettre à jour et retirer un pack par le moteur, le kit étant ajouté depuis un dossier. **Pas encore vérifié** : la même chose depuis le dépôt GitHub privé sur le poste d'un élève, sous Windows et macOS (là, les tests automatiques utilisent un Claude Code de substitution).

## 1.1.1 — 1er décembre 2026

- **L'onglet Tâches en cliquer-glisser.** Trois colonnes — À faire, En cours, Fait — et une carte se déplace de l'une à l'autre à la souris. Dans une colonne, ce qui est en retard passe en premier, puis les priorités.
- Une tâche « en cours » reste une tâche ouverte : seul un champ `etape` change, pour que le brief et les priorités continuent de la voir.
- Le menu de chaque carte reste là pour le clavier et les écrans tactiles, où le glisser n'existe pas.
- Les vues en colonnes (pack ERP) se déplacent aussi en cliquer-glisser.

## 1.1.0 — 1er décembre 2026

La confiance et la proactivité. Quatre idées reprises de [Nod](https://github.com/n8n-io/nod) (n8n, Apache-2.0) et réécrites pour Brain OS.

- **Le contrôle des actions.** Un programme s'exécute avant chaque appel d'outil de l'assistant (hooks du plugin). Sans règle : lire et préparer passent ; envoyer, publier, supprimer et payer sont demandés à la personne ; dans une routine, rien ne sort.
- **Mes règles.** « Demande-moi toujours avant de… », « tu peux… sans me demander » : enregistrées avec ses mots, validées par elle à chaque changement. Un paiement ne s'autorise jamais d'avance.
- **Les consignes permanentes.** Ce que l'assistant fait seul quand quelque chose arrive : l'action nommée, vers la destination nommée, rien d'autre. Jamais depuis le téléphone.
- **Le journal des actions.** Chaque action sortante est notée, sans son contenu, avec ce qui l'a autorisée. Une action faite n'est pas refaite toute seule ; un résultat incertain se vérifie avant.
- **Les relances préparées.** L'assistant prépare le travail en privé, puis signale une seule fois, avec une question courte. La personne répond : montre, c'est fait, rappelle-moi ce soir, pas intéressé, pas utile.
- **L'interface** : la carte « Ce que j'ai préparé pour toi » et la page « Confiance ».
- Trois skills : `mes-regles`, `relances`, `journal-des-actions`. Le pack essentiel passe à 41 skills, le kit à 68.
- Le fichier des règles ne se modifie pas à la main : le contrôle le refuse.

**Non vérifié dans une vraie session Claude Code** : les hooks sont testés en leur envoyant les mêmes messages que Claude Code, pas en conditions réelles. Voir `docs/feuille-de-route.md`.

## 1.0.0 — 30 novembre 2026

Première version de Brain OS.

**Le moteur** (Node, sans dépendance, copié dans chaque Brain)
- installation du squelette en 4 niveaux : domaine › casquette › agent › mission
- registre et index pour trouver un agent ou un dossier en peu de lecture
- agents créés par l'assistant, missions, exemples réussis gardés dans la mission
- tableaux : idées, contenus, tâches, clients, exécutions, valeur
- consentements par partie sensible, coffre chiffré, sauvegarde 3-2-1 avec test de restauration
- check complet et check rapide, nettoyage, index par dossier
- routines planifiées (Windows, macOS, Linux), notifications, budget IA
- mises à jour avec accord élément par élément et retour en arrière
- désinstallation à quatre verrous
- canal Telegram
- interface locale : cockpit, vues, voix

**Les 65 skills, en 6 packs**
- `brain` (38) · `brain-entreprise` (8) · `brain-erp` (6) · `brain-24h` (2) · `brain-studio` (2) · `brain-vie` (9)

**Limites connues** : voir `docs/feuille-de-route.md`.
