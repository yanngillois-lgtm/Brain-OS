---
name: creer-entreprise
description: Ajoute une entreprise ou une activité au Brain, comme un nouveau domaine avec ses départements et ses casquettes. À utiliser pour « nouvelle entreprise : … », « ajoute mon activité de… », « je lance une deuxième activité ».
---

# Créer une entreprise (un domaine)

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

1. **Vérifie qu'elle n'existe pas déjà** : `05_registre/domaines.md`. Une activité proche existe : demande si c'est la même, une offre de celle-ci, ou vraiment une autre.
2. **Quatre questions**, une à la fois, seulement si la réponse manque : son nom · ce qu'elle fait et pour qui, en une ligne · où elle en est (une idée · premiers clients · ventes régulières · activité installée → `starter`, `structuration`, `croissance`, `scale`) · son statut juridique (ou « pas encore créée »).
3. **Crée** : `brain domaine creer --nom "<Nom>" --resume "<une ligne>" --niveau <niveau>`
   Le moteur installe les départements et les casquettes du niveau. Pour choisir toi-même : `--casquettes "ceo, marketing, ventes"` et `--departements "direction, produits, clients, gestion"`.
4. **Remplis** `domaine.md` et les fiches de département avec ce qu'elle a dit. Rien d'inventé : « À remplir » sinon.
5. Dis-lui en trois lignes ce qui est créé et propose la suite : un premier projet (`creer-projet`), sa charte (`charte-graphique`), son écosystème (`ecosysteme-ia`). Si l'entreprise a déjà un site avec son cockpit : relie-le (skill `cockpit-entreprise`) ; ses clients, ventes et tâches courantes se tiendront alors là-bas.

## Règles

- Rien d'une entreprise ne s'écrit dans une autre. Ce qui sert à toutes va dans `02_partage/`.
- La première entreprise devient le domaine par défaut. Pour en changer : `domaine_par_defaut` dans `00_systeme/brain.json`.
- Pas plus de 5 casquettes le premier jour : elles s'ajoutent quand le besoin arrive.
