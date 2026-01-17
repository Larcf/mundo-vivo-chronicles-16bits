/**
 * Enemy.js - Entidade de Inimigo
 */

export class Enemy {
    constructor(id, type, level = 1) {
        // Identificação
        this.id = id;
        this.type = type;
        this.name = type.charAt(0).toUpperCase() + type.slice(1);
        this.level = level;
        
        // Posição
        this.x = 0;
        this.y = 0;
        this.width = 16;
        this.height = 16;
        this.direction = 'down';
        
        // Atributos
        this.attributes = this.calculateAttributes();
        
        // Status
        this.status = {
            health: this.attributes.maxHealth,
            maxHealth: this.attributes.maxHealth,
            mana: this.attributes.maxMana,
            maxMana: this.attributes.maxMana
        };
        
        // Comportamento
        this.behavior = 'idle'; // idle, patrol, chase, attack, flee
        this.aggroRange = 100;
        this.attackRange = 40;
        this.fleeThreshold = 0.2; // % de vida para fugir
        
        // Combate
        this.attackDamage = this.attributes.strength * 2;
        this.attackSpeed = 1.0;
        this.attackCooldown = 0;
        this.abilities = [];
        this.lootTable = [];
        this.experienceReward = this.level * 10;
        
        // Pathfinding
        this.path = [];
        this.pathIndex = 0;
        this.moveSpeed = this.attributes.dexterity * 0.1;
        
        // Estado
        this.isAlive = true;
        this.target = null;
        this.spawnTime = Date.now();
        this.respawnTime = 60000; // 1 minuto
        
        // Animação
        this.animation = {
            current: 'idle',
            frame: 0,
            timer: 0,
            frameTime: 150
        };
        
        // Efeitos
        this.activeEffects = [];
        
        console.log(`Inimigo criado: ${this.name} (Level ${level})`);
    }
    
    /**
     * Calcula atributos baseado no tipo e nível
     */
    calculateAttributes() {
        const baseStats = {
            // Stats base por tipo
            goblin: { strength: 5, dexterity: 8, intelligence: 2, resistance: 3, will: 2, energy: 6 },
            skeleton: { strength: 7, dexterity: 5, intelligence: 1, resistance: 4, will: 1, energy: 4 },
            slime: { strength: 3, dexterity: 3, intelligence: 1, resistance: 2, will: 1, energy: 3 },
            bandit: { strength: 8, dexterity: 7, intelligence: 4, resistance: 5, will: 3, energy: 7 },
            wolf: { strength: 6, dexterity: 9, intelligence: 1, resistance: 4, will: 1, energy: 8 }
        };
        
        const typeStats = baseStats[this.type] || baseStats.goblin;
        const levelMultiplier = 1 + (this.level - 1) * 0.1;
        
        return {
            strength: Math.floor(typeStats.strength * levelMultiplier),
            dexterity: Math.floor(typeStats.dexterity * levelMultiplier),
            intelligence: Math.floor(typeStats.intelligence * levelMultiplier),
            resistance: Math.floor(typeStats.resistance * levelMultiplier),
            will: Math.floor(typeStats.will * levelMultiplier),
            energy: Math.floor(typeStats.energy * levelMultiplier),
            maxHealth: Math.floor(50 + typeStats.resistance * 5 * levelMultiplier),
            maxMana: Math.floor(20 + typeStats.will * 3 * levelMultiplier)
        };
    }
    
    /**
     * Atualiza o inimigo
     */
    update(deltaTime, player, physics) {
        if (!this.isAlive) return;
        
        // Atualizar cooldowns
        this.updateCooldowns(deltaTime);
        
        // Atualizar efeitos
        this.updateEffects(deltaTime);
        
        // Atualizar comportamento
        this.updateBehavior(deltaTime, player, physics);
        
        // Atualizar movimento
        this.updateMovement(deltaTime);
        
        // Atualizar animação
        this.updateAnimation(deltaTime);
        
        // Atualizar regeneração
        this.updateRegeneration(deltaTime);
    }
    
    /**
     * Atualiza comportamento
     */
    updateBehavior(deltaTime, player, physics) {
        const distanceToPlayer = this.getDistanceTo(player.x, player.y);
        
        switch (this.behavior) {
            case 'idle':
                // Verificar se jogador está no alcance
                if (distanceToPlayer <= this.aggroRange) {
                    this.behavior = 'chase';
                    this.target = player;
                    console.log(`${this.name} está perseguindo o jogador!`);
                } else {
                    // Patrulha aleatória
                    if (Math.random() < 0.01) { // 1% de chance por frame
                        this.wander();
                    }
                }
                break;
                
            case 'patrol':
                // Seguir rota de patrulha
                if (this.path.length === 0 || !this.isMoving) {
                    this.setPatrolRoute();
                }
                
                // Verificar jogador
                if (distanceToPlayer <= this.aggroRange) {
                    this.behavior = 'chase';
                    this.target = player;
                }
                break;
                
            case 'chase':
                if (!this.target || !this.target.isAlive) {
                    this.behavior = 'idle';
                    this.target = null;
                    break;
                }
                
                // Verificar se jogador fugiu
                if (distanceToPlayer > this.aggroRange * 1.5) {
                    this.behavior = 'idle';
                    this.target = null;
                    break;
                }
                
                // Verificar se pode atacar
                if (distanceToPlayer <= this.attackRange) {
                    this.behavior = 'attack';
                    this.attackCooldown = this.attackSpeed;
                } else {
                    // Perseguir jogador
                    this.moveTo(this.target.x, this.target.y);
                }
                break;
                
            case 'attack':
                if (!this.target || !this.target.isAlive) {
                    this.behavior = 'idle';
                    this.target = null;
                    break;
                }
                
                // Atacar se cooldown acabou
                if (this.attackCooldown <= 0) {
                    this.attack(this.target);
                    this.attackCooldown = this.attackSpeed;
                }
                
                // Verificar se jogador fugiu
                if (distanceToPlayer > this.attackRange) {
                    this.behavior = 'chase';
                }
                
                // Verificar se deve fugir
                if (this.status.health / this.status.maxHealth <= this.fleeThreshold) {
                    this.behavior = 'flee';
                }
                break;
                
            case 'flee':
                // Fugir do jogador
                const fleeX = this.x + (this.x - player.x);
                const fleeY = this.y + (this.y - player.y);
                this.moveTo(fleeX, fleeY);
                
                // Parar de fugir se jogador longe
                if (distanceToPlayer > this.aggroRange * 2) {
                    this.behavior = 'idle';
                    this.target = null;
                }
                break;
        }
    }
    
    /**
     * Ataca um alvo
     */
    attack(target) {
        if (!target || !target.isAlive) return;
        
        // Calcular dano
        const damage = this.calculateDamage(target);
        const actualDamage = target.takeDamage(damage, 'physical');
        
        // Efeitos visuais/auditivos
        this.animation.current = 'attack';
        this.animation.frame = 0;
        this.animation.timer = 0;
        
        // Criar partícula de dano
        if (window.game?.effects) {
            window.game.eeffects.createDamageNumber(
                target.x + target.width / 2,
                target.y,
                actualDamage,
                'physical'
            );
        }
        
        console.log(`${this.name} atacou ${target.name} causando ${actualDamage} de dano!`);
        
        return actualDamage;
    }
    
    /**
     * Calcula dano do ataque
     */
    calculateDamage(target) {
        const baseDamage = this.attackDamage;
        const critChance = this.attributes.dexterity * 0.01;
        const isCrit = Math.random() < critChance;
        
        let damage = baseDamage;
        
        if (isCrit) {
            damage *= 1.5 + (this.attributes.dexterity * 0.01);
        }
        
        // Aleatoriedade
        damage *= 0.9 + Math.random() * 0.2;
        
        return Math.floor(damage);
    }
    
    /**
     * Recebe dano
     */
    takeDamage(amount, damageType = 'physical', attacker = null) {
        if (!this.isAlive) return 0;
        
        // Calcular redução de dano
        let reduction = 0;
        
        switch (damageType) {
            case 'physical':
                reduction = this.attributes.resistance * 0.5;
                break;
            case 'magical':
                reduction = this.attributes.will * 0.3;
                break;
        }
        
        const finalDamage = Math.max(1, amount - reduction);
        this.status.health = Math.max(0, this.status.health - finalDamage);
        
        // Definir agressor como alvo
        if (attacker && !this.target) {
            this.target = attacker;
            this.behavior = 'chase';
        }
        
        // Verificar morte
        if (this.status.health <= 0) {
            this.die(attacker);
        }
        
        // Efeito de dano
        this.addEffect({
            type: 'damage_flash',
            duration: 0.2,
            onApply: (enemy) => {
                // Flash vermelho
            }
        });
        
        return finalDamage;
    }
    
    /**
     * Mata o inimigo
     */
    die(killer) {
        this.isAlive = false;
        this.animation.current = 'death';
        this.animation.frame = 0;
        
        // Dar experiência ao jogador
        if (killer && killer.type === 'player') {
            killer.addExperience(this.experienceReward, 'combat');
            
            // Dropar loot
            this.dropLoot(killer);
            
            // Atualizar estatísticas
            if (window.gameState) {
                const kills = window.gameState.player.kills || {};
                kills[this.type] = (kills[this.type] || 0) + 1;
                window.gameState.updateState('player.kills', kills);
            }
        }
        
        console.log(`${this.name} foi derrotado!`);
        
        // Agendar respawn
        setTimeout(() => {
            this.respawn();
        }, this.respawnTime);
    }
    
    /**
     * Dropar loot
     */
    dropLoot(killer) {
        if (this.lootTable.length === 0) return;
        
        const droppedItems = [];
        
        this.lootTable.forEach(loot => {
            const roll = Math.random() * 100;
            if (roll <= loot.chance) {
                const quantity = loot.minQuantity + 
                    Math.floor(Math.random() * (loot.maxQuantity - loot.minQuantity + 1));
                
                // Adicionar ao jogador
                if (killer.addItem(loot.item, quantity)) {
                    droppedItems.push({
                        item: loot.item.name,
                        quantity: quantity
                    });
                }
            }
        });
        
        // Dinheiro aleatório
        const moneyDrop = Math.floor(Math.random() * this.level * 10) + 1;
        killer.inventory.money += moneyDrop;
        
        // Notificação
        if (droppedItems.length > 0 || moneyDrop > 0) {
            const lootMessage = [
                `Você recebeu ${moneyDrop} GC`,
                ...droppedItems.map(item => `${item.quantity}x ${item.item}`)
            ].join(', ');
            
            console.log(lootMessage);
            
            if (window.game?.ui) {
                window.game.ui.showNotification(lootMessage, 'loot');
            }
        }
    }
    
    /**
     * Respawna o inimigo
     */
    respawn() {
        this.isAlive = true;
        this.status.health = this.status.maxHealth;
        this.status.mana = this.status.maxMana;
        this.behavior = 'idle';
        this.target = null;
        this.activeEffects = [];
        this.animation.current = 'idle';
        
        // Reposicionar aleatoriamente próximo ao spawn original
        const spawnRange = 50;
        this.x += Math.random() * spawnRange * 2 - spawnRange;
        this.y += Math.random() * spawnRange * 2 - spawnRange;
        
        console.log(`${this.name} respawnou.`);
    }
    
    /**
     * Move para uma posição
     */
    moveTo(x, y) {
        // Pathfinding simples para MVP
        this.path = [{ x, y }];
        this.pathIndex = 0;
        this.isMoving = true;
    }
    
    /**
     * Patrulha aleatória
     */
    wander() {
        const wanderDistance = 100;
        const wanderX = this.x + (Math.random() * wanderDistance * 2 - wanderDistance);
        const wanderY = this.y + (Math.random() * wanderDistance * 2 - wanderDistance);
        this.moveTo(wanderX, wanderY);
    }
    
    /**
     * Define rota de patrulha
     */
    setPatrolRoute() {
        const patrolPoints = 3;
        this.path = [];
        
        for (let i = 0; i < patrolPoints; i++) {
            const patrolX = this.x + (Math.random() * 200 - 100);
            const patrolY = this.y + (Math.random() * 200 - 100);
            this.path.push({ x: patrolX, y: patrolY });
        }
        
        // Voltar ao início
        this.path.push({ x: this.path[0].x, y: this.path[0].y });
        this.pathIndex = 0;
        this.isMoving = true;
    }
    
    /**
     * Atualiza movimento
     */
    updateMovement(deltaTime) {
        if (!this.isMoving || this.path.length === 0) return;
        
        const target = this.path[this.pathIndex];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 2) {
            // Chegou ao ponto
            this.pathIndex++;
            
            if (this.pathIndex >= this.path.length) {
                // Chegou ao destino
                this.isMoving = false;
                this.path = [];
                this.pathIndex = 0;
                if (this.behavior === 'patrol') {
                    // Continuar patrulha
                    this.setPatrolRoute();
                } else {
                    this.animation.current = 'idle';
                }
                return;
            }
        } else {
            // Continuar movendo
            const moveX = (dx / distance) * this.moveSpeed * deltaTime * 60;
            const moveY = (dy / distance) * this.moveSpeed * deltaTime * 60;
            
            this.x += moveX;
            this.y += moveY;
            
            // Atualizar direção
            if (Math.abs(dx) > Math.abs(dy)) {
                this.direction = dx > 0 ? 'right' : 'left';
            } else {
                this.direction = dy > 0 ? 'down' : 'up';
            }
            
            if (this.behavior !== 'attack') {
                this.animation.current = 'walk';
            }
        }
    }
    
    /**
     * Atualiza animação
     */
    updateAnimation(deltaTime) {
        this.animation.timer += deltaTime * 1000;
        
        if (this.animation.timer >= this.animation.frameTime) {
            this.animation.frame = (this.animation.frame + 1) % 4;
            this.animation.timer = 0;
        }
        
        // Animação de morte
        if (this.animation.current === 'death' && this.animation.frame >= 3) {
            this.animation.frame = 3; // Último frame da morte
        }
    }
    
    /**
     * Atualiza cooldowns
     */
    updateCooldowns(deltaTime) {
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }
        
        for (const ability of this.abilities) {
            if (ability.cooldown > 0) {
                ability.cooldown -= deltaTime;
            }
        }
    }
    
    /**
     * Atualiza efeitos
     */
    updateEffects(deltaTime) {
        for (let i = this.activeEffects.length - 1; i >= 0; i--) {
            const effect = this.activeEffects[i];
            effect.duration -= deltaTime;
            
            if (effect.duration <= 0) {
                this.activeEffects.splice(i, 1);
                if (effect.onRemove) {
                    effect.onRemove(this);
                }
            } else if (effect.onTick) {
                effect.onTick(this, deltaTime);
            }
        }
    }
    
    /**
     * Atualiza regeneração
     */
    updateRegeneration(deltaTime) {
        if (this.behavior !== 'combat') {
            // Regenerar fora de combate
            const regenRate = this.attributes.resistance * 0.1;
            this.status.health = Math.min(
                this.status.maxHealth,
                this.status.health + regenRate * deltaTime
            );
            
            const manaRegen = this.attributes.will * 0.05;
            this.status.mana = Math.min(
                this.status.maxMana,
                this.status.mana + manaRegen * deltaTime
            );
        }
    }
    
    /**
     * Adiciona efeito
     */
    addEffect(effect) {
        this.activeEffects.push({
            ...effect,
            id: 'effect_' + Date.now() + '_' + Math.random()
        });
        
        if (effect.onApply) {
            effect.onApply(this);
        }
    }
    
    /**
     * Obtém distância até uma posição
     */
    getDistanceTo(x, y) {
        const dx = this.x - x;
        const dy = this.y - y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * Obtém bounds para colisão
     */
    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
    
    /**
     * Serializa inimigo para salvar
     */
    serialize() {
        return {
            id: this.id,
            type: this.type,
            name: this.name,
            level: this.level,
            x: this.x,
            y: this.y,
            status: { ...this.status },
            isAlive: this.isAlive,
            behavior: this.behavior,
            spawnTime: this.spawnTime,
            activeEffects: [...this.activeEffects],
            attackCooldown: this.attackCooldown
        };
    }
    
    /**
     * Desserializa inimigo de dados salvos
     */
    deserialize(data) {
        Object.assign(this, data);
        
        // Recalcular atributos se necessário
        if (!this.attributes) {
            this.attributes = this.calculateAttributes();
        }
        
        return this;
    }
}