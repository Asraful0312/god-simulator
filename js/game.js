/* ========================================
   GAME ENGINE
   Core game loop and state management
   ======================================== */

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        // Set canvas size
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Game state
        this.running = false;
        this.speed = 1;
        this.lastTime = 0;
        this.gameOver = false;
        this.peakPopulation = 0;

        // Initialize systems
        this.world = new World(4800, 3600); // Much larger world to fill viewport
        this.buildings = new BuildingsManager();
        this.species = new SpeciesManager();
        this.monsters = new MonstersManager();
        this.faith = new FaithManager();
        this.powers = new PowersManager();
        this.ui = new UIManager();

        // Input
        this.mouse = { x: 0, y: 0, worldX: 0, worldY: 0 };
        this.selectedEntity = null;

        // Setup input handlers
        this.setupInput();
        this.ui.setupEventListeners(this);

        // Center camera
        this.world.camera.targetX = this.world.width / 2 - this.canvas.width / 2;
        this.world.camera.targetY = this.world.height / 2 - this.canvas.height / 2;
        this.world.camera.x = this.world.camera.targetX;
        this.world.camera.y = this.world.camera.targetY;
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupInput() {
        // Mouse move
        document.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.mouse.worldX = e.clientX + this.world.camera.x;
            this.mouse.worldY = e.clientY + this.world.camera.y;

            // Update god cursor
            this.ui.updateCursor(e.clientX, e.clientY, this.powers.activePower !== null);
        });

        // Click
        this.canvas.addEventListener('click', (e) => {
            this.handleClick(e);
        });

        // Camera pan with right click drag OR Space + Left drag (Figma style)
        let isPanning = false;
        let panStart = { x: 0, y: 0 };
        let isSpaceDown = false;

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                isSpaceDown = true;
                this.canvas.style.cursor = 'grab'; // Change cursor to indicate grab mode
            }
            this.handleKeydown(e);
        });

        document.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                isSpaceDown = false;
                this.canvas.style.cursor = 'default';
                if (isPanning) {
                    isPanning = false; // Stop panning if space released
                }
            }
        });

        this.canvas.addEventListener('mousedown', (e) => {
            // Right click OR (Space + Left click)
            if (e.button === 2 || (isSpaceDown && e.button === 0)) {
                isPanning = true;
                this.canvas.style.cursor = 'grabbing';
                panStart.x = e.clientX;
                panStart.y = e.clientY;
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (isPanning) {
                const dx = panStart.x - e.clientX;
                const dy = panStart.y - e.clientY;
                this.world.camera.x += dx;
                this.world.camera.y += dy;

                // Clamp camera
                this.world.camera.x = Utils.clamp(this.world.camera.x, 0, this.world.width - this.canvas.width);
                this.world.camera.y = Utils.clamp(this.world.camera.y, 0, this.world.height - this.canvas.height);

                panStart.x = e.clientX;
                panStart.y = e.clientY;
            }

            // Update mouse world pos
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.mouse.worldX = e.clientX + this.world.camera.x;
            this.mouse.worldY = e.clientY + this.world.camera.y;

            // Update god cursor
            this.ui.updateCursor(e.clientX, e.clientY, this.powers.activePower !== null);
        });

        document.addEventListener('mouseup', (e) => {
            if (isPanning) {
                isPanning = false;
                this.canvas.style.cursor = isSpaceDown ? 'grab' : 'default';
            }
        });

        // Prevent context menu
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Keyboard
        document.addEventListener('keydown', (e) => {
            this.handleKeydown(e);
        });

        // Zoom with scroll - DISABLED (causes rendering issues)
        // this.canvas.addEventListener('wheel', (e) => {
        //     e.preventDefault();
        //     const delta = e.deltaY > 0 ? -0.1 : 0.1;
        //     this.world.camera.targetZoom = Utils.clamp(this.world.camera.targetZoom + delta, 0.5, 2);
        // });
    }

    handleClick(e) {
        const worldX = e.clientX + this.world.camera.x;
        const worldY = e.clientY + this.world.camera.y;

        // If a power is active, try to use it
        if (this.powers.activePower) {
            this.powers.usePower(this, worldX, worldY);
            return;
        }

        // Check for clicks on entities
        const person = this.species.getPersonAt(worldX, worldY);
        if (person) {
            this.selectedEntity = person;
            this.ui.selectEntity(person);
            return;
        }

        const monster = this.monsters.getMonsterAt(worldX, worldY);
        if (monster) {
            this.selectedEntity = monster;
            this.ui.selectEntity(monster);
            return;
        }

        const building = this.buildings.getBuildingAt(worldX, worldY);
        if (building) {
            this.selectedEntity = building;
            this.ui.selectEntity(building);
            return;
        }

        // Deselect
        this.selectedEntity = null;
        this.ui.selectEntity(null);
    }

    handleKeydown(e) {
        // Number keys for powers
        const powerKeys = ['1', '2', '3', '4', '5'];
        const powerNames = ['bless', 'heal', 'miracle', 'smite', 'shield'];

        const index = powerKeys.indexOf(e.key);
        if (index !== -1) {
            this.powers.selectPower(powerNames[index]);
        }

        // Space to pause
        if (e.key === ' ') {
            this.setSpeed(this.speed === 0 ? 1 : 0);
        }

        // Escape to deselect
        if (e.key === 'Escape') {
            this.powers.activePower = null;
            this.selectedEntity = null;
            this.ui.selectEntity(null);
        }
    }

    start() {
        // Create initial species
        const centerX = this.world.width / 2;
        const centerY = this.world.height / 2;

        // Main species
        this.species.createSpecies('Settlers', centerX, centerY, 8);

        // Give some starting faith
        this.faith.add(20);

        this.running = true;
        this.lastTime = performance.now();
        this.loop();

        this.ui.notify('🌟 You have awakened!', 'Guide your followers to prosperity', 'faith');
    }

    loop() {
        if (!this.running) return;

        const now = performance.now();
        const deltaTime = (now - this.lastTime) * this.speed;
        this.lastTime = now;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame(() => this.loop());
    }

    update(deltaTime) {
        if (deltaTime <= 0 || this.gameOver) return;

        // Update all systems
        this.world.update(deltaTime);
        this.buildings.update(deltaTime);
        this.species.update(deltaTime, this);
        this.monsters.update(deltaTime, this);
        this.powers.update(deltaTime);

        // Camera edge panning REMOVED (User preferred drag to pan)

        // Clamp camera to world bounds
        this.world.camera.x = Utils.clamp(this.world.camera.x, 0, this.world.width - this.canvas.width);
        this.world.camera.y = Utils.clamp(this.world.camera.y, 0, this.world.height - this.canvas.height);

        // Track peak population
        const currentPop = this.species.getTotalPopulation();
        if (currentPop > this.peakPopulation) {
            this.peakPopulation = currentPop;
        }

        // Check for game over (all population dead)
        if (currentPop === 0 && this.world.day > 1) {
            this.showGameOver();
            return;
        }

        // UI update
        this.ui.update(this);

        // Check if selected entity is dead
        if (this.selectedEntity) {
            if (this.selectedEntity instanceof Person && this.selectedEntity.state === PersonState.DEAD) {
                this.ui.selectEntity(null);
                this.selectedEntity = null;
            }
            if (this.selectedEntity instanceof Monster && this.selectedEntity.health <= 0) {
                this.ui.selectEntity(null);
                this.selectedEntity = null;
            }
        }
    }

    showGameOver() {
        this.gameOver = true;
        this.running = false;

        // Update game over screen stats
        document.getElementById('final-days').textContent = this.world.day;
        document.getElementById('final-faith').textContent = Math.floor(this.faith.total);
        document.getElementById('peak-population').textContent = this.peakPopulation;

        // Show game over screen
        document.getElementById('game-over-screen').classList.remove('hidden');
    }

    render() {
        // Clear
        this.ctx.fillStyle = '#0a0a12';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render world
        this.world.render(this.ctx);

        // Apply camera transform for entities
        this.ctx.save();
        this.ctx.translate(-this.world.camera.x, -this.world.camera.y);

        // Render buildings
        this.buildings.render(this.ctx, this.selectedEntity instanceof Building ? this.selectedEntity : null);

        // Render species
        this.species.render(this.ctx, this.selectedEntity instanceof Person ? this.selectedEntity : null);

        // Render monsters
        this.monsters.render(this.ctx, this.selectedEntity instanceof Monster ? this.selectedEntity : null);

        // Render power effects
        this.powers.renderEffects(this.ctx);

        this.ctx.restore();
    }

    setSpeed(speed) {
        this.speed = speed;
    }
}

window.Game = Game;
