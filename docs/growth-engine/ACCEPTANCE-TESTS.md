# Growth Engine — tests d'acceptation

Chaque critère du PRD, adapté à Brain OS, avec la façon de le vérifier. « Auto » = test dans `tests/croissance*.test.mjs`, joué sur Linux, macOS et Windows. « Main » = essai réel fait par l'auteur, noté dans le journal.

| ID | Critère | Comment on le vérifie | Lot |
| --- | --- | --- | --- |
| AC-01 | Deux entreprises ont des données strictement isolées | Auto : on crée deux entreprises, on remplit l'une, toutes les fonctions de lecture appelées pour l'autre renvoient vide ; la vue consolidée ne renvoie que des compteurs | 1 |
| AC-02 | L'assistant reçoit la bonne fiche de marque | Auto : la demande préparée pour l'entreprise A contient la marque A et aucun mot de la marque B | 1 |
| AC-03 | Une idée produit une campagne traçable | Auto : publication → déclinaison → campagne → idée se remonte par identifiants | 1 |
| AC-04 | Plusieurs formats sont générés | Auto (assistant de substitution) : une campagne donne au moins 3 déclinaisons de formats différents, chacune avec son script. Main : avec le vrai assistant | 1 |
| AC-05 | La semaine se modifie | Auto : déplacer, dupliquer, décliner, changer de statut ; un conflit est signalé | 1 |
| AC-06 | Une vidéo s'importe et se transcrit | Auto : avec une vidéo de synthèse et un transcripteur de substitution. Main : avec whisper.cpp | 2 |
| AC-07 | Un montage se rend et se prévisualise | Auto (si ffmpeg présent) : le rendu existe, a la bonne taille et la bonne durée à 0,2 s près | 2 |
| AC-08 | Une validation est enregistrée | Auto : la ligne porte l'empreinte du fichier ; modifier le fichier après coup bloque la publication | 1, 2 |
| AC-09 | Une publication se programme avec un connecteur réel | Auto : contre un faux serveur qui parle l'API de la plateforme. Main : une publication réelle sur le compte de l'auteur, avec son accord | 3 |
| AC-10 | Une erreur de publication ne crée pas de doublon | Auto : le faux serveur coupe après avoir accepté ; la reprise retrouve la publication par sa clé et n'en crée pas une seconde | 3 |
| AC-11 | Les mesures vont au bon compte et au bon contenu | Auto : deux comptes, deux entreprises, aucune mesure croisée | 3 |
| AC-12 | Treg se connecte, se désactive et se diagnostique | Auto : avec un faux Treg ; les quatre états s'affichent | 4 |
| AC-13 | Le coût des appels payants est maîtrisé | Auto : prix inconnu → refus ; prix au-dessus du plafond → refus ; prix au-dessus du seuil → demande d'accord ; tout est journalisé | 4 |
| AC-14 | Une campagne ne dépasse jamais les limites | Auto : demandes hors plafond, hausse trop forte, arrêt d'urgence actif → aucun appel ne part vers le faux Meta | 5 |
| AC-15 | Chaque action sensible est journalisée | Auto : publier, dépenser, valider, connecter écrivent une ligne dans `actions.jsonl` sans aucun secret | 1 à 5 |
| AC-16 | Un élève ne voit pas les données d'un autre | Par construction (un Brain par personne). Auto : le pack ne contient aucun jeton, aucune clé, aucune donnée de l'auteur | 7 |
| AC-17 | Les travaux longs survivent à la fermeture de l'interface | Auto : on arrête le serveur pendant un travail ; l'ouvrier termine ; à la reprise l'état est juste | 1 |
| AC-18 | Les erreurs se comprennent et se rattrapent | Auto : chaque erreur de connecteur donne un message en français simple et une action possible (réessayer, reconnecter) | tous |

## Parcours à jouer dans l'interface

- **A — Première installation** (lot 1, complété au lot 7) : ouvrir Croissance, choisir l'entreprise, remplir la marque, l'objectif, les plateformes, le rythme ; aucun compte faussement « connecté », aucun chiffre inventé.
- **B — De l'idée à la semaine** (lot 1) : une idée dictée arrive dans la semaine avec ses scripts, tous reliés.
- **C — D'une vidéo longue à plusieurs reels** (lot 2).
- **D — D'un concurrent à un contenu original** (lot 3).
- **E — De l'organique à la publicité** (lot 5).

## Ce qu'on ne fait jamais dans les tests automatiques

Publier sur un vrai compte, dépenser sur un vrai compte publicitaire, appeler un outil payant. Les essais réels sont faits à la main, annoncés, et notés.

## « Terminé » veut dire

Le parcours marche dans l'interface ; les données sont écrites ; les droits sont contrôlés dans le moteur ; chargement et erreurs sont gérés ; les tests passent ; l'action extérieure part vraiment quand le compte est connecté ; le journal explique ce qui s'est passé ; la documentation est à jour. Une fonction qui attend un compte tiers s'affiche « À connecter ».
