import { cardsJabar } from './data/cards_jabar.js';
import { cardsJatim } from './data/cards_jatim.js';
import { cardsJateng } from './data/cards_jateng.js';
import { cardsSumatera } from './data/cards_sumatera.js';
import { REWARD_TRACKS } from './data/rewards.js';
import { VFXManager } from './ui/vfx_manager.js';
import { AudioManager } from './core/audio_manager.js';
import { createCardHTML } from './ui/card_renderer.js';
import { UPGRADE_COSTS } from './data/constants.js';
import { GameEngine } from './core/game_engine.js';
import { RogueMechanics } from './mechanics/rogue_mechanics.js';
import { BotBrain } from './core/bot_brain.js'; // PENTING: Import BotBrain agar AI jalan
import { PlayEffectSystem } from './mechanics/play_effect_sys.js'; // PENTING: Import agar window.PlayEffectSystem tersedia
import { CombatSystem } from './ui/combat_sys.js';
import { LastBreathSystem } from './mechanics/last_breath_sys.js';
import { TrapBoonSystem } from './mechanics/trap_boon_sys.js';
import { EquipmentSystem } from './mechanics/equipment_sys.js';

console.log("Main.js mulai dimuat...");

document.addEventListener('DOMContentLoaded', () => {
    try {
const allCards = [...cardsJabar, ...cardsJatim, ...cardsJateng, ...cardsSumatera];
let currentDraft = []; 
let savedDecks = JSON.parse(localStorage.getItem('loi_all_decks_v2')) || [];
let activeFilter = 'all';
let searchQuery = '';
let playerXP = JSON.parse(localStorage.getItem('loi_player_xp')) || {
    "Jawa Barat": 0, "Jawa Tengah": 0, "Jawa Timur": 0, "Sumatera": 0
};
let playerShards = parseInt(localStorage.getItem('loi_player_shards')) || 500; // Modal awal 500
let upgradedCards = JSON.parse(localStorage.getItem('loi_upgraded_cards')) || [];
let activeRewardRegion = "Jawa Barat";

const libraryGrid = document.getElementById('card-library-grid');
const draftContainer = document.getElementById('draft-list-container');
const countDisplay = document.getElementById('card-count-text');
const searchInput = document.getElementById('search-card-input');
const resetBtn = document.getElementById('reset-filter-btn');
const nameInput = document.getElementById('deck-name-input');
const homeGrid = document.getElementById('saved-decks-container');

// --- DAFTARKAN SISTEM KE GLOBAL (Mencegah Circular Dependency) ---
window.CombatSystem = CombatSystem;
window.LastBreathSystem = LastBreathSystem;
window.TrapBoonSystem = TrapBoonSystem;
window.EquipmentSystem = EquipmentSystem;

const gameEngine = new GameEngine();
window.engine = gameEngine; // Expose untuk debugging/UI

// NAVIGASI
document.querySelectorAll('.nav-item').forEach(item => {
    item.onclick = () => {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        item.classList.add('active');
        const target = item.getAttribute('data-target');
        document.getElementById(target).classList.add('active');

        // Hapus Overlay Mode Selection jika pindah tab
        const modeSel = document.getElementById('mode-selection-overlay');
        if (modeSel && target !== 'play-screen') {
            modeSel.remove();
        }

        // Toggle Background
        if (target === 'home-screen') {
            document.body.classList.add('show-home-bg');
        } else {
            document.body.classList.remove('show-home-bg');
        }

        if (target === 'collection-screen') refreshUI();
        if (target === 'reward-screen') renderRewards();

        // Logika Ganti Musik
        if (target === 'play-screen') handlePlayScreenNavigation();
        else AudioManager.playMenuMusic();
    };
});

// FILTER WILAYAH
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.value;
        renderLibrary();
    };
});

// FILTER PENCARIAN
if (searchInput) {
    searchInput.oninput = (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderLibrary();
    };
}

// RESET FILTER
if (resetBtn) {
    resetBtn.onclick = () => {
        // 1. Reset Data
        searchQuery = '';
        activeFilter = 'all';
        if (searchInput) searchInput.value = '';
        
        // 2. Reset Visual Tombol Filter Wilayah
        document.querySelectorAll('.filter-btn').forEach(b => {
            b.classList.remove('active');
            if (b.dataset.value === 'all') b.classList.add('active');
        });

        // 3. Render Ulang
        renderLibrary();
    };
}

function refreshUI() {
    renderLibrary();
    renderDraft();
    renderSavedDecks(); // Render deck yang tersimpan di tab Collection
}

function renderLibrary() {
    if (!libraryGrid) return;
    libraryGrid.innerHTML = '';

    const filteredCards = allCards.filter(c => {
        const matchRegion = activeFilter === 'all' || c.faction === activeFilter;
        const matchSearch = c.name.toLowerCase().includes(searchQuery);
        return matchRegion && matchSearch;
    });

    // Filter: Sembunyikan Champion Level 2, Token, dan Unit Transformasi dari daftar koleksi
    const displayCards = filteredCards.filter(c => 
        !c.id.includes('-LV2') &&       // Sembunyikan Level 2
        !c.id.includes('TOKEN') &&      // Sembunyikan Token (misal: Batu, Candi)
        !c.id.endsWith('-T')            // Sembunyikan Unit Token (misal: Ular, Saudara Wuragil)
    );

    displayCards.forEach(card => {
        const qty = currentDraft.filter(c => c.id === card.id).length;
        const isUpgraded = upgradedCards.includes(card.id);
        
        // Tentukan Rarity & Cost (Fallback logic jika data rarity kosong)
        const rarity = card.rarity || (card.type === 'Champion' ? 'CHAMPION' : (card.cost >= 6 ? 'EPIC' : (card.cost >= 4 ? 'RARE' : 'COMMON')));
        const upgradeCost = UPGRADE_COSTS[rarity];
        const canUpgrade = !isUpgraded && playerShards >= upgradeCost;

        // Path Gambar (Otomatis ID.jpeg dengan fallback)
        const imagePath = card.img ? `assets/images/cards/${card.img}` : `assets/images/cards/${card.id}.jpeg`;

        const isChampion = card.type === 'Champion';

        // HTML untuk Stats (Attack & HP)
        const statsHTML = card.stats ? `
            <div class="card-node-stats">
                <div class="stat-icon atk">${card.stats.atk}</div>
                <div class="stat-icon hp">${card.stats.hp}</div>
            </div>
        ` : '';

        // HTML untuk Deskripsi Overlay
        const descHTML = `
            <div class="card-node-desc-overlay">${card.description || ""}</div>
        `;

        const cardDiv = document.createElement('div');
        cardDiv.className = `card-node ${qty >= 3 ? 'is-full' : ''} ${isChampion ? 'is-champion' : ''}`;
        cardDiv.innerHTML = `
            <img src="${imagePath}" class="card-node-img" loading="lazy" 
                 onerror="if(this.src.endsWith('.jpeg')){ this.src = this.src.replace('.jpeg', '.jpg'); } else { this.style.display='none'; this.parentElement.classList.add('no-image'); }">
            <div class="mana-bubble">${card.cost}</div>
            
            ${descHTML}
            ${statsHTML}

            <div class="card-desc">
                <strong>${card.name} ${isUpgraded ? '✨' : ''}</strong>
            </div>
            ${qty > 0 ? `<div class="qty-badge">${qty}x</div>` : ''}
            ${canUpgrade ? `<button class="btn-upgrade" title="Upgrade (${upgradeCost} Shards)">⬆️</button>` : ''}
        `;
        cardDiv.onclick = () => {
            // Validasi Maksimal 3 Copy
            const currentCount = currentDraft.filter(c => c.id === card.id).length;
            
            // Validasi Maksimal 6 Champion
            if (card.type === "Champion") {
                const champCount = currentDraft.filter(c => c.type === "Champion").length;
                if (champCount >= 6) return alert("Maksimal 6 Champion dalam satu deck!");
            }

            // Validasi Maksimal 2 Faksi
            const currentFactions = [...new Set(currentDraft.map(c => c.faction))];
            if (!currentFactions.includes(card.faction) && currentFactions.length >= 2) {
                return alert("Maksimal hanya boleh mencampur 2 Wilayah (Faction) dalam satu deck!");
            }

            if (currentDraft.length < 30 && currentCount < 3) {
                currentDraft.push(card);
                refreshUI();
            }
        };

        // Klik Kanan untuk Preview Kartu (Lihat Efek)
        cardDiv.oncontextmenu = (e) => {
            e.preventDefault();
            showCardPreview(card, isUpgraded);
        };

        // Tombol Upgrade
        const upgradeBtn = cardDiv.querySelector('.btn-upgrade');
        if (upgradeBtn) {
            upgradeBtn.onclick = (e) => {
                e.stopPropagation();
                if (confirm(`Upgrade ${card.name} seharga ${upgradeCost} Shards?`)) {
                    playerShards -= upgradeCost;
                    upgradedCards.push(card.id);
                    
                    localStorage.setItem('loi_player_shards', playerShards);
                    localStorage.setItem('loi_upgraded_cards', JSON.stringify(upgradedCards));
                    
                    VFXManager.showFloatingText('card-count-text', 'UPGRADED!', '#f1c40f');
                    refreshUI();
                }
            };
        }
        libraryGrid.appendChild(cardDiv);
    });
}

function renderDraft() {
    if (!draftContainer) return;
    draftContainer.innerHTML = '';
    const grouped = currentDraft.reduce((acc, card) => {
        const found = acc.find(i => i.id === card.id);
        if (found) found.qty++; else acc.push({ ...card, qty: 1 });
        return acc;
    }, []).sort((a,b) => a.cost - b.cost);

    grouped.forEach(card => {
        const row = document.createElement('div');
        row.className = 'deck-row';
        row.innerHTML = `
            <span><b>${card.name}</b></span>
            <div class="qty-ctrl">
                <button class="m-btn" data-id="${card.id}" data-type="minus">-</button>
                <span>${card.qty}</span>
                <button class="m-btn" data-id="${card.id}" data-type="plus">+</button>
            </div>
        `;
        row.querySelectorAll('.m-btn').forEach(b => {
            b.onclick = (e) => {
                e.stopPropagation();
                const id = b.dataset.id;
                if(b.dataset.type === 'plus') {
                    // Validasi Maksimal 3 Copy di Draft List
                    const count = currentDraft.filter(x => x.id === id).length;
                    const cardToAdd = allCards.find(x => x.id === id);

                    // Validasi Maksimal 6 Champion
                    if (cardToAdd.type === "Champion") {
                        const champCount = currentDraft.filter(c => c.type === "Champion").length;
                        if (champCount >= 6) return alert("Maksimal 6 Champion dalam satu deck!");
                    }

                    // Validasi Maksimal 2 Faksi
                    const currentFactions = [...new Set(currentDraft.map(c => c.faction))];
                    if (!currentFactions.includes(cardToAdd.faction) && currentFactions.length >= 2) {
                        return alert("Maksimal hanya boleh mencampur 2 Wilayah (Faction) dalam satu deck!");
                    }

                    if(currentDraft.length < 30 && count < 3) currentDraft.push(cardToAdd);
                } else {
                    const idx = currentDraft.findIndex(x => x.id === id);
                    if(idx > -1) currentDraft.splice(idx, 1);
                }
                refreshUI();
            };
        });
        draftContainer.appendChild(row);
    });
    countDisplay.innerText = `${currentDraft.length} / 30`;
}

document.getElementById('save-deck-btn').onclick = () => {
    const name = nameInput.value.trim();
    if (!name || currentDraft.length === 0) return alert("Isi nama dan kartu!");
    
    // VALIDASI SIMPAN: Tidak boleh lebih dari 30
    if (currentDraft.length > 30) return alert(`Deck kelebihan kartu (${currentDraft.length}/30)! Hapus beberapa kartu.`);

    savedDecks.push({ id: Date.now(), name: name, cards: [...currentDraft], total: currentDraft.length });
    localStorage.setItem('loi_all_decks_v2', JSON.stringify(savedDecks));
    currentDraft = []; nameInput.value = '';
    refreshUI(); // Refresh UI di halaman collection
};

document.getElementById('clear-draft-btn').onclick = () => { currentDraft = []; refreshUI(); };

function renderSavedDecks() {
    if (!homeGrid) return;
    homeGrid.innerHTML = '';
    const allSaved = JSON.parse(localStorage.getItem('loi_all_decks_v2')) || [];
    allSaved.forEach(deck => {
        const box = document.createElement('div');
        box.className = 'deck-box-lor';
        box.style.cursor = 'pointer'; // Indikator bisa diklik
        box.title = "Klik untuk mengedit deck ini";
        box.innerHTML = `
            <div class="box-qty" style="color: ${deck.total === 30 ? '#2ecc71' : '#e74c3c'}">${deck.total}/30</div>
            <div class="box-name">${deck.name.toUpperCase()}</div>
            <div style="margin-top: 10px; display: flex; gap: 5px;">
                <button class="btn-play" style="flex: 1; background: #2ecc71; border: none; color: white; padding: 5px; border-radius: 4px; cursor: pointer;">Mainkan</button>
                <button class="btn-del" data-id="${deck.id}" style="flex: 1;">Hapus</button>
            </div>
        `;
        
        // LOGIKA BARU: Klik deck untuk load ke editor
        box.onclick = (e) => {
            // Jangan load jika yang diklik adalah tombol
            if (e.target.tagName === 'BUTTON') return;

            if (currentDraft.length > 0) {
                if (!confirm(`Timpa draft saat ini dengan deck "${deck.name}"?`)) return;
            }
            currentDraft = [...deck.cards]; // Salin kartu ke draft
            nameInput.value = deck.name;    // Isi nama deck
            refreshUI();                    // Update tampilan
            // Scroll otomatis ke area editor
            document.querySelector('.deck-builder-layout').scrollIntoView({ behavior: 'smooth' });
        };

        // LOGIKA MAINKAN: Validasi kurang dari 30
        box.querySelector('.btn-play').onclick = (e) => {
            e.stopPropagation();
            if (deck.total < 30) {
                alert(`Deck "${deck.name}" belum lengkap (${deck.total}/30). Minimal 30 kartu untuk bermain!`);
                return;
            }
            alert(`Memulai pertandingan dengan deck: ${deck.name}`);
            
            // Generate Bot Deck (Random 30 cards)
            const botDeck = [];
            for(let i=0; i<30; i++) {
                botDeck.push(allCards[Math.floor(Math.random() * allCards.length)]);
            }

            // Start Game
            gameEngine.startGame(deck.cards, botDeck);
            
            // Pindah ke layar Play (Game sudah aktif, jadi overlay mode select akan hilang)
            document.querySelector('[data-target="play-screen"]').click();
        };

        box.querySelector('.btn-del').onclick = (e) => {
            e.stopPropagation(); // Mencegah load deck saat tombol hapus diklik
            if(confirm("Hapus?")) {
                savedDecks = savedDecks.filter(d => d.id != box.querySelector('.btn-del').dataset.id);
                localStorage.setItem('loi_all_decks_v2', JSON.stringify(savedDecks));
                renderSavedDecks();
            }
        };
        homeGrid.appendChild(box);
    });
}

// --- SISTEM REWARD ---

function renderRewards() {
    const container = document.getElementById('reward-screen');
    if (!container) return;

    container.innerHTML = `
        <div class="deck-builder-layout">
            <aside class="sidebar-left">
                <div class="group-box">
                    <label>PILIH WILAYAH</label>
                    ${Object.keys(REWARD_TRACKS).map(region => `
                        <button class="filter-btn ${region === activeRewardRegion ? 'active' : ''}" 
                                onclick="window.gameNav.switchRewardRegion('${region}')">
                            ${region}
                        </button>
                    `).join('')}
                </div>
                <div class="group-box">
                    <label>PROGRESS ANDA</label>
                    <div class="xp-display" style="text-align: center; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                        <h2 class="gold-text" style="margin: 0; font-size: 2em;">${playerXP[activeRewardRegion]} XP</h2>
                        <p style="margin: 5px 0; color: #bdc3c7;">${activeRewardRegion}</p>
                        <p style="margin: 5px 0; color: #0ac8b9; font-weight:bold;">💎 ${playerShards} Shards</p>
                        <button class="btn-alt" onclick="window.gameNav.addCheatXP()" style="margin-top: 10px; width: 100%;">+500 XP (Test)</button>
                    </div>
                </div>
            </aside>
            <div class="main-library" style="display: block; overflow-y: auto; padding-right: 10px;">
                <h2 class="gold-text" style="margin-bottom: 20px; border-bottom: 1px solid #444; padding-bottom: 10px;">JALUR HADIAH: ${activeRewardRegion.toUpperCase()}</h2>
                <div class="reward-track">
                    ${REWARD_TRACKS[activeRewardRegion].map(node => {
                        const isUnlocked = playerXP[activeRewardRegion] >= node.xp;
                        return `
                            <div class="reward-node" style="
                                display: flex; align-items: center; background: ${isUnlocked ? 'rgba(46, 204, 113, 0.1)' : 'rgba(0,0,0,0.5)'}; 
                                margin-bottom: 15px; padding: 20px; border: 1px solid ${isUnlocked ? '#2ecc71' : '#444'}; border-radius: 8px;
                                transition: all 0.3s ease;
                            ">
                                <div style="font-size: 2.5em; margin-right: 20px;">${node.icon}</div>
                                <div style="flex-grow: 1;">
                                    <h4 style="margin: 0; font-size: 1.2em; color: ${isUnlocked ? '#2ecc71' : '#bdc3c7'}">Level ${node.lvl}</h4>
                                    <p style="margin: 5px 0 0 0; color: #fff; font-weight: bold;">${node.reward}</p>
                                </div>
                                <div style="text-align: right;">
                                    <div style="font-weight: bold; color: #f1c40f; font-size: 1.1em;">${node.xp} XP</div>
                                    <small style="color: ${isUnlocked ? '#2ecc71' : '#7f8c8d'};">${isUnlocked ? '✅ TERBUKA' : '🔒 TERKUNCI'}</small>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

// --- PLAY MODE SELECTION (ROGUES OF INDONESIA) ---

function handlePlayScreenNavigation() {
    const playScreen = document.getElementById('play-screen');
    if (!playScreen) return;

    // Cek apakah game sedang aktif di engine
    if (gameEngine.isGameActive) {
        // Game sedang jalan: Sembunyikan overlay mode selection jika ada
        const modeSel = document.getElementById('mode-selection-overlay');
        if (modeSel) modeSel.style.display = 'none';
        
        AudioManager.playBattleMusic();
    } else {
        // Game belum jalan: Tampilkan pilihan mode
        renderPlayModeSelection();
        AudioManager.playMenuMusic();
    }
}

function renderPlayModeSelection() {
    const playScreen = document.getElementById('play-screen');
    let overlay = document.getElementById('mode-selection-overlay');
    
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'mode-selection-overlay';
        playScreen.appendChild(overlay);
    }
    
    overlay.style.display = 'flex';
    overlay.innerHTML = `
        <div class="mode-selection-container">
            
            <!-- MODE: CONSTRUCTED (STANDARD) -->
            <div class="mode-card standard" onclick="document.querySelector('[data-target=\\'home-screen\\']').click()">
                <div class="mode-icon">⚔️</div>
                <h2>STANDARD</h2>
                <p>
                    Pilih deck buatanmu dan lawan musuh dalam pertarungan klasik.
                </p>
                <div class="mode-button">PILIH DECK</div>
            </div>

            <!-- MODE: ROGUES OF INDONESIA -->
            <div class="mode-card rogue" onclick="window.gameNav.startRoguelikeRun()">
                <div class="mode-icon">🗺️</div>
                <h2>ROGUES OF INDONESIA</h2>
                <p>
                    Petualangan Roguelike! Mulai dengan deck kecil, dapatkan kekuatan & kartu baru di setiap kemenangan.
                </p>
                <div class="mode-button">MULAI PETUALANGAN</div>
            </div>

        </div>
    `;
}

// Expose fungsi ke window agar bisa dipanggil dari HTML string
window.gameNav = window.gameNav || {};
window.gameNav.switchRewardRegion = (region) => { activeRewardRegion = region; renderRewards(); };
window.gameNav.addCheatXP = () => { playerXP[activeRewardRegion] += 500; localStorage.setItem('loi_player_xp', JSON.stringify(playerXP)); renderRewards(); };
window.gameNav.addXP = (amount) => {
    const oldXP = playerXP[activeRewardRegion];
    playerXP[activeRewardRegion] += amount;
    const newXP = playerXP[activeRewardRegion];

    localStorage.setItem('loi_player_xp', JSON.stringify(playerXP));
    
    // Simulasi dapat Shards setiap kali dapat XP (untuk testing)
    playerShards += 50; 
    localStorage.setItem('loi_player_shards', playerShards);

    console.log(`[REWARD] +${amount} XP untuk ${activeRewardRegion}`);

    // Cek apakah ada level baru yang terbuka
    const track = REWARD_TRACKS[activeRewardRegion];
    if (track) {
        // Cari reward yang batas XP-nya baru saja dilewati
        const unlocked = track.find(r => oldXP < r.xp && newXP >= r.xp);
        if (unlocked) {
            VFXManager.showRewardPopup(unlocked.reward, unlocked.icon);
        }
    }

    // Jika sedang di layar reward, refresh tampilannya
    if (document.getElementById('reward-screen').classList.contains('active')) renderRewards();
};

// --- REUSABLE DRAG & DROP LISTENERS ---
window.gameNav.attachDragDropListeners = () => {
    const pHand = document.getElementById('player-hand');
    const pBoard = document.getElementById('player-board');
    const bBoard = document.getElementById('bot-board');
    const combatZone = document.getElementById('combat-zone');

    if (pHand) {
        pHand.addEventListener('dragstart', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl) {
                // Ambil index kartu di tangan
                const index = Array.from(pHand.children).indexOf(cardEl);
                e.dataTransfer.setData('text/plain', index);
                e.dataTransfer.effectAllowed = 'move';
                cardEl.classList.add('dragging');
            }
        });

        pHand.addEventListener('dragend', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl) cardEl.classList.remove('dragging');
        });
    }

    // Drag Start untuk Unit di Papan (Untuk Menyerang)
    if (pBoard) {
        pBoard.addEventListener('dragstart', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl) {
                const uid = cardEl.dataset.uid;
                // Gunakan JSON untuk membedakan sumber (board vs hand)
                e.dataTransfer.setData('text/plain', JSON.stringify({ source: 'board', uid: uid }));
                e.dataTransfer.effectAllowed = 'move';
                cardEl.classList.add('dragging');
            }
        });
        pBoard.addEventListener('dragend', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl) cardEl.classList.remove('dragging');
        });
    }

    // Drag Start untuk Unit di Combat Zone (Untuk Batal Serang)
    if (combatZone) {
        combatZone.addEventListener('dragstart', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl) {
                const uid = cardEl.dataset.uid;
                e.dataTransfer.setData('text/plain', JSON.stringify({ source: 'combat-zone', uid: uid }));
                e.dataTransfer.effectAllowed = 'move';
                cardEl.classList.add('dragging');
            }
        });
    }

    // Handler Drag & Drop untuk Papan (Player & Bot)
    const handleDragOver = (e) => {
        e.preventDefault();
        const cardTarget = e.target.closest('.card');
        if (cardTarget) {
            cardTarget.classList.add('target-highlight');
        } else {
            // Highlight board jika tidak di atas kartu spesifik
            if (e.currentTarget.classList.contains('board-row')) {
                e.currentTarget.classList.add('drag-over');
            }
        }
    };

    const handleDragLeave = (e) => {
        const cardTarget = e.target.closest('.card');
        if (cardTarget) cardTarget.classList.remove('target-highlight');
        if (e.currentTarget.classList.contains('board-row')) e.currentTarget.classList.remove('drag-over');
    };

    const handleDrop = (e) => {
        e.preventDefault();
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
        document.querySelectorAll('.target-highlight').forEach(el => el.classList.remove('target-highlight'));

        const index = e.dataTransfer.getData('text/plain');
        
        // Cek apakah drop dari Combat Zone (Unstage)
        try {
            const payload = JSON.parse(index);
            if (payload.source === 'combat-zone' && window.engine) {
                const isBlocker = window.engine.combatBlockers.some(b => b.blockerUid == payload.uid);
                if (isBlocker) {
                    window.engine.unstageBlocker(payload.uid);
                } else {
                    window.engine.unstageAttacker(payload.uid);
                }
                return;
            }
        } catch (e) {}
        
        // Cek apakah data adalah index (angka) dari tangan
        if (!isNaN(parseInt(index)) && window.engine) {
            // Cek apakah di-drop ke unit spesifik
            const cardTarget = e.target.closest('.card');
            const targetUid = cardTarget ? cardTarget.dataset.uid : null;
            
            window.engine.playCard(parseInt(index), targetUid);
        }
    };

    [pBoard, bBoard].forEach(board => {
        if (board) {
            board.addEventListener('dragover', handleDragOver);
            board.addEventListener('dragleave', handleDragLeave);
            board.addEventListener('drop', handleDrop);
        }
    });

    // Handler Drop untuk Combat Zone (Serangan)
    if (combatZone) {
        combatZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            const cardTarget = e.target.closest('.card');
            if (cardTarget) {
                cardTarget.classList.add('target-highlight');
            } else {
                combatZone.classList.add('drag-over');
            }
        });
        combatZone.addEventListener('dragleave', (e) => {
            const cardTarget = e.target.closest('.card');
            if (cardTarget) cardTarget.classList.remove('target-highlight');
            combatZone.classList.remove('drag-over');
        });
        combatZone.addEventListener('drop', (e) => {
            e.preventDefault();
            combatZone.classList.remove('drag-over');
            document.querySelectorAll('.target-highlight').forEach(el => el.classList.remove('target-highlight'));
            
            const data = e.dataTransfer.getData('text/plain');
            try {
                const payload = JSON.parse(data);
                const cardTarget = e.target.closest('.card');
                const pairTarget = e.target.closest('.combat-pair');

                if (payload.source === 'board' && window.engine) {
                    let targetUid = null;
                    
                    if (pairTarget) {
                        targetUid = pairTarget.dataset.attackerUid;
                    } else if (cardTarget) {
                        targetUid = cardTarget.dataset.uid;
                    }

                    if (targetUid) {
                        const isAttackerBot = window.engine.botBoard.some(u => u.uid == targetUid);
                        if (isAttackerBot) {
                            window.engine.stageBlocker(targetUid, payload.uid);
                        } else {
                            window.engine.stageAttacker(payload.uid);
                        }
                    } else {
                        window.engine.stageAttacker(payload.uid);
                    }
                } else if (payload.source === 'combat-zone' && window.engine) {
                    let targetUid = null;
                    
                    if (pairTarget) {
                        targetUid = pairTarget.dataset.attackerUid;
                    } else if (cardTarget) {
                        targetUid = cardTarget.dataset.uid;
                    }

                    if (targetUid) {
                        const isAttackerBot = window.engine.botBoard.some(u => u.uid == targetUid);
                        if (isAttackerBot) {
                            window.engine.stageBlocker(targetUid, payload.uid);
                        }
                    }
                }
            } catch (err) {
                // Abaikan jika bukan JSON (misal kartu dari tangan)
            }
        });
    }

    // --- FITUR KLIK UNTUK BATAL (UNSTAGE) ---
    if (combatZone) {
        combatZone.addEventListener('click', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl && window.engine) {
                const uid = cardEl.dataset.uid;
                // Cek apakah kartu tersebut milik pemain
                const isPlayerUnit = window.engine.playerBoard.some(u => u.uid == uid);
                if (isPlayerUnit) {
                    const isBlocker = window.engine.combatBlockers.some(b => b.blockerUid == uid);
                    if (isBlocker) {
                        window.engine.unstageBlocker(uid);
                    } else {
                        window.engine.unstageAttacker(uid);
                    }
                }
            }
        });
    }
};

window.gameNav.startRoguelikeRun = () => {
    // Cek Save Data
    if (RogueMechanics.hasSave()) {
        if (confirm("Ditemukan petualangan yang belum selesai. Lanjutkan?")) {
            RogueMechanics.loadRun();
            // Refresh navigasi agar overlay hilang
            const modeSel = document.getElementById('mode-selection-overlay');
            if (modeSel) modeSel.style.display = 'none';
            return;
        } else {
            if(!confirm("Hapus progress lama dan mulai baru?")) return;
            RogueMechanics.clearSave();
        }
    }

    if(!confirm("Mulai petualangan baru Rogues of Indonesia?")) return;
    
    // 1. Buat deck starter acak (10 kartu)
    const starterDeck = [];
    for(let i=0; i<10; i++) {
        starterDeck.push(allCards[Math.floor(Math.random() * allCards.length)]);
    }
    
    // 2. Buat deck musuh (Bot)
    const botDeck = [];
    for(let i=0; i<20; i++) {
        botDeck.push(allCards[Math.floor(Math.random() * allCards.length)]);
    }

    // 3. Start Rogue Run (Masuk ke Map)
    RogueMechanics.startRun(starterDeck);
    
    // Refresh navigasi agar overlay hilang
    const modeSel = document.getElementById('mode-selection-overlay');
    if (modeSel) modeSel.style.display = 'none';
};

// Fungsi Preview Kartu
function showCardPreview(card, isUpgraded) {
    // Inject properti isUpgraded ke objek kartu sementara
    const cardWithUpgrade = { ...card, isUpgraded: isUpgraded };
    
    const overlay = document.createElement('div');
    overlay.className = 'card-preview-overlay';
    overlay.innerHTML = `
        <div class="preview-content">
            ${createCardHTML(cardWithUpgrade)}
            <p style="color: white; margin-top: 20px; text-align: center;">Klik di mana saja untuk tutup</p>
        </div>
    `;
    overlay.onclick = () => overlay.remove();
    document.body.appendChild(overlay);
}

// --- FUNGSI FULL ART (Zoom Gambar) ---
window.showFullArt = (src) => {
    const overlay = document.createElement('div');
    overlay.className = 'full-art-overlay';
    overlay.onclick = () => overlay.remove();
    overlay.innerHTML = `<img src="${src}">`;
    document.body.appendChild(overlay);
};

// --- GAME BOARD SETUP (HTML STRUKTUR) ---
function setupGameBoard() {
    const playScreen = document.getElementById('play-screen');
    if (!playScreen) return;

    // Inject Struktur Board Dasar
    playScreen.innerHTML = `
        <div class="game-board-container">
            <!-- TOP: BOT AREA -->
            <div class="board-side bot-side">
                <div class="nexus-container">
                    <div id="bot-nexus" class="nexus bot">
                        <div id="bot-token" class="attack-token" style="display: none;">⚔️</div>
                        <div class="nexus-hp">20</div>
                    </div>
                    <!-- DECK BOT -->
                    <div id="bot-deck-visual" class="deck-pile bot"></div>
                </div>
                <div class="hand-container" id="bot-hand"></div>
                <div class="board-row" id="bot-board"></div>
            </div>

            <!-- CENTER: COMBAT ZONE -->
            <div class="combat-zone" id="combat-zone"></div>
            <div class="stack-area" id="stack-ui-container"></div>

            <!-- RIGHT MIDDLE: CONTROLS (PASS & MANA) -->
            <div class="board-middle">
                <div class="mana-curve-container">
                    <svg class="mana-svg" width="120" height="120" viewBox="0 0 120 120">
                        <circle class="mana-bg" cx="60" cy="60" r="54" />
                        <circle id="player-mana-circle" class="mana-fill" cx="60" cy="60" r="54" stroke-dasharray="0 339" />
                    </svg>
                </div>
                <button id="btn-pass" class="btn-pass">PASS</button>
                <div class="mana-text player-mana-display">
                    <span id="player-mana">1</span>/<span id="player-max-mana">1</span>
                    <small style="color: #9b59b6;">(+<span id="player-spell-mana">0</span>)</small>
                </div>
            </div>

            <!-- BOTTOM: PLAYER AREA -->
            <div class="board-side player-side">
                <div class="board-row" id="player-board"></div>
                <div class="hand-container" id="player-hand"></div>
                <div class="nexus-container">
                    <div id="player-nexus" class="nexus player">
                        <div id="player-token" class="attack-token">⚔️</div>
                        <div class="nexus-hp">20</div>
                    </div>
                    <!-- DECK PLAYER -->
                    <div id="player-deck-visual" class="deck-pile player"></div>
                </div>
            </div>
            
            <div id="round-indicator" class="round-indicator">RONDE 1</div>
        </div>
    `;

    // Bind Tombol Pass
    const btnPass = document.getElementById('btn-pass');
    if (btnPass) {
        btnPass.onclick = () => {
            if (window.engine) {
                if (window.engine.pendingAttackers.length > 0) {
                    const isBotAttacking = window.engine.botBoard.some(u => window.engine.pendingAttackers.includes(u.uid));
                    if (isBotAttacking) {
                        // Player mengkonfirmasi block, maka resolve combat
                        window.engine.resolveCombatPhase(window.engine.combatBlockers);
                    } else {
                        // Player commit attack
                        window.engine.commitAttack();
                    }
                } else {
                    window.engine.nextRound();
                }
            }
        }
    };

    // --- DRAG & DROP LOGIC ---
    window.gameNav.attachDragDropListeners();
}

// --- ANIMASI DRAW ---
window.gameNav.animateDraw = (card, isPlayer, onComplete) => {
    const deckId = isPlayer ? 'player-deck-visual' : 'bot-deck-visual';
    const handId = isPlayer ? 'player-hand' : 'bot-hand';
    
    const deckEl = document.getElementById(deckId);
    const handEl = document.getElementById(handId);
    
    if (!deckEl || !handEl) {
        if (onComplete) onComplete();
        return;
    }

    // Buat elemen kartu terbang
    const flyingCard = document.createElement('div');
    flyingCard.className = 'flying-card'; // Wrapper luar
    
    const inner = document.createElement('div');
    inner.className = 'flying-card-inner'; // Wrapper untuk flip

    const frontFace = document.createElement('div');
    frontFace.className = 'card-face front';
    frontFace.innerHTML = createCardHTML(card);

    const backFace = document.createElement('div');
    backFace.className = 'card-face back';

    inner.appendChild(frontFace);
    inner.appendChild(backFace);
    flyingCard.appendChild(inner);
    
    document.body.appendChild(flyingCard);

    // Posisi Awal (Deck)
    const deckRect = deckEl.getBoundingClientRect();
    flyingCard.style.left = `${deckRect.left}px`;
    flyingCard.style.top = `${deckRect.top}px`;
    flyingCard.style.transform = `scale(0.4)`; // Mulai kecil dari tumpukan deck
    
    // Force Reflow
    flyingCard.offsetHeight;

    // Posisi Akhir (Hand - target tengah container tangan)
    const handRect = handEl.getBoundingClientRect();
    const targetX = handRect.left + (handRect.width / 2) - (110 * 0.6); // Adjust center based on card width & scale
    const targetY = handRect.top;
    const deltaX = targetX - deckRect.left;
    const deltaY = targetY - deckRect.top;

    // Animasi: Pindah ke tangan dan membesar ke skala tangan (0.6)
    flyingCard.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.6)`;

    // Animasi Flip: Kartu pemain akan membalik untuk menunjukkan isinya
    if (isPlayer) {
        setTimeout(() => flyingCard.classList.add('flipped'), 100); // Flip setelah mulai bergerak
    }
    
    // Bersihkan setelah animasi selesai
    setTimeout(() => {
        flyingCard.remove();
        if (onComplete) onComplete();
    }, 600);
};

// --- GAME RENDERING LOOP ---
window.renderGame = () => {
    if (!window.engine) return;
    const eng = window.engine;

    // 1. Render Player Hand
    const pHand = document.getElementById('player-hand');
    if (pHand) {
        pHand.innerHTML = eng.playerHand.map(c => createCardHTML(c)).join('');
    }

    // 2. Render Bot Hand (Tutup Kartu)
    const bHand = document.getElementById('bot-hand');
    if (bHand) {
        bHand.innerHTML = eng.botHand.map(() => `
            <div class="card" style="background: repeating-linear-gradient(45deg, #1e2328, #1e2328 10px, #2c3e50 10px, #2c3e50 20px); border: 2px solid #c8aa6e; width: 220px; height: 320px; border-radius: 6px; transform: scale(0.6);"></div>
        `).join('');
    }

    // 3. Render Boards
    const pBoard = document.getElementById('player-board');
    if (pBoard) {
        // Hanya render unit yang TIDAK sedang menyerang (pendingAttackers) dan BUKAN blocker
        const benchUnits = eng.playerBoard.filter(u => !eng.pendingAttackers.includes(u.uid) && !eng.combatBlockers.some(b => b.blockerUid == u.uid));
        pBoard.innerHTML = benchUnits.map(c => createCardHTML(c)).join('');
    }

    const bBoard = document.getElementById('bot-board');
    if (bBoard) {
        const benchUnits = eng.botBoard.filter(u => !eng.pendingAttackers.includes(u.uid) && !eng.combatBlockers.some(b => b.blockerUid == u.uid));
        bBoard.innerHTML = benchUnits.map(c => createCardHTML(c)).join('');
    }

    // 3b. Render Combat Zone (Pending Attackers)
    const combatZone = document.getElementById('combat-zone');
    if (combatZone) {
        const attackingUnits = eng.pendingAttackers.map(uid => {
            return eng.playerBoard.find(u => u.uid == uid) || eng.botBoard.find(u => u.uid == uid);
        }).filter(u => u);
        
        combatZone.innerHTML = attackingUnits.map((c, index) => {
            const isScout = c.keywords && c.keywords.includes("Scout");
            const badgeColor = isScout ? "#3498db" : "#e74c3c"; // Biru untuk Scout, Merah default
            
            // --- LOGIKA EFEK VISUAL SUPPORT ---
            // Tambahkan properti sementara untuk memberi tahu renderer
            c.isSupporting = false; 
            const hasSupport = c.keywords && c.keywords.includes("Support");
            if (hasSupport) {
                const supportedUnit = attackingUnits[index + 1];
                if (supportedUnit) {
                    const isAttackerPlayer = eng.playerBoard.some(u => u.uid == c.uid);
                    const isSupportedPlayer = eng.playerBoard.some(u => u.uid == supportedUnit.uid);
                    if (isAttackerPlayer === isSupportedPlayer) {
                        c.isSupporting = true;
                    }
                }
            }

            const isAttackerPlayer = eng.playerBoard.some(u => u.uid == c.uid);
            const blockInfo = eng.combatBlockers.find(b => b.attackerUid == c.uid);
            let blockerUnit = null;
            if (blockInfo) {
                blockerUnit = eng.playerBoard.find(u => u.uid == blockInfo.blockerUid) || eng.botBoard.find(u => u.uid == blockInfo.blockerUid);
            }

            const attackerHTML = `
                <div style="position: relative;">
                    ${createCardHTML(c)}
                    <div class="attack-order-badge" style="background: ${badgeColor}; border-color: ${isScout ? '#2980b9' : 'white'}; position: absolute; bottom: -10px; right: -10px; z-index: 10;">${index + 1}</div>
                </div>
            `;
            
            // Hapus properti sementara setelah render agar tidak mengganggu state
            delete c.isSupporting;

            const blockerHTML = blockerUnit ? createCardHTML(blockerUnit) : '';

            return `
                <div class="combat-pair" data-attacker-uid="${c.uid}">
                    <div class="combat-top" style="flex: 1; display: flex; align-items: flex-end;">
                        ${isAttackerPlayer ? blockerHTML : attackerHTML}
                    </div>
                    <div class="combat-bottom" style="flex: 1; display: flex; align-items: flex-start;">
                        ${isAttackerPlayer ? attackerHTML : blockerHTML}
                    </div>
                </div>
            `;
        }).join('');
    }

    // 4. Update Stats (HP & Mana)
    const pMana = document.getElementById('player-mana');
    if (pMana) pMana.innerText = eng.playerMana;
    
    const pMaxMana = document.getElementById('player-max-mana');
    if (pMaxMana) pMaxMana.innerText = eng.playerMaxMana;

    const pSpellMana = document.getElementById('player-spell-mana');
    if (pSpellMana) pSpellMana.innerText = eng.playerSpellMana;

    // Update Mana Circle (Visual Melengkung)
    const manaCircle = document.getElementById('player-mana-circle');
    if (manaCircle) {
        const circumference = 2 * Math.PI * 54; // r=54
        const percent = eng.playerMana / 10; // Max mana visual 10
        const offset = circumference * percent;
        manaCircle.style.strokeDasharray = `${offset} ${circumference}`;

        // Logika Warna: Ungu jika punya Spell Mana
        if (eng.playerSpellMana > 0) {
            manaCircle.classList.remove('mana-fill');
            manaCircle.classList.add('spell-mana-fill');
        } else {
            manaCircle.classList.remove('spell-mana-fill');
            manaCircle.classList.add('mana-fill');
        }
    }

    const pHp = document.querySelector('#player-nexus .nexus-hp');
    if (pHp) pHp.innerText = eng.playerHP;

    const bHp = document.querySelector('#bot-nexus .nexus-hp');
    if (bHp) bHp.innerText = eng.botHP;

    // 5. Update Token
    updateAttackTokenUI();

    // 6. Update Tombol Pass/Attack
    const btnPass = document.getElementById('btn-pass');
    if (btnPass) {
        if (eng.attackToken === 'bot') {
            // Cek apakah bot sedang menyerang dan menunggu player block
            const isBotAttacking = eng.pendingAttackers.length > 0 && eng.botBoard.some(u => eng.pendingAttackers.includes(u.uid));
            
            if (isBotAttacking) {
                btnPass.disabled = false;
                btnPass.style.opacity = "1";
                btnPass.style.cursor = "pointer";
                btnPass.innerHTML = "<span style='font-size: 24px;'>🛡️</span>"; // Ikon Shield
                btnPass.classList.add('attack-mode');
                btnPass.title = "CONFIRM BLOCK";
            } else {
                // Giliran Bot: Disable tombol, Bot yang atur
                btnPass.innerHTML = `
                    <div style="display: flex; justify-content: center; align-items: center;">
                        <div class="thinking-dots"></div>
                        <div class="thinking-dots"></div>
                        <div class="thinking-dots"></div>
                    </div>
                `;
                btnPass.disabled = true;
                btnPass.style.opacity = "1"; // Opacity 1 agar dots terlihat jelas
                btnPass.style.cursor = "not-allowed";
                btnPass.classList.remove('attack-mode');
                btnPass.title = "GILIRAN MUSUH (Bot sedang berpikir...)";
            }
        } else {
            // Giliran Player: Enable tombol
            btnPass.disabled = false;
            btnPass.style.opacity = "1";
            btnPass.style.cursor = "pointer";

            if (eng.pendingAttackers.length > 0) {
                btnPass.innerHTML = "<span style='font-size: 24px;'>⚔️</span>"; // Ikon Pedang
                btnPass.classList.add('attack-mode');
                btnPass.title = "COMMIT ATTACK";
            } else {
                btnPass.innerText = "PASS";
                btnPass.classList.remove('attack-mode');
                btnPass.title = "PASS TURN";
            }
        }
    }
};

// Alias untuk BotBrain
window.renderBotBoard = window.renderGame;

function updateAttackTokenUI() {
    const pToken = document.getElementById('player-token');
    const bToken = document.getElementById('bot-token');
    if (pToken && bToken && window.engine) {
        pToken.style.display = window.engine.attackToken === 'player' ? 'flex' : 'none';
        bToken.style.display = window.engine.attackToken === 'bot' ? 'flex' : 'none';
    }
}

// Inisialisasi Audio saat interaksi pertama (klik di mana saja)
document.body.addEventListener('click', () => {
    AudioManager.playMenuMusic();
}, { once: true });

// Audio Controls UI
document.getElementById('btn-mute').onclick = () => {
    const isMuted = AudioManager.toggleMute();
    document.getElementById('btn-mute').innerText = isMuted ? '🔇' : '🔊';
};

document.getElementById('volume-slider').oninput = (e) => {
    AudioManager.setVolume(e.target.value);
};

document.getElementById('btn-next-song').onclick = () => {
    AudioManager.nextTrack();
};

// --- VISUAL EFFECTS (PARTICLES) ---
function initParticles() {
    const container = document.body;
    
    setInterval(() => {
        // Hanya buat partikel jika sedang di Home Screen
        if (!document.getElementById('home-screen').classList.contains('active')) return;

        const p = document.createElement('div');
        p.className = 'particle';
        
        // Random properties (Ukuran, Posisi, Durasi)
        const size = Math.random() * 8 + 4; // 4-12px
        const left = Math.random() * 100; // 0-100% lebar layar
        const duration = Math.random() * 10 + 10; // 10-20 detik (Melayang pelan)
        
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        p.style.left = `${left}%`;
        p.style.bottom = '-20px';
        p.style.animationDuration = `${duration}s`;
        
        // Warna acak (Putih/Biru/Emas pudar) untuk efek magis
        const colors = ['rgba(255,255,255,0.4)', 'rgba(10, 200, 185, 0.3)', 'rgba(200, 170, 110, 0.3)'];
        p.style.background = `radial-gradient(circle, ${colors[Math.floor(Math.random()*colors.length)]} 0%, rgba(0,0,0,0) 70%)`;

        container.appendChild(p);

        // Hapus elemen setelah animasi selesai agar tidak memberatkan memori
        setTimeout(() => p.remove(), duration * 1000);
    }, 500); // Buat partikel baru setiap 0.5 detik
}

initParticles();

refreshUI();
renderSavedDecks();
setupGameBoard(); // PENTING: Siapkan board saat load (Pastikan baris ini ada)
document.body.classList.add('show-home-bg');
console.log("Game berhasil diinisialisasi.");
    } catch (error) {
        console.error("CRITICAL ERROR IN MAIN.JS:", error);
        alert("Terjadi kesalahan fatal saat memuat game. Cek console untuk detail.");
    }
});