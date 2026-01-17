/**
 * NPC.js - Entidade de Personagem Não-Jogável
 */

export class NPC {
    constructor(id, name, type) {
        // Identificação
        this.id = id;
        this.name = name;
        this.type = type; // vendor, quest_giver, regular, etc.
        
        // Posição
        this.x = 0;
        this.y = 0;
        this.width = 16;
        this.height = 16;
        this.direction = 'down';
        
        // Schedule e comportamento
        this.schedule = [];
        this.currentScheduleIndex = 0;
        this.currentAction = null;
        this.actionTimer = 0;
        
        // Diálogo
        this.dialogues = {};
        this.currentDialogue = null;
        this.dialogueState = {};
        
        // Estado
        this.health = 100;
        this.isAlive = true;
        this.isInteractable = true;
        this.isMoving = false;
        
        // Relacionamento com jogador
        this.relationship = 0; // -100 a 100
        this.familiarity = 0; // 0 a 100
        this.memory = [];
        
        // Inventário (para vendedores)
        this.inventory = [];
        this.shopItems = [];
        
        // Animação
        this.animation = {
            current: 'idle',
            frame: 0,
            timer: 0,
            frameTime: 200
        };
        
        // Pathfinding
        this.path = [];
        this.pathIndex = 0;
        this.moveSpeed = 1.0;
        
        // Estado do jogo
        this.questStates = {};
        this.eventStates = {};
        
        console.log(`NPC criado: ${name} (${type})`);
    }
    
    /**
     * Atualiza o NPC
     */
    update(deltaTime, gameTime) {
        // Atualizar schedule
        this.updateSchedule(gameTime);
        
        // Atualizar ação atual
        this.updateAction(deltaTime);
        
        // Atualizar animação
        this.updateAnimation(deltaTime);
        
        // Atualizar pathfinding
        this.updateMovement(deltaTime);
    }
    
    /**
     * Atualiza schedule baseado no tempo do jogo
     */
    updateSchedule(gameTime) {
        if (this.schedule.length === 0) return;
        
        const currentTime = gameTime.hour * 60 + gameTime.minute;
        let newScheduleIndex = 0;
        
        // Encontrar schedule atual baseado no tempo
        for (let i = 0; i < this.schedule.length; i++) {
            const scheduleTime = this.schedule[i].time;
            if (currentTime >= scheduleTime) {
                newScheduleIndex = i;
            } else {
                break;
            }
        }
        
        // Mudar schedule se necessário
        if (newScheduleIndex !== this.currentScheduleIndex) {
            this.currentScheduleIndex = newScheduleIndex;
            const newSchedule = this.schedule[newScheduleIndex];
            this.setAction(newSchedule.action, newSchedule.location, newSchedule.duration);
        }
    }
    
    /**
     * Define uma ação para o NPC
     */
    setAction(action, location, duration = null) {
        this.currentAction = {
            type: action,
            location: location,
            duration: duration,
            startTime: Date.now()
        };
        
        this.actionTimer = 0;
        
        // Iniciar movimento se necessário
        if (location && (location.x !== this.x || location.y !== this.y)) {
            this.moveTo(location.x, location.y);
        }
        
        console.log(`${this.name} começou ação: ${action} em ${location ? `${location.x},${location.y}` : 'current location'}`);
    }
    
    /**
     * Atualiza ação atual
     */
    updateAction(deltaTime) {
        if (!this.currentAction) return;
        
        this.actionTimer += deltaTime;
        
        // Verificar se ação terminou
        if (this.currentAction.duration && this.actionTimer >= this.currentAction.duration) {
            // Ação completada
            this.completeAction();
        }
        
        // Executar ação
        this.executeAction(deltaTime);
    }
    
    /**
     * Executa ação atual
     */
    executeAction(deltaTime) {
        switch (this.currentAction.type) {
            case 'idle':
                // Apenas fica parado
                break;
                
            case 'walk':
                // Caminha aleatoriamente
                if (!this.isMoving) {
                    const randomX = this.x + (Math.random() * 100 - 50);
                    const randomY = this.y + (Math.random() * 100 - 50);
                    this.moveTo(randomX, randomY);
                }
                break;
                
            case 'work':
                // Animação de trabalho
                this.animation.current = 'work';
                break;
                
            case 'talk':
                // Procura jogador para conversar
                // Implementar lógica de busca
                break;
                
            case 'sleep':
                this.animation.current = 'sleep';
                break;
                
            case 'eat':
                this.animation.current = 'eat';
                break;
        }
    }
    
    /**
     * Completa ação atual
     */
    completeAction() {
        console.log(`${this.name} completou ação: ${this.currentAction.type}`);
        this.currentAction = null;
        this.actionTimer = 0;
        
        // Voltar para idle
        this.animation.current = 'idle';
    }
    
    /**
     * Move NPC para uma posição
     */
    moveTo(x, y) {
        // Pathfinding simples para MVP
        // TODO: Implementar A* ou algoritmo similar
        this.path = [{ x, y }];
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
                this.animation.current = 'idle';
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
            
            this.animation.current = 'walk';
        }
    }
    
    /**
     * Atualiza animação
     */
    updateAnimation(deltaTime) {
        if (this.animation.current === 'idle') {
            this.animation.frame = 0;
            return;
        }
        
        this.animation.timer += deltaTime * 1000;
        
        if (this.animation.timer >= this.animation.frameTime) {
            this.animation.frame = (this.animation.frame + 1) % 4;
            this.animation.timer = 0;
        }
    }
    
    /**
     * Interage com o NPC
     */
    interact(player) {
        if (!this.isInteractable) return null;
        
        // Aumentar familiaridade
        this.familiarity = Math.min(100, this.familiarity + 1);
        
        // Escolher diálogo baseado no estado
        const dialogue = this.getDialogue(player);
        
        if (dialogue) {
            // Iniciar diálogo
            this.currentDialogue = dialogue;
            return {
                npc: this,
                dialogue: dialogue,
                options: this.getDialogueOptions(player)
            };
        }
        
        return null;
    }
    
    /**
     * Obtém diálogo apropriado
     */
    getDialogue(player) {
        // Verificar diálogos específicos primeiro
        const specificDialogues = Object.values(this.dialogues).filter(d => 
            this.checkDialogueConditions(d, player)
        );
        
        if (specificDialogues.length > 0) {
            // Escolher diálogo baseado em prioridade
            return specificDialogues.sort((a, b) => b.priority - a.priority)[0];
        }
        
        // Diálogo padrão
        return this.dialogues.default;
    }
    
    /**
     * Verifica condições do diálogo
     */
    checkDialogueConditions(dialogue, player) {
        if (!dialogue.conditions) return true;
        
        const conditions = dialogue.conditions;
        
        if (conditions.quest) {
            // Verificar estado da quest
            const questState = this.questStates[conditions.quest.id];
            if (!questState || questState.state !== conditions.quest.state) {
                return false;
            }
        }
        
        if (conditions.relationship) {
            if (this.relationship < conditions.relationship.min ||
                this.relationship > conditions.relationship.max) {
                return false;
            }
        }
        
        if (conditions.familiarity) {
            if (this.familiarity < conditions.familiarity) {
                return false;
            }
        }
        
        if (conditions.time) {
            const currentTime = window.gameState?.world?.time?.hour || 12;
            if (currentTime < conditions.time.start || 
                currentTime > conditions.time.end) {
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * Obtém opções de diálogo
     */
    getDialogueOptions(player) {
        if (!this.currentDialogue) return [];
        
        const options = [];
        
        // Adicionar opções do diálogo
        if (this.currentDialogue.options) {
            options.push(...this.currentDialogue.options.map(option => ({
                text: option.text,
                action: option.action,
                conditions: option.conditions
            })));
        }
        
        // Opções padrão
        if (this.type === 'vendor' && this.shopItems.length > 0) {
            options.push({
                text: '[Comprar/Vender]',
                action: 'open_shop'
            });
        }
        
        options.push({
            text: '[Sair]',
            action: 'exit'
        });
        
        return options;
    }
    
    /**
     * Processa resposta do diálogo
     */
    processDialogueResponse(option, player) {
        if (!option || !option.action) return;
        
        switch (option.action) {
            case 'accept_quest':
                // Aceitar quest
                if (option.questId) {
                    this.assignQuest(option.questId, player);
                }
                break;
                
            case 'complete_quest':
                // Completar quest
                if (option.questId) {
                    this.completeQuest(option.questId, player);
                }
                break;
                
            case 'open_shop':
                // Abrir loja
                return { action: 'open_shop', npc: this };
                
            case 'train':
                // Treinar habilidade
                return { action: 'train', npc: this };
                
            case 'heal':
                // Curar jogador
                player.heal(player.status.maxHealth);
                player.status.mana = player.status.maxMana;
                this.relationship += 5;
                break;
                
            case 'gift':
                // Dar presente
                if (option.itemId) {
                    // Implementar lógica de presente
                }
                break;
        }
        
        // Atualizar estado do diálogo
        if (option.nextDialogue) {
            this.currentDialogue = this.dialogues[option.nextDialogue];
        } else {
            this.currentDialogue = null;
        }
        
        return { action: 'continue' };
    }
    
    /**
     * Atribui uma quest ao jogador
     */
    assignQuest(questId, player) {
        const quest = window.gameData?.quests?.[questId];
        if (!quest) return false;
        
        // Verificar se jogador pode aceitar a quest
        if (quest.requirements) {
            // Verificar nível
            if (quest.requirements.level && player.level < quest.requirements.level) {
                return false;
            }
            
            // Verificar quests prévias
            if (quest.requirements.previousQuests) {
                for (const prevQuestId of quest.requirements.previousQuests) {
                    if (!player.completedQuests.includes(prevQuestId)) {
                        return false;
                    }
                }
            }
        }
        
        // Adicionar quest ativa
        player.activeQuests.push({
            id: questId,
            state: 'active',
            progress: {},
            acceptedAt: Date.now()
        });
        
        // Atualizar estado da quest no NPC
        this.questStates[questId] = { state: 'assigned' };
        
        // Aumentar relacionamento
        this.relationship += 10;
        
        return true;
    }
    
    /**
     * Completa uma quest
     */
    completeQuest(questId, player) {
        const quest = window.gameData?.quests?.[questId];
        if (!quest) return false;
        
        // Verificar se quest está completa
        const activeQuest = player.activeQuests.find(q => q.id === questId);
        if (!activeQuest || activeQuest.state !== 'ready') return false;
        
        // Dar recompensas
        if (quest.rewards) {
            if (quest.rewards.experience) {
                player.addExperience(quest.rewards.experience, quest.type || 'real');
            }
            
            if (quest.rewards.money) {
                player.inventory.money += quest.rewards.money;
            }
            
            if (quest.rewards.items) {
                quest.rewards.items.forEach(item => {
                    player.addItem(item);
                });
            }
        }
        
        // Atualizar estado da quest
        const questIndex = player.activeQuests.findIndex(q => q.id === questId);
        if (questIndex !== -1) {
            player.activeQuests.splice(questIndex, 1);
        }
        
        player.completedQuests.push(questId);
        
        // Atualizar estado no NPC
        this.questStates[questId] = { state: 'completed' };
        
        // Aumentar relacionamento
        this.relationship += 20;
        this.familiarity = Math.min(100, this.familiarity + 10);
        
        return true;
    }
    
    /**
     * Adiciona item à loja
     */
    addShopItem(item, stock = 1, priceMultiplier = 1.0) {
        this.shopItems.push({
            ...item,
            stock: stock,
            price: Math.floor(item.basePrice * priceMultiplier),
            originalStock: stock
        });
    }
    
    /**
     * Compra item da loja
     */
    buyItem(itemIndex, quantity, player) {
        if (itemIndex < 0 || itemIndex >= this.shopItems.length) return false;
        
        const shopItem = this.shopItems[itemIndex];
        if (shopItem.stock < quantity) return false;
        
        const totalPrice = shopItem.price * quantity;
        if (player.inventory.money < totalPrice) return false;
        
        // Criar cópia do item
        const itemCopy = { ...shopItem };
        delete itemCopy.stock;
        delete itemCopy.price;
        delete itemCopy.originalStock;
        
        // Adicionar ao jogador
        if (player.addItem(itemCopy, quantity)) {
            // Remover dinheiro
            player.inventory.money -= totalPrice;
            
            // Reduzir estoque
            shopItem.stock -= quantity;
            
            // Aumentar relacionamento
            this.relationship += 1;
            
            return true;
        }
        
        return false;
    }
    
    /**
     * Vende item para a loja
     */
    sellItem(item, quantity, player) {
        // Encontrar item no inventário do jogador
        const playerItem = player.inventory.items.find(i => i.id === item.id);
        if (!playerItem || playerItem.quantity < quantity) return false;
        
        const sellPrice = Math.floor(item.basePrice * 0.7 * quantity); // 70% do preço base
        
        // Remover item do jogador
        player.removeItem(item.id, quantity);
        
        // Adicionar dinheiro
        player.inventory.money += sellPrice;
        
        // Adicionar à loja se NPC for vendedor
        if (this.type === 'vendor') {
            const existingShopItem = this.shopItems.find(i => i.id === item.id);
            if (existingShopItem) {
                existingShopItem.stock += quantity;
            } else {
                this.addShopItem(item, quantity, 1.5); // NPC vende mais caro
            }
        }
        
        // Aumentar relacionamento
        this.relationship += 1;
        
        return true;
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
     * Serializa NPC para salvar
     */
    serialize() {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            x: this.x,
            y: this.y,
            direction: this.direction,
            relationship: this.relationship,
            familiarity: this.familiarity,
            memory: [...this.memory],
            shopItems: [...this.shopItems],
            questStates: { ...this.questStates },
            eventStates: { ...this.eventStates },
            currentAction: this.currentAction,
            currentScheduleIndex: this.currentScheduleIndex,
            isAlive: this.isAlive,
            isInteractable: this.isInteractable
        };
    }
    
    /**
     * Desserializa NPC de dados salvos
     */
    deserialize(data) {
        Object.assign(this, data);
        return this;
    }
}