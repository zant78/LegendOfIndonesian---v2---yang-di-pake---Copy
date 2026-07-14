import { VFXManager } from '../ui/vfx_manager.js';

/**
 * TrapBoonSystem: Menangani mekanik kartu yang ditanam di dalam Deck.
 * Trap (Santet): Memberikan efek buruk ke pemilik deck saat ditarik.
 * Boon (Berkah): Memberikan efek baik ke pemilik deck saat ditarik.
 */
export const TrapBoonSystem = {
    
    /**
     * Menanam Trap atau Boon ke dalam kartu acak di Deck.
     * @param {Array} deck - Deck target (player atau bot).
     * @param {string} type - Tipe (SANTET atau BERKAH).
     * @param {number} amount - Jumlah yang ditanam.
     */
    plant(deck, type, amount = 1) {
        if (!deck || deck.length === 0) return;

        for (let i = 0; i < amount; i++) {
            // Pilih satu kartu acak di dalam deck
            const randomIndex = Math.floor(Math.random() * deck.length);
            const targetCard = deck[randomIndex];

            // Inisialisasi array traps jika kartu belum pernah ditanam trap sebelumnya
            if (!targetCard.traps) {
                targetCard.traps = [];
            }

            targetCard.traps.push(type);
            console.log(`%c[PLANTED] ${type} ditanam di kartu: ${targetCard.name}`, "color: #e67e22");
        }
    },

    /**
     * Memeriksa dan mengeksekusi efek jika kartu yang ditarik memiliki Trap/Boon.
     * @param {Object} card - Objek kartu yang ditarik.
     * @param {Object} engine - Instance GameEngine.
     * @param {boolean} isPlayer - Siapa yang menarik kartu (true = Player, false = Bot).
     */
    trigger(card, engine, isPlayer) {
        // Jika kartu tidak punya trap, abaikan
        if (!card.traps || card.traps.length === 0) return;

        card.traps.forEach(trapType => {
            console.log(`%c[TRIGGER] ${trapType} Aktif!`, "color: #e74c3c; font-weight: bold;");

            switch (trapType) {
                case 'SANTET':
                    this.applySantet(engine, isPlayer);
                    break;
                
                case 'BERKAH':
                    this.applyBerkah(engine, isPlayer);
                    break;

                case 'LUMPUH':
                    this.applyLumpuh(card);
                    break;

                case 'SUMPAH_SERAPAH':
                    this.applySumpahSerapah(engine, isPlayer, card);
                    break;
            }
        });

        // Hapus trap setelah meledak agar kartu "bersih" saat di tangan
        card.traps = [];
    },

    // --- LOGIKA EFEK SPESIFIK ---

    applySantet(engine, isPlayer) {
        // Efek: Kurangi HP Nexus sebanyak 1
        if (isPlayer) {
            engine.playerHP -= 1;
            VFXManager.showFloatingText('player-nexus', 'SANTET! -1 HP', '#e74c3c');
            if (VFXManager.pulseNexusDamage) VFXManager.pulseNexusDamage('player-nexus');
        } else {
            engine.botHP -= 1;
            VFXManager.showFloatingText('bot-nexus', 'SANTET! -1 HP', '#e74c3c');
            if (VFXManager.pulseNexusDamage) VFXManager.pulseNexusDamage('bot-nexus');
        }
        VFXManager.shakeScreen();
    },

    applyBerkah(engine, isPlayer) {
        // Efek: Tambah HP Nexus sebanyak 1 (max 20)
        if (isPlayer) {
            engine.playerHP = Math.min(20, engine.playerHP + 1);
            VFXManager.showFloatingText('player-nexus', 'BERKAH! +1 HP', '#2ecc71');
        } else {
            engine.botHP = Math.min(20, engine.botHP + 1);
            VFXManager.showFloatingText('bot-nexus', 'BERKAH! +1 HP', '#2ecc71');
        }
    },

    applyLumpuh(card) {
        // Efek: Mengurangi stat kartu yang ditarik (misal: Atk -1)
        if (card.stats) {
            card.stats.atk = Math.max(0, card.stats.atk - 1);
            console.log(`[LUMPUH] ${card.name} kehilangan 1 ATK!`);
        }
    },

    applySumpahSerapah(engine, isPlayer, card) {
        // Efek: Deal 1 damage ke Nexus, Tanam 1 lagi
        console.log(`[TRAP] Sumpah Serapah meledak! -1 HP & Replant`);
        if (isPlayer) {
            engine.playerHP -= 1;
            VFXManager.showFloatingText('player-nexus', 'TERKUTUK! -1 HP', '#8e44ad');
            if (VFXManager.pulseNexusDamage) VFXManager.pulseNexusDamage('player-nexus');
            this.plant(engine.playerDeck, 'SUMPAH_SERAPAH', 1);
        } else {
            engine.botHP -= 1;
            VFXManager.showFloatingText('bot-nexus', 'TERKUTUK! -1 HP', '#8e44ad');
            if (VFXManager.pulseNexusDamage) VFXManager.pulseNexusDamage('bot-nexus');
            this.plant(engine.botDeck, 'SUMPAH_SERAPAH', 1);
        }
        VFXManager.shakeScreen();
    }
};