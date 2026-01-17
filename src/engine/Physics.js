/**
 * Sistema de Física 2D simplificado
 * Colisões AABB e movimento
 */
export default class Physics {
    constructor() {
        this.gravity = 0.5;
        this.friction = 0.9;
        this.collisionLayers = {
            terrain: 0x0001,
            entities: 0x0002,
            players: 0x0004,
            triggers: 0x0008,
            projectiles: 0x0010
        };
        
        this.collisionGrid = [];
        this.gridSize = 32;
        this.initGrid();
    }
    
    initGrid() {
        // Inicializar grid de colisão
        const gridWidth = Math.ceil(384 / this.gridSize);
        const gridHeight = Math.ceil(216 / this.gridSize);
        
        for (let y = 0; y < gridHeight; y++) {
            this.collisionGrid[y] = [];
            for (let x = 0; x < gridWidth; x++) {
                this.collisionGrid[y][x] = {
                    static: [],
                    dynamic: []
                };
            }
        }
    }
    
    update(entity, deltaTime, obstacles = []) {
        if (!entity) return;
        
        // Aplicar gravidade se não estiver no chão
        if (!entity.onGround && entity.applyGravity !== false) {
            entity.velocityY += this.gravity;
        }
        
        // Aplicar atrito
        entity.velocityX *= this.friction;
        entity.velocityY *= this.friction;
        
        // Calcular movimento
        const moveX = entity.velocityX * deltaTime;
        const moveY = entity.velocityY * deltaTime;
        
        // Verificar colisões
        const collisions = this.checkCollisions(entity, moveX, moveY, obstacles);
        
        // Resolver colisões
        this.resolveCollisions(entity, collisions);
        
        // Atualizar posição
        if (collisions.horizontal === 0) {
            entity.x += moveX;
        }
        
        if (collisions.vertical === 0) {
            entity.y += moveY;
        }
        
        // Atualizar estado no chão
        entity.onGround = collisions.bottom;
        
        // Atualizar no grid
        this.updateGrid(entity);
        
        return collisions;
    }
    
    checkCollisions(entity, moveX, moveY, obstacles) {
        const collisions = {
            left: false,
            right: false,
            top: false,
            bottom: false,
            horizontal: 0,
            vertical: 0
        };
        
        // Calcular bounding box futura
        const futureBounds = {
            x: entity.x + moveX,
            y: entity.y + moveY,
            width: entity.width,
            height: entity.height
        };
        
        // Verificar colisões com obstáculos
        for (const obstacle of obstacles) {
            if (this.checkAABBCollision(futureBounds, obstacle)) {
                // Determinar direção da colisão
                const penetration = this.getPenetration(futureBounds, obstacle);
                
                // Resolver na direção de menor penetração
                if (Math.abs(penetration.x) < Math.abs(penetration.y)) {
                    // Colisão horizontal
                    collisions.horizontal = penetration.x;
                    if (penetration.x > 0) {
                        collisions.left = true;
                    } else {
                        collisions.right = true;
                    }
                } else {
                    // Colisão vertical
                    collisions.vertical = penetration.y;
                    if (penetration.y > 0) {
                        collisions.top = true;
                    } else {
                        collisions.bottom = true;
                    }
                }
                
                // Se colidiu com o chão, parar queda
                if (collisions.bottom) {
                    entity.velocityY = 0;
                    entity.onGround = true;
                }
                
                // Se colidiu com teto, parar pulo
                if (collisions.top) {
                    entity.velocityY = 0;
                }
            }
        }
        
        return collisions;
    }
    
    checkAABBCollision(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }
    
    getPenetration(a, b) {
        const penetration = { x: 0, y: 0 };
        
        // Calcular sobreposição em X
        const overlapX = Math.min(
            a.x + a.width - b.x,
            b.x + b.width - a.x
        );
        
        // Calcular sobreposição em Y
        const overlapY = Math.min(
            a.y + a.height - b.y,
            b.y + b.height - a.y
        );
        
        // Determinar direção
        if (overlapX < overlapY) {
            penetration.x = a.x < b.x ? -overlapX : overlapX;
        } else {
            penetration.y = a.y < b.y ? -overlapY : overlapY;
        }
        
        return penetration;
    }
    
    resolveCollisions(entity, collisions) {
        // Resolver colisões horizontais
        if (collisions.horizontal !== 0) {
            entity.x += collisions.horizontal;
            entity.velocityX = 0;
        }
        
        // Resolver colisões verticais
        if (collisions.vertical !== 0) {
            entity.y += collisions.vertical;
            entity.velocityY = 0;
        }
    }
    
    updateGrid(entity) {
        // Remover do grid anterior
        const oldCellX = Math.floor(entity.oldX / this.gridSize);
        const oldCellY = Math.floor(entity.oldY / this.gridSize);
        
        if (this.collisionGrid[oldCellY] && this.collisionGrid[oldCellY][oldCellX]) {
            const index = this.collisionGrid[oldCellY][oldCellX].dynamic.indexOf(entity);
            if (index > -1) {
                this.collisionGrid[oldCellY][oldCellX].dynamic.splice(index, 1);
            }
        }
        
        // Adicionar ao novo grid
        const newCellX = Math.floor(entity.x / this.gridSize);
        const newCellY = Math.floor(entity.y / this.gridSize);
        
        if (this.collisionGrid[newCellY] && this.collisionGrid[newCellY][newCellX]) {
            this.collisionGrid[newCellY][newCellX].dynamic.push(entity);
        }
        
        // Guardar posição antiga
        entity.oldX = entity.x;
        entity.oldY = entity.y;
    }
    
    raycast(startX, startY, endX, endY, obstacles) {
        const result = {
            hit: false,
            point: { x: endX, y: endY },
            distance: Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2),
            normal: { x: 0, y: 0 }
        };
        
        // Implementação básica de raycast
        const dx = endX - startX;
        const dy = endY - startY;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        const stepX = dx / steps;
        const stepY = dy / steps;
        
        let x = startX;
        let y = startY;
        
        for (let i = 0; i < steps; i++) {
            x += stepX;
            y += stepY;
            
            // Verificar colisão em cada ponto
            for (const obstacle of obstacles) {
                if (
                    x >= obstacle.x &&
                    x <= obstacle.x + obstacle.width &&
                    y >= obstacle.y &&
                    y <= obstacle.y + obstacle.height
                ) {
                    result.hit = true;
                    result.point = { x, y };
                    result.distance = Math.sqrt((x - startX) ** 2 + (y - startY) ** 2);
                    
                    // Calcular normal (simplificado)
                    const centerX = obstacle.x + obstacle.width / 2;
                    const centerY = obstacle.y + obstacle.height / 2;
                    result.normal = {
                        x: x - centerX,
                        y: y - centerY
                    };
                    
                    // Normalizar
                    const length = Math.sqrt(result.normal.x ** 2 + result.normal.y ** 2);
                    if (length > 0) {
                        result.normal.x /= length;
                        result.normal.y /= length;
                    }
                    
                    return result;
                }
            }
        }
        
        return result;
    }
    
    // Métodos auxiliares
    applyForce(entity, forceX, forceY) {
        entity.velocityX += forceX;
        entity.velocityY += forceY;
    }
    
    setGravity(value) {
        this.gravity = value;
    }
    
    setFriction(value) {
        this.friction = value;
    }
    
    // Sistema de layers de colisão
    checkLayerCollision(layerA, layerB) {
        return (this.collisionLayers[layerA] & this.collisionLayers[layerB]) !== 0;
    }
    
    addCollisionLayer(name, bit) {
        this.collisionLayers[name] = bit;
    }
}

// Exportar singleton
export const physics = new Physics();