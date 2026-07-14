/**
 * CONSTANTS: Aturan Dasar & Referensi Global
 * Mengatur semua logika angka dan kategori di dalam game.
 */

export const RULES = {
    DECK_SIZE: 30,           // Jumlah kartu minimal/maksimal dalam deck
    MAX_FACTIONS: 2,         // Maksimal campuran faksi dalam satu deck
    MAX_DUPLICATES: 3,       // Maksimal jumlah kartu yang sama (kecuali kartu tertentu)
    START_HP: 20,            // HP awal Nexus
    MAX_MANA: 10,            // Batas maksimal Mana ronde akhir
    MAX_SPELL_MANA: 3,       // Batas simpanan Mana Sihir (Spell Mana)
    MAX_BOARD_UNITS: 6,      // Maksimal unit yang bisa berdiri di arena
    MAX_CHAMPIONS: 6         // Maksimal kartu Champion dalam satu deck
};

export const SPELL_SPEED = {
    BURST: { name: 'Burst', desc: 'Instan, lawan tidak bisa membalas.' },
    FAST: { name: 'Fast', desc: 'Bisa dibalas oleh mantra Fast atau Burst lainnya.' },
    SLOW: { name: 'Slow', desc: 'Hanya bisa dipakai di luar pertarungan.' },
    FOCUS: { name: 'Focus', desc: 'Instan, tapi tidak bisa dipakai saat bertarung.' }
};

export const RARITY = {
    CHAMPION: { 
        name: 'Champion', 
        color: '#f1c40f', 
        limit: 6, 
        gem: '💎' 
    },
    EPIC: { 
        name: 'Epic', 
        color: '#9b59b6', 
        limit: 10, 
        gem: '🟣' 
    },
    RARE: { 
        name: 'Rare', 
        color: '#3498db', 
        limit: 15, 
        gem: '🔵' 
    },
    COMMON: { 
        name: 'Common', 
        color: '#bdc3c7', 
        limit: 20, 
        gem: '⚪' 
    }
};

export const UPGRADE_COSTS = {
    COMMON: 100,
    RARE: 300,
    EPIC: 600,
    CHAMPION: 1000
};

export const KEYWORDS = {
    SANTUN: {
        name: 'Santun',
        desc: 'Hanya bisa diblokir oleh unit Santun lainnya.',
        icon: '🕊️'
    },
    GOTONG_ROYONG: {
        name: 'Gotong Royong',
        desc: 'Mendapat +1|+1 untuk setiap rekan lain di arena.',
        icon: '🤝'
    },
    TOUGH: {
        name: 'Tough',
        desc: 'Mengurangi semua kerusakan yang diterima sebanyak 1.',
        icon: '🛡️'
    },
    OVERWHELM: {
        name: 'Overwhelm',
        desc: 'Kelebihan kerusakan saat menyerang diberikan ke Nexus lawan.',
        icon: '🔨'
    },
    CHALLENGER: {
        name: 'Challenger',
        desc: 'Unit dapat memaksa unit musuh tertentu untuk memblokir.',
        icon: '🎣'
    },
    ELUSIVE: {
        name: 'Elusive',
        desc: 'Hanya bisa diblokir oleh sesama unit Elusive.',
        icon: '👻'
    },
    FEARSOME: {
        name: 'Fearsome',
        desc: 'Hanya bisa diblokir oleh unit dengan 3+ Attack.',
        icon: '👹'
    },
    QUICK_ATTACK: {
        name: 'Quick Attack',
        desc: 'Menyerang lebih cepat dari blocker.',
        icon: '⚡'
    },
    LIFESTEAL: {
        name: 'Lifesteal',
        desc: 'Kerusakan yang diberikan unit ini memulihkan HP Nexus kita.',
        icon: '🩸'
    },
    SUPPORT: {
        name: 'Support',
        desc: 'Saat unit ini menyerang, berikan efek ke unit di sebelah kanannya.',
        icon: '💖'
    },
    DOUBLE_ATTACK: {
        name: 'Double Attack',
        desc: 'Menyerang dua kali: sekali sebelum blocker (Quick Attack) dan sekali biasa.',
        icon: '⚔️'
    },
    EPHEMERAL: {
        name: 'Ephemeral',
        desc: 'Unit hancur setelah menyerang atau akhir ronde.',
        icon: '👻'
    }
};

export const FACTIONS = {
    JAWA_BARAT: {
        name: 'Jawa Barat',
        theme: 'Agility & Keywords',
        color: '#2ecc71'
    },
    JAWA_TIMUR: {
        name: 'Jawa Timur',
        theme: 'Power & Destruction',
        color: '#e74c3c'
    },
    JAWA_TENGAH: {
        name: 'Jawa Tengah',
        theme: 'Buff & Defense',
        color: '#3498db'
    },
    SUMATERA: {
        name: 'Sumatera',
        theme: 'Traps & Curses',
        color: '#9b59b6'
    }
};

export const GAME_STATES = {
    MULLIGAN: 'MULLIGAN',
    ACTION: 'ACTION',
    COMBAT: 'COMBAT',
    LEVEL_UP: 'LEVEL_UP',
    GAME_OVER: 'GAME_OVER'
};