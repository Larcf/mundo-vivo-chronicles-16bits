/**
 * Sistema de HUD (Heads-Up Display)
 */
export default class HUD {
    constructor() {
        this.elements = {
            healthBar: null,
            manaBar: null,
            staminaBar: null,
            minimap: null,
            clock: null,
            money: null
        };
        this.notifications = [];
        this.isInventoryVisible = false;
    }

    init(player) {
        this.player = player;
        this.createElements();
        console.log('✅ HUD inicializado');
    }

    createElements() {
        // Criar elementos do HUD no DOM
        const overlay = document.getElementById('hud-overlay');

        // Barra de saúde
        this.elements.healthBar = document.createElement('div');
        this.elements.healthBar.className = 'health-bar';
        this.elements.healthBar.innerHTML = `
            <div class="health-fill" style="width: 100%"></div>
            <div class="health-text">100/100</div>
        `;

        // Barra de mana
        this.elements.manaBar = document.createElement('div');
        this.elements.manaBar.className = 'mana-bar';
        this.elements.manaBar.innerHTML = `
            <div class="mana-fill" style="width: 100%"></div>
            <div class="mana-text">50/50</div>
        `;

        // Relógio
        this.elements.clock = document.createElement('div');
        this.elements.clock.className = 'clock';
        this.elements.clock.textContent = '08:00';

        // Dinheiro
        this.elements.money = document.createElement('div');
        this.elements.money.className = 'money';
        this.elements.money.textContent = 'R$ 1000';

        // Adicionar ao overlay
        overlay.appendChild(this.elements.healthBar);
        overlay.appendChild(this.elements.manaBar);
        overlay.appendChild(this.elements.clock);
        overlay.appendChild(this.elements.money);
    }

    update(deltaTime) {
        if (!this.player) return;

        // Atualizar barras
        this.updateHealthBar();
        this.updateManaBar();
        this.updateClock();
        this.updateMoney();

        // Atualizar notificações
        this.updateNotifications(deltaTime);
    }

    updateHealthBar() {
        if (!this.elements.healthBar || !this.player) return;
        const fill = this.elements.healthBar.querySelector('.health-fill');
        const text = this.elements.healthBar.querySelector('.health-text');
        const percent = (this.player.stats.health / this.player.stats.maxHealth) * 100;
        fill.style.width = `${percent}%`;
        text.textContent = `${Math.floor(this.player.stats.health)}/${this.player.stats.maxHealth}`;
    }

    updateManaBar() {
        if (!this.elements.manaBar || !this.player) return;
        const fill = this.elements.manaBar.querySelector('.mana-fill');
        const text = this.elements.manaBar.querySelector('.mana-text');
        const percent = (this.player.stats.mana / this.player.stats.maxMana) * 100;
        fill.style.width = `${percent}%`;
        text.textContent = `${Math.floor(this.player.stats.mana)}/${this.player.stats.maxMana}`;
    }

    updateClock() {
        // Por enquanto, um relógio estático
        // Futuramente, integrar com o sistema de tempo do jogo
    }

    updateMoney() {
        if (!this.elements.money || !this.player) return;
        this.elements.money.textContent = `R$ ${this.player.money}`;
    }

    updateNotifications(deltaTime) {
        // Atualizar e remover notificações expiradas
        this.notifications = this.notifications.filter(notification => {
            notification.lifetime -= deltaTime;
            return notification.lifetime > 0;
        });
    }

    render(ctx) {
        // Renderizar elementos do HUD no Canvas, se necessário
        // Por enquanto, o HUD é feito com HTML/CSS
    }

    toggleInventory() {
        this.isInventoryVisible = !this.isInventoryVisible;
        const inventory = document.getElementById('inventory-system');
        if (this.isInventoryVisible) {
            inventory.classList.remove('hidden');
            this.updateInventory();
        } else {
            inventory.classList.add('hidden');
        }
    }

    updateInventory() {
        if (!this.player) return;
        const inventoryGrid = document.querySelector('.inventory-grid');
        inventoryGrid.innerHTML = '';

        // Criar slots
        for (let i = 0; i < 30; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            if (this.player.inventory[i]) {
                slot.textContent = this.player.inventory[i].name;
            }
            inventoryGrid.appendChild(slot);
        }
    }

    updateSaveSlots(count) {
        const saveSlotsElement = document.getElementById('save-slots');
        if (saveSlotsElement) {
            saveSlotsElement.textContent = `${count}/10`;
        }
    }

    showNotification(text, type = 'info', duration = 3000) {
        const notification = {
            text,
            type,
            lifetime: duration,
            element: null
        };
        this.notifications.push(notification);
        this.createNotificationElement(notification);
    }

    createNotificationElement(notification) {
        const element = document.createElement('div');
        element.className = `notification ${notification.type}`;
        element.textContent = notification.text;
        document.getElementById('hud-overlay').appendChild(element);
        notification.element = element;

        // Remover após a duração
        setTimeout(() => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
        }, notification.lifetime);
    }
}