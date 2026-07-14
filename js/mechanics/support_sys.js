import { VFXManager } from '../ui/vfx_manager.js';

/**
 * SupportSystem: Menangani efek 'Support' saat unit menyerang.
 * Efek ini aktif saat unit menyerang dan memberikan buff ke unit di kanannya.
 */
export const SupportSystem = {
    
    /**
     * Memicu semua efek Support di papan.
     * @param {Array} attackingBoard - Array unit yang sedang menyerang, dalam urutan dari kiri ke kanan.
     * @param {Object} engine - Instance GameEngine.
     */
    trigger(attackingBoard, engine) {
        if (!attackingBoard || attackingBoard.length < 2) return;

        attackingBoard.forEach((unit, index) => {
            // Efek support hanya aktif jika unit punya keyword 'Support' dan ada unit di kanannya
            if (unit.keywords && unit.keywords.includes("Support") && index < attackingBoard.length - 1) {
                const supportedUnit = attackingBoard[index + 1];
                
                console.log(`[SUPPORT] ${unit.name} mendukung ${supportedUnit.name}`);

                // Cek ID kartu untuk logika spesifik
                switch (unit.id) {
                    case 'JB-UNIT-004': // Sisingaan
                        this.handleSisingaan(supportedUnit);
                        break;
                    
                    case 'JB-UNIT-002': // Nyi Pohaci (Dewi Padi)
                        this.handleNyiPohaci(supportedUnit);
                        break;

                    case 'SM-UNIT-001': // Harimau Sumatera
                        this.handleHarimauSumatera(supportedUnit);
                        break;

                    case 'SM-UNIT-003': // Hulubalang Melayu
                        this.handleHulubalangMelayu(supportedUnit);
                        break;
                }
            }
        });
    },

    handleSisingaan(supportedUnit) {
        supportedUnit.stats.atk += 2;
        supportedUnit.stats.hp += 2;
        if (!supportedUnit.keywords.includes("Overwhelm")) supportedUnit.keywords.push("Overwhelm");
        VFXManager.showFloatingText(`card-${supportedUnit.uid || supportedUnit.id}`, '+2|+2 Overwhelm', '#e67e22');
    },

    handleNyiPohaci(supportedUnit) {
        supportedUnit.stats.hp += 2;
        if (!supportedUnit.keywords.includes("Regeneration")) supportedUnit.keywords.push("Regeneration");
        VFXManager.showFloatingText(`card-${supportedUnit.uid || supportedUnit.id}`, '+0|+2 Regen', '#2ecc71');
    },

    handleHarimauSumatera(supportedUnit) {
        if (!supportedUnit.keywords) supportedUnit.keywords = [];
        if (!supportedUnit.keywords.includes("Fearsome")) {
            supportedUnit.keywords.push("Fearsome");
            VFXManager.showFloatingText(`card-${supportedUnit.uid || supportedUnit.id}`, 'FEARSOME', '#8e44ad');
        }
    },

    handleHulubalangMelayu(supportedUnit) {
        supportedUnit.stats.atk += 1;
        supportedUnit.stats.hp += 1;
        VFXManager.showFloatingText(`card-${supportedUnit.uid || supportedUnit.id}`, '+1|+1', '#2ecc71');
    }
};