/* ========================================
   MONSTERS SYSTEM
   ======================================== */

class Monster {
    constructor(type, x, y) {
        this.id = Date.now() + Math.random();
        this.type = type;
        this.x = x;
        this.y = y;

        const props = Monster.TYPES[type];
        this.name = props.name;
        this.maxHealth = props.health;
        this.health = this.maxHealth;
        this.damage = props.damage;
        this.speed = props.speed;
        this.attackRange = props.attackRange;
        this.attackSpeed = props.attackSpeed;
        this.color = props.color;
        this.size = props.size;

        this.target = null;
        this.targetX = x;
        this.targetY = y;
        this.attackCooldown = 0;
        this.wanderTimer = 0;
        this.direction = 1;
        this.animFrame = 0;
        this.animTimer = 0;
        this.hitFlash = 0;
    }

    static TYPES = {
        goblin: { name: 'Goblin', health: 40, damage: 8, speed: 35, attackRange: 25, attackSpeed: 1.5, color: '#4a7c23', size: 0.8 },
        wolf: { name: 'Wolf', health: 60, damage: 12, speed: 50, attackRange: 30, attackSpeed: 2, color: '#505050', size: 1 },
        troll: { name: 'Troll', health: 150, damage: 25, speed: 20, attackRange: 35, attackSpeed: 0.5, color: '#2d5a2d', size: 1.5 },
        skeleton: { name: 'Skeleton', health: 30, damage: 10, speed: 30, attackRange: 25, attackSpeed: 1, color: '#d4d4d4', size: 0.9 },
        demon: { name: 'Demon', health: 200, damage: 35, speed: 40, attackRange: 40, attackSpeed: 1, color: '#8b0000', size: 1.8 },
        giant: { name: 'Giant', health: 400, damage: 50, speed: 15, attackRange: 50, attackSpeed: 0.3, color: '#5c4033', size: 2.5 },
        dragon: { name: 'Dragon', health: 800, damage: 80, speed: 60, attackRange: 80, attackSpeed: 0.5, color: '#ff4500', size: 3.0 }
    };

    update(deltaTime, game) {
        this.attackCooldown = Math.max(0, this.attackCooldown - deltaTime);
        this.animTimer += deltaTime;
        this.hitFlash = Math.max(0, this.hitFlash - deltaTime);
        this.wanderTimer += deltaTime;

        if (this.animTimer > 150) {
            this.animFrame = (this.animFrame + 1) % 2;
            this.animTimer = 0;
        }

        if (!this.target || this.targetDead()) {
            this.target = this.findTarget(game);
        }

        if (this.target) {
            const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);
            if (dist <= this.attackRange) {
                if (this.attackCooldown <= 0) {
                    this.attack(game);
                    this.attackCooldown = 1000 / this.attackSpeed;
                }
            } else {
                this.targetX = this.target.x;
                this.targetY = this.target.y;
                this.moveTowardsTarget(deltaTime, game.world);
            }
        } else {
            if (this.wanderTimer > Utils.random(2000, 5000)) {
                this.setRandomTarget(game.world);
                this.wanderTimer = 0;
            }
            this.moveTowardsTarget(deltaTime, game.world);
        }
    }

    findTarget(game) {
        let nearest = null;
        let nearestDist = 300;
        const people = game.species.getAllPeople().filter(p => p.state !== PersonState.DEAD);
        for (const person of people) {
            const dist = Utils.distance(this.x, this.y, person.x, person.y);
            if (dist < nearestDist) { nearest = person; nearestDist = dist; }
        }
        return nearest;
    }

    targetDead() {
        return !this.target || this.target.state === PersonState.DEAD || this.target.health <= 0;
    }

    attack(game) {
        if (this.target && !this.target.isProtected) {
            this.target.health -= this.damage;
            this.target.lastDamageSource = `a ${this.name} attack`;
        }
    }

    moveTowardsTarget(deltaTime, world) {
        const dx = this.targetX - this.x, dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 5) {
            const moveSpeed = this.speed * (deltaTime / 1000);
            const newX = this.x + (dx / dist) * moveSpeed;
            const newY = this.y + (dy / dist) * moveSpeed;
            if (world.isWalkable(newX, newY)) { this.x = newX; this.y = newY; }
            this.direction = dx > 0 ? 1 : -1;
        }
    }

    setRandomTarget(world) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Utils.random(50, 150);
        this.targetX = Utils.clamp(this.x + Math.cos(angle) * distance, 50, world.width - 50);
        this.targetY = Utils.clamp(this.y + Math.sin(angle) * distance, 50, world.height - 50);
    }

    takeDamage(amount) { this.health -= amount; this.hitFlash = 200; return this.health <= 0; }

    render(ctx, isSelected = false) {
        const { x, y, direction, size, color, animFrame, hitFlash, health, maxHealth } = this;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(direction * size, size);
        if (hitFlash > 0) ctx.filter = 'brightness(2)';

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 12 / size, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(-4, -5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(4, -5, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Health bar
        if (health < maxHealth) {
            const barWidth = 30 * size;
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x - barWidth / 2, y - 25 * size, barWidth, 4);
            ctx.fillStyle = '#e74c3c';
            ctx.fillRect(x - barWidth / 2, y - 25 * size, barWidth * (health / maxHealth), 4);
        }

        if (isSelected) {
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(x, y, 25 * size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    }

    containsPoint(px, py) { return Utils.distance(px, py, this.x, this.y) < 20 * this.size; }
}

class MonstersManager {
    constructor() {
        this.monsters = [];
        this.spawnTimer = 0;
        this.spawnInterval = 15000;
        this.difficulty = 1;
    }

    update(deltaTime, game) {
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnTimer = 0;
            this.spawnMonster(game);
            this.difficulty = 1 + game.world.day * 0.1;
        }
        for (const monster of this.monsters) monster.update(deltaTime, game);
        this.monsters = this.monsters.filter(m => m.health > 0);
    }

    spawnMonster(game) {
        // Base monsters
        const types = ['goblin', 'wolf', 'skeleton'];

        // Unlock stronger monsters based on difficulty
        if (this.difficulty >= 2) types.push('troll');
        if (this.difficulty >= 3) types.push('demon');
        if (this.difficulty >= 4) types.push('giant');

        let type = Utils.randomElement(types);

        // Rare chance for Dragon (5% chance if population > 50)
        const pop = game.species.getTotalPopulation();
        if (pop > 50 && Math.random() < 0.05) {
            type = 'dragon';
        }
        // Chance for Giant (10% chance if population > 30)
        else if (pop > 30 && Math.random() < 0.1) {
            type = 'giant';
        }

        // Get a random NPC location to spawn near (within 300-500px)
        const people = game.species.getAllPeople().filter(p => p.state !== PersonState.DEAD);
        let x, y;

        if (people.length > 0) {
            // Spawn near a random person
            const target = Utils.randomElement(people);
            const angle = Math.random() * Math.PI * 2;
            const distance = Utils.random(300, 500);
            x = target.x + Math.cos(angle) * distance;
            y = target.y + Math.sin(angle) * distance;
        } else {
            // No people, spawn near center
            x = game.world.width / 2 + Utils.random(-300, 300);
            y = game.world.height / 2 + Utils.random(-300, 300);
        }

        // Clamp to world bounds
        x = Utils.clamp(x, 50, game.world.width - 50);
        y = Utils.clamp(y, 50, game.world.height - 50);

        if (game.world.isWalkable(x, y)) {
            const monster = new Monster(type, x, y);
            this.monsters.push(monster);

            // Special notification for rare monsters
            if (type === 'dragon') {
                game.ui.notify('🐉 DRAGON!', 'A mighty Dragon has appeared! Flee!', 'danger');
            } else if (type === 'giant') {
                game.ui.notify('👹 Giant!', 'A terrifying Giant is approaching!', 'danger');
            } else {
                game.ui.notify('⚠️ Danger!', `A ${monster.name} appeared nearby!`, 'danger');
            }
        }
    }

    render(ctx, selectedMonster = null) {
        const sorted = [...this.monsters].sort((a, b) => a.y - b.y);
        for (const monster of sorted) monster.render(ctx, monster === selectedMonster);
    }

    getMonsterAt(x, y) {
        for (const monster of this.monsters) if (monster.containsPoint(x, y)) return monster;
        return null;
    }

    getNearestMonster(x, y, maxDistance = 200) {
        let nearest = null, nearestDist = maxDistance;
        for (const monster of this.monsters) {
            const dist = Utils.distance(x, y, monster.x, monster.y);
            if (dist < nearestDist) { nearest = monster; nearestDist = dist; }
        }
        return nearest;
    }
}

window.Monster = Monster;
window.MonstersManager = MonstersManager;
