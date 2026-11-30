const CACHE_NAME = 'brewmaster-static-v1';
 
const APP_SHELL = [
 
  './',
 
  './index.html',
 
  './manifest.webmanifest',
 
  './style.css',
 
  './app.js'
 
];
 
    self.addEventListener('install', event => {
    
    event.waitUntil(
    
        caches.open(CACHE_NAME)
            .then(cache => {
            return cache.addAll(APP_SHELL);
        })
    
    );
    
    self.addEventListener('fetch', event => { 

    const request = event.request; 

    const url = new URL(request.url); 

    if (request.method !== 'GET' || url.origin !== self.location.origin) return; 
    
        event.respondWith(
            caches.match(request)
            .then(cachedResponse => {
                if (cachedResponse) {
                return cachedResponse;
                }
        
                return fetch(request);
            })
        );

    });

    async function initialiserCatalogue() {
 
    const bieresLocales = await lireBieresLocales();
    
    afficherBieres(bieresLocales);
    
    try {
    
        const reponse = await fetch('URL_DE_VOTRE_API');
    
        if (!reponse.ok) {
        throw new Error('Erreur lors de la récupération des bières');
        }
    
        const bieresDistantes = await reponse.json();
    
        const catalogueFusionne = fusionnerBieres(
        bieresLocales,
        bieresDistantes
        );
    
    
        await enregistrerBieresLocales(catalogueFusionne);
    
        afficherBieres(catalogueFusionne);
        afficherMessage('Catalogue actualisé');
    
    } catch (erreur) {
    
        console.error('Erreur réseau :', erreur);
    
        afficherBieres(bieresLocales);
    
        afficherMessage(
        'Mode hors connexion : données locales'
        );
    }
    }

});