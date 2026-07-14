import { VFXManager } from '../ui/vfx_manager.js';
// Pastikan tidak ada import ke main.js atau game_engine.js di sini

export const RogueMechanics = {
    runState: {
        active: false,
        deck: [],
        hp: 20,
        maxHp: 20,
        gold: 0,
        powers: [],
        map: [],
        activeRelics: [], // Daftar Relic yang dimiliki
        currentNodeIdx: 0, 
        isNodeCompleted: false,
        gameBoardHTML: null, // Template HTML untuk papan permainan
        story: null // Menyimpan data cerita yang dipilih
    },

    // --- ITEMS (Penguatan Kartu) ---
    items: [
        { name: "Batu Asah", desc: "+1|+0", apply: (c) => { if(c.stats) c.stats.atk += 1; } },
        { name: "Rompi Kulit", desc: "+0|+1", apply: (c) => { if(c.stats) c.stats.hp += 1; } },
        { name: "Sepatu Angin", desc: "Quick Attack", apply: (c) => { if(!c.keywords.includes("Quick Attack")) c.keywords.push("Quick Attack"); } },
        { name: "Jimat Mana", desc: "Cost -1", apply: (c) => { c.cost = Math.max(0, c.cost - 1); } },
        { name: "Perisai Gaib", desc: "SpellShield", apply: (c) => { if(!c.keywords.includes("SpellShield")) c.keywords.push("SpellShield"); } }
    ],

    // --- POWERS (Kekuatan Pasif) ---
    availablePowers: [
        { id: 'power_might', name: 'Kekuatan Leluhur', desc: 'Saat ronde mulai, berikan unit terkuatmu +1|+0.', rarity: 'Common' },
        { id: 'power_endurance', name: 'Ketahanan Batu', desc: 'Nexus memiliki +10 Max HP.', rarity: 'Common' },
        { id: 'power_sorcery', name: 'Aliran Mana', desc: 'Mulai permainan dengan 1 Spell Mana.', rarity: 'Rare' },
        { id: 'power_rally', name: 'Semangat Juang', desc: 'Saat kamu mendapatkan Token Serangan, berikan semua rekan +1|+0.', rarity: 'Epic' }
    ],

    // --- RELICS (Item Khusus Champion) ---
    relics: [
        { id: 'relic_challenger', name: 'Tombak Penantang', desc: 'Champion memulai dengan Challenger.', apply: (c) => { if(!c.keywords.includes("Challenger")) c.keywords.push("Challenger"); } },
        { id: 'relic_regen', name: 'Kalung Kehidupan', desc: 'Champion memulai dengan Regeneration.', apply: (c) => { if(!c.keywords.includes("Regeneration")) c.keywords.push("Regeneration"); } },
        { id: 'relic_stats', name: 'Sabuk Raksasa', desc: 'Champion mendapatkan +1|+1.', apply: (c) => { c.stats.atk += 1; c.stats.hp += 1; } },
        { 
            id: 'relic_vampiric', 
            name: 'Pedang Vampir', 
            desc: 'Saat aku membunuh musuh, sembuhkan Nexus 2 HP.', 
            minDifficulty: 2,
            apply: (c) => { 
                if(!c.customRelics) c.customRelics = []; 
                c.customRelics.push('relic_vampiric'); 
            } 
        },
        { 
            id: 'relic_mirror', 
            name: 'Cermin Ajaib', 
            desc: 'Saat aku dipanggil, panggil tiruan Ephemeral dariku.', 
            minDifficulty: 3,
            apply: (c) => { 
                if(!c.customRelics) c.customRelics = []; 
                c.customRelics.push('relic_mirror'); 
            } 
        }
    ],

    // --- SAVE & LOAD SYSTEM ---
    saveRun() {
        localStorage.setItem('loi_rogue_run', JSON.stringify(this.runState));
        console.log("[ROGUE] Progress saved.");
    },

    loadRun() {
        const saved = localStorage.getItem('loi_rogue_run');
        if (saved) {
            this.runState = JSON.parse(saved);
            // Migrasi dari map lurus (lama) ke bercabang (baru) agar save lama tidak rusak
            if (this.runState.map && this.runState.map.length > 0 && !Array.isArray(this.runState.map[0])) {
                this.runState.map = this.runState.map.map((node, i) => {
                    node.chosen = (i < this.runState.currentNodeIdx);
                    return [node];
                });
            }
            this.renderMap();
            return true;
        }
        return false;
    },

    hasSave() {
        return !!localStorage.getItem('loi_rogue_run');
    },

    clearSave() {
        localStorage.removeItem('loi_rogue_run');
    },

    advanceNode() {
        const container = document.getElementById('play-screen');
        
        // 1. Animasi Fade Out Manual
        if (container.firstElementChild) {
            container.firstElementChild.style.transition = "opacity 0.3s ease, transform 0.3s ease";
            container.firstElementChild.style.opacity = "0";
            container.firstElementChild.style.transform = "scale(0.95)";
        }

        // 2. Tunggu animasi selesai (300ms), baru pindah data & render ulang
        setTimeout(() => {
            this.runState.currentNodeIdx++;
            if (this.runState.currentNodeIdx >= this.runState.map.length) {
                alert("SELAMAT! PETUALANGAN SELESAI!");
                this.runState.active = false;
                this.clearSave();
                window.location.reload();
            } else {
                this.saveRun();
                this.renderMap(); // CSS Animation 'mapEnter' akan otomatis jalan di sini
            }
        }, 300);
    },

    /**
     * Memulai Petualangan Baru
     */
    startRun(starterDeck, storyData) {
        this.runState = {
            active: true,
            deck: JSON.parse(JSON.stringify(starterDeck)), // Deep copy
            hp: 20,
            maxHp: 20,
            gold: 100,
            freeRerolls: 0, // Melacak jumlah kocok ulang gratis
            powers: [],
            map: this.generateMap(storyData),
            activeRelics: [],
            currentNodeIdx: 0,
            isNodeCompleted: false,
            story: storyData // Simpan data cerita
        };

        // Mulai dengan memilih Relic untuk Champion
        this.showRelicSelection();
    },

    /**
     * Membuat Peta Petualangan (Linear dengan percabangan visual sederhana)
     */
    generateMap(storyData) {
        // Ambil nama boss dari story data untuk tema
        let bossName = 'MUSUH BEBUYUTAN';
        if (storyData && storyData.bosses && storyData.bosses.length > 0) {
            // Ambil boss terakhir dari daftar sebagai nama node
            const finalBossId = storyData.bosses[storyData.bosses.length - 1];
            const finalBossCard = window.allCards.find(c => c.id === finalBossId);
            if (finalBossCard) {
                bossName = finalBossCard.name.toUpperCase();
            }
        }

        return [
            [{ type: 'COMBAT', name: 'Pertarungan Awal', icon: '⚔️', difficulty: 1, intro_dialogue: storyData?.dialogues?.intro, outro_dialogue: storyData?.dialogues?.intro_win }],
            [{ type: 'EVENT', name: 'Misteri', icon: '❓' }],
            [{ type: 'DRAFT', name: 'Rekrut Pasukan', icon: '🎴' }],
            [
                { type: 'SHOP', name: 'Toko Kiri', icon: '🛒' },
                { type: 'HEAL', name: 'Mata Air', icon: '⛲' }
            ],
            [{ type: 'COMBAT', name: 'Musuh Kuat', icon: '☠️', difficulty: 2, intro_dialogue: storyData?.dialogues?.mid, outro_dialogue: storyData?.dialogues?.mid_win }],
            [{ type: 'BOSS', name: bossName, icon: '👹', difficulty: 3, intro_dialogue: storyData?.dialogues?.boss_meet, outro_dialogue: storyData?.dialogues?.boss_defeat }]
        ];
    },

    /**
     * Menampilkan UI Peta
     */
    renderMap() {
        const container = document.getElementById('play-screen');
        
        // 1. Simpan Template Game Board jika belum ada
        // (Hanya simpan jika kita melihat elemen Nexus, artinya ini adalah board asli/awal)
        if (!this.runState.gameBoardHTML && container.querySelector('#player-nexus')) {
            const clone = container.cloneNode(true);
            // Hapus overlay yang mungkin menempel
            const overlays = clone.querySelectorAll('#mode-selection-overlay, .rogue-map-container, .rogue-overlay');
            overlays.forEach(el => el.remove());
            this.runState.gameBoardHTML = clone.innerHTML;
        }

        container.innerHTML = ''; // Bersihkan layar play

        const mapContainer = document.createElement('div');
        mapContainer.className = 'rogue-map-container';
        
        // --- LOGIKA TAMPILAN RELIC ---
        let relicsHTML = '';
        if (this.runState.activeRelics && this.runState.activeRelics.length > 0) {
            relicsHTML = `<div class="rogue-relics" style="margin-top: 10px; display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">`;
            this.runState.activeRelics.forEach(relicId => {
                const r = this.relics.find(item => item.id === relicId);
                if (r) relicsHTML += `<div class="relic-icon" title="${r.name}: ${r.desc}" style="cursor: help; font-size: 1.5em; background: rgba(0,0,0,0.5); width: 40px; height: 40px; display: flex; justify-content: center; align-items: center; border-radius: 50%; border: 1px solid #f1c40f;">💍</div>`;
            });
            relicsHTML += `</div>`;
        }

        let html = `
            <div class="rogue-header">
                <div class="rogue-stats">
                    <span>❤️ ${this.runState.hp}/${this.runState.maxHp}</span>
                    <span>💰 ${this.runState.gold}</span>
                    <span onclick="window.RogueMechanics.showDeckOverlay()" style="cursor: pointer; text-decoration: underline;" title="Klik untuk melihat deck">🃏 ${this.runState.deck.length} Kartu</span>
                </div>
                ${relicsHTML}
                <h2>PETA PETUALANGAN</h2>
            </div>
            <div class="rogue-nodes">
        `;

        this.runState.map.forEach((stage, stageIdx) => {
            const isActive = stageIdx === this.runState.currentNodeIdx;
            const isPast = stageIdx < this.runState.currentNodeIdx;
            
            html += `<div class="map-stage">`;
            
            stage.forEach((node, nodeIdx) => {
                const isChosen = node.chosen;
                if (isPast && !isChosen) return; // Sembunyikan jalur yang tidak dipilih agar rapi

                const statusClass = isActive ? 'active' : (isPast ? 'completed' : 'locked');
                
                html += `
                    <div class="map-node ${statusClass}" onclick="window.RogueMechanics.handleNodeClick(${stageIdx}, ${nodeIdx})">
                        <div class="node-icon">${node.icon}</div>
                        <div class="node-name">${node.name}</div>
                        ${isActive ? '<div class="node-indicator">PILIH JALUR</div>' : ''}
                    </div>
                `;
            });
            html += `</div>`;

            // Logika Menggambar Garis/Cabang Path (SVG)
            if (stageIdx < this.runState.map.length - 1) {
                const nextStage = this.runState.map[stageIdx + 1];
                const currentVisible = isPast ? 1 : stage.length;
                const isNextPast = (stageIdx + 1) < this.runState.currentNodeIdx;
                const nextVisible = isNextPast ? 1 : nextStage.length;

                if (currentVisible === 1 && nextVisible === 2) {
                    html += `<svg width="200" height="40" style="margin: 5px 0;"><path d="M 100 0 L 40 40 M 100 0 L 160 40" stroke="#555" stroke-width="4" fill="none"/></svg>`;
                } else if (currentVisible === 2 && nextVisible === 1) {
                    html += `<svg width="200" height="40" style="margin: 5px 0;"><path d="M 40 0 L 100 40 M 160 0 L 100 40" stroke="#555" stroke-width="4" fill="none"/></svg>`;
                } else if (currentVisible === 2 && nextVisible === 2) {
                    html += `<svg width="200" height="40" style="margin: 5px 0;"><path d="M 40 0 L 40 40 M 160 0 L 160 40" stroke="#555" stroke-width="4" fill="none"/></svg>`;
                } else {
                    html += '<div class="map-path"></div>';
                }
            }
        });

        html += `</div>`;
        mapContainer.innerHTML = html;
        container.appendChild(mapContainer);
    },

    handleNodeClick(stageIdx, nodeIdx) {
        if (stageIdx !== this.runState.currentNodeIdx) return;
        
        const node = this.runState.map[stageIdx][nodeIdx];
        
        // Tandai sebagai jalur yang dipilih
        this.runState.map[stageIdx].forEach(n => n.chosen = false);
        node.chosen = true;
        
        if (node.type === 'COMBAT' || node.type === 'BOSS') {
            this.startCombat(node);
        } else if (node.type === 'DRAFT') {
            this.startDraft();
        } else if (node.type === 'SHOP') {
            this.visitShop();
        } else if (node.type === 'HEAL') {
            this.visitHealer();
        } else if (node.type === 'EVENT') {
            this.triggerRandomEvent();
        }
    },

    /**
     * Memulai Pertarungan
     */
    startCombat(node) {
        let enemyDeck = [];
        const deckSize = 20 + (node.difficulty * 5);

        // --- LOGIKA BARU: Buat deck musuh berdasarkan tipe node ---
        if (node.type === 'BOSS' && this.runState.story) {
            const story = this.runState.story;
            console.log(`[ROGUE] Generating Boss Deck based on story: ${story.name}`);
            
            // 1. Tambahkan semua kartu boss yang ditentukan
            story.bosses.forEach(bossId => {
                const cardData = window.allCards.find(c => c.id === bossId);
                if (cardData) {
                    // Tambahkan 2-3 kopi untuk konsistensi
                    enemyDeck.push({...cardData});
                    enemyDeck.push({...cardData});
                    if (cardData.type === 'Champion') enemyDeck.push({...cardData});
                }
            });

            // 2. Isi sisa deck dengan kartu dari region yang sama
            const bossRegion = story.region;
            const regionCards = window.allCards.filter(c => c.faction === bossRegion && !story.bosses.includes(c.id));
            
            while (enemyDeck.length < deckSize && regionCards.length > 0) {
                const randomCard = regionCards[Math.floor(Math.random() * regionCards.length)];
                enemyDeck.push({...randomCard});
            }
        } else {
            // --- LOGIKA LAMA: Deck acak untuk pertarungan biasa ---
            for(let i=0; i<deckSize; i++) {
                enemyDeck.push(window.allCards[Math.floor(Math.random() * window.allCards.length)]);
            }
        }

        // 1. Restore Game Board HTML
        if (this.runState.gameBoardHTML) {
            document.getElementById('play-screen').innerHTML = this.runState.gameBoardHTML;
            
            // PENTING: Re-bind event listener tombol PASS karena hilang saat restore innerHTML
            const btnPass = document.getElementById('btn-pass');
            if (btnPass && window.engine) {
                btnPass.onclick = () => {
                    window.engine.nextRound();
                };
            }

            // PENTING: Re-bind Drag & Drop listeners karena hilang saat restore innerHTML
            if (window.gameNav && window.gameNav.attachDragDropListeners) {
                window.gameNav.attachDragDropListeners();
            }
        }

        // Setup Game Engine
        if (window.engine) {
            // Override endGame callback
            window.engine.onGameEnd = (playerWins) => {
                this.resolveCombat(playerWins);
            };
            
            // Set HP Nexus sesuai run state
            window.engine.startGame(this.runState.deck, enemyDeck);
            window.engine.playerHP = this.runState.hp;
            window.engine.maxPlayerHP = this.runState.maxHp; // Custom prop
            
            // Terapkan Relic ke Champion di Deck Engine
            if (this.runState.activeRelics && this.runState.activeRelics.length > 0) {
                window.engine.playerDeck.forEach(card => {
                    if (card.type === 'Champion') {
                        this.runState.activeRelics.forEach(relicId => {
                            // Cari relic asli berdasarkan ID untuk mendapatkan fungsi apply
                            const relicObj = this.relics.find(r => r.id === relicId);
                            if (relicObj && relicObj.apply) relicObj.apply(card);
                        });
                    }
                });
            }

            // DIALOGUE CONFIGURATION
            const dialogue = node.intro_dialogue;
            const speakerName = node.type === 'BOSS' ? (node.name || "BOSS") : "MUSUH";

            if (node.type === 'BOSS') {
                window.engine.botHP = node.hp || 40;
                
                // Cari avatar boss
                let avatarSrc = null;
                const finalBossId = this.runState.story.bosses[this.runState.story.bosses.length - 1];
                const bossCardData = window.allCards.find(c => c.id === finalBossId);
                if (bossCardData) {
                    avatarSrc = bossCardData.img ? `assets/images/cards/${bossCardData.img}` : `assets/images/cards/${bossCardData.id}.jpeg`;
                }

                if (dialogue && window.DialogueManager) setTimeout(() => window.DialogueManager.show(speakerName, dialogue, avatarSrc), 500);
                else VFXManager.showFloatingText('bot-nexus', 'BOSS FIGHT!', '#c0392b');

                setTimeout(() => VFXManager.toggleBossAura('bot-nexus', true), 200);
            } else {
                // Dialog Musuh Biasa
                if (dialogue && window.DialogueManager) {
                    setTimeout(() => window.DialogueManager.show(this.runState.story?.name || "Pahlawan", dialogue), 500);
                }

                window.engine.activeBossPower = null;
                setTimeout(() => VFXManager.toggleBossAura('bot-nexus', false), 200);
            }
            
            // Terapkan Powers (Logic sederhana)
            if (this.runState.powers.some(p => p.id === 'power_endurance')) {
                window.engine.playerHP += 10;
                window.engine.maxPlayerHP += 10;
            }
            if (this.runState.powers.some(p => p.id === 'power_sorcery')) {
                window.engine.spellMana = 1;
            }

            // Sembunyikan Map, Tampilkan Game
            // (Sudah otomatis karena startGame merender board)
        }
    },

    resolveCombat(playerWins) {
        if (playerWins) {
            // Update HP (simpan sisa HP)
            this.runState.hp = window.engine.playerHP;
            this.runState.gold += 50;
            
            VFXManager.showRewardPopup("MENANG!", "🏆");
            
            // Ambil node aktif yang baru saja dimainkan
            const currentNode = this.runState.map[this.runState.currentNodeIdx].find(n => n.chosen);
            const outro = currentNode.outro_dialogue;
            
            // Helper fungsi setelah dialog selesai
            const finishEncounter = () => {
                if (currentNode.type === 'BOSS') {
                    setTimeout(() => {
                        this.showRelicReward(currentNode.difficulty || 1, () => this.advanceNode());
                    }, 500);
                } else {
                    this.advanceNode();
                }
            };

            // Jika ada dialog outro, tampilkan dulu sebelum maju
            if (outro && window.DialogueManager) {
                setTimeout(() => {
                    window.DialogueManager.show(this.runState.story?.name || "Pahlawan", outro);
                    // Tunggu pemain membaca dialog sebelum pindah layar (asumsi 4 detik minimal atau nunggu event click di layar)
                    setTimeout(finishEncounter, 4000); 
                }, 1000);
            } else {
                setTimeout(finishEncounter, 1500);
            }
        } else {
            alert("GAME OVER! Petualangan berakhir.");
            this.runState.active = false;
            this.clearSave(); // Hapus save jika kalah
            window.location.reload();
        }
    },

    /**
     * Sistem Draft: Pilih 1 dari 3 kartu, dapat 2 kopi + Item
     */
    startDraft() {
        const choices = [];
        for(let i=0; i<3; i++) {
            // Pilih kartu acak
            const baseCard = window.allCards[Math.floor(Math.random() * window.allCards.length)];
            // Clone kartu
            const card = JSON.parse(JSON.stringify(baseCard));
            
            // Tambahkan Item Acak (50% chance)
            if (Math.random() > 0.5) {
                const item = this.items[Math.floor(Math.random() * this.items.length)];
                item.apply(card);
                card.itemName = item.name; // Penanda visual
                card.description = `<b>[${item.name}]</b> ${card.description}`;
            }
            choices.push(card);
        }

        // Opsi untuk Reroll
        const hasFreeReroll = (this.runState.freeRerolls || 0) > 0;
        const rerollOptions = {
            cost: 25,
            free: hasFreeReroll,
            onReroll: () => {
                if (hasFreeReroll) this.runState.freeRerolls--; // Kurangi kupon jika dipakai
                this.startDraft();
            }
        };

        this.showSelectionOverlay(
            "PILIH KARTU TAMBAHAN", 
            choices, 
            (selectedCard) => {
                // Tambahkan 2 kopi ke deck
                const c1 = { ...selectedCard, uid: Date.now() };
                const c2 = { ...selectedCard, uid: Date.now() + 1 };
                this.runState.deck.push(c1, c2);
                
                VFXManager.showFloatingText('play-screen', '+2 KARTU', '#2ecc71');
                this.advanceNode(); // Save & Lanjut
            },
            rerollOptions // Kirim opsi reroll ke UI
        );
    },
    /**
     * Tempat Penyembuhan (Rest Site / Healer)
     */
    visitHealer() {
        const healAmount = Math.floor(this.runState.maxHp * 0.4); // Heal 40% dari Max HP
        
        const choice = confirm(
            "Mata Air Suci\n\n" +
            `Beristirahat di sini akan memulihkan ${healAmount} HP Anda.\n` +
            `HP saat ini: ${this.runState.hp}/${this.runState.maxHp}\n\n` +
            "Apakah Anda ingin beristirahat?"
        );

        if (choice) {
            this.runState.hp = Math.min(this.runState.maxHp, this.runState.hp + healAmount);
            VFXManager.showFloatingText('play-screen', `+${healAmount} HP`, '#2ecc71');
        }
        this.advanceNode();
    },

    /**
     * Shop Node
     */
    visitShop() {
        this.generateAndShowShop();
    },

    generateAndShowShop() {
        // Generate kartu acak untuk dijual
        const shopCards = [];
        for(let i=0; i<3; i++) {
            const baseCard = window.allCards[Math.floor(Math.random() * window.allCards.length)];
            const card = JSON.parse(JSON.stringify(baseCard));
            
            // Peluang 30% kartu di toko sudah dilengkapi Item penguat
            if (Math.random() > 0.7) {
                const item = this.items[Math.floor(Math.random() * this.items.length)];
                item.apply(card);
                card.itemName = item.name;
                card.description = `<b>[${item.name}]</b> ${card.description}`;
                card.price = 75; // Kartu dengan item lebih mahal
            } else {
                card.price = 50; // Kartu biasa
            }
            
            shopCards.push(card);
        }
        this.showShopOverlay(shopCards);
    },

    showShopOverlay(shopCards) {
        const overlay = document.createElement('div');
        overlay.className = 'rogue-overlay';
        overlay.id = 'shop-overlay';

        const updateShopUI = () => {
            const goldDisplay = overlay.querySelector('#shop-gold-display');
            if (goldDisplay) goldDisplay.innerText = `Emas: ${this.runState.gold} 💰`;
        };

        const hasFreeReroll = (this.runState.freeRerolls || 0) > 0;
        const rerollCost = 25;
        const costText = hasFreeReroll ? "GRATIS" : `${rerollCost} 💰`;

        overlay.innerHTML = `
            <div class="rogue-selection-box" style="max-width: 900px; background: rgba(10, 10, 12, 0.95); padding: 30px; border: 2px solid var(--gold); border-radius: 10px;">
                <h1 style="color: var(--gold); margin-bottom: 10px; text-shadow: 0 0 15px rgba(200,170,110,0.5);">🛒 TOKO AJAIB</h1>
                <h3 id="shop-gold-display" style="color: #f1c40f; margin-top: 0; margin-bottom: 30px;">Emas: ${this.runState.gold} 💰</h3>
                
                <div style="display: flex; justify-content: center; gap: 20px; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #333;">
                    <button id="btn-shop-heal" class="btn-main" style="width: auto; background: linear-gradient(135deg, #2ecc71, #27ae60); box-shadow: 0 5px 15px rgba(46,204,113,0.3);">💖 Pulihkan 10 HP (50 💰)</button>
                    <button id="btn-shop-remove" class="btn-main" style="width: auto; background: linear-gradient(135deg, #e74c3c, #c0392b); box-shadow: 0 5px 15px rgba(231,76,60,0.3);">🗑️ Hapus 1 Kartu (75 💰)</button>
                </div>

                <div class="rogue-options" style="margin-top: 20px; margin-bottom: 40px;">
                    ${shopCards.map((card, idx) => `
                        <div class="rogue-option-card shop-card" data-idx="${idx}" style="position: relative; ${card.purchased ? 'opacity: 0.3; pointer-events: none;' : ''}">
                            ${window.createCardHTML(card)}
                            ${card.purchased ? '<div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-15deg); background: #c0392b; color: white; padding: 10px 20px; font-weight: bold; border: 3px solid white; z-index: 20; font-size: 1.5em; box-shadow: 0 5px 15px rgba(0,0,0,0.5);">TERJUAL</div>' : `<div style="position: absolute; bottom: -15px; left: 50%; transform: translateX(-50%); background: #111; color: #f1c40f; padding: 5px 20px; border-radius: 20px; font-weight: bold; border: 2px solid var(--gold); z-index: 10; font-size: 1.2em; box-shadow: 0 5px 10px rgba(0,0,0,0.8);">${card.price} 💰</div>`}
                        </div>
                    `).join('')}
                </div>

                <div style="display: flex; justify-content: center; gap: 20px;">
                    <button id="btn-shop-reroll" class="btn-main" style="width: 250px; background: linear-gradient(135deg, #9b59b6, #8e44ad); box-shadow: 0 5px 15px rgba(155,89,182,0.4);">🔄 KOCOK ULANG (${costText})</button>
                    <button id="btn-shop-leave" class="btn-main" style="width: 250px; background: #555;">🚪 TINGGALKAN TOKO</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        // Event: Heal
        overlay.querySelector('#btn-shop-heal').onclick = () => {
            if (this.runState.gold >= 50) {
                if (this.runState.hp >= this.runState.maxHp) return alert("HP Anda sudah penuh!");
                this.runState.gold -= 50;
                this.runState.hp = Math.min(this.runState.maxHp, this.runState.hp + 10);
                VFXManager.showFloatingText('play-screen', '+10 HP', '#2ecc71');
                updateShopUI();
                this.saveRun();
            } else { VFXManager.showFloatingText('play-screen', 'EMAS TIDAK CUKUP', '#e74c3c'); }
        };

        // Event: Remove
        overlay.querySelector('#btn-shop-remove').onclick = () => {
            if (this.runState.gold >= 75) {
                overlay.style.display = 'none'; // Sembunyikan sementara
                this.showSelectionOverlay("PILIH KARTU UNTUK DIHAPUS", this.runState.deck, (cardToRemove) => {
                    const index = this.runState.deck.findIndex(c => c.uid === cardToRemove.uid);
                    if (index !== -1) {
                        this.runState.deck.splice(index, 1);
                        this.runState.gold -= 75;
                        VFXManager.showFloatingText('play-screen', 'KARTU DIHAPUS', '#e74c3c');
                        updateShopUI();
                        this.saveRun();
                    }
                    overlay.style.display = 'flex'; // Munculkan kembali
                });
            } else { VFXManager.showFloatingText('play-screen', 'EMAS TIDAK CUKUP', '#e74c3c'); }
        };

        // Event: Buy Cards
        overlay.querySelectorAll('.shop-card').forEach(el => {
            el.onclick = () => {
                const idx = el.dataset.idx;
                const card = shopCards[idx];
                if (card.purchased) return;

                if (this.runState.gold >= card.price) {
                    this.runState.gold -= card.price;
                    card.purchased = true; 
                    
                    const newCard = { ...card, uid: Date.now() + Math.random() };
                    delete newCard.price; delete newCard.purchased;
                    
                    this.runState.deck.push(newCard);
                    VFXManager.showFloatingText('play-screen', '+1 KARTU', '#3498db');
                    updateShopUI();
                    this.saveRun();
                    
                    el.style.opacity = '0.3'; el.style.pointerEvents = 'none';
                    el.innerHTML += '<div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-15deg); background: #c0392b; color: white; padding: 10px 20px; font-weight: bold; border: 3px solid white; z-index: 20; font-size: 1.5em; box-shadow: 0 5px 15px rgba(0,0,0,0.5);">TERJUAL</div>';
                } else { VFXManager.showFloatingText('play-screen', 'EMAS TIDAK CUKUP', '#e74c3c'); }
            };
        });

        // Event: Reroll
        overlay.querySelector('#btn-shop-reroll').onclick = () => {
            if (hasFreeReroll || this.runState.gold >= rerollCost) {
                if (!hasFreeReroll) {
                    this.runState.gold -= rerollCost;
                    VFXManager.showFloatingText('play-screen', `-${rerollCost} GOLD`, '#f1c40f');
                } else {
                    this.runState.freeRerolls--;
                    VFXManager.showFloatingText('play-screen', 'REROLL GRATIS!', '#2ecc71');
                }
                this.saveRun(); // Simpan state agar pemain tidak bisa curang (refresh browser)
                overlay.remove();
                this.generateAndShowShop(); // Render ulang toko
            } else { VFXManager.showFloatingText('play-screen', 'EMAS TIDAK CUKUP', '#e74c3c'); }
        };

        // Event: Leave
        overlay.querySelector('#btn-shop-leave').onclick = () => {
            overlay.remove();
            this.advanceNode();
        };
    },

    /**
     * Memicu Event Acak (Node Tanda Tanya)
     */
    triggerRandomEvent() {
        const self = this; // Mengamankan konteks 'this' agar tidak bocor
        
        try {
            const events = [
                { 
                    name: "Harta Karun Tersembunyi", 
                    desc: "Kamu menemukan peti emas tua. (+50 Gold)", 
                    effect: () => { 
                        self.runState.gold += 50; 
                        VFXManager.showFloatingText('play-screen', '+50 GOLD', '#f1c40f');
                    } 
                },
                { 
                    name: "Jebakan Hutan", 
                    desc: "Kamu terperosok ke dalam lubang! (-5 HP)", 
                    effect: () => { 
                        self.runState.hp = Math.max(1, self.runState.hp - 5); 
                        VFXManager.showFloatingText('play-screen', '-5 HP', '#e74c3c');
                    } 
                },
                { 
                    name: "Mata Air Suci", 
                    desc: "Air ini menyegarkan tubuh dan jiwamu. (+5 HP)", 
                    effect: () => { 
                        self.runState.hp = Math.min(self.runState.maxHp, self.runState.hp + 5); 
                        VFXManager.showFloatingText('play-screen', '+5 HP', '#2ecc71');
                    } 
                },
                {
                    name: "Jimat Keberuntungan",
                    desc: "Di tumpukan daun kering, kamu menemukan sebuah jimat kecil yang bersinar. Kamu mendapatkan 1x Kocok Ulang (Reroll) GRATIS untuk merekrut pasukan nanti!",
                    effect: () => {
                        self.runState.freeRerolls = (self.runState.freeRerolls || 0) + 1;
                        VFXManager.showFloatingText('play-screen', '+1 FREE REROLL', '#8e44ad');
                    }
                },
                {
                    name: "Pedagang Keliling",
                    desc: "Seorang pedagang menawarkan 3 kartu. Pilih satu untuk ditambahkan ke deck.",
                    isAsync: true,
                    effect: (done) => {
                        const choices = [];
                        
                        // PENTING: Filter kartu agar Token (Batu/Ular) atau Champion Lv 2 tidak masuk ke pilihan!
                        const validCards = window.allCards.filter(c => c && !c.id.includes('-LV2') && !c.id.includes('TOKEN') && !c.id.endsWith('-T') && !c.id.endsWith('-S'));
                        
                        for(let i=0; i<3; i++) {
                            const baseCard = validCards[Math.floor(Math.random() * validCards.length)];
                            choices.push(JSON.parse(JSON.stringify(baseCard)));
                        }
                        
                        self.showSelectionOverlay("PILIH KARTU HADIAH", choices, (selectedCard) => {
                            selectedCard.uid = Date.now() + Math.random(); // Pastikan ID 100% Unik
                            self.runState.deck.push(selectedCard);
                            VFXManager.showFloatingText('play-screen', '+1 KARTU', '#3498db');
                            done();
                        });
                    }
                }
            ];

            const event = events[Math.floor(Math.random() * events.length)];
            
            self.showEventOverlay(event, () => {
                const onComplete = () => {
                    self.advanceNode();
                };

                try {
                    if (event.isAsync) {
                        event.effect(onComplete);
                    } else {
                        event.effect();
                        onComplete();
                    }
                } catch(err) {
                    console.error("Terjadi error pada efek event, memaksakan lanjut ke node berikutnya:", err);
                    self.advanceNode(); // Failsafe agar game tidak mati
                }
            });
        } catch(err) {
            console.error("Gagal meluncurkan Random Event:", err);
            self.advanceNode(); // Failsafe tingkat tinggi
        }
    },

    /**
     * Menampilkan Overlay Event Acak (Pengganti Alert)
     */
    showEventOverlay(event, onAcknowledge) {
        const overlay = document.createElement('div');
        overlay.className = 'rogue-overlay';
        
        overlay.innerHTML = `
            <div class="rogue-selection-box" style="max-width: 600px; padding: 40px; background: linear-gradient(135deg, #1e2328, #0a0a0c); border: 2px solid var(--gold); border-radius: 10px; text-align: center;">
                <div style="font-size: 60px; margin-bottom: 20px; filter: drop-shadow(0 0 10px #f1c40f);">❓</div>
                <h1 style="color: var(--gold); margin-bottom: 20px; text-transform: uppercase;">${event.name}</h1>
                <p style="color: #bdc3c7; font-size: 1.2em; line-height: 1.5; margin-bottom: 40px;">
                    ${event.desc}
                </p>
                <button id="btn-ack-event" class="btn-main" style="width: 200px; font-size: 1.2em;">LANJUTKAN</button>
            </div>
        `;
        
        document.body.appendChild(overlay);

        overlay.querySelector('#btn-ack-event').onclick = () => {
            overlay.remove();
            if (onAcknowledge) onAcknowledge();
        };
    },

    /**
     * Menampilkan Overlay Deck
     */
    showDeckOverlay() {
        const overlay = document.createElement('div');
        overlay.className = 'rogue-overlay';
        overlay.innerHTML = `
            <div class="rogue-selection-box" style="max-width: 90vw; max-height: 90vh; overflow-y: auto;">
                <h2 style="color: var(--gold); margin-bottom: 20px;">DECK SAAT INI (${this.runState.deck.length} Kartu)</h2>
                <div class="rogue-options" style="justify-content: center; flex-wrap: wrap;">
                    ${this.runState.deck.map(c => `<div class="rogue-option-card" style="transform: scale(0.8); margin: -20px -10px; cursor: default;">${window.createCardHTML(c)}</div>`).join('')}
                </div>
                <button class="btn-main" style="margin-top: 30px; width: 250px;" onclick="this.closest('.rogue-overlay').remove()">TUTUP</button>
            </div>
        `;
        document.body.appendChild(overlay);
    },

    /**
     * UI Helper: Overlay Pemilihan (Power/Kartu)
     */
    showSelectionOverlay(title, options, onSelect, rerollOptions = null) {
        const overlay = document.createElement('div');
        overlay.className = 'rogue-overlay';
        
        // HTML untuk tombol Reroll jika ada
        let rerollHTML = '';
        if (rerollOptions) {
            const costText = rerollOptions.free ? "GRATIS" : `${rerollOptions.cost} 💰`;
            rerollHTML = `
                <div class="reroll-container" style="margin-top: 30px; text-align: center;">
                    <button id="btn-reroll-draft" class="btn-main" style="background: #8e44ad; width: 250px; font-size: 1.1em;">
                        KOCOK ULANG (${costText})
                    </button>
                </div>
            `;
        }

        let html = `
            <div class="rogue-selection-box">
                <h2>${title}</h2>
                <div class="rogue-options">
        `;

        options.forEach((opt, idx) => {
            // Render Kartu atau Power Box
            if (opt.cost !== undefined) {
                // Ini Kartu
                html += `<div class="rogue-option-card" data-idx="${idx}">${window.createCardHTML(opt)}</div>`;
            } else {
                // Ini Power
                html += `
                    <div class="rogue-option-power" data-idx="${idx}">
                        <h3>${opt.name}</h3>
                        <p>${opt.desc}</p>
                        <small>${opt.rarity || 'Special'}</small>
                    </div>
                `;
            }
        });

        html += `</div>${rerollHTML}</div>`;
        overlay.innerHTML = html;
        document.body.appendChild(overlay);

        // Event Listeners
        overlay.querySelectorAll('.rogue-option-card, .rogue-option-power').forEach(el => {
            el.onclick = () => {
                const idx = el.dataset.idx;
                onSelect(options[idx]);
                overlay.remove();
            };
        });

        // Event Listener untuk Tombol Reroll
        if (rerollOptions) {
            const rerollBtn = document.getElementById('btn-reroll-draft');
            rerollBtn.onclick = () => {
                // Cek apakah pemain menggunakan kupon gratis ATAU punya cukup gold
                if (rerollOptions.free || this.runState.gold >= rerollOptions.cost) {
                    
                    if (!rerollOptions.free) {
                        this.runState.gold -= rerollOptions.cost;
                        VFXManager.showFloatingText('play-screen', `-${rerollOptions.cost} GOLD`, '#f1c40f');
                    } else {
                        VFXManager.showFloatingText('play-screen', 'REROLL GRATIS!', '#2ecc71');
                    }
                    
                    overlay.remove(); // Hapus overlay saat ini
                    rerollOptions.onReroll(); // Jalankan fungsi reroll
                } else {
                    alert(`Emas tidak cukup! Butuh ${rerollOptions.cost} 💰.`);
                    rerollBtn.disabled = true;
                    rerollBtn.style.background = '#555';
                    rerollBtn.innerText = 'EMAS TIDAK CUKUP';
                }
            };
        }
    },

    showRelicSelection() {
        // Filter relic awal (hanya yang difficulty rendah/umum)
        const starterRelics = this.relics.filter(r => !r.minDifficulty || r.minDifficulty <= 1);

        // Tampilkan relic yang tersedia
        this.showSelectionOverlay("PILIH RELIC CHAMPION", starterRelics, (relic) => {
            this.runState.activeRelics.push(relic.id); // Simpan ID saja
            VFXManager.showFloatingText('play-screen', 'RELIC DIPASANG', '#f1c40f');
            // Lanjut ke pemilihan Power
            this.showPowerSelection();
        });
    },

    showPowerSelection() {
        // Ambil 3 power acak
        const choices = this.availablePowers.sort(() => 0.5 - Math.random()).slice(0, 3);
        
        this.showSelectionOverlay("PILIH KEKUATAN AWAL", choices, (power) => {
            this.runState.powers.push(power);
            this.saveRun(); // Save awal
            this.renderMap();
        });
    },

    showRelicReward(difficulty, onComplete) {
        // Filter relic berdasarkan tingkat kesulitan node DAN belum dimiliki
        const availableRelics = this.relics.filter(r => 
            (!r.minDifficulty || r.minDifficulty <= difficulty) && 
            !this.runState.activeRelics.includes(r.id)
        );

        if (availableRelics.length === 0) {
            alert("Semua Relic telah dimiliki! (+100 Gold)");
            this.runState.gold += 100;
            if (onComplete) onComplete();
            return;
        }

        // Pilih 3 relic acak dari yang tersedia
        const choices = availableRelics.sort(() => 0.5 - Math.random()).slice(0, 3);
        this.showSelectionOverlay("HADIAH BOSS: RELIC BARU", choices, (relic) => {
            this.runState.activeRelics.push(relic.id); // Simpan ID saja
            VFXManager.showFloatingText('play-screen', 'RELIC DIPEROLEH', '#f1c40f');
            if (onComplete) onComplete();
        });
    }
};
