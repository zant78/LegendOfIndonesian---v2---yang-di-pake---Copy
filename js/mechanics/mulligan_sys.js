export const MulliganSystem = {
    /**
     * Memulai fase Mulligan interaktif.
     * @param {Object} engine - Instance GameEngine.
     * @param {Function} onComplete - Callback setelah pemain menekan konfirmasi.
     */
    startMulligan(engine, onComplete) {
        const overlay = document.createElement('div');
        overlay.id = 'mulligan-overlay';

        let selectedIndices = new Set();

        // Render 4 kartu yang ada di tangan player
        const renderCards = () => {
            return engine.playerHand.map((card, index) => `
                <div class="mulligan-card-wrapper" data-index="${index}">
                    ${window.createCardHTML(card)}
                    <div class="mulligan-replace-badge">GANTI</div>
                </div>
            `).join('');
        };

        overlay.innerHTML = `
            <div class="mulligan-container">
                <h1 style="color: var(--gold); text-align: center; text-shadow: 0 0 15px black; font-size: 3em; margin-bottom: 5px;">MULLIGAN</h1>
                <p style="color: white; text-align: center; font-size: 1.2em; margin-bottom: 40px; text-shadow: 0 2px 4px black;">Klik kartu yang ingin Anda kembalikan ke dalam tumpukan Deck.</p>
                <div class="mulligan-cards">
                    ${renderCards()}
                </div>
                <div style="text-align: center; margin-top: 50px;">
                    <button id="btn-confirm-mulligan" class="btn-main" style="width: 250px; font-size: 1.2em; border-radius: 8px; box-shadow: 0 5px 15px rgba(200, 170, 110, 0.4);">KONFIRMASI</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        // Tambahkan event click ke masing-masing kartu
        const wrappers = overlay.querySelectorAll('.mulligan-card-wrapper');
        wrappers.forEach(wrapper => {
            wrapper.addEventListener('click', () => {
                const idx = parseInt(wrapper.dataset.index);
                if (selectedIndices.has(idx)) {
                    selectedIndices.delete(idx);
                    wrapper.classList.remove('replace');
                } else {
                    selectedIndices.add(idx);
                    wrapper.classList.add('replace');
                }
            });
        });

        // Eksekusi penukaran saat tombol konfirmasi diklik
        document.getElementById('btn-confirm-mulligan').onclick = () => {
            this.executeMulligan(engine, selectedIndices);
            
            // Efek fade out sebelum menghilang
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.remove();
                if (onComplete) onComplete();
            }, 500); 
        };
    },

    executeMulligan(engine, selectedPlayerIndices) {
        // 1. Eksekusi Player Mulligan
        // Sortir index dari besar ke kecil agar saat di-splice urutannya tidak bergeser (kacau)
        const sortedIndices = Array.from(selectedPlayerIndices).sort((a, b) => b - a);
        let playerDrawCount = 0;
        
        sortedIndices.forEach(idx => {
            const card = engine.playerHand.splice(idx, 1)[0];
            engine.playerDeck.push(card); // Masukkan kembali ke deck
            playerDrawCount++;
        });
        
        // Acak deck kembali dan tarik pengganti sejumlah yang dibuang
        if (playerDrawCount > 0) {
            engine.playerDeck.sort(() => Math.random() - 0.5);
            for (let i = 0; i < playerDrawCount; i++) {
                engine.drawCard(true, true);
            }
        }

        // 2. Eksekusi Bot Mulligan (AI Sederhana)
        let botDrawCount = 0;
        for (let i = engine.botHand.length - 1; i >= 0; i--) {
            const card = engine.botHand[i];
            // Logika Bot: Buang semua kartu yang harganya 4 ke atas (Kecuali Champion) di awal game
            if (card.cost >= 4 && card.type !== "Champion") {
                engine.botHand.splice(i, 1);
                engine.botDeck.push(card);
                botDrawCount++;
            }
        }

        if (botDrawCount > 0) {
            engine.botDeck.sort(() => Math.random() - 0.5);
            for (let i = 0; i < botDrawCount; i++) {
                engine.drawCard(false, true);
            }
            console.log(`[BOT] Mulligan: Mengganti ${botDrawCount} kartu.`);
        }
    }
};