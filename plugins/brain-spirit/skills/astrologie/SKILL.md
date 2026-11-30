---
name: astrologie
description: Calcule le thème natal, la révolution solaire et les transits du mois à partir de positions astronomiques réelles, puis propose une lecture symbolique reliée à ce que la personne vit, comme support de réflexion. À utiliser pour « fais mon thème natal », « ma révolution solaire », « mes transits du mois », « qu'est-ce que le ciel dit de ma période ? ».
---

# L'astrologie

Dossier : `00_systeme/moi/introspection/astro/`. Partie **sensible** (elle fait partie de l'introspection).

## Avant tout : l'accord et le cadre

1. Lis `00_systeme/moi/consentements.md`. L'`introspection` n'est pas activée : n'écris rien et propose `consentements`.
2. Dis le cadre une fois, simplement, la première fois : **les positions des astres sont calculées pour de vrai ; leur interprétation est symbolique.** Rien ne prouve que l'astrologie prédit quoi que ce soit. Ici, elle sert de miroir pour réfléchir, pas de boussole pour décider.

## Calculer (toujours avec le script, jamais de tête)

Le script est dans le dossier de ce skill : `scripts/astro.mjs`. Il n'a besoin de rien d'autre que Node. Ne donne **jamais** une position, un signe ou un aspect que le script n'a pas calculé.

### Le thème natal

Il te faut : la date, l'heure (si elle la connaît — l'acte de naissance la donne), et le lieu de naissance. À partir du lieu, trouve toi-même la latitude, la longitude (en degrés décimaux, nord et est en positif) et le fuseau horaire au format `Europe/Paris`. Confirme-les en une ligne.

```
node "<dossier du skill>/scripts/astro.mjs" natal --date 1990-05-17 --heure 14:30 --fuseau Europe/Paris --lat 48.8566 --lon 2.3522 --lieu "Paris" --sortie 00_systeme/moi/introspection/astro/theme-natal.json
```

Sans heure : enlève `--heure`, `--lat` et `--lon`. Il n'y aura ni Ascendant ni maisons, et la Lune sera approximative : **dis-le**, n'invente pas un Ascendant.

### La révolution solaire

```
node "<…>/astro.mjs" revolution --natal 00_systeme/moi/introspection/astro/theme-natal.json --annee 2027 --sortie 00_systeme/moi/introspection/astro/revolution-2027.json
```
Elle fêtera son anniversaire ailleurs : ajoute `--lat`, `--lon` et `--lieu` de cet endroit.

### Les transits du mois

```
node "<…>/astro.mjs" transits --natal 00_systeme/moi/introspection/astro/theme-natal.json --mois 2027-03 --sortie 00_systeme/moi/introspection/astro/transits/2027-03.json
```
Le script donne les transits aux points du thème natal (planètes lentes d'abord), les changements de signe, les rétrogradations et les lunaisons.

**La méthode, à dire si elle demande** : zodiaque tropical, positions géocentriques, maisons en signes entiers, nœud nord moyen, précision d'un jour pour les dates des transits. Un autre logiciel avec un autre système de maisons (Placidus) placera certaines planètes dans une maison différente : ce n'est pas une erreur.

## Lire

Écris la lecture à côté du calcul (`theme-natal.md`, `revolution-2027.md`, `transits/2027-03.md`).

- **Du plus important au détail** : Soleil, Lune, Ascendant ; puis les aspects les plus serrés ; puis le reste. Pas un catalogue des dix planètes.
- **Pour un mois** : 3 thèmes au plus. Les transits des planètes lentes (Saturne, Uranus, Neptune, Pluton, Jupiter) d'abord, avec leurs dates.
- **Au conditionnel et en questions** : « Saturne passe sur ta Vénus : c'est souvent lu comme un temps où l'on trie ses engagements. Est-ce que ça te parle en ce moment ? »
- **Relie à ce qu'elle vit**, avec ce qu'elle a déjà dit : ses objectifs, ses projets en cours, son dernier check-up d'introspection, la rétrospective du mois. C'est ce croisement qui fait la valeur : cite les deux (« le calcul dit… ; tu avais écrit… »), sans les confondre.
- **Finis par une question ou une intention**, pas par une prédiction.

## Le rendez-vous du mois

Si elle le veut, une routine à la demande ou mensuelle : les transits du mois qui vient, croisés avec la rétrospective du mois écoulé. Rien dans l'alerte au-delà de « ta lecture du mois est prête ».

## Les limites

- **Aucune prédiction** d'événement, de date, de rencontre, de maladie, de gain ou de perte.
- **Aucune décision** de santé, d'argent, de droit ou de couple ne s'appuie sur l'astrologie : si elle veut décider « parce que c'est le bon transit », aide-la à regarder aussi les faits (ses chiffres, ses priorités), et laisse-la décider.
- Pas de thème d'une **autre personne** sans que cette personne soit d'accord. Si elle l'est, ses données de naissance vont dans le même dossier scellé.
- Jamais de lecture qui fait peur ou qui enferme (« tu es comme ça »).
- Si elle traverse une période difficile, l'écoute passe avant la lecture (voir les limites du skill `introspection`).
- Rien de cette partie ne sort : ni alerte, ni téléphone, ni cockpit, ni contenu.
