# BonoBro

Carnet d'entraînement pour téléphone, avec des singes et des bananes. Aucune donnée ne quitte le téléphone.

- **Changer les phrases** : `js/textes.js`.
- **Changer le nom** : `manifest.webmanifest`, champs `name` et `short_name`. L'appli lit son nom à cet endroit.
- **Changer l'icône** : remplacer les images du dossier `icones`, en gardant les noms et les tailles.
- **Essayer avec de fausses données** : `node outils/apercu.cjs un-dossier`, puis ouvrir ce dossier avec un petit serveur local.
- **Mises à jour** : avant chaque mise en ligne, lancer `node outils/versions.cjs`. Chaque fichier modifié arrive sur le téléphone tout seul. L'appli le télécharge à une ouverture et l'utilise à la suivante. Un nouveau fichier doit être ajouté à la liste de `sw.js`.
- **À ne jamais changer** : l'adresse du site, `NOM_BASE` dans `js/donnees.js` et les identifiants d'exercices dans `js/bibliotheque.js`, sinon l'historique est perdu de vue.
- **Tester** : `node --test tests/*.cjs`.
