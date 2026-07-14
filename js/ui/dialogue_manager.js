/**
 * DialogueManager: Menampilkan dialog interaktif bergaya Visual Novel.
 */
export const DialogueManager = {
    /**
     * Menampilkan box percakapan.
     * @param {string} speakerName - Nama pembicara
     * @param {string} text - Teks dialog (Lore)
     * @param {string} avatarSrc - Path gambar kartu/avatar
     */
    show(speakerName, text, avatarSrc = null) {
        // Hapus dialog lama jika ada
        const oldDialog = document.getElementById('vn-dialogue-box');
        if (oldDialog) oldDialog.remove();

        const dialogBox = document.createElement('div');
        dialogBox.id = 'vn-dialogue-box';
        
        const avatarHtml = avatarSrc ? `<img src="${avatarSrc}" class="dialogue-avatar" onerror="this.style.display='none'">` : '';

        dialogBox.innerHTML = `
            <div class="dialogue-overlay" onclick="this.parentElement.remove()"></div>
            <div class="dialogue-container">
                ${avatarHtml}
                <div class="dialogue-content">
                    <h3 class="dialogue-name">${speakerName}</h3>
                    <p class="dialogue-text">"${text}"</p>
                    <small class="dialogue-hint">Klik di mana saja untuk melanjutkan perjalanan...</small>
                </div>
            </div>
        `;
        document.body.appendChild(dialogBox);
    }
};