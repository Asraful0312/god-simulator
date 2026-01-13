/* ========================================
   BUILDINGS SYSTEM
   Structures built by species
   ======================================== */

class Building {
    constructor(type, x, y, owner) {
        this.id = Date.now() + Math.random();
        this.type = type;
        this.x = x;
        this.y = y;
        this.owner = owner; // Species that built it

        // Building properties based on type
        const properties = Building.TYPES[type];
        this.name = properties.name;
        this.width = properties.width;
        this.height = properties.height;
        this.maxHealth = properties.health;
        this.health = this.maxHealth;
        this.buildTime = properties.buildTime;
        this.buildProgress = 0;
        this.completed = false;

        // Functional properties
        this.capacity = properties.capacity || 0;
        this.inhabitants = [];
        this.faithGeneration = properties.faithGeneration || 0;
        this.resourceStorage = properties.resourceStorage || 0;

        // Visual
        this.color = owner?.colors?.primary || '#8B4513';
        this.constructionAlpha = 0.5;
    }

    static TYPES = {
        house: {
            name: 'House',
            width: 40,
            height: 50,
            health: 100,
            buildTime: 180, // 3 seconds
            capacity: 4,
            resourceStorage: 20
        },
        shrine: {
            name: 'Shrine',
            width: 50,
            height: 60,
            health: 150,
            buildTime: 300, // 5 seconds
            capacity: 0,
            faithGeneration: 0.5 // Faith per second when worshipped
        },
        farm: {
            name: 'Farm',
            width: 60,
            height: 40,
            health: 80,
            buildTime: 240,
            capacity: 2,
            resourceGeneration: 0.2
        },
        wall: {
            name: 'Wall',
            width: 30,
            height: 20,
            health: 200,
            buildTime: 120,
            capacity: 0
        },
        townHall: {
            name: 'Town Hall',
            width: 80,
            height: 80,
            health: 300,
            buildTime: 600,
            capacity: 10,
            faithGeneration: 0.2
        }
    };

    update(deltaTime) {
        if (!this.completed) {
            this.buildProgress += deltaTime;
            this.constructionAlpha = 0.5 + (this.buildProgress / this.buildTime) * 0.5;

            if (this.buildProgress >= this.buildTime) {
                this.completed = true;
                this.constructionAlpha = 1;
            }
        }
    }

    addInhabitant(person) {
        if (this.inhabitants.length < this.capacity) {
            this.inhabitants.push(person);
            person.home = this;
            return true;
        }
        return false;
    }

    removeInhabitant(person) {
        const index = this.inhabitants.indexOf(person);
        if (index > -1) {
            this.inhabitants.splice(index, 1);
            if (person.home === this) person.home = null;
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            return true; // Destroyed
        }
        return false;
    }

    repair(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }

    render(ctx, isSelected = false) {
        ctx.save();
        ctx.globalAlpha = this.constructionAlpha;

        const { x, y, width, height, type, color, completed, health, maxHealth } = this;

        switch (type) {
            case 'house':
                this.renderHouse(ctx);
                break;
            case 'shrine':
                this.renderShrine(ctx);
                break;
            case 'farm':
                this.renderFarm(ctx);
                break;
            case 'wall':
                this.renderWall(ctx);
                break;
            case 'townHall':
                this.renderTownHall(ctx);
                break;
            default:
                ctx.fillStyle = color;
                ctx.fillRect(x - width / 2, y - height / 2, width, height);
        }

        // Construction progress bar
        if (!completed) {
            const barWidth = width;
            const barHeight = 6;
            const barY = y + height / 2 + 5;

            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x - barWidth / 2, barY, barWidth, barHeight);

            ctx.fillStyle = '#ffd700';
            ctx.fillRect(x - barWidth / 2, barY, barWidth * (this.buildProgress / this.buildTime), barHeight);
        }

        // Health bar (if damaged)
        if (completed && health < maxHealth) {
            const barWidth = width;
            const barHeight = 4;
            const barY = y - height / 2 - 10;

            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x - barWidth / 2, barY, barWidth, barHeight);

            const healthPercent = health / maxHealth;
            ctx.fillStyle = healthPercent > 0.5 ? '#2ecc71' : healthPercent > 0.25 ? '#f39c12' : '#e74c3c';
            ctx.fillRect(x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
        }

        // Selection highlight
        if (isSelected) {
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(x - width / 2 - 5, y - height / 2 - 5, width + 10, height + 10);
            ctx.setLineDash([]);
        }

        ctx.restore();
    }

    renderHouse(ctx) {
        const { x, y, width, height, color } = this;

        // Base
        ctx.fillStyle = color;
        ctx.fillRect(x - width / 2, y - height / 2 + 15, width, height - 15);

        // Roof
        ctx.fillStyle = '#8B0000';
        ctx.beginPath();
        ctx.moveTo(x - width / 2 - 5, y - height / 2 + 15);
        ctx.lineTo(x, y - height / 2 - 10);
        ctx.lineTo(x + width / 2 + 5, y - height / 2 + 15);
        ctx.closePath();
        ctx.fill();

        // Door
        ctx.fillStyle = '#4a3728';
        ctx.fillRect(x - 8, y + height / 2 - 25, 16, 25);

        // Window
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(x + width / 4 - 6, y - height / 2 + 25, 12, 12);
        ctx.fillRect(x - width / 4 - 6, y - height / 2 + 25, 12, 12);
    }

    renderShrine(ctx) {
        const { x, y, width, height, color } = this;

        // Base platform
        ctx.fillStyle = '#d4af37';
        ctx.fillRect(x - width / 2, y + height / 2 - 15, width, 15);

        // Pillars
        ctx.fillStyle = '#f5f5dc';
        ctx.fillRect(x - width / 2 + 5, y - height / 2, 10, height - 15);
        ctx.fillRect(x + width / 2 - 15, y - height / 2, 10, height - 15);

        // Roof
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.moveTo(x - width / 2 - 5, y - height / 2);
        ctx.lineTo(x, y - height / 2 - 20);
        ctx.lineTo(x + width / 2 + 5, y - height / 2);
        ctx.closePath();
        ctx.fill();

        // Divine symbol
        ctx.fillStyle = '#ffd700';
        ctx.font = '20px serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', x, y);

        // Glow effect
        if (this.completed) {
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(x, y - 10, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#fff8dc';
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    renderFarm(ctx) {
        const { x, y, width, height } = this;

        // Soil
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x - width / 2, y - height / 2, width, height);

        // Crop rows
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 6; j++) {
                const cx = x - width / 2 + 8 + j * 9;
                const cy = y - height / 2 + 8 + i * 9;
                ctx.beginPath();
                ctx.arc(cx, cy, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Fence
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - width / 2, y - height / 2, width, height);
    }

    renderWall(ctx) {
        const { x, y, width, height, color } = this;

        // Stone wall
        ctx.fillStyle = '#696969';
        ctx.fillRect(x - width / 2, y - height / 2, width, height);

        // Stone pattern
        ctx.strokeStyle = '#505050';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(x - width / 2, y - height / 2 + (i + 1) * (height / 3));
            ctx.lineTo(x + width / 2, y - height / 2 + (i + 1) * (height / 3));
            ctx.stroke();
        }
    }

    renderTownHall(ctx) {
        const { x, y, width, height, color } = this;

        // Main building
        ctx.fillStyle = '#d4a574';
        ctx.fillRect(x - width / 2, y - height / 2 + 20, width, height - 20);

        // Pillars
        ctx.fillStyle = '#f5f5dc';
        for (let i = 0; i < 4; i++) {
            const px = x - width / 2 + 10 + i * ((width - 20) / 3);
            ctx.fillRect(px, y - height / 2 + 20, 12, height - 30);
        }

        // Roof
        ctx.fillStyle = '#8B0000';
        ctx.beginPath();
        ctx.moveTo(x - width / 2 - 10, y - height / 2 + 20);
        ctx.lineTo(x, y - height / 2 - 20);
        ctx.lineTo(x + width / 2 + 10, y - height / 2 + 20);
        ctx.closePath();
        ctx.fill();

        // Flag
        ctx.fillStyle = color;
        ctx.fillRect(x - 2, y - height / 2 - 40, 4, 30);
        ctx.beginPath();
        ctx.moveTo(x + 2, y - height / 2 - 40);
        ctx.lineTo(x + 25, y - height / 2 - 30);
        ctx.lineTo(x + 2, y - height / 2 - 20);
        ctx.closePath();
        ctx.fill();

        // Door
        ctx.fillStyle = '#4a3728';
        ctx.beginPath();
        ctx.arc(x, y + height / 2, 15, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x - 15, y + height / 2 - 30, 30, 30);
    }

    getBounds() {
        return {
            left: this.x - this.width / 2,
            right: this.x + this.width / 2,
            top: this.y - this.height / 2,
            bottom: this.y + this.height / 2
        };
    }

    containsPoint(px, py) {
        const bounds = this.getBounds();
        return px >= bounds.left && px <= bounds.right && py >= bounds.top && py <= bounds.bottom;
    }
}

// Buildings Manager
class BuildingsManager {
    constructor() {
        this.buildings = [];
    }

    add(building) {
        this.buildings.push(building);
        return building;
    }

    remove(building) {
        const index = this.buildings.indexOf(building);
        if (index > -1) {
            this.buildings.splice(index, 1);
        }
    }

    update(deltaTime) {
        for (const building of this.buildings) {
            building.update(deltaTime);
        }

        // Remove destroyed buildings
        this.buildings = this.buildings.filter(b => b.health > 0);
    }

    render(ctx, selectedBuilding = null) {
        // Sort by Y for depth
        const sorted = [...this.buildings].sort((a, b) => a.y - b.y);

        for (const building of sorted) {
            building.render(ctx, building === selectedBuilding);
        }
    }

    getBuildingAt(x, y) {
        for (const building of this.buildings) {
            if (building.containsPoint(x, y)) {
                return building;
            }
        }
        return null;
    }

    getShrine(speciesId) {
        return this.buildings.find(b => b.type === 'shrine' && b.completed && b.owner?.id === speciesId);
    }

    getShrines() {
        return this.buildings.filter(b => b.type === 'shrine' && b.completed);
    }

    getHouses(speciesId) {
        return this.buildings.filter(b => b.type === 'house' && b.owner?.id === speciesId);
    }

    canBuildAt(x, y, width, height) {
        // Check if area is clear of other buildings
        for (const building of this.buildings) {
            const bounds = building.getBounds();
            const newLeft = x - width / 2 - 10;
            const newRight = x + width / 2 + 10;
            const newTop = y - height / 2 - 10;
            const newBottom = y + height / 2 + 10;

            if (!(newRight < bounds.left || newLeft > bounds.right ||
                newBottom < bounds.top || newTop > bounds.bottom)) {
                return false;
            }
        }
        return true;
    }
}

window.Building = Building;
window.BuildingsManager = BuildingsManager;
