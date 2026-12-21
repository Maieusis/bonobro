# BonoBro

Carnet d'entraînement pour téléphone, avec un bonobo et des bananes. Aucune donnée ne quitte le téléphone.

- **Changer les phrases** : `js/textes.js`.
- **Changer le nom** : `manifest.webmanifest`, champs `name` et `short_name`. L'appli lit son nom à cet endroit.
- **Changer l'icône** : le dessin est dans `js/singe.js`, puis `node outils/icones.cjs`.
- **Mises à jour** : chaque fichier modifié arrive sur le téléphone tout seul. L'appli le télécharge à une ouverture et l'utilise à la suivante. Un nouveau fichier doit être ajouté à la liste de `sw.js`.
- **À ne jamais changer** : l'adresse du site, `NOM_BASE` dans `js/donnees.js` et les identifiants d'exercices dans `js/bibliotheque.js`, sinon l'historique est perdu de vue.
- **Tester** : `node --test tests/*.cjs`.
