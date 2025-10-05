// Gestion de la géolocalisation
class GeoManager {
    constructor() {
        this.currentLocation = null;
        this.map = null;
        this.marker = null;
        this.isMapInitialized = false;
    }

    async getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('La géolocalisation n\'est pas supportée par votre navigateur.'));
                return;
            }

            // Show loading state
            const autoGeoBtn = document.getElementById('auto-geo');
            const originalText = autoGeoBtn.innerHTML;
            autoGeoBtn.innerHTML = '<span class="loading-spinner"></span> Localisation...';

            navigator.geolocation.getCurrentPosition(
                position => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    // Restore button text
                    autoGeoBtn.innerHTML = originalText;
                    resolve(this.currentLocation);
                },
                error => {
                    // Restore button text
                    autoGeoBtn.innerHTML = originalText;
                    const errorMessage = this.getGeolocationError(error);
                    reject(new Error(errorMessage));
                },
                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 60000
                }
            );
        });
    }

    getGeolocationError(error) {
        const errorMessages = {
            1: 'Permission de géolocalisation refusée. Veuillez autoriser l\'accès à votre position dans les paramètres de votre navigateur.',
            2: 'Position indisponible. Vérifiez votre connexion internet et assurez-vous que le GPS est activé.',
            3: 'Délai de requête dépassé. La géolocalisation prend trop de temps. Veuillez réessayer.',
            0: 'Erreur inconnue de géolocalisation. Veuillez utiliser une autre méthode.'
        };
        return errorMessages[error.code] || errorMessages[0];
    }

    initMap(containerId, initialPosition = [3.8480, 11.5021]) {
        // Position par défaut: Yaoundé
        try {
            this.map = L.map(containerId).setView(initialPosition, 13);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributeurs',
                maxZoom: 18
            }).addTo(this.map);

            // Ajouter un marqueur
            this.marker = L.marker(initialPosition, {
                draggable: true,
                title: 'Glissez-moi pour ajuster la position'
            }).addTo(this.map);

            this.currentLocation = {
                lat: initialPosition[0],
                lng: initialPosition[1]
            };

            // Ajouter un popup au marqueur
            this.marker.bindPopup('Position sélectionnée<br>Glissez pour ajuster').openPopup();

            // Événements
            this.marker.on('dragend', () => {
                const position = this.marker.getLatLng();
                this.currentLocation = {
                    lat: position.lat,
                    lng: position.lng
                };
                // Mettre à jour le popup
                this.marker.setPopupContent(`
                    Position sélectionnée<br>
                    Lat: ${position.lat.toFixed(6)}<br>
                    Lng: ${position.lng.toFixed(6)}
                `).openPopup();
            });

            this.map.on('click', (e) => {
                this.marker.setLatLng(e.latlng);
                this.currentLocation = {
                    lat: e.latlng.lat,
                    lng: e.latlng.lng
                };
                this.marker.setPopupContent(`
                    Position sélectionnée<br>
                    Lat: ${e.latlng.lat.toFixed(6)}<br>
                    Lng: ${e.latlng.lng.toFixed(6)}
                `).openPopup();
            });

            // Ajouter le contrôle de localisation
            const locateControl = L.control.locate({
                position: 'topright',
                drawCircle: true,
                follow: true,
                setView: true,
                keepCurrentZoomLevel: true,
                markerStyle: {
                    weight: 1,
                    opacity: 0.8,
                    fillOpacity: 0.8
                },
                circleStyle: {
                    weight: 1,
                    opacity: 0.8,
                    fillOpacity: 0.8
                },
                icon: 'fa fa-location-arrow',
                metric: true,
                strings: {
                    title: "Montrer ma position",
                    popup: "Vous êtes dans un rayon de {distance} {unit} de ce point"
                },
                locateOptions: {
                    maxZoom: 16,
                    watch: true,
                    enableHighAccuracy: true
                }
            }).addTo(this.map);

            this.isMapInitialized = true;
            return this.map;

        } catch (error) {
            console.error('Erreur lors de l\'initialisation de la carte:', error);
            throw new Error('Impossible de charger la carte. Vérifiez votre connexion internet.');
        }
    }

    setMapPosition(lat, lng) {
        if (this.map && this.marker) {
            const newPosition = [lat, lng];
            this.map.setView(newPosition, 13);
            this.marker.setLatLng(newPosition);
            this.currentLocation = { lat, lng };
            this.marker.setPopupContent(`
                Position définie<br>
                Lat: ${lat.toFixed(6)}<br>
                Lng: ${lng.toFixed(6)}
            `).openPopup();
        }
    }

    validateCoordinates(lat, lng) {
        const latNum = parseFloat(lat);
        const lngNum = parseFloat(lng);
        
        if (isNaN(latNum) || isNaN(lngNum)) {
            return { valid: false, error: 'Les coordonnées doivent être des nombres valides' };
        }
        
        if (latNum < -90 || latNum > 90) {
            return { valid: false, error: 'La latitude doit être entre -90 et 90 degrés' };
        }
        
        if (lngNum < -180 || lngNum > 180) {
            return { valid: false, error: 'La longitude doit être entre -180 et 180 degrés' };
        }

        // Validation spécifique au Cameroun (coordonnées approximatives)
        const cameroonBounds = {
            north: 13.0,
            south: 1.0,
            west: 8.0,
            east: 16.0
        };

        if (latNum < cameroonBounds.south || latNum > cameroonBounds.north || 
            lngNum < cameroonBounds.west || lngNum > cameroonBounds.east) {
            return { 
                valid: true, 
                warning: 'Ces coordonnées semblent être en dehors du Cameroun. Vérifiez leur exactitude.' 
            };
        }

        return { valid: true };
    }

    getCurrentLocation() {
        return this.currentLocation;
    }

    setCurrentLocation(lat, lng) {
        this.currentLocation = { lat, lng };
    }

    // Méthode pour géocoder une adresse (version simplifiée)
    async geocodeAddress(region, ville, quartier) {
        // Cette méthode pourrait être connectée à un service de géocoding
        // Pour l'instant, retourne des coordonnées par défaut basées sur la ville
        const cityCoordinates = {
            'Yaoundé': [3.8480, 11.5021],
            'Douala': [4.0511, 9.7679],
            'Garoua': [9.3018, 13.3933],
            'Maroua': [10.5957, 14.3247],
            'Bamenda': [5.9630, 10.1591],
            'Bafoussam': [5.4770, 10.4176],
            'Bertoua': [4.5740, 13.6830],
            'Ngaoundéré': [7.3160, 13.5830],
            'Buéa': [4.1550, 9.2430],
            'Limbe': [4.0160, 9.2130],
            'Kumba': [4.6410, 9.4470],
            'Ebolowa': [2.9170, 11.1500]
        };

        return cityCoordinates[ville] || [3.8480, 11.5021]; // Yaoundé par défaut
    }

    // Méthode pour calculer la distance entre deux points
    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371; // Rayon de la Terre en km
        const dLat = this.deg2rad(lat2 - lat1);
        const dLng = this.deg2rad(lng2 - lng1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
            Math.sin(dLng/2) * Math.sin(dLng/2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        const distance = R * c; // Distance en km
        return distance;
    }

    deg2rad(deg) {
        return deg * (Math.PI/180);
    }

    // Nettoyer la carte
    destroyMap() {
        if (this.map) {
            this.map.remove();
            this.map = null;
            this.marker = null;
            this.isMapInitialized = false;
        }
    }
}