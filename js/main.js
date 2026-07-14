import { cardsJabar } from './data/cards_jabar.js';
import { cardsJatim } from './data/cards_jatim.js';
import { cardsJateng } from './data/cards_jateng.js';
import { cardsSumatera } from './data/cards_sumatera.js';
import { REWARD_TRACKS } from './data/rewards.js';
import { VFXManager } from './ui/vfx_manager.js';
import { AudioManager } from './core/audio_manager.js';
import { createCardHTML } from './ui/card_renderer.js';
import { UPGRADE_COSTS, RULES } from './data/constants.js';
import { GameEngine } from './core/game_engine.js';
import { RogueMechanics } from './mechanics/rogue_mechanics.js';
import { BotBrain } from './core/bot_brain.js';
import { PlayEffectSystem } from './mechanics/play_effect_sys.js';
import { CombatSystem } from './ui/combat_sys.js';
import { LastBreathSystem } from './mechanics/last_breath_sys.js';
import { TrapBoonSystem } from './mechanics/trap_boon_sys.js';
import { EquipmentSystem } from './mechanics/equipment_sys.js';
import { ROGUE_STORIES } from './data/rogue_stories.js';
import { DialogueManager } from './ui/dialogue_manager.js';
import { RecallSystem } from './mechanics/recall_sys.js';
import { SupportSystem } from './mechanics/support_sys.js';
import { MulliganSystem } from './mechanics/mulligan_sys.js';

console.log("Main.js mulai dimuat...");

document.addEventListener('DOMContentLoaded', () => {
    try {
const allCards = [...cardsJabar, ...cardsJatim, ...cardsJateng, ...cardsSumatera];
window.allCards = allCards;
let currentDraft = []; 
let savedDecks = JSON.parse(localStorage.getItem('loi_all_decks_v2')) || [];

if (savedDecks.length === 0) {
    const starters = [
        { region: 'Jawa Barat', name: 'Starter: Pajajaran (Agility)' },
        { region: 'Jawa Timur', name: 'Starter: Majapahit (Aggro)' },
        { region: 'Jawa Tengah', name: 'Starter: Mataram (Defense)' },
        { region: 'Sumatera', name: 'Starter: Sriwijaya (Control)' }
    ];

    starters.forEach((s, idx) => {
        const regionCards = allCards.filter(c => c.faction === s.region);
        const deck = [];
        let champCount = 0;
        
        const champs = regionCards.filter(c => c.type === 'Champion' && !c.id.includes('-LV2'));
        for (const c of champs) {
            for(let i=0; i<3; i++) {
                if(deck.length < RULES.DECK_SIZE && champCount < RULES.MAX_CHAMPIONS) {
                    deck.push(c);
                    champCount++;
                }
            }
        }

        const others = regionCards.filter(c => 
            c.type !== 'Champion' && !c.id.includes('TOKEN') && !c.id.endsWith('-T') && !c.id.endsWith('-S')
        ).sort((a,b) => a.cost - b.cost);
        
        for(const card of others) {
            if(deck.length >= RULES.DECK_SIZE) break;
            for(let i=0; i<3; i++) {
                if(deck.length >= RULES.DECK_SIZE) break;
                deck.push(card);
            }
        }

        savedDecks.push({ id: Date.now() + idx, name: s.name, cards: deck, total: deck.length });
    });
    localStorage.setItem('loi_all_decks_v2', JSON.stringify(savedDecks));
}

let activeFilter = 'all';
let searchQuery = '';
let playerXP = JSON.parse(localStorage.getItem('loi_player_xp')) || { "Jawa Barat": 0, "Jawa Tengah": 0, "Jawa Timur": 0, "Sumatera": 0 };
let playerShards = parseInt(localStorage.getItem('loi_player_shards')) || 500;
let upgradedCards = JSON.parse(localStorage.getItem('loi_upgraded_cards')) || [];
let activeRewardRegion = "Jawa Barat";

const libraryGrid = document.getElementById('card-library-grid');
const draftContainer = document.getElementById('draft-list-container');
const countDisplay = document.getElementById('card-count-text');
const searchInput = document.getElementById('search-card-input');
const resetBtn = document.getElementById('reset-filter-btn');
const nameInput = document.getElementById('deck-name-input');
const homeGrid = document.getElementById('saved-decks-container');

window.CombatSystem = CombatSystem;
window.LastBreathSystem = LastBreathSystem;
window.TrapBoonSystem = TrapBoonSystem;
window.EquipmentSystem = EquipmentSystem;
window.DialogueManager = DialogueManager;
window.RecallSystem = RecallSystem;
window.SupportSystem = SupportSystem;
window.MulliganSystem = MulliganSystem;
window.createCardHTML = createCardHTML; 
window.BotBrain = BotBrain; 
window.PlayEffectSystem = PlayEffectSystem; 
window.RogueMechanics = RogueMechanics; 

const gameEngine = new GameEngine();
window.engine = gameEngine; 

document.querySelectorAll('.nav-item').forEach(item => {
    item.onclick = () => {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        item.classList.add('active');
        const target = item.getAttribute('data-target');
        document.getElementById(target).classList.add('active');

        const modeSel = document.getElementById('mode-selection-overlay');
        if (modeSel && target !== 'play-screen') modeSel.remove();
        if (target === 'home-screen') document.body.classList.add('show-home-bg');
        else document.body.classList.remove('show-home-bg');
        if (target === 'collection-screen') refreshUI();
        if (target === 'reward-screen') renderRewards();
        if (target === 'play-screen') handlePlayScreenNavigation();
        else AudioManager.playMenuMusic();
    };
});

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active'); activeFilter = btn.dataset.value; renderLibrary();
    };
});

if (searchInput) searchInput.oninput = (e) => { searchQuery = e.target.value.toLowerCase(); renderLibrary(); };

if (resetBtn) {
    resetBtn.onclick = () => {
        searchQuery = ''; activeFilter = 'all'; if (searchInput) searchInput.value = '';
        document.querySelectorAll('.filter-btn').forEach(b => {
            b.classList.remove('active'); if (b.dataset.value === 'all') b.classList.add('active');
        });
        renderLibrary();
    };
}

function refreshUI() { renderLibrary(); renderDraft(); renderSavedDecks(); }

function renderLibrary() {
    if (!libraryGrid) return;
    libraryGrid.innerHTML = '';
    const filteredCards = allCards.filter(c => {
        const matchRegion = activeFilter === 'all' || c.faction === activeFilter;
        const matchSearch = c.name.toLowerCase().includes(searchQuery);
        return matchRegion && matchSearch;
    });

    const displayCards = filteredCards.filter(c => !c.id.includes('-LV2') && !c.id.includes('TOKEN') && !c.id.endsWith('-T'));

    displayCards.forEach(card => {
        const qty = currentDraft.filter(c => c.id === card.id).length;
        const isUpgraded = upgradedCards.includes(card.id);
        const rarity = card.rarity || (card.type === 'Champion' ? 'CHAMPION' : (card.cost >= 6 ? 'EPIC' : (card.cost >= 4 ? 'RARE' : 'COMMON')));
        const upgradeCost = UPGRADE_COSTS[rarity];
        const canUpgrade = !isUpgraded && playerShards >= upgradeCost;
        const imagePath = card.img ? `assets/images/cards/${card.img}` : `assets/images/cards/${card.id}.jpeg`;
        const isChampion = card.type === 'Champion';

        const statsHTML = card.stats ? `<div class="card-node-stats"><div class="stat-icon atk">${card.stats.atk}</div><div class="stat-icon hp">${card.stats.hp}</div></div>` : '';
        const descHTML = `<div class="card-node-desc-overlay">${card.description || ""}</div>`;

        const cardDiv = document.createElement('div');
        cardDiv.className = `card-node ${qty >= 3 ? 'is-full' : ''} ${isChampion ? 'is-champion' : ''}`;
        cardDiv.innerHTML = `
            <img src="${imagePath}" class="card-node-img" loading="lazy" onerror="if(this.src.endsWith('.jpeg')){ this.src = this.src.replace('.jpeg', '.jpg'); } else { this.style.display='none'; this.parentElement.classList.add('no-image'); }">
            <div class="mana-bubble">${card.cost}</div>
            ${descHTML}${statsHTML}
            <div class="card-desc"><strong>${card.name} ${isUpgraded ? '✨' : ''}</strong></div>
            ${qty > 0 ? `<div class="qty-badge">${qty}x</div>` : ''}
            ${canUpgrade ? `<button class="btn-upgrade" title="Upgrade (${upgradeCost} Shards)">⬆️</button>` : ''}
        `;
        cardDiv.onclick = () => {
            const currentCount = currentDraft.filter(c => c.id === card.id).length;
            if (card.type === "Champion") {
                const champCount = currentDraft.filter(c => c.type === "Champion").length;
                if (champCount >= RULES.MAX_CHAMPIONS) return alert(`Maksimal ${RULES.MAX_CHAMPIONS} Champion dalam satu deck!`);
            }
            const currentFactions = [...new Set(currentDraft.map(c => c.faction))];
            if (!currentFactions.includes(card.faction) && currentFactions.length >= RULES.MAX_FACTIONS) {
                return alert("Maksimal hanya boleh mencampur 2 Wilayah (Faction) dalam satu deck!");
            }
            if (currentDraft.length < 30 && currentCount < 3) { currentDraft.push(card); refreshUI(); }
        };
        cardDiv.oncontextmenu = (e) => { e.preventDefault(); showCardPreview(card, isUpgraded); };

        const upgradeBtn = cardDiv.querySelector('.btn-upgrade');
        if (upgradeBtn) {
            upgradeBtn.onclick = (e) => {
                e.stopPropagation();
                if (confirm(`Upgrade ${card.name} seharga ${upgradeCost} Shards?`)) {
                    playerShards -= upgradeCost; upgradedCards.push(card.id);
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
        row.innerHTML = `<span><b>${card.name}</b></span><div class="qty-ctrl"><button class="m-btn" data-id="${card.id}" data-type="minus">-</button><span>${card.qty}</span><button class="m-btn" data-id="${card.id}" data-type="plus">+</button></div>`;
        row.querySelectorAll('.m-btn').forEach(b => {
            b.onclick = (e) => {
                e.stopPropagation(); const id = b.dataset.id;
                if(b.dataset.type === 'plus') {
                    const count = currentDraft.filter(x => x.id === id).length;
                    const cardToAdd = allCards.find(x => x.id === id);
                    if (cardToAdd.type === "Champion" && currentDraft.filter(c => c.type === "Champion").length >= RULES.MAX_CHAMPIONS) return alert(`Maksimal ${RULES.MAX_CHAMPIONS} Champion dalam satu deck!`);
                    const currentFactions = [...new Set(currentDraft.map(c => c.faction))];
                    if (!currentFactions.includes(cardToAdd.faction) && currentFactions.length >= RULES.MAX_FACTIONS) return alert("Maksimal hanya boleh mencampur 2 Wilayah dalam satu deck!");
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
    if (currentDraft.length > 30) return alert(`Deck kelebihan kartu (${currentDraft.length}/30)! Hapus beberapa kartu.`);
    savedDecks.push({ id: Date.now(), name: name, cards: [...currentDraft], total: currentDraft.length });
    localStorage.setItem('loi_all_decks_v2', JSON.stringify(savedDecks));
    currentDraft = []; nameInput.value = ''; refreshUI(); 
};

document.getElementById('clear-draft-btn').onclick = () => { currentDraft = []; refreshUI(); };

function renderSavedDecks() {
    if (!homeGrid) return;
    homeGrid.innerHTML = '';
    const allSaved = JSON.parse(localStorage.getItem('loi_all_decks_v2')) || [];
    allSaved.forEach(deck => {
        const isDeckValid = deck.cards.length === RULES.DECK_SIZE;
        const box = document.createElement('div');
        box.className = 'deck-box-lor'; box.style.cursor = 'pointer'; box.title = "Klik untuk mengedit deck ini";
        box.innerHTML = `<div class="box-qty" style="color: ${isDeckValid ? '#2ecc71' : '#e74c3c'}">${deck.cards.length}/${RULES.DECK_SIZE}</div><div class="box-name">${deck.name.toUpperCase()}</div><div style="margin-top: 10px; display: flex; gap: 5px;"><button class="btn-play" style="flex: 1; background: ${isDeckValid ? '#2ecc71' : '#7f8c8d'}; border: none; color: white; padding: 5px; border-radius: 4px; cursor: pointer;">${isDeckValid ? 'Mainkan' : 'Draft'}</button><button class="btn-del" data-id="${deck.id}" style="flex: 1;">Hapus</button></div>`;
        
        box.onclick = (e) => {
            if (e.target.tagName === 'BUTTON') return;
            if (currentDraft.length > 0 && !confirm(`Timpa draft saat ini dengan deck "${deck.name}"?`)) return;
            currentDraft = [...deck.cards]; nameInput.value = deck.name; refreshUI(); document.querySelector('.deck-builder-layout').scrollIntoView({ behavior: 'smooth' });
        };

        box.querySelector('.btn-play').onclick = (e) => {
            e.stopPropagation();
            if (deck.cards.length < RULES.DECK_SIZE) return alert(`Deck "${deck.name}" belum lengkap (${deck.cards.length}/${RULES.DECK_SIZE}). Minimal ${RULES.DECK_SIZE} kartu untuk bermain!`);
            alert(`Memulai pertandingan dengan deck: ${deck.name}`);
            const botDeck = []; for(let i=0; i<RULES.DECK_SIZE; i++) botDeck.push(allCards[Math.floor(Math.random() * allCards.length)]);
            gameEngine.startGame(deck.cards, botDeck); document.querySelector('[data-target="play-screen"]').click();
        };

        box.querySelector('.btn-del').onclick = (e) => {
            e.stopPropagation(); 
            if(confirm("Hapus?")) { savedDecks = savedDecks.filter(d => d.id != box.querySelector('.btn-del').dataset.id); localStorage.setItem('loi_all_decks_v2', JSON.stringify(savedDecks)); renderSavedDecks(); }
        };
        homeGrid.appendChild(box);
    });
}

function renderRewards() {
    const container = document.getElementById('reward-screen');
    if (!container) return;
    container.innerHTML = `
        <div class="deck-builder-layout">
            <aside class="sidebar-left">
                <div class="group-box"><label>PILIH WILAYAH</label>${Object.keys(REWARD_TRACKS).map(region => `<button class="filter-btn ${region === activeRewardRegion ? 'active' : ''}" onclick="window.gameNav.switchRewardRegion('${region}')">${region}</button>`).join('')}</div>
                <div class="group-box"><label>PROGRESS ANDA</label><div class="xp-display" style="text-align: center; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;"><h2 class="gold-text" style="margin: 0; font-size: 2em;">${playerXP[activeRewardRegion]} XP</h2><p style="margin: 5px 0; color: #bdc3c7;">${activeRewardRegion}</p><p style="margin: 5px 0; color: #0ac8b9; font-weight:bold;">💎 ${playerShards} Shards</p><button class="btn-alt" onclick="window.gameNav.addCheatXP()" style="margin-top: 10px; width: 100%;">+500 XP (Test)</button></div></div>
            </aside>
            <div class="main-library" style="display: block; overflow-y: auto; padding-right: 10px;">
                <h2 class="gold-text" style="margin-bottom: 20px; border-bottom: 1px solid #444; padding-bottom: 10px;">JALUR HADIAH: ${activeRewardRegion.toUpperCase()}</h2>
                <div class="reward-track">
                    ${REWARD_TRACKS[activeRewardRegion].map(node => {
                        const isUnlocked = playerXP[activeRewardRegion] >= node.xp;
                        return `<div class="reward-node" style="display: flex; align-items: center; background: ${isUnlocked ? 'rgba(46, 204, 113, 0.1)' : 'rgba(0,0,0,0.5)'}; margin-bottom: 15px; padding: 20px; border: 1px solid ${isUnlocked ? '#2ecc71' : '#444'}; border-radius: 8px; transition: all 0.3s ease;"><div style="font-size: 2.5em; margin-right: 20px;">${node.icon}</div><div style="flex-grow: 1;"><h4 style="margin: 0; font-size: 1.2em; color: ${isUnlocked ? '#2ecc71' : '#bdc3c7'}">Level ${node.lvl}</h4><p style="margin: 5px 0 0 0; color: #fff; font-weight: bold;">${node.reward}</p></div><div style="text-align: right;"><div style="font-weight: bold; color: #f1c40f; font-size: 1.1em;">${node.xp} XP</div><small style="color: ${isUnlocked ? '#2ecc71' : '#7f8c8d'};">${isUnlocked ? '✅ TERBUKA' : '🔒 TERKUNCI'}</small></div></div>`;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

function handlePlayScreenNavigation() {
    const playScreen = document.getElementById('play-screen');
    if (!playScreen) return;
    if (gameEngine.isGameActive) {
        const modeSel = document.getElementById('mode-selection-overlay');
        if (modeSel) modeSel.style.display = 'none';
        AudioManager.playBattleMusic();
    } else {
        renderPlayModeSelection(); AudioManager.playMenuMusic();
    }
}

function renderPlayModeSelection() {
    const playScreen = document.getElementById('play-screen');
    let overlay = document.getElementById('mode-selection-overlay');
    if (!overlay) { overlay = document.createElement('div'); overlay.id = 'mode-selection-overlay'; playScreen.appendChild(overlay); }
    overlay.style.display = 'flex';
    overlay.innerHTML = `
        <div class="mode-selection-container" style="display: flex; gap: 40px; justify-content: center; align-items: center; height: 100%; width: 100%;">
            <div class="mode-card standard" onclick="document.querySelector('[data-target=\\'home-screen\\']').click()"><div class="mode-icon">⚔️</div><h2>STANDARD</h2><p>Pilih deck buatanmu dan lawan musuh dalam pertarungan klasik.</p><div class="mode-button">PILIH DECK</div></div>
            <div class="mode-card rogue" onclick="window.gameNav.startRoguelikeRun()"><div class="mode-icon">🗺️</div><h2>ROGUES OF INDONESIA</h2><p>Petualangan Roguelike! Mulai dengan deck kecil, dapatkan kekuatan & kartu baru di setiap kemenangan.</p><div class="mode-button">MULAI PETUALANGAN</div></div>
        </div>
    `;
}

function renderRogueChampionSelect() {
    const playScreen = document.getElementById('play-screen');
    let overlay = document.getElementById('mode-selection-overlay');
    if (!overlay) { overlay = document.createElement('div'); overlay.id = 'mode-selection-overlay'; playScreen.appendChild(overlay); }
    overlay.style.display = 'flex';
    const championsHTML = Object.keys(ROGUE_STORIES).map(id => {
        const data = ROGUE_STORIES[id]; const cardData = allCards.find(c => c.id === id); const imgPath = cardData && cardData.img ? `assets/images/cards/${cardData.img}` : `assets/images/cards/${id}.jpeg`;
        return `<div class="rogue-champ-card" onclick="window.gameNav.startRoguelikeRun('${id}')"><div class="champ-img-container"><img src="${imgPath}" onerror="this.src='assets/images/card_back.png'"></div><div class="champ-info"><h3>${data.name}</h3><div class="champ-title">${data.title}</div><p class="champ-desc">${data.description}</p><div class="champ-meta"><span class="difficulty ${data.difficulty.toLowerCase()}">${data.difficulty}</span><span class="region-tag">${data.region}</span></div></div></div>`;
    }).join('');
    overlay.innerHTML = `<div class="rogue-select-container"><h1 class="gold-text" style="text-align: center; width: 100%; margin-bottom: 30px; text-shadow: 0 0 10px black;">PILIH PAHLAWAN ANDA</h1><div class="rogue-champ-grid">${championsHTML}</div><button class="btn-back-mode" onclick="renderPlayModeSelection()">KEMBALI</button></div>`;
}

window.gameNav = window.gameNav || {};
window.gameNav.switchRewardRegion = (region) => { activeRewardRegion = region; renderRewards(); };
window.gameNav.addCheatXP = () => { playerXP[activeRewardRegion] += 500; localStorage.setItem('loi_player_xp', JSON.stringify(playerXP)); renderRewards(); };
window.gameNav.addXP = (amount) => {
    const oldXP = playerXP[activeRewardRegion]; playerXP[activeRewardRegion] += amount; const newXP = playerXP[activeRewardRegion];
    localStorage.setItem('loi_player_xp', JSON.stringify(playerXP));
    playerShards += 50; localStorage.setItem('loi_player_shards', playerShards);
    const track = REWARD_TRACKS[activeRewardRegion];
    if (track) { const unlocked = track.find(r => oldXP < r.xp && newXP >= r.xp); if (unlocked) VFXManager.showRewardPopup(unlocked.reward, unlocked.icon); }
    if (document.getElementById('reward-screen').classList.contains('active')) renderRewards();
};

window.gameNav.attachDragDropListeners = () => {
    const pHand = document.getElementById('player-hand'); const pBoard = document.getElementById('player-board'); const bBoard = document.getElementById('bot-board'); const combatZone = document.getElementById('combat-zone');
    if (pHand) {
        pHand.addEventListener('dragstart', (e) => { const cardEl = e.target.closest('.card'); if (cardEl) { e.dataTransfer.setData('text/plain', Array.from(pHand.children).indexOf(cardEl)); e.dataTransfer.effectAllowed = 'move'; cardEl.classList.add('dragging'); } });
        pHand.addEventListener('dragend', (e) => { const cardEl = e.target.closest('.card'); if (cardEl) cardEl.classList.remove('dragging'); });
    }
    if (pBoard) {
        pBoard.addEventListener('dragstart', (e) => { const cardEl = e.target.closest('.card'); if (cardEl) { e.dataTransfer.setData('text/plain', JSON.stringify({ source: 'board', uid: cardEl.dataset.uid })); e.dataTransfer.effectAllowed = 'move'; cardEl.classList.add('dragging'); } });
        pBoard.addEventListener('dragend', (e) => { const cardEl = e.target.closest('.card'); if (cardEl) cardEl.classList.remove('dragging'); });
    }
    if (combatZone) {
        combatZone.addEventListener('dragstart', (e) => { const cardEl = e.target.closest('.card'); if (cardEl) { e.dataTransfer.setData('text/plain', JSON.stringify({ source: 'combat-zone', uid: cardEl.dataset.uid })); e.dataTransfer.effectAllowed = 'move'; cardEl.classList.add('dragging'); } });
    }

    const handleDragOver = (e) => { e.preventDefault(); const cardTarget = e.target.closest('.card'); if (cardTarget) cardTarget.classList.add('target-highlight'); else if (e.currentTarget.classList.contains('board-row')) e.currentTarget.classList.add('drag-over'); };
    const handleDragLeave = (e) => { const cardTarget = e.target.closest('.card'); if (cardTarget) cardTarget.classList.remove('target-highlight'); if (e.currentTarget.classList.contains('board-row')) e.currentTarget.classList.remove('drag-over'); };
    const handleDrop = (e) => {
        e.preventDefault(); document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over')); document.querySelectorAll('.target-highlight').forEach(el => el.classList.remove('target-highlight'));
        const index = e.dataTransfer.getData('text/plain');
        try { 
            const payload = JSON.parse(index); 
            if (payload.source === 'combat-zone' && window.engine) { 
                // Cek apakah yang ditarik adalah Attacker atau Blocker
                const isAttacker = window.engine.pendingAttackers.some(uid => uid == payload.uid);
                const isBlocker = window.engine.combatBlockers.some(b => b.blockerUid == payload.uid);

                if (isAttacker) window.engine.unstageAttacker(payload.uid);
                else if (isBlocker) window.engine.unstageBlocker(payload.uid);
                return; 
            } 
        } catch (err) {}
        if (!isNaN(parseInt(index)) && window.engine) { const cardTarget = e.target.closest('.card'); window.engine.playCard(parseInt(index), cardTarget ? cardTarget.dataset.uid : null); }
    };

    [pBoard, bBoard].forEach(board => { if (board) { board.addEventListener('dragover', handleDragOver); board.addEventListener('dragleave', handleDragLeave); board.addEventListener('drop', handleDrop); } });
    if (combatZone) {
        combatZone.addEventListener('dragover', (e) => { e.preventDefault(); combatZone.classList.add('drag-over'); });
        combatZone.addEventListener('dragleave', () => { combatZone.classList.remove('drag-over'); });
        combatZone.addEventListener('drop', (e) => { 
            e.preventDefault(); 
            combatZone.classList.remove('drag-over'); 
            const data = e.dataTransfer.getData('text/plain');
            try { 
                const payload = JSON.parse(data); 
                const targetWrapper = e.target.closest('.combat-unit-wrapper');

                if (payload.source === 'board' && window.engine) {
                    let attackerUid = targetWrapper ? targetWrapper.dataset.attackerUid : null;

                    // CASE 1: Player memblokir serangan musuh
                    if (attackerUid) {
                        const isBotAttacker = window.engine.pendingAttackers.some(uid => uid == attackerUid) && window.engine.botBoard.some(u => u.uid == attackerUid);
                        if (isBotAttacker) {
                            window.engine.stageBlocker(attackerUid, payload.uid);
                            return;
                        }
                    }

                    // CASE 2: Player menyerang (drop di zona kosong/bukan musuh)
                    window.engine.stageAttacker(payload.uid); 
                    return; 
                } 
            } catch (err) {} 
            if (!isNaN(parseInt(data)) && window.engine) { const cardTarget = e.target.closest('.card'); window.engine.playCard(parseInt(data), cardTarget ? cardTarget.dataset.uid : null); }
        });
        
        // FITUR KLIK UNTUK BATAL SERANG/BLOKIR
        combatZone.addEventListener('click', (e) => {
            const cardEl = e.target.closest('.card');
            if (cardEl && window.engine) {
                const uid = cardEl.dataset.uid;
                // Hanya bisa klik tarik mundur unit sendiri
                const isPlayerUnit = window.engine.playerBoard.some(u => u.uid == uid);
                if (isPlayerUnit) {
                    const isBlocker = window.engine.combatBlockers.some(b => b.blockerUid == uid);
                    if (isBlocker) window.engine.unstageBlocker(uid);
                    else window.engine.unstageAttacker(uid);
                }
            }
        });
    }
};

window.gameNav.startRoguelikeRun = (championId = null) => {
    if (RogueMechanics.hasSave()) { if (confirm("Ditemukan petualangan yang belum selesai. Lanjutkan?")) { RogueMechanics.loadRun(); const modeSel = document.getElementById('mode-selection-overlay'); if (modeSel) modeSel.style.display = 'none'; return; } else { if(!confirm("Hapus progress lama dan mulai baru?")) return; RogueMechanics.clearSave(); } }
    if (!championId) { renderRogueChampionSelect(); return; }
    const storyData = ROGUE_STORIES[championId]; if(!confirm(`Mulai petualangan sebagai ${storyData.name}?`)) return;
    
    const starterDeck = []; const mainChamp = allCards.find(c => c.id === championId);
    if (mainChamp) { starterDeck.push({...mainChamp, uid: Date.now()}); starterDeck.push({...mainChamp, uid: Date.now()+1}); }
    const regionCards = allCards.filter(c => c.faction === storyData.region && c.id !== championId && !c.type.includes('Champion'));
    for(let i=0; i<8; i++) starterDeck.push({...regionCards[Math.floor(Math.random() * regionCards.length)], uid: Date.now() + Math.random()});
    
    const botDeck = []; for(let i=0; i<20; i++) botDeck.push(allCards[Math.floor(Math.random() * allCards.length)]);
    RogueMechanics.startRun(starterDeck, storyData);
    const modeSel = document.getElementById('mode-selection-overlay'); if (modeSel) modeSel.style.display = 'none';
};

function showCardPreview(card, isUpgraded) {
    const overlay = document.createElement('div'); overlay.className = 'card-preview-overlay';
    let relatedCards = []; let initialIndex = 0;
    const getBaseChampId = (id) => { if (id.includes("-LV2")) return id.replace("-LV2", ""); if (id.endsWith("-S")) return id.replace("-S", ""); return id; };
    const baseId = getBaseChampId(card.id); const baseCard = window.allCards.find(c => c.id === baseId);
    if (baseCard && baseCard.type === "Champion") {
        const lv1 = baseCard; const lv2 = window.allCards.find(c => c.id === baseId + "-LV2"); const spell = window.allCards.find(c => c.id === baseId + "-S");
        if (lv1) relatedCards.push({ title: "Level 1", data: lv1 }); if (lv2) relatedCards.push({ title: "Level 2", data: lv2 }); if (spell) relatedCards.push({ title: "Spell", data: spell }); if (card.culture) relatedCards.push({ title: "Budaya", data: card, isLore: true });
        initialIndex = relatedCards.findIndex(r => r.data.id === card.id); if (initialIndex === -1) initialIndex = 0;
    }
    if (relatedCards.length === 0) { relatedCards.push({ title: "Info", data: card }); if (card.culture) relatedCards.push({ title: "Budaya", data: card, isLore: true }); }
    
    const tabsHTML = relatedCards.length > 1 ? `<div class="preview-tabs">${relatedCards.map((r, i) => `<button class="tab-btn ${i === initialIndex ? 'active' : ''}" data-idx="${i}">${r.title}</button>`).join('')}</div>` : '';
    const contentHTML = `<div class="preview-content-area">${relatedCards.map((r, i) => {
        if (r.isLore) return `<div class="preview-card-view ${i === initialIndex ? 'active' : ''}" id="p-view-${i}"><div class="lore-box"><h2>Lore & Budaya</h2><p><b>Suku:</b> ${r.data.culture.suku}</p><p><b>Bahasa:</b> ${r.data.culture.bahasa}</p><p><b>Asal Daerah:</b> ${r.data.culture.daerah}</p><p style="font-style: italic; color: #bdc3c7; border-top: 1px solid #333; padding-top: 10px;">${r.data.description}</p></div></div>`;
        else { const cardObj = { ...r.data, isUpgraded: (r.data.id === card.id ? isUpgraded : false) }; return `<div class="preview-card-view ${i === initialIndex ? 'active' : ''}" id="p-view-${i}">${window.createCardHTML(cardObj)}</div>`; }
    }).join('')}</div>`;

    overlay.innerHTML = `<div class="preview-wrapper">${tabsHTML}${contentHTML}<p style="color: white; margin-top: 30px; text-align: center; cursor: pointer; text-decoration: underline;">Klik di luar untuk tutup</p></div>`;
    overlay.onclick = (e) => { if (e.target === overlay || e.target.tagName === 'P') overlay.remove(); };
    overlay.querySelectorAll('.tab-btn').forEach(btn => { btn.onclick = (e) => { e.stopPropagation(); overlay.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active')); overlay.querySelectorAll('.preview-card-view').forEach(v => v.classList.remove('active')); btn.classList.add('active'); overlay.querySelector(`#p-view-${btn.dataset.idx}`).classList.add('active'); }; });
    document.body.appendChild(overlay);
}

window.showFullArt = (src) => {
    const overlay = document.createElement('div'); overlay.className = 'full-art-overlay'; overlay.onclick = () => overlay.remove(); overlay.innerHTML = `<img src="${src}">`; document.body.appendChild(overlay);
};

// ======================================================================
// HTML STRUKTUR BOARD LOR (MURNI CSS NATIVE & GRID)
// ======================================================================
function setupGameBoard() {
    const playScreen = document.getElementById('play-screen');
    if (!playScreen) return;

    playScreen.innerHTML = `
        <div class="game-wrapper">
            <div class="game-board-native">
                
                <!-- KIRI: NEXUS & INFO -->
                <div class="board-zone-left">
                    <div class="nexus-container">
                        <div id="bot-nexus" class="nexus-panel red">
                            <div id="bot-token" class="attack-token" style="display: none;">⚔️</div>
                            <span class="nexus-hp">20</span>
                        </div>
                    </div>
                    
                    <div class="nexus-container">
                        <div id="player-nexus" class="nexus-panel blue">
                            <div id="player-token" class="attack-token">⚔️</div>
                            <span class="nexus-hp">20</span>
                        </div>
                    </div>
                </div>

                <!-- TENGAH: ARENA BERMAIN -->
                <div class="board-zone-center">
                    <div class="hand-container bot-hand-area" id="bot-hand"></div>
                    
                    <div class="board-side bot-side">
                        <div id="bot-deck-visual" class="lor-deck bot-deck-pos"></div>
                        <div class="board-row" id="bot-board"></div>
                    </div>

                    <div class="combat-zone" id="combat-zone"></div>
                    <div class="stack-area" id="stack-ui-container"></div>

                    <div class="board-side player-side">
                        <div id="player-deck-visual" class="lor-deck player-deck-pos"></div>
                        <div class="board-row" id="player-board"></div>
                    </div>
                </div>

                <!-- KANAN: MANA & KONTROL -->
                <div class="board-zone-right" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px;">
                    
                    <!-- Bot Mana Area -->
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
                        <!-- Lingkaran Mana Bot -->
                        <div style="position: relative; width: 70px; height: 70px;">
                            <svg viewBox="0 0 70 70" style="position: absolute; transform: rotate(-90deg);">
                                <circle cx="35" cy="35" r="30" fill="rgba(0,0,0,0.5)" stroke="#2c3e50" stroke-width="6"/>
                                <circle id="bot-mana-circle" cx="35" cy="35" r="30" fill="none" stroke="#e74c3c" stroke-width="6" stroke-dasharray="188.5" stroke-dashoffset="0" style="transition: stroke-dashoffset 0.4s ease;"/>
                            </svg>
                            <div id="bot-mana-text" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; color: white;">0/0</div>
                        </div>
                        <!-- Spell Mana Bot -->
                        <div style="display: flex; gap: 6px;">
                            <div class="pip-spell bot-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                            <div class="pip-spell bot-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                            <div class="pip-spell bot-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                        </div>
                    </div>

                    <!-- Tombol Pass -->
                    <button id="btn-pass" class="btn-pass-custom" style="width: 100px; height: 100px; border-radius: 50%; border: 4px solid #c8aa6e; background: radial-gradient(circle, #2c3e50, #1e2328); color: white; font-weight: bold; font-size: 18px; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.6); z-index: 10; transition: transform 0.2s;">PASS</button>
                    
                    <!-- Player Mana Area -->
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
                        <!-- Lingkaran Mana Player -->
                        <div style="position: relative; width: 70px; height: 70px;">
                            <svg viewBox="0 0 70 70" style="position: absolute; transform: rotate(-90deg);">
                                <circle cx="35" cy="35" r="30" fill="rgba(0,0,0,0.5)" stroke="#2c3e50" stroke-width="6"/>
                                <circle id="player-mana-circle" cx="35" cy="35" r="30" fill="none" stroke="#3498db" stroke-width="6" stroke-dasharray="188.5" stroke-dashoffset="0" style="transition: stroke-dashoffset 0.4s ease;"/>
                            </svg>
                            <div id="player-mana-text" style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; color: white;">0/0</div>
                        </div>
                        <!-- Spell Mana Player -->
                        <div style="display: flex; gap: 6px;">
                            <div class="pip-spell player-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                            <div class="pip-spell player-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                            <div class="pip-spell player-pip-spell" style="width: 14px; height: 14px; background: #111; border: 2px solid #333; border-radius: 50%; transition: all 0.3s ease;"></div>
                        </div>
                    </div>

                </div>
                
                <div id="round-indicator" class="round-indicator">RONDE 1</div>
                
                <!-- PLAYER HAND DIPINDAHKAN KELUAR AGAR BISA BEBAS DI POJOK KANAN BAWAH -->
                <div id="player-hand"></div>
            </div>
        </div>
    `;

    const btnPass = document.getElementById('btn-pass');
    if (btnPass) {
        btnPass.onclick = () => {
            if (window.engine) {
                const botAttackers = window.engine.pendingAttackers.filter(uid => window.engine.botBoard.some(u => u.uid == uid));

                if (botAttackers.length > 0) {
                    // Player konfirmasi blokir, selesaikan pertarungan
                    btnPass.disabled = true;
                    window.engine.resolveCombatPhase(window.engine.combatBlockers).then(() => {
                        window.engine.nextRound();
                    });
                } else if (window.engine.pendingAttackers.length > 0) {
                    // Player melakukan serangan
                    btnPass.disabled = true;
                    window.engine.commitAttack();
                } else {
                    // Player pass
                    window.engine.nextRound();
                }
            }
        }
    };

    if (window.gameNav && window.gameNav.attachDragDropListeners) window.gameNav.attachDragDropListeners();
}

window.gameNav.animateDraw = (card, isPlayer, onComplete) => {
    // Animasi delay sederhana
    setTimeout(() => { if (onComplete) onComplete(); }, 100);
};

// ======================================================================
// FUNGSI RENDER GAME DENGAN RAINBOW CURVE (CSS NATIVE)
// ======================================================================
window.renderGame = () => {
    if (!window.engine) return;
    const eng = window.engine;
    
    // Helper untuk menyusun kartu menjadi lengkungan pelangi
    window.applyRainbowCurve = (containerId, isBot) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const cardsEl = container.querySelectorAll('.card');
        cardsEl.forEach((cardEl, i) => {
            const offset = i - (cardsEl.length - 1) / 2;
            const angle = offset * 4; // Rotasi derajat 
            const yPos = Math.abs(offset) * 2; // Posisi Y ke bawah
            cardEl.style.setProperty('--rot', `${isBot ? -angle : angle}deg`);
            cardEl.style.setProperty('--y', `${isBot ? -yPos : yPos}vh`);
        });
    };

    // Render Tangan Player
    const pHand = document.getElementById('player-hand');
    if (pHand) {
        pHand.innerHTML = eng.playerHand.map(c => createCardHTML(c)).join('');
        window.applyRainbowCurve('player-hand', false);
    }

    // Render Tangan Bot (MENGGUNAKAN UKURAN KARTU PASTI AGAR TIDAK RAKSASA)
    const bHand = document.getElementById('bot-hand');
    if (bHand) {
        bHand.innerHTML = eng.botHand.map(() => `
            <div class="card bot-card-back"></div>
        `).join('');
        window.applyRainbowCurve('bot-hand', true);
    }

    // Render Board Unit
    const activeBlockers = (eng.combatBlockers || []).map(b => b.blockerUid);

    const pBoard = document.getElementById('player-board');
    if (pBoard) pBoard.innerHTML = eng.playerBoard.filter(u => !eng.pendingAttackers.includes(u.uid) && !activeBlockers.includes(u.uid)).map(c => createCardHTML(c)).join('');

    const bBoard = document.getElementById('bot-board');
    if (bBoard) bBoard.innerHTML = eng.botBoard.filter(u => !eng.pendingAttackers.includes(u.uid) && !activeBlockers.includes(u.uid)).map(c => createCardHTML(c)).join('');

    // Render Combat Zone
    const combatZone = document.getElementById('combat-zone');
    if (combatZone) {
        const pAttackers = eng.pendingAttackers.filter(uid => eng.playerBoard.some(u => u.uid == uid)).map(uid => eng.playerBoard.find(u => u.uid == uid));
        const bAttackers = eng.pendingAttackers.filter(uid => eng.botBoard.some(u => u.uid == uid)).map(uid => eng.botBoard.find(u => u.uid == uid));
        
        const blockers = eng.combatBlockers || [];
        let botRowHTML = '';
        let playerRowHTML = '';

        if (pAttackers.length > 0) {
            botRowHTML = pAttackers.map(attacker => {
                const bInfo = blockers.find(b => b.attackerUid == attacker.uid);
                const bCard = bInfo ? eng.botBoard.find(u => u.uid == bInfo.blockerUid) : null;
                return `<div class="combat-unit-wrapper bot-wrapper" data-attacker-uid="${attacker.uid}">${bCard ? createCardHTML(bCard) : ''}</div>`;
            }).join('');

            playerRowHTML = pAttackers.map((c, index) => {
                const isScout = c.keywords && c.keywords.includes("Scout");
                const badgeColor = isScout ? "#3498db" : "#e74c3c"; 
                return `<div class="combat-unit-wrapper player-wrapper" data-attacker-uid="${c.uid}">${createCardHTML(c)}<div class="attack-order-badge" style="background: ${badgeColor}; border-color: ${isScout ? '#2980b9' : 'white'};">${index + 1}</div></div>`;
            }).join('');
        } else if (bAttackers.length > 0) {
            botRowHTML = bAttackers.map((c, index) => {
                return `<div class="combat-unit-wrapper bot-wrapper" data-attacker-uid="${c.uid}">${createCardHTML(c)}<div class="attack-order-badge" style="background: #e74c3c; border-color: white;">${index + 1}</div></div>`;
            }).join('');

            playerRowHTML = bAttackers.map(attacker => {
                const bInfo = blockers.find(b => b.attackerUid == attacker.uid);
                const bCard = bInfo ? eng.playerBoard.find(u => u.uid == bInfo.blockerUid) : null;
                return `<div class="combat-unit-wrapper player-wrapper" data-attacker-uid="${attacker.uid}">${bCard ? createCardHTML(bCard) : ''}</div>`;
            }).join('');
        }

        combatZone.innerHTML = `
            <div class="combat-row bot-combat-row">
                ${botRowHTML}
            </div>
            <div class="combat-divider"></div>
            <div class="combat-row player-combat-row">
                ${playerRowHTML}
            </div>
        `;
    }

    // Update HP & Mana
    const pManaText = document.getElementById('player-mana-text');
    if (pManaText) pManaText.innerText = `${eng.playerMana}/${eng.playerMaxMana}`;
    
    const pManaCircle = document.getElementById('player-mana-circle');
    if (pManaCircle) {
        const percent = Math.min(eng.playerMana / 10, 1);
        pManaCircle.style.strokeDashoffset = 188.5 - (188.5 * percent);
    }

    document.querySelectorAll('.player-pip-spell').forEach((pip, index) => {
        if (index < eng.playerSpellMana) {
            pip.style.background = '#9b59b6'; pip.style.borderColor = '#d2b4de'; pip.style.boxShadow = '0 0 8px #9b59b6';
        } else {
            pip.style.background = '#111'; pip.style.borderColor = '#333'; pip.style.boxShadow = 'none';
        }
    });

    const bManaText = document.getElementById('bot-mana-text');
    if (bManaText) bManaText.innerText = `${eng.botMana}/${eng.botMaxMana}`;
    
    const bManaCircle = document.getElementById('bot-mana-circle');
    if (bManaCircle) {
        const percent = Math.min(eng.botMana / 10, 1);
        bManaCircle.style.strokeDashoffset = 188.5 - (188.5 * percent);
    }

    document.querySelectorAll('.bot-pip-spell').forEach((pip, index) => {
        if (index < eng.botSpellMana) {
            pip.style.background = '#9b59b6'; pip.style.borderColor = '#d2b4de'; pip.style.boxShadow = '0 0 8px #9b59b6';
        } else {
            pip.style.background = '#111'; pip.style.borderColor = '#333'; pip.style.boxShadow = 'none';
        }
    });

    const pHp = document.querySelector('#player-nexus .nexus-hp'); if (pHp) pHp.innerText = eng.playerHP;
    const bHp = document.querySelector('#bot-nexus .nexus-hp'); if (bHp) bHp.innerText = eng.botHP;

    // Update Token
    const pToken = document.getElementById('player-token');
    const bToken = document.getElementById('bot-token');
    if (pToken && bToken && window.engine) {
        pToken.style.display = window.engine.attackToken === 'player' ? 'flex' : 'none';
        bToken.style.display = window.engine.attackToken === 'bot' ? 'flex' : 'none';
    }

    // Update Tombol Pass
    const btnPass = document.getElementById('btn-pass');
    if (btnPass) {
        const botAttackers = eng.pendingAttackers.filter(uid => eng.botBoard.some(u => u.uid == uid));

        if (botAttackers.length > 0) {
            // Bot sedang menyerang, giliran player untuk blokir
            btnPass.disabled = false;
            btnPass.classList.add('attack-mode'); // Warna merah
            btnPass.innerText = "CONFIRM";
            btnPass.title = "KONFIRMASI BLOKIR";
        } else if (eng.attackToken === 'bot' && eng.pendingAttackers.length === 0) {
            // Giliran bot, tapi belum menyerang
            btnPass.disabled = true; btnPass.classList.remove('attack-mode'); btnPass.innerText = "..."; btnPass.title = "GILIRAN MUSUH";
        } else {
            // Giliran player
            btnPass.disabled = false;
            if (eng.pendingAttackers.length > 0) { btnPass.classList.add('attack-mode'); btnPass.innerText = "ATTACK"; btnPass.title = "LAKUKAN SERANGAN"; } 
            else { btnPass.classList.remove('attack-mode'); btnPass.innerText = "PASS"; btnPass.title = "LEWATI GILIRAN"; }
        }
    }

    [...eng.playerBoard, ...eng.botBoard].forEach(u => { if (u.isTransforming) delete u.isTransforming; });
};

window.renderBotBoard = window.renderGame;

document.body.addEventListener('click', () => { AudioManager.playMenuMusic(); }, { once: true });
document.getElementById('btn-mute').onclick = () => { const isMuted = AudioManager.toggleMute(); document.getElementById('btn-mute').innerText = isMuted ? '🔇' : '🔊'; };
document.getElementById('volume-slider').oninput = (e) => { AudioManager.setVolume(e.target.value); };
document.getElementById('btn-next-song').onclick = () => { AudioManager.nextTrack(); };

function initParticles() {
    const container = document.body;
    setInterval(() => {
        if (!document.getElementById('home-screen').classList.contains('active')) return;
        const p = document.createElement('div'); p.className = 'particle';
        const size = Math.random() * 8 + 4; const left = Math.random() * 100; const duration = Math.random() * 10 + 10; 
        p.style.width = `${size}px`; p.style.height = `${size}px`; p.style.left = `${left}%`; p.style.bottom = '-20px'; p.style.animationDuration = `${duration}s`;
        const colors = ['rgba(255,255,255,0.4)', 'rgba(10, 200, 185, 0.3)', 'rgba(200, 170, 110, 0.3)'];
        p.style.background = `radial-gradient(circle, ${colors[Math.floor(Math.random()*colors.length)]} 0%, rgba(0,0,0,0) 70%)`;
        container.appendChild(p); setTimeout(() => p.remove(), duration * 1000);
    }, 500); 
}

initParticles();
refreshUI();
renderSavedDecks();
setupGameBoard(); 
document.body.classList.add('show-home-bg');
console.log("Game berhasil diinisialisasi.");
    } catch (error) {
        console.error("CRITICAL ERROR IN MAIN.JS:", error);
        alert("Terjadi kesalahan fatal saat memuat game. Cek console untuk detail.");
    }
});