import { VFXManager } from '../ui/vfx_manager.js';

/**
 * LastBreathSystem: Menangani efek saat unit mati.
 */
export const LastBreathSystem = {
    
    /**
     * Memicu efek Last Breath unit.
     * @param {Object} unit - Unit yang mati.
     * @param {Object} engine - Instance GameEngine.
     * @param {boolean} isPlayerUnit - Apakah unit itu milik player.
     */
    trigger(unit, engine, isPlayerUnit) {
        switch (unit.id) {
            case 'JT-UNIT-002': // Minak Jinggo
                this.handleMinakJinggo(unit, engine, isPlayerUnit);
                break;
            
            case 'JT-004': // Lembu Sura
                this.handleLembuSura(unit, engine, isPlayerUnit);
                break;

            case 'JC-UNIT-003': // Petruk & Gareng
                this.handlePetrukGareng(unit, engine, isPlayerUnit);
                break;
        }
    },

    handleMinakJinggo(unit, engine, isPlayerUnit) {
        const targetHand = isPlayerUnit ? engine.botHand : engine.playerHand;
        const targetHandId = isPlayerUnit ? 'bot-hand' : 'player-hand';
        const trapData = window.allCards.find(c => c.id === 'JT-TRAP-001');

        if (trapData) {
            const trapCard = { ...trapData, uid: Date.now() };
            if (targetHand.length < 10) {
                targetHand.push(trapCard);
                VFXManager.showFloatingText(targetHandId, 'TERKENA TRAP!', '#e74c3c');
            }
        }
    },

    handleLembuSura(unit, engine, isPlayerUnit) {
        const lv2Card = window.allCards.find(c => c.id === 'JT-004-LV2');
        if (lv2Card) {
            engine.revivalQueue.push({ card: { ...lv2Card, uid: Date.now() + Math.random() }, isPlayer: isPlayerUnit });
            VFXManager.showFloatingText(isPlayerUnit ? 'player-nexus' : 'bot-nexus', 'AKAN BANGKIT...', '#8e44ad');
        }
    },

    handlePetrukGareng(unit, engine, isPlayerUnit) {
        engine.drawCard(isPlayerUnit);
        VFXManager.showFloatingText(isPlayerUnit ? 'player-deck' : 'bot-deck', 'LAST BREATH: DRAW', '#3498db');
        console.log(`[PETRUK & GARENG] Menarik 1 kartu.`);
    }
};