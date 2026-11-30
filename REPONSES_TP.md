# BieroScope — Réponses aux questions du TP

## Page 2 — Questions de compréhension

1. `fetch()` renvoie immédiatement une **promesse** qui permettra d'obtenir une réponse HTTP ; ce n'est pas directement un objet bière.
2. Le premier `await` attend la réponse HTTP ; le second attend la lecture et la conversion du corps JSON par `response.json()`.
3. Une fonction `async` renvoie **toujours une Promise** (promesse), même si sa valeur de retour est une valeur simple.
4. `response.ok` permet de vérifier que la réponse est un succès HTTP (statut de 200 à 299). Un 404 ou un 500 ne provoque pas à lui seul un rejet de `fetch()`.
5. En cas de succès, l'ordre attendu est : **A - début**, **D - suite du programme**, **B - réponse reçue**, **C - [nom de la bière]**. Après le premier `await`, le programme principal continue ; les lignes suivantes de `observer()` s'exécutent après la réponse.

## Page 3 — Découverte de l'API

1. Routes : `/beers?page=1&per_page=10` (liste) et `/beers/1` (détail).
2. Dans le JSON : `[` et `]` entourent le tableau de la liste ; `{` et `}` entourent un objet bière.
3. Les valeurs exactes de `name`, `abv` et `image` dépendent de la réponse de l'API et doivent être relevées dans l'onglet Réseau du navigateur. Il ne faut pas les inventer.
4. Une liste contient plusieurs objets et doit être parcourue (`for...of`) ; un détail renvoie un seul objet, dont on lit directement les propriétés (`biere.name`, etc.).
5. Dans DevTools (F12) > Réseau / Network, filtrer par Fetch/XHR, lancer le chargement, puis relever la requête GET et son statut HTTP (200 en cas de réussite).

## Page 5 — Mission 1

- `response` est l'objet **Response** du navigateur : statut, en-têtes, méthodes de lecture du corps. `bieres` est le **tableau JavaScript** obtenu en convertissant le JSON.
- Sans `await` avant `response.json()`, on récupère une **Promise**, pas encore le tableau : un `for...of` ou `afficherBieres(bieres)` ne fonctionne pas comme prévu.

## Page 6 — Mission 4

- On utilise `[biere]` pour former un tableau contenant un seul objet, car `afficherBieres()` attend une liste d'objets, parcourue avec `for...of`.

## Cheminement demandé au rendu

1. L'utilisateur clique sur **Charger**, **Fiche au hasard**, ou valide le formulaire.
2. Un gestionnaire d'événement démarre la fonction `async` correspondante, puis affiche un message de chargement et désactive tous les boutons.
3. `fetch()` effectue une requête GET vers l'API (avec paramètres de recherche si nécessaire).
4. `response.ok` vérifie le succès HTTP. En cas d'erreur HTTP, le programme déclenche une exception.
5. `await response.json()` convertit les données reçues en tableau ou en objet JavaScript.
6. `afficherBieres()` supprime les anciennes cartes et crée les nouvelles à partir des données, sans rechargement de page.
7. En cas d'échec, `catch` affiche le message compréhensible et le détail technique dans la console ; `finally` réactive les boutons.

## Recette (tests à effectuer dans un navigateur)

- [ ] Cliquer deux fois sur « Charger » : toujours 10 cartes, pas 20.
- [ ] Rechercher « punk » : requête contenant `beer_name=punk`.
- [ ] Rechercher « punk ipa » : requête contenant `beer_name=punk_ipa` (encodée dans l'URL).
- [ ] Rechercher « zzzzaucunresultat123 » : « Aucun résultat » et aucune ancienne carte.
- [ ] Rechercher une valeur vide : retour aux 10 premières fiches.
- [ ] « Fiche au hasard » : une seule carte.
- [ ] Ralentissement réseau : message de chargement et boutons désactivés.
- [ ] Mode hors connexion : message d'erreur et boutons de nouveau actifs.
- [ ] Route inexistante : erreur HTTP détectée par `response.ok` (attention : ici une URL de secours est également tentée).
- [ ] Retour en ligne : chargement possible sans recharger la page.

**Important :** ces cases ne sont pas cochées, car les tests réels dépendent du navigateur, du réseau et de la disponibilité de l'API.

## Capture demandée

Ouvrir `index.html` avec Live Server, cliquer sur « Charger le catalogue », puis faire une capture écran de la page contenant les dix fiches. Une vraie capture de l'application connectée n'est possible qu'après un chargement réussi de l'API.
