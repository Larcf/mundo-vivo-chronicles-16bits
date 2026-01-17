/**
 * Sistema de Carregamento de Mapas
 */
export default class GameWorld {
    constructor() {
        this.currentMap = null;
        this.chunks = new Map();
        this.loadedChunks = new Set();
    }

    loadMap(mapName) {
        console.log(`🗺️ Carregando mapa: ${mapName}`);
        // Por enquanto, apenas cria um mapa vazio
        this.currentMap = {
            name: mapName,
            width: 100,
            height: 100,
            tiles: []
        };

        // Gerar tiles básicos
        for (let y = 0; y < this.currentMap.height; y++) {
            this.currentMap.tiles[y] = [];
            for (let x = 0; x < this.currentMap.width; x++) {
                this.currentMap.tiles[y][x] = {
                    type: Math.random() > 0.5 ? 'grass' : 'road',
                    walkable: true
                };
            }
        }
    }

    update(deltaTime) {
        // Atualizar lógica do mundo, se necessário
    }

    render(ctx, camera) {
        if (!this.currentMap) return;

        // Renderizar apenas os tiles visíveis
        const startX = Math.floor(camera.x / 16);
        const startY = Math.floor(camera.y / 16);
        const endX = Math.ceil((camera.x + 384) / 16);
        const endY = Math.ceil((camera.y + 216) / 16);

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                if (this.currentMap.tiles[y] && this.currentMap.tiles[y][x]) {
                    const tile = this.currentMap.tiles[y][x];
                    const screenX = x * 16 - camera.x;
                    const screenY = y * 16 - camera.y;

                    // Desenhar tile básico
                    ctx.fillStyle = tile.type === 'grass' ? '#2a9d3e' : '#555';
                    ctx.fillRect(screenX, screenY, 16, 16);

                    // Borda
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(screenX, screenY, 16, 16);
                }
            }
        }
    }
}