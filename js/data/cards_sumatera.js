export const cardsSumatera = [];

// ==========================================
// 1. EQUIPMENT & EXISTING
// ==========================================
// 1. BADIK TUMBUK LADA (SM-EQ-001)
cardsSumatera.push(
    {
        id: "SM-EQ-001",
        name: "Badik Tumbuk Lada",
        type: "Equipment",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 3, hp: 0 },
        keywords: ["Overwhelm"],
        description: "Equipment. Berikan unit +3|+0 dan Overwhelm."
    }
);

// ==========================================
// 2. CHAMPION: MALIN KUNDANG (SM-CH-001) - Kutukan
// ==========================================
cardsSumatera.push(
    {
        id: "SM-CH-001",
        name: "Malin Kundang",
        type: "Champion",
        faction: "Sumatera",
        culture: {
            suku: "Minangkabau",
            daerah: "Sumatera Barat",
            bahasa: "Minang"
        },
        cost: 8,
        stats: { atk: 6, hp: 6 },
        keywords: [],
        description: "Play: Ubah satu unit musuh terkuat menjadi 'Batu' (0|8 Landmark)."
    },
    {
        id: "SM-CH-001-LV2",
        name: "Malin Kundang (Si Anak Durhaka)",
        type: "Champion",
        faction: "Sumatera",
        cost: 8,
        stats: { atk: 7, hp: 7 },
        keywords: ["Overwhelm", "Fearsome"],
        description: "Attack: Ubah unit yang memblokirku menjadi 'Batu'."
    },
    {
        id: "SM-TOKEN-BATU",
        name: "Batu",
        type: "Landmark",
        faction: "Sumatera",
        cost: 0,
        stats: { atk: 0, hp: 8 },
        keywords: [],
        description: "Terkutuk menjadi batu. Tidak bisa menyerang atau memblokir."
    },
    {
        id: "SM-CH-001-S", name: "Malin's Doom", type: "Spell", faction: "Sumatera", cost: 6, stats: null, keywords: ["Slow"],
        description: "Ubah unit musuh menjadi Batu (0|8). Masukkan 1 Malin Kundang ke dek."
    }
);

// ==========================================
// 3. CHAMPION: SI PAHIT LIDAH (SM-CH-002) - Traps
// ==========================================
cardsSumatera.push(
    {
        id: "SM-CH-002",
        name: "Si Pahit Lidah",
        type: "Champion",
        faction: "Sumatera",
        cost: 4,
        stats: { atk: 4, hp: 3 },
        keywords: ["Fearsome"],
        description: "Nexus Strike: Tanam 2 'Sumpah Serapah' di tumpukan kartu (deck) musuh. Level Up: Musuh telah menarik 3+ kartu Jebakan."
    },
    {
        id: "SM-CH-002-LV2",
        name: "Serunting Sakti",
        type: "Champion",
        faction: "Sumatera",
        cost: 4,
        stats: { atk: 5, hp: 4 },
        keywords: ["Fearsome", "Quick Attack"],
        description: "Saat musuh menarik kartu Jebakan, berikan 2 damage ke Nexus musuh."
    },
    {
        id: "SM-SPELL-001",
        name: "Sumpah Serapah",
        type: "Spell",
        faction: "Sumatera",
        cost: 1,
        stats: null,
        keywords: ["Trap"], // Keyword khusus logic trap
        description: "Trap: Saat ditarik, berikan 1 damage ke Nexus pemiliknya dan tanam 1 Sumpah Serapah lagi."
    },
    {
        id: "SM-CH-002-S", name: "Pahit Lidah's Word", type: "Spell", faction: "Sumatera", cost: 3, stats: null, keywords: ["Fast"],
        description: "Bunuh unit musuh dengan Power 3 atau kurang. Masukkan 1 Si Pahit Lidah ke dek."
    }
);

// ==========================================
// 4. CHAMPION: PUTRI HIJAU (SM-CH-003) - Defense
// ==========================================
cardsSumatera.push(
    {
        id: "SM-CH-003",
        name: "Putri Hijau",
        type: "Champion",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 1, hp: 5 },
        keywords: ["Regeneration"],
        description: "Round Start: Pulihkan 2 HP Nexus kita. Level Up: Kita telah memulihkan total 6+ HP."
    },
    {
        id: "SM-CH-003-LV2",
        name: "Putri Hijau (Benteng Deli)",
        type: "Champion",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 2, hp: 6 },
        keywords: ["Regeneration"],
        description: "Round Start: Ciptakan 'Meriam Puntung' di papan jika belum ada."
    },
    {
        id: "SM-TOKEN-MERIAM",
        name: "Meriam Puntung",
        type: "Unit",
        faction: "Sumatera",
        cost: 2,
        stats: { atk: 0, hp: 4 },
        keywords: ["Immobile", "Tough"], // Immobile: Tidak bisa serang/blok (perlu logic nanti)
        description: "Round Start: Berikan 2 damage ke musuh terkuat."
    },
    {
        id: "SM-CH-003-S", name: "Putri's Barrier", type: "Spell", faction: "Sumatera", cost: 4, stats: null, keywords: ["Burst"],
        description: "Sembuhkan Nexus 3 HP dan berikan Barrier ke unit rekan. Masukkan 1 Putri Hijau ke dek."
    }
);

// ==========================================
// 5. CHAMPION: HANG TUAH (SM-CH-004) - Duelist
// ==========================================
cardsSumatera.push(
    {
        id: "SM-CH-004",
        name: "Hang Tuah",
        type: "Champion",
        faction: "Sumatera",
        cost: 5,
        stats: { atk: 5, hp: 4 },
        keywords: ["Quick Attack"],
        description: "Play: Jika kamu memiliki 'Keris Taming Sari', equip kartu itu. Level Up: Aku telah membunuh unit musuh dengan Power 5+."
    },
    {
        id: "SM-CH-004-LV2",
        name: "Laksamana Hang Tuah",
        type: "Champion",
        faction: "Sumatera",
        cost: 5,
        stats: { atk: 6, hp: 5 },
        keywords: ["Double Attack"],
        description: "Saat aku membunuh musuh, Rally (Dapatkan token serangan lagi)."
    },
    {
        id: "SM-EQ-002",
        name: "Keris Taming Sari",
        type: "Equipment",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 2, hp: 1 },
        keywords: ["Quick Attack"],
        description: "Equipment Legendaris. Pemiliknya tidak bisa mati saat menyerang (Immortal attacking)."
    },
    {
        id: "SM-CH-004-S", name: "Hang Tuah's Duel", type: "Spell", faction: "Sumatera", cost: 2, stats: null, keywords: ["Fast"],
        description: "Berikan unit rekan +2|+0 dan Quick Attack ronde ini. Masukkan 1 Hang Tuah ke dek."
    }
);

// ==========================================
// 7. CHAMPION: SI PITUNG (SM-CH-005) - Jawara Betawi
// ==========================================
cardsSumatera.push(
    {
        id: "SM-CH-005",
        name: "Si Pitung",
        type: "Champion",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 4, hp: 2 },
        keywords: ["Quick Attack"],
        description: "Tidak bisa diblokir oleh musuh dengan Power lebih kecil dariku. Level Up: Aku telah memberikan 8+ damage ke Nexus musuh."
    },
    {
        id: "SM-CH-005-LV2",
        name: "Si Pitung (Robin Hood)",
        type: "Champion",
        faction: "Sumatera",
        cost: 3,
        stats: { atk: 5, hp: 3 },
        keywords: ["Quick Attack", "Double Attack"],
        description: "Tidak bisa diblokir oleh musuh dengan Power lebih kecil dariku. Nexus Strike: Curi 1 Gold/Mana dari musuh (Visual)."
    },
    {
        id: "SM-CH-005-S", name: "Pitung's Vanish", type: "Spell", faction: "Sumatera", cost: 3, stats: null, keywords: ["Burst"],
        description: "Berikan unit rekan Elusive ronde ini. Masukkan 1 Si Pitung ke dek."
    }
);

// ==========================================
// 6. UNIT & SPELL PENDUKUNG (FOLLOWERS)
// ==========================================
cardsSumatera.push(
    {
        id: "SM-UNIT-001", name: "Harimau Sumatera", type: "Unit", faction: "Sumatera", cost: 3, stats: { atk: 4, hp: 2 }, keywords: ["Fearsome", "Support"],
        description: "Support: Berikan rekan yang didukung Fearsome ronde ini."
    },
    {
        id: "SM-UNIT-002", name: "Orang Bunian", type: "Unit", faction: "Sumatera", cost: 2, stats: { atk: 2, hp: 1 }, keywords: ["Elusive"],
        description: "Play: Tanam 1 'Sumpah Serapah' di deck musuh."
    },
    {
        id: "SM-UNIT-003", name: "Hulubalang Melayu", type: "Unit", faction: "Sumatera", cost: 4, stats: { atk: 3, hp: 4 }, keywords: ["Challenger", "Support"],
        description: "Support: Berikan rekan di kananku +1|+1."
    },
    {
        id: "SM-SPELL-002", name: "Tari Piring", type: "Spell", faction: "Sumatera", cost: 2, stats: null, keywords: ["Burst"],
        description: "Berikan unit rekan +2|+0 dan Quick Attack ronde ini."
    },
    {
        id: "SM-SPELL-003", name: "Racun Berbisa", type: "Spell", faction: "Sumatera", cost: 1, stats: null, keywords: ["Fast"],
        description: "Berikan 2 damage ke unit musuh. Jika itu membunuhnya, tanam 3 Trap di deck musuh."
    },
    {
        id: "SM-SPELL-004", name: "Jurus Silat", type: "Spell", faction: "Sumatera", cost: 3, stats: null, keywords: ["Burst"],
        description: "Berikan Double Attack kepada satu unit rekan ronde ini."
    },
    {
        id: "SM-LAND-001", name: "Danau Toba", type: "Landmark", faction: "Sumatera", cost: 4, stats: null,
        description: "Round Start: Berikan +1|+1 ke unit terkuatmu."
    },
    {
        id: "SM-LAND-002", name: "Benteng Kuto Besak", type: "Landmark", faction: "Sumatera", cost: 3, stats: null,
        description: "Landmark. Memberikan Tough ke semua unit rekan."
    },
    {
        id: "SM-SPELL-005", name: "Kutukan Batu", type: "Spell", faction: "Sumatera", cost: 5, stats: null, keywords: ["Fast"],
        description: "Ubah satu unit musuh menjadi Batu (Landmark 0|8)."
    }
);

// Generik Sumatera
for (let i = 10; i <= 25; i++) {
    cardsSumatera.push({
        id: `SM-GEN-${i}`, name: `Prajurit Sriwijaya ${i}`, type: "Unit", faction: "Sumatera", cost: (i % 4) + 2, stats: { atk: (i % 3) + 2, hp: (i % 4) + 2 }, keywords: [], description: "Penjaga maritim nusantara."
    });
}