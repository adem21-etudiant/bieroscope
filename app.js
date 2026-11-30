const API_BASES = [
  "https://punkapi.dev/api/v3",
  "https://punkapi-alxiw.amvera.io/v3"
];

let apiCourante = API_BASES[0];

const catalogue = document.querySelector("#catalogue");
const statut = document.querySelector("#statut");
const formulaire = document.querySelector("#recherche-form");
const champNom = document.querySelector("#nom");
const boutonCharger = document.querySelector("#charger");
const boutonAleatoire = document.querySelector("#aleatoire");
const boutons = document.querySelectorAll("button");

const OBJECTIF_BIERES = 400;
const BIERES_PAR_PAGE = 80;

let chargementEnCours = false;
let toutesLesBieres = [];

 if ('serviceWorker' in navigator) { 

    navigator.serviceWorker.register('./sw.js') 

        .then(() => console.log('SW enregistré')) 

        .catch(console.error); 

    } 

function definirChargement(enCours, message = "") {
  chargementEnCours = enCours;

  for (const bouton of boutons) {
    bouton.disabled = enCours;
  }

  if (enCours) {
    catalogue.replaceChildren();
    statut.classList.remove("erreur");
    statut.textContent = message;
  }
}

function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("BeerDB", 1);

    request.onupgradeneeded = event => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains("beers")) {
        const store = db.createObjectStore("beers", {
          keyPath: "id"
        });

        store.createIndex("name", "name", {
          unique: false
        });
      } else {
        const store = request.transaction.objectStore("beers");

        if (!store.indexNames.contains("name")) {
          store.createIndex("name", "name", {
            unique: false
          });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function addToDB(db, beer) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("beers", "readwrite");
    const store = transaction.objectStore("beers");

    store.put(beer);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function getBeersFromDB(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("beers", "readonly");
    const store = transaction.objectStore("beers");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function demanderJSON(route) {
  const bases = [
    apiCourante,
    ...API_BASES.filter(base => base !== apiCourante)
  ];

  let derniereErreur;

  for (const base of bases) {
    try {
      const response = await fetch(`${base}${route}`);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} : ${response.url}`
        );
      }

      const resultat = await response.json();

      apiCourante = base;

      return { resultat, base };

    } catch (erreur) {
      derniereErreur = erreur;

      console.warn(
        `Requête impossible sur ${base} :`,
        erreur
      );
    }
  }

  throw derniereErreur;
}

async function importerBieres(db) {
  const nombrePages = Math.ceil(
    OBJECTIF_BIERES / BIERES_PAR_PAGE
  );

  for (let page = 1; page <= nombrePages; page++) {
    statut.textContent =
      `Chargement des bières : page ${page}/${nombrePages}…`;

    const { resultat, base } = await demanderJSON(
      `/beers?page=${page}&per_page=${BIERES_PAR_PAGE}`
    );

    if (!Array.isArray(resultat)) {
      throw new Error(
        "La réponse de l'API n'est pas un tableau."
      );
    }

    if (resultat.length === 0) {
      console.warn(
        `Aucune bière trouvée sur la page ${page}`
      );
      break;
    }

    for (const biere of resultat) {
      await addToDB(db, {
        ...biere,
        _imageBase: base
      });
    }

    console.log(
      `Page ${page}/${nombrePages} : ${resultat.length} bières récupérées`
    );
  }

  const bieres = await getBeersFromDB(db);

  console.log(
    `Import terminé : ${bieres.length} bières enregistrées`
  );

  return bieres;
}

function ajouterTexte(carte, balise, contenu) {
  const element = document.createElement(balise);

  element.textContent = contenu ?? "Non renseigné";

  carte.append(element);

  return element;
}

function afficherBieres(bieres) {
  catalogue.replaceChildren();

  for (const biere of bieres) {
    const carte = document.createElement("article");
    carte.className = "carte";

    ajouterTexte(
      carte,
      "h2",
      biere.name ?? "Nom non renseigné"
    );

    ajouterTexte(
      carte,
      "h3",
      biere.tagline ?? "Non renseigné"
    );

    ajouterTexte(
      carte,
      "p",
      biere.description ?? "Non renseigné"
    );

    ajouterTexte(
      carte,
      "p",
      `Alcool (ABV) : ${biere.abv ?? "Non renseigné"}${biere.abv == null ? "" : " %"}`
    );

    ajouterTexte(
      carte,
      "p",
      `Amertume (IBU) : ${biere.ibu ?? "Non renseigné"}`
    );

    const image = document.createElement("img");

    image.alt = `Illustration de ${biere.name ?? "la bière"}`;
    image.loading = "lazy";

    const messageImage = () => {
      image.remove();

      if (!carte.querySelector(".image-indisponible")) {
        const p = ajouterTexte(
          carte,
          "p",
          "Image indisponible"
        );

        p.className = "image-indisponible";
      }
    };

    image.addEventListener(
      "error",
      messageImage,
      { once: true }
    );

    if (biere.image) {
      const baseImages = biere._imageBase ?? apiCourante;

      image.src =
        `${baseImages}/images/${encodeURIComponent(biere.image)}`;

      carte.append(image);
    } else {
      messageImage();
    }

    catalogue.append(carte);
  }

  statut.classList.remove("erreur");

  statut.textContent = bieres.length
    ? `${bieres.length} fiche(s) affichée(s) parmi les données locales`
    : "Aucun résultat";
}

function afficherErreur(erreur) {
  console.error(
    "Impossible de charger les bières :",
    erreur
  );

  statut.classList.add("erreur");

  statut.textContent =
    "Impossible de charger les bières. Vérifiez la connexion ou le stockage local.";
}

async function initialiserApplication() {
  definirChargement(
    true,
    "Lecture du stockage local…"
  );

  try {
    const db = await initDB();

    let bieres = await getBeersFromDB(db);

    console.log(
      "Bières présentes dans IndexedDB :",
      bieres.length
    );

    if (bieres.length < OBJECTIF_BIERES) {
      statut.textContent =
        "Importation des bières depuis PunkAPI…";

      try {
        bieres = await importerBieres(db);
      } catch (erreurAPI) {
        console.warn(
          "Import API interrompu :",
          erreurAPI
        );

        bieres = await getBeersFromDB(db);

        if (bieres.length === 0) {
          throw erreurAPI;
        }

        console.log(
          "Utilisation des bières locales disponibles"
        );
      }

    } else {
      console.log(
        "400 bières déjà disponibles : aucun appel API"
      );
    }

    toutesLesBieres = bieres.slice(0, OBJECTIF_BIERES);

    console.log(
      "Nombre total de bières disponibles :",
      toutesLesBieres.length
    );

    afficherBieres(toutesLesBieres);

  } catch (erreur) {
    afficherErreur(erreur);

    if (toutesLesBieres.length === 0) {
      statut.textContent +=
        " Aucune donnée locale disponible.";
    }

  } finally {
    definirChargement(false);
  }
}

function chargerCatalogue() {
  if (chargementEnCours) return;

  champNom.value = "";

  afficherBieres(toutesLesBieres);
}

function rechercherBieres(nom) {
  if (chargementEnCours) return;

  const recherche = nom.trim().toLowerCase();

  if (!recherche) {
    afficherBieres(toutesLesBieres);
    return;
  }

  const resultats = toutesLesBieres.filter(biere =>
    (biere.name ?? "")
      .toLowerCase()
      .includes(recherche)
  );

  afficherBieres(resultats);
}

function chargerAleatoire() {
  if (chargementEnCours) return;

  if (toutesLesBieres.length === 0) {
    afficherBieres([]);
    return;
  }

  const index = Math.floor(
    Math.random() * toutesLesBieres.length
  );

  afficherBieres([
    toutesLesBieres[index]
  ]);
}

boutonCharger.addEventListener(
  "click",
  chargerCatalogue
);

boutonAleatoire.addEventListener(
  "click",
  chargerAleatoire
);

formulaire.addEventListener(
  "submit",
  event => {
    event.preventDefault();

    if (chargementEnCours) return;

    rechercherBieres(champNom.value);
  }
);

initialiserApplication();

