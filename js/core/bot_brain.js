import { VFXManager } from '../ui/vfx_manager.js';
import { RULES } from '../data/constants.js';

/**
 * BotBrain: Otak dari Prabu AI.
 * Mengatur pengambilan keputusan kartu mana yang dimainkan dan serangan.
 */
export const BotBrain = {
    
    /**
     * Jalankan giliran AI
     * @param {Object} engine - Instance GameEngine
     */
    async executeTurn(engine) {
        console.log("%c[BOT] Giliran Prabu AI dimulai...", "color: #e74c3c");

        // 1. AI Berpikir sebentar (delay agar terasa manusiawi)
        await this.delay(1500);

        // 2. FASE PLAY: Coba mainkan kartu dari tangan
        this.playCards(engine);

        // 3. Jeda antar aksi
        await this.delay(1000);

        // 4. FASE ATTACK: Serang jika ada unit di papan
        const didAttack = await this.attackPhase(engine);

        console.log("%c[BOT] Giliran Prabu AI selesai.", "color: #e74c3c");
        
        // Kembalikan giliran ke pemain (Pass/Next Round)
        if (!didAttack) {
            engine.nextRound();
        }
    },

    /**
     * Logika AI memainkan kartu
     */
    playCards(engine) {
        const isAggressive = engine.playerHP < 10;
        if (isAggressive) console.log("%c[BOT] MODE AGRESIF AKTIF! (Target Nexus)", "color: #e74c3c; font-weight: bold;");

        // Sortir kartu: Elemen di index TERAKHIR akan diproses DULUAN (karena loop mundur).
        // Jadi, kartu prioritas tinggi harus memiliki nilai sort lebih BESAR (naik ke index akhir).
        engine.botHand.sort((a, b) => {
            if (isAggressive) {
                // 1. Prioritas Keyword Agresif (Overwhelm, Elusive, Fearsome, Double Attack)
                const aggroKeywords = ["Overwhelm", "Elusive", "Fearsome", "Double Attack", "Quick Attack"];
                const aAggro = (a.keywords || []).some(k => aggroKeywords.includes(k));
                const bAggro = (b.keywords || []).some(k => aggroKeywords.includes(k));

                if (aAggro && !bAggro) return 1; // A lebih prioritas -> A ke kanan
                if (!aAggro && bAggro) return -1;

                // 2. Prioritas Attack Tinggi
                const aAtk = a.stats ? a.stats.atk : 0;
                const bAtk = b.stats ? b.stats.atk : 0;
                if (aAtk !== bAtk) return aAtk - bAtk;
            }

            // Default: Prioritaskan kartu mahal (On Curve)
            // a.cost - b.cost => [1, 2, 3]. Loop dari belakang => 3 diproses duluan.
            return a.cost - b.cost;
        });

        for (let i = engine.botHand.length - 1; i >= 0; i--) {
            const card = engine.botHand[i];

            // LOGIKA HEMAT MANA (Early Game Strategy)
            // Jika ronde 1-2, Bot akan menyimpan mana jika tidak ada kartu Champion atau kartu yang pas (On Curve).
            // Kita hanya hemat jika Spell Mana belum penuh.
            if (engine.currentRound <= 2 && engine.botSpellMana < 3) {
                const isChampion = card.type === "Champion";
                const isOnCurve = card.cost === engine.botMana;

                if (!isChampion && !isOnCurve) {
                    console.log(`[BOT] Hemat Mana: Melewati ${card.name}`);
                    continue;
                }
            }

            // Cek Mana dan Slot Board (Unit butuh slot, Spell tidak)
            const isUnit = card.type === "Unit" || card.type === "Champion" || card.type === "Landmark";
            const isSpell = card.type === "Spell";

            // LOGIKA SMART SPELL: Cek apakah spell ini bagus untuk dimainkan sekarang
            if (isSpell && !this.shouldCastSpell(card, engine)) {
                continue;
            }

            // Hitung total mana yang tersedia (Spell bisa pakai Spell Mana)
            let availableMana = engine.botMana;
            if (isSpell) availableMana += engine.botSpellMana;

            // Cek Board Limit (Maksimal 6 Unit)
            if (isUnit && engine.botBoard.length >= RULES.MAX_BOARD_UNITS) continue;

            if (availableMana >= card.cost) {
                if (engine.spendMana(card.cost, isSpell, false)) {
                    // Ambil kartu dari tangan
                    const deployedCard = engine.botHand.splice(i, 1)[0];
                    
                    // Jika Unit, masuk ke Board
                    if (isUnit) {
                        engine.botBoard.push(deployedCard);
                    }

                    // Trigger Efek "Play" (seperti Gajah Mada)
                    if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(deployedCard, engine, false);

                    // Update Visual (Fungsi ini harus ada di main.js untuk render ulang board bot)
                    if (window.renderBotBoard) window.renderBotBoard(); 
                    
                    VFXManager.showFloatingText('bot-nexus', `Memanggil ${card.name}`, '#f1c40f');
                    
                    // Jika AI mengeluarkan kartu Champion, dia akan berbicara
                    if (card.subtype === "Champion") {
                        VFXManager.showFloatingText('bot-nexus', "INI JAGOANKU!", '#f1c40f');
                    }
                }
            }
        }
    },

    /**
     * Evaluasi cerdas apakah Bot harus memainkan Spell tertentu.
     * Mengembalikan true jika kondisi bagus, false jika rugi.
     */
    shouldCastSpell(card, engine) {
        const botBoard = engine.botBoard;
        const playerBoard = engine.playerBoard;

        // 1. SABUNG / SURA'S BITE (Mutual Strike)
        // Target: Strongest Ally vs Weakest Enemy (Sesuai logika PlayEffectSystem)
        if (card.id === 'JB-001-S' || card.id === 'JT-001-S') {
            if (botBoard.length === 0 || playerBoard.length === 0) return false;

            const myUnit = botBoard.reduce((p, c) => p.stats.atk > c.stats.atk ? p : c);
            const enemyUnit = playerBoard.reduce((p, c) => p.stats.hp < c.stats.hp ? p : c);

            const killsEnemy = myUnit.stats.atk >= enemyUnit.stats.hp;
            const survives = myUnit.stats.hp > enemyUnit.stats.atk;
            
            // Mainkan jika: Membunuh Musuh DAN (Bertahan Hidup ATAU Musuh itu Champion/Mahal)
            return (killsEnemy && survives) || (killsEnemy && (enemyUnit.type === 'Champion' || enemyUnit.cost > myUnit.cost));
        }

        // 2. HEAL (Lutung's Blessing)
        if (card.id === 'JB-002-S') {
            // Mainkan hanya jika ada unit yang terluka (HP < 4 sebagai ambang batas)
            return botBoard.some(u => u.stats.hp < 4);
        }

        // 3. AOE DAMAGE (Lembu's Eruption - 2 dmg to ALL)
        if (card.id === 'JT-004-S') {
            const botDeaths = botBoard.filter(u => u.stats.hp <= 2).length;
            const playerDeaths = playerBoard.filter(u => u.stats.hp <= 2).length;
            // Mainkan jika musuh mati lebih banyak, atau tidak ada teman yang mati
            return playerDeaths > botDeaths || (botDeaths === 0 && playerBoard.length > 0);
        }

        // 4. TRANSFORM / KILL (Removal Mahal)
        // Roro's Curse, Malin's Doom
        if (card.id === 'JC-002-S' || card.id === 'SM-CH-001-S') {
            if (playerBoard.length === 0) return false;
            // Target: Prioritaskan Champion, Lifesteal, atau Atk Terbesar
            const target = playerBoard.reduce((p, c) => {
                const pScore = (p.type === 'Champion' ? 10 : 0) + (p.keywords && p.keywords.includes('Lifesteal') ? 8 : 0) + p.stats.atk;
                const cScore = (c.type === 'Champion' ? 10 : 0) + (c.keywords && c.keywords.includes('Lifesteal') ? 8 : 0) + c.stats.atk;
                return pScore > cScore ? p : c;
            });
            // Mainkan jika target adalah ancaman besar
            return target.stats.atk >= 4 || target.type === 'Champion' || (target.keywords && target.keywords.includes("Lifesteal"));
        }

        // 5. BUFFS (Butuh unit di board)
        const buffSpells = [
            'JB-003-S', 'JB-004-S', 'JT-002-S', 'JT-005-S', 'JT-006-S', 
            'JC-001-S', 'JC-003-S', 'SM-CH-004-S', 'SM-CH-005-S',
            'JB-SPELL-001', 'JB-SPELL-004', 'JT-SPELL-GADA', 'SM-SPELL-002',
            'JC-SPELL-003', 'JC-SPELL-005'
        ];

        if (buffSpells.includes(card.id)) {
            if (botBoard.length === 0) return false;

            // LOGIKA CHALLENGER BUFF:
            // Jika punya Challenger, cek apakah buff ini membantu dia menang duel
            const challengers = botBoard.filter(u => u.keywords && u.keywords.includes("Challenger"));
            
            if (challengers.length > 0 && playerBoard.length > 0) {
                // Asumsi buff memberikan setidaknya +1|+1 atau utility yang setara
                const buffAtk = 2; 
                const buffHp = 1;

                for (let ch of challengers) {
                    // Cek apakah buff mengubah hasil duel melawan musuh manapun
                    const useful = playerBoard.some(e => {
                        const currentSurvive = ch.stats.hp > e.stats.atk;
                        const currentKill = ch.stats.atk >= e.stats.hp;
                        const buffedSurvive = (ch.stats.hp + buffHp) > e.stats.atk;
                        const buffedKill = (ch.stats.atk + buffAtk) >= e.stats.hp;
                        return (!currentSurvive && buffedSurvive) || (!currentKill && buffedKill);
                    });

                    if (useful) return true;
                }
            }

            return botBoard.length > 0;
        }

        // 6. DEBUFF / STUN (Butuh musuh di board)
        const debuffSpells = ['JB-005-S', 'JT-003-S', 'SM-CH-002-S'];
        if (debuffSpells.includes(card.id)) {
            return playerBoard.length > 0;
        }

        return true; // Default: Mainkan jika mana cukup
    },

    /**
     * Logika AI menyerang
     */
    async attackPhase(engine) {
        if (engine.botBoard.length === 0) return;

        // Cek apakah Bot boleh menyerang (Punya Token & Belum Serang)
        if (!engine.canAttack(false)) return;

        // Trigger efek Support sebelum serangan terjadi (asumsi urutan board adalah urutan serang)
        if (window.SupportSystem) window.SupportSystem.trigger(engine.botBoard, engine);

        const attackers = [];
        const forcedBlockers = [];

        engine.botBoard.forEach(unit => {
            if (unit.type === "Landmark") return; // Landmark tidak bisa menyerang
            
            let blocker = null;

            // LOGIKA CHALLENGER: Tarik musuh terlemah
            if (unit.keywords && unit.keywords.includes("Challenger")) {
                const enemies = engine.playerBoard.filter(e => e.type === "Unit" || e.type === "Champion");
                if (enemies.length > 0) {
                    // Cari target valid
                    const validTargets = enemies.filter(e => window.CombatSystem && window.CombatSystem.canChallenge(unit, e));
                    
                    if (validTargets.length > 0) {
                        // Prioritas: 1. Bisa dibunuh (HP <= ATK), 2. ATK Terkecil (Safe)
                        validTargets.sort((a, b) => {
                            const aDies = a.stats.hp <= unit.stats.atk;
                            const bDies = b.stats.hp <= unit.stats.atk;
                            if (aDies && !bDies) return -1;
                            if (!aDies && bDies) return 1;
                            return a.stats.atk - b.stats.atk;
                        });
                        
                        blocker = validTargets[0];
                        VFXManager.showFloatingText(`card-${unit.uid || unit.id}`, 'CHALLENGER!', '#e67e22');
                        
                        // PANGGIL EFEK RANTAI MELAYANG
                        VFXManager.animateChain(unit.uid, blocker.uid);
                        
                        forcedBlockers.push({ attackerUid: unit.uid, blockerUid: blocker.uid });
                    }
                }
            }

            // STAGE ATTACKER (Visual: Pindah ke Combat Zone)
            engine.pendingAttackers.push(unit.uid);
            attackers.push(unit);
        });
        
        // Beri jeda 0.6 detik agar pemain bisa melihat animasi rantai mengikat 
        // sebelum kartu-kartunya secara fisik ditarik ke tengah arena bertarung.
        if (forcedBlockers.length > 0) {
            await this.delay(600);
        }

        if (attackers.length > 0) {
            engine.combatBlockers = forcedBlockers; // Tampilkan musuh yang ditarik (Challenger)
            engine.notifyUpdate(); // Render bot units di combat zone
            
            // Tandai bot sudah menyerang
            engine.hasAttacked.bot = true;

            VFXManager.showFloatingText('bot-nexus', 'ATTACKING!', '#e74c3c');
            console.log("[BOT] Declaring attack. Waiting for player to block.");
            
            return true; // Serangan dideklarasikan, tunggu blok dari player
        }
        return false; // Tidak ada serangan
    },

    /**
     * Logika AI Bertahan (Blocking)
     * Dipanggil saat pemain melakukan Commit Attack.
     */
    async defendPhase(engine) {
        console.log("[BOT] Memilih Blocker...");
        VFXManager.showFloatingText('bot-nexus', 'DEFENDING...', '#bdc3c7');
        await this.delay(1000);

        const attackers = engine.pendingAttackers.map(uid => engine.playerBoard.find(u => u.uid == uid)).filter(u => u);
        const blockers = [];
        const availableBlockers = [...engine.botBoard]; // Salin array agar bisa dimanipulasi

        attackers.forEach(attacker => {
            // Cari blocker yang valid (Cek Elusive/Fearsome)
            const validBlockers = availableBlockers.filter(b => window.CombatSystem && window.CombatSystem.canBlock(attacker, b));
            
            if (validBlockers.length > 0) {
                // Strategi Blokir:
                // 1. Bunuh attacker & Selamat (Best)
                // 2. Bunuh attacker & Mati (Trade)
                // 3. Selamat (Chump block)
                // 4. Mati (Desperate block - hanya jika Nexus sekarat)
                
                validBlockers.sort((a, b) => {
                    const aSurvives = a.stats.hp > attacker.stats.atk;
                    const aKills = a.stats.atk >= attacker.stats.hp;
                    const bSurvives = b.stats.hp > attacker.stats.atk;
                    const bKills = b.stats.atk >= attacker.stats.hp;

                    if (aSurvives && aKills) return -1;
                    if (bSurvives && bKills) return 1;
                    if (aKills) return -1;
                    if (bKills) return 1;
                    return 0;
                });

                const bestBlocker = validBlockers[0];
                
                // Putuskan blokir jika trade bagus atau Nexus bahaya
                const isAttackerLifesteal = attacker.keywords && attacker.keywords.includes("Lifesteal");
                const goodTrade = (bestBlocker.stats.atk >= attacker.stats.hp) || (bestBlocker.stats.hp > attacker.stats.atk);
                
                // Bot AKAN mengorbankan unitnya (Chump block) demi menghentikan Lifesteal
                if (engine.botHP < 10 || goodTrade || isAttackerLifesteal) {
                    blockers.push({ attackerUid: attacker.uid, blockerUid: bestBlocker.uid });
                    // Hapus dari pool agar tidak memblokir 2 unit sekaligus
                    const idx = availableBlockers.indexOf(bestBlocker);
                    if (idx > -1) availableBlockers.splice(idx, 1);
                    
                    VFXManager.showFloatingText(`card-${bestBlocker.uid || bestBlocker.id}`, 'BLOCK!', '#f1c40f');
                }
            }
        });

        // MASUKKAN KARTU PERTAHANAN MUSUH KE COMBAT ZONE
        engine.combatBlockers = blockers;
        engine.notifyUpdate();
        
        if (blockers.length > 0) {
            VFXManager.showClashEffect();
        }

        await this.delay(1500); // Beri jeda agar pemain melihat blocker!

        // NEW: Coba gunakan Combat Trick (Spell) sebelum resolusi damage
        await this.tryCombatTricks(engine, blockers, attackers);

        // Kembalikan hasil blokir ke engine untuk resolusi combat
        await engine.resolveCombatPhase(blockers);
    },

    /**
     * Mencoba menggunakan Combat Trick (Spell) saat bertahan.
     * Bot akan mencari spell Buff atau Damage yang bisa mengubah hasil pertarungan.
     */
    async tryCombatTricks(engine, blockers, attackers) {
        // Filter kartu spell di tangan yang bisa dimainkan (Mana cukup)
        const spells = engine.botHand.filter(c => c.type === "Spell" && c.cost <= (engine.botMana + engine.botSpellMana));
        
        if (spells.length === 0) return;

        // Identifikasi unit Bot yang sedang bertarung (Blocker)
        const battlingBotUnits = blockers.map(b => engine.botBoard.find(u => u.uid === b.blockerUid)).filter(u => u);
        
        for (let spell of spells) {
            // Daftar Spell Buff yang dikenal (Hardcoded ID untuk contoh)
            const isBuff = ['JB-SPELL-001', 'SM-SPELL-002', 'SM-SPELL-004', 'JT-SPELL-GADA', 'JC-SPELL-003', 'JC-SPELL-005'].includes(spell.id);
            
            // Daftar Spell Damage/Removal yang dikenal
            const isDamage = ['SM-SPELL-003', 'JC-SPELL-001', 'JC-SPELL-002'].includes(spell.id);

            // Daftar Spell Recall (Penyelamat)
            const isRecall = ['JC-004-S', 'JB-SPELL-003'].includes(spell.id);

            if (isRecall) {
                for (let botUnit of battlingBotUnits) {
                    const blockerInfo = blockers.find(b => b.blockerUid === botUnit.uid);
                    const attacker = engine.playerBoard.find(u => u.uid === blockerInfo.attackerUid);
                    
                    if (attacker) {
                        const botDies = botUnit.stats.hp <= attacker.stats.atk;
                        
                        // Jika bot akan mati dan unit penting (Champion atau Cost > 3)
                        if (botDies && (botUnit.type === 'Champion' || botUnit.cost > 3)) {
                            console.log(`[BOT] Menggunakan Recall ${spell.name} untuk menyelamatkan ${botUnit.name}`);
                            if (engine.spendMana(spell.cost, true, false)) {
                                const idx = engine.botHand.indexOf(spell);
                                if (idx > -1) engine.botHand.splice(idx, 1);

                                if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(spell, engine, false, botUnit);
                                VFXManager.showFloatingText(`card-${botUnit.uid||botUnit.id}`, "SAVED!", "#3498db");
                                
                                if (window.PlayEffectSystem) window.PlayEffectSystem.resolveStack(engine);
                                await this.delay(1000);
                                return;
                            }
                        }
                    }
                }
            }

            if (isBuff) {
                // Coba buff blocker agar menang trade atau selamat
                for (let botUnit of battlingBotUnits) {
                    const blockerInfo = blockers.find(b => b.blockerUid === botUnit.uid);
                    const attacker = engine.playerBoard.find(u => u.uid === blockerInfo.attackerUid);
                    
                    if (attacker) {
                        const botDies = botUnit.stats.hp <= attacker.stats.atk;
                        
                        // Jika bot akan mati, coba selamatkan dengan Buff
                        if (botDies) {
                            console.log(`[BOT] Menggunakan Combat Trick ${spell.name} pada ${botUnit.name}`);
                            if (engine.spendMana(spell.cost, true, false)) {
                                const idx = engine.botHand.indexOf(spell);
                                if (idx > -1) engine.botHand.splice(idx, 1);

                                if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(spell, engine, false, botUnit);
                                VFXManager.showFloatingText(`card-${botUnit.uid||botUnit.id}`, "COMBAT TRICK!", "#f1c40f");
                                
                                // Auto-resolve stack untuk simulasi cepat (Bot dianggap "Fast Pass")
                                if (window.PlayEffectSystem) window.PlayEffectSystem.resolveStack(engine);
                                await this.delay(1000);
                                return; // Satu spell per fase cukup untuk sekarang
                            }
                        }
                    }
                }
            }
            
            if (isDamage) {
                // Coba bunuh attacker dengan spell damage
                for (let attacker of attackers) {
                    // Asumsi damage spell rata-rata 2 (seperti Panah Pasopati / Racun)
                    // Gunakan jika attacker HP <= 2
                    if (attacker.stats.hp <= 2) {
                         console.log(`[BOT] Menggunakan Combat Trick ${spell.name} pada ${attacker.name}`);
                         if (engine.spendMana(spell.cost, true, false)) {
                             const idx = engine.botHand.indexOf(spell);
                             if (idx > -1) engine.botHand.splice(idx, 1);
                             
                             if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(spell, engine, false, attacker);
                             VFXManager.showFloatingText(`card-${attacker.uid||attacker.id}`, "COMBAT TRICK!", "#e74c3c");
                             
                             if (window.PlayEffectSystem) window.PlayEffectSystem.resolveStack(engine);
                             await this.delay(1000);
                             return;
                         }
                    }
                }
            }
        }
    },

    /**
     * Merespon tumpukan mantra (Stack).
     * Dipanggil saat pemain memainkan mantra Fast/Slow.
     */
    async respondToStack(engine) {
        VFXManager.showFloatingText('bot-nexus', 'BERPIKIR...', '#bdc3c7');
        await this.delay(1500); // Jeda berpikir agar terasa natural

        // 1. Cek apakah ada kartu Counter (Denay) di tangan
        const denayIndex = engine.botHand.findIndex(c => c.id === 'JB-SPELL-005');
        
        // 2. Logika Counter
        if (denayIndex !== -1) {
            const denayCard = engine.botHand[denayIndex];
            const totalMana = engine.botMana + engine.botSpellMana;
            
            // Cek Mana & Target
            if (totalMana >= denayCard.cost) {
                const stackItem = engine.spellStack[engine.spellStack.length - 1];
                
                // Hanya counter jika spell itu milik pemain
                if (stackItem && stackItem.isPlayer) {
                    console.log("[BOT] Memainkan Denay!");
                    
                    // Mainkan Denay
                    engine.spendMana(denayCard.cost, true, false);
                    engine.botHand.splice(denayIndex, 1);
                    
                    // Trigger Efek (Denay akan menghapus spell teratas)
                    if (window.PlayEffectSystem) window.PlayEffectSystem.trigger(denayCard, engine, false);
                    return; 
                }
            }
        }

        // 3. Jika tidak ada respon -> Resolve Stack
        console.log("[BOT] Pass. Resolving stack.");
        if (window.PlayEffectSystem) window.PlayEffectSystem.resolveStack(engine);
    },

    /**
     * Helper untuk membuat jeda (delay)
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
};