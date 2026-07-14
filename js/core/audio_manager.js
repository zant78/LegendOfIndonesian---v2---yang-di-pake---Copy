/**
 * AudioManager: Mengelola musik latar dan efek suara.
 */
export const AudioManager = {
    bgm: null,
    isMuted: false,
    volume: 0.3,
    playlist: ['assets/audio/menu-bgm.mp3', 'assets/audio/menu-bgm2.mp3', 'assets/audio/Everything You Are.mp3'],
    battlePlaylist: ['assets/audio/battle-theme.mp3'], // Ganti dengan file lagu battle Anda
    currentIndex: 0,
    isBattleMode: false,

    /**
     * Memulai musik latar untuk menu.
     * Pastikan file musik ada di folder: assets/audio/
     */
    playMenuMusic() {
        if (this.bgm && !this.isBattleMode) return; // Jangan restart jika sudah di menu

        this.isBattleMode = false;
        // Pilih satu secara acak saat mulai
        this.currentIndex = Math.floor(Math.random() * this.playlist.length);
        this._playCurrent();
    },

    /**
     * Memulai musik pertarungan yang lebih intens.
     */
    playBattleMusic() {
        if (this.bgm && this.isBattleMode) return; // Jangan restart jika sudah di battle

        this.isBattleMode = true;
        this.currentIndex = 0; // Mulai dari lagu pertama atau acak
        this._playCurrent();
    },

    _playCurrent() {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm = null;
        }
        
        const currentList = this.isBattleMode ? this.battlePlaylist : this.playlist;
        // Fallback jika playlist kosong
        const source = currentList.length > 0 ? currentList[this.currentIndex] : 'assets/audio/menu-bgm.mp3';

        this.bgm = new Audio(source); 
        this.bgm.loop = true;
        this.bgm.volume = this.volume;
        this.bgm.muted = this.isMuted;
        
        // Autoplay policy browser mungkin memblokir ini jika belum ada interaksi user
        this.bgm.play().catch(e => console.log("Audio autoplay blocked, waiting for interaction."));
    },

    /**
     * Mengatur volume musik (0.0 - 1.0).
     */
    setVolume(value) {
        this.volume = parseFloat(value);
        if (this.bgm) {
            this.bgm.volume = this.volume;
        }
    },

    /**
     * Ganti ke lagu berikutnya
     */
    nextTrack() {
        const currentList = this.isBattleMode ? this.battlePlaylist : this.playlist;
        this.currentIndex = (this.currentIndex + 1) % currentList.length;
        this._playCurrent();
    },

    /**
     * Menghentikan musik latar.
     */
    stopMusic() {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
            this.bgm = null;
        }
    },

    /**
     * Toggle Mute/Unmute
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        if (this.bgm) this.bgm.muted = this.isMuted;
        return this.isMuted;
    }
};