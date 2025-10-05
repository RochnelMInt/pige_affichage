// Gestion de l'interface utilisateur
class UIManager {
  constructor(app) {
    this.app = app;
    this.currentRegion = "";
    this.currentVille = "";
  }

  init() {
    this.bindEvents();
    this.setupLocationSelectors();
    this.setupSearch();
  }

  bindEvents() {
    // Géolocalisation
    document
      .getElementById("auto-geo")
      .addEventListener("click", () => this.app.activateAutoGeo());
    document
      .getElementById("manual-geo")
      .addEventListener("click", () => this.app.activateManualGeo());
    document
      .getElementById("map-geo")
      .addEventListener("click", () => this.app.activateMapGeo());

    // Images
    document
      .getElementById("image-upload")
      .addEventListener("click", () =>
        document.getElementById("image-input").click()
      );
    document
      .getElementById("image-input")
      .addEventListener("change", (e) => this.app.handleImageSelection(e));

    // Formulaire
    document
      .getElementById("collection-form")
      .addEventListener("submit", (e) => this.app.handleFormSubmit(e));

    // Actions collection
    document
      .getElementById("export-btn")
      .addEventListener("click", () => this.app.exportCollection());
    document
      .getElementById("clear-btn")
      .addEventListener("click", () => this.app.clearCollection());

    // Drag and drop
    this.setupDragAndDrop();
  }

  setupLocationSelectors() {
    const regionSelect = document.getElementById("region");
    const villeSelect = document.getElementById("ville");
    const quartierSelect = document.getElementById("quartier");

    regionSelect.addEventListener("change", (e) => {
      this.currentRegion = e.target.value;
      this.updateVillesSelect();
      quartierSelect.innerHTML =
        '<option value="">Sélectionnez d\'abord une ville</option>';
    });

    villeSelect.addEventListener("change", (e) => {
      this.currentVille = e.target.value;
      this.updateQuartiersSelect();
    });
  }

  updateVillesSelect() {
    const villeSelect = document.getElementById("ville");
    const cities = Utils.getCameroonCities();

    villeSelect.innerHTML = '<option value="">Sélectionnez une ville</option>';

    if (this.currentRegion && cities[this.currentRegion]) {
      cities[this.currentRegion].forEach((ville) => {
        const option = document.createElement("option");
        option.value = ville;
        option.textContent = ville;
        villeSelect.appendChild(option);
      });
    }
  }

  updateQuartiersSelect() {
    const quartierSelect = document.getElementById("quartier");
    const quartiers = Utils.getCameroonQuartiers(this.currentVille);

    quartierSelect.innerHTML =
      '<option value="">Sélectionnez un quartier</option>';

    quartiers.forEach((quartier) => {
      const option = document.createElement("option");
      option.value = quartier;
      option.textContent = quartier;
      quartierSelect.appendChild(option);
    });
  }

  setupSearch() {
    const searchInput = document.getElementById("search-input");
    const debouncedSearch = Utils.debounce((query) => {
      this.app.filterCollections(query);
    }, 300);

    searchInput.addEventListener("input", (e) => {
      debouncedSearch(e.target.value);
    });
  }

  setupDragAndDrop() {
    const uploadArea = document.getElementById("image-upload");

    ["dragenter", "dragover", "dragleave", "drop"].forEach((eventName) => {
      uploadArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
      e.preventDefault();
      e.stopPropagation();
    }

    ["dragenter", "dragover"].forEach((eventName) => {
      uploadArea.addEventListener(
        eventName,
        () => {
          uploadArea.style.borderColor = "#007a5e";
          uploadArea.style.backgroundColor = "#f0fff9";
        },
        false
      );
    });

    ["dragleave", "drop"].forEach((eventName) => {
      uploadArea.addEventListener(
        eventName,
        () => {
          uploadArea.style.borderColor = "#ddd";
          uploadArea.style.backgroundColor = "";
        },
        false
      );
    });

    uploadArea.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      this.app.handleDroppedFiles(files);
    });
  }

  renderCollections(collections = null) {
    const collectionsToRender = collections || this.app.collections;
    const collectionList = document.getElementById("collection-list");

    if (collectionsToRender.length === 0) {
      collectionList.innerHTML = `
            <div class="empty-state">
                <p>Aucune image dans votre collection pour le moment.</p>
                <p>Commencez par ajouter votre première image ci-dessus.</p>
            </div>
        `;
      return;
    }

    collectionList.innerHTML = collectionsToRender
      .map(
        (item) => `
        <div class="collection-item" data-id="${item.id}">
            <img src="${item.imageData}" alt="Collection ${item.ville}">
            <div class="collection-info">
                <h4>Collecteur: ${item.collectorName}</h4>
                <h3>${item.ville} - ${item.quartier}</h3>
                <p><strong>Région:</strong> ${item.region}</p>
                <p><strong>Date:</strong> ${Utils.formatDate(item.date)}</p>
                <p class="coordinates">${item.location.lat.toFixed(
                  6
                )}, ${item.location.lng.toFixed(6)}</p>
            </div>
        </div>
    `
      )
      .join("");
  }

  updateGeoButtonState(activeButton) {
    ["auto-geo", "manual-geo", "map-geo"].forEach((id) => {
      const btn = document.getElementById(id);
      btn.classList.remove("active");
    });
    document.getElementById(activeButton).classList.add("active");
  }

  showManualCoords(show) {
    document.getElementById("manual-coords").style.display = show
      ? "block"
      : "none";
  }

  showMapContainer(show) {
    document.getElementById("map-container").style.display = show
      ? "block"
      : "none";
  }

  setManualCoordinates(lat, lng) {
    document.getElementById("latitude").value = lat;
    document.getElementById("longitude").value = lng;
  }

  getFormData() {
    return {
      collectorName: document.getElementById("collector-name").value,
      region: document.getElementById("region").value,
      ville: document.getElementById("ville").value,
      quartier: document.getElementById("quartier").value,
      latitude: document.getElementById("latitude").value,
      longitude: document.getElementById("longitude").value,
    };
  }

  resetForm() {
    document.getElementById("collection-form").reset();
    document.getElementById("image-preview").innerHTML = "";
    this.currentRegion = "";
    this.currentVille = "";
    this.updateVillesSelect();
    this.updateQuartiersSelect();
  }

  showLoading(show) {
    // Implémentation d'un indicateur de chargement si nécessaire
  }
}
