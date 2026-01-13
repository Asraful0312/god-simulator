/* ========================================
   DIVINE POWERS SYSTEM
   ======================================== */

class PowersManager {
    constructor() {
        this.activePower = null;
        this.cooldowns = {};

        this.powers = {
            bless: {
                name: 'Bless',
                cost: 10,
                cooldown: 2000,
                targetType: 'person',
                effect: (target, game) => {
                    target.bless();
                    game.ui.notify('🙏 Blessed!', `${target.name} received your blessing`, 'faith');
                    this.createEffect(target.x, target.y, 'bless', game);
                }
            },
            heal: {
                name: 'Heal',
                cost: 25,
                cooldown: 3000,
                targetType: 'person',
                effect: (target, game) => {
                    target.heal();
                    game.ui.notify('💚 Healed!', `${target.name} was cured`, 'success');
                    this.createEffect(target.x, target.y, 'heal', game);
                }
            },
            miracle: {
                name: 'Miracle',
                cost: 50,
                cooldown: 10000,
                targetType: 'ground',
                effect: (x, y, game) => {
                    // Spawn resources around click location
                    for (let i = 0; i < 5; i++) {
                        const rx = x + Utils.random(-50, 50);
                        const ry = y + Utils.random(-50, 50);
                        game.world.spawnResource(rx, ry);
                    }
                    game.ui.notify('✨ Miracle!', 'Resources appeared!', 'faith');
                    this.createEffect(x, y, 'miracle', game);
                }
            },
            smite: {
                name: 'Smite',
                cost: 75,
                cooldown: 5000,
                targetType: 'monster',
                effect: (target, game) => {
                    target.health = 0;
                    game.ui.notify('⚡ Smite!', `${target.name} was destroyed!`, 'success');
                    this.createEffect(target.x, target.y, 'smite', game);
                }
            },
            shield: {
                name: 'Shield',
                cost: 100,
                cooldown: 15000,
                targetType: 'area',
                effect: (x, y, game) => {
                    // Protect all people in radius
                    const radius = 100;
                    const people = game.species.getAllPeople();
                    let count = 0;
                    for (const person of people) {
                        if (Utils.distance(x, y, person.x, person.y) < radius) {
                            person.protect();
                            count++;
                        }
                    }
                    game.ui.notify('🛡️ Shield!', `Protected ${count} followers`, 'faith');
                    this.createEffect(x, y, 'shield', game);
                }
            },
            plague: {
                name: 'Plague',
                cost: 30,
                cooldown: 5000,
                targetType: 'area',
                unlockThreshold: 0, // Always available as punishment
                effect: (x, y, game) => {
                    // Cause illness to people in radius (punishment power)
                    const radius = 150;
                    const people = game.species.getAllPeople();
                    let count = 0;
                    for (const person of people) {
                        if (Utils.distance(x, y, person.x, person.y) < radius && person.state !== PersonState.DEAD) {
                            person.isSick = true;
                            person.sickTimer = 0;
                            count++;
                        }
                    }
                    game.ui.notify('☠️ Plague!', `${count} followers struck by divine wrath!`, 'danger');
                    this.createEffect(x, y, 'plague', game);
                }
            },
            smiteNpc: {
                name: 'Divine Wrath',
                cost: 15,
                cooldown: 2000,
                targetType: 'person',
                unlockThreshold: 0, // Always available as punishment
                effect: (target, game) => {
                    target.health = 0;
                    target.die(game, 'divine wrath');
                    game.ui.notify('💀 Divine Wrath!', `${target.name} was struck down!`, 'danger');
                    this.createEffect(target.x, target.y, 'smite', game);
                }
            }
        };

        this.effects = [];
    }

    selectPower(powerName) {
        if (this.activePower === powerName) {
            this.activePower = null;
        } else {
            this.activePower = powerName;
        }
    }

    usePower(game, worldX, worldY) {
        if (!this.activePower) return false;

        const power = this.powers[this.activePower];
        if (!power) return false;

        // Check if unlocked
        if (!game.faith.isPowerUnlocked(this.activePower)) {
            game.ui.notify('🔒 Locked', 'Earn more faith to unlock', 'danger');
            return false;
        }

        // Check cooldown
        if (this.cooldowns[this.activePower] > 0) {
            game.ui.notify('⏳ Cooldown', 'Power is recharging', 'danger');
            return false;
        }

        // Check cost
        if (!game.faith.canAfford(power.cost)) {
            game.ui.notify('✦ Not enough faith', `Need ${power.cost} faith points`, 'danger');
            return false;
        }

        // Find target based on power type
        let success = false;

        switch (power.targetType) {
            case 'person':
                const person = game.species.getPersonAt(worldX, worldY);
                if (person && person.state !== PersonState.DEAD) {
                    power.effect(person, game);
                    success = true;
                } else {
                    game.ui.notify('❌ No target', 'Click on a follower', 'danger');
                }
                break;

            case 'monster':
                const monster = game.monsters.getMonsterAt(worldX, worldY);
                if (monster) {
                    power.effect(monster, game);
                    success = true;
                } else {
                    game.ui.notify('❌ No target', 'Click on a monster', 'danger');
                }
                break;

            case 'ground':
            case 'area':
                power.effect(worldX, worldY, game);
                success = true;
                break;
        }

        if (success) {
            game.faith.spend(power.cost);
            this.cooldowns[this.activePower] = power.cooldown;
            this.activePower = null;
        }

        return success;
    }

    update(deltaTime) {
        // Update cooldowns
        for (const power in this.cooldowns) {
            if (this.cooldowns[power] > 0) {
                this.cooldowns[power] -= deltaTime;
            }
        }

        // Update effects
        for (const effect of this.effects) {
            effect.timer += deltaTime;
        }

        // Remove finished effects
        this.effects = this.effects.filter(e => e.timer < e.duration);
    }

    createEffect(x, y, type, game) {
        this.effects.push({
            x, y, type,
            timer: 0,
            duration: 1000
        });
    }

    renderEffects(ctx) {
        for (const effect of this.effects) {
            const { x, y, type, timer, duration } = effect;
            const progress = timer / duration;
            const alpha = 1 - progress;
            const scale = 1 + progress * 0.5;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y);
            ctx.scale(scale, scale);

            switch (type) {
                case 'bless':
                    ctx.strokeStyle = '#ffd700';
                    ctx.lineWidth = 3;
                    for (let i = 0; i < 8; i++) {
                        const angle = (i / 8) * Math.PI * 2;
                        const r = 20 + progress * 30;
                        ctx.beginPath();
                        ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, 5, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                    break;

                case 'heal':
                    ctx.fillStyle = '#2ecc71';
                    ctx.beginPath();
                    ctx.moveTo(0, -25);
                    ctx.lineTo(8, -8);
                    ctx.lineTo(25, -8);
                    ctx.lineTo(12, 4);
                    ctx.lineTo(18, 25);
                    ctx.lineTo(0, 12);
                    ctx.lineTo(-18, 25);
                    ctx.lineTo(-12, 4);
                    ctx.lineTo(-25, -8);
                    ctx.lineTo(-8, -8);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'miracle':
                    ctx.strokeStyle = '#ffd700';
                    ctx.lineWidth = 2;
                    for (let i = 0; i < 12; i++) {
                        const angle = (i / 12) * Math.PI * 2 + timer * 0.005;
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(Math.cos(angle) * 50, Math.sin(angle) * 50);
                        ctx.stroke();
                    }
                    break;

                case 'smite':
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(0, -100);
                    ctx.lineTo(-10, -50);
                    ctx.lineTo(10, -30);
                    ctx.lineTo(-5, 0);
                    ctx.lineTo(15, 30);
                    ctx.stroke();
                    break;

                case 'shield':
                    ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(0, 0, 100, 0, Math.PI * 2);
                    ctx.stroke();
                    break;

                case 'plague':
                    // Green toxic cloud effect
                    ctx.fillStyle = `rgba(50, 150, 50, ${alpha * 0.4})`;
                    ctx.beginPath();
                    ctx.arc(0, 0, 150, 0, Math.PI * 2);
                    ctx.fill();

                    // Skull symbols
                    ctx.fillStyle = `rgba(0, 100, 0, ${alpha})`;
                    ctx.font = '30px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('☠️', 0, 0);
                    break;
            }

            ctx.restore();
        }
    }

    getCooldownProgress(powerName) {
        const power = this.powers[powerName];
        if (!power) return 1;

        const cooldown = this.cooldowns[powerName] || 0;
        if (cooldown <= 0) return 1;

        return 1 - (cooldown / power.cooldown);
    }
}

window.PowersManager = PowersManager;
