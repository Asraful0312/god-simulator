/* ========================================
   WORLD SYSTEM
   Terrain generation and resource management
   ======================================== */

class World {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.tileSize = 32;
        this.tiles = [];
        this.resources = [];
        this.decorations = [];

        // Time system
        this.time = 0;
        this.dayLength = 60000; // 60 seconds per day cycle (much slower)
        this.day = 1;
        this.nightAlpha = 0; // Smooth transition for day/night

        // Camera
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            targetX: 0,
            targetY: 0,
            targetZoom: 1
        };

        this.generate();
    }

    generate() {
        // Generate terrain tiles using simple noise-like pattern
        const cols = Math.ceil(this.width / this.tileSize);
        const rows = Math.ceil(this.height / this.tileSize);

        for (let y = 0; y < rows; y++) {
            this.tiles[y] = [];
            for (let x = 0; x < cols; x++) {
                // Simple terrain generation
                const noise = this.simpleNoise(x, y);
                let type = 'grass';

                // Calculate distance from center (in tile coordinates)
                const centerX = cols / 2;
                const centerY = rows / 2;
                const distFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));

                // Force center area (within 20 tiles) to be grass for safe spawning
                if (distFromCenter < 20) {
                    type = Math.random() > 0.3 ? 'grass' : 'plains';
                } else {
                    if (noise > 0.8) type = 'forest';
                    else if (noise > 0.6) type = 'grass';
                    else if (noise > 0.3) type = 'plains';
                    else if (noise > 0.15) type = 'water';
                    else type = 'deepwater';
                }

                this.tiles[y][x] = {
                    type,
                    x: x * this.tileSize,
                    y: y * this.tileSize,
                    fertility: Utils.randomFloat(0.5, 1.0)
                };
            }
        }

        // Add initial resources
        this.spawnInitialResources();

        // Add decorations (trees, rocks, flowers)
        this.generateDecorations();
    }

    simpleNoise(x, y) {
        // Simple pseudo-random noise
        const seed = 12345;
        const n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
        return n - Math.floor(n);
    }

    spawnInitialResources() {
        // Spawn food sources around the map (more for larger world)
        const numResources = 150;

        for (let i = 0; i < numResources; i++) {
            this.spawnResource();
        }
    }

    spawnResource(x = null, y = null) {
        const attempts = 20;

        for (let i = 0; i < attempts; i++) {
            const rx = x ?? Utils.random(50, this.width - 50);
            const ry = y ?? Utils.random(50, this.height - 50);

            // Check if valid land tile
            const tile = this.getTileAt(rx, ry);
            if (tile && (tile.type === 'grass' || tile.type === 'plains' || tile.type === 'forest')) {
                const resource = {
                    id: Date.now() + Math.random(),
                    x: rx,
                    y: ry,
                    type: Utils.randomElement(['berry', 'fruit', 'vegetable']),
                    amount: Utils.random(20, 50),
                    maxAmount: 50,
                    respawnTimer: 0,
                    depleted: false
                };

                this.resources.push(resource);
                return resource;
            }
        }
        return null;
    }

    generateDecorations() {
        // Trees (more for larger world)
        for (let i = 0; i < 500; i++) {
            const x = Utils.random(0, this.width);
            const y = Utils.random(0, this.height);
            const tile = this.getTileAt(x, y);

            if (tile && (tile.type === 'grass' || tile.type === 'forest')) {
                this.decorations.push({
                    type: 'tree',
                    x, y,
                    size: Utils.randomFloat(0.8, 1.2),
                    variant: Utils.random(0, 2)
                });
            }
        }

        // Rocks
        for (let i = 0; i < 200; i++) {
            const x = Utils.random(0, this.width);
            const y = Utils.random(0, this.height);
            const tile = this.getTileAt(x, y);

            if (tile && tile.type !== 'water' && tile.type !== 'deepwater') {
                this.decorations.push({
                    type: 'rock',
                    x, y,
                    size: Utils.randomFloat(0.5, 1.0),
                    variant: Utils.random(0, 1)
                });
            }
        }

        // Flowers
        for (let i = 0; i < 400; i++) {
            const x = Utils.random(0, this.width);
            const y = Utils.random(0, this.height);
            const tile = this.getTileAt(x, y);

            if (tile && (tile.type === 'grass' || tile.type === 'plains')) {
                this.decorations.push({
                    type: 'flower',
                    x, y,
                    color: Utils.randomElement(['#ff6b9d', '#ffd93d', '#6bcaff', '#c56bff', '#ff8f6b']),
                    size: Utils.randomFloat(0.3, 0.6)
                });
            }
        }
    }

    getTileAt(x, y) {
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);

        if (row >= 0 && row < this.tiles.length && col >= 0 && col < this.tiles[0].length) {
            return this.tiles[row][col];
        }
        return null;
    }

    isWalkable(x, y) {
        const tile = this.getTileAt(x, y);
        return tile && tile.type !== 'water' && tile.type !== 'deepwater';
    }

    findNearestResource(x, y, maxDistance = 300) {
        let nearest = null;
        let nearestDist = maxDistance;

        for (const resource of this.resources) {
            if (resource.depleted || resource.amount <= 0) continue;

            const dist = Utils.distance(x, y, resource.x, resource.y);
            if (dist < nearestDist) {
                nearest = resource;
                nearestDist = dist;
            }
        }

        return nearest;
    }

    update(deltaTime) {
        // Update time
        this.time += deltaTime;

        // Check for new day
        if (this.time >= this.dayLength) {
            this.time = 0;
            this.day++;
        }

        // Update resources (respawn)
        for (const resource of this.resources) {
            if (resource.depleted) {
                resource.respawnTimer += deltaTime;

                if (resource.respawnTimer >= 300) { // 5 seconds to respawn
                    resource.depleted = false;
                    resource.amount = resource.maxAmount;
                    resource.respawnTimer = 0;
                }
            }
        }

        // Smooth camera movement
        this.camera.x = Utils.lerp(this.camera.x, this.camera.targetX, 0.1);
        this.camera.y = Utils.lerp(this.camera.y, this.camera.targetY, 0.1);
        this.camera.zoom = Utils.lerp(this.camera.zoom, this.camera.targetZoom, 0.1);
    }

    getDayProgress() {
        return this.time / this.dayLength;
    }

    isNight() {
        const progress = this.getDayProgress();
        return progress > 0.7 || progress < 0.2;
    }

    render(ctx) {
        ctx.save();

        // Apply camera transform
        ctx.translate(-this.camera.x, -this.camera.y);
        ctx.scale(this.camera.zoom, this.camera.zoom);

        // Render tiles
        this.renderTiles(ctx);

        // Render decorations (behind entities)
        this.renderDecorations(ctx);

        // Render resources
        this.renderResources(ctx);

        ctx.restore();
    }

    renderTiles(ctx) {
        const tileColors = {
            deepwater: '#1a5276',
            water: '#3498db',
            plains: '#82c341',
            grass: '#58a832',
            forest: '#2d6a1e'
        };

        // Only render visible tiles
        const startCol = Math.max(0, Math.floor(this.camera.x / this.tileSize));
        const endCol = Math.min(this.tiles[0].length, Math.ceil((this.camera.x + ctx.canvas.width) / this.tileSize) + 1);
        const startRow = Math.max(0, Math.floor(this.camera.y / this.tileSize));
        const endRow = Math.min(this.tiles.length, Math.ceil((this.camera.y + ctx.canvas.height) / this.tileSize) + 1);

        for (let y = startRow; y < endRow; y++) {
            for (let x = startCol; x < endCol; x++) {
                const tile = this.tiles[y][x];
                ctx.fillStyle = tileColors[tile.type] || '#58a832';
                ctx.fillRect(tile.x, tile.y, this.tileSize + 1, this.tileSize + 1);

                // Add subtle texture
                if (tile.type !== 'water' && tile.type !== 'deepwater') {
                    ctx.fillStyle = 'rgba(0,0,0,0.05)';
                    if ((x + y) % 2 === 0) {
                        ctx.fillRect(tile.x, tile.y, this.tileSize + 1, this.tileSize + 1);
                    }
                }
            }
        }

        // Day/night overlay - smooth transition
        const progress = this.getDayProgress();
        let targetAlpha = 0;

        // Night is between 75%-100% and 0%-15% of day
        if (progress > 0.75) {
            targetAlpha = (progress - 0.75) / 0.25 * 0.2; // Max 0.2 alpha (subtle)
        } else if (progress < 0.15) {
            targetAlpha = (0.15 - progress) / 0.15 * 0.2;
        }

        // Smooth lerp for night alpha to prevent flashing
        this.nightAlpha = Utils.lerp(this.nightAlpha || 0, targetAlpha, 0.02);

        if (this.nightAlpha > 0.01) {
            ctx.fillStyle = `rgba(10, 15, 40, ${this.nightAlpha})`;
            ctx.fillRect(0, 0, this.width, this.height);
        }
    }

    renderDecorations(ctx) {
        for (const deco of this.decorations) {
            if (deco.type === 'tree') {
                this.renderTree(ctx, deco);
            } else if (deco.type === 'rock') {
                this.renderRock(ctx, deco);
            } else if (deco.type === 'flower') {
                this.renderFlower(ctx, deco);
            }
        }
    }

    renderTree(ctx, tree) {
        const { x, y, size } = tree;

        // Trunk
        ctx.fillStyle = '#654321';
        ctx.fillRect(x - 4 * size, y - 10 * size, 8 * size, 20 * size);

        // Foliage
        ctx.fillStyle = '#228B22';
        ctx.beginPath();
        ctx.arc(x, y - 20 * size, 15 * size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#2e8b2e';
        ctx.beginPath();
        ctx.arc(x - 8 * size, y - 15 * size, 10 * size, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x + 8 * size, y - 18 * size, 10 * size, 0, Math.PI * 2);
        ctx.fill();
    }

    renderRock(ctx, rock) {
        const { x, y, size } = rock;

        ctx.fillStyle = '#808080';
        ctx.beginPath();
        ctx.ellipse(x, y, 12 * size, 8 * size, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#696969';
        ctx.beginPath();
        ctx.ellipse(x - 3 * size, y - 2 * size, 6 * size, 4 * size, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    renderFlower(ctx, flower) {
        const { x, y, color, size } = flower;

        // Stem
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 8 * size);
        ctx.stroke();

        // Petals
        ctx.fillStyle = color;
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const px = x + Math.cos(angle) * 4 * size;
            const py = y - 8 * size + Math.sin(angle) * 4 * size;
            ctx.beginPath();
            ctx.arc(px, py, 3 * size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Center
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(x, y - 8 * size, 2 * size, 0, Math.PI * 2);
        ctx.fill();
    }

    renderResources(ctx) {
        for (const resource of this.resources) {
            if (resource.depleted) continue;

            const { x, y, type, amount, maxAmount } = resource;
            const scale = 0.5 + (amount / maxAmount) * 0.5;

            if (type === 'berry') {
                // Berry bush
                ctx.fillStyle = '#228B22';
                ctx.beginPath();
                ctx.arc(x, y, 12 * scale, 0, Math.PI * 2);
                ctx.fill();

                // Berries
                ctx.fillStyle = '#8B0000';
                for (let i = 0; i < 5; i++) {
                    const angle = (i / 5) * Math.PI * 2;
                    const bx = x + Math.cos(angle) * 8 * scale;
                    const by = y + Math.sin(angle) * 8 * scale;
                    ctx.beginPath();
                    ctx.arc(bx, by, 3 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (type === 'fruit') {
                // Fruit tree
                ctx.fillStyle = '#654321';
                ctx.fillRect(x - 3, y - 5, 6, 15);

                ctx.fillStyle = '#32CD32';
                ctx.beginPath();
                ctx.arc(x, y - 15 * scale, 12 * scale, 0, Math.PI * 2);
                ctx.fill();

                // Fruits
                ctx.fillStyle = '#FF6347';
                ctx.beginPath();
                ctx.arc(x - 5, y - 12 * scale, 4 * scale, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(x + 6, y - 18 * scale, 4 * scale, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Vegetable patch
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(x - 10, y - 5, 20, 10);

                ctx.fillStyle = '#228B22';
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.arc(x - 6 + i * 6, y - 8 * scale, 4 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
}

window.World = World;
