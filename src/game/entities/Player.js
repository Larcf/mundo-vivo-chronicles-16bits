/**
 * Entidade do Jogador
 * Controla personagem principal
 */
export default class Player {
    constructor(config = {}) {
        // Identificação
        this.id = config.id || `player_${Date.now()}`;
        this.name = config.name || 'Viajante';
        this.origin = config.origin || 'urban';
        
        // Posição e movimento
        this.x = config.position?.x || 0;
        this.y = config.position?.y || 0;
        this.oldX = this.x;
        this.oldY = this.y;
        this.width = 16;
        this.height = 24;
        this.speed = 2;
        
        // Física
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = true;
        this.facing = 'down';
        this.isMoving = false;
        
        // Atributos base
        this.attributes = {
            strength: config.attributes?.strength || 5,
            dexterity: config.attributes?.dexterity || 5,
            intelligence: config.attributes?.intelligence || 5,
            endurance: config.attributes?.endurance || 5,
            willpower: config.attributes?.willpower || 5,
            energy: config.attributes?.energy || 5
        };
        
        // Status atual
        this.stats = {
            health: 100,
            maxHealth: this.calculateMaxHealth(),
            mana: 50,
            maxMana: this.calculateMaxMana(),
            stamina: 100,
            maxStamina: this.calculateMaxStamina(),
            hunger: 100,
            thirst: 100,
            sanity: 100,
            fatigue: 0
        };
        
        // Progressão
        this.level = config.level || 1;
        this.experience = config.experience || 0;
        this.skillPoints = config.skillPoints || 0;
        
        // Inventário
        this.inventory = config.inventory || [];
        this.equipment = config.equipment || {
            head: null,
            chest: null,
            legs: null,
            feet: null,
            weapon: null,
            accessory1: null,
            accessory2: null
        };
        
        // Habilidades
        this.skills = config.skills || [];
        this.activeEffects = [];
        
        // Real vs Mágico
        this.realLife = {
            job: null,
            salary: 0,
            rent: 0,
            bills: 0,
            reputation: 0,
            relationships: {}
        };
        
        this.magicLife = {
            discovered: false,
            class: null,
            manaRegen: 1,
            spells: [],
            dimensions: []
        };
        
        // Controles
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false
        };
        
        // Sprite e animação
        this.sprite = null;
        this.animation = {
            frame: 0,
            timer: 0,
            speed: 100, // ms por frame
            current: 'idle_down'
        };
        
        // Interação
        this.interactionRange = 32;
        this.currentInteractable = null;
        
        this.init();
    }
    
    async init() {
        // Carregar sprite
        await this.loadSprite();
        
        // Configurar animações
        this.setupAnimations();
        
        // Inicializar habilidades base
        this.initSkills();
        
        console.log(`👤 Jogador criado: ${this.name}`);
    }
    
    async loadSprite() {
        try {
            const img = new Image();
            img.src = './src/assets/sprites/player_placeholder.png';
            await img.decode();
            this.sprite = img;
        } catch (error) {
            console.error('❌ Erro ao carregar sprite do jogador:', error);
            this.createPlaceholderSprite();
        }
    }
    
    createPlaceholderSprite() {
        // Criar sprite placeholder
        const canvas = document.createElement('canvas');
        canvas.width = 48; // 3 frames de 16px
        canvas.height = 64; // 4 direções de 16px
        
        const ctx = canvas.getContext('2d');
        
        // Desenhar frames para cada direção
        const colors = {
            down: '#3498db',
            up: '#2ecc71',
            left: '#e74c3c',
            right: '#f39c12'
        };
        
        Object.entries(colors).forEach(([direction, color], dirIndex) => {
            // 3 frames de animação
            for (let frame = 0; frame < 3; frame++) {
                const x = frame * 16;
                const y = dirIndex * 16;
                
                ctx.fillStyle = color;
                ctx.fillRect(x, y, 14, 14);
                
                // Detalhes
                ctx.fillStyle = '#fff';
                ctx.fillRect(x + 4, y + 4, 6, 6); // Corpo
                
                if (frame === 1) {
                    // Frame de movimento
                    ctx.fillStyle = color;
                    ctx.fillRect(x + 2, y + 2, 10, 10);
                }
            }
        });
        
        this.sprite = canvas;
    }
    
    setupAnimations() {
        this.animations = {
            idle_down: { frames: [0], speed: 0 },
            idle_up: { frames: [16], speed: 0 },
            idle_left: { frames: [32], speed: 0 },
            idle_right: { frames: [48], speed: 0 },
            walk_down: { frames: [0, 1, 0, 2], speed: 150 },
            walk_up: { frames: [16, 17, 16, 18], speed: 150 },
            walk_left: { frames: [32, 33, 32, 34], speed: 150 },
            walk_right: { frames: [48, 49, 48, 50], speed: 150 },
            run_down: { frames: [0, 1, 0, 2], speed: 75 },
            run_up: { frames: [16, 17, 16, 18], speed: 75 },
            run_left: { frames: [32, 33, 32, 34], speed: 75 },
            run_right: { frames: [48, 49, 48, 50], speed: 75 }
        };
    }
    
    initSkills() {
        // Habilidades base baseadas na origem
        switch(this.origin) {
            case 'urban':
                this.skills.push({
                    id: 'street_smart',
                    name: 'Esperteza de Rua',
                    level: 1,
                    description: '+10% dinheiro de trabalhos informais'
                });
                break;
                
            case 'rural':
                this.skills.push({
                    id: 'nature_affinity',
                    name: 'Afinidade com a Natureza',
                    level: 1,
                    description: '+20% eficiência em coleta'
                });
                break;
                
            case 'academic':
                this.skills.push({
                    id: 'quick_learner',
                    name: 'Aprendiz Rápido',
                    level: 1,
                    description: '+15% experiência ganha'
                });
                break;
                
            case 'mystic':
                this.skills.push({
                    id: 'sixth_sense',
                    name: 'Sexto Sentido',
                    level: 1,
                    description: 'Chance de detectar magia oculta'
                });
                break;
        }
    }
    
    update(deltaTime) {
        // Atualizar movimento
        this.updateMovement(deltaTime);
        
        // Atualizar animação
        this.updateAnimation(deltaTime);
        
        // Atualizar status
        this.updateStats(deltaTime);
        
        // Atualizar efeitos ativos
        this.updateEffects(deltaTime);
        
        // Verificar interações
        this.checkInteractions();
    }
    
    updateMovement(deltaTime) {
        // Calcular movimento baseado nas teclas pressionadas
        let moveX = 0;
        let moveY = 0;
        
        if (this.keys.up) moveY -= 1;
        if (this.keys.down) moveY += 1;
        if (this.keys.left) moveX -= 1;
        if (this.keys.right) moveX += 1;
        
        // Normalizar movimento diagonal
        if (moveX !== 0 && moveY !== 0) {
            moveX *= 0.7071; // 1/√2
            moveY *= 0.7071;
        }
        
        // Aplicar velocidade
        this.velocityX = moveX * this.speed;
        this.velocityY = moveY * this.speed;
        
        // Atualizar posição
        this.oldX = this.x;
        this.oldY = this.y;
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // Atualizar direção
        if (moveX !== 0 || moveY !== 0) {
            this.isMoving = true;
            
            if (Math.abs(moveY) > Math.abs(moveX)) {
                this.facing = moveY > 0 ? 'down' : 'up';
            } else {
                this.facing = moveX > 0 ? 'right' : 'left';
            }
        } else {
            this.isMoving = false;
        }
        
        // Limitar ao mundo (temporário)
        this.x = Math.max(0, Math.min(this.x, 100 * 16 - this.width));
        this.y = Math.max(0, Math.min(this.y, 100 * 16 - this.height));
    }
    
    updateAnimation(deltaTime) {
        // Determinar animação atual
        let animationName = `idle_${this.facing}`;
        
        if (this.isMoving) {
            animationName = `walk_${this.facing}`;
            
            // Se estiver correndo (Shift pressionado)
            if (this.keys.run && this.stats.stamina > 0) {
                animationName = `run_${this.facing}`;
                this.speed = 4;
                
                // Consumir stamina
                this.stats.stamina = Math.max(0, this.stats.stamina - 0.5);
            } else {
                this.speed = 2;
            }
        }
        
        // Mudar animação se necessário
        if (this.animation.current !== animationName) {
            this.animation.current = animationName;
            this.animation.frame = 0;
            this.animation.timer = 0;
        }
        
        // Avançar animação
        const anim = this.animations[animationName];
        if (anim.speed > 0) {
            this.animation.timer += deltaTime;
            
            if (this.animation.timer >= anim.speed) {
                this.animation.timer = 0;
                this.animation.frame = (this.animation.frame + 1) % anim.frames.length;
            }
        }
    }
    
    updateStats(deltaTime) {
        // Regeneração gradual
        const regenRate = deltaTime / 1000; // Por segundo
        
        // Regenerar saúde se não estiver ferido
        if (this.stats.health < this.stats.maxHealth && !this.hasEffect('bleeding')) {
            this.stats.health = Math.min(
                this.stats.maxHealth,
                this.stats.health + (0.1 * regenRate * this.attributes.endurance)
            );
        }
        
        // Regenerar mana
        if (this.stats.mana < this.stats.maxMana) {
            const regen = this.magicLife.discovered ? 
                this.magicLife.manaRegen : 0.5;
            
            this.stats.mana = Math.min(
                this.stats.maxMana,
                this.stats.mana + (regen * regenRate * this.attributes.willpower)
            );
        }
        
        // Regenerar stamina
        if (this.stats.stamina < this.stats.maxStamina && !this.isMoving) {
            this.stats.stamina = Math.min(
                this.stats.maxStamina,
                this.stats.stamina + (2 * regenRate * this.attributes.energy)
            );
        }
        
        // Fome e sede diminuem com o tempo
        this.stats.hunger = Math.max(0, this.stats.hunger - (0.01 * regenRate));
        this.stats.thirst = Math.max(0, this.stats.thirst - (0.02 * regenRate));
        
        // Fadiga aumenta com atividade
        if (this.isMoving) {
            this.stats.fatigue = Math.min(100, this.stats.fatigue + (0.1 * regenRate));
        } else {
            this.stats.fatigue = Math.max(0, this.stats.fatigue - (0.2 * regenRate));
        }
        
        // Efeitos da fome/sede/fadiga
        this.applyStatusEffects();
    }
    
    applyStatusEffects() {
        // Remover efeitos antigos
        this.activeEffects = this.activeEffects.filter(effect => 
            Date.now() < effect.expiresAt
        );
        
        // Aplicar efeitos baseados em status
        if (this.stats.hunger < 20) {
            this.addEffect({
                id: 'starving',
                name: 'Faminto',
                type: 'debuff',
                modifiers: { speed: -0.5, healthRegen: -0.8 },
                expiresAt: Date.now() + 60000 // 1 minuto
            });
        }
        
        if (this.stats.thirst < 20) {
            this.addEffect({
                id: 'dehydrated',
                name: 'Desidratado',
                type: 'debuff',
                modifiers: { staminaRegen: -0.8, manaRegen: -0.5 },
                expiresAt: Date.now() + 60000
            });
        }
        
        if (this.stats.fatigue > 80) {
            this.addEffect({
                id: 'exhausted',
                name: 'Exausto',
                type: 'debuff',
                modifiers: { speed: -0.3, staminaCost: 1.5 },
                expiresAt: Date.now() + 30000
            });
        }
    }
    
    updateEffects(deltaTime) {
        // Aplicar modificadores de efeitos ativos
        this.activeEffects.forEach(effect => {
            // Aplicar modificadores temporários
            // (seriam aplicados nos cálculos relevantes)
        });
    }
    
    checkInteractions() {
        // Verificar objetos interativos próximos
        // Implementar lógica de detecção
    }
    
    render(ctx, camera) {
        if (!this.sprite) return;
        
        const screenX = this.x - camera.x;
        const screenY = this.y - camera.y;
        
        // Obter frame atual da animação
        const anim = this.animations[this.animation.current];
        const frameIndex = anim.frames[this.animation.frame];
        const spriteX = (frameIndex % 3) * 16;
        const spriteY = Math.floor(frameIndex / 3) * 16;
        
        // Desenhar jogador
        ctx.drawImage(
            this.sprite,
            spriteX, spriteY, 16, 16,
            screenX, screenY, this.width, this.height
        );
        
        // Debug: mostrar hitbox
        if (window.game?.config?.debug?.showCollisions) {
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 1;
            ctx.strokeRect(screenX, screenY, this.width, this.height);
        }
    }
    
    // Métodos de controle
    setMovement(direction, pressed) {
        if (direction in this.keys) {
            this.keys[direction] = pressed;
        }
    }
    
    setRun(pressed) {
        this.keys.run = pressed;
    }
    
    // Métodos de combate
    takeDamage(amount, type = 'physical') {
        // Calcular redução de dano
        let reduction = 0;
        
        switch(type) {
            case 'physical':
                reduction = this.attributes.endurance * 0.5;
                break;
            case 'magical':
                reduction = this.attributes.willpower * 0.5;
                break;
        }
        
        const finalDamage = Math.max(1, amount - reduction);
        this.stats.health = Math.max(0, this.stats.health - finalDamage);
        
        // Adicionar efeito de dano
        if (finalDamage > 10) {
            this.addEffect({
                id: 'hurt',
                name: 'Ferido',
                type: 'debuff',
                modifiers: { speed: -0.2 },
                expiresAt: Date.now() + 5000
            });
        }
        
        return finalDamage;
    }
    
    heal(amount) {
        const oldHealth = this.stats.health;
        this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + amount);
        return this.stats.health - oldHealth;
    }
    
    // Métodos de magia
    discoverMagic() {
        this.magicLife.discovered = true;
        console.log('✨ Magia descoberta!');
        
        // Desbloquear primeira habilidade mágica
        this.unlockSkill('meditation', 1);
    }
    
    chooseMagicClass(className) {
        const validClasses = ['warrior', 'mage', 'archer', 'rogue', 'druid', 'shaman', 'monk', 'necromancer'];
        
        if (validClasses.includes(className)) {
            this.magicLife.class = className;
            console.log(`🎭 Classe mágica escolhida: ${className}`);
            
            // Desbloquear habilidades iniciais da classe
            this.unlockClassSkills(className);
            
            return true;
        }
        
        return false;
    }
    
    unlockClassSkills(className) {
        const classSkills = {
            warrior: ['heavy_strike', 'defensive_stance'],
            mage: ['fire_bolt', 'mana_shield'],
            archer: ['precise_shot', 'eagle_eye'],
            rogue: ['backstab', 'shadow_step'],
            druid: ['nature_touch', 'animal_companion'],
            shaman: ['spirit_walk', 'totem_summon'],
            monk: ['focused_punch', 'inner_peace'],
            necromancer: ['bone_spike', 'life_drain']
        };
        
        if (classSkills[className]) {
            classSkills[className].forEach(skillId => {
                this.unlockSkill(skillId, 1);
            });
        }
    }
    
    // Métodos de habilidades
    unlockSkill(skillId, level = 1) {
        const skillExists = this.skills.find(s => s.id === skillId);
        
        if (!skillExists) {
            this.skills.push({
                id: skillId,
                name: this.getSkillName(skillId),
                level,
                description: this.getSkillDescription(skillId)
            });
            
            console.log(`🎯 Habilidade desbloqueada: ${skillId} (nível ${level})`);
        } else if (skillExists.level < level) {
            skillExists.level = level;
        }
    }
    
    getSkillName(skillId) {
        const skillNames = {
            'meditation': 'Meditação',
            'heavy_strike': 'Golpe Pesado',
            'fire_bolt': 'Bola de Fogo',
            'precise_shot': 'Tiro Preciso',
            'backstab': 'Golpe pelas Costas'
        };
        
        return skillNames[skillId] || skillId;
    }
    
    getSkillDescription(skillId) {
        const descriptions = {
            'meditation': 'Regenera mana 50% mais rápido',
            'heavy_strike': 'Causa 150% de dano, mas é lento',
            'fire_bolt': 'Lança um projétil de fogo que causa dano mágico',
            'precise_shot': 'Ataque à distância com +25% de chance de crítico',
            'backstab': 'Causa dano extra quando ataca pelas costas'
        };
        
        return descriptions[skillId] || 'Sem descrição disponível';
    }
    
    // Métodos de efeitos
    addEffect(effect) {
        // Remover se já existir
        this.removeEffect(effect.id);
        
        this.activeEffects.push({
            ...effect,
            appliedAt: Date.now()
        });
        
        console.log(`⚡ Efeito aplicado: ${effect.name}`);
    }
    
    removeEffect(effectId) {
        const index = this.activeEffects.findIndex(e => e.id === effectId);
        if (index > -1) {
            this.activeEffects.splice(index, 1);
        }
    }
    
    hasEffect(effectId) {
        return this.activeEffects.some(e => e.id === effectId);
    }
    
    // Métodos de cálculo
    calculateMaxHealth() {
        return 80 + (this.attributes.endurance * 4);
    }
    
    calculateMaxMana() {
        return 30 + (this.attributes.willpower * 4);
    }
    
    calculateMaxStamina() {
        return 80 + (this.attributes.energy * 4);
    }
    
    calculateDamage() {
        const baseDamage = 10;
        const strengthBonus = this.attributes.strength * 1.5;
        const weaponBonus = this.equipment.weapon?.damage || 0;
        
        return baseDamage + strengthBonus + weaponBonus;
    }
    
    calculateDefense() {
        const baseDefense = 5;
        const enduranceBonus = this.attributes.endurance * 0.8;
        const armorBonus = Object.values(this.equipment)
            .filter(item => item)
            .reduce((sum, item) => sum + (item.defense || 0), 0);
        
        return baseDefense + enduranceBonus + armorBonus;
    }
    
    // Métodos de progressão
    addExperience(amount) {
        this.experience += amount;
        
        const neededExp = this.calculateExpForNextLevel();
        if (this.experience >= neededExp) {
            this.levelUp();
        }
    }
    
    calculateExpForNextLevel() {
        return Math.floor(100 * Math.pow(1.5, this.level - 1));
    }
    
    levelUp() {
        this.level++;
        this.experience -= this.calculateExpForNextLevel();
        this.skillPoints += 5;
        
        // Aumentar atributos base
        Object.keys(this.attributes).forEach(attr => {
            this.attributes[attr]++;
        });
        
        // Recalcular stats máximos
        this.stats.maxHealth = this.calculateMaxHealth();
        this.stats.maxMana = this.calculateMaxMana();
        this.stats.maxStamina = this.calculateMaxStamina();
        
        // Curar parcialmente
        this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + 20);
        this.stats.mana = Math.min(this.stats.maxMana, this.stats.mana + 10);
        
        console.log(`🎉 Level up! Agora nível ${this.level}`);
    }
    
    // Serialização
    serialize() {
        return {
            id: this.id,
            name: this.name,
            origin: this.origin,
            position: { x: this.x, y: this.y },
            attributes: { ...this.attributes },
            stats: { ...this.stats },
            level: this.level,
            experience: this.experience,
            skillPoints: this.skillPoints,
            inventory: [...this.inventory],
            equipment: { ...this.equipment },
            skills: [...this.skills],
            realLife: { ...this.realLife },
            magicLife: { ...this.magicLife }
        };
    }
    
    static deserialize(data) {
        const player = new Player(data);
        return player;
    }
}