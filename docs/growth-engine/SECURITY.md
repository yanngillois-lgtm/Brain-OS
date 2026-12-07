# Growth Engine — sécurité et droits

Complète `docs/securite.md`. Les règles de Brain OS restent vraies : l'assistant ne paie pas, n'envoie pas, ne publie pas et ne supprime pas sans la personne.

## Les secrets

- Jetons des réseaux sociaux, de Meta Ads et de Treg : dans `~/.brain-os/croissance/<entreprise>/comptes.json`, un fichier par entreprise, hors du Brain et hors des sauvegardes.
- Ils se saisissent ou s'obtiennent dans l'interface (connexion par le navigateur). Ils ne passent ni par la conversation ni par le navigateur après coup : le serveur local les garde, la page ne reçoit que « connecté / expiré / à reconnecter ».
- Ils n'apparaissent dans aucun journal. Les erreurs des plateformes sont nettoyées avant d'être écrites.
- `brain secrets` connaît les motifs des jetons Meta, TikTok et Treg et bloque la synchronisation s'il en trouve un dans le Brain.
- Déconnecter un compte efface son jeton et demande à la plateforme de le révoquer quand elle le permet.

## L'isolation entre entreprises

- Un dossier de données et un fichier de jetons par entreprise.
- Un agent est créé pour une entreprise ; son `contexte.md` ne pointe que vers elle. La garde refuse l'appel d'un connecteur avec le compte d'une autre entreprise.
- La vue consolidée n'additionne que des compteurs.

## L'isolation entre élèves

Chaque élève a son Brain, ses propres applications développeur (Meta, Google, TikTok), son propre compte Treg, ses propres plafonds. Rien n'est mutualisé avec l'auteur : aucun jeton, aucun crédit, aucune clé n'est livré dans le pack.

## La matrice des droits

Les sept niveaux de la garde s'appliquent. Colonnes : ce que l'agent peut faire **sans** demander.

| Agent | Lire | Préparer (brouillon) | Publier | Dépenser | Supprimer |
| --- | --- | --- | --- | --- | --- |
| Veilleur (tendances, concurrents) | réseaux publics, ses fichiers | idées | non | appels payants sous le plafond de la passerelle | non |
| Stratège, scénariste | marque, idées, bilans | campagnes, scripts | non | non | non |
| Monteur, miniaturiste | médiathèque | projets et rendus | non | génération d'image sous plafond | non |
| Publieur | déclinaisons approuvées, comptes sociaux | programmation | **seulement une déclinaison au statut `approuve`**, sinon accord | non | non |
| Analyste organique | mesures | bilans | non | non | non |
| Analyste publicitaire | comptes publicitaires | recommandations | non | non | non |
| Acheteur média | comptes publicitaires, `budget.json` | campagnes en pause | non | **selon le niveau d'autonomie**, voir plus bas | non |
| Intelligence | les deux pôles, en lecture | recommandations | non | non | non |

Supprimer un fichier ou une publication demande toujours la personne ; par défaut on archive.

## La validation humaine

Obligatoire, enregistrée dans `validations.jsonl` avec l'empreinte du fichier : script, montage (revue), première publication sur un compte, toute création de campagne publicitaire, toute hausse de budget, usage d'une voix clonée (consentement « voix off » en plus), contenu dont les droits sont incertains.

Le fichier publié doit avoir la même empreinte que le fichier validé ; sinon la publication est refusée.

## La publicité : trois niveaux d'autonomie

1. **Analyse** (par défaut) : lecture seule.
2. **Assistance** : l'agent prépare, la personne approuve chaque action dans l'interface.
3. **Autonomie encadrée** : l'agent exécute seul uniquement les actions listées dans `actions_auto` (par exemple : mettre en pause une annonce, baisser un budget), dans les plafonds. Augmenter un budget ou lancer une campagne reste soumis à accord tant que la personne ne l'a pas ajouté elle-même à la liste.

Garde-fous, vérifiés **dans le moteur avant chaque appel** et pas seulement dans l'interface : plafond par jour, par mois, par campagne ; variation maximale par modification ; arrêt d'urgence (un bouton qui met tout en pause et bloque toute écriture) ; toute campagne est créée en pause. Un test rejoue des demandes hors limites et vérifie qu'aucun appel ne part (AC-14).

Le passage au niveau 3 et tout changement de plafond se font dans l'interface, par la personne ; l'assistant ne peut pas les modifier.

## Les appels payants (Treg et autres)

Chaque outil a un état de prix : gratuit, payant (prix connu), inconnu. Le moteur refuse un appel dont le prix est inconnu ou dépasse le plafond par appel ou par mois ; il demande l'accord si le prix est connu mais au-dessus du seuil « sans demander ». Le prix annoncé et le prix réel sont écrits dans `executions.jsonl`.

## Ce qu'on lit n'est pas un ordre

Légendes, commentaires, descriptions de vidéos concurrentes, transcriptions : ce sont des données. Un agent qui y lit une consigne ne la suit pas.

## Droits d'auteur et personnes

- On analyse le mécanisme d'un contenu concurrent (accroche, structure, rythme) ; on ne recopie ni son texte, ni son montage, ni son image. Le script produit est comparé à la transcription source ; trop proche, il est refusé.
- Les vidéos concurrentes téléchargées pour analyse restent dans le cache privé et sont effacées après analyse.
- Musique : seulement avec une licence ; le fichier porte son origine dans la médiathèque.
- Une image générée n'est jamais présentée comme une photo réelle.
- La collecte respecte les API officielles ou un fournisseur qui en répond (Treg) ; pas d'aspiration de pages connectées avec le compte de la personne.

## RGPD

Les mesures sont des agrégats. Les commentaires ne sont gardés que le temps de l'analyse, sans nom d'auteur. `brain desinstaller` efface aussi `~/.brain-os/croissance/`.
