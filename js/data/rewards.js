export const REWARD_TRACKS = {
    "Jawa Barat": generateRewardTrack("Ciung Wanara", "Hutan Larangan"),
    "Jawa Tengah": generateRewardTrack("Gatotkaca", "Candi Borobudur"),
    "Jawa Timur": generateRewardTrack("Sura", "Reog Ponorogo"),
    "Sumatera": generateRewardTrack("Malin Kundang", "Danau Toba")
};

/**
 * Fungsi Helper untuk membuat jalur hadiah hingga level 100 secara otomatis.
 */
function generateRewardTrack(championName, cardBackName) {
    const track = [];
    let currentXP = 0;

    // Pola Hadiah Berulang (Level 1-99)
    const rewardsPattern = [
        { name: "Kapsul Perunggu", icon: "📦" },
        { name: "Wildcard Common", icon: "⚪" },
        { name: "Peti Perak", icon: "⚱️" },
        { name: "Wildcard Rare", icon: "🔵" },
        { name: "Kapsul Emas", icon: "💰" },
        { name: "Wildcard Epic", icon: "🟣" },
        { name: "Peti Berlian", icon: "💎" },
        { name: `Champion Wildcard`, icon: "👑" },
        { name: "Peti Platinum", icon: "🏆" },
        { name: "2500 Shards", icon: "✨" }
    ];

    for (let lvl = 1; lvl <= 100; lvl++) {
        // Kenaikan XP per level (Semakin tinggi level, semakin besar XP yang dibutuhkan)
        // Level 1-10: +500 XP
        // Level 11-50: +1000 XP
        // Level 51-100: +2000 XP
        let xpIncrement = 500;
        if (lvl > 10) xpIncrement = 1000;
        if (lvl > 50) xpIncrement = 2000;
        
        currentXP += xpIncrement;

        let rewardData = rewardsPattern[(lvl - 1) % rewardsPattern.length];
        
        // Hadiah Spesial di Level Tertentu
        if (lvl === 4) rewardData = { name: `Champion: ${championName}`, icon: "🦸" };
        if (lvl === 50) rewardData = { name: "Card Back: Edisi Emas", icon: "🌟" };
        if (lvl === 100) rewardData = { name: `Card Back: ${cardBackName}`, icon: "🎴" };

        track.push({
            lvl: lvl,
            xp: currentXP,
            reward: rewardData.name,
            icon: rewardData.icon
        });
    }
    return track;
}