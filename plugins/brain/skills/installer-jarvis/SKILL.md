---
name: installer-jarvis
description: Installe Brain OS de A à Z dans un dossier de l'ordinateur — entretien, consentements, squelette, sécurité, sauvegarde, outils, routines, interface. À utiliser quand la personne dit « installe mon Jarvis », « crée mon Brain », « installe Brain OS » ou « reprends l'installation ».
argument-hint: "[dossier, par défaut ~/Documents/Brain OS]"
---

# Installer Jarvis

Tu installes le Brain de la personne : un dossier sur son ordinateur, qui devient son assistant personnel. Parle-lui dans sa langue, simplement, une question à la fois. Aucun jargon (ne dis jamais « dépôt », « commit », « frontmatter » : dis « copie de sauvegarde », « sauvegarde », « en-tête »).

**Le moteur** est dans ce plugin : `<dossier de ce skill>/../../moteur/brain.mjs`. Appelle-le `MOTEUR` ci-dessous. Une fois le Brain créé, le moteur y est copié et s'appelle `node 00_systeme/moteur/brain.mjs` depuis la racine du Brain.

## Avant de commencer

- Demande : **express** (recommandé, 15 minutes : étapes 0, 1, 2, 4, 5, 8, 11) ou **complet** (toutes les étapes).
- Chaque étape peut être sautée (« plus tard ») et reprise : note l'étape en cours dans `00_systeme/etat.json` (`installation.etape`). Si la personne dit « reprends l'installation », lis cette valeur et continue.
- Tu ne demandes **jamais** un mot de passe, une clé ou un numéro de carte dans la conversation. Une connexion se fait dans l'outil lui-même (le navigateur s'ouvre).
- Rien de payant sans son accord.
- Si une commande échoue, explique en une phrase simple ce qui s'est passé et propose la solution. Ne recopie pas un message d'erreur brut.

## Les étapes

### 0 · Vérifier l'ordinateur
Vérifie `node --version` (20 ou plus) et `git --version`. S'il en manque un, dis ce que c'est en une phrase et propose de l'installer (Windows : `winget install OpenJS.NodeJS.LTS` et `winget install Git.Git` ; Mac : `brew install node git`). Installe seulement après son accord.

### 1 · L'entretien et les consentements
Suis [references/entretien.md](references/entretien.md) : 10 questions, puis les consentements pour les parties sensibles, puis le choix d'écriture. Ne repose jamais une question dont tu as déjà la réponse. Rien ne s'invente : une réponse manquante devient « À remplir ».

Écris ensuite le profil dans un fichier temporaire, au format décrit à la fin de `references/entretien.md`, et montre à la personne ce qui va être créé (domaines, casquettes, projets, parties sensibles activées). Corrige ce qu'elle veut. **Rien ne se crée avant son oui.**

### 2 · Le squelette
`node MOTEUR installer "<dossier>" --profil @<fichier du profil>`

Par défaut, le dossier est `~/Documents/Brain OS`. Confirme-le en une ligne. S'il contient déjà un Brain, n'écrase rien : dis ce que tu as trouvé et propose de le compléter.

Puis remplis, avec ce qu'elle a dit et rien d'autre : `00_systeme/moi/identite.md`, `vision.md`, `competences.md`, `problematiques.md`, `objectifs.md`, le `domaine.md` de chaque entreprise, et les fiches de département que ses réponses permettent de remplir (son offre dans `departements/produits/offres.md`, son client idéal dans `departements/clients/personas.md`, ses outils dans `departements/gestion/outils.md`). Un fichier se crée seulement quand il y a quelque chose à y écrire.

À partir d'ici, travaille depuis la racine du Brain.

### 3 · Les packs
Dis en deux lignes ce qu'apporte chaque pack et installe ceux qu'elle veut (`claude plugin install <pack>@brain-os`) :
`brain-entreprise` (casquettes, charte, écosystème IA), `brain-erp` (vues, clients, factures, applis), `brain-24h` (téléphone, serveur), `brain-studio` (vidéo, médiathèque), `brain-webinaire` (webinaires sur son serveur), `brain-vie` (patrimoine, finances, santé, introspection). Conseille de commencer avec l'essentiel seul.

### 4 · Le coffre-fort
Utilise le skill `coffre-fort` : chiffrement du disque, clé du coffre, kit de récupération à imprimer.

### 5 · La sauvegarde
Utilise le skill `sauvegarde-chiffree` (le lieu des sauvegardes chiffrées) puis propose une copie GitHub **privée** (`gh repo create <nom> --private --source . --push` après `gh auth login` fait par elle dans son navigateur). Explique que les parties sensibles n'y partent jamais en clair. Termine par `node 00_systeme/moteur/brain.mjs synchroniser`.

### 6 · Les entreprises et leur charte *(mode complet, pack brain-entreprise)*
Pour chaque entreprise : propose d'importer sa charte avec `charte-graphique`.

### 7 · Les outils *(mode complet)*
Utilise le skill `connecter-outil` en mode audit : il demande les outils utilisés, les installe et écrit le pas-à-pas de ce qui reste à faire à la main.

### 8 · Jarvis vivant
- Montre les routines installées (`node 00_systeme/moteur/brain.mjs routines lister`) et demande son accord pour les brancher : `routines planifier --installer`. Dis-lui l'heure du brief et qu'elle peut tout régler en parlant.
- Explique en deux phrases le contrôle des actions : « Avant d'envoyer, publier, payer ou supprimer quoi que ce soit dans tes applications, je te demande. Tu peux me donner des règles quand tu veux : *demande-moi toujours avant de…*, *tu peux… sans demander*. » Ne crée aucune règle à sa place ; si elle en donne une, utilise le skill `mes-regles`.
- Utilise le skill `interface-vocale` pour lancer l'interface et créer le raccourci sur le bureau.
- Propose le lancement automatique, en une question : « Veux-tu que ton interface s'ouvre toute seule quand tu allumes ton ordinateur ? Tu pourras le couper quand tu veux. » Si oui : `node 00_systeme/moteur/brain.mjs demarrage installer`. Si non, ne l'installe pas et dis-lui qu'elle peut le demander plus tard (« lance l'interface au démarrage »). Ne l'active jamais sans sa réponse : c'est un réglage de son ordinateur.

### 9 · Le téléphone *(mode complet, pack brain-24h)*
Skill `canal-messagerie`.

### 10 · Le serveur 24 h/24 *(option, pack brain-24h)*
Skill `deployer-vps`. Seulement si elle en a besoin : la plupart des personnes n'en ont pas besoin au début.

### 11 · Le test final
1. `node 00_systeme/moteur/brain.mjs check --rapport` : corrige ce qui est rouge.
2. `node 00_systeme/moteur/brain.mjs sauvegarde tester` si une sauvegarde chiffrée existe : la preuve que tout revient.
3. Fais son premier brief (skill `brief-du-matin`).
4. Écris la première session du journal (skill `journal`) et sauvegarde (`synchroniser`).
5. Mets `installation.etape` à `terminee` dans `00_systeme/etat.json`.

## Pour finir

Dis-lui en cinq lignes courtes : où est son Brain ; les trois phrases à connaître (« mon brief », « 💡 j'ai une idée… », « à demain ») ; ce qui reste à faire à la main s'il y en a (`00_systeme/outils/a-finir.md`) ; que « on commence ? » lance sa première semaine guidée (skill `premiere-semaine`) ; et propose de commencer tout de suite.
