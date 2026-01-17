/**
 * Sistema de Gerenciamento de Estado
 * Padrão Redux-like para gerenciamento centralizado
 */
export default class StateManager {
    constructor() {
        this.state = this.getInitialState();
        this.listeners = new Set();
        this.middlewares = [];
        this.isDispatching = false;
        
        // Histórico para undo/redo
        this.history = [];
        this.historyIndex = -1;
        this.maxHistory = 50;
        
        this.init();
    }
    
    init() {
        // Carregar estado salvo
        this.loadSavedState();
        
        // Configurar autosave
        this.setupAutosave();
        
        // Configurar middlewares padrão
        this.setupDefaultMiddlewares();
    }
    
    getInitialState() {
        return {
            // Jogador
            player: {
                id: null,
                name: '',
                position: { x: 0, y: 0 },
                attributes: {
                    strength: 5,
                    dexterity: 5,
                    intelligence: 5,
                    endurance: 5,
                    willpower: 5,
                    energy: 5
                },
                stats: {
                    health: 100,
                    maxHealth: 100,
                    mana: 50,
                    maxMana: 50,
                    stamina: 100,
                    maxStamina: 100,
                    hunger: 100,
                    thirst: 100,
                    sanity: 100
                },
                level: 1,
                experience: 0,
                money: 1000,
                inventory: [],
                equipment: {},
                skills: [],
                quests: [],
                reputation: {},
                discoveredAreas: [],
                playTime: 0
            },
            
            // Mundo
            world: {
                currentMap: 'sao_paulo_center',
                time: {
                    day: 1,
                    hour: 8,
                    minute: 0,
                    season: 'spring',
                    weekday: 0
                },
                weather: 'clear',
                temperature: 25,
                pollution: 10,
                crimeRate: 5
            },
            
            // NPCs
            npcs: {},
            
            // Economia
            economy: {
                inflation: 1.0,
                stockPrices: {},
                propertyPrices: {},
                jobMarket: {}
            },
            
            // Sistema de Magia
            magic: {
                discovered: false,
                currentClass: null,
                manaRegen: 1,
                spells: [],
                rituals: [],
                dimensions: []
            },
            
            // Propriedades
            properties: {},
            
            // Sistema de Quests
            quests: {
                active: [],
                completed: [],
                failed: []
            },
            
            // Configurações
            settings: {
                volume: {
                    master: 0.8,
                    music: 0.7,
                    sfx: 0.8
                },
                controls: {
                    up: ['ArrowUp', 'w'],
                    down: ['ArrowDown', 's'],
                    left: ['ArrowLeft', 'a'],
                    right: ['ArrowRight', 'd'],
                    interact: [' '],
                    inventory: ['i'],
                    skills: ['e'],
                    pause: ['Escape']
                },
                accessibility: {
                    highContrast: false,
                    largeText: false,
                    colorBlindMode: 'none',
                    screenShake: true
                },
                language: 'pt-BR'
            },
            
            // UI
            ui: {
                currentScreen: 'mainMenu',
                openWindows: [],
                notifications: [],
                tooltip: null,
                dialogue: null
            },
            
            // Sistema
            system: {
                saveSlots: 10,
                currentSaveSlot: 0,
                autoSaveInterval: 300, // segundos
                lastSave: null,
                version: '0.1.0'
            },
            
            // Debug
            debug: {
                showFPS: false,
                showCollisions: false,
                godMode: false,
                unlimitedMoney: false
            }
        };
    }
    
    // Core Redux-like API
    getState() {
        return this.state;
    }
    
    dispatch(action) {
        if (this.isDispatching) {
            throw new Error('Reducers may not dispatch actions.');
        }
        
        try {
            this.isDispatching = true;
            
            // Aplicar middlewares
            let processedAction = action;
            for (const middleware of this.middlewares) {
                processedAction = middleware(processedAction, this.state);
            }
            
            // Executar reducer
            const newState = this.reducer(this.state, processedAction);
            
            // Adicionar ao histórico
            this.addToHistory(this.state, processedAction);
            
            // Atualizar estado
            this.state = newState;
            
            // Notificar listeners
            this.notifyListeners();
            
            // Autosave se necessário
            if (action.type.includes('SAVE') || action.type.includes('UPDATE')) {
                this.queueAutosave();
            }
            
            return action;
            
        } finally {
            this.isDispatching = false;
        }
    }
    
    reducer(state, action) {
        switch (action.type) {
            // Player actions
            case 'PLAYER_MOVE':
                return {
                    ...state,
                    player: {
                        ...state.player,
                        position: action.payload.position
                    }
                };
                
            case 'PLAYER_UPDATE_STATS':
                return {
                    ...state,
                    player: {
                        ...state.player,
                        stats: {
                            ...state.player.stats,
                            ...action.payload.stats
                        }
                    }
                };
                
            case 'PLAYER_ADD_EXPERIENCE':
                const newExp = state.player.experience + action.payload.amount;
                const neededExp = this.calculateExpForLevel(state.player.level + 1);
                
                if (newExp >= neededExp) {
                    // Level up
                    return {
                        ...state,
                        player: {
                            ...state.player,
                            level: state.player.level + 1,
                            experience: newExp - neededExp,
                            attributes: this.levelUpAttributes(state.player.attributes)
                        }
                    };
                } else {
                    return {
                        ...state,
                        player: {
                            ...state.player,
                            experience: newExp
                        }
                    };
                }
                
            case 'PLAYER_ADD_MONEY':
                return {
                    ...state,
                    player: {
                        ...state.player,
                        money: state.player.money + action.payload.amount
                    }
                };
                
            case 'PLAYER_ADD_ITEM':
                return {
                    ...state,
                    player: {
                        ...state.player,
                        inventory: [...state.player.inventory, action.payload.item]
                    }
                };
                
            // World actions
            case 'WORLD_UPDATE_TIME':
                return {
                    ...state,
                    world: {
                        ...state.world,
                        time: {
                            ...state.world.time,
                            ...action.payload.time
                        }
                    }
                };
                
            case 'WORLD_CHANGE_WEATHER':
                return {
                    ...state,
                    world: {
                        ...state.world,
                        weather: action.payload.weather
                    }
                };
                
            // Magic system
            case 'MAGIC_DISCOVER':
                return {
                    ...state,
                    magic: {
                        ...state.magic,
                        discovered: true
                    }
                };
                
            case 'MAGIC_CHOOSE_CLASS':
                return {
                    ...state,
                    magic: {
                        ...state.magic,
                        currentClass: action.payload.class
                    }
                };
                
            // UI actions
            case 'UI_OPEN_WINDOW':
                return {
                    ...state,
                    ui: {
                        ...state.ui,
                        openWindows: [...state.ui.openWindows, action.payload.window]
                    }
                };
                
            case 'UI_CLOSE_WINDOW':
                return {
                    ...state,
                    ui: {
                        ...state.ui,
                        openWindows: state.ui.openWindows.filter(
                            w => w.id !== action.payload.id
                        )
                    }
                };
                
            case 'UI_SHOW_DIALOGUE':
                return {
                    ...state,
                    ui: {
                        ...state.ui,
                        dialogue: action.payload.dialogue
                    }
                };
                
            // Settings actions
            case 'SETTINGS_UPDATE':
                return {
                    ...state,
                    settings: {
                        ...state.settings,
                        ...action.payload.settings
                    }
                };
                
            // System actions
            case 'SYSTEM_SAVE_GAME':
                return {
                    ...state,
                    system: {
                        ...state.system,
                        lastSave: Date.now()
                    }
                };
                
            default:
                return state;
        }
    }
    
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    
    notifyListeners() {
        this.listeners.forEach(listener => {
            try {
                listener(this.state);
            } catch (error) {
                console.error('Error in state listener:', error);
            }
        });
    }
    
    // Histórico (undo/redo)
    addToHistory(previousState, action) {
        // Não adicionar ações de navegação no histórico
        if (action.type.includes('UNDO') || action.type.includes('REDO')) {
            return;
        }
        
        // Remover estados futuros se fizermos uma nova ação
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }
        
        this.history.push({
            state: previousState,
            action,
            timestamp: Date.now()
        });
        
        this.historyIndex++;
        
        // Limitar histórico
        if (this.history.length > this.maxHistory) {
            this.history.shift();
            this.historyIndex--;
        }
    }
    
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            const historyItem = this.history[this.historyIndex];
            this.state = historyItem.state;
            this.notifyListeners();
            return true;
        }
        return false;
    }
    
    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            const historyItem = this.history[this.historyIndex];
            this.state = historyItem.state;
            this.notifyListeners();
            return true;
        }
        return false;
    }
    
    // Persistência
    async loadSavedState() {
        try {
            const saved = localStorage.getItem('mundo_vivo_save');
            if (saved) {
                const parsed = JSON.parse(saved);
                this.state = {
                    ...this.getInitialState(),
                    ...parsed,
                    system: {
                        ...this.getInitialState().system,
                        ...parsed.system,
                        lastSave: Date.now()
                    }
                };
                console.log('✅ Estado carregado do save');
            }
        } catch (error) {
            console.error('❌ Erro ao carregar estado:', error);
        }
    }
    
    async saveState() {
        try {
            const stateToSave = {
                ...this.state,
                system: {
                    ...this.state.system,
                    lastSave: Date.now()
                }
            };
            
            localStorage.setItem('mundo_vivo_save', JSON.stringify(stateToSave));
            
            // Salvar também no IndexedDB para maior capacidade
            await this.saveToIndexedDB(stateToSave);
            
            this.dispatch({ type: 'SYSTEM_SAVE_GAME' });
            console.log('💾 Estado salvo');
            
            return true;
        } catch (error) {
            console.error('❌ Erro ao salvar estado:', error);
            return false;
        }
    }
    
    async saveToIndexedDB(state) {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('MundoVivoSaves', 1);
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains('saves')) {
                    db.createObjectStore('saves', { keyPath: 'slot' });
                }
            };
            
            request.onsuccess = (event) => {
                const db = event.target.result;
                const transaction = db.transaction('saves', 'readwrite');
                const store = transaction.objectStore('saves');
                
                const saveData = {
                    slot: this.state.system.currentSaveSlot,
                    data: state,
                    timestamp: Date.now(),
                    playTime: state.player.playTime
                };
                
                const putRequest = store.put(saveData);
                
                putRequest.onsuccess = () => resolve();
                putRequest.onerror = () => reject(putRequest.error);
            };
            
            request.onerror = () => reject(request.error);
        });
    }
    
    // Autosave
    setupAutosave() {
        setInterval(() => {
            if (this.state.system.currentSaveSlot !== 0) { // Não autosave no slot 0 (menu)
                this.saveState();
            }
        }, this.state.system.autoSaveInterval * 1000);
    }
    
    queueAutosave() {
        // Debounce de autosave
        if (this.autosaveTimeout) {
            clearTimeout(this.autosaveTimeout);
        }
        
        this.autosaveTimeout = setTimeout(() => {
            if (this.state.system.currentSaveSlot !== 0) {
                this.saveState();
            }
        }, 5000); // 5 segundos após a última mudança
    }
    
    // Middlewares
    setupDefaultMiddlewares() {
        // Logger middleware
        this.middlewares.push((action, state) => {
            if (process.env.NODE_ENV !== 'production') {
                console.log('🔧 Action:', action.type, action.payload || '');
            }
            return action;
        });
        
        // Analytics middleware
        this.middlewares.push((action, state) => {
            if (window.gameAnalytics) {
                window.gameAnalytics.trackEvent('state_action', {
                    type: action.type,
                    timestamp: Date.now()
                });
            }
            return action;
        });
        
        // Validation middleware
        this.middlewares.push((action, state) => {
            // Validar ações específicas
            switch (action.type) {
                case 'PLAYER_ADD_MONEY':
                    if (action.payload.amount < 0 && 
                        Math.abs(action.payload.amount) > state.player.money &&
                        !state.debug.unlimitedMoney) {
                        console.warn('⚠️ Tentativa de remover mais dinheiro do que disponível');
                        return { ...action, payload: { amount: -state.player.money } };
                    }
                    break;
                    
                case 'PLAYER_UPDATE_STATS':
                    // Garantir que stats não ultrapassem limites
                    const stats = { ...action.payload.stats };
                    Object.keys(stats).forEach(key => {
                        if (key.includes('Health') || key.includes('Mana') || key.includes('Stamina')) {
                            const maxKey = 'max' + key.charAt(0).toUpperCase() + key.slice(1);
                            if (stats[key] > state.player.stats[maxKey]) {
                                stats[key] = state.player.stats[maxKey];
                            }
                            if (stats[key] < 0) stats[key] = 0;
                        }
                    });
                    return { ...action, payload: { stats } };
            }
            
            return action;
        });
    }
    
    // Helpers
    calculateExpForLevel(level) {
        return Math.floor(100 * Math.pow(1.5, level - 1));
    }
    
    levelUpAttributes(currentAttributes) {
        const newAttributes = { ...currentAttributes };
        
        // Cada level up dá 5 pontos para distribuir
        // Aqui distribui automaticamente por enquanto
        // Futuramente o jogador escolherá
        Object.keys(newAttributes).forEach(attr => {
            newAttributes[attr] += 1; // +1 em todos por enquanto
        });
        
        return newAttributes;
    }
    
    // Métodos utilitários
    getPlayer() {
        return this.state.player;
    }
    
    getWorld() {
        return this.state.world;
    }
    
    getMagic() {
        return this.state.magic;
    }
    
    getUI() {
        return this.state.ui;
    }
    
    getSettings() {
        return this.state.settings;
    }
    
    // Action creators
    static actions = {
        movePlayer: (position) => ({
            type: 'PLAYER_MOVE',
            payload: { position }
        }),
        
        updatePlayerStats: (stats) => ({
            type: 'PLAYER_UPDATE_STATS',
            payload: { stats }
        }),
        
        addExperience: (amount) => ({
            type: 'PLAYER_ADD_EXPERIENCE',
            payload: { amount }
        }),
        
        addMoney: (amount) => ({
            type: 'PLAYER_ADD_MONEY',
            payload: { amount }
        }),
        
        addItem: (item) => ({
            type: 'PLAYER_ADD_ITEM',
            payload: { item }
        }),
        
        updateTime: (time) => ({
            type: 'WORLD_UPDATE_TIME',
            payload: { time }
        }),
        
        changeWeather: (weather) => ({
            type: 'WORLD_CHANGE_WEATHER',
            payload: { weather }
        }),
        
        discoverMagic: () => ({
            type: 'MAGIC_DISCOVER'
        }),
        
        chooseMagicClass: (className) => ({
            type: 'MAGIC_CHOOSE_CLASS',
            payload: { class: className }
        }),
        
        openWindow: (window) => ({
            type: 'UI_OPEN_WINDOW',
            payload: { window }
        }),
        
        closeWindow: (id) => ({
            type: 'UI_CLOSE_WINDOW',
            payload: { id }
        }),
        
        showDialogue: (dialogue) => ({
            type: 'UI_SHOW_DIALOGUE',
            payload: { dialogue }
        }),
        
        updateSettings: (settings) => ({
            type: 'SETTINGS_UPDATE',
            payload: { settings }
        })
    };
}

// Exportar singleton
export const stateManager = new StateManager();