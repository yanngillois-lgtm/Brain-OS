---
name: sauvegarde-chiffree
description: Met en place et vérifie la sauvegarde chiffrée du Brain selon la règle 3-2-1, et sait tout restaurer sur un nouvel ordinateur. À utiliser pour « sauvegarde mon brain », « teste ma sauvegarde », « mon ordi est cassé / volé », « restaure mon Brain », « où sont mes sauvegardes ? ».
---

# La sauvegarde chiffrée

`brain` désigne `node 00_systeme/moteur/brain.mjs`. But : tout retrouver si l'ordinateur casse ou est volé.

## La règle 3-2-1

3 copies, sur 2 supports, dont 1 hors de la maison :
1. l'ordinateur ;
2. une sauvegarde chiffrée dans un dossier synchronisé vers un stockage en ligne (de préférence chiffré de bout en bout, comme Proton Drive ou Tresorit ; sinon son cloud habituel : le fichier est déjà chiffré par Brain OS avant d'y arriver) ;
3. un disque externe, une fois par mois.

La copie GitHub privée (skill `synchroniser`) s'y ajoute : elle garde l'historique, mais elle n'est pas chiffrée pour la partie professionnelle.

## Mettre en place

1. La clé et le kit de récupération doivent exister : sinon, skill `coffre-fort` d'abord.
2. Demande où ranger les sauvegardes : un dossier hors du Brain. Aide-la à choisir en lui montrant les dossiers de cloud présents sur l'ordinateur.
3. `brain sauvegarde creer --vers "<dossier>"`. Le moteur retient le lieu.
4. Active la routine quotidienne : `brain routines regler sauvegarde-chiffree --actif oui`, et le test trimestriel : `brain routines regler test-de-restauration --actif oui`.
5. **Prouve que ça marche** : `brain sauvegarde tester`. Le moteur rouvre vraiment la sauvegarde et vérifie chaque fichier.

Si le moteur signale des médias lourds non inclus (plus de 50 Mo), dis-le : ils se sauvegardent par simple copie vers le disque externe.
Les fichiers de la médiathèque ne sont jamais dans le coffre (la réponse le dit dans `mediatheque_a_part`) : ils se protègent avec `brain mediatheque copier --vers <dossier>` (cloud ou disque externe), à refaire après chaque gros rangement. Propose-le si ce n'est pas encore fait.

## Le disque externe

Une fois par mois : `brain sauvegarde creer --vers "<lettre ou chemin du disque>/brain-os"`. Puis débrancher le disque : une copie hors ligne résiste à un rançongiciel.

## Restaurer sur un nouvel ordinateur

1. Installer Brain OS (les plugins), sans créer de nouveau Brain.
2. Remettre la clé depuis le kit imprimé : voir le skill `coffre-fort`, partie « nouvel ordinateur ».
3. `node <moteur du plugin>/brain.mjs sauvegarde restaurer --depuis "<dossier des sauvegardes>" --vers "<dossier vide>"`.
4. Ouvrir le Brain restauré, lancer `brain check --rapport`, rebrancher les routines (`brain routines planifier --installer`) et reconnecter les outils (skill `connecter-outil`).

## À dire franchement

- Une synchronisation n'est pas une sauvegarde : un fichier effacé est effacé partout. Les fichiers `.coffre` datés, eux, gardent les 14 dernières versions.
- Sans le kit de récupération, une sauvegarde chiffrée ne s'ouvre pas.
- En cas de vol, la sauvegarde rend les données. C'est le chiffrement du disque qui empêche le voleur de les lire.
