/**
 * Sistema de Renderização 16-bits
 * Canvas 2D com otimizações para pixel art
 */
export default class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false });
        this.layers = {
            background: document.createElement('canvas'),
            middleground: document.createElement('canvas'),
            foreground: document.createElement('canvas'),
            entities: document.createElement('canvas'),
            ui: document.createElement('canvas'),
            effects: document.createElement('canvas')
        };
        
        // Configurações de renderização
        this.virtualWidth = 384;
        this.virtualHeight = 216;
        this.scale = 5;
        this.pixelated = true;
        
        // Sistema de chunks
        this.chunkSize = 16;
        this.visibleChunks = new Set();
        
        // Otimizações
        this.dirtyRects = [];
        this.textureAtlas = new Map();
        this.objectPool = [];
        
        this.init();
    }
    
    init() {
        // Configurar contextos das layers
        Object.values(this.layers).forEach(layer => {
            layer.width = this.virtualWidth;
            layer.height = this.virtualHeight;
            layer.ctx = layer.getContext('2d');
            
            // Configurar pixel art
            layer.ctx.imageSmoothingEnabled = false;
            layer.ctx.webkitImageSmoothingEnabled = false;
            layer.ctx.msImageSmoothingEnabled = false;
        });
        
        // Configurar canvas principal
        this.canvas.width = this.virtualWidth;
        this.canvas.height = this.virtualHeight;
        this.canvas.style.imageRendering = 'pixelated';
        
        // Inicializar quad-tree
        this.initQuadTree();
        
        // Carregar atlas de texturas
        this.loadTextureAtlas();
    }
    
    initQuadTree() {
        // Implementação básica de quad-tree
        this.quadTree = {
            bounds: { x: 0, y: 0, width: this.virtualWidth, height: this.virtualHeight },
            maxObjects: 10,
            maxLevels: 5,
            level: 0,
            objects: [],
            nodes: []
        };
    }
    
    async loadTextureAtlas() {
        // Carregar spritesheets
        const spriteSheets = [
            { name: 'player', url: './src/assets/sprites/player_placeholder.png' },
            { name: 'tileset', url: './src/assets/tilesets/sao_paulo_tileset.png' }
        ];
        
        for (const sheet of spriteSheets) {
            try {
                const img = new Image();
                img.src = sheet.url;
                await img.decode();
                this.textureAtlas.set(sheet.name, img);
                console.log(`✅ Textura carregada: ${sheet.name}`);
            } catch (error) {
                console.error(`❌ Erro ao carregar textura ${sheet.name}:`, error);
                // Criar placeholder
                this.createPlaceholderTexture(sheet.name);
            }
        }
    }
    
    createPlaceholderTexture(name) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        // Gradiente simples
        const gradient = ctx.createLinearGradient(0, 0, 64, 64);
        gradient.addColorStop(0, '#ff0000');
        gradient.addColorStop(1, '#0000ff');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
        
        // Texto
        ctx.fillStyle = '#fff';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(name, 32, 32);
        
        this.textureAtlas.set(name, canvas);
    }
    
    render(scene, camera) {
        // Limpar dirty rects do frame anterior
        this.clearDirtyRects();
        
        // Calcular chunks visíveis
        this.calculateVisibleChunks(camera);
        
        // Renderizar cada layer
        this.renderLayer('background', scene.background, camera);
        this.renderLayer('middleground', scene.middleground, camera);
        this.renderLayer('foreground', scene.foreground, camera);
        this.renderLayer('entities', scene.entities, camera);
        this.renderLayer('effects', scene.effects, camera);
        this.renderLayer('ui', scene.ui);
        
        // Composição final
        this.compositeLayers();
        
        // Aplicar scale
        this.applyScale();
    }
    
    renderLayer(layerName, data, camera = null) {
        const layer = this.layers[layerName];
        const ctx = layer.ctx;
        
        // Limpar layer se necessário
        if (layerName !== 'ui') {
            ctx.clearRect(0, 0, this.virtualWidth, this.virtualHeight);
        }
        
        if (!data) return;
        
        // Renderizar baseado no tipo de layer
        switch(layerName) {
            case 'background':
            case 'middleground':
            case 'foreground':
                this.renderTiles(ctx, data, camera);
                break;
                
            case 'entities':
                this.renderEntities(ctx, data, camera);
                break;
                
            case 'effects':
                this.renderEffects(ctx, data);
                break;
                
            case 'ui':
                this.renderUI(ctx, data);
                break;
        }
    }
    
    renderTiles(ctx, tiles, camera) {
        if (!tiles || !camera) return;
        
        // Calcular área visível
        const startX = Math.floor(camera.x / this.chunkSize);
        const startY = Math.floor(camera.y / this.chunkSize);
        const endX = Math.ceil((camera.x + this.virtualWidth) / this.chunkSize);
        const endY = Math.ceil((camera.y + this.virtualHeight) / this.chunkSize);
        
        // Renderizar apenas tiles visíveis
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                if (tiles[y] && tiles[y][x]) {
                    const tile = tiles[y][x];
                    const screenX = (x * this.chunkSize) - camera.x;
                    const screenY = (y * this.chunkSize) - camera.y;
                    
                    // Desenhar tile
                    ctx.drawImage(
                        this.textureAtlas.get('tileset'),
                        tile.spriteX, tile.spriteY, 16, 16,
                        screenX, screenY, 16, 16
                    );
                    
                    // Marcar como dirty rect
                    this.addDirtyRect(screenX, screenY, 16, 16);
                }
            }
        }
    }
    
    renderEntities(ctx, entities, camera) {
        if (!entities || !camera) return;
        
        entities.forEach(entity => {
            if (this.isEntityVisible(entity, camera)) {
                const screenX = entity.x - camera.x;
                const screenY = entity.y - camera.y;
                
                // Desenhar entidade
                this.drawEntity(ctx, entity, screenX, screenY);
                
                // Marcar como dirty rect
                this.addDirtyRect(screenX, screenY, entity.width, entity.height);
            }
        });
    }
    
    drawEntity(ctx, entity, x, y) {
        // Implementação básica - expandir conforme necessário
        if (entity.sprite) {
            ctx.drawImage(
                entity.sprite,
                x, y,
                entity.width, entity.height
            );
        } else {
            // Placeholder
            ctx.fillStyle = entity.color || '#ff0000';
            ctx.fillRect(x, y, entity.width, entity.height);
            
            // Nome
            if (entity.name) {
                ctx.fillStyle = '#fff';
                ctx.font = '8px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(entity.name, x + entity.width/2, y - 5);
            }
        }
    }
    
    renderEffects(ctx, effects) {
        effects.forEach(effect => {
            // Implementar efeitos visuais
            ctx.save();
            
            // Aplicar transformações
            if (effect.rotation) {
                ctx.translate(effect.x + effect.width/2, effect.y + effect.height/2);
                ctx.rotate(effect.rotation);
                ctx.translate(-(effect.x + effect.width/2), -(effect.y + effect.height/2));
            }
            
            // Desenhar efeito
            ctx.globalAlpha = effect.alpha || 1;
            this.drawEffect(ctx, effect);
            ctx.globalAlpha = 1;
            
            ctx.restore();
        });
    }
    
    drawEffect(ctx, effect) {
        // Implementar diferentes tipos de efeitos
        switch(effect.type) {
            case 'particle':
                ctx.fillStyle = effect.color;
                ctx.fillRect(effect.x, effect.y, effect.size, effect.size);
                break;
                
            case 'flash':
                ctx.fillStyle = `rgba(255, 255, 255, ${effect.intensity})`;
                ctx.fillRect(0, 0, this.virtualWidth, this.virtualHeight);
                break;
        }
    }
    
    renderUI(ctx, uiElements) {
        // Renderizar elementos de UI
        uiElements.forEach(element => {
            // Implementar diferentes tipos de UI
            this.drawUIElement(ctx, element);
        });
    }
    
    drawUIElement(ctx, element) {
        switch(element.type) {
            case 'panel':
                ctx.fillStyle = element.backgroundColor || 'rgba(0, 0, 0, 0.8)';
                ctx.fillRect(element.x, element.y, element.width, element.height);
                
                // Borda
                ctx.strokeStyle = element.borderColor || '#fff';
                ctx.lineWidth = 2;
                ctx.strokeRect(element.x, element.y, element.width, element.height);
                break;
                
            case 'text':
                ctx.fillStyle = element.color || '#fff';
                ctx.font = element.font || '12px monospace';
                ctx.textAlign = element.align || 'left';
                ctx.fillText(element.text, element.x, element.y);
                break;
                
            case 'button':
                // Fundo
                ctx.fillStyle = element.backgroundColor || '#333';
                ctx.fillRect(element.x, element.y, element.width, element.height);
                
                // Borda
                ctx.strokeStyle = element.borderColor || '#555';
                ctx.lineWidth = 2;
                ctx.strokeRect(element.x, element.y, element.width, element.height);
                
                // Texto
                ctx.fillStyle = element.textColor || '#fff';
                ctx.font = '12px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(
                    element.text,
                    element.x + element.width/2,
                    element.y + element.height/2
                );
                break;
        }
    }
    
    compositeLayers() {
        // Limpar canvas principal
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.virtualWidth, this.virtualHeight);
        
        // Composição das layers
        const layersOrder = ['background', 'middleground', 'foreground', 'entities', 'effects', 'ui'];
        
        layersOrder.forEach(layerName => {
            this.ctx.drawImage(this.layers[layerName], 0, 0);
        });
    }
    
    applyScale() {
        // O scale é aplicado via CSS para manter qualidade pixel art
        this.canvas.style.width = `${this.virtualWidth * this.scale}px`;
        this.canvas.style.height = `${this.virtualHeight * this.scale}px`;
    }
    
    calculateVisibleChunks(camera) {
        this.visibleChunks.clear();
        
        if (!camera) return;
        
        const chunkX = Math.floor(camera.x / (this.chunkSize * 16));
        const chunkY = Math.floor(camera.y / (this.chunkSize * 16));
        
        // Adicionar chunks num raio de 2
        for (let y = chunkY - 2; y <= chunkY + 2; y++) {
            for (let x = chunkX - 2; x <= chunkX + 2; x++) {
                this.visibleChunks.add(`${x},${y}`);
            }
        }
    }
    
    isEntityVisible(entity, camera) {
        return (
            entity.x < camera.x + this.virtualWidth &&
            entity.x + entity.width > camera.x &&
            entity.y < camera.y + this.virtualHeight &&
            entity.y + entity.height > camera.y
        );
    }
    
    addDirtyRect(x, y, width, height) {
        this.dirtyRects.push({ x, y, width, height });
    }
    
    clearDirtyRects() {
        this.dirtyRects = [];
    }
    
    getObjectFromPool(type) {
        const obj = this.objectPool.find(o => o.type === type && !o.active);
        if (obj) {
            obj.active = true;
            return obj;
        }
        
        // Criar novo objeto se pool vazio
        return this.createPoolObject(type);
    }
    
    returnObjectToPool(obj) {
        obj.active = false;
    }
    
    createPoolObject(type) {
        const obj = { type, active: true };
        this.objectPool.push(obj);
        return obj;
    }
    
    // Métodos auxiliares
    setScale(scale) {
        this.scale = scale;
        this.applyScale();
    }
    
    resize(width, height) {
        this.virtualWidth = width;
        this.virtualHeight = height;
        
        // Atualizar todos os canvases
        Object.values(this.layers).forEach(layer => {
            layer.width = width;
            layer.height = height;
        });
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        this.applyScale();
    }
}

// Exportar singleton
export const renderer = new Renderer();