import { VFXManager } from '../ui/vfx_manager.js';
import { RULES } from '../data/constants.js';

/**
 * GameEngine: Mengelola State Utama Permainan.
 * Mengatur HP, Mana, Turn, dan Draw Logic.
 */
export class GameEngine {
    constructor() {
        // State Nexus
        this.playerHP = RULES.START_HP;
        this.botHP = RULES.START_HP;
        this.isGameActive = false; // Penanda apakah sedang dalam match

        // State Mana (Player)
        this.playerMana = 1;
        this.playerMaxMana = 1;
        this.playerSpellMana = 0;

        // State Mana (Bot)
        this.botMana = 1;
        this.botMaxMana = 1;
        this.botSpellMana = 0;

        this.spellStack = []; // Tumpukan Mantra (Stack System)

        // State Deck & Hand
        this.playerDeck = [];
        this.botDeck = [];
        this.playerHand = [];
        this.botHand = [];

        // State Board (Arena)
        this.playerBoard = [];
        this.botBoard = [];

        // State Combat (Melacak apakah sudah menyerang ronde ini)
        this.hasAttacked = { player: false, bot: false };
        this.scoutAttacked = { player: false, bot: false }; // Melacak apakah Scout sudah aktif ronde ini

        // State Ronde
        this.currentRound = 1;
        this.attackToken = 'player'; // Siapa yang punya Token Serang ('player' atau 'bot')
        this.isPlayerTurn = true; // Siapa yang punya prioritas aksi (Priority)

        // State Revival (Untuk Lembu Sura)
        this.revivalQueue = [];

        // State Quest (Untuk Roro Jonggrang)
        this.candiCount = { player: 0, bot: 0 };

        // State Quest (Untuk Timun Mas)
        this.kantongCount = { player: 0, bot: 0 };

        // State Quest (Untuk Putri Hijau)
        this.healCount = { player: 0, bot: 0 };

        // State Level Up Tracking
        this.mantraGaluhCount = { player: 0, bot: 0 }; // Lutung Kasarung
        this.barrierCount = { player: 0, bot: 0 }; // Prabu Siliwangi
        this.spellManaSpent = { player: 0, bot: 0 }; // Nyi Roro Kidul

        // Callback khusus untuk mode Rogue
        this.onGameEnd = null;

        // Boss Power State
        this.activeBossPower = null;

        // State Attack (Unit yang ditaruh di combat zone tapi belum menyerang)
        this.pendingAttackers = [];
        this.combatBlockers = []; // Melacak unit yang saling berhadapan
    }

    /**
     * Memberitahu UI untuk merender ulang tampilan.
     */
    notifyUpdate() {
        if (window.renderGame) window.renderGame();
    }

    /**
     * Memulai permainan baru.
     * @param {Array} playerDeckData - Array kartu untuk deck pemain.
     * @param {Array} botDeckData - Array kartu untuk deck bot.
     */
    startGame(playerDeckData, botDeckData) {
        // 1. Reset State
        this.isGameActive = true;
        document.body.classList.add('in-battle'); // Mode Battle: Full Screen
        this.playerHP = RULES.START_HP;
        this.botHP = RULES.START_HP;
        
        this.playerMana = 1;
        this.playerMaxMana = 1;
        this.playerSpellMana = 0;
        this.botMana = 1;
        this.botMaxMana = 1;
        this.botSpellMana = 0;

        this.currentRound = 0;
        this.playerHand = [];
        this.botHand = [];
        this.playerBoard = [];
        this.botBoard = [];
        this.spellStack = [];
        this.hasAttacked = { player: false, bot: false };
        this.revivalQueue = [];
        
        // Reset Trackers
        this.candiCount = { player: 0, bot: 0 };
        this.kantongCount = { player: 0, bot: 0 };
        this.healCount = { player: 0, bot: 0 };
        this.mantraGaluhCount = { player: 0, bot: 0 };
        this.barrierCount = { player: 0, bot: 0 };
        this.spellManaSpent = { player: 0, bot: 0 };
        this.activeBossPower = null;
        this.pendingAttackers = [];
        this.combatBlockers = [];
        this.attackToken = 'player'; // Player mulai duluan di game baru

        // 2. Setup Decks (Deep Copy + Shuffle)
        this.playerDeck = JSON.parse(JSON.stringify(playerDeckData)).map(c => ({...c, uid: Date.now() + Math.random()}));
        this.botDeck = JSON.parse(JSON.stringify(botDeckData)).map(c => ({...c, uid: Date.now() + Math.random()}));
        
        this.playerDeck.sort(() => Math.random() - 0.5);
        this.botDeck.sort(() => Math.random() - 0.5);

        // 3. Draw Initial Hand (4 Cards)
        for (let i = 0; i < 4; i++) {
            this.drawCard(true, true); // Instant draw saat start
            this.drawCard(false, true);
        }

        console.log("Game Started! Mulligan Phase.");
        VFXManager.showFloatingText('player-nexus', 'MULLIGAN PHASE', '#f1c40f');

        // 4. Start Mulligan
        if (window.MulliganSystem) window.MulliganSystem.startMulligan(this, () => {
            this.nextRound();
        });

        this.notifyUpdate();
    }

    /**
     * Memulai ronde baru dan memperbarui Mana.
     */
    nextRound() {
        this.currentRound++;
        this.pendingAttackers = []; // Reset pending attackers
        this.combatBlockers = [];

        // 0. Bersihkan Unit Ephemeral (Mati di akhir ronde sebelumnya)
        this.processEphemeral();

        // 1. Update Mana Player
        const pLeftover = this.playerMana;
        this.playerSpellMana = Math.min(3, this.playerSpellMana + pLeftover);
        
        if (this.playerMaxMana < RULES.MAX_MANA) {
            this.playerMaxMana++;
        }
        this.playerMana = this.playerMaxMana;

        // 2. Update Mana Bot
        const bLeftover = this.botMana;
        this.botSpellMana = Math.min(3, this.botSpellMana + bLeftover);
        
        if (this.botMaxMana < RULES.MAX_MANA) {
            this.botMaxMana++;
        }
        this.botMana = this.botMaxMana;

        // 4. Cek Trap di Tangan (Gada Wesi Kuning)
        this.applyHandTraps();

        // 5. Regenerasi Unit (Sembuh Total)
        this.applyRegeneration();

        // 5. Proses Unit Bangkit (Revival)
        this.processRevivals();

        // 6. Efek Awal Ronde (Round Start)
        this.applyRoundStartEffects();

        // 7. Reset status serangan
        this.hasAttacked = { player: false, bot: false };
        this.scoutAttacked = { player: false, bot: false };

        // 8. Pindah Attack Token
        this.attackToken = (this.currentRound % 2 !== 0) ? 'player' : 'bot';
        VFXManager.showFloatingText(this.attackToken === 'player' ? 'player-nexus' : 'bot-nexus', 'ATTACK TOKEN', '#e67e22');

        // 8. Reset Status Stun
        this.resetStunStatus();

        // 9. Draw Card (Start Round)
        if (this.attackToken === 'player') {
            this.drawCard(true);
        } else {
            this.drawCard(false);
            // Trigger Bot Turn jika Bot punya Attack Token
            if (window.BotBrain) {
                setTimeout(() => window.BotBrain.executeTurn(this), 1000);
            }
        }

        // 9. Update Visual
        VFXManager.showFloatingText('round-indicator', `RONDE ${this.currentRound}`, '#f1c40f');
        
        // 10. Trigger Banter (Dialog Acak)
        this.triggerBanter();

        console.log(`%c--- RONDE ${this.currentRound} ---`, "color: #3498db; font-weight: bold;");
        console.log(`Player Mana: ${this.playerMana}, Bot Mana: ${this.botMana}`);

        // Cek transformasi Champion Spell setiap awal ronde
        this.updateChampionSpells();

        this.notifyUpdate();
    }

    /**
     * Memicu dialog acak antar ronde.
     */
    triggerBanter() {
        // Hanya trigger di ronde tertentu (misal 3, 6, 9) agar tidak mengganggu
        if (this.currentRound % 3 !== 0) return;

        const banters = [
            "Pertarungan semakin sengit!",
            "Jangan lengah, kawan.",
            "Strategi yang menarik...",
            "Siapa yang akan menang?"
        ];
        const msg = banters[Math.floor(Math.random() * banters.length)];
        
        if (window.DialogueManager) {
            // Tampilkan dialog singkat
            const avatar = 'assets/images/icons/commentator.png'; // Path ke avatar generik
            window.DialogueManager.show("Komentator", msg, avatar);
        }
    }

    /**
     * Mengecek apakah pemain boleh mendeklarasikan serangan.
     */
    canAttack(isPlayer) {
        const owner = isPlayer ? 'player' : 'bot';
        // Harus punya token dan belum menyerang ronde ini (kecuali Rally)
        // Sederhananya: Punya token dan belum dipakai
        if (this.attackToken === owner && !this.hasAttacked[owner]) {
            return true;
        }
        // TODO: Implementasi Rally (mendapat token lagi di tengah ronde)
        return false;
    }

    /**
     * Menyiapkan unit untuk menyerang (Pindah ke Combat Zone).
     */
    stageAttacker(unitUid) {
        if (!this.canAttack(true)) {
             VFXManager.showFloatingText('player-nexus', 'TIDAK BISA SERANG', '#e74c3c');
             return;
        }

        const unit = this.playerBoard.find(u => u.uid == unitUid);
        // Cek jika unit ada dan belum masuk daftar pending
        if (unit && !this.pendingAttackers.includes(unit.uid)) {
            this.pendingAttackers.push(unit.uid); // Simpan UID asli (Number) agar filter renderGame jalan
            this.notifyUpdate();
        }
    }

    /**
     * Membatalkan persiapan serangan unit (Kembali ke Bench).
     */
    unstageAttacker(unitUid) {
        // Cari index dengan perbandingan longgar (==) karena unitUid dari drag event adalah String
        const index = this.pendingAttackers.findIndex(uid => uid == unitUid);
        if (index > -1) {
            this.pendingAttackers.splice(index, 1);
            this.notifyUpdate();
        }
    }

    /**
     * Melakukan serangan dengan semua unit yang ada di Combat Zone.
     */
    commitAttack() {
        if (this.pendingAttackers.length === 0) return;

        // [KEYWORD AKTIF] Trigger efek 'Support' (untuk sisi Player) sebelum Bot memasang blocker!
        if (window.SupportSystem) {
            const attackingBoard = this.pendingAttackers.map(uid => this.playerBoard.find(u => u.uid == uid)).filter(u => u);
            window.SupportSystem.trigger(attackingBoard, this);
        }

        // Trigger Bot Defense (Fase Blokir)
        if (window.BotBrain) {
            window.BotBrain.defendPhase(this);
        } else {
            // Fallback jika tidak ada AI
            this.resolveCombatPhase([]); 
        }
    }

    /**
     * Memberikan Attack Token tambahan (Rally).
     * @param {boolean} isPlayer - Siapa yang mendapatkan Rally.
     */
    rally(isPlayer) {
        const owner = isPlayer ? 'player' : 'bot';
        
        // Rally hanya berfungsi jika sudah menyerang di ronde ini, atau jika token bukan milik kita.
        // Ini memberikan token serangan baru.
        if (this.hasAttacked[owner] || this.attackToken !== owner) {
            this.attackToken = owner;
            this.hasAttacked[owner] = false; // Reset status serangan
            this.scoutAttacked[owner] = false; // Reset scout juga
            
            // Panggil VFX
            VFXManager.showRallyBanner(isPlayer);
            
            console.log(`[RALLY] ${owner} mendapatkan Attack Token!`);
            this.notifyUpdate();
        }
    }

    /**
     * Menyiapkan unit untuk memblokir (Player).
     * @param {string} attackerUid - UID unit musuh yang diserang.
     * @param {string} blockerUid - UID unit kita yang memblokir.
     */
    stageBlocker(attackerUid, blockerUid) {
        const attacker = this.botBoard.find(u => u.uid == attackerUid);
        const blocker = this.playerBoard.find(u => u.uid == blockerUid);

        if (!attacker || !blocker) {
            console.error("Blocker atau attacker tidak ditemukan untuk blocking!");
            return;
        }

        if (window.CombatSystem && !window.CombatSystem.canBlock(attacker, blocker)) {
            VFXManager.showFloatingText(`card-${blocker.uid}`, 'TIDAK BISA MEMBLOKIR', '#e74c3c');
            return;
        }

        // Hapus blok sebelumnya dari blocker ini (jika dia pindah target)
        this.combatBlockers = this.combatBlockers.filter(b => b.blockerUid != blockerUid);
        
        // Hapus blok sebelumnya di attacker ini (hanya 1 blocker per attacker)
        this.combatBlockers = this.combatBlockers.filter(b => b.attackerUid != attackerUid);

        this.combatBlockers.push({ attackerUid: attackerUid, blockerUid: blockerUid });
        this.notifyUpdate();
    }

    unstageBlocker(blockerUid) {
        this.combatBlockers = this.combatBlockers.filter(b => b.blockerUid != blockerUid);
        this.notifyUpdate();
    }

    /**
     * Menyelesaikan fase combat setelah blocker ditentukan.
     * @param {Array} blockers - Array pasangan { attackerUid, blockerUid }.
     */
    async resolveCombatPhase(blockers) {
        // 1. Identifikasi Siapa yang Menyerang
        let isPlayerAttacking = true;
        let attackers = this.pendingAttackers.map(uid => this.playerBoard.find(u => u.uid == uid)).filter(u => u);
        
        if (attackers.length === 0) {
            isPlayerAttacking = false;
            attackers = this.pendingAttackers.map(uid => this.botBoard.find(u => u.uid == uid)).filter(u => u);
        }
        
        // 2. Cek Syarat Scout (Semua unit punya Scout & belum Scout Attack ronde ini)
        const isScoutAttack = attackers.length > 0 && 
                              attackers.every(u => u.keywords && u.keywords.includes("Scout")) &&
                              !(isPlayerAttacking ? this.scoutAttacked.player : this.scoutAttacked.bot);

        // 3. Eksekusi Serangan
        for (const unit of attackers) {
            // Cari blocker untuk unit ini
            const blockerPair = blockers.find(b => b.attackerUid == unit.uid);
            let blocker = null;
            if (blockerPair) {
                const defendingBoard = isPlayerAttacking ? this.botBoard : this.playerBoard;
                blocker = defendingBoard.find(u => u.uid == blockerPair.blockerUid);
            }
            
            if (window.CombatSystem) {
                await window.CombatSystem.resolveAttack(unit, this, isPlayerAttacking, blocker);
                
                // Bersihkan unit yang mati setelah setiap serangan agar pertempuran tetap logis
                this.cleanupDeadUnits(this.playerBoard, true);
                this.cleanupDeadUnits(this.botBoard, false);
            }
        }

        // 4. Logika Rally Scout
        if (isScoutAttack) {
            if (isPlayerAttacking) {
                this.hasAttacked.player = false; this.scoutAttacked.player = true; 
                VFXManager.showFloatingText('player-nexus', 'SCOUT RALLY!', '#3498db');
            } else {
                this.hasAttacked.bot = false; this.scoutAttacked.bot = true; 
                VFXManager.showFloatingText('bot-nexus', 'SCOUT RALLY!', '#3498db');
            }
        }

        // 5. Kosongkan Arena Pertarungan Setelah Semua Selesai
        this.pendingAttackers = []; 
        this.combatBlockers = []; 
        this.notifyUpdate();
        this.checkGameOver();
    }

    /**
     * DEPRECATED: Diganti dengan stageAttacker + commitAttack
     */
    declareAttack(unitUid) {
        this.stageAttacker(unitUid);
        // Auto commit dihapus untuk mendukung tombol Commit
        // if (unit) {
        //     CombatSystem.resolveAttack(unit, this, true, null);
            this.notifyUpdate();
        // }
    }

    /**
     * Menarik kartu dari deck ke tangan.
     * @param {boolean} isPlayer - Jika true, player yang narik.
     * @param {boolean} instant - Jika true, lewati animasi (misal saat start game).
     */
    drawCard(isPlayer, instant = false) {
        const deck = isPlayer ? this.playerDeck : this.botDeck;
        const hand = isPlayer ? this.playerHand : this.botHand;

        if (deck.length === 0) {
            console.warn("Deck Kosong! Nexus meledak (Deck Out).");
            this.endGame(!isPlayer); // Lawan menang jika deck kita habis
            return;
        }

        // Ambil kartu paling atas
        const drawnCard = deck.shift();

        // CEK TRAP/BOON (Mekanik Santet/Berkah)
        if (window.TrapBoonSystem) window.TrapBoonSystem.trigger(drawnCard, this, isPlayer);

        // Masukkan ke tangan jika belum penuh (max 10 kartu di tangan biasanya)
        if (hand.length < 10) {
            const addToHand = () => {
                hand.push(drawnCard);
                console.log(`${isPlayer ? 'Player' : 'Bot'} menarik: ${drawnCard.name}`);
                
                // Cek apakah kartu yang ditarik harus berubah jadi Spell
                this.updateChampionSpells();
                this.notifyUpdate();
            };

            if (!instant && window.gameNav && window.gameNav.animateDraw) {
                window.gameNav.animateDraw(drawnCard, isPlayer, addToHand);
            } else {
                addToHand();
            }
        } else {
            console.log(`Tangan penuh! ${drawnCard.name} terbakar (Obliterated).`);
            // Panggil animasi kartu hancur di posisi dek
            VFXManager.obliterateCard(isPlayer ? 'player-deck-visual' : 'bot-deck-visual');
            this.notifyUpdate();
        }
    }

    /**
     * Menggunakan mana untuk memainkan kartu.
     * Juga memvalidasi apakah unit bisa dimainkan (Board Limit).
     * @param {number} cost - Biaya kartu.
     * @param {boolean} isSpell - Apakah kartu itu tipe Spell.
     * @param {boolean} isPlayer - Siapa yang main (untuk cek board limit).
     * @returns {boolean} True jika berhasil dimainkan.
     */
    spendMana(cost, isSpell = false, isPlayer = true) {
        // Validasi Board Limit untuk Unit
        if (!isSpell) {
            const board = isPlayer ? this.playerBoard : this.botBoard;
            if (board.length >= RULES.MAX_BOARD_UNITS) {
                return false; // Board penuh
            }
        }

        // Tentukan Mana Pool siapa yang dipakai
        let currentMana = isPlayer ? this.playerMana : this.botMana;
        let currentSpellMana = isPlayer ? this.playerSpellMana : this.botSpellMana;

        if (isSpell) {
            // Gunakan Spell Mana dulu, baru Mana utama
            if (currentSpellMana >= cost) {
                currentSpellMana -= cost;
            } else {
                const remaining = cost - currentSpellMana;
                currentSpellMana = 0;
                currentMana -= remaining;
            }
        } else {
            currentMana -= cost;
        }

        // Simpan kembali ke state
        if (isPlayer) {
            this.playerMana = currentMana;
            this.playerSpellMana = currentSpellMana;
        } else {
            this.botMana = currentMana;
            this.botSpellMana = currentSpellMana;
        }

        // Update spell setelah memainkan kartu (siapa tahu champion mati/masuk board)
        setTimeout(() => this.updateChampionSpells(), 100);

        this.notifyUpdate();
        return true;
    }

    /**
     * Memainkan kartu dari tangan berdasarkan index (Dipanggil oleh UI Drag & Drop).
     * @param {number} index - Index kartu di tangan pemain.
     * @param {string|null} targetUid - UID unit target (jika ada).
     */
    playCard(index, targetUid = null) {
        const card = this.playerHand[index];
        if (!card) return;

        // Cek Mana
        let availableMana = this.playerMana;
        const isSpell = card.type === "Spell";
        if (isSpell) availableMana += this.playerSpellMana;

        if (availableMana < card.cost) {
            VFXManager.showFloatingText('player-mana', 'MANA TIDAK CUKUP', '#e74c3c');
            return;
        }

        // Cek Board Limit untuk Unit
        if (card.type === "Unit" || card.type === "Champion" || card.type === "Landmark") {
            if (this.playerBoard.length >= RULES.MAX_BOARD_UNITS) {
                VFXManager.showFloatingText('player-board', 'BOARD PENUH', '#e74c3c');
                return;
            }
        }

        // Lakukan Pembayaran & Mainkan
        if (this.spendMana(card.cost, isSpell, true)) {
            this.playerHand.splice(index, 1);
            
            if (card.type !== "Spell") {
                this.playerBoard.push(card);
            }

            // Cari objek unit target berdasarkan UID
            let targetUnit = null;
            if (targetUid) {
                targetUnit = [...this.playerBoard, ...this.botBoard].find(u => u.uid == targetUid);
            }

            if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(card, this, true, targetUnit);

            // Cek keyword Rally setelah efek Play standar
            if (card.keywords && card.keywords.includes("Rally")) {
                this.rally(true);
            }
            
            console.log(`[PLAYER] Memainkan ${card.name}`);
            this.notifyUpdate();
        }
    }

    /**
     * Memberikan damage ke Nexus dengan efek visual.
     * @param {boolean} isPlayerNexus - True jika Nexus pemain yang kena damage.
     * @param {number} amount - Jumlah damage.
     * @param {string} sourceText - Teks sumber damage (misal: "OVERWHELM").
     */
    dealNexusDamage(isPlayerNexus, amount, sourceText = "") {
        const targetNexusId = isPlayerNexus ? 'player-nexus' : 'bot-nexus';
        const nexusEl = document.getElementById(targetNexusId);

        if (amount <= 0) return; // Jangan lakukan apa-apa jika tidak ada damage

        if (isPlayerNexus) {
            this.playerHP -= amount;
            VFXManager.flashScreenRed();
        } else {
            this.botHP -= amount;
        }

        VFXManager.showDamageText(nexusEl, amount);
        VFXManager.pulseNexusDamage(targetNexusId);
        VFXManager.shakeScreen();
    }

    /**
     * Cek apakah permainan berakhir.
     */
    checkGameOver() {
        if (!this.isGameActive) return; // Mencegah trigger ganda

        if (this.playerHP <= 0) {
            this.isGameActive = false; // Stop interaksi
            VFXManager.shatterNexus('player-nexus');
            setTimeout(() => this.endGame(false), 2000); // Tunggu animasi selesai
        } else if (this.botHP <= 0) {
            this.isGameActive = false;
            VFXManager.shatterNexus('bot-nexus');
            setTimeout(() => this.endGame(true), 2000);
        }
    }

    endGame(playerWins) {
        this.isGameActive = false;
        const xpGained = playerWins ? 200 : 100;
        
        // Tambahkan XP via fungsi global di main.js
        if (window.gameNav && window.gameNav.addXP) {
            window.gameNav.addXP(xpGained);
        }

        // Tampilkan layar epik Victory/Defeat
        VFXManager.showEndGameScreen(playerWins, xpGained, () => {
            document.body.classList.remove('in-battle'); // Restore UI Menu
            
            // Jika ada callback (Mode Rogue), panggil itu. Jika tidak, reload.
            if (this.onGameEnd) {
                this.onGameEnd(playerWins);
            } else {
                window.location.reload(); // Reset game standard
            }
        });
    }

    /**
     * Mengurangi mana jika ada kartu Trap (Gada Wesi Kuning) di tangan.
     */
    applyHandTraps() {
        // Cek tangan Player
        const playerTraps = this.playerHand.filter(c => c.id === 'JT-TRAP-001').length;
        if (playerTraps > 0) {
            this.playerMana = Math.max(0, this.playerMana - playerTraps);
            VFXManager.showFloatingText('player-hand', `TRAP: -${playerTraps} MANA`, '#e74c3c');
        }

        // Cek tangan Bot
        const botTraps = this.botHand.filter(c => c.id === 'JT-TRAP-001').length;
        if (botTraps > 0) {
            this.botMana = Math.max(0, this.botMana - botTraps);
            VFXManager.showFloatingText('bot-hand', `TRAP: -${botTraps} MANA`, '#e74c3c');
        }
    }

    /**
     * Membangkitkan unit yang mati dengan efek Last Breath: Revive.
     */
    processRevivals() {
        if (this.revivalQueue.length === 0) return;

        this.revivalQueue.forEach(item => {
            const board = item.isPlayer ? this.playerBoard : this.botBoard;
            if (board.length < 6) {
                board.push(item.card);
                VFXManager.showFloatingText(item.isPlayer ? 'player-nexus' : 'bot-nexus', 'BANGKIT!', '#8e44ad');
            }
        });
        this.revivalQueue = [];
        this.notifyUpdate();
    }

    /**
     * Menyembuhkan unit dengan keyword "Regeneration" hingga HP penuh.
     */
    applyRegeneration() {
        [this.playerBoard, this.botBoard].forEach(board => {
            board.forEach(unit => {
                if (unit.keywords && unit.keywords.includes("Regeneration")) {
                    // Mendapatkan HP maksimal awal dari deskripsi (asumsi)
                    const maxHp = (unit.id === 'JT-005') ? 4 : 6;

                    unit.stats.hp = maxHp;
                    VFXManager.showFloatingText(`card-${unit.id}`, 'REGENERASI!', '#2ecc71');
                    console.log(`[REGENERATION] ${unit.name} sembuh total.`);
                }
            });
        });
        this.notifyUpdate();
    }

    /**
     * Membunuh semua unit dengan keyword "Ephemeral" di akhir ronde.
     */
    processEphemeral() {
        [this.playerBoard, this.botBoard].forEach(board => {
            // Loop mundur karena kita menghapus elemen dari array
            for (let i = board.length - 1; i >= 0; i--) {
                const unit = board[i];
                if (unit.keywords && unit.keywords.includes("Ephemeral")) {
                    VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'EPHEMERAL', '#7f8c8d');
                    
                    VFXManager.animateCardDeath(unit.uid || unit.id);

                    // Trigger Last Breath sebelum dihapus
                    const isPlayer = (board === this.playerBoard);
                    if (window.LastBreathSystem) window.LastBreathSystem.trigger(unit, this, isPlayer);
                    board.splice(i, 1);
                }

                // Update spell jika champion mati karena ephemeral
                this.updateChampionSpells();
            }
        });
        this.notifyUpdate();
    }

    /**
     * Menghapus status Stun dari semua unit di awal ronde.
     */
    resetStunStatus() {
        [this.playerBoard, this.botBoard].forEach(board => {
            board.forEach(unit => {
                if (unit.isStunned) unit.isStunned = false;
            });
        });
        this.notifyUpdate();
    }

    /**
     * Menjalankan efek "Round Start" dari kartu di arena.
     */
    applyRoundStartEffects() {
        // --- BOSS POWER LOGIC ---
        if (this.activeBossPower && this.activeBossPower.id === 'SUMMON_EVERY_ROUND') {
            // Summon unit acak dari Faksi Jawa Timur (Tema Power & Destruction)
            const units = window.allCards.filter(c => c.faction === 'Jawa Timur' && c.type === 'Unit');
            const randomUnit = units[Math.floor(Math.random() * units.length)];
            
            if (this.botBoard.length < 6 && randomUnit) {
                const dialogue = this.activeBossPower.dialogues[Math.floor(Math.random() * this.activeBossPower.dialogues.length)];
                VFXManager.showFloatingText('bot-nexus', dialogue, '#ff4757');

                this.botBoard.push({ ...randomUnit, uid: Date.now() + Math.random() });
                VFXManager.showFloatingText('bot-nexus', 'BOSS SUMMON!', '#e74c3c');
            }
        } else if (this.activeBossPower && this.activeBossPower.id === 'METEOR_SHOWER') {
            // Meteor: Setiap 2 ronde (Genap), deal 2 damage ke semua unit pemain
            if (this.currentRound % 2 === 0) {
                const dialogue = this.activeBossPower.dialogues[Math.floor(Math.random() * this.activeBossPower.dialogues.length)];
                VFXManager.showFloatingText('bot-nexus', dialogue, '#ff4757');
                
                // Delay sedikit untuk efek dramatis
                setTimeout(() => {
                    this.playerBoard.forEach(u => {
                        u.stats.hp -= 2;
                        VFXManager.showFloatingText(`card-${u.uid||u.id}`, '-2 (METEOR)', '#e74c3c');
                    });
                    VFXManager.shakeScreen();
                    
                    // Bersihkan unit yang mati akibat meteor
                    this.cleanupDeadUnits(this.playerBoard, true);
                }, 500);
            }
        }

        [this.playerBoard, this.botBoard].forEach(board => {
            const isPlayer = (board === this.playerBoard);
            const hand = isPlayer ? this.playerHand : this.botHand;
            const handId = isPlayer ? 'player-hand' : 'bot-hand';

            board.forEach(unit => {
                // 1. Prabu Siliwangi Level 2 (JB-004-LV2): Barrier ke semua rekan
                if (unit.id === 'JB-004-LV2') {
                    board.forEach(ally => {
                        if (!ally.keywords) ally.keywords = [];
                        if (!ally.keywords.includes("Barrier")) ally.keywords.push("Barrier");
                        VFXManager.showFloatingText(`card-${ally.uid || ally.id}`, 'BARRIER', '#f1c40f');
                    });
                }

                // 2. Lembu Sura Level 2 (JT-004-LV2): Deal 1 dmg ke semua unit lain
                if (unit.id === 'JT-004-LV2') {
                    [this.playerBoard, this.botBoard].forEach(b => {
                        b.forEach(target => {
                            if (target !== unit) {
                                target.stats.hp -= 1;
                                VFXManager.showFloatingText(`card-${target.uid || target.id}`, '-1 (ERUPSI)', '#e74c3c');
                                // Cek mati di sini idealnya, tapi biarkan combat system handle nanti atau tambah logic death check
                            }
                        });
                    });
                    VFXManager.shakeScreen();
                }

                // 3. Prabu Brawijaya (JT-006-LV2): Create Gada Besi Kuning
                if (unit.id === 'JT-006-LV2') {
                    const gada = window.allCards.find(c => c.id === 'JT-SPELL-GADA');
                    if (gada && hand.length < 10) {
                        hand.push({ ...gada, uid: Date.now() + Math.random() });
                        VFXManager.showFloatingText(handId, '+ GADA', '#f1c40f');
                    }
                }

                // 4. Roro Jonggrang Level 2 (JC-002-LV2): Create Candi (0 cost)
                if (unit.id === 'JC-002-LV2') {
                    const candi = window.allCards.find(c => c.id === 'JC-TOKEN-CANDI');
                    if (candi && hand.length < 10) {
                        hand.push({ ...candi, uid: Date.now() + Math.random() });
                        VFXManager.showFloatingText(handId, '+ CANDI', '#9b59b6');
                    }
                }

                // 5. Putri Hijau (SM-CH-003): Heal Nexus 2
                if (unit.id === 'SM-CH-003') {
                    if (isPlayer) {
                        this.playerHP = Math.min(20, this.playerHP + 2);
                        this.healCount.player += 2;
                        VFXManager.showFloatingText('player-nexus', '+2 HP', '#2ecc71');
                        VFXManager.flashScreenBlue();
                    } else {
                        this.botHP = Math.min(20, this.botHP + 2);
                        this.healCount.bot += 2;
                        VFXManager.showFloatingText('bot-nexus', '+2 HP', '#2ecc71');
                    }
                }

                // 6. Putri Hijau Level 2 (SM-CH-003-LV2): Create Meriam Puntung
                if (unit.id === 'SM-CH-003-LV2') {
                    const meriam = window.allCards.find(c => c.id === 'SM-TOKEN-MERIAM');
                    // Cek apakah sudah ada Meriam Puntung di board
                    const hasMeriam = board.some(u => u.id === 'SM-TOKEN-MERIAM');
                    if (meriam && !hasMeriam && board.length < 6) {
                        board.push({ ...meriam, uid: Date.now() + Math.random() });
                        VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'MERIAM SIAP!', '#e74c3c');
                    }
                }
                // 7. Meriam Puntung (SM-TOKEN-MERIAM): Deal 2 damage to Strongest Enemy
                if (unit.id === 'SM-TOKEN-MERIAM') {
                    const enemyBoard = isPlayer ? this.botBoard : this.playerBoard;
                    if (enemyBoard.length > 0) {
                        const target = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);
                        target.stats.hp -= 2;
                        VFXManager.showFloatingText(`card-${target.uid || target.id}`, '-2 (MERIAM)', '#e74c3c');
                    }
                }

                // 8. Danau Toba (SM-LAND-001): Buff Strongest +1|+1
                if (unit.id === 'SM-LAND-001') {
                    const validUnits = board.filter(u => u.stats && (u.type === 'Unit' || u.type === 'Champion'));
                    if (validUnits.length > 0) {
                        const strongest = validUnits.reduce((prev, curr) => (prev.stats.atk >= curr.stats.atk) ? prev : curr);
                        strongest.stats.atk += 1;
                        strongest.stats.hp += 1;
                        VFXManager.showFloatingText(`card-${strongest.uid || strongest.id}`, '+1|+1 (TOBA)', '#3498db');
                    }
                }

                // 9. Nyi Roro Kidul Level 2 (JB-005-LV2): Refill Spell Mana
                if (unit.id === 'JB-005-LV2') {
                    if (isPlayer) {
                        this.playerSpellMana = 3;
                    } else {
                        this.botSpellMana = 3;
                    }
                    VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'SPELL MANA FULL', '#3498db');
                }
            });
        });
        this.notifyUpdate();
    }

    /**
     * Helper untuk membersihkan unit mati di luar combat (misal kena Meteor).
     */
    cleanupDeadUnits(board, isPlayerBoard) {
        for (let i = board.length - 1; i >= 0; i--) {
            const unit = board[i];
            if (unit.stats.hp <= 0) {
                VFXManager.animateCardDeath(unit.uid || unit.id);
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(unit, this, isPlayerBoard);
                board.splice(i, 1);
            }
        }
        this.notifyUpdate();
    }

    /**
     * Mengubah kartu Champion di tangan menjadi Champion Spell jika Champion tersebut sudah ada di papan.
     * Sebaliknya, jika Champion mati, Spell di tangan kembali menjadi Unit Champion.
     */
    updateChampionSpells() {
        const processHand = (hand, board) => {
            for (let i = 0; i < hand.length; i++) {
                let card = hand[i];
                
                // KASUS 1: Kartu di tangan adalah Champion Unit
                if (card.type === "Champion") {
                    // Cek apakah Champion ini (atau Level 2-nya) ada di papan
                    const isPresent = board.some(u => u.id === card.id || u.id === card.id + "-LV2");
                    
                    if (isPresent) {
                        // Transformasi ke Spell (ID + "-S")
                        const spellId = card.id + "-S";
                        const spellCard = window.allCards.find(c => c.id === spellId);
                        
                        if (spellCard) {
                            // Ganti kartu di tangan, pertahankan UID
                            hand[i] = { ...spellCard, uid: card.uid || Date.now() };
                            console.log(`[CHAMPION SPELL] ${card.name} berubah menjadi ${spellCard.name}`);
                        }
                    }
                } 
                // KASUS 2: Kartu di tangan adalah Champion Spell (ID berakhiran -S)
                else if (card.id.endsWith("-S")) {
                    const baseId = card.id.replace("-S", "");
                    const isPresent = board.some(u => u.id === baseId || u.id === baseId + "-LV2");
                    
                    if (!isPresent) {
                        // Kembalikan ke Champion Unit
                        const champCard = window.allCards.find(c => c.id === baseId);
                        if (champCard) {
                            hand[i] = { ...champCard, uid: card.uid };
                            console.log(`[CHAMPION SPELL] ${card.name} kembali menjadi ${champCard.name}`);
                        }
                    }
                }
            }
        };

        processHand(this.playerHand, this.playerBoard);
        processHand(this.botHand, this.botBoard);
        
        this.notifyUpdate();
    }
}