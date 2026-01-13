/* ========================================
   UI SYSTEM
   ======================================== */

class UIManager {
    constructor() {
        // DOM elements
        this.faithCount = document.getElementById('faith-count');
        this.populationCount = document.getElementById('population-count');
        this.dayCount = document.getElementById('day-count');
        this.timeIcon = document.getElementById('time-icon');
        this.notificationsContainer = document.getElementById('notifications');
        this.entityInfo = document.getElementById('entity-info');
        this.powersPanel = document.getElementById('powers-panel');
        this.godCursor = document.getElementById('god-cursor');

        this.selectedEntity = null;
        this.notifications = [];
    }

    update(game) {
        // Update HUD
        this.faithCount.textContent = Utils.formatNumber(game.faith.current);
        this.populationCount.textContent = game.species.getTotalPopulation();
        this.dayCount.textContent = game.world.day;

        // Day/night icon
        this.timeIcon.textContent = game.world.isNight() ? '🌙' : '☀️';

        // Update power buttons
        this.updatePowerButtons(game);

        // Update entity info
        if (this.selectedEntity) {
            this.updateEntityInfo(this.selectedEntity);
        }
    }

    updatePowerButtons(game) {
        const buttons = document.querySelectorAll('.power-btn');

        buttons.forEach(btn => {
            const power = btn.dataset.power;
            const cost = parseInt(btn.dataset.cost);

            // Check if unlocked
            const unlocked = game.faith.isPowerUnlocked(power);
            btn.classList.toggle('locked', !unlocked);

            // Check if affordable
            const affordable = game.faith.canAfford(cost);
            btn.disabled = !unlocked || !affordable;

            // Check if active
            btn.classList.toggle('active', game.powers.activePower === power);

            // Cooldown visual
            const progress = game.powers.getCooldownProgress(power);
            if (progress < 1) {
                btn.style.opacity = 0.5;
            } else {
                btn.style.opacity = 1;
            }
        });
    }

    selectEntity(entity) {
        this.selectedEntity = entity;

        if (entity) {
            this.entityInfo.classList.remove('hidden');
            this.updateEntityInfo(entity);
        } else {
            this.entityInfo.classList.add('hidden');
        }
    }

    updateEntityInfo(entity) {
        if (entity instanceof Person) {
            document.getElementById('entity-portrait').textContent = entity.gender === 'male' ? '👨' : '👩';
            document.getElementById('entity-name').textContent = entity.name;
            document.getElementById('entity-health').style.width = (entity.health / entity.maxHealth * 100) + '%';
            document.getElementById('entity-hunger').style.width = (entity.hunger / entity.maxHunger * 100) + '%';
            document.getElementById('entity-faith').style.width = (entity.faith / entity.maxFaith * 100) + '%';

            let status = entity.state.charAt(0).toUpperCase() + entity.state.slice(1);
            if (entity.isSick) status += ' (Sick)';
            if (entity.isBlessed) status += ' (Blessed)';
            document.getElementById('entity-status').textContent = status;
        } else if (entity instanceof Monster) {
            document.getElementById('entity-portrait').textContent = '👹';
            document.getElementById('entity-name').textContent = entity.name;
            document.getElementById('entity-health').style.width = (entity.health / entity.maxHealth * 100) + '%';
            document.getElementById('entity-hunger').style.width = '0%';
            document.getElementById('entity-faith').style.width = '0%';
            document.getElementById('entity-status').textContent = 'Hostile';
        } else if (entity instanceof Building) {
            document.getElementById('entity-portrait').textContent = '🏠';
            document.getElementById('entity-name').textContent = entity.name;
            document.getElementById('entity-health').style.width = (entity.health / entity.maxHealth * 100) + '%';
            document.getElementById('entity-hunger').style.width = '0%';
            document.getElementById('entity-faith').style.width = '0%';
            document.getElementById('entity-status').textContent = entity.completed ? 'Complete' : 'Building...';
        }
    }

    notify(title, text, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-title">${title}</div>
            <div class="notification-text">${text}</div>
        `;

        this.notificationsContainer.appendChild(notification);

        // Remove after animation
        setTimeout(() => {
            notification.remove();
        }, 4000);
    }

    updateCursor(x, y, powerActive) {
        this.godCursor.style.left = x + 'px';
        this.godCursor.style.top = y + 'px';
        this.godCursor.classList.toggle('power-active', powerActive);
    }

    setupEventListeners(game) {
        // Power buttons
        document.querySelectorAll('.power-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const power = btn.dataset.power;
                game.powers.selectPower(power);
            });
        });

        // Close entity info
        document.getElementById('close-entity-info').addEventListener('click', () => {
            this.selectEntity(null);
        });

        // Speed controls
        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const speed = parseInt(btn.dataset.speed);
                game.setSpeed(speed);
                document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }
}

window.UIManager = UIManager;
