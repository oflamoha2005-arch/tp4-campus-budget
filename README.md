# TP4 – CampusBudget (suivi de dépenses étudiantes)

Application React Native (Expo + TypeScript) réalisée dans le cadre du TP4 du chapitre 4
« Événements, état et formulaires » – Développement mobile avec React Native, IAIL S5.

## Lancer le projet

```bash
npm install
npx expo start
```

Le code de l'application tient dans un seul fichier : **`App.tsx`** (aucune dépendance
supplémentaire, aucune API, aucune persistance : tout reste en mémoire).

## Fonctionnalités

- Budget de départ : 200 MAD, quatre dépenses initiales (Cahier 35, Transport 20, Livre 120, Café 15).
- Formulaire contrôlé : libellé, montant, catégorie (Cours / Transport / Vie) et bouton **Ajouter**.
- Validation : libellé vide ou composé d'espaces refusé (avec `trim`), montant vide, nul, négatif ou
  non numérique refusé, écritures `12.5` et `12,5` acceptées, deux chiffres après la virgule maximum.
  Chaque erreur affiche un message explicite et n'ajoute aucune dépense.
- Identifiants uniques, y compris après des ajouts et des suppressions.
- Statistiques recalculées à chaque changement : nombre de dépenses, total, montant validé,
  montant en attente, budget restant sur 200 MAD (« Budget dépassé de X MAD » si le total dépasse).
- Actions sur chaque carte : **Valider / Remettre en attente**, **Modifier**, **Supprimer**.
- Mode modification : le formulaire est prérempli, le bouton devient **Enregistrer**, l'identifiant
  est conservé, et **Annuler** quitte l'édition sans rien changer.
- Filtre **Toutes / En attente** : il ne change que les cartes visibles, jamais les statistiques.
- Liste vide : message explicite.

Toutes les mises à jour du tableau de dépenses passent par `setDepenses()` avec `map()`,
`filter()` et la syntaxe `...` : le tableau d'état n'est jamais modifié directement.

## Structure

```
App.tsx          # toute l'application (types, validation, statistiques, interface)
index.ts         # point d'entrée Expo
app.json         # configuration Expo
```

## Auteur

Oufella Mohamed
