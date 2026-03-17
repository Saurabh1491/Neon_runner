// ============================================================
// UI Module — HUD, Game Over, Level Complete
// ============================================================

export class UI {
    constructor() {
        this.healthBar = document.getElementById('health-bar-fill');
        this.scoreValue = document.getElementById('score-value');
        this.hud = document.getElementById('hud');

        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.levelCompleteScreen = document.getElementById('level-complete-screen');

        this.startBtn = document.getElementById('start-btn');
        this.restartBtn = document.getElementById('restart-btn');
        this.playAgainBtn = document.getElementById('play-again-btn');

        this.finalScoreValue = document.getElementById('final-score-value');
        this.completeScoreValue = document.getElementById('complete-score-value');

        this.score = 0;
        this.displayScore = 0;
    }

    onStart(callback) {
        this.startBtn.addEventListener('click', () => {
            this.startScreen.classList.add('hidden');
            this.hud.style.display = 'flex';
            callback();
        });
    }

    onRestart(callback) {
        this.restartBtn.addEventListener('click', () => {
            this.gameOverScreen.classList.add('hidden');
            callback();
        });
        this.playAgainBtn.addEventListener('click', () => {
            this.levelCompleteScreen.classList.add('hidden');
            callback();
        });
    }

    updateHealth(current, max) {
        const pct = Math.max(0, current / max) * 100;
        this.healthBar.style.width = pct + '%';

        // Color shift based on health
        if (pct > 60) {
            this.healthBar.style.background = 'linear-gradient(90deg, #ff1744, #ff6090)';
        } else if (pct > 30) {
            this.healthBar.style.background = 'linear-gradient(90deg, #ff6d00, #ffab40)';
        } else {
            this.healthBar.style.background = 'linear-gradient(90deg, #ff1744, #ff1744)';
        }
    }

    addScore(amount) {
        this.score += amount;
    }

    updateScoreDisplay(dt) {
        // Smooth score counting
        if (this.displayScore < this.score) {
            this.displayScore += Math.ceil((this.score - this.displayScore) * dt * 8);
            if (this.displayScore > this.score) this.displayScore = this.score;
        }
        this.scoreValue.textContent = this.displayScore;
    }

    showGameOver() {
        this.finalScoreValue.textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');
    }

    showLevelComplete() {
        this.completeScoreValue.textContent = this.score;
        this.levelCompleteScreen.classList.remove('hidden');
    }

    hideAllOverlays() {
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.levelCompleteScreen.classList.add('hidden');
    }

    resetScore() {
        this.score = 0;
        this.displayScore = 0;
        this.scoreValue.textContent = '0';
    }

    showHud() {
        this.hud.style.display = 'flex';
    }
}
