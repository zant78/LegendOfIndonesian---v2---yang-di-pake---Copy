import { VFXManager } from '../ui/vfx_manager.js';

/**
 * EquipmentSystem: Menangani pemasangan senjata atau pusaka ke Unit.
 */
export const EquipmentSystem = {
    
    /**
     * Memasang equipment ke unit target.
     * @param {Object} unit - Objek unit di arena.
     * @param {Object} equipCard - Objek kartu equipment.
     */
    equip(unit, equipCard) {
        // 1. Jika unit sudah punya equipment, lepas yang lama dulu
        if (unit.equipment) {
            this.unequip(unit);
        }

        // 2. Simpan referensi equipment asli ke dalam unit
        unit.equipment = { ...equipCard };

        // 3. Tambahkan statistik (Atk & Hp)
        if (equipCard.stats) {
            unit.stats.atk += equipCard.stats.atk;
            unit.stats.hp += equipCard.stats.hp;
            // Simpan HP tambahan untuk referensi saat unequip
            unit.tempEquipHp = equipCard.stats.hp;
        }

        // 4. Tambahkan Keywords dari senjata (misal: Quick Attack)
        if (equipCard.keywords) {
            if (!unit.originalKeywords) unit.originalKeywords = [...unit.keywords];
            unit.keywords = [...new Set([...unit.keywords, ...equipCard.keywords])];
        }

        // 5. Visual Feedback
        VFXManager.showFloatingText(`card-${unit.id}`, 'TERPASANG!', '#f1c40f');
        console.log(`%c[EQUIP] ${equipCard.name} dipasang ke ${unit.name}`, "color: #3498db");
    },

    /**
     * Melepas equipment dari unit (Misal terkena spell "Recall" atau ganti senjata).
     * @param {Object} unit - Objek unit di arena.
     */
    unequip(unit) {
        if (!unit.equipment) return;

        const eq = unit.equipment;

        // Kurangi statistik
        if (eq.stats) {
            unit.stats.atk -= eq.stats.atk;
            // HP tidak boleh kurang dari 1 setelah dilepas (logic LoR)
            unit.stats.hp = Math.max(1, unit.stats.hp - unit.tempEquipHp);
        }

        // Kembalikan keywords asli
        if (unit.originalKeywords) {
            unit.keywords = [...unit.originalKeywords];
        }

        unit.equipment = null;
        console.log(`[UNEQUIP] Senjata dilepas dari ${unit.name}`);
    },

    /**
     * Dipanggil saat unit mati. Senjata kembali ke tangan pemain.
     * @param {Object} unit - Unit yang mati.
     * @param {Array} playerHand - Array tangan pemain.
     */
    onUnitDeath(unit, playerHand) {
        if (unit.equipment) {
            console.log(`%c[RETURN] ${unit.equipment.name} kembali ke tangan!`, "color: #2ecc71");
            
            // Masukkan kembali kartu equipment ke tangan
            playerHand.push(unit.equipment);
            
            // Efek Visual
            VFXManager.showFloatingText('player-hand', 'SENJATA KEMBALI', '#3498db');
            
            // Bersihkan data di unit
            unit.equipment = null;
        }
    }
};