/**
 * Sistema de Armazenamento (LocalStorage + IndexedDB)
 */
export default class Storage {
    static async init() {
        console.log('💾 Inicializando sistema de armazenamento...');
        // Verificar suporte
        if (!window.indexedDB) {
            console.warn('IndexedDB não suportado, usando LocalStorage');
        }
        return Promise.resolve();
    }

    static async getSaves() {
        try {
            const saves = localStorage.getItem('mundo_vivo_saves');
            return saves ? JSON.parse(saves) : [];
        } catch (error) {
            console.error('Erro ao carregar saves:', error);
            return [];
        }
    }

    static async saveGame(slot, data) {
        try {
            // Salvar no LocalStorage
            const saves = await this.getSaves();
            saves[slot] = {
                ...data,
                timestamp: Date.now()
            };
            localStorage.setItem('mundo_vivo_saves', JSON.stringify(saves));
            console.log(`💾 Jogo salvo no slot ${slot}`);
            return true;
        } catch (error) {
            console.error('Erro ao salvar jogo:', error);
            return false;
        }
    }

    static async loadGame(slot) {
        try {
            const saves = await this.getSaves();
            return saves[slot] || null;
        } catch (error) {
            console.error('Erro ao carregar jogo:', error);
            return null;
        }
    }

    static async deleteSave(slot) {
        try {
            const saves = await this.getSaves();
            delete saves[slot];
            localStorage.setItem('mundo_vivo_saves', JSON.stringify(saves));
            return true;
        } catch (error) {
            console.error('Erro ao deletar save:', error);
            return false;
        }
    }

    static async clearAllSaves() {
        try {
            localStorage.removeItem('mundo_vivo_saves');
            return true;
        } catch (error) {
            console.error('Erro ao limpar saves:', error);
            return false;
        }
    }
}