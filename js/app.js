// Application principale
class ImageCollectorApp {
  constructor() {
    this.collections = [];
    this.selectedImages = [];
    this.filteredCollections = null;

    this.geoManager = new GeoManager();
    this.uiManager = new UIManager(this);
    this.storageManager = StorageManager;

    this.init();
  }

  async init() {
    try {
      this.collections = this.storageManager.loadCollections();
      this.uiManager.init();
      await this.activateAutoGeo();
      this.uiManager.renderCollections();

      console.log("Application initialisée avec succès");
    } catch (error) {
      console.error("Erreur lors de l'initialisation:", error);
      Utils.showNotification(
        "Erreur lors du chargement de l'application",
        "error"
      );
    }
  }

  async activateAutoGeo() {
    try {
      this.uiManager.updateGeoButtonState("auto-geo");
      this.uiManager.showManualCoords(false);
      this.uiManager.showMapContainer(false);

      await this.geoManager.getCurrentPosition();
      Utils.showNotification("Position obtenue avec succès!");
    } catch (error) {
      console.error("Erreur géolocalisation:", error);
      Utils.showNotification(error.message, "error");
      // Fallback sur la géolocalisation manuelle
      this.activateManualGeo();
    }
  }

  activateManualGeo() {
    this.uiManager.updateGeoButtonState("manual-geo");
    this.uiManager.showManualCoords(true);
    this.uiManager.showMapContainer(false);

    // Coordonnées par défaut (Yaoundé)
    this.uiManager.setManualCoordinates(3.848, 11.5021);
    this.geoManager.currentLocation = { lat: 3.848, lng: 11.5021 };
  }

  activateMapGeo() {
    this.uiManager.updateGeoButtonState("map-geo");
    this.uiManager.showManualCoords(false);
    this.uiManager.showMapContainer(true);

    if (!this.geoManager.map) {
      this.geoManager.initMap("map");
    }
  }

  async handleImageSelection(event) {
    const files = Array.from(event.target.files);
    await this.processImageFiles(files);
  }

  async handleDroppedFiles(files) {
    await this.processImageFiles(Array.from(files));
  }

  async processImageFiles(files) {
    for (const file of files) {
      try {
        Utils.validateImage(file);

        const optimizedFile = await Utils.optimizeImage(file);
        this.selectedImages.push(optimizedFile);

        this.createImagePreview(optimizedFile, file.name);
      } catch (error) {
        Utils.showNotification(error.message, "error");
      }
    }

    // Réinitialiser l'input
    document.getElementById("image-input").value = "";
  }

  createImagePreview(file, originalName) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const previewItem = document.createElement("div");
      previewItem.className = "preview-item";

      const img = document.createElement("img");
      img.src = e.target.result;
      img.alt = originalName;

      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-btn";
      removeBtn.innerHTML = "×";
      removeBtn.title = "Supprimer cette image";
      removeBtn.addEventListener("click", () => {
        const index = this.selectedImages.indexOf(file);
        if (index !== -1) {
          this.selectedImages.splice(index, 1);
        }
        previewItem.remove();
      });

      previewItem.appendChild(img);
      previewItem.appendChild(removeBtn);
      document.getElementById("image-preview").appendChild(previewItem);
    };
    reader.readAsDataURL(file);
  }

  async handleFormSubmit(event) {
    event.preventDefault();

    try {
      const formData = this.uiManager.getFormData();
      const validation = this.validateFormData(formData);

      if (!validation.isValid) {
        Utils.showNotification(validation.errors.join(", "), "error");
        return;
      }

      if (this.selectedImages.length === 0) {
        Utils.showNotification(
          "Veuillez sélectionner au moins une image",
          "error"
        );
        return;
      }

      // Traiter chaque image sélectionnée
      for (const imageFile of this.selectedImages) {
        await this.addToCollection(formData, imageFile);
      }

      // Sauvegarder et réinitialiser
      this.storageManager.saveCollections(this.collections);
      this.uiManager.renderCollections();
      this.uiManager.resetForm();
      this.selectedImages = [];

      Utils.showNotification(
        `${this.selectedImages.length} image(s) ajoutée(s) à votre collection!`
      );

      // Revenir à la géolocalisation automatique
      await this.activateAutoGeo();
    } catch (error) {
      console.error("Erreur lors de l'ajout:", error);
      Utils.showNotification("Erreur lors de l'ajout à la collection", "error");
    }
  }

  validateFormData(formData) {
    const errors = [];

    if (!formData.collectorName?.trim())
      errors.push("Le nom du collecteur est obligatoire");
    if (!formData.region) errors.push("La région est obligatoire");
    if (!formData.ville) errors.push("La ville est obligatoire");
    if (!formData.quartier) errors.push("Le quartier est obligatoire");

    // Validation des coordonnées si mode manuel
    if (document.getElementById("manual-coords").style.display === "block") {
      const coordValidation = this.geoManager.validateCoordinates(
        formData.latitude,
        formData.longitude
      );
      if (!coordValidation.valid) {
        errors.push(coordValidation.error);
      } else if (coordValidation.warning) {
        Utils.showNotification(coordValidation.warning, "warning");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async addToCollection(formData, imageFile) {
    const reader = new FileReader();

    return new Promise((resolve) => {
      reader.onload = (e) => {
        const collectionItem = {
          id: Date.now() + Math.random(),
          collectorName: formData.collectorName, // NOUVEAU CHAMP
          region: formData.region,
          ville: formData.ville,
          quartier: formData.quartier,
          location: this.geoManager.currentLocation,
          imageData: e.target.result,
          date: new Date().toISOString(),
          fileName: imageFile.name || "image.jpg",
        };

        this.collections.unshift(collectionItem);
        resolve();
      };
      reader.readAsDataURL(imageFile);
    });
  }

  filterCollections(query) {
    if (!query.trim()) {
      this.uiManager.renderCollections();
      this.filteredCollections = null;
      return;
    }

    const filtered = this.collections.filter(
      (item) =>
        item.collectorName.toLowerCase().includes(query.toLowerCase()) ||
        item.region.toLowerCase().includes(query.toLowerCase()) ||
        item.ville.toLowerCase().includes(query.toLowerCase()) ||
        item.quartier.toLowerCase().includes(query.toLowerCase())
    );

    this.filteredCollections = filtered;
    this.uiManager.renderCollections(filtered);
  }

  exportCollection() {
    const collectionsToExport = this.filteredCollections || this.collections;

    if (collectionsToExport.length === 0) {
      Utils.showNotification("Aucune donnée à exporter", "warning");
      return;
    }

    this.storageManager.exportToJSON(collectionsToExport);
  }

  clearCollection() {
    if (this.storageManager.clearAllData()) {
      this.collections = [];
      this.filteredCollections = null;
      this.uiManager.renderCollections();
    }
  }

  getStats() {
    return this.storageManager.getCollectionStats(this.collections);
  }
}

// Initialisation de l'application
document.addEventListener("DOMContentLoaded", () => {
  window.app = new ImageCollectorApp();
});
