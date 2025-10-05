// sw.js - Service Worker pour l'application de collecte d'images
const CACHE_NAME = "image-collector-cameroun-v1.2";
const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./images/logo.png", // ← AJOUTEZ CETTE LIGNE
  "./js/app.js",
  "./js/utils.js",
  "./js/storage.js",
  "./js/geo.js",
  "./js/ui.js",
  "./manifest.json",
  "https://unpkg.com/leaflet@1.7.1/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.7.1/dist/leaflet.js",
];

// Installation du Service Worker
self.addEventListener("install", function (event) {
  console.log("Service Worker: Installation en cours...");

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        console.log("Service Worker: Mise en cache des ressources");
        return cache.addAll(urlsToCache);
      })
      .then(function () {
        console.log("Service Worker: Installation terminée");
        return self.skipWaiting();
      })
      .catch(function (error) {
        console.error("Service Worker: Erreur lors de l'installation:", error);
      })
  );
});

// Activation du Service Worker
self.addEventListener("activate", function (event) {
  console.log("Service Worker: Activation en cours...");

  event.waitUntil(
    caches
      .keys()
      .then(function (cacheNames) {
        return Promise.all(
          cacheNames.map(function (cacheName) {
            if (cacheName !== CACHE_NAME) {
              console.log(
                "Service Worker: Suppression de l'ancien cache",
                cacheName
              );
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(function () {
        console.log("Service Worker: Activation terminée");
        return self.clients.claim();
      })
  );
});

// Interception des requêtes
self.addEventListener("fetch", function (event) {
  // Ignorer les requêtes non-GET et les requêtes vers des APIs externes spécifiques
  if (event.request.method !== "GET") return;

  // Ignorer les requêtes de géolocalisation et autres APIs sensibles
  if (
    event.request.url.includes("/geolocation/") ||
    event.request.url.includes("/api/")
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (response) {
      // Retourner la ressource en cache si disponible
      if (response) {
        console.log(
          "Service Worker: Ressource servie depuis le cache:",
          event.request.url
        );
        return response;
      }

      // Sinon, faire la requête réseau
      console.log(
        "Service Worker: Chargement depuis le réseau:",
        event.request.url
      );
      return fetch(event.request)
        .then(function (networkResponse) {
          // Vérifier si la réponse est valide
          if (
            !networkResponse ||
            networkResponse.status !== 200 ||
            networkResponse.type !== "basic"
          ) {
            return networkResponse;
          }

          // Mettre en cache la nouvelle ressource
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, responseToCache);
          });

          return networkResponse;
        })
        .catch(function (error) {
          console.error("Service Worker: Erreur de fetch:", error);

          // Pour les pages, retourner la page d'accueil en cas d'erreur
          if (event.request.destination === "document") {
            return caches.match("./index.html");
          }

          // Pour les images, retourner une image de fallback
          if (event.request.destination === "image") {
            return new Response(
              '<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f0f0f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="16" fill="#666">Image non disponible</text></svg>',
              { headers: { "Content-Type": "image/svg+xml" } }
            );
          }

          throw error;
        });
    })
  );
});

// Gestion des messages depuis l'application
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Gestion de la synchronisation en arrière-plan
self.addEventListener("sync", function (event) {
  if (event.tag === "background-sync") {
    console.log("Service Worker: Synchronisation en arrière-plan");
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  // Ici vous pourriez synchroniser des données avec un serveur
  console.log("Service Worker: Synchronisation des données...");
}
