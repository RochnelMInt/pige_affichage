// Utilitaires généraux
class Utils {
    static showNotification(message, type = 'success', duration = 5000) {
        // Supprimer les notifications existantes
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => notif.remove());

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span class="notification-icon">${this.getNotificationIcon(type)}</span>
            <span class="notification-message">${message}</span>
        `;
        
        // Styles pour l'icône et le message
        const style = document.createElement('style');
        style.textContent = `
            .notification {
                display: flex;
                align-items: center;
                gap: 10px;
                min-width: 300px;
                max-width: 500px;
            }
            .notification-icon {
                font-size: 18px;
            }
        `;
        if (!document.querySelector('#notification-styles')) {
            style.id = 'notification-styles';
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        // Animation d'entrée
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
            notification.style.opacity = '1';
        }, 10);

        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }, duration);

        return notification;
    }

    static getNotificationIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || icons.info;
    }

    static formatDate(date) {
        return new Date(date).toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    static formatDateShort(date) {
        return new Date(date).toLocaleDateString('fr-FR');
    }

    static validateImage(file) {
        const maxSize = 10 * 1024 * 1024; // 10MB
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        
        if (file.size > maxSize) {
            throw new Error(`L'image "${file.name}" est trop volumineuse (${(file.size/1024/1024).toFixed(1)}MB). Maximum: 10MB`);
        }
        
        if (!allowedTypes.includes(file.type)) {
            throw new Error(`Format non supporté: ${file.type}. Utilisez JPEG, PNG, WebP ou GIF`);
        }
        
        return true;
    }

    static async optimizeImage(file, maxWidth = 1200, quality = 0.8) {
        return new Promise((resolve, reject) => {
            try {
                this.validateImage(file);
                
                // Si l'image est déjà petite, retourner le fichier original
                if (file.size < 500 * 1024) { // 500KB
                    resolve(file);
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = new Image();
                    img.onload = () => {
                        // Ne pas redimensionner si l'image est plus petite que maxWidth
                        if (img.width <= maxWidth) {
                            resolve(file);
                            return;
                        }

                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        
                        // Calcul des nouvelles dimensions
                        let width = img.width;
                        let height = img.height;
                        
                        if (width > maxWidth) {
                            height = (height * maxWidth) / width;
                            width = maxWidth;
                        }
                        
                        canvas.width = width;
                        canvas.height = height;

                        // Amélioration de la qualité du redimensionnement
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        canvas.toBlob(resolve, 'image/jpeg', quality);
                    };
                    img.onerror = () => reject(new Error('Erreur lors du chargement de l\'image'));
                    img.src = e.target.result;
                };
                reader.onerror = () => reject(new Error('Erreur lors de la lecture du fichier'));
                reader.readAsDataURL(file);
            } catch (error) {
                reject(error);
            }
        });
    }

    static debounce(func, wait, immediate = false) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                if (!immediate) func(...args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func(...args);
        };
    }

    static throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    static getCameroonCities() {
        return {
            'Adamaoua': ['Ngaoundéré', 'Meiganga', 'Tibati', 'Banyo', 'Djohong'],
            'Centre': ['Yaoundé', 'Mfou', 'Obala', 'Mbalmayo', 'Monatélé', 'Nanga-Eboko', 'Akonolinga'],
            'Est': ['Bertoua', 'Batouri', 'Abong-Mbang', 'Dimako', 'Garoua-Boulaï', 'Yokadouma'],
            'Extrême-Nord': ['Maroua', 'Kousséri', 'Mora', 'Yagoua', 'Mokolo', 'Kaélé', 'Mindif'],
            'Littoral': ['Douala', 'Nkongsamba', 'Edéa', 'Loum', 'Manjo', 'Mbanga', 'Penja'],
            'Nord': ['Garoua', 'Guider', 'Pitoa', 'Figuil', 'Lagdo', 'Rey-Bouba', 'Tcholliré'],
            'Nord-Ouest': ['Bamenda', 'Kumbo', 'Wum', 'Nkambe', 'Ndop', 'Bali', 'Sabes'],
            'Ouest': ['Bafoussam', 'Dschang', 'Mbouda', 'Foumban', 'Bangangté', 'Bafang', 'Bandjoun'],
            'Sud': ['Ebolowa', 'Kribi', 'Sangmélima', 'Mvangan', 'Ambam', 'Lolodorf', 'Akom II'],
            'Sud-Ouest': ['Buéa', 'Limbe', 'Kumba', 'Mamfe', 'Tiko', 'Mundemba', 'Ekondo-Titi']
        };
    }

    static getCameroonQuartiers(ville) {
        const quartiers = {
            'Yaoundé': ['Bastos', 'Mvog-Betsi', 'Nkolndongo', 'Mvolyé', 'Biyem-Assi', 'Mendong', 'Ekounou', 'Nlongkak', 'Messassi', 'Odza'],
            'Douala': ['Bonapriso', 'Bonanjo', 'Akwa', 'Deïdo', 'Bépanda', 'Makepe', 'Logpom', 'New Bell', 'Bali', 'Kotto'],
            'Garoua': ['Laindé', 'Poumpoumré', 'Djamboutou', 'Lawan', 'Roumdé-Adia', 'Doubourou', 'Demsa'],
            'Maroua': ['Domayo', 'Dougoi', 'Palar', 'Zokok', 'Doufoura', 'Djarengol', 'Kodek'],
            'Bamenda': ['Commercial Avenue', 'Nkwen', 'Mankon', 'Bafut', 'Metta Quarter', 'Bambui', 'Up Station'],
            'Bafoussam': ['Banengo', 'Djeleng', 'Kamkop', 'Quartier Haussa', 'Quartier Evêché', 'Ndiangdam', 'Tamdja'],
            'Bertoua': ['Petit Paris', 'Quartier B', 'Nkolbikon', 'Mandin', 'Sabel', 'Gbakada', 'Mpoula'],
            'Ngaoundéré': ['Walédé', 'Dang', 'Karewa', 'Lobara', 'Sabongari', 'Mbé', 'Lac'],
            'Buéa': ['Molyko', 'Bonduma', 'Great Soppo', 'Small Soppo', 'Muea', 'Bokwaongo', 'Sandpit'],
            'Limbe': ['Down Beach', 'Church Street', 'Bota', 'Mabeta', 'Clerks Quarter', 'Bokova', 'Batoke'],
            'Kumba': ['Fiango', 'Mbengwi Road', 'Buea Road', 'Bamenda Road', 'Commercial Avenue', 'Mile 1', 'Mile 2'],
            'Ebolowa': ['Quartier Administratif', 'Nkolmveng', 'Mengong', 'Biwong', 'Nlono', 'Akom', 'Biboulou']
        };

        // Retourne les quartiers de la ville ou des quartiers génériques
        return quartiers[ville] || [
            'Centre-ville', 
            'Quartier Résidentiel', 
            'Quartier Commercial', 
            'Quartier Industriel',
            'Quartier Administratif',
            'Quartier des Affaires'
        ];
    }

    static generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    static formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    static async readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    static sanitizeFilename(filename) {
        return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
    }

    static isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    static getBrowserInfo() {
        const ua = navigator.userAgent;
        return {
            isChrome: /Chrome/.test(ua),
            isFirefox: /Firefox/.test(ua),
            isSafari: /Safari/.test(ua),
            isMobile: this.isMobile()
        };
    }
}