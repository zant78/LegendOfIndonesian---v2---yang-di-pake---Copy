import { VFXManager } from '../ui/vfx_manager.js';

/**
 * RecallSystem: Menangani mekanik mengembalikan unit ke tangan.
 */
export const RecallSystem = {
    
    /**
     * Mengembalikan unit dari arena ke tangan pemiliknya.
     * @param {Object} unit - Unit yang akan di-recall.
     * @param {Object} engine - Instance GameEngine.
     * @param {boolean} isPlayer - Apakah unit milik player.
     */
    recall(unit, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        const hand = isPlayer ? engine.playerHand : engine.botHand;
        const handId = isPlayer ? 'player-hand' : 'bot-hand';

        // 1. Cek keberadaan unit di board
        const index = board.indexOf(unit);
        if (index === -1) return;

        // 2. Hapus dari Board
        board.splice(index, 1);

        // 3. Lepas Equipment (jika ada)
        if (window.EquipmentSystem) window.EquipmentSystem.unequip(unit);

        // 4. LOGIKA SPESIFIK: KEONG MAS (JT-005)
        if (unit.id === 'JT-005') {
            this.handleKeongMas(hand, handId);
        } else {
            // Logika Default: Kembalikan unit ke tangan
            if (hand.length < 10) {
                hand.push(unit);
                VFXManager.showFloatingText(handId, 'RECALL', '#3498db');
            } else {
                VFXManager.showFloatingText(handId, 'TANGAN PENUH', '#e74c3c');
            }
        }
    },

    /**
     * Logika Keong Mas: Berubah menjadi Putri Candra Kirana saat Recall.
     */
    handleKeongMas(hand, handId) {
        // Cari data Putri Candra Kirana (Level 2)
        const lv2Card = window.allCards.find(c => c.id === 'JT-005-LV2');

        if (lv2Card) {
            if (hand.length < 10) {
                const newCard = { ...lv2Card, uid: Date.now() };
                hand.push(newCard);
                VFXManager.showFloatingText(handId, 'TRANSFORM!', '#e67e22');
            } else {
                VFXManager.showFloatingText(handId, 'TANGAN PENUH', '#e74c3c');
            }
        }
    }
};