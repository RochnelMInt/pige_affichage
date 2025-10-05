// Gestion du stockage des données
class StorageManager {
  static STORAGE_KEY = "camerounImageCollections";

  static saveCollections(collections) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(collections));
      return true;
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      Utils.showNotification(
        "Erreur lors de la sauvegarde des données",
        "error"
      );
      return false;
    }
  }

  static loadCollections() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Erreur lors du chargement:", error);
      Utils.showNotification("Erreur lors du chargement des données", "error");
      return [];
    }
  }

  static exportToJSON(collections) {
    const dataStr = JSON.stringify(collections, null, 2);
    const dataUri =
      "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

    const exportFileDefaultName = `collection-cameroun-${
      new Date().toISOString().split("T")[0]
    }.json`;
    const linkElement = document.createElement("a");
    linkElement.setAttribute("href", dataUri);
    linkElement.setAttribute("download", exportFileDefaultName);
    linkElement.click();

    Utils.showNotification("Collection exportée avec succès!");
  }

  static clearAllData() {
    if (
      confirm(
        "Êtes-vous sûr de vouloir supprimer toute votre collection ? Cette action est irréversible."
      )
    ) {
      localStorage.removeItem(this.STORAGE_KEY);
      Utils.showNotification(
        "Toutes les données ont été supprimées",
        "warning"
      );
      return true;
    }
    return false;
  }

  static getCollectionStats(collections) {
    const stats = {
      total: collections.length,
      byRegion: {},
      byVille: {},
      recent: collections.filter((item) => {
        const itemDate = new Date(item.date);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        return itemDate > weekAgo;
      }).length,
    };

    collections.forEach((item) => {
      stats.byRegion[item.region] = (stats.byRegion[item.region] || 0) + 1;
      stats.byVille[item.ville] = (stats.byVille[item.ville] || 0) + 1;
    });

    return stats;
  }
}
