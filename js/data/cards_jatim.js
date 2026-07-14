export const cardsJatim = [];

const jatimKW = ["Fury", "Overwhelm", "Challenger", "Brash", "Regeneration"];

// --- CHAMPIONS ---

// 1. SURA (JT-001) - Penguasa Air
cardsJatim.push(
    { id: "JT-001", name: "Sura", type: "Champion", faction: "Jawa Timur", cost: 3, stats: { atk: 4, hp: 3 }, keywords: ["Fury"], description: "Level Up: Aku telah membunuh 2 unit musuh." },
    { id: "JT-001-LV2", name: "Sura (Level 2)", type: "Champion", faction: "Jawa Timur", cost: 3, stats: { atk: 5, hp: 4 }, keywords: ["Fury", "Overwhelm"], description: "Saat membunuh musuh, berikan rekan di tangan +1|+1." }
    ,{
        id: "JT-001-S", name: "Sura's Bite", type: "Spell", faction: "Jawa Timur", cost: 2, stats: null, keywords: ["Fast"],
        description: "Unit rekan menyerang (Strike) unit musuh. Masukkan 1 Sura ke dek."
    }
);

// 2. BAYA (JT-002) - Penjaga Daratan
cardsJatim.push(
    { id: "JT-002", name: "Baya", type: "Champion", faction: "Jawa Timur", cost: 3, stats: { atk: 3, hp: 4 }, keywords: ["Tough"], description: "Level Up: Aku telah bertahan dari 4+ damage." },
    { id: "JT-002-LV2", name: "Baya (Level 2)", type: "Champion", faction: "Jawa Timur", cost: 3, stats: { atk: 4, hp: 5 }, keywords: ["Tough", "Regeneration"], description: "Rekan dengan Fury mendapatkan +1|+1 saat menyerang." }
    ,{
        id: "JT-002-S", name: "Baya's Scale", type: "Spell", faction: "Jawa Timur", cost: 2, stats: null, keywords: ["Burst"],
        description: "Berikan unit rekan +0|+3 dan Tough ronde ini. Masukkan 1 Baya ke dek."
    }
);

// 3. PRABU KLANA SEWANDANA (JT-003) - Sang Raja Reog
cardsJatim.push(
    { 
        id: "JT-003", 
        name: "Klana Sewandana", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 4, 
        stats: { atk: 4, hp: 4 }, 
        keywords: ["Challenger"], 
        description: "Saat menyerang: Stun musuh terlemah. Level Up: Aku telah melihatmu melakukan Stun pada 3+ musuh." 
    },
    { 
        id: "JT-003-LV2", 
        name: "Klana Sewandana (Level 2)", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 4, 
        stats: { atk: 5, hp: 5 }, 
        keywords: ["Challenger", "Overwhelm"], 
        description: "Saat menyerang: Panggil 'Dhadak Merak' (4|4) yang sedang menyerang. Musuh yang di-Stun terkena 2 damage." 
    },
    {
        id: "JT-003-S", name: "Klana's Whip", type: "Spell", faction: "Jawa Timur", cost: 3, stats: null, keywords: ["Fast"],
        description: "Stun satu unit musuh. Jika sudah Stun, berikan 3 damage. Masukkan 1 Klana Sewandana ke dek."
    }
);

// 4. LEMBU SURA (JT-004) - Amukan Kelud
cardsJatim.push(
    { 
        id: "JT-004", 
        name: "Lembu Sura", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 6, 
        stats: { atk: 6, hp: 5 }, 
        keywords: ["Overwhelm", "Fury"], 
        description: "Level Up: Aku mati (Last Breath). Aku akan bangkit kembali di ronde berikutnya sebagai Level 2." 
    },
    { 
        id: "JT-004-LV2", 
        name: "Lembu Sura (Sumpah Kelud)", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 6, 
        stats: { atk: 8, hp: 4 }, 
        keywords: ["Overwhelm", "Fearsome"], 
        description: "Ronde Mulai: Berikan 1 damage ke SEMUA unit lain (Erupsi Kelud)." 
    },
    {
        id: "JT-004-S", name: "Lembu's Eruption", type: "Spell", faction: "Jawa Timur", cost: 5, stats: null, keywords: ["Slow"],
        description: "Berikan 2 damage ke semua unit (rekan dan musuh). Masukkan 1 Lembu Sura ke dek."
    }
);

// 5. KEONG MAS (JT-005) - Putri Candra Kirana
cardsJatim.push(
    { 
        id: "JT-005", 
        name: "Keong Mas", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 2, 
        stats: { atk: 1, hp: 4 }, 
        keywords: ["Regeneration"], 
        description: "Recall aku untuk memanggil 'Putri Candra Kirana' (Level 2). Level Up: Aku telah di-Recall atau kembali ke tangan." 
    },
    { 
        id: "JT-005-LV2", 
        name: "Putri Candra Kirana", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 2, 
        stats: { atk: 4, hp: 4 }, 
        keywords: ["Elusive", "SpellShield"], 
        description: "Saat aku dipanggil: Berikan semua rekan di papan +1|+1." 
    },
    {
        id: "JT-005-S", name: "Keong's Shell", type: "Spell", faction: "Jawa Timur", cost: 3, stats: null, keywords: ["Burst"],
        description: "Berikan SpellShield dan +0|+2 ke unit rekan. Masukkan 1 Keong Mas ke dek."
    }
);

// 6. CHAMPION BARU: DAMAR WULAN (JT-006)
cardsJatim.push(
    { 
        id: "JT-006", 
        name: "Damar Wulan", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 4, 
        stats: { atk: 4, hp: 3 }, 
        keywords: ["Quick Attack"], 
        description: "Saat menyerang: Berikan aku +2|+0 jika musuh memiliki HP lebih besar dariku. Level Up: Aku telah membunuh unit dengan HP 5+." 
    },
    { 
        id: "JT-006-LV2", 
        name: "Prabu Brawijaya", 
        type: "Champion", 
        faction: "Jawa Timur", 
        cost: 4, 
        stats: { atk: 5, hp: 4 }, 
        keywords: ["Double Attack", "Overwhelm"], 
        description: "Ronde Mulai: Ciptakan 'Gada Besi Kuning' di tangan." 
    },
    {
        id: "JT-006-S", name: "Damar's Mace", type: "Spell", faction: "Jawa Timur", cost: 2, stats: null, keywords: ["Burst"],
        description: "Berikan unit rekan +3|+0 ronde ini. Masukkan 1 Damar Wulan ke dek."
    }
);

// --- UNIT & SPELL PENDUKUNG KHUSUS ---
cardsJatim.push(
    {
        id: "JT-UNIT-001", name: "Patih Gajah Mada", type: "Unit", faction: "Jawa Timur", cost: 8, stats: { atk: 8, hp: 8 }, keywords: ["Overwhelm", "Tough"],
        description: "Play (Sumpah Palapa): Jika kamu menyerang ronde ini, berikan semua rekan lain +2|+2."
    },
    {
        id: "JT-UNIT-002", name: "Minak Jinggo", type: "Unit", faction: "Jawa Timur", cost: 5, stats: { atk: 6, hp: 4 }, keywords: ["Challenger"],
        description: "Last Breath: Ciptakan 'Gada Wesi Kuning' di tangan lawan (Trap: Mengurangi mana mereka)."
    },
    {
        id: "JT-UNIT-003", name: "Ken Arok", type: "Unit", faction: "Jawa Timur", cost: 3, stats: { atk: 4, hp: 2 }, keywords: ["Fearsome"],
        description: "Play: Korbankan 1 rekan untuk mendapatkan +2|+2."
    },
    {
        id: "JT-SPELL-001", name: "Keris Mpu Gandring", type: "Spell", faction: "Jawa Timur", cost: 3, stats: null,
        description: "Bunuh satu unit rekan untuk membunuh satu unit musuh."
    },
    {
        id: "JT-TRAP-001", name: "Gada Wesi Kuning", type: "Spell", faction: "Jawa Timur", cost: 2, stats: null, keywords: ["Fleeting"],
        description: "Trap: Saat berada di tangan, kurangi 1 Mana pemiliknya di awal ronde. Mainkan untuk membuang kartu ini."
    },
    {
        id: "JT-TOKEN-MERAK", name: "Dhadak Merak", type: "Unit", faction: "Jawa Timur", cost: 4, stats: { atk: 4, hp: 4 }, keywords: ["Overwhelm", "Ephemeral"],
        description: "Reog raksasa yang dipanggil Klana Sewandana."
    },
    {
        id: "JT-SPELL-GADA", name: "Gada Besi Kuning", type: "Spell", faction: "Jawa Timur", cost: 1, stats: null, keywords: ["Burst", "Fleeting"],
        description: "Berikan unit +2|+0 dan Overwhelm ronde ini."
    },
    {
        id: "JT-SPELL-RALLY", name: "Seruan Perang", type: "Spell", faction: "Jawa Timur", cost: 4, stats: null, keywords: ["Slow", "Rally"],
        description: "Dapatkan Token Serangan."
    }
);

// FOLLOWERS GENERIK (Sisa Slot)
for (let i = 10; i <= 40; i++) {
    const isSpell = i % 8 === 0;
    cardsJatim.push({
        id: `JT-${i.toString().padStart(3, '0')}`,
        name: isSpell ? `Mantra Kediri ${i}` : `Prajurit Jaranan ${i}`,
        type: isSpell ? "Spell" : "Unit",
        faction: "Jawa Timur",
        cost: (i % 6) + 1,
        stats: isSpell ? null : { atk: (i % 5) + 2, hp: (i % 4) + 1 },
        keywords: [jatimKW[i % jatimKW.length]],
        description: isSpell ? "Efek magis Jawa Timur." : "Unit petarung berani."
    });
}