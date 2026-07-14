import { RARITY } from '../data/constants.js';
// Pastikan tidak ada import ke main.js di sini

/**
 * Merender objek data kartu menjadi HTML string yang kaya visual.
 * @param {Object} card - Objek kartu dari database.
 * @returns {string} HTML String.
 */
export function createCardHTML(card) {
    // 1. Tentukan Identitas Kartu
    const isChamp = card.type === "Champion";
    const rarityColor = RARITY[card.rarity]?.color || '#bdc3c7';
    const isUpgraded = card.isUpgraded === true;
    const isSupporting = card.isSupporting === true; // Cek properti sementara
    
    // Path Gambar (Gunakan properti img jika ada, atau fallback ke ID)
    const imagePath = card.img ? `assets/images/cards/${card.img}` : `assets/images/cards/${card.id}.jpeg`;

    // 2. Pembersihan & Pengolahan Deskripsi (Keyword Highlighting)
    // Mencari kata kunci tertentu dan membungkusnya dengan tag <strong> agar tebal
    let description = card.description || "";
    const keywordsToHighlight = [
        "Play:", "Strike:", "Support:", "Last Breath:", "Level Up:", 
        "Santun:", "Gotong Royong:", "Tough:", "Lifesteal:", "Overwhelm:", "Quick Attack:", "Double Attack:",
        "Challenger", "Elusive", "Fearsome", "Ephemeral", "Scout"
    ];

    keywordsToHighlight.forEach(kw => {
        const regex = new RegExp(`(${kw})`, "g");
        description = description.replace(regex, `<strong class="kw-text">$1</strong>`);
    });

    // 3. Render Badges Keywords (Badge kecil di bawah nama)
    const badgesHTML = (card.keywords && card.keywords.length > 0)
        ? `<div class="card-badges">
            ${card.keywords.map(kw => `<span class="badge badge-${kw.replace(/\s+/g, '-').toLowerCase()}">${kw}</span>`).join('')}
           </div>`
        : '';

    // 4. Tentukan Efek Visual Upgrade
    let effectHTML = '';
    if (isUpgraded) {
        // Fallback rarity logic jika data rarity kosong
        const rarity = card.rarity || (isChamp ? 'CHAMPION' : (card.cost >= 6 ? 'EPIC' : (card.cost >= 4 ? 'RARE' : 'COMMON')));
        
        if (rarity === 'CHAMPION') effectHTML = `<div class="effect-champion"></div>`;
        else if (rarity === 'EPIC') effectHTML = `<div class="effect-epic"></div>`;
        else if (rarity === 'RARE') effectHTML = `<div class="effect-rare"></div>`;
        else effectHTML = `<div class="effect-common"></div>`;
    }

    // 5. Ikon Faksi (Kanan Atas)
    const factionSlug = card.faction ? card.faction.toLowerCase().replace(/\s+/g, '_') : '';
    const factionIconHTML = factionSlug ? `
        <div class="card-faction-icon" title="${card.faction}">
            <img src="assets/images/factions/${factionSlug}.png" alt="${card.faction}" onerror="this.style.display='none'">
        </div>
    ` : '';

    // 6. Cek Kehadiran Barrier
    const hasBarrier = card.keywords && card.keywords.includes("Barrier");
    const hasSantun = card.keywords && card.keywords.includes("Santun");
    const hasGotongRoyong = card.keywords && card.keywords.includes("Gotong Royong");
    const hasTough = card.keywords && card.keywords.includes("Tough");
    const hasFearsome = card.keywords && card.keywords.includes("Fearsome");
    const hasElusive = card.keywords && card.keywords.includes("Elusive");
    
    // 7. Cek Kehadiran Item Penguat (Mode Rogue)
    const itemBadgeHTML = card.itemName ? `<div style="position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: #8e44ad; color: white; padding: 3px 12px; border-radius: 12px; font-size: 10px; font-weight: bold; border: 2px solid #d2b4de; z-index: 10; box-shadow: 0 4px 10px rgba(0,0,0,0.8); white-space: nowrap; text-transform: uppercase; letter-spacing: 1px;">✨ ${card.itemName}</div>` : '';

    // 4. Struktur Template HTML
    return `
        <div class="card ${isChamp ? 'card-champion' : ''} ${isUpgraded ? 'card-upgraded' : ''} ${card.isTransforming ? 'transform-active' : ''} ${isSupporting ? 'is-supporting' : ''}" 
             data-id="${card.id}" 
             data-uid="${card.uid || ''}"
             draggable="true"
             data-rarity="${card.rarity}"
             style="--rarity-color: ${rarityColor}">
            
            ${itemBadgeHTML}
            ${effectHTML}
            ${hasBarrier ? `<div class="barrier-effect"></div>` : ''}
            ${hasSantun ? `<div class="santun-effect"></div>` : ''}
            ${hasGotongRoyong ? `<div class="gotong-royong-effect"></div>` : ''}
            ${hasTough ? `<div class="tough-effect"></div>` : ''}
            ${hasFearsome ? `<div class="fearsome-effect"></div>` : ''}
            ${hasElusive ? `<div class="elusive-effect"></div>` : ''}
            
            <div class="card-mana">${card.cost}</div>
            ${factionIconHTML}

            <div class="card-art">
                <img src="${imagePath}" alt="${card.name}" loading="lazy"
                     draggable="false"
                     style="cursor: zoom-in;"
                     onclick="event.stopPropagation(); window.showFullArt(this.src)" 
                     onerror="if(this.src.endsWith('.jpeg')){ this.src = this.src.replace('.jpeg', '.jpg'); } else { this.style.display='none'; this.nextElementSibling.style.display='flex'; }">
                
                <!-- Fallback jika gambar tidak ada (Background Gelap) -->
                <div class="card-art-fallback" style="display: none;"></div>

                <!-- Deskripsi Overlay (Muncul di gambar maupun fallback) -->
                <div style="position: absolute; bottom: 0; left: 0; width: 100%; padding: 6px 2px; background: linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 60%, transparent 100%); display: flex; justify-content: center; align-items: flex-end; min-height: 30px; z-index: 2; pointer-events: none;">
                    <div style="font-size: 9px; line-height: 1.1; color: #fff; text-align: center; text-shadow: 1px 1px 2px black;">
                        ${description}
                    </div>
                </div>
            </div>

            <div class="card-body">
                <h4 class="card-title">${card.name}</h4>
                ${badgesHTML}
                <div class="card-description">
                    ${description}
                </div>
            </div>

            ${card.stats ? `
                <div class="card-stats">
                    <div class="stat-box atk">${card.stats.atk}</div>
                    <div class="stat-box hp">${card.stats.hp}</div>
                </div>
            ` : `
                <div class="card-type-label">${card.type}</div>
            `}

            ${isChamp && !isUpgraded ? `<div class="champ-shimmer"></div>` : ''} 
        </div>
    `;
}