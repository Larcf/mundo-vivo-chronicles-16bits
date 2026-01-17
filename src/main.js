// Mundo Vivo: Chronicles 16-bits - Ponto de entrada principal
//import GameEngine from './engine/State.js';
//import Renderer from './engine/Renderer.js';
import Player from './game/entities/Player.js';
import GameWorld from './game/world/MapLoader.js';
import HUD from './ui/HUD.js';
import Storage from './utils/storage.js';

class MundoVivoGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.engine = new GameEngine();
        this.renderer = new Renderer(this.canvas);
        this.player = null;
        this.world = null;
        this.hud = new HUD();
        this.isRunning = false;
        this.lastTime = 0;
        this.fps = 0;
        
        this.init();
    }
    
    async init() {
        console.log('🚀 Inicializando Mundo Vivo: Chronicles 16-bits...');
        
        // Carregar configurações
        await this.loadConfig();
        
        // Inicializar sistemas
        await this.initSystems();
        
        // Registrar Service Worker
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/service-worker.js');
        }
        
        // Iniciar loop do jogo
        this.start();
        
        // Inicializar analytics
        this.initAnalytics();
    }
    
    async loadConfig() {
        try {
            const response = await fetch('./src/data/world_config.json');
            this.config = await response.json();
            console.log('✅ Configurações carregadas');
        } catch (error) {
            console.error('❌ Erro ao carregar configurações:', error);
        }
    }
    
    async initSystems() {
        // Inicializar armazenamento
        await Storage.init();
        
        // Carregar saves existentes
        const saves = await Storage.getSaves();
        this.hud.updateSaveSlots(saves.length);
        
        // Configurar eventos
        this.setupEvents();
        
        // Mostrar menu principal
        this.showMainMenu();
    }
    
    setupEvents() {
        // Eventos do menu
        document.getElementById('btn-new-game').addEventListener('click', () => {
            this.startNewGame();
        });
        
        document.getElementById('btn-load-game').addEventListener('click', () => {
            this.showLoadGame();
        });
        
        // Eventos de teclado
        document.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });
        
        document.addEventListener('keyup', (e) => {
            this.handleKeyUp(e);
        });
        
        // Eventos de redimensionamento
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
    }
    
    startNewGame() {
        console.log('🎮 Iniciando novo jogo...');
        
        // Esconder menu
        document.getElementById('main-menu').classList.add('hidden');
        
        // Mostrar criação de personagem
        this.showCharacterCreation();
    }
    
    showCharacterCreation() {
        const creationScreen = document.getElementById('character-creation');
        creationScreen.classList.remove('hidden');
        
        // Gerar interface de criação
        creationScreen.innerHTML = `
            <div class="creation-container">
                <h2>Criação do Personagem</h2>
                <div class="creation-form">
                    <div class="form-group">
                        <label for="character-name">Nome:</label>
                        <input type="text" id="character-name" maxlength="20" placeholder="Seu nome">
                    </div>
                    
                    <div class="form-group">
                        <label for="character-origin">Origem:</label>
                        <select id="character-origin">
                            <option value="urban">Urbano</option>
                            <option value="rural">Rural</option>
                            <option value="academic">Acadêmico</option>
                            <option value="mystic">Místico</option>
                        </select>
                    </div>
                    
                    <div class="attribute-points">
                        <h3>Pontos de Atributo (25 pontos)</h3>
                        <div class="attributes-grid">
                            <div class="attribute">
                                <span>Força</span>
                                <div class="attribute-controls">
                                    <button class="btn-dec">-</button>
                                    <span class="value">5</span>
                                    <button class="btn-inc">+</button>
                                </div>
                            </div>
                            <!-- Mais atributos... -->
                        </div>
                        <div class="points-remaining">Pontos restantes: <span>25</span></div>
                    </div>
                    
                    <div class="creation-actions">
                        <button id="btn-start-game" class="menu-btn">Iniciar Jornada</button>
                        <button id="btn-back-menu" class="menu-btn">Voltar</button>
                    </div>
                </div>
            </div>
        `;
        
        // Configurar eventos da criação
        document.getElementById('btn-start-game').addEventListener('click', () => {
            this.createCharacter();
        });
        
        document.getElementById('btn-back-menu').addEventListener('click', () => {
            creationScreen.classList.add('hidden');
            document.getElementById('main-menu').classList.remove('hidden');
        });
    }
    
    createCharacter() {
        const name = document.getElementById('character-name').value || 'Viajante';
        const origin = document.getElementById('character-origin').value;
        
        // Criar jogador
        this.player = new Player({
            name,
            origin,
            position: { x: 50, y: 50 }, // Posição inicial em SP
            attributes: {
                strength: 5,
                dexterity: 5,
                intelligence: 5,
                endurance: 5,
                willpower: 5,
                energy: 5
            }
        });
        
        // Inicializar mundo
        this.world = new GameWorld();
        this.world.loadMap('sao_paulo');
        
        // Esconder criação
        document.getElementById('character-creation').classList.add('hidden');
        
        // Iniciar jogo
        this.startGame();
    }
    
    startGame() {
        console.log('🕹️ Jogo iniciado!');
        this.isRunning = true;
        
        // Inicializar HUD
        this.hud.init(this.player);
        
        // Iniciar loop de jogo
        this.gameLoop();
    }
    
    gameLoop(timestamp = 0) {
        if (!this.isRunning) return;
        
        // Calcular delta time
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        // Calcular FPS
        this.fps = 1000 / deltaTime;
        
        // Atualizar lógica do jogo
        this.update(deltaTime);
        
        // Renderizar
        this.render();
        
        // Próximo frame
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Atualizar jogador
        if (this.player) {
            this.player.update(deltaTime);
        }
        
        // Atualizar mundo
        if (this.world) {
            this.world.update(deltaTime);
        }
        
        // Atualizar HUD
        this.hud.update(deltaTime);
    }
    
    render() {
        // Limpar canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Renderizar mundo
        if (this.world) {
            this.world.render(this.ctx, this.player.position);
        }
        
        // Renderizar jogador
        if (this.player) {
            this.player.render(this.ctx);
        }
        
        // Renderizar HUD
        this.hud.render(this.ctx);
        
        // Debug: mostrar FPS
        if (this.config?.debug) {
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '10px monospace';
            this.ctx.fillText(`FPS: ${Math.round(this.fps)}`, 10, 20);
        }
    }
    
    handleKeyDown(event) {
        // Prevenir comportamentos padrão
        if ([32, 37, 38, 39, 40, 73, 69, 27].includes(event.keyCode)) {
            event.preventDefault();
        }
        
        // Teclas de movimento
        const keys = {
            'ArrowUp': 'up',
            'ArrowDown': 'down', 
            'ArrowLeft': 'left',
            'ArrowRight': 'right',
            'w': 'up',
            's': 'down',
            'a': 'left',
            'd': 'right'
        };
        
        if (keys[event.key] && this.player) {
            this.player.setMovement(keys[event.key], true);
        }
        
        // Teclas de ação
        switch(event.key) {
            case ' ':
                // Interagir
                break;
            case 'i':
                // Inventário
                this.hud.toggleInventory();
                break;
            case 'e':
                // Menu de habilidades
                break;
            case 'Escape':
                // Menu de pausa
                break;
        }
    }
    
    handleKeyUp(event) {
        const keys = {
            'ArrowUp': 'up',
            'ArrowDown': 'down', 
            'ArrowLeft': 'left',
            'ArrowRight': 'right',
            'w': 'up',
            's': 'down',
            'a': 'left',
            'd': 'right'
        };
        
        if (keys[event.key] && this.player) {
            this.player.setMovement(keys[event.key], false);
        }
    }
    
    resizeCanvas() {
        const container = document.getElementById('game-container');
        const scale = Math.min(
            container.clientWidth / this.canvas.width,
            container.clientHeight / this.canvas.height
        );
        
        this.canvas.style.width = `${this.canvas.width * scale}px`;
        this.canvas.style.height = `${this.canvas.height * scale}px`;
    }
    
    showMainMenu() {
        document.getElementById('main-menu').classList.remove('hidden');
    }
    
    showLoadGame() {
        // Implementar carregamento de saves
        alert('Sistema de load em desenvolvimento!');
    }
    
    initAnalytics() {
        window.gameAnalytics = {
            trackEvent: (event, data) => {
                console.log(`📊 Analytics: ${event}`, data);
                // Implementar envio para servidor
            }
        };
    }
    
    start() {
        this.resizeCanvas();
        console.log('✅ Mundo Vivo pronto para jogar!');
    }
}

// Inicializar jogo quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    window.game = new MundoVivoGame();
});

// Exportar para debug
export default MundoVivoGame;