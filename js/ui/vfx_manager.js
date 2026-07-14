// Pastikan tidak ada import ke main.js atau game_engine.js di sini

export const VFXManager = {
    /**
     * Menampilkan damage effect ke elemen tertentu
     */
    showDamageText(element, damageAmount) {
        if (!element) return;
        this.showDamageTextAtPosition(element.getBoundingClientRect(), damageAmount);
    },

    /**
     * Menampilkan damage effect berdasarkan koordinat layar (Berguna jika elemennya sudah hancur)
     */
    showDamageTextAtPosition(rect, damageAmount) {
        if (!rect) return;
        const vfx = document.createElement('div');
        vfx.className = 'vfx-damage-text';
        vfx.innerText = `-${damageAmount}`;
        vfx.style.left = `${rect.left + rect.width / 2}px`;
        vfx.style.top = `${rect.top + rect.height / 2}px`;
        document.body.appendChild(vfx);
        setTimeout(() => vfx.remove(), 1000);
    },

    /**
     * Memunculkan teks melayang (seperti -1 HP atau "SANTET!")
     */
    showFloatingText(targetId, message, color = "#ffffff") {
        const target = document.getElementById(targetId);
        if (!target) return;

        const vfx = document.createElement('div');
        vfx.className = 'vfx-floating-text';
        vfx.innerText = message;
        vfx.style.color = color;

        // Posisi berdasarkan elemen target
        const rect = target.getBoundingClientRect();
        vfx.style.left = `${rect.left + rect.width / 2}px`;
        vfx.style.top = `${rect.top}px`;

        document.body.appendChild(vfx);

        // Hapus elemen setelah animasi selesai (1.5 detik)
        setTimeout(() => vfx.remove(), 1500);
    },

    /**
     * Efek layar bergetar saat terkena serangan besar atau Santet
     */
    shakeScreen() {
        document.body.classList.add('shake-effect');
        setTimeout(() => {
            document.body.classList.remove('shake-effect');
        }, 500);
    },

    /**
     * Layar menyala merah singkat saat Nexus pemain menerima damage (Visual Danger)
     */
    flashScreenRed() {
        const flash = document.createElement('div');
        flash.className = 'vfx-screen-flash-red';
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 500);
    },

    /**
     * Efek transisi saat ronde berganti
     */
    showRoundTransition(roundNumber) {
        const overlay = document.getElementById('round-indicator');
        if (!overlay) return;
        
        overlay.innerText = `RONDE ${roundNumber}`;
        overlay.classList.add('active');
        
        setTimeout(() => {
            overlay.classList.remove('active');
        }, 2000);
    },

    /**
     * Menampilkan popup hadiah saat level up.
     */
    showRewardPopup(rewardName, icon) {
        // 1. Inject CSS untuk animasi jika belum ada
        if (!document.getElementById('vfx-reward-style')) {
            const style = document.createElement('style');
            style.id = 'vfx-reward-style';
            style.innerHTML = `
                .reward-overlay {
                    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0,0,0,0.9); z-index: 10000;
                    display: flex; flex-direction: column;
                    justify-content: center; align-items: center;
                    animation: fadeIn 0.5s;
                }
                .chest-anim { font-size: 100px; animation: bounceChest 1s infinite; margin-bottom: 20px; }
                .reward-info { text-align: center; color: #f1c40f; animation: slideUp 0.5s ease-out; }
                .reward-info h2 { font-size: 2.5em; margin: 0; text-shadow: 0 0 15px #e67e22; }
                .reward-info p { font-size: 1.5em; color: #fff; margin: 10px 0 30px; }
                .btn-claim {
                    padding: 12px 40px; font-size: 1.2em; font-weight: bold;
                    background: linear-gradient(45deg, #2ecc71, #27ae60);
                    border: 2px solid #fff; color: white; border-radius: 50px;
                    cursor: pointer; transition: transform 0.2s; box-shadow: 0 5px 15px rgba(46, 204, 113, 0.4);
                }
                .btn-claim:hover { transform: scale(1.1); }
                @keyframes bounceChest { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.2); } }
                @keyframes slideUp { from { transform: translateY(50px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            `;
            document.head.appendChild(style);
        }

        // 2. Buat Elemen Popup
        const overlay = document.createElement('div');
        overlay.className = 'reward-overlay';
        overlay.innerHTML = `
            <div class="chest-anim">${icon}</div>
            <div class="reward-info">
                <h2>LEVEL UP!</h2>
                <p>${rewardName}</p>
                <button class="btn-claim" onclick="this.parentElement.parentElement.remove()">KLAIM HADIAH</button>
            </div>
        `;

        document.body.appendChild(overlay);
    },

    /**
     * Menyalakan/mematikan aura boss pada Nexus.
     * @param {string} targetId - ID elemen nexus (biasanya 'bot-nexus').
     * @param {boolean} active - True untuk nyala, False untuk mati.
     */
    toggleBossAura(targetId, active) {
        const target = document.getElementById(targetId);
        if (target) {
            if (active) target.classList.add('boss-aura');
            else target.classList.remove('boss-aura');
        }
    },

    /**
     * Animasi berdenyut (pulse) mengecil pada orb Nexus saat terkena damage
     * @param {string} targetId - ID elemen nexus ('player-nexus' atau 'bot-nexus')
     */
    pulseNexusDamage(targetId) {
        const target = document.getElementById(targetId);
        if (target) {
            target.classList.remove('nexus-damage-anim');
            void target.offsetWidth; // Trigger reflow agar animasi bisa diulang cepat beruntun
            target.classList.add('nexus-damage-anim');
            setTimeout(() => target.classList.remove('nexus-damage-anim'), 400);
        }
    },

    /**
     * Efek Nexus hancur berkeping-keping.
     * @param {string} targetId - ID elemen nexus ('player-nexus' atau 'bot-nexus').
     */
    shatterNexus(targetId) {
        const target = document.getElementById(targetId);
        if (!target) return;

        const rect = target.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Sembunyikan Nexus asli
        target.classList.add('shattered');
        
        // Buat 30 kepingan
        for (let i = 0; i < 30; i++) {
            const shard = document.createElement('div');
            shard.className = 'nexus-shard';
            
            // Warna sesuai pemilik (Merah untuk Bot, Biru untuk Player)
            const isBot = targetId.includes('bot');
            shard.style.background = isBot ? '#c0392b' : '#3498db';
            shard.style.borderColor = isBot ? '#e74c3c' : '#5dade2';
            
            document.body.appendChild(shard);

            // Posisi awal (tengah nexus)
            shard.style.left = `${centerX}px`;
            shard.style.top = `${centerY}px`;

            // Ukuran acak
            const size = Math.random() * 20 + 10;
            shard.style.width = `${size}px`;
            shard.style.height = `${size}px`;

            // Fisika ledakan
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 200 + 50; // Jarak ledakan
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            const rot = Math.random() * 720 - 360;

            // Animasi
            shard.animate([
                { transform: `translate(-50%, -50%) scale(1) rotate(0deg)`, opacity: 1 },
                { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0) rotate(${rot}deg)`, opacity: 0 }
            ], {
                duration: 1000 + Math.random() * 500,
                easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
                fill: 'forwards'
            }).onfinish = () => shard.remove();
        }
    },

    /**
     * Animasi kartu menubruk Nexus (Direct Attack).
     * @param {string} strikerUid - UID kartu yang menyerang.
     * @param {string} targetNexusId - ID elemen nexus target.
     * @param {Function} onHit - Callback yang dijalankan saat benturan terjadi (untuk apply damage).
     */
    animateNexusStrike(strikerUid, targetNexusId, onHit) {
        const strikerEl = document.querySelector(`.card[data-uid="${strikerUid}"]`);
        const nexusEl = document.getElementById(targetNexusId);

        if (!strikerEl || !nexusEl) {
            if (onHit) onHit();
            return;
        }

        // 1. Clone kartu untuk animasi
        const clone = strikerEl.cloneNode(true);
        const rect = strikerEl.getBoundingClientRect();
        const targetRect = nexusEl.getBoundingClientRect();

        // 2. Setup posisi awal clone
        clone.style.position = 'fixed';
        clone.style.left = `${rect.left}px`;
        clone.style.top = `${rect.top}px`;
        clone.style.width = `${rect.width}px`;
        clone.style.height = `${rect.height}px`;
        clone.style.zIndex = '9999';
        clone.style.transition = 'all 0.3s cubic-bezier(0.55, 0.055, 0.675, 0.19)'; // Easing untuk melesat cepat
        clone.style.pointerEvents = 'none';
        clone.classList.remove('dragging', 'target-highlight'); // Bersihkan style interaksi

        document.body.appendChild(clone);

        // 3. Hitung posisi target (Tengah Nexus)
        const deltaX = (targetRect.left + targetRect.width / 2) - (rect.left + rect.width / 2);
        const deltaY = (targetRect.top + targetRect.height / 2) - (rect.top + rect.height / 2);

        // 4. Jalankan Animasi
        requestAnimationFrame(() => {
            clone.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.5)`; // Mengecil saat menuju target
            clone.style.opacity = '0.5'; // Menghilang saat menubruk
        });

        // 5. Cleanup & Callback saat benturan (300ms sesuai durasi transition)
        setTimeout(() => {
            clone.remove();
            this.pulseNexusDamage(targetNexusId); // Tambahkan efek denyut pada Nexus
            if (onHit) onHit();
        }, 400);
    },

    /**
     * Animasi unit menubruk unit lain (Block/Clash).
     * @param {string} moverUid - UID unit yang bergerak (Blocker).
     * @param {string} targetUid - UID unit target (yang ditabrak).
     * @param {Function} onHit - Callback saat benturan.
     */
    animateUnitClash(moverUid, targetUid, onHit) {
        const moverEl = document.querySelector(`.card[data-uid="${moverUid}"]`);
        const targetEl = document.querySelector(`.card[data-uid="${targetUid}"]`);
    
        if (!moverEl || !targetEl) {
            if (onHit) onHit();
            return;
        }
    
        // 1. Clone kartu untuk animasi
        const clone = moverEl.cloneNode(true);
        const rect = moverEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();

        // 2. Setup posisi awal clone
        clone.style.position = 'fixed';
        clone.style.left = `${rect.left}px`;
        clone.style.top = `${rect.top}px`;
        clone.style.width = `${rect.width}px`;
        clone.style.height = `${rect.height}px`;
        clone.style.zIndex = '9999';
        clone.style.transition = 'all 0.2s ease-out'; // Animasi lebih cepat
        clone.style.pointerEvents = 'none';
        // Hapus style interaksi
        clone.classList.remove('dragging', 'target-highlight'); 

        document.body.appendChild(clone);

        // 3. Hitung posisi target (Tengah Target)
        const deltaX = (targetRect.left + targetRect.width / 2) - (rect.left + rect.width / 2);
        const deltaY = (targetRect.top + targetRect.height / 2) - (rect.top + rect.height / 2);

        // 4. Jalankan Animasi
        requestAnimationFrame(() => {
            clone.style.transform = `translate(${deltaX * 0.8}px, ${deltaY * 0.8}px) scale(1.05)`; // Berhenti sedikit sebelum target
        });

        // 5. Cleanup & Callback
        setTimeout(() => {
            clone.remove();
            if (onHit) onHit();
        }, 200); // Sesuaikan dengan durasi transisi
    },

    /**
     * Efek animasi Rantai (Chain) untuk keyword Challenger
     * @param {string} sourceUid - UID penyerang (yang menarik)
     * @param {string} targetUid - UID target (yang ditarik)
     */
    animateChain(sourceUid, targetUid) {
        const sourceEl = document.querySelector(`.card[data-uid="${sourceUid}"]`);
        const targetEl = document.querySelector(`.card[data-uid="${targetUid}"]`);

        if (!sourceEl || !targetEl) return;

        const srcRect = sourceEl.getBoundingClientRect();
        const tgtRect = targetEl.getBoundingClientRect();

        const vfx = document.createElement('div');
        vfx.className = 'vfx-chain-link';

        // Hitung koordinat tengah dari kedua kartu
        const startX = srcRect.left + srcRect.width / 2;
        const startY = srcRect.top + srcRect.height / 2;
        const endX = tgtRect.left + tgtRect.width / 2;
        const endY = tgtRect.top + tgtRect.height / 2;

        // Hitung jarak dan sudut
        const dx = endX - startX;
        const dy = endY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;

        // Atur posisi awal (titik source)
        vfx.style.left = `${startX}px`;
        vfx.style.top = `${startY}px`;
        vfx.style.width = `0px`; // Mulai dari panjang 0
        vfx.style.transform = `rotate(${angle}deg)`;

        document.body.appendChild(vfx);

        // Minta browser memproses frame agar CSS transition berjalan
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                vfx.style.width = `${distance}px`; // Rantai melesat memanjang ke target
            });
        });

        // Efek getar keras pada target saat rantai menempel (delay melesat)
        setTimeout(() => {
            if (targetEl) targetEl.classList.add('shake-hard-effect');
        }, 150);

        // Bersihkan setelah animasi selesai
        setTimeout(() => {
            if (targetEl) targetEl.classList.remove('shake-hard-effect');
            vfx.style.opacity = '0'; // Pudar perlahan
            setTimeout(() => vfx.remove(), 300);
        }, 600);
    },

    /**
     * Efek partikel melayang (Lifesteal) menyedot HP dari unit ke Nexus
     * @param {string} sourceUid - UID unit yang memiliki Lifesteal
     * @param {string} targetNexusId - ID dari Nexus yang di-heal
     */
    animateLifesteal(sourceUid, targetNexusId) {
        const sourceEl = document.querySelector(`.card[data-uid="${sourceUid}"]`);
        const nexusEl = document.getElementById(targetNexusId);
        
        if (!sourceEl || !nexusEl) return;

        const srcRect = sourceEl.getBoundingClientRect();
        const tgtRect = nexusEl.getBoundingClientRect();

        const startX = srcRect.left + srcRect.width / 2;
        const startY = srcRect.top + srcRect.height / 2;
        const endX = tgtRect.left + tgtRect.width / 2;
        const endY = tgtRect.top + tgtRect.height / 2;

        // Buat 6 partikel hati hijau beriringan
        for (let i = 0; i < 6; i++) {
            const particle = document.createElement('div');
            particle.className = 'vfx-lifesteal-particle';
            particle.innerText = '💚';
            document.body.appendChild(particle);

            // Posisi menyebar di sekitar kartu penyerang
            const offsetX = (Math.random() - 0.5) * 80;
            const offsetY = (Math.random() - 0.5) * 80;
            particle.style.left = `${startX + offsetX}px`;
            particle.style.top = `${startY + offsetY}px`;

            // Kurva lintasan menuju Nexus (melengkung sedikit ke atas)
            const tx = endX - (startX + offsetX);
            const ty = endY - (startY + offsetY);

            particle.animate([
                { transform: 'translate(0, 0) scale(0.5)', opacity: 0 },
                { transform: `translate(${tx * 0.3}px, ${ty * 0.3 - 60}px) scale(1.5)`, opacity: 1, offset: 0.4 },
                { transform: `translate(${tx}px, ${ty}px) scale(0.5)`, opacity: 0 }
            ], {
                duration: 800 + Math.random() * 400,
                delay: i * 80, // Partikel keluar beriringan dengan jeda 80ms
                easing: 'ease-in-out',
                fill: 'forwards'
            }).onfinish = () => particle.remove();
        }
    },

    /**
     * Menampilkan banner efek Rally.
     * @param {boolean} isPlayer - True jika untuk player, false untuk bot.
     */
    showRallyBanner(isPlayer) {
        const targetNexusId = isPlayer ? 'player-nexus' : 'bot-nexus';
        const targetNexus = document.getElementById(targetNexusId);
        if (!targetNexus) return;

        const banner = document.createElement('div');
        banner.className = 'vfx-rally-banner';
        banner.innerHTML = `
            <span class="rally-icon">🚩</span>
            <span class="rally-text">RALLY!</span>
        `;

        // Posisikan di dekat Nexus
        const rect = targetNexus.getBoundingClientRect();
        banner.style.top = `${rect.top + rect.height / 2}px`;
        
        // Posisikan di kanan dari nexus kiri
        banner.style.left = `${rect.right + 30}px`;

        document.body.appendChild(banner);

        // Hapus setelah animasi selesai
        setTimeout(() => {
            banner.remove();
        }, 2500);
    },

    /**
     * Menampilkan efek silang pedang (clash) di tengah Combat Zone.
     */
    showClashEffect() {
        const combatZone = document.getElementById('combat-zone');
        if (!combatZone) return;
        
        const vfx = document.createElement('div');
        vfx.className = 'vfx-clash-effect';
        vfx.innerHTML = '⚔️';
        
        const rect = combatZone.getBoundingClientRect();
        vfx.style.left = `${rect.left + rect.width / 2}px`;
        vfx.style.top = `${rect.top + rect.height / 2}px`;
        
        document.body.appendChild(vfx);
        
        setTimeout(() => vfx.remove(), 600);
    },

    /**
     * Efek visual tebasan menyilang merah (Double Attack)
     * @param {string} uid - UID kartu yang melakukan serangan
     */
    animateDoubleAttackSlash(uid) {
        const cardEl = document.querySelector(`.card[data-uid="${uid}"]`);
        if (!cardEl) return;

        const rect = cardEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const vfx = document.createElement('div');
        vfx.className = 'vfx-double-slash';
        vfx.style.left = `${centerX}px`;
        vfx.style.top = `${centerY}px`;
        
        document.body.appendChild(vfx);
        setTimeout(() => vfx.remove(), 600);
    },

    /**
     * Efek visual saat dua kartu bertubrukan (kilatan dan getaran).
     * @param {string} strikerUid - UID kartu penyerang.
     * @param {string} blockerUid - UID kartu pemblokir.
     */
    showClashImpact(strikerUid, blockerUid) {
        const strikerEl = document.querySelector(`.card[data-uid="${strikerUid}"]`);
        const blockerEl = document.querySelector(`.card[data-uid="${blockerUid}"]`);

        if (!strikerEl || !blockerEl) return;

        const sRect = strikerEl.getBoundingClientRect();
        const bRect = blockerEl.getBoundingClientRect();

        // Posisi efek adalah di tengah-tengah antara kedua kartu
        const midX = (sRect.left + sRect.width / 2 + bRect.left + bRect.width / 2) / 2;
        const midY = (sRect.top + sRect.height / 2 + bRect.top + bRect.height / 2) / 2;

        const vfx = document.createElement('div');
        vfx.className = 'vfx-clash-impact';
        vfx.style.left = `${midX}px`;
        vfx.style.top = `${midY}px`;
        document.body.appendChild(vfx);

        // Tambahkan efek getar dan mundur pada kartu yang ditabrak
        blockerEl.classList.add('recoil-effect');

        setTimeout(() => {
            vfx.remove();
            blockerEl.classList.remove('recoil-effect');
        }, 300);
    },

    /**
     * Menampilkan animasi kartu yang meledak terbakar menjadi abu saat mati
     * @param {string} uid - UID kartu yang hancur
     */
    animateCardDeath(uid) {
        const cardEl = document.querySelector(`.card[data-uid="${uid}"]`);
        if (!cardEl) return;

        const rect = cardEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // 1. Efek ledakan api (Flash)
        const vfx = document.createElement('div');
        vfx.className = 'vfx-clash-impact'; // Menggunakan kembali efek kilat tubrukan untuk ledakan
        vfx.style.left = `${centerX}px`;
        vfx.style.top = `${centerY}px`;
        vfx.style.width = `${rect.width * 1.2}px`;
        vfx.style.height = `${rect.width * 1.2}px`;
        document.body.appendChild(vfx);
        setTimeout(() => vfx.remove(), 400);

        // 2. Partikel hancur berkeping-keping
        for (let i = 0; i < 25; i++) {
            const shard = document.createElement('div');
            shard.className = 'vfx-card-shard';
            document.body.appendChild(shard);

            // Posisi awal di tengah kartu
            shard.style.left = `${centerX}px`;
            shard.style.top = `${centerY}px`;

            // Ukuran acak
            const size = Math.random() * 15 + 5;
            shard.style.width = `${size}px`;
            shard.style.height = `${size}px`;

            // Fisika ledakan (mirip shatterNexus)
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 150 + 50; // Jarak ledakan
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            const rot = Math.random() * 720 - 360;

            shard.animate([
                { transform: `translate(-50%, -50%) scale(1) rotate(0deg)`, opacity: 1 },
                { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0) rotate(${rot}deg)`, opacity: 0 }
            ], {
                duration: 600 + Math.random() * 400,
                easing: 'ease-out',
                fill: 'forwards'
            }).onfinish = () => ash.remove();
        }
    },

    /**
     * Menampilkan animasi perubahan stat (ATK/HP) pada kartu.
     * @param {string} cardUid - UID kartu yang statnya berubah.
     * @param {string} statType - 'atk' atau 'hp'.
     * @param {number|string} amount - Jumlah perubahan (misal: -2, '+1').
     */
    showStatChange(cardUid, statType, amount) {
        const cardEl = document.querySelector(`.card[data-uid="${cardUid}"]`);
        if (!cardEl) return;

        const statBox = cardEl.querySelector(`.stat-box.${statType}`);
        if (!statBox) return;

        const isDamage = typeof amount === 'number' && amount < 0;
        const isBuff = (typeof amount === 'number' && amount > 0) || (typeof amount === 'string' && amount.startsWith('+'));

        // 1. Efek flash pada kotak stat
        const flashClass = isDamage ? 'stat-flash-damage' : (isBuff ? 'stat-flash-buff' : '');
        if (flashClass) {
            statBox.classList.add(flashClass);
            setTimeout(() => statBox.classList.remove(flashClass), 400);
        }

        // 2. Teks melayang dari stat box
        const vfx = document.createElement('div');
        vfx.className = 'vfx-stat-change-text';
        vfx.innerText = typeof amount === 'number' && amount > 0 ? `+${amount}` : amount;
        
        if (isDamage) vfx.style.color = '#e74c3c';
        if (isBuff) vfx.style.color = '#2ecc71';

        const rect = statBox.getBoundingClientRect();
        vfx.style.left = `${rect.left + rect.width / 2}px`;
        vfx.style.top = `${rect.top + rect.height / 2}px`;

        document.body.appendChild(vfx);

        setTimeout(() => vfx.remove(), 1000);
    },

    /**
     * Animasi generik untuk spell yang menarget kartu.
     * @param {string} targetUid - UID kartu target.
     * @param {string} type - Tipe efek ('buff', 'debuff', 'heal', 'damage', 'stun', 'spellshield', 'summon').
     */
    animateSpellCast(targetUid, type = 'buff') {
        const targetEl = document.querySelector(`.card[data-uid="${targetUid}"]`);
        if (!targetEl) return;

        const rect = targetEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const colors = {
            buff: '#2ecc71',
            debuff: '#9b59b6',
            heal: '#2ecc71',
            damage: '#e74c3c',
            stun: '#f1c40f',
            spellshield: '#3498db',
            summon: '#ffffff'
        };
        const color = colors[type] || '#ffffff';

        // Buat 10 partikel
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.className = 'vfx-spell-particle';
            particle.style.background = color;
            document.body.appendChild(particle);

            // Posisi awal acak di sekitar target
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 100 + 80;
            const startX = centerX + Math.cos(angle) * radius;
            const startY = centerY + Math.sin(angle) * radius;

            particle.style.left = `${startX}px`;
            particle.style.top = `${startY}px`;

            // Animasi menuju tengah kartu
            particle.animate([
                { transform: 'scale(1.5)', opacity: 1 },
                { transform: `translate(${centerX - startX}px, ${centerY - startY}px) scale(0)`, opacity: 0 }
            ], {
                duration: 400 + Math.random() * 300,
                easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', // EaseInQuint
                fill: 'forwards'
            }).onfinish = () => particle.remove();
        }
    },

    /**
     * Animasi kartu yang hancur karena tangan penuh (obliterate).
     * @param {string} sourceId - ID elemen sumber (dek).
     */
    obliterateCard(sourceId) {
        const sourceEl = document.getElementById(sourceId);
        if (!sourceEl) return;

        const rect = sourceEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Gunakan kembali efek hancur berkeping-keping dari animateCardDeath
        for (let i = 0; i < 15; i++) {
            const shard = document.createElement('div');
            shard.className = 'vfx-card-shard';
            shard.style.left = `${centerX}px`;
            shard.style.top = `${centerY}px`;
            const size = Math.random() * 10 + 4;
            shard.style.width = `${size}px`;
            shard.style.height = `${size}px`;
            document.body.appendChild(shard);

            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 100 + 40;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            const rot = Math.random() * 360 - 180;

            shard.animate([
                { transform: `translate(-50%, -50%) scale(1) rotate(0deg)`, opacity: 1 },
                { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0) rotate(${rot}deg)`, opacity: 0 }
            ], {
                duration: 800 + Math.random() * 300,
                easing: 'ease-out',
                fill: 'forwards'
            }).onfinish = () => shard.remove();
        }
    }
};