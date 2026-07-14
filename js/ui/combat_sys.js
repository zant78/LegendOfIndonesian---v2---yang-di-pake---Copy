import { VFXManager } from '../ui/vfx_manager.js';
// Pastikan tidak ada import ke main.js atau game_engine.js di sini
// Hapus import sistem lain jika masih ada
// import { LastBreathSystem } ...
// import { PlayEffectSystem } ...

export const CombatSystem = {
    /**
     * Memvalidasi apakah blocker bisa memblokir attacker.
     * @param {Object} attacker - Unit yang menyerang.
     * @param {Object} blocker - Unit yang mencoba memblokir.
     * @returns {boolean} True jika valid, False jika tidak bisa memblokir.
     */
    canBlock(attacker, blocker) {
        // 1. Cek ELUSIVE
        // Unit Elusive hanya bisa diblokir oleh unit Elusive lainnya.
        if (attacker.keywords && attacker.keywords.includes("Elusive")) {
            const blockerHasReach = blocker.keywords && blocker.keywords.includes("Elusive");
            if (!blockerHasReach) {
                return false;
            }
        }

        // 2. Cek FEARSOME
        // Unit Fearsome hanya bisa diblokir oleh unit dengan 3+ Attack.
        if (attacker.keywords && attacker.keywords.includes("Fearsome")) {
            if (blocker.stats.atk < 3) {
                return false;
            }
        }

        // 3. Cek IMMOBILE (Tidak bisa memblokir)
        // Unit dengan keyword Immobile (seperti Meriam Puntung) tidak bisa memblokir.
        if (blocker.keywords && blocker.keywords.includes("Immobile")) {
            return false;
        }

        // 4. Cek SANTUN
        // Unit dengan keyword Santun hanya bisa diblokir oleh unit yang juga punya Santun
        if (attacker.keywords && attacker.keywords.includes("Santun")) {
            const blockerHasSantun = blocker.keywords && blocker.keywords.includes("Santun");
            if (!blockerHasSantun) {
                return false;
            }
        }

        return true;
    },

    /**
     * Memicu ejekan Bot (Taunt) secara acak.
     */
    triggerBotTaunt() {
        const taunts = ["😈 LEMAH!", "👋 DADAH!", "🤣 EZ!", "💀 HANCUR!", "👎 CUPU!"];
        const msg = taunts[Math.floor(Math.random() * taunts.length)];
        VFXManager.showFloatingText('bot-nexus', msg, '#e74c3c');
    },

    /**
     * Memvalidasi apakah attacker dengan Challenger bisa menarik target untuk memblokir.
     * @param {Object} attacker - Unit penyerang (harus punya Challenger).
     * @param {Object} target - Unit musuh yang ingin ditarik.
     * @returns {boolean} True jika valid.
     */
    canChallenge(attacker, target) {
        // 1. Pastikan attacker punya Challenger
        if (!attacker.keywords || !attacker.keywords.includes("Challenger")) {
            return false;
        }

        // 2. Target tidak boleh Immobile (Tidak bisa memblokir sama sekali)
        if (target.keywords && target.keywords.includes("Immobile")) {
            return false;
        }

        // Catatan: Challenger mengabaikan syarat Elusive dan Fearsome.
        // Unit Challenger bisa menarik unit Elusive atau unit lemah (vs Fearsome) untuk memblokir.
        
        return true;
    },

    /**
     * Logika Duel antar Unit
     */
    strike(striker, defender, engine = null) {
        // LOGIKA SPESIFIK: DAMAR WULAN (JT-006)
        // Jika Damar Wulan menyerang musuh dengan HP lebih besar, dia dapat +2 Attack
        let bonusAtk = 0;
        if (striker.id === 'JT-006' && defender.stats.hp > striker.stats.hp) {
            bonusAtk = 2;
            VFXManager.showFloatingText(`card-${striker.id}`, 'NEKAT! +2 ATK', '#e74c3c');
        }

        // LOGIKA KUDA LUMPING (JB-UNIT-005)
        if (striker.id === 'JB-UNIT-005' && engine) {
            const board = engine.playerBoard.includes(striker) ? engine.playerBoard : engine.botBoard;
            if (board.length > 1) {
                bonusAtk += 2;
                VFXManager.showFloatingText(`card-${striker.id}`, 'TRANCE! +2 ATK', '#e67e22');
            }
        }

        // LOGIKA IMPACT (Keyword)
        // Memberikan 1 damage ke Nexus musuh saat menyerang (Strike while attacking)
        if (engine && striker.keywords && striker.keywords.includes("Impact")) {
            const isPlayerTurn = engine.isPlayerTurn;
            const isStrikerPlayer = engine.playerBoard.includes(striker);
            
            // Cek apakah striker adalah pihak yang menyerang
            if ((isPlayerTurn && isStrikerPlayer) || (!isPlayerTurn && !isStrikerPlayer)) {
                if (isStrikerPlayer) {
                    engine.dealNexusDamage(false, 1, 'Impact');
                } else {
                    engine.dealNexusDamage(true, 1, 'Impact');
                }
            }
        }

        let damageToDefender = striker.stats.atk + bonusAtk;
        let damageToStriker = defender.stats.atk;

        // Cek Keyword GOTONG ROYONG (Bonus Attack dari jumlah kawan di arena saat duel)
        if (engine) {
            if (striker.keywords && striker.keywords.includes("Gotong Royong")) {
                const sBoard = engine.playerBoard.includes(striker) ? engine.playerBoard : engine.botBoard;
                damageToDefender += Math.max(0, sBoard.length - 1);
            }
            if (defender.keywords && defender.keywords.includes("Gotong Royong")) {
                const dBoard = engine.playerBoard.includes(defender) ? engine.playerBoard : engine.botBoard;
                damageToStriker += Math.max(0, dBoard.length - 1);
            }
        }

        // 1. Cek Keyword TOUGH (Mengurangi damage yang diterima sebanyak 1, HANYA jika unit punya Tough)
        if (defender.keywords && defender.keywords.includes("Tough")) {
            damageToDefender = Math.max(0, damageToDefender - 1);
        }
        if (striker.keywords && striker.keywords.includes("Tough")) {
            damageToStriker = Math.max(0, damageToStriker - 1);
        }

        // 2. Tentukan Tipe Serangan (Quick / Double Attack)
        const hasQuickAttack = striker.keywords && striker.keywords.includes("Quick Attack");
        const hasDoubleAttack = striker.keywords && striker.keywords.includes("Double Attack");

        let totalDamageDealtByStriker = 0;
        let defenderDiedFirst = false;

        // Helper eksekusi damage untuk mengatasi bug Double Attack + Overwhelm tumpang tindih
        const executeStrikerHit = (dmg) => {
            // Cek Keyword BARRIER (Defender)
            if (defender.keywords && defender.keywords.includes("Barrier") && dmg > 0) {
                defender.keywords = defender.keywords.filter(k => k !== "Barrier"); // Hancurkan barrier
                if (engine) VFXManager.showFloatingText(`card-${defender.uid || defender.id}`, 'BARRIER BROKEN!', '#bdc3c7');
                dmg = 0; // Serangan diserap
            }

            const oldHp = defender.stats.hp;
            defender.stats.hp -= dmg;
            if (engine && dmg > 0) VFXManager.showStatChange(defender.uid, 'hp', -dmg);
            totalDamageDealtByStriker += dmg;
            
            // Cek Overwhelm secara matematis akurat
            const isAttacker = engine && engine.pendingAttackers && engine.pendingAttackers.some(uid => uid == striker.uid);
            if (isAttacker && striker.keywords && striker.keywords.includes("Overwhelm")) {
                let excess = 0;
                if (oldHp > 0 && defender.stats.hp < 0) {
                    excess = Math.abs(defender.stats.hp); // Pertama kali bocor menembus blocker
                } else if (oldHp <= 0) {
                    excess = dmg; // Jika blocker sudah jadi bangkai, seluruh damage ini bocor
                }

                if (excess > 0) {
                    const isStrikerPlayer = engine.playerBoard.includes(striker);
                    engine.dealNexusDamage(!isStrikerPlayer, excess, 'Overwhelm');
                }
            }
        };

        // Helper eksekusi counter-attack (Defender -> Striker)
        const executeDefenderHit = (dmg) => {
            // Cek Keyword BARRIER (Striker)
            if (striker.keywords && striker.keywords.includes("Barrier") && dmg > 0) {
                striker.keywords = striker.keywords.filter(k => k !== "Barrier"); // Hancurkan barrier
                if (engine) VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, 'BARRIER BROKEN!', '#bdc3c7');
                dmg = 0; // Serangan diserap
            }

            striker.stats.hp -= dmg;
            if (engine && dmg > 0) VFXManager.showStatChange(striker.uid, 'hp', -dmg);
            
            // Logika LIFESTEAL untuk Defender saat counter-attack
            if (engine && defender.keywords && defender.keywords.includes("Lifesteal") && dmg > 0) {
                const isDefenderPlayer = engine.playerBoard.includes(defender);
                const targetNexusId = isDefenderPlayer ? 'player-nexus' : 'bot-nexus';
                VFXManager.animateLifesteal(defender.uid || defender.id, targetNexusId);
                
                if (isDefenderPlayer) {
                    engine.playerHP = Math.min(20, engine.playerHP + dmg);
                    if (engine) VFXManager.showFloatingText('player-nexus', `+${dmg} HP (LIFESTEAL)`, '#2ecc71');
                    VFXManager.flashScreenBlue();
                } else {
                    engine.botHP = Math.min(20, engine.botHP + dmg);
                    if (engine) VFXManager.showFloatingText('bot-nexus', `+${dmg} HP (LIFESTEAL)`, '#2ecc71');
                }
            }
        };

        // FASE 1: First Strike (Quick / Double)
        if (hasQuickAttack || hasDoubleAttack) {
            executeStrikerHit(damageToDefender);

            // Cek Kematian Defender
            if (defender.stats.hp <= 0) {
                defenderDiedFirst = true;
            }
        }

        // FASE 2: Regular Strike (Simultaneous)
        if (!defenderDiedFirst) {
            if (hasDoubleAttack) {
                if (engine) {
                    VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, `DOUBLE ATTACK!`, '#e74c3c');
                    VFXManager.animateDoubleAttackSlash(striker.uid || striker.id);
                }
                executeStrikerHit(damageToDefender);
            } else if (!hasQuickAttack) {
                // Normal Strike (No QA/DA)
                executeStrikerHit(damageToDefender);
            }

            // Defender hits Striker menggunakan Helper baru (Mendukung perlindungan Barrier pada penyerang)
            executeDefenderHit(damageToStriker);
        } else if (hasDoubleAttack) {
            // FASE 2 JIKA DEFENDER MATI DI FASE 1 (GHOST BLOCKER)
            if (striker.keywords && striker.keywords.includes("Overwhelm")) {
                if (engine) {
                    VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, `DOUBLE OVERWHELM!`, '#e74c3c');
                    VFXManager.animateDoubleAttackSlash(striker.uid || striker.id);
                }
                executeStrikerHit(damageToDefender);
            } else {
                if (engine) VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, `PUKULAN KOSONG`, '#bdc3c7');
            }
        }

        // LOGIKA KERIS TAMING SARI (SM-EQ-002)
        // Pemilik tidak bisa mati saat menyerang (HP min 1)
        if (striker.equipment && striker.equipment.id === 'SM-EQ-002') {
            if (striker.stats.hp <= 0) {
                striker.stats.hp = 1;
                VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, 'IMMORTAL!', '#f1c40f');
            }
        }

        // LOGIKA EPHEMERAL (Striker mati setelah menyerang)
        if (striker.keywords && striker.keywords.includes("Ephemeral")) {
            striker.stats.hp = 0;
            VFXManager.showFloatingText(`card-${striker.id}`, 'EPHEMERAL', '#7f8c8d');
        }

        // CEK LAST BREATH (Jika unit mati)
        if (engine) {
            if (striker.stats.hp <= 0) {
                const isPlayer = engine.playerBoard.includes(striker);
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(striker, engine, isPlayer);

                // BOT EMOTE: Jika Champion pemain mati sebagai penyerang
                if (isPlayer && striker.type === 'Champion') {
                    this.triggerBotTaunt();
                }
            }
            if (defender.stats.hp <= 0) {
                const isPlayer = engine.playerBoard.includes(defender);
                if (window.LastBreathSystem) window.LastBreathSystem.trigger(defender, engine, isPlayer);

                // BOT EMOTE: Jika Champion pemain mati sebagai blocker
                if (isPlayer && defender.type === 'Champion') {
                    this.triggerBotTaunt();
                }
            }
        }

        // LOGIKA TIMUN MAS (Attack Trigger - Blocked)
        if ((striker.id === 'JC-004' || striker.id === 'JC-004-LV2') && engine) {
            this.handleTimunMasAttack(striker, engine);
        }

        // LOGIKA GATOTKACA (Strike Level Up)
        // Gatotkaca Level Up jika dia berhasil memberikan damage (Strike) 2 kali
        if (striker.id === 'JC-001' && damageToDefender > 0) {
            striker.strikeCount = (striker.strikeCount || 0) + 1;
            if (striker.strikeCount >= 2) this.levelUpGatotkaca(striker);
        }
        if (defender.id === 'JC-001' && damageToStriker > 0) {
            defender.strikeCount = (defender.strikeCount || 0) + 1;
            if (defender.strikeCount >= 2) this.levelUpGatotkaca(defender);
        }

        // 3. Logika Kill (Fury & Level Up)
        // Case A: Striker membunuh Defender
        if (defender.stats.hp <= 0 && striker.stats.hp > 0) {
            if (striker.keywords.includes("Fury")) {
                striker.stats.atk += 1;
                striker.stats.hp += 1;
                VFXManager.showStatChange(striker.uid, 'atk', '+1');
                VFXManager.showStatChange(striker.uid, 'hp', '+1');
                VFXManager.showFloatingText(`card-${striker.id}`, 'FURY! +1|+1', '#c0392b');
            }
            // Sura Level Up Check
            if (striker.id === 'JT-001') {
                striker.killCount = (striker.killCount || 0) + 1;
                if (striker.killCount >= 2) this.levelUpSura(striker);
            }

            // LOGIKA SRIKANDI (JC-UNIT-002)
            if (striker.id === 'JC-UNIT-002' && engine) {
                this.handleSrikandiBuff(striker, engine);
            }

            // LOGIKA RELIC: PEDANG VAMPIR (Heal Nexus on Kill)
            if (striker.customRelics && striker.customRelics.includes('relic_vampiric') && engine) {
                if (engine.playerBoard.includes(striker)) {
                    engine.playerHP = Math.min(20, engine.playerHP + 2);
                    VFXManager.showFloatingText('player-nexus', '+2 HP (RELIC)', '#2ecc71');
                    VFXManager.flashScreenBlue();
                } else {
                    engine.botHP = Math.min(20, engine.botHP + 2);
                    VFXManager.showFloatingText('bot-nexus', '+2 HP (RELIC)', '#2ecc71');
                }
            }
        }

        // Case B: Defender membunuh Striker
        if (striker.stats.hp <= 0 && defender.stats.hp > 0) {
            if (defender.keywords.includes("Fury")) {
                defender.stats.atk += 1;
                defender.stats.hp += 1;
                VFXManager.showStatChange(defender.uid, 'atk', '+1');
                VFXManager.showStatChange(defender.uid, 'hp', '+1');
                VFXManager.showFloatingText(`card-${defender.id}`, 'FURY! +1|+1', '#c0392b');
            }
            // Sura Level Up Check
            if (defender.id === 'JT-001') {
                defender.killCount = (defender.killCount || 0) + 1;
                if (defender.killCount >= 2) this.levelUpSura(defender);
            }

            // LOGIKA SRIKANDI (JC-UNIT-002)
            if (defender.id === 'JC-UNIT-002' && engine) {
                this.handleSrikandiBuff(defender, engine);
            }

            // LOGIKA RELIC: PEDANG VAMPIR (Heal Nexus on Kill)
            if (defender.customRelics && defender.customRelics.includes('relic_vampiric') && engine) {
                if (engine.playerBoard.includes(defender)) {
                    engine.playerHP = Math.min(20, engine.playerHP + 2);
                    VFXManager.showFloatingText('player-nexus', '+2 HP (RELIC)', '#2ecc71');
                    VFXManager.flashScreenBlue();
                } else {
                    engine.botHP = Math.min(20, engine.botHP + 2);
                    VFXManager.showFloatingText('bot-nexus', '+2 HP (RELIC)', '#2ecc71');
                }
            }
        }

        // 4. Logika LIFESTEAL untuk Striker (Menerapkan Double Attack & Quick Attack)
        if (engine && striker.keywords && striker.keywords.includes("Lifesteal") && totalDamageDealtByStriker > 0) {
            const isStrikerPlayer = engine.playerBoard.includes(striker);
            const targetNexusId = isStrikerPlayer ? 'player-nexus' : 'bot-nexus';
            VFXManager.animateLifesteal(striker.uid || striker.id, targetNexusId);
            
            if (isStrikerPlayer) {
                engine.playerHP = Math.min(20, engine.playerHP + totalDamageDealtByStriker);
                VFXManager.showFloatingText('player-nexus', `+${totalDamageDealtByStriker} HP (LIFESTEAL)`, '#2ecc71');
                VFXManager.flashScreenBlue();
            } else {
                engine.botHP = Math.min(20, engine.botHP + totalDamageDealtByStriker);
                VFXManager.showFloatingText('bot-nexus', `+${totalDamageDealtByStriker} HP (LIFESTEAL)`, '#2ecc71');
            }
        }

        return { 
            strikerDead: striker.stats.hp <= 0, 
            defenderDead: defender.stats.hp <= 0 
        };
    },

    /**
     * Menangani Level Up Sura (JT-001 -> JT-001-LV2)
     */
    levelUpSura(unit) {
        const lv2Card = window.allCards.find(c => c.id === 'JT-001-LV2');
        if (lv2Card) {
            unit.id = lv2Card.id;
            unit.name = lv2Card.name;
            unit.stats.atk += 1; // Bonus stats transform
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2Card.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.id}`, 'LEVEL UP!', '#f1c40f');
        }
    },

    /**
     * Menangani Level Up Gatotkaca (JC-001 -> JC-001-LV2)
     */
    levelUpGatotkaca(unit) {
        const lv2Card = window.allCards.find(c => c.id === 'JC-001-LV2');
        if (lv2Card) {
            unit.id = lv2Card.id;
            unit.name = lv2Card.name;
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2Card.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.id}`, 'OTOT KAWAT!', '#3498db');
        }
    },

    levelUpCiungWanara(unit) {
        const lv2Card = window.allCards.find(c => c.id === 'JB-001-LV2');
        if (lv2Card) {
            unit.id = lv2Card.id;
            unit.name = lv2Card.name;
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2Card.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'LEVEL UP!', '#f1c40f');
        }
    },

    levelUpHangTuah(unit) {
        const lv2Card = window.allCards.find(c => c.id === 'SM-CH-004-LV2');
        if (lv2Card) {
            unit.id = lv2Card.id;
            unit.name = lv2Card.name;
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2Card.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'LEVEL UP!', '#f1c40f');
        }
    },

    levelUpSiPitung(unit) {
        const lv2Card = window.allCards.find(c => c.id === 'SM-CH-005-LV2');
        if (lv2Card) {
            unit.id = lv2Card.id;
            unit.name = lv2Card.name;
            unit.stats.atk += 1;
            unit.stats.hp += 1;
            unit.keywords = [...new Set([...(unit.keywords || []), ...(lv2Card.keywords || [])])];
            unit.isTransforming = true; // Trigger animasi
            VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'LEVEL UP!', '#f1c40f');
        }
    },

    /**
     * Menangani serangan unit (Resolusi Attack).
     * Menggabungkan Attack Triggers dan Damage Calculation (Nexus/Blocker).
     */
    resolveAttack(striker, engine, isAttackingPlayer, blocker = null) {
        return new Promise((resolve) => {
        // --- 1. ATTACK TRIGGERS (Efek saat menyerang) ---

        // LOGIKA MUNDINGLAYA LV2 (JB-006-LV2): Nexus Strike -> Reduce Cost
        if (striker.id === 'JB-006-LV2') {
            // Implementasi sederhana: Visual saja dulu karena butuh akses hand spesifik
            VFXManager.showFloatingText(`card-${striker.uid || striker.id}`, 'COST REDUCED!', '#3498db');
        }

        // LOGIKA SANGKURIANG LV2 (JB-003-LV2)
        if (striker.id === 'JB-003-LV2') {
            this.handleSangkuriangAttack(striker, engine);
        }

        // LOGIKA KLANA SEWANDANA (JT-003)
        // Saat menyerang: Stun musuh terlemah
        if (striker.id === 'JT-003' || striker.id === 'JT-003-LV2') {
            const enemyBoard = isAttackingPlayer ? engine.botBoard : engine.playerBoard;
            if (enemyBoard.length > 0) {
                // Cari musuh terlemah (Attack terendah)
                const target = enemyBoard.reduce((prev, curr) => (prev.stats.atk < curr.stats.atk) ? prev : curr);
                if (!target.isStunned) {
                    target.isStunned = true;
                    VFXManager.showFloatingText(`card-${target.uid || target.id}`, 'STUNNED!', '#f1c40f');
                }
            }
        }

        // LOGIKA ARJUNA (JC-005): Strike -> Create Panah Pasopati
        if (striker.id === 'JC-005' && engine) {
            this.handleArjunaStrike(striker, engine);
        }

        // LOGIKA CIUNG WANARA (JB-001)
        if (striker.id === 'JB-001') {
            striker.attackCount = (striker.attackCount || 0) + 1;
            if (striker.attackCount >= 2) this.levelUpCiungWanara(striker);
        }
        // LOGIKA CIUNG WANARA LV2 (JB-001-LV2): Summon Ayam
        if (striker.id === 'JB-001-LV2') {
            this.handleCiungWanaraAttack(striker, engine);
        }

        // LOGIKA KLANA SEWANDANA LV2 (JT-003-LV2): Summon Dhadak Merak
        if (striker.id === 'JT-003-LV2') {
            this.handleKlanaSewandanaAttack(striker, engine);
        }

        // LOGIKA GATOTKACA LV2 (JC-001-LV2): Give Tough to Board
        if (striker.id === 'JC-001-LV2') {
            const board = engine.playerBoard.includes(striker) ? engine.playerBoard : engine.botBoard;
            board.forEach(u => {
                if (!u.keywords) u.keywords = [];
                if (!u.keywords.includes("Tough")) u.keywords.push("Tough");
                VFXManager.showFloatingText(`card-${u.uid || u.id}`, 'TOUGH', '#3498db');
            });
        }

        // LOGIKA SI WURAGIL LV2 (JC-003-LV2): Buff Board based on count
        if (striker.id === 'JC-003-LV2') {
            const board = engine.playerBoard.includes(striker) ? engine.playerBoard : engine.botBoard;
            const buffAmount = board.length;
            board.forEach(u => {
                u.stats.atk += 1; // Deskripsi bilang +1|+0 per rekan, tapi +1 flat lebih balance
                VFXManager.showFloatingText(`card-${u.uid || u.id}`, `+1|+0`, '#2ecc71');
            });
        }

        // LOGIKA MALIN KUNDANG LV2 (SM-CH-001-LV2): Attack -> Transform Blocker
        if (striker.id === 'SM-CH-001-LV2' && blocker) {
            // Transform blocker jadi Batu
            const batuCard = window.allCards.find(c => c.id === 'SM-TOKEN-BATU');
            if (batuCard) {
                if (blocker.equipment && window.EquipmentSystem) window.EquipmentSystem.unequip(blocker);
                
                blocker.id = batuCard.id;
                blocker.name = batuCard.name;
                blocker.type = batuCard.type;
                blocker.stats = { ...batuCard.stats };
                blocker.keywords = [];
                blocker.subtype = "";

                VFXManager.showFloatingText(`card-${blocker.uid || blocker.id}`, 'JADI BATU!', '#7f8c8d');
            }
        }
        
        // LOGIKA TIMUN MAS (Attack Trigger - Direct Hit)
        if (striker.id === 'JC-004' || striker.id === 'JC-004-LV2') {
            this.handleTimunMasAttack(striker, engine);
        }

        // --- 2. RESOLUTION (Damage) ---
        
        if (blocker) {
            // Duel Unit vs Unit
            // Animasi Blocker menubruk Striker
            VFXManager.animateUnitClash(striker.uid, blocker.uid, () => {
                // Saat tubrukan terjadi, panggil efek visual tambahan
                VFXManager.showClashImpact(striker.uid, blocker.uid);
                this.strike(striker, blocker, engine);

                if (engine.notifyUpdate) engine.notifyUpdate();
                resolve();
            });
        } else {
            // Direct Nexus Hit
            const targetNexusId = isAttackingPlayer ? 'bot-nexus' : 'player-nexus';
            
            // Panggil Animasi Tubrukan
            VFXManager.animateNexusStrike(striker.uid, targetNexusId, () => {
                let dmg = striker.stats.atk;

                // Kuda Lumping Bonus (Nexus Hit specific calculation)
                if (striker.id === 'JB-UNIT-005') {
                    const attackerBoard = isAttackingPlayer ? engine.playerBoard : engine.botBoard;
                    if (attackerBoard.length > 1) {
                        dmg += 2;
                        VFXManager.showFloatingText(`card-${striker.id}`, 'TRANCE! +2 ATK', '#e67e22');
                    }
                }

                // Impact Keyword
                if (striker.keywords && striker.keywords.includes("Impact")) {
                    engine.dealNexusDamage(!isAttackingPlayer, 1, 'Impact');
                }

                // Apply Damage
                if (isAttackingPlayer) {
                    engine.dealNexusDamage(false, dmg, 'Attack');
                } else {
                    engine.dealNexusDamage(true, dmg, 'Attack');
                }
                
                // --- LIFESTEAL UNTUK DIRECT HIT (Menyerang langsung ke Nexus) ---
                if (striker.keywords && striker.keywords.includes("Lifesteal") && dmg > 0) {
                    const targetNexusId = isAttackingPlayer ? 'player-nexus' : 'bot-nexus';
                    VFXManager.animateLifesteal(striker.uid || striker.id, targetNexusId);
                    
                    if (isAttackingPlayer) {
                        engine.playerHP = Math.min(20, engine.playerHP + dmg);
                        VFXManager.showFloatingText('player-nexus', `+${dmg} HP (LIFESTEAL)`, '#2ecc71');
                        VFXManager.flashScreenBlue();
                    } else {
                        engine.botHP = Math.min(20, engine.botHP + dmg);
                        VFXManager.showFloatingText('bot-nexus', `+${dmg} HP (LIFESTEAL)`, '#2ecc71');
                    }
                }
                
                // Update UI & Cek Game Over setelah damage masuk
                if (engine.notifyUpdate) engine.notifyUpdate();
                if (engine.checkGameOver) engine.checkGameOver();
                resolve();
            });
        }

        // Update State
        if (isAttackingPlayer) engine.hasAttacked.player = true;
        else engine.hasAttacked.bot = true;
        });
    },

    /**
     * Logika Timun Mas: Ciptakan 1 Kantong Wasiat acak di tangan.
     */
    handleTimunMasAttack(striker, engine) {
        // 1. Pilih Kantong Wasiat Acak
        const kantongIds = ["JC-004-K1", "JC-004-K2", "JC-004-K3", "JC-004-K4"];
        const randomId = kantongIds[Math.floor(Math.random() * kantongIds.length)];
        const cardData = window.allCards.find(c => c.id === randomId);

        if (cardData) {
            // 2. Tentukan tangan siapa (Player atau Bot)
            const isPlayer = engine.playerBoard.includes(striker);
            const hand = isPlayer ? engine.playerHand : engine.botHand;
            const handId = isPlayer ? 'player-hand' : 'bot-hand';

            // 3. Masukkan ke tangan jika muat
            if (hand.length < 10) {
                const newCard = { ...cardData, uid: Date.now() + Math.random() };
                // Level 2 effect: Kantong Wasiat biayanya 0
                if (striker.id === 'JC-004-LV2') {
                    newCard.cost = 0;
                }
                hand.push(newCard);
                VFXManager.showFloatingText(handId, `+ ${newCard.name}`, '#2ecc71');
                console.log(`[TIMUN MAS] Mendapatkan ${newCard.name}`);
            } else {
                VFXManager.showFloatingText(handId, 'TANGAN PENUH', '#e74c3c');
            }
        }
    },

    /**
     * Logika Srikandi: Buff Arjuna di mana pun berada saat membunuh musuh.
     */
    handleSrikandiBuff(srikandi, engine) {
        // Cek pemilik Srikandi (Player atau Bot)
        const isPlayer = engine.playerBoard.includes(srikandi);
        
        // Kumpulan lokasi kartu (Deck, Hand, Board)
        const locations = [
            isPlayer ? engine.playerDeck : engine.botDeck,
            isPlayer ? engine.playerHand : engine.botHand,
            isPlayer ? engine.playerBoard : engine.botBoard
        ];

        let buffCount = 0;
        const targetIds = ['JC-005', 'JC-005-LV2']; // Arjuna Level 1 & 2

        locations.forEach(location => {
            location.forEach(card => {
                if (targetIds.includes(card.id)) {
                    card.stats.atk += 1;
                    card.stats.hp += 1;
                    buffCount++;

                    // Visual feedback jika Arjuna ada di board
                    if (location === (isPlayer ? engine.playerBoard : engine.botBoard)) {
                        VFXManager.showFloatingText(`card-${card.id}`, '+1|+1', '#2ecc71');
                    }
                }
            });
        });

        if (buffCount > 0) {
            VFXManager.showFloatingText(`card-${srikandi.id}`, 'UNTUK ARJUNA!', '#e91e63');
            console.log(`[SRIKANDI] Memberikan buff ke ${buffCount} Arjuna.`);
        }
    },

    /**
     * Logika Sangkuriang Level 2: Ciptakan Tangkuban Perahu saat menyerang.
     */
    handleSangkuriangAttack(striker, engine) {
        const isPlayer = engine.playerBoard.includes(striker);
        const board = isPlayer ? engine.playerBoard : engine.botBoard;

        // Cek slot board
        if (board.length < 6) {
            const landmarkData = window.allCards.find(c => c.id === 'JB-LAND-001');
            if (landmarkData) {
                const newLandmark = { ...landmarkData, uid: Date.now() + Math.random() };
                board.push(newLandmark);
                
                VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'TANGKUBAN PERAHU!', '#2ecc71');
                
                // Trigger efek "Play" agar langsung memberikan buff ke unit yang ada
                if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(newLandmark, engine, isPlayer);
            }
        }
    },

    /**
     * Logika Ciung Wanara LV2: Summon Ayam Aduan.
     */
    handleCiungWanaraAttack(striker, engine) {
        const isPlayer = engine.playerBoard.includes(striker);
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length < 6) {
            const ayam = window.allCards.find(c => c.id === 'JB-TOKEN-AYAM');
            if (ayam) {
                board.push({ ...ayam, uid: Date.now() + Math.random() });
                VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'KUKURUYUK!', '#e74c3c');
            }
        }
    },

    /**
     * Logika Klana Sewandana LV2: Summon Dhadak Merak.
     */
    handleKlanaSewandanaAttack(striker, engine) {
        const isPlayer = engine.playerBoard.includes(striker);
        const board = isPlayer ? engine.playerBoard : engine.botBoard;
        if (board.length < 6) {
            const merak = window.allCards.find(c => c.id === 'JT-TOKEN-MERAK');
            if (merak) {
                board.push({ ...merak, uid: Date.now() + Math.random() });
                VFXManager.showFloatingText(isPlayer ? 'player-nexus' : 'bot-nexus', 'REOG!', '#e74c3c');
            }
        }
        // Damage Stunned Enemies
        const enemyBoard = isPlayer ? engine.botBoard : engine.playerBoard;
        enemyBoard.forEach(u => {
            if (u.isStunned) {
                u.stats.hp -= 2;
                VFXManager.showFloatingText(`card-${u.uid || u.id}`, '-2 (STUN)', '#e74c3c');
            }
        });
    },

    /**
     * Logika Arjuna: Create Panah Pasopati.
     */
    handleArjunaStrike(striker, engine) {
        const isPlayer = engine.playerBoard.includes(striker);
        const hand = isPlayer ? engine.playerHand : engine.botHand;
        const panah = window.allCards.find(c => c.id === 'JC-SPELL-001');
        if (panah && hand.length < 10) {
            hand.push({ ...panah, uid: Date.now() + Math.random() });
            VFXManager.showFloatingText(isPlayer ? 'player-hand' : 'bot-hand', '+ PANAH', '#3498db');
        }
    }
};