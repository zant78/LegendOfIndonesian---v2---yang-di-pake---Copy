/**
 * ROGUE STORIES: Data Kisah Personal, Lore, dan Dialog Champion.
 */
export const ROGUE_STORIES = {
    "JC-001": { 
        name: "Gatotkaca",
        title: "Otot Kawat Tulang Besi",
        region: "Jawa Tengah",
        difficulty: "Mudah",
        description: "Rasakan perjalanan epik Gatotkaca menjaga kedaulatan tanah Jawa dari serbuan makhluk asing. Jelajahi konflik politik dan adu kekuatan demi kedamaian Nusantara!",
        bosses: ["JB-004", "JT-003"], // Prabu Siliwangi & Klana Sewandana
        dialogues: {
            intro: "Ini adalah tanah kemerdekaan. Aku, Gatotkaca, tidak akan membiarkan siapa pun merusaknya!",
            intro_win: "Pemanasan yang bagus. Tapi perjalananku masih panjang...",
            mid: "Berhenti di situ! Kalian pikir bisa melewati batas wilayah tanpa izin?",
            mid_win: "Otot kawatku bahkan tidak berkeringat menghadapi ini.",
            boss_meet: "Gatotkaca! Sombong sekali kau berani menginjak area kekuasaanku. Mari kita buktikan siapa yang terkuat!",
            boss_defeat: "Kekuatan sejati bukanlah untuk menindas, tapi untuk melindungi. Ingat itu!"
        }
    },
    "JB-004": {
        name: "Prabu Siliwangi",
        title: "Sang Raja Harimau",
        region: "Jawa Barat",
        difficulty: "Menengah",
        description: "Prabu Siliwangi berkelana mencari penerus wangsa Pajajaran. Setiap langkahnya dipenuhi misteri magis dan ujian kebijaksanaan.",
        bosses: ["SM-CH-001", "JC-001"], // Malin Kundang & Gatotkaca
        dialogues: {
            intro: "Hutan ini memiliki mata dan telinga. Tunjukkan niatmu yang sebenarnya!",
            intro_win: "Kebijaksanaan mengalahkan kekerasan murni.",
            mid: "Aura jahat menyelimuti tempat ini. Pasukanku, bersiaplah!",
            mid_win: "Maung Pajajaran tidak akan pernah mundur.",
            boss_meet: "Raja Pajajaran? Aku tidak sudi tunduk pada rajamu! Hadapi sihir tergelapku!",
            boss_defeat: "Bahkan sihir tergelap sekalipun akan pudar oleh cahaya kebenaran."
        }
    }
    
    // Anda dapat menambahkan "SM-CH-001" (Malin Kundang), 
    // "JT-003" (Klana Sewandana), dsb di sini nanti.
};