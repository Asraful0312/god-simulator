/* ========================================
   SPECIES SYSTEM
   Autonomous AI for people/creatures
   ======================================== */

// Person states
const PersonState = {
    IDLE: 'idle',
    WANDERING: 'wandering',
    GATHERING: 'gathering',
    BUILDING: 'building',
    WORSHIPPING: 'worshipping',
    FIGHTING: 'fighting',
    FLEEING: 'fleeing',
    RESTING: 'resting',
    SOCIALIZING: 'socializing',
    DEAD: 'dead'
};

class Person {
    constructor(species, x, y) {
        this.id = Date.now() + Math.random();
        this.species = species;
        this.x = x;
        this.y = y;

        // Identity
        this.name = Utils.generateName();
        this.age = Utils.random(18, 40);
        this.gender = Math.random() > 0.5 ? 'male' : 'female';

        // Stats
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.maxHunger = 100;
        this.hunger = Utils.random(60, 100);
        this.faith = Utils.random(10, 30);
        this.maxFaith = 100;

        // Attributes
        this.speed = Utils.randomFloat(30, 50);
        this.strength = Utils.random(5, 15);
        this.gatherSpeed = Utils.randomFloat(0.8, 1.2);
        this.buildSpeed = Utils.randomFloat(0.8, 1.2);

        // State
        this.state = PersonState.IDLE;
        this.previousState = null;
        this.stateTimer = 0;
        this.target = null;
        this.targetX = x;
        this.targetY = y;

        // Inventory
        this.inventory = {
            food: 0,
            materials: 0
        };
        this.maxCarry = 30;

        // Home
        this.home = null;

        // Combat
        this.attackCooldown = 0;
        this.attackSpeed = 1; // attacks per second

        // Status effects
        this.isSick = false;
        this.sickTimer = 0;
        this.isBlessed = false;
        this.blessedTimer = 0;
        this.isProtected = false;
        this.protectedTimer = 0;

        // Visual
        this.direction = 1; // 1 = right, -1 = left
        this.animFrame = 0;
        this.animTimer = 0;

        // Reproduction
        this.canReproduce = true;
        this.reproduceCooldown = 0;

        // Track last damage source for death message
        this.lastDamageSource = 'unknown causes';
    }

    update(deltaTime, game) {
        if (this.state === PersonState.DEAD) return;

        // Update timers
        this.stateTimer += deltaTime;
        this.animTimer += deltaTime;
        this.attackCooldown = Math.max(0, this.attackCooldown - deltaTime);
        this.reproduceCooldown = Math.max(0, this.reproduceCooldown - deltaTime);

        // Animation
        if (this.animTimer > 200) {
            this.animFrame = (this.animFrame + 1) % 2;
            this.animTimer = 0;
        }

        // Hunger decreases over time (very slow rate)
        this.hunger -= deltaTime * 0.0004; // Even slower - takes ~4 minutes to get hungry
        if (this.hunger <= 0) {
            this.hunger = 0;
            this.health -= deltaTime * 0.005; // Slower starvation damage
            this.lastDamageSource = 'starvation';
        }

        // Sickness
        if (this.isSick) {
            this.sickTimer += deltaTime;
            this.health -= deltaTime * 0.005; // Much slower sickness damage
            this.lastDamageSource = 'illness';

            // Chance to recover naturally
            if (this.sickTimer > 10000 && Math.random() < 0.005) {
                this.isSick = false;
            }
        }

        // Random chance to get sick (very rare)
        if (!this.isSick && Math.random() < 0.000005) {
            this.isSick = true;
            this.sickTimer = 0;
        }

        // Blessed buff
        if (this.isBlessed) {
            this.blessedTimer -= deltaTime;
            if (this.blessedTimer <= 0) {
                this.isBlessed = false;
            }
        }

        // Protected buff
        if (this.isProtected) {
            this.protectedTimer -= deltaTime;
            if (this.protectedTimer <= 0) {
                this.isProtected = false;
            }
        }

        // Death check
        if (this.health <= 0) {
            this.die(game, this.lastDamageSource);
            return;
        }

        // Update behavior based on state
        this.updateBehavior(deltaTime, game);

        // Move towards target
        this.moveTowardsTarget(deltaTime, game.world);

        // Age (1 day = 1 year for simplicity)
        // Handled in game loop
    }

    updateBehavior(deltaTime, game) {
        switch (this.state) {
            case PersonState.IDLE:
                this.behaviorIdle(deltaTime, game);
                break;
            case PersonState.WANDERING:
                this.behaviorWander(deltaTime, game);
                break;
            case PersonState.GATHERING:
                this.behaviorGather(deltaTime, game);
                break;
            case PersonState.BUILDING:
                this.behaviorBuild(deltaTime, game);
                break;
            case PersonState.WORSHIPPING:
                this.behaviorWorship(deltaTime, game);
                break;
            case PersonState.FIGHTING:
                this.behaviorFight(deltaTime, game);
                break;
            case PersonState.FLEEING:
                this.behaviorFlee(deltaTime, game);
                break;
            case PersonState.RESTING:
                this.behaviorRest(deltaTime, game);
                break;
            case PersonState.SOCIALIZING:
                this.behaviorSocialize(deltaTime, game);
                break;
        }
    }

    behaviorIdle(deltaTime, game) {
        // Decide what to do
        if (this.stateTimer > Utils.random(500, 1500)) {
            // Priority: 1. Flee from danger, 2. Eat if hungry, 3. Worship, 4. Build, 5. Gather, 6. Wander

            // Check for nearby monsters
            const nearestMonster = game.monsters.getNearestMonster(this.x, this.y, 200);
            if (nearestMonster) {
                if (this.strength >= 10 && !this.isSick) {
                    this.setState(PersonState.FIGHTING);
                    this.target = nearestMonster;
                } else {
                    this.setState(PersonState.FLEEING);
                    this.target = nearestMonster;
                }
                return;
            }

            // Hungry - eat or gather
            if (this.hunger < 50) {
                if (this.inventory.food > 0) {
                    this.eat();
                } else {
                    this.setState(PersonState.GATHERING);
                    this.target = game.world.findNearestResource(this.x, this.y);
                }
                return;
            }

            // Chance to worship if shrine exists
            const shrine = game.buildings.getShrine(this.species.id);
            if (shrine && this.faith < 80 && Math.random() < 0.3) {
                this.setState(PersonState.WORSHIPPING);
                this.target = shrine;
                this.setTargetPosition(shrine.x, shrine.y + 30);
                return;
            }

            // Chance to build
            if (this.inventory.materials > 10 || Math.random() < 0.1) {
                const buildingToBuild = this.decideBuild(game);
                if (buildingToBuild) {
                    this.setState(PersonState.BUILDING);
                    this.target = buildingToBuild;
                    return;
                }
            }

            // Gather resources
            if (this.inventory.food + this.inventory.materials < this.maxCarry * 0.5) {
                const resource = game.world.findNearestResource(this.x, this.y);
                if (resource) {
                    this.setState(PersonState.GATHERING);
                    this.target = resource;
                    this.setTargetPosition(resource.x, resource.y);
                    return;
                }
            }

            // Socialize chance
            if (Math.random() < 0.2) {
                const otherPerson = this.findNearbyPerson(game, 100);
                if (otherPerson) {
                    this.setState(PersonState.SOCIALIZING);
                    this.target = otherPerson;
                    return;
                }
            }

            // Rest at night
            if (game.world.isNight() && this.home) {
                this.setState(PersonState.RESTING);
                this.setTargetPosition(this.home.x, this.home.y);
                return;
            }

            // Default: wander
            this.setState(PersonState.WANDERING);
            this.setRandomTarget(game.world);
        }
    }

    behaviorWander(deltaTime, game) {
        if (this.reachedTarget()) {
            this.setState(PersonState.IDLE);
        }

        // Might notice something interesting
        if (this.stateTimer > 2000) {
            this.setState(PersonState.IDLE);
        }
    }

    behaviorGather(deltaTime, game) {
        if (!this.target || this.target.depleted) {
            this.setState(PersonState.IDLE);
            return;
        }

        const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);

        if (dist < 30) {
            // Gathering
            const gatherAmount = deltaTime * 0.05 * this.gatherSpeed;
            const gathered = Math.min(gatherAmount, this.target.amount);

            this.target.amount -= gathered;
            this.inventory.food += gathered * 0.7;
            this.inventory.materials += gathered * 0.3;

            if (this.target.amount <= 0) {
                this.target.depleted = true;
                this.setState(PersonState.IDLE);
            }

            // Inventory full
            if (this.inventory.food + this.inventory.materials >= this.maxCarry) {
                this.setState(PersonState.IDLE);
            }
        } else {
            this.setTargetPosition(this.target.x, this.target.y);
        }
    }

    behaviorBuild(deltaTime, game) {
        if (!this.target) {
            this.setState(PersonState.IDLE);
            return;
        }

        // If target is a position to build at
        if (this.target.toBuild) {
            const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);

            if (dist < 40) {
                // Create the building
                const buildingType = this.target.toBuild;
                const props = Building.TYPES[buildingType];

                if (game.buildings.canBuildAt(this.target.x, this.target.y, props.width, props.height)) {
                    const building = new Building(buildingType, this.target.x, this.target.y, this.species);
                    game.buildings.add(building);
                    this.target = building;
                    this.inventory.materials = Math.max(0, this.inventory.materials - 10);
                } else {
                    this.setState(PersonState.IDLE);
                }
            } else {
                this.setTargetPosition(this.target.x, this.target.y);
            }
        } else {
            // Contributing to existing building
            const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);

            if (dist < 50) {
                if (!this.target.completed) {
                    this.target.buildProgress += deltaTime * this.buildSpeed;
                } else {
                    this.setState(PersonState.IDLE);
                }
            } else {
                this.setTargetPosition(this.target.x, this.target.y);
            }
        }
    }

    behaviorWorship(deltaTime, game) {
        if (!this.target || !this.target.completed) {
            this.setState(PersonState.IDLE);
            return;
        }

        const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y + 30);

        if (dist < 50) {
            // Worshipping!
            this.faith += deltaTime * 0.05;

            // Generate faith points for the god
            const faithGenerated = deltaTime * this.target.faithGeneration * (this.faith / 100);
            game.faith.add(faithGenerated);

            // Done worshipping after a while
            if (this.stateTimer > 3000 || this.faith >= this.maxFaith) {
                this.faith = Math.min(this.maxFaith, this.faith);
                this.setState(PersonState.IDLE);
            }
        } else {
            this.setTargetPosition(this.target.x, this.target.y + 30);
        }
    }

    behaviorFight(deltaTime, game) {
        if (!this.target || this.target.health <= 0) {
            this.setState(PersonState.IDLE);
            return;
        }

        const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);

        if (dist < 30) {
            // Attack!
            if (this.attackCooldown <= 0) {
                const damage = this.strength * (this.isBlessed ? 1.5 : 1);
                this.target.takeDamage(damage);
                this.attackCooldown = 1000 / this.attackSpeed;
            }

            // Take damage back
            if (this.target.attackCooldown <= 0) {
                if (!this.isProtected) {
                    this.health -= this.target.damage;
                }
            }
        } else {
            this.setTargetPosition(this.target.x, this.target.y);
        }

        // Flee if low health
        if (this.health < 30) {
            this.setState(PersonState.FLEEING);
        }
    }

    behaviorFlee(deltaTime, game) {
        if (this.target) {
            // Run away from threat
            const angle = Utils.angleBetween(this.target.x, this.target.y, this.x, this.y);
            this.targetX = this.x + Math.cos(angle) * 200;
            this.targetY = this.y + Math.sin(angle) * 200;
        }

        // Stop fleeing after a while or if safe
        if (this.stateTimer > 3000) {
            this.setState(PersonState.IDLE);
        }
    }

    behaviorRest(deltaTime, game) {
        if (this.home) {
            const dist = Utils.distance(this.x, this.y, this.home.x, this.home.y);

            if (dist < 40) {
                // Resting - recover health
                this.health = Math.min(this.maxHealth, this.health + deltaTime * 0.02);

                // Stop resting when day comes
                if (!game.world.isNight() || this.health >= this.maxHealth) {
                    this.setState(PersonState.IDLE);
                }
            } else {
                this.setTargetPosition(this.home.x, this.home.y);
            }
        } else {
            this.setState(PersonState.IDLE);
        }
    }

    behaviorSocialize(deltaTime, game) {
        if (!this.target || this.target.state === PersonState.DEAD) {
            this.setState(PersonState.IDLE);
            return;
        }

        const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);

        if (dist < 40) {
            // Socializing - maybe reproduce
            if (this.canReproduce && this.reproduceCooldown <= 0 &&
                this.target.canReproduce && this.target.reproduceCooldown <= 0 &&
                this.gender !== this.target.gender && // Require different genders again
                this.species === this.target.species) {

                // Check population requirements (stricter now)
                const pop = game.species.getPopulation(this.species.id);
                const houses = game.buildings.getHouses(this.species.id).filter(h => h.completed);
                const maxPop = houses.length * 2 + 8; // Base 8 + 2 per house (was 10 + 4)

                // Lower chance to reproduce (15%)
                if (pop < maxPop && Math.random() < 0.15) {
                    // Baby!
                    this.reproduce(game);
                }

                this.reproduceCooldown = 20000; // 20 seconds cooldown
                this.target.reproduceCooldown = 20000;
            }

            // Done socializing
            if (this.stateTimer > 2000) {
                this.setState(PersonState.IDLE);
            }
        } else {
            this.setTargetPosition(this.target.x, this.target.y);
        }
    }

    decideBuild(game) {
        const population = game.species.getPopulation(this.species.id);
        const houses = game.buildings.getHouses(this.species.id);
        const shrine = game.buildings.getShrine(this.species.id);

        // Priority: House > Shrine > Farm (changed order - houses first for survival)

        // Build house first if population is low
        const completedHouses = houses.filter(h => h.completed).length;
        if (completedHouses === 0 && population >= 2) {
            return this.findBuildSpot(game, 'house');
        }

        // Need a shrine (after having at least 1 house)
        if (!shrine && completedHouses >= 1) {
            return this.findBuildSpot(game, 'shrine');
        }

        // Need more houses (1 per 4 people)
        if (population > completedHouses * 4 + 3) {
            return this.findBuildSpot(game, 'house');
        }

        // Build farm occasionally
        const farms = game.buildings.buildings.filter(b => b.type === 'farm' && b.owner?.id === this.species.id);
        if (population > 10 && farms.length < population / 10 && Math.random() < 0.3) {
            return this.findBuildSpot(game, 'farm');
        }

        // Build town hall for large population
        if (population >= 20 && !game.buildings.buildings.find(b => b.type === 'townHall' && b.owner?.id === this.species.id)) {
            return this.findBuildSpot(game, 'townHall');
        }

        return null;
    }

    findBuildSpot(game, buildingType) {
        const props = Building.TYPES[buildingType];

        // Try to find a spot near existing buildings or near self
        for (let attempt = 0; attempt < 20; attempt++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = Utils.random(60, 150);
            const x = this.x + Math.cos(angle) * distance;
            const y = this.y + Math.sin(angle) * distance;

            // Check if valid location
            if (game.world.isWalkable(x, y) && game.buildings.canBuildAt(x, y, props.width, props.height)) {
                return { x, y, toBuild: buildingType };
            }
        }

        return null;
    }

    findNearbyPerson(game, radius) {
        const people = game.species.getAllPeople();
        let nearest = null;
        let nearestDist = radius;

        for (const person of people) {
            if (person === this || person.state === PersonState.DEAD) continue;

            const dist = Utils.distance(this.x, this.y, person.x, person.y);
            if (dist < nearestDist) {
                nearest = person;
                nearestDist = dist;
            }
        }

        return nearest;
    }

    reproduce(game) {
        // Create a baby nearby
        const baby = new Person(this.species, this.x + Utils.random(-20, 20), this.y + Utils.random(-20, 20));
        baby.age = 0;
        baby.health = 50;
        baby.hunger = 100;

        game.species.addPerson(this.species.id, baby);
        game.ui.notify('👶 New life!', `${this.name} had a child`, 'success');
    }

    eat() {
        const foodToEat = Math.min(this.inventory.food, 20);
        this.inventory.food -= foodToEat;
        this.hunger = Math.min(this.maxHunger, this.hunger + foodToEat * 3);
    }

    setState(newState) {
        this.previousState = this.state;
        this.state = newState;
        this.stateTimer = 0;
    }

    setTargetPosition(x, y) {
        this.targetX = x;
        this.targetY = y;
    }

    setRandomTarget(world) {
        // Center bias logic to prevent getting stuck in outer wilds
        const centerX = world.width / 2;
        const centerY = world.height / 2;
        const distToCenter = Utils.distance(this.x, this.y, centerX, centerY);

        let angle;

        // If too far from center (> 1200px), bias towards center
        if (distToCenter > 1200) {
            const angleToCenter = Math.atan2(centerY - this.y, centerX - this.x);
            // Add some randomness but keep general direction
            angle = angleToCenter + Utils.random(-1, 1);
        } else {
            // Completely random if close to center
            angle = Math.random() * Math.PI * 2;
        }

        const distance = Utils.random(50, 200);
        this.targetX = Utils.clamp(this.x + Math.cos(angle) * distance, 100, world.width - 100);
        this.targetY = Utils.clamp(this.y + Math.sin(angle) * distance, 100, world.height - 100);
    }

    moveTowardsTarget(deltaTime, world) {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            const moveSpeed = this.speed * (deltaTime / 1000) * (this.isBlessed ? 1.3 : 1) * (this.isSick ? 0.5 : 1);
            const moveX = (dx / dist) * moveSpeed;
            const moveY = (dy / dist) * moveSpeed;

            const newX = this.x + moveX;
            const newY = this.y + moveY;

            // Check if walkable
            if (world.isWalkable(newX, newY)) {
                this.x = newX;
                this.y = newY;
            } else {
                // Try to find alternate path
                if (world.isWalkable(newX, this.y)) {
                    this.x = newX;
                } else if (world.isWalkable(this.x, newY)) {
                    this.y = newY;
                }
            }

            // Update direction
            this.direction = dx > 0 ? 1 : -1;
        }
    }

    reachedTarget() {
        return Utils.distance(this.x, this.y, this.targetX, this.targetY) < 10;
    }

    die(game, reason = 'unknown causes') {
        this.state = PersonState.DEAD;
        this.health = 0;

        // Remove from home
        if (this.home) {
            this.home.removeInhabitant(this);
        }

        game.ui.notify('💀 Death', `${this.name} died from ${reason}`, 'danger');
    }

    // Divine power effects
    bless() {
        this.isBlessed = true;
        this.blessedTimer = 10000; // 10 seconds
        this.faith = Math.min(this.maxFaith, this.faith + 20);
    }

    heal() {
        this.isSick = false;
        this.health = this.maxHealth;
    }

    protect() {
        this.isProtected = true;
        this.protectedTimer = 15000; // 15 seconds
    }

    render(ctx, isSelected = false) {
        if (this.state === PersonState.DEAD) return;

        const { x, y, direction, species, animFrame, state, isSick, isBlessed, isProtected } = this;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(direction, 1);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body
        const bodyOffset = animFrame === 1 && (state === PersonState.WANDERING || state === PersonState.GATHERING) ? -2 : 0;

        ctx.fillStyle = species.colors.primary;
        ctx.beginPath();
        ctx.roundRect(-8, -15 + bodyOffset, 16, 20, 3);
        ctx.fill();

        // Head - different color for male/female
        const isFemale = this.gender === 'female';
        ctx.fillStyle = isFemale ? '#FFB6C1' : species.colors.light; // Pink for female, normal for male
        ctx.beginPath();
        ctx.arc(0, -22 + bodyOffset, 8, 0, Math.PI * 2);
        ctx.fill();

        // Hair/accessory for gender difference
        if (isFemale) {
            // Bow for females
            ctx.fillStyle = '#FF69B4';
            ctx.beginPath();
            ctx.arc(-5, -28 + bodyOffset, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(-8, -26 + bodyOffset, 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Spiky hair for males
            ctx.fillStyle = '#4a3728';
            ctx.beginPath();
            ctx.moveTo(-6, -28 + bodyOffset);
            ctx.lineTo(-3, -33 + bodyOffset);
            ctx.lineTo(0, -28 + bodyOffset);
            ctx.lineTo(3, -34 + bodyOffset);
            ctx.lineTo(6, -28 + bodyOffset);
            ctx.closePath();
            ctx.fill();
        }

        // Eyes
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(3, -23 + bodyOffset, 2, 0, Math.PI * 2);
        ctx.fill();

        // Legs (walking animation)
        ctx.fillStyle = species.colors.dark;
        const legOffset = animFrame === 1 ? 3 : -3;
        ctx.fillRect(-6, 5, 4, 8 + legOffset);
        ctx.fillRect(2, 5, 4, 8 - legOffset);

        ctx.restore();

        // Status effects
        if (isSick) {
            ctx.fillStyle = '#9b59b6';
            ctx.font = '12px Arial';
            ctx.fillText('🤢', x - 6, y - 35);
        }

        if (isBlessed) {
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 15;
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y - 10, 15, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        if (isProtected) {
            ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x, y - 5, 20, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Selection
        if (isSelected) {
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(x, y - 5, 25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Name tag
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(x - 30, y - 55, 60, 16);
            ctx.fillStyle = '#fff';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(this.name, x, y - 43);
        }

        // State indicator (debug)
        // ctx.fillStyle = '#fff';
        // ctx.font = '8px monospace';
        // ctx.textAlign = 'center';
        // ctx.fillText(state, x, y + 25);
    }

    containsPoint(px, py) {
        return Utils.distance(px, py, this.x, this.y) < 15;
    }
}

// Species class (a type/race of people)
class Species {
    constructor(name, colors) {
        this.id = Date.now() + Math.random();
        this.name = name;
        this.colors = colors || Utils.generateSpeciesColors();
        this.people = [];
    }

    addPerson(person) {
        this.people.push(person);
    }

    removePerson(person) {
        const index = this.people.indexOf(person);
        if (index > -1) {
            this.people.splice(index, 1);
        }
    }

    getAlivePeople() {
        return this.people.filter(p => p.state !== PersonState.DEAD);
    }
}

// Species Manager
class SpeciesManager {
    constructor() {
        this.species = [];
    }

    createSpecies(name, startX, startY, count = 5) {
        const colors = Utils.generateSpeciesColors();
        const newSpecies = new Species(name, colors);

        // Create initial population
        for (let i = 0; i < count; i++) {
            const x = startX + Utils.random(-50, 50);
            const y = startY + Utils.random(-50, 50);
            const person = new Person(newSpecies, x, y);
            newSpecies.addPerson(person);
        }

        this.species.push(newSpecies);
        return newSpecies;
    }

    addPerson(speciesId, person) {
        const species = this.species.find(s => s.id === speciesId);
        if (species) {
            species.addPerson(person);
        }
    }

    update(deltaTime, game) {
        for (const species of this.species) {
            for (const person of species.getAlivePeople()) {
                person.update(deltaTime, game);
            }

            // Remove dead people after some time
            species.people = species.people.filter(p => {
                if (p.state === PersonState.DEAD) {
                    p.deathTimer = (p.deathTimer || 0) + deltaTime;
                    return p.deathTimer < 5000; // Keep for 5 seconds
                }
                return true;
            });
        }
    }

    render(ctx, selectedPerson = null) {
        // Sort all people by Y for depth
        const allPeople = this.getAllPeople().sort((a, b) => a.y - b.y);

        for (const person of allPeople) {
            person.render(ctx, person === selectedPerson);
        }
    }

    getAllPeople() {
        let all = [];
        for (const species of this.species) {
            all = all.concat(species.people);
        }
        return all;
    }

    getPopulation(speciesId) {
        const species = this.species.find(s => s.id === speciesId);
        return species ? species.getAlivePeople().length : 0;
    }

    getTotalPopulation() {
        return this.getAllPeople().filter(p => p.state !== PersonState.DEAD).length;
    }

    getPersonAt(x, y) {
        const allPeople = this.getAllPeople().filter(p => p.state !== PersonState.DEAD);
        for (const person of allPeople) {
            if (person.containsPoint(x, y)) {
                return person;
            }
        }
        return null;
    }
}

window.Person = Person;
window.PersonState = PersonState;
window.Species = Species;
window.SpeciesManager = SpeciesManager;
