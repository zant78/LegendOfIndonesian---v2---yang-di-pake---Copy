export const cardsJabar = [];

const jabarKW = ["Quick Attack", "Barrier", "Elusive", "Scout", "Attune"];


cardsJabar.push(
    { id: "JB-001", name: "Ciung Wanara", type: "Champion", faction: "Jawa Barat", cost: 2, stats: { atk: 3, hp: 2 }, keywords: ["Quick Attack"], description: "Level Up: Aku telah menyerang 2 kali." },
    { id: "JB-001-LV2", name: "Ciung Wanara (Level 2)", type: "Champion", faction: "Jawa Barat", cost: 2, stats: { atk: 4, hp: 3 }, keywords: ["Quick Attack", "Challenger"], description: "Saat menyerang: Panggil 'Ayam Aduan' (2|1) yang sedang menyerang." }
    ,{
        id: "JB-001-S", name: "Ciung Wanara's Sabung", type: "Spell", faction: "Jawa Barat", cost: 2, stats: null, keywords: ["Fast"],
        description: "Pilih unit rekan dan unit musuh untuk saling menyerang (Strike). Masukkan 1 Ciung Wanara ke dek."
    }
);

cardsJabar.push(
    { 
        id: "JB-002", 
        name: "Lutung Kasarung", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 3, 
        stats: { atk: 2, hp: 4 }, 
        keywords: ["Regeneration"], 
        description: "Level Up: Aku telah melihatmu memainkan 3+ Mantra Galuh." 
    },
    { 
        id: "JB-002-LV2", 
        name: "Sanghyang Guruminda", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 3, 
        stats: { atk: 5, hp: 5 }, 
        keywords: ["Barrier", "Scout"], 
        description: "Saat aku berubah: Berikan semua rekan Barrier. Aku menyerang dengan kekuatan kahyangan." 
    },
    {
        id: "JB-002-S", name: "Lutung's Blessing", type: "Spell", faction: "Jawa Barat", cost: 3, stats: null, keywords: ["Burst"],
        description: "Sembuhkan (Heal) unit rekan sepenuhnya dan berikan +2|+2. Masukkan 1 Lutung Kasarung ke dek."
    }
);

// 3. SANGKURIANG (JB-003) - Sang Pemahat Gunung
cardsJabar.push(
    { 
        id: "JB-003", 
        name: "Sangkuriang", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 5, 
        stats: { atk: 5, hp: 4 }, 
        keywords: ["Overwhelm"], 
        description: "Level Up: Aku menyerang dengan total 10+ Power. (Aku butuh perahu itu!)" 
    },
    { 
        id: "JB-003-LV2", 
        name: "Sangkuriang (Amukan)", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 5, 
        stats: { atk: 7, hp: 5 }, 
        keywords: ["Overwhelm", "Challenger"], 
        description: "Saat aku menyerang: Ciptakan 'Tangkuban Perahu' (Landmark) di papan yang memberikan +2|+0 ke semua rekan." 
    },
    {
        id: "JB-003-S", name: "Sangkuriang's Rage", type: "Spell", faction: "Jawa Barat", cost: 4, stats: null, keywords: ["Slow"],
        description: "Berikan unit rekan +3|+0 dan Overwhelm ronde ini. Masukkan 1 Sangkuriang ke dek."
    }
);

// 4. PRABU SILIWANGI (JB-004)
cardsJabar.push(
    { id: "JB-004", name: "Prabu Siliwangi", type: "Champion", faction: "Jawa Barat", cost: 6, stats: { atk: 6, hp: 5 }, keywords: ["Barrier"], description: "Level Up: Rekan telah mendapatkan Barrier 4+ kali." },
    { id: "JB-004-LV2", name: "Prabu Siliwangi (Level 2)", type: "Champion", faction: "Jawa Barat", cost: 6, stats: { atk: 7, hp: 6 }, keywords: ["Barrier", "Overwhelm"], description: "Ronde Mulai: Berikan semua rekan Barrier ronde ini." },
    {
        id: "JB-004-S", name: "Prabu's Command", type: "Spell", faction: "Jawa Barat", cost: 3, stats: null, keywords: ["Burst"],
        description: "Berikan Barrier kepada satu unit rekan. Masukkan 1 Prabu Siliwangi ke dek."
    }
);

// 5. NYI RORO KIDUL (JB-005)
cardsJabar.push(
    { id: "JB-005", name: "Nyi Roro Kidul", type: "Champion", faction: "Jawa Barat", cost: 4, stats: { atk: 3, hp: 5 }, keywords: ["Elusive"], description: "Level Up: Kamu telah memakai 6+ Mana Spell." },
    { id: "JB-005-LV2", name: "Ratu Pantai Selatan", type: "Champion", faction: "Jawa Barat", cost: 4, stats: { atk: 4, hp: 6 }, keywords: ["Elusive", "SpellShield"], description: "Ronde Mulai: Isi ulang Spell Mana kamu sepenuhnya." },
    {
        id: "JB-005-S", name: "Kidul's Tsunami", type: "Spell", faction: "Jawa Barat", cost: 5, stats: null, keywords: ["Slow"],
        description: "Stun 2 unit musuh. Masukkan 1 Nyi Roro Kidul ke dek."
    }
);

// 6. CHAMPION BARU: MUNDINGLAYA DIKUSUMAH (JB-006)
cardsJabar.push(
    { 
        id: "JB-006", 
        name: "Mundinglaya", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 5, 
        stats: { atk: 4, hp: 4 }, 
        keywords: ["Elusive", "SpellShield"], 
        description: "Saat dipanggil: Ambil 1 kartu 'Layang Salaka Domas' dari deck. Level Up: Aku telah menyerang Nexus musuh 2 kali." 
    },
    { 
        id: "JB-006-LV2", 
        name: "Mundinglaya (Pewaris Tahta)", 
        type: "Champion", 
        faction: "Jawa Barat", 
        cost: 5, 
        stats: { atk: 5, hp: 5 }, 
        keywords: ["Elusive", "SpellShield", "Quick Attack"], 
        description: "Nexus Strike: Kurangi biaya kartu termahal di tanganmu sebanyak 2." 
    },
    {
        id: "JB-006-S", name: "Mundinglaya's Journey", type: "Spell", faction: "Jawa Barat", cost: 2, stats: null, keywords: ["Burst"],
        description: "Tarik 1 kartu. Berikan kartu teratas di dekmu -1 biaya. Masukkan 1 Mundinglaya ke dek."
    }
);

// --- UNIT & SPELL PENDUKUNG KHUSUS ---
cardsJabar.push(
    {
        id: "JB-UNIT-001", name: "Maung Bodas", type: "Unit", faction: "Jawa Barat", cost: 6, stats: { atk: 6, hp: 6 }, keywords: ["Fearsome"],
        description: "Harimau putih penjaga Prabu. Musuh dengan Power 3 atau kurang tidak bisa memblokirku."
    },
    {
        id: "JB-UNIT-002", name: "Nyi Pohaci (Dewi Padi)", type: "Unit", faction: "Jawa Barat", cost: 3, stats: { atk: 1, hp: 4 }, keywords: ["Support"],
        description: "Support: Berikan rekan yang didukung +0|+2 dan Regeneration ronde ini."
    },
    {
        id: "JB-UNIT-003", name: "Patih Batik Madrim", type: "Unit", faction: "Jawa Barat", cost: 4, stats: { atk: 4, hp: 3 }, keywords: ["Quick Attack"],
        description: "Play: Jika kamu memiliki Champion di papan, Stun satu musuh."
    },
    {
        id: "JB-SPELL-001", name: "Kujang Kembar", type: "Spell", faction: "Jawa Barat", cost: 2, stats: null,
        description: "Berikan seorang rekan +3|+0 dan Quick Attack ronde ini."
    },
    {
        id: "JB-SPELL-002", name: "Layang Salaka Domas", type: "Spell", faction: "Jawa Barat", cost: 0, stats: null, keywords: ["Burst"],
        description: "Berikan semua rekan +1|+1 dan SpellShield ronde ini. (Kartu ini ditarik oleh Mundinglaya)."
    },
    {
        id: "JB-EQ-001", name: "Topeng Panji", type: "Equipment", faction: "Jawa Barat", cost: 2, stats: { atk: 1, hp: 1 }, keywords: ["Santun"],
        description: "Equipment. Berikan unit +1|+1 dan Santun."
    },
    {
        id: "JB-SPELL-003", name: "Tari Jaipong", type: "Spell", faction: "Jawa Barat", cost: 4, stats: null, keywords: ["Fast"],
        description: "Recall satu unit rekan dan satu unit musuh."
    },
    {
        id: "JB-UNIT-004", name: "Sisingaan", type: "Unit", faction: "Jawa Barat", cost: 4, stats: { atk: 3, hp: 4 }, keywords: ["Support"],
        description: "Support: Berikan rekan yang didukung +2|+2 dan Overwhelm ronde ini."
    },
    {
        id: "JB-SPELL-004", name: "Angklung", type: "Spell", faction: "Jawa Barat", cost: 3, stats: null, keywords: ["Burst"],
        description: "Berikan semua rekan +1|+0 ronde ini."
    },
    {
        id: "JB-UNIT-005", name: "Kuda Lumping", type: "Unit", faction: "Jawa Barat", cost: 3, stats: { atk: 3, hp: 3 }, keywords: [],
        description: "Attack: Berikan aku +2|+0 jika ada unit lain yang menyerang bersamaku."
    },
    {
        id: "JB-LAND-001", name: "Tangkuban Perahu", type: "Landmark", faction: "Jawa Barat", cost: 3, stats: null,
        description: "Landmark. Memberikan +2|+0 ke semua rekan."
    },
    {
        id: "JB-TOKEN-AYAM", name: "Ayam Aduan", type: "Unit", faction: "Jawa Barat", cost: 1, stats: { atk: 2, hp: 1 }, keywords: ["Quick Attack", "Ephemeral"],
        description: "Ayam petarung Ciung Wanara."
    },
    {
        id: "JB-SPELL-005", name: "Denay", type: "Spell", faction: "Jawa Barat", cost: 4, stats: null, keywords: ["Fast"],
        description: "Hentikan Fast spell, Slow spell, atau Skill."
    }
);

// --- FOLLOWERS & SPELLS GENERIK (Sisa Slot) ---
for (let i = 10; i <= 40; i++) {
    const isSpell = i % 10 === 0;
    const isSupport = i % 7 === 0;
    cardsJabar.push({
        id: `JB-${i.toString().padStart(3, '0')}`,
        name: isSpell ? `Mantra Galuh ${i}` : (isSupport ? `Dayang Sumbi ${i}` : `Prajurit Pajajaran ${i}`),
        type: isSpell ? "Spell" : "Unit",
        faction: "Jawa Barat",
        cost: (i % 5) + 1,
        stats: isSpell ? null : { atk: (i % 4) + 1, hp: (i % 3) + 2 },
        keywords: isSupport ? ["Support"] : [jabarKW[i % jabarKW.length]],
        description: isSupport ? "Support: Berikan rekan Elusive." : "Unit lincah dari Jawa Barat."
    });
}