import { VFXManager } from '../ui/vfx_manager.js';
// Pastikan tidak ada import sistem lain di sini
// Pastikan tidak ada import ke main.js atau game_engine.js di sini
import { RULES } from '../data/constants.js';

/**
 * PlayEffectSystem: Menangani efek 'Play' saat unit masuk ke arena.
 */
export const PlayEffectSystem = {
    
    /**
     * Memicu efek kartu saat dimainkan.
     * @param {Object} card - Kartu yang dimainkan.
     * @param {Object} engine - Instance GameEngine.
     * @param {boolean} isPlayer - True jika pemain, False jika bot.
     * @param {Object|null} targetUnit - Unit yang ditargetkan (opsional).
     */
    trigger(card, engine, isPlayer, targetUnit = null) {
        // 1. Cek Denay (Counterspell) - Interaksi Khusus
        if (card.id === 'JB-SPELL-005') {
            this.handleDenay(card, engine, isPlayer);
            return;
        }

        // 2. Cek Fast/Slow Spell -> Masuk Stack (Tunda Eksekusi)
        const isSpell = card.type === "Spell";
        const isFastSlow = isSpell && (card.keywords?.includes("Fast") || card.keywords?.includes("Slow"));
        
        if (isFastSlow) {
            engine.spellStack.push({ card, isPlayer });
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'STACKED', '#f39c12');
            console.log(`[STACK] ${card.name} ditambahkan ke stack.`);
            this.renderStackUI(engine);

            // JIKA PLAYER YANG MAIN, BOT HARUS MERESPON
            if (isPlayer && window.BotBrain) {
                window.BotBrain.respondToStack(engine);
            }
            return; 
        }

        // 3. Eksekusi Langsung (Unit, Landmark, Burst Spell)
        this.executeCardEffect(card, engine, isPlayer, targetUnit);
    },

    /**
     * Memproses semua mantra yang ada di stack (LIFO).
     * Panggil fungsi ini saat kedua pemain Pass (atau tombol "Resolve" ditekan).
     */
    resolveStack(engine) {
        while (engine.spellStack.length > 0) {
            const item = engine.spellStack.pop(); // Ambil yang paling atas (Last In First Out)
            VFXManager.showFloatingText(item.isPlayer ? 'player-nexus' : 'bot-nexus', 'CASTING...', '#3498db');
            this.executeCardEffect(item.card, engine, item.isPlayer);
        }
        this.renderStackUI(engine);
    },

    /**
     * Logika inti efek kartu (Dipindah dari trigger lama).
     */
    executeCardEffect(card, engine, isPlayer, targetUnit = null) {
        // GLOBAL CHECK: Apakah kartu ini adalah "Candi"?
        if (card.name.includes("Candi")) {
            this.handleCandiPlayed(engine, isPlayer);
        }

        // GLOBAL CHECK: Cek Landmark Buff (Candi Prambanan, dll)
        if (card.type === "Unit" || card.type === "Champion") {
            this.applyLandmarkBuffs(card, engine, isPlayer);
        }

        // GLOBAL CHECK: Apakah kartu ini adalah "Kantong Wasiat"?
        if (card.name.includes("Kantong")) {
            this.handleKantongPlayed(engine, isPlayer);
        }

        // GLOBAL CHECK: Mantra Generik (Mantra Galuh, Mantra Kediri, Mantra Candi)
        if (card.name.includes("Mantra")) {
            this.handleGenericMantra(card, engine, isPlayer);
        }

        // GLOBAL CHECK: Arjuna Level 2 (Deal 1 to Nexus on Spell Cast)
        if (card.type === "Spell") {
            this.handleArjunaPassive(engine, isPlayer);
        }

        // GLOBAL CHECK: Bonus XP untuk Kartu Upgraded
        if (isPlayer && card.isUpgraded && window.gameNav && window.gameNav.addXP) {
            window.gameNav.addXP(5); // Bonus 5 XP per kartu upgraded
            VFXManager.showFloatingText('player-nexus', '+5 XP (UPGRADE)', '#0ac8b9');
        }

        // GLOBAL CHECK: Relic Cermin Ajaib (Summon Ephemeral Copy)
        if (card.customRelics && card.customRelics.includes('relic_mirror')) {
            this.handleRelicMirror(card, engine, isPlayer);
        }

        // CONTOH PENGGUNAAN TARGET (Bisa diterapkan ke spell lain)
        // Jika ada targetUnit, kita bisa menggunakannya di handler spesifik.
        // Misalnya untuk spell damage generik:
        if (targetUnit && card.id === 'JC-SPELL-001') { // Panah Pasopati
            // Override logika default handlePanahPasopati jika ingin support targeting eksplisit
        }

        switch (card.id) {
            case 'JT-UNIT-001': // Patih Gajah Mada
                this.handleGajahMada(card, engine, isPlayer);
                break;

            case 'JT-SPELL-001': // Keris Mpu Gandring
                this.handleKerisMpuGandring(card, engine, isPlayer);
                break;
            
            case 'JB-006': // Mundinglaya Dikusumah
                this.handleMundinglaya(card, engine, isPlayer);
                break;

            case 'JT-UNIT-003': // Ken Arok
                this.handleKenArok(card, engine, isPlayer);
                break;

            case 'JT-005-LV2': // Putri Candra Kirana
                this.handlePutriCandra(card, engine, isPlayer);
                break;

            case 'JC-002': // Roro Jonggrang
                this.handleRoroJonggrangPlay(card, engine, isPlayer);
                break;

            case 'JC-003': // Si Wuragil
                this.handleSiWuragil(card, engine, isPlayer);
                break;

            case 'JC-004': // Timun Mas
                this.handleTimunMasPlay(card, engine, isPlayer);
                break;

            case 'JC-UNIT-001': // Buto Ijo
                this.handleButoIjo(card, engine, isPlayer);
                break;

            case 'JC-EQ-001': // Keris Pusaka
                this.handleKerisPusaka(card, engine, isPlayer);
                break;

            case 'JC-UNIT-004': // Nyi Blorong
                this.handleNyiBlorong(card, engine, isPlayer);
                break;

            case 'JC-LAND-002': // Kawah Candradimuka
                // Landmark tidak punya efek "Play" langsung, efeknya pasif di applyLandmarkBuffs
                break;

            case 'JC-SPELL-002': // Gerhana
                this.handleGerhana(card, engine, isPlayer);
                break;

            case 'JC-SPELL-003': // Batik Pelindung
                this.handleBatikPelindung(card, engine, isPlayer);
                break;

            case 'JC-SPELL-004': // Wayang Kulit
                this.handleWayangKulit(card, engine, isPlayer);
                break;

            case 'JC-SPELL-005': // Gamelan Mistis
                this.handleGamelanMistis(card, engine, isPlayer);
                break;

            case 'SM-EQ-001': // Badik Tumbuk Lada
                this.handleBadikTumbukLada(card, engine, isPlayer);
                break;

            case 'SM-EQ-002': // Keris Taming Sari
                this.handleKerisTamingSari(card, engine, isPlayer);
                break;

            case 'SM-CH-001': // Malin Kundang
                this.handleMalinKundang(card, engine, isPlayer);
                break;

            case 'SM-CH-004': // Hang Tuah
                this.handleHangTuah(card, engine, isPlayer);
                break;

            case 'SM-UNIT-002': // Orang Bunian
                this.handleOrangBunian(card, engine, isPlayer);
                break;

            case 'SM-SPELL-002': // Tari Piring
                this.handleTariPiring(card, engine, isPlayer);
                break;

            case 'SM-SPELL-003': // Racun Berbisa
                this.handleRacunBerbisa(card, engine, isPlayer);
                break;

            case 'SM-SPELL-004': // Jurus Silat
                this.handleJurusSilat(card, engine, isPlayer);
                break;

            case 'SM-LAND-002': // Benteng Kuto Besak
                this.handleBentengKutoBesak(card, engine, isPlayer);
                break;
            
            case 'JB-EQ-001': // Topeng Panji
                this.handleTopengPanji(card, engine, isPlayer);
                break;

            case 'JB-SPELL-003': // Tari Jaipong
                this.handleTariJaipong(card, engine, isPlayer);
                break;

            case 'JB-SPELL-004': // Angklung
                this.handleAngklung(card, engine, isPlayer);
                break;
            
            case 'JB-LAND-001': // Tangkuban Perahu
                this.handleTangkubanPerahu(card, engine, isPlayer);
                break;
            
            case 'JB-SPELL-005': // Denay
                // Denay sudah dihandle di trigger utama
                break;

            case 'SM-SPELL-005': // Kutukan Batu
                this.handleKutukanBatu(card, engine, isPlayer);
                break;
            
            // --- CHAMPION SPELLS ---
            case 'JB-001-S': // Ciung Wanara's Sabung
                this.handleSabung(card, engine, isPlayer);
                break;
            case 'JB-002-S': // Lutung's Blessing
                this.handleLutungBlessing(card, engine, isPlayer);
                break;
            case 'JB-003-S': // Sangkuriang's Rage
                this.handleSangkuriangRage(card, engine, isPlayer);
                break;
            case 'JB-004-S': // Prabu's Command
                this.handlePrabuCommand(card, engine, isPlayer);
                break;
            case 'JB-005-S': // Kidul's Tsunami
                this.handleKidulTsunami(card, engine, isPlayer);
                break;
            case 'JB-006-S': // Mundinglaya's Journey
                this.handleMundinglayaJourney(card, engine, isPlayer);
                break;

            case 'JT-001-S': // Sura's Bite
                this.handleSuraBite(card, engine, isPlayer);
                break;
            case 'JT-002-S': // Baya's Scale
                this.handleBayaScale(card, engine, isPlayer);
                break;
            case 'JT-003-S': // Klana's Whip
                this.handleKlanaWhip(card, engine, isPlayer);
                break;
            case 'JT-004-S': // Lembu's Eruption
                this.handleLembuEruption(card, engine, isPlayer);
                break;
            case 'JT-005-S': // Keong's Shell
                this.handleKeongShell(card, engine, isPlayer);
                break;
            case 'JT-006-S': // Damar's Mace
                this.handleDamarMace(card, engine, isPlayer);
                break;

            case 'JC-001-S': // Gatotkaca's Muscle
                this.handleGatotkacaMuscle(card, engine, isPlayer);
                break;
            case 'JC-002-S': // Roro's Curse
                this.handleRoroCurse(card, engine, isPlayer);
                break;
            case 'JC-003-S': // Wuragil's Unity
                this.handleWuragilUnity(card, engine, isPlayer);
                break;
            case 'JC-004-S': // Timun Mas's Escape
                this.handleTimunMasEscape(card, engine, isPlayer);
                break;
            case 'JC-005-S': // Arjuna's Volley
                this.handleArjunaVolley(card, engine, isPlayer);
                break;

            case 'SM-CH-001-S': // Malin's Doom
                this.handleMalinDoom(card, engine, isPlayer);
                break;
            case 'SM-CH-002-S': // Pahit Lidah's Word
                this.handlePahitLidahWord(card, engine, isPlayer);
                break;
            case 'SM-CH-003-S': // Putri's Barrier
                this.handlePutriBarrier(card, engine, isPlayer);
                break;
            case 'SM-CH-004-S': // Hang Tuah's Duel
                this.handleHangTuahDuel(card, engine, isPlayer);
                break;
            case 'SM-CH-005-S': // Pitung's Vanish
                this.handlePitungVanish(card, engine, isPlayer);
                break;

            // KANTONG WASIAT (JC-004-K1 s/d K4)
            case 'JC-004-K1': this.handleKantongWasiat(card, engine, isPlayer, 'STUN'); break;
            case 'JC-004-K2': this.handleKantongWasiat(card, engine, isPlayer, 'DAMAGE'); break;
            case 'JC-004-K3': this.handleKantongWasiat(card, engine, isPlayer, 'RECALL'); break;
            case 'JC-004-K4': this.handleKantongWasiat(card, engine, isPlayer, 'DEBUFF'); break;
            case 'JT-SPELL-GADA': this.handleGadaBesiKuning(card, engine, isPlayer); break;
        }

        // Cek Level Up Si Wuragil (Setiap kali unit masuk, cek apakah board penuh)
        this.checkSiWuragilLevelUp(engine, isPlayer);
    },

    // --- LOGIKA SPESIFIK ---

    handleGajahMada(card, engine, isPlayer) {
        const hasAttacked = isPlayer ? engine.hasAttacked.player : engine.hasAttacked.bot;
        
        if (hasAttacked) {
            const board = isPlayer ? engine.playerBoard : engine.botBoard;
            let buffCount = 0;

            board.forEach(unit => {
                if (unit !== card) {
                    unit.stats.atk += 2;
                    unit.stats.hp += 2;
                    VFXManager.showFloatingText(`card-${unit.id}`, '+2|+2', '#2ecc71');
                    buffCount++;
                }
            });

            if (buffCount > 0) VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'SUMPAH PALAPA!', '#f1c40f');
        }
    },

    handleKerisMpuGandring(card, engine, isPlayer) {
        const myBoard = isPlayer ? engine.playerBoard : engine.botBoard;
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;

        if (myBoard.length === 0 || enemyBoard.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
            return;
        }

        // 1. Korbankan Rekan Terlemah
        const victim = myBoard.reduce((prev, curr) => (prev.stats.atk < curr.stats.atk) ? prev : curr);
        
        // 2. Bunuh Musuh Terkuat
        const target = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);

        if (victim && target) {
            // Hapus Victim
            const vIndex = myBoard.indexOf(victim);
            if (vIndex > -1) {
                myBoard.splice(vIndex, 1);
                VFXManager.showFloatingText(`card-${victim.uid || victim.id}`, 'DIKORBANKAN', '#c0392b');
            }

            // Hapus Target
            const tIndex = enemyBoard.indexOf(target);
            if (tIndex > -1) {
                enemyBoard.splice(tIndex, 1);
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(target, engine, !isPlayer);
            }
        }
    },

    handleMundinglaya(card, engine, isPlayer) {
        const deck = isPlayer ? engine.playerDeck : engine.botDeck;
        const hand = isPlayer ? engine.playerHand : engine.botHand;
        const targetId = 'JB-SPELL-002'; // ID Layang Salaka Domas

        // Cari index kartu di deck
        const index = deck.findIndex(c => c.id === targetId);

        if (index !== -1) {
            // Ambil kartu dari deck (Hapus dari array deck)
            const drawnCard = deck.splice(index, 1)[0];
            
            // Masukkan ke tangan
            hand.push(drawnCard);
            
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'DAPAT LAYANG!', '#3498db');
            console.log(`[MUNDINGLAYA] Menarik ${drawnCard.name} dari deck.`);
        } else {
            console.log("[MUNDINGLAYA] Layang Salaka Domas tidak ditemukan di deck.");
        }
    },

    handleKenArok(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        // Cari unit lain selain Ken Arok (diri sendiri)
        const allies = board.filter(unit => unit !== card);

        if (allies.length > 0) {
            // Pilih tumbal: Unit dengan Attack terendah, lalu HP terendah
            allies.sort((a, b) => a.stats.atk - b.stats.atk || a.stats.hp - b.stats.hp);
            const victim = allies[0];
            
            // Hapus korban dari board
            const index = board.indexOf(victim);
            if (index > -1) {
                board.splice(index, 1);
                
                // Berikan Buff ke Ken Arok
                card.stats.atk += 2;
                card.stats.hp += 2;

                VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', `TUMBAL: ${victim.name}`, '#c0392b');
                console.log(`[KEN AROK] Mengorbankan ${victim.name} untuk +2|+2.`);
            }
        }
    },

    handlePutriCandra(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        board.forEach(unit => {
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            VFXManager.showFloatingText(`card-${unit.id}`, '+1|+1', '#2ecc71');
        });
        console.log("[PUTRI CANDRA] Memberikan buff +1|+1 ke semua rekan.");
    },

    handleCandiPlayed(engine, isPlayer) {
        const side = isPlayer ? 'player' : 'bot';
        engine.candiCount[side]++;
        
        VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', `CANDI: ${engine.candiCount[side]}/3`, '#9b59b6');

        if (engine.candiCount[side] >= 3) {
            const board = isPlayer ? engine.playerBoard : engine.botBoard;
            board.forEach(unit => {
                if (unit.id === 'JC-002') {
                    this.transformRoro(unit);
                }
            });
        }
    },

    handleRoroJonggrangPlay(card, engine, isPlayer) {
        const side = isPlayer ? 'player' : 'bot';
        if (engine.candiCount[side] >= 3) {
            this.transformRoro(card);
        }
    },

    transformRoro(unit) {
        const lv2 = window.allCards.find(c => c.id === 'JC-002-LV2');
        if (lv2) {
            unit.id = lv2.id;
            unit.name = lv2.name;
            unit.stats.atk += 1; 
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.id}`, 'SERIBU CANDI!', '#f1c40f');
            console.log("[RORO JONGGRANG] Level Up!");
        }
    },

    handleSiWuragil(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        const tokenData = window.allCards.find(c => c.id === 'JC-003-T');

        if (tokenData) {
            // Coba panggil 2 unit (cek slot board max 6)
            for (let i = 0; i < 2; i++) {
                if (board.length < RULES.MAX_BOARD_UNITS) {
                    // Clone object agar memiliki referensi unik
                    const token = { ...tokenData, uid: Date.now() + Math.random() };
                    board.push(token);
                    VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'SAUDARA DATANG!', '#3498db');
                }
            }
            console.log("[SI WURAGIL] Memanggil saudara-saudaranya.");
        }
    },

    checkSiWuragilLevelUp(engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;

        if (board.length >= RULES.MAX_BOARD_UNITS) {
            board.forEach(unit => {
                if (unit.id === 'JC-003') {
                    this.transformSiWuragil(unit);
                }
            });
        }
    },

    transformSiWuragil(unit) {
        const lv2 = window.allCards.find(c => c.id === 'JC-003-LV2');
        if (lv2) {
            unit.id = lv2.id;
            unit.name = lv2.name;
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.id}`, 'KEBERSAMAAN!', '#f1c40f');
        }
    },

    handleKantongPlayed(engine, isPlayer) {
        const side = isPlayer ? 'player' : 'bot';
        engine.kantongCount[side]++;
        
        VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', `WASIAT: ${engine.kantongCount[side]}/3`, '#2ecc71');

        if (engine.kantongCount[side] >= 3) {
            const board = isPlayer ? engine.playerBoard : engine.botBoard;
            board.forEach(unit => {
                if (unit.id === 'JC-004') {
                    this.transformTimunMas(unit);
                }
            });
        }
    },

    handleTimunMasPlay(card, engine, isPlayer) {
        const side = isPlayer ? 'player' : 'bot';
        if (engine.kantongCount[side] >= 3) {
            this.transformTimunMas(card);
        }
    },

    transformTimunMas(unit) {
        const lv2 = window.allCards.find(c => c.id === 'JC-004-LV2');
        if (lv2 && unit.id !== lv2.id) { // Cek agar tidak transform berulang kali
            unit.id = lv2.id;
            unit.name = lv2.name;
            unit.stats.atk += 1; 
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.uid}`, 'SELAMAT!', '#f1c40f');
            console.log("[TIMUN MAS] Level Up!");
        }
    },

    handleButoIjo(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        const hasTimunMas = enemyBoard.some(u => u.id === 'JC-004' || u.id === 'JC-004-LV2');

        if (hasTimunMas) {
            card.stats.atk += 2;
            card.stats.hp += 2;
            VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'ADA TIMUN MAS!', '#27ae60');
            console.log("[BUTO IJO] Mendapat buff +2|+2.");
        }
    },

    applyLandmarkBuffs(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        // Cek keberadaan Candi Prambanan (JC-LAND-001)
        const hasPrambanan = board.some(c => c.id === 'JC-LAND-001');

        if (hasPrambanan) {
            card.stats.atk += 1;
            // card.stats.hp += 0;
            VFXManager.showFloatingText(`card-${card.id}`, 'PRAMBANAN +1|+0', '#9b59b6');
            console.log(`[CANDI PRAMBANAN] Memberikan +1|+0 ke ${card.name}`);
        }

        // Cek keberadaan Kawah Candradimuka (JC-LAND-002)
        const hasKawah = board.some(c => c.id === 'JC-LAND-002');
        if (hasKawah) {
            let damage = 1;
            if (card.keywords && card.keywords.includes("Tough")) {
                damage = 0;
            }

            if (damage > 0) {
                card.stats.hp -= damage;
                VFXManager.showFloatingText(`card-${card.uid || card.id}`, `TEMPAAN! -${damage} HP`, '#e74c3c');
            }

            if (card.stats.hp > 0) {
                card.stats.atk += 2;
                VFXManager.showFloatingText(`card-${card.uid || card.id}`, `+2|+0`, '#2ecc71');
                console.log(`[KAWAH] ${card.name} ditempa, mendapat +2|+0.`);
            } else {
                VFXManager.showFloatingText(`card-${card.uid || card.id}`, 'HANCUR!', '#c0392b');
                console.log(`[KAWAH] ${card.name} hancur saat ditempa.`);
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(card, engine, isPlayer);
                const index = board.findIndex(u => u === card);
                if (index > -1) board.splice(index, 1);
            }
        }

        // Cek keberadaan Benteng Kuto Besak (SM-LAND-002)
        const hasBenteng = board.some(c => c.id === 'SM-LAND-002');
        if (hasBenteng) {
            if (!card.keywords) card.keywords = [];
            if (!card.keywords.includes("Tough")) {
                card.keywords.push("Tough");
                VFXManager.showFloatingText(`card-${card.uid || card.id}`, 'BENTENG TOUGH', '#3498db');
                console.log(`[BENTENG KUTO BESAK] Memberikan Tough ke ${card.name}`);
            }
        }

        // Cek keberadaan Tangkuban Perahu (JB-LAND-001)
        const hasTangkuban = board.some(c => c.id === 'JB-LAND-001');
        if (hasTangkuban) {
            card.stats.atk += 2;
            VFXManager.showFloatingText(`card-${card.uid || card.id}`, 'TANGKUBAN +2|+0', '#2ecc71');
        }
    },

    handleGerhana(card, engine, isPlayer) {
        const allBoards = [engine.playerBoard, engine.botBoard];
        
        allBoards.forEach(board => {
            // Loop mundur agar aman saat menghapus unit yang mati
            for (let i = board.length - 1; i >= 0; i--) {
                const unit = board[i];
                
                // Kurangi Stats
                unit.stats.atk = Math.max(0, unit.stats.atk - 1);
                unit.stats.hp -= 1;
                
                VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, '-1|-1', '#8e44ad');

                // Cek Kematian
                if (unit.stats.hp <= 0) {
                    VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'MATI!', '#c0392b');
                    const isPlayerUnit = (board === engine.playerBoard);
                    if (window.LastBreathSystem) window.LastBreathSystem.trigger(unit, engine, isPlayerUnit);
                    board.splice(i, 1);
                }
            }
        });
    },

    handleKerisPusaka(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        if (board.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
            return;
        }

        // Cari target terbaik (Champion > Unit biasa)
        let target = board.find(u => u.subtype === 'Champion');
        if (!target) target = board[0]; // Fallback ke unit pertama

        if (target && window.EquipmentSystem) {
            window.EquipmentSystem.equip(target, card);
        }
    },

    handleNyiBlorong(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        
        if (enemyBoard.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'TIDAK ADA TARGET', '#bdc3c7');
            return;
        }

        // Target: Prioritas Champion > Unit Terkuat
        let target = enemyBoard.find(u => u.subtype === 'Champion');
        if (!target) {
            target = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);
        }

        if (target) {
            // Cari data token Ular
            const snakeCard = window.allCards.find(c => c.id === 'JC-UNIT-004-T');
            
            if (snakeCard) {
                const oldName = target.name;

                if (target.equipment && window.EquipmentSystem) window.EquipmentSystem.unequip(target);
                
                // Ubah properti unit menjadi Ular
                target.id = snakeCard.id;
                target.name = snakeCard.name;
                target.stats = { ...snakeCard.stats };
                target.keywords = [...snakeCard.keywords];
                target.subtype = ""; // Hilangkan status Champion

                VFXManager.showFloatingText(`card-${target.uid || target.id}`, 'JADI ULAR!', '#2ecc71');
                console.log(`[NYI BLORONG] Mengubah ${oldName} menjadi Ular.`);
            }
        }
    },

    handleBatikPelindung(card, engine, isPlayer) {
        this.applySingleTargetBuff(card, engine, isPlayer, null, (target) => {
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("SpellShield")) {
                target.keywords.push("SpellShield");
                VFXManager.animateSpellCast(target.uid, 'spellshield');
                console.log(`[BATIK PELINDUNG] Memberikan SpellShield ke ${target.name}`);
            } else {
                VFXManager.showFloatingText(`card-${target.uid || target.id}`, 'SUDAH ADA', '#bdc3c7');
            }
        });
    },

    handleWayangKulit(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;

        if (board.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
            return;
        }

        if (board.length >= RULES.MAX_BOARD_UNITS) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BOARD PENUH', '#e74c3c');
            return;
        }

        // Auto-Target: Unit terkuat (Attack tertinggi)
        const target = board.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);

        if (target) {
            // Buat tiruan (Deep Copy)
            const copy = JSON.parse(JSON.stringify(target));
            copy.uid = Date.now() + Math.random(); // ID Unik baru
            
            if (!copy.keywords) copy.keywords = [];
            if (!copy.keywords.includes("Ephemeral")) copy.keywords.push("Ephemeral");

            board.push(copy);
            VFXManager.animateSpellCast(target.uid, 'summon');
            console.log(`[WAYANG KULIT] Memanggil tiruan Ephemeral dari ${target.name}`);
        }
    },

    handleGamelanMistis(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        if (board.length === 0) {
             VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'TIDAK ADA REKAN', '#bdc3c7');
             return;
        }

        board.forEach(unit => {
            if (!unit.keywords) unit.keywords = [];
            if (!unit.keywords.includes("Fearsome")) {
                unit.keywords.push("Fearsome");
                VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'FEARSOME', '#8e44ad');
            }
        });
        console.log(`[GAMELAN MISTIS] Memberikan Fearsome ke ${board.length} rekan.`);
    },

    handleBadikTumbukLada(card, engine, isPlayer) {
        this.applySingleTargetBuff(card, engine, isPlayer, null, (target) => {
            if (window.EquipmentSystem) window.EquipmentSystem.equip(target, card);
        });
    },

    handleKantongWasiat(card, engine, isPlayer, type) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        if (enemyBoard.length === 0) return;

        // Target: Unit terkuat
        const target = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);

        switch (type) {
            case 'STUN':
                target.isStunned = true;
                VFXManager.animateSpellCast(target.uid, 'stun');
                break;
            case 'DAMAGE':
                target.stats.hp -= 2;
                VFXManager.animateSpellCast(target.uid, 'damage');
                break;
            case 'RECALL':
                if (window.RecallSystem) window.RecallSystem.recall(target, engine, !isPlayer);
                break;
            case 'DEBUFF':
                target.stats.atk = Math.max(0, target.stats.atk - 4);
                VFXManager.animateSpellCast(target.uid, 'debuff');
                break;
        }
    },

    handleGadaBesiKuning(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length === 0) return;
        
        const target = board.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);
        target.stats.atk += 2;
        if (!target.keywords) target.keywords = [];
        if (!target.keywords.includes("Overwhelm")) target.keywords.push("Overwhelm");
        VFXManager.animateSpellCast(target.uid, 'buff');
    },

    handleGenericMantra(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length === 0) return;

        // Efek Acak: 1=Heal 1, 2=+1 ATK
        const effect = Math.random() > 0.5 ? 'HEAL' : 'BUFF';
        const target = board[Math.floor(Math.random() * board.length)];

        if (effect === 'HEAL') {
            target.stats.hp += 1;
            VFXManager.animateSpellCast(target.uid, 'heal');
        } else {
            target.stats.atk += 1;
            VFXManager.animateSpellCast(target.uid, 'buff');
        }

        // Track Mantra Galuh untuk Lutung Kasarung
        if (card.name.includes("Mantra Galuh")) {
            const side = isPlayer ? 'player' : 'bot';
            engine.mantraGaluhCount[side]++;
            // Cek Level Up Lutung Kasarung (Logic sederhana, idealnya di transform helper)
            if (engine.mantraGaluhCount[side] >= 3) {
                console.log("Lutung Kasarung siap Level Up!");
            }
        }
    },

    handleArjunaPassive(engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        const arjunaLv2 = board.find(u => u.id === 'JC-005-LV2');

        if (arjunaLv2) {
            if (isPlayer) {
                engine.dealNexusDamage(false, 1, 'Arjuna');
            } else {
                engine.dealNexusDamage(true, 1, 'Arjuna');
            }
        }
    },

    handleTariPiring(card, engine, isPlayer, targetUnit) {
        this.applySingleTargetBuff(card, engine, isPlayer, targetUnit, (target) => {
            target.stats.atk += 2;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Quick Attack")) target.keywords.push("Quick Attack");
            VFXManager.animateSpellCast(target.uid, 'buff');
            console.log(`[TARI PIRING] Memberikan buff ke ${target.name}`);
        });
    },

    handleRacunBerbisa(card, engine, isPlayer, targetUnit) {
        this.applySingleTargetDebuff(card, engine, isPlayer, targetUnit, (target) => {
            // Deal 2 Damage
            let damage = 2;
            if (target.keywords && target.keywords.includes("Tough")) damage = Math.max(0, damage - 1);
            
            target.stats.hp -= damage;
            VFXManager.animateSpellCast(target.uid, 'damage');

            // Cek Kematian
            if (target.stats.hp <= 0) {
                const enemyDeck = isPlayer ? engine.botDeck : engine.playerDeck;
                const deckId = isPlayer ? 'bot-deck' : 'player-deck';
                
                if (window.TrapBoonSystem) window.TrapBoonSystem.plant(enemyDeck, 'SUMPAH_SERAPAH', 3);
                VFXManager.showFloatingText(deckId, '3 TRAPS!', '#8e44ad');
                
                // Trigger Last Breath & Remove
                const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(target, engine, !isPlayer);
                const idx = enemyBoard.indexOf(target);
                if (idx > -1) enemyBoard.splice(idx, 1);
            }
        });
    },

    handleJurusSilat(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
            return;
        }

        // Target: Unit terkuat (Attack tertinggi)
        const target = board.reduce((prev, curr) => (prev.stats.atk >= curr.stats.atk) ? prev : curr);
        
        if (!target.keywords) target.keywords = [];
        if (!target.keywords.includes("Double Attack")) target.keywords.push("Double Attack");
        
        VFXManager.animateSpellCast(target.uid, 'buff');
    },

    handleBentengKutoBesak(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        board.forEach(unit => {
            // Jangan buff diri sendiri (Landmark)
            if (unit !== card && (unit.type === 'Unit' || unit.type === 'Champion')) {
                if (!unit.keywords) unit.keywords = [];
                if (!unit.keywords.includes("Tough")) {
                    unit.keywords.push("Tough");
                    VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'TOUGH', '#3498db');
                }
            }
        });
        console.log(`[BENTENG KUTO BESAK] Memberikan Tough ke semua rekan.`);
    },

    handleKerisTamingSari(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        if (board.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
            return;
        }

        // Auto-Target: Prioritas Champion > Unit Terkuat
        let target = board.find(u => u.subtype === 'Champion');
        if (!target) {
            target = board.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);
        }

        if (target) {
            if (window.EquipmentSystem) window.EquipmentSystem.equip(target, card);
        }
    },

    handleMalinKundang(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        
        if (enemyBoard.length === 0) {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'TIDAK ADA TARGET', '#bdc3c7');
            return;
        }

        // Target: Unit terkuat (Attack tertinggi)
        const target = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);

        if (target) {
            const batuCard = window.allCards.find(c => c.id === 'SM-TOKEN-BATU');
            
            if (batuCard) {
                const oldName = target.name;

                if (target.equipment && window.EquipmentSystem) window.EquipmentSystem.unequip(target);
                
                target.id = batuCard.id;
                target.name = batuCard.name;
                target.type = batuCard.type; // Change to Landmark
                target.stats = { ...batuCard.stats };
                target.keywords = [];
                target.subtype = ""; // Remove Champion status

                console.log(`[MALIN KUNDANG] Mengubah ${oldName} menjadi Batu.`);
            }
        }
    },

    handleHangTuah(card, engine, isPlayer) {
        // Cek apakah pemain punya Keris Taming Sari di tangan atau deck (simplified: create if not exist logic or check hand)
        // Sesuai deskripsi: "Jika kamu memiliki..." -> Kita cek tangan/deck.
        // Untuk simplifikasi implementasi: Kita ciptakan dan equip langsung jika belum punya equipment.
        
        const keris = window.allCards.find(c => c.id === 'SM-EQ-002');
        if (keris) {
            if (window.EquipmentSystem) window.EquipmentSystem.equip(card, keris);
            VFXManager.showFloatingText(`card-${card.uid || card.id}`, 'TAMING SARI!', '#f1c40f');
        }
    },

    handleOrangBunian(card, engine, isPlayer) {
        const enemyDeck = isPlayer ? engine.botDeck : engine.playerDeck;
        if (window.TrapBoonSystem) window.TrapBoonSystem.plant(enemyDeck, 'SUMPAH_SERAPAH', 1);
        VFXManager.showFloatingText(isPlayer ? 'bot-deck' : 'player-deck', 'TRAP DITANAM!', '#8e44ad');
        console.log(`[ORANG BUNIAN] Menanam 1 Sumpah Serapah di deck musuh.`);
    },

    handleTopengPanji(card, engine, isPlayer, targetUnit) {
        this.applySingleTargetBuff(card, engine, isPlayer, targetUnit, (target) => {
            if (window.EquipmentSystem) window.EquipmentSystem.equip(target, card);
        });
    },

    handleTariJaipong(card, engine, isPlayer) {
        const myBoard = isPlayer ? engine.playerBoard : engine.botBoard;
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;

        if (myBoard.length === 0 || enemyBoard.length === 0) {
             VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH 2 TARGET', '#bdc3c7');
             return;
        }
        // 1. Pilih Rekan (Prioritas: Sekarat/HP Rendah untuk diselamatkan)
        let myTarget = myBoard.reduce((prev, curr) => (prev.stats.hp < curr.stats.hp) ? prev : curr);
        
        // 2. Pilih Musuh (Prioritas: Champion atau Unit Terkuat)
        let enemyTarget = enemyBoard.find(u => u.subtype === 'Champion');
        if (!enemyTarget) {
            enemyTarget = enemyBoard.reduce((prev, curr) => (prev.stats.atk > curr.stats.atk) ? prev : curr);
        }

        if (myTarget && enemyTarget) {
            if (window.RecallSystem) window.RecallSystem.recall(myTarget, engine, isPlayer);
            if (window.RecallSystem) window.RecallSystem.recall(enemyTarget, engine, !isPlayer);
            
            VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'JAIPONGAN!', '#e91e63');
            console.log(`[TARI JAIPONG] Recall ${myTarget.name} dan ${enemyTarget.name}`);
        }
    },

    handleAngklung(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        if (board.length === 0) {
             VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'TIDAK ADA REKAN', '#bdc3c7');
             return;
        }

        board.forEach(unit => {
            unit.stats.atk += 1;
            VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, '+1|+0', '#2ecc71');
        });
        console.log(`[ANGKLUNG] Memberikan +1|+0 ke ${board.length} rekan.`);
    },

    handleTangkubanPerahu(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        board.forEach(unit => {
            // Jangan buff diri sendiri (Landmark)
            if (unit !== card && (unit.type === 'Unit' || unit.type === 'Champion')) {
                unit.stats.atk += 2;
                VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, '+2|+0', '#2ecc71');
            }
        });
        console.log(`[TANGKUBAN PERAHU] Memberikan +2|+0 ke semua rekan.`);
    },

    handleDenay(card, engine, isPlayer) {
        if (engine.spellStack.length > 0) {
            const target = engine.spellStack.pop(); // Hapus spell teratas dari stack
            VFXManager.showFloatingText(target.isPlayer ? 'player-hand' : 'bot-hand', 'DENIED!', '#e74c3c');
            console.log(`[DENAY] Spell ${target.card.name} dibatalkan dan dihapus dari stack.`);
            this.renderStackUI(engine);
        } else {
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'FIZZLE', '#95a5a6');
        }
    },

    /**
     * Menampilkan UI Stack dan Tombol Resolve.
     */
    renderStackUI(engine) {
        let container = document.getElementById('stack-ui-container');
        
        // Jika stack kosong, hapus UI
        if (engine.spellStack.length === 0) {
            if (container) container.remove();
            return;
        }

        // Buat container jika belum ada
        if (!container) {
            container = document.createElement('div');
            container.id = 'stack-ui-container';
            container.style.cssText = `
                position: fixed; top: 20%; left: 50%; transform: translateX(-50%);
                background: rgba(0, 0, 0, 0.9); padding: 20px; border-radius: 10px;
                border: 2px solid #f1c40f; z-index: 1000; text-align: center;
                box-shadow: 0 0 20px rgba(0,0,0,0.8); min-width: 200px;
            `;
            document.body.appendChild(container);
        }

        // Render isi stack
        const stackHTML = engine.spellStack.map((item, idx) => `
            <div style="margin: 5px 0; color: ${item.isPlayer ? '#3498db' : '#e74c3c'}; font-weight: bold; border-bottom: 1px solid #333; padding-bottom: 2px;">
                ${idx + 1}. ${item.card.name}
            </div>
        `).join('');

        container.innerHTML = `
            <h3 style="color: #f1c40f; margin: 0 0 10px 0; font-size: 16px;">SPELL STACK</h3>
            <div style="margin-bottom: 15px;">${stackHTML}</div>
        `;

        const btn = document.createElement('button');
        btn.innerText = "RESOLVE STACK";
        btn.style.cssText = "padding: 8px 20px; background: #2ecc71; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;";
        btn.onclick = () => this.resolveStack(engine);
        
        container.appendChild(btn);
    },

    // --- HELPER: SHUFFLE CHAMPION ---
    shuffleChampionIntoDeck(engine, isPlayer, championId) {
        const deck = isPlayer ? engine.playerDeck : engine.botDeck;
        const deckId = isPlayer ? 'player-deck' : 'bot-deck';
        
        // Cari data kartu champion asli
        const champCard = window.allCards.find(c => c.id === championId);

        if (champCard) {
            const newCard = { ...champCard, uid: Date.now() + Math.random() };
            deck.push(newCard);
            // Shuffle sederhana
            deck.sort(() => Math.random() - 0.5);
            
            VFXManager.showFloatingText(deckId, 'SHUFFLE', '#f1c40f');
            console.log(`[CHAMPION SPELL] ${champCard.name} dikembalikan ke deck.`);
        }
    },

    // --- CHAMPION SPELL HANDLERS ---

    handleSabung(card, engine, isPlayer) {
        const myBoard = isPlayer ? engine.playerBoard : engine.botBoard;
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;

        if (myBoard.length > 0 && enemyBoard.length > 0) {
            // Auto Target: Rekan Terkuat vs Musuh Terlemah (Strategi Kill)
            const ally = myBoard.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            const enemy = enemyBoard.reduce((p, c) => p.stats.hp < c.stats.hp ? p : c);

            VFXManager.showFloatingText(`card-${ally.uid||ally.id}`, 'SABUNG!', '#e74c3c');
            
            // Saling Serang (Mutual Strike)
            if (window.CombatSystem) window.CombatSystem.strike(ally, enemy, engine);
            if (enemy.stats.hp > 0 && window.CombatSystem) window.CombatSystem.strike(enemy, ally, engine);
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-001');
    },

    handleLutungBlessing(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            // Target: Unit yang HP-nya berkurang paling banyak
            const target = board.reduce((p, c) => (6 - p.stats.hp) > (6 - c.stats.hp) ? p : c); // Asumsi max HP rata2 6
            
            // Heal Full (Set HP ke angka tinggi atau tambah banyak)
            target.stats.hp += 10;
            target.stats.atk += 2;
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, 'FULL HEAL & +2|+2', '#2ecc71');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-002');
    },

    handleSangkuriangRage(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            target.stats.atk += 3;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Overwhelm")) target.keywords.push("Overwhelm");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+3|+0 OVERWHELM', '#e67e22');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-003');
    },

    handlePrabuCommand(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.hp < c.stats.hp ? p : c); // Lindungi yang sekarat
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Barrier")) target.keywords.push("Barrier");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, 'BARRIER', '#f1c40f');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-004');
    },

    handleKidulTsunami(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        // Stun 2 musuh terkuat
        const targets = [...enemyBoard].sort((a, b) => b.stats.atk - a.stats.atk).slice(0, 2);
        targets.forEach(t => {
            t.isStunned = true;
            VFXManager.showFloatingText(`card-${t.uid||t.id}`, 'STUNNED!', '#3498db');
        });
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-005');
    },

    handleMundinglayaJourney(card, engine, isPlayer) {
        engine.drawCard(isPlayer);
        // Logika reduce cost kartu teratas deck agak kompleks tanpa akses langsung ke struktur deck yang detail
        // Kita simulasikan dengan memberi buff ke kartu yang baru ditarik (karena drawCard taruh di tangan)
        const hand = isPlayer ? engine.playerHand : engine.botHand;
        const drawn = hand[hand.length - 1];
        if (drawn) {
            drawn.cost = Math.max(0, drawn.cost - 1);
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', `${drawn.name} -1 COST`, '#f1c40f');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JB-006');
    },

    handleSuraBite(card, engine, isPlayer) {
        // Sama seperti Sabung (Mutual Strike)
        this.handleSabung(card, engine, isPlayer);
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-001');
    },

    handleBayaScale(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.hp < c.stats.hp ? p : c);
            target.stats.hp += 3;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Tough")) target.keywords.push("Tough");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+0|+3 TOUGH', '#2ecc71');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-002');
    },

    handleKlanaWhip(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        if (enemyBoard.length > 0) {
            const target = enemyBoard.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            if (target.isStunned) {
                target.stats.hp -= 3;
                VFXManager.showFloatingText(`card-${target.uid||target.id}`, '-3 HP', '#e74c3c');
            } else {
                target.isStunned = true;
                VFXManager.showFloatingText(`card-${target.uid||target.id}`, 'STUNNED!', '#f1c40f');
            }
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-003');
    },

    handleLembuEruption(card, engine, isPlayer) {
        [engine.playerBoard, engine.botBoard].forEach(board => {
            board.forEach(u => {
                u.stats.hp -= 2;
                VFXManager.showFloatingText(`card-${u.uid||u.id}`, '-2 (ERUPSI)', '#e74c3c');
            });
        });
        VFXManager.shakeScreen();
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-004');
    },

    handleKeongShell(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            target.stats.hp += 2;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("SpellShield")) target.keywords.push("SpellShield");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+0|+2 SHIELD', '#9b59b6');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-005');
    },

    handleDamarMace(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            target.stats.atk += 3;
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+3|+0', '#e67e22');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JT-006');
    },

    handleGatotkacaMuscle(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            target.stats.atk += 2;
            target.stats.hp += 2;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Tough")) target.keywords.push("Tough");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+2|+2 TOUGH', '#f1c40f');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JC-001');
    },

    handleRoroCurse(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        if (enemyBoard.length > 0) {
            const target = enemyBoard.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            const candi = window.allCards.find(c => c.id === 'JC-TOKEN-CANDI');
            if (candi) {
                target.id = candi.id;
                target.name = candi.name;
                target.type = candi.type;
                target.stats = { ...candi.stats };
                target.keywords = [];
                target.subtype = "";
                VFXManager.showFloatingText(`card-${target.uid||target.id}`, 'JADI CANDI!', '#9b59b6');
            }
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JC-002');
    },

    handleWuragilUnity(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        board.forEach(u => {
            u.stats.atk += 1;
            u.stats.hp += 1;
            if (board.length >= 4) {
                if (!u.keywords) u.keywords = [];
                if (!u.keywords.includes("Tough")) u.keywords.push("Tough");
            }
            VFXManager.showFloatingText(`card-${u.uid||u.id}`, '+1|+1', '#2ecc71');
        });
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JC-003');
    },

    handleTimunMasEscape(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.hp < c.stats.hp ? p : c); // Selamatkan yang sekarat
            if (window.RecallSystem) window.RecallSystem.recall(target, engine, isPlayer);
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JC-004');
    },

    handleArjunaVolley(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        const enemyNexusId = isPlayer ? 'bot-nexus' : 'player-nexus';
        enemyBoard.forEach(u => {
            u.stats.hp -= 1;
            VFXManager.showFloatingText(`card-${u.uid||u.id}`, '-1', '#e74c3c');
        });
        engine.dealNexusDamage(!isPlayer, 1, "Arjuna's Volley");
        this.shuffleChampionIntoDeck(engine, isPlayer, 'JC-005');
    },

    handleMalinDoom(card, engine, isPlayer) {
        this.handleMalinKundang(card, engine, isPlayer); // Logic sama dengan Play Effect Malin
        this.shuffleChampionIntoDeck(engine, isPlayer, 'SM-CH-001');
    },

    handlePahitLidahWord(card, engine, isPlayer) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        const targets = enemyBoard.filter(u => u.stats.atk <= 3);
        targets.forEach(t => {
            t.stats.hp = 0;
            VFXManager.showFloatingText(`card-${t.uid||t.id}`, 'MATI!', '#c0392b');
        });
        this.shuffleChampionIntoDeck(engine, isPlayer, 'SM-CH-002');
    },

    handlePutriBarrier(card, engine, isPlayer) {
        // Note: Healing logic is separate from damage logic. This is fine.
        // ... existing heal logic ...
        
        this.handlePrabuCommand(card, engine, isPlayer); // Logic Barrier sama
        this.shuffleChampionIntoDeck(engine, isPlayer, 'SM-CH-003');
    },

    handleHangTuahDuel(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            target.stats.atk += 2;
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Quick Attack")) target.keywords.push("Quick Attack");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, '+2|+0 QA', '#e67e22');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'SM-CH-004');
    },

    handlePitungVanish(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length > 0) {
            const target = board.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            if (!target.keywords) target.keywords = [];
            if (!target.keywords.includes("Elusive")) target.keywords.push("Elusive");
            VFXManager.showFloatingText(`card-${target.uid||target.id}`, 'ELUSIVE', '#3498db');
        }
        this.shuffleChampionIntoDeck(engine, isPlayer, 'SM-CH-005');
    },

    handleRelicMirror(card, engine, isPlayer) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        
        if (board.length >= RULES.MAX_BOARD_UNITS) {
            VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'BOARD PENUH', '#e74c3c');
            return;
        }

        // Buat tiruan (Deep Copy)
        const copy = JSON.parse(JSON.stringify(card));
        copy.uid = Date.now() + Math.random(); // ID Unik baru
        
        if (!copy.keywords) copy.keywords = [];
        if (!copy.keywords.includes("Ephemeral")) copy.keywords.push("Ephemeral");

        // Hapus relic mirror dari copy agar tidak infinite loop (jika logic berubah trigger on summon)
        if (copy.customRelics) {
            copy.customRelics = copy.customRelics.filter(r => r !== 'relic_mirror');
        }

        board.push(copy);
        VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'CERMIN AJAIB!', '#3498db');
        console.log(`[RELIC] Cermin Ajaib memanggil tiruan ${card.name}`);
    },

    // --- GENERIC HANDLERS FOR TARGETED SPELLS ---

    /**
     * Helper generik untuk spell buff yang menarget satu unit.
     * @param {Object} card - Kartu spell.
     * @param {Object} engine - Game engine.
     * @param {boolean} isPlayer - Apakah spell dimainkan oleh player.
     * @param {Object|null} targetUnit - Unit yang ditargetkan secara eksplisit.
     * @param {Function} effectCallback - Fungsi yang menerapkan efek ke target.
     */
    applySingleTargetBuff(card, engine, isPlayer, targetUnit, effectCallback) {
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        let target = null;

        // Prioritaskan target eksplisit jika valid
        if (targetUnit && board.includes(targetUnit)) {
            target = targetUnit;
        } else {
            // Fallback ke auto-target (untuk AI atau jika player miss-click)
            if (board.length === 0) {
                VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET', '#bdc3c7');
                return;
            }
            // Auto-target: Prioritaskan Champion, lalu unit terkuat
            target = board.find(u => u.type === 'Champion') || board.reduce((p, c) => (p.stats.atk > c.stats.atk ? p : c));
        }

        if (target) {
            effectCallback(target);
        }
    },

    /**
     * Helper generik untuk spell debuff yang menarget satu unit musuh.
     * @param {Object} card - Kartu spell.
     * @param {Object} engine - Game engine.
     * @param {boolean} isPlayer - Apakah spell dimainkan oleh player.
     * @param {Object|null} targetUnit - Unit yang ditargetkan secara eksplisit.
     * @param {Function} effectCallback - Fungsi yang menerapkan efek ke target.
     */
    applySingleTargetDebuff(card, engine, isPlayer, targetUnit, effectCallback) {
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        let target = null;

        // Prioritaskan target eksplisit jika valid
        if (targetUnit && enemyBoard.includes(targetUnit)) {
            target = targetUnit;
        } else {
            // Fallback ke auto-target
            if (enemyBoard.length === 0) {
                VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', 'BUTUH TARGET MUSUH', '#bdc3c7');
                return;
            }
            // Auto-target: Prioritaskan Champion, lalu unit terkuat
            target = enemyBoard.find(u => u.type === 'Champion') || enemyBoard.reduce((p, c) => (p.stats.atk > c.stats.atk ? p : c));
        }

        if (target) {
            effectCallback(target);
        }
    }
};
