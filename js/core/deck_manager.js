import { RULES } from '../data/constants.js';
import { VFXManager } from '../ui/vfx_manager.js';

/**
 * DeckManager: Mengelola pembuatan, validasi, dan penyimpanan Deck.
 */
export class DeckManager {
    constructor() {
        this.deck = [];
    }

    /**
     * Menambah kartu ke dalam deck dengan validasi ketat.
     * @param {Object} card - Objek kartu yang ingin ditambah.
     * @returns {Object} Status keberhasilan dan pesan error.
     */
    addCard(card) {
        // 1. Cek Kapasitas Maksimal (30 Kartu)
        if (this.deck.length >= RULES.DECK_SIZE) {
            return { success: false, msg: "Deck sudah penuh (30/30)!" };
        }

        // 2. Cek Batas Duplikat (Maksimal 3 kartu yang sama)
        const duplicateCount = this.deck.filter(c => c.id === card.id).length;
        if (duplicateCount >= RULES.MAX_DUPLICATES) {
            return { success: false, msg: `Maksimal 3 kartu ${card.name}!` };
        }

        // 3. Cek Batas Champion (Maksimal 6 Champion dalam satu deck)
        if (card.type === "Champion") {
            const champCount = this.deck.filter(c => c.type === "Champion").length;
            if (champCount >= RULES.MAX_CHAMPIONS) {
                return { success: false, msg: `Maksimal hanya boleh ${RULES.MAX_CHAMPIONS} Champion!` };
            }
        }

        // 4. Cek Batas Faksi (Maksimal campuran 2 faksi berbeda)
        const currentFactions = [...new Set(this.deck.map(c => c.faction))];
        if (!currentFactions.includes(card.faction) && currentFactions.length >= RULES.MAX_FACTIONS) {
            return { success: false, msg: `Hanya boleh mencampur maksimal ${RULES.MAX_FACTIONS} faksi!` };
        }

        // Jika lolos semua validasi
        this.deck.push({ ...card, deckId: Date.now() + Math.random() }); // ID unik untuk list UI
        return { success: true, msg: "Berhasil ditambah!" };
    }

    /**
     * Menghapus kartu dari deck berdasarkan index.
     */
    removeCard(index) {
        if (index > -1) {
            this.deck.splice(index, 1);
        }
    }

    /**
     * Menghitung distribusi Mana (Mana Curve) untuk grafik UI.
     */
    getManaCurve() {
        const curve = { 0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0, "7+":0 };
        this.deck.forEach(card => {
            const cost = card.cost >= 7 ? "7+" : card.cost;
            curve[cost]++;
        });
        return curve;
    }

    /**
     * Validasi akhir sebelum bertarung.
     */
    isDeckValid() {
        return this.deck.length === RULES.DECK_SIZE;
    }

    /**
     * Menyimpan deck ke LocalStorage agar tidak hilang saat browser ditutup.
     */
    saveDeck(deckName = "Deck Pendekar") {
        // Validasi Simpan: Tidak boleh lebih dari 30
        if (this.deck.length > RULES.DECK_SIZE) {
            return alert(`Deck kelebihan kartu (${this.deck.length}/${RULES.DECK_SIZE})!`);
        }
        const savedDecks = JSON.parse(localStorage.getItem('loi_saved_decks')) || [];
        savedDecks.push({
            name: deckName,
            cards: this.deck,
            date: new Date().toLocaleDateString()
        });
        localStorage.setItem('loi_saved_decks', JSON.stringify(savedDecks));
        VFXManager.showFloatingText('save-deck-btn', 'DECK DISIMPAN!', '#2ecc71');
    }

    /**
     * Memuat deck yang tersimpan.
     */
    loadDeck(index) {
        const savedDecks = JSON.parse(localStorage.getItem('loi_saved_decks'));
        if (savedDecks && savedDecks[index]) {
            this.deck = savedDecks[index].cards;
            return true;
        }
        return false;
    }
}