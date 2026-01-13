/* ========================================
   MAIN - Game Initialization
   ======================================== */

// Wait for DOM
document.addEventListener('DOMContentLoaded', () => {
    const loadingScreen = document.getElementById('loading-screen');
    const startScreen = document.getElementById('start-screen');
    const startBtn = document.getElementById('start-btn');
    const canvas = document.getElementById('game-canvas');

    let game = null;

    // Simulate loading
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        startScreen.classList.remove('hidden');
    }, 2500);

    // Start game button
    startBtn.addEventListener('click', () => {
        startScreen.classList.add('hidden');

        // Initialize game
        game = new Game(canvas);
        game.start();

        // Make game globally accessible for debugging
        window.game = game;
    });

    // Quick start for development (press Enter on start screen)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !startScreen.classList.contains('hidden')) {
            startBtn.click();
        }
    });

    // Restart button (game over screen)
    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            // Reload the page to restart
            window.location.reload();
        });
    }
});

// Prevent accidental page close
window.addEventListener('beforeunload', (e) => {
    if (window.game && window.game.running) {
        e.preventDefault();
        e.returnValue = '';
    }
});
