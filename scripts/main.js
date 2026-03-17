// ============================================================
// Main Game Module — Scene Setup, Game Loop, State Management
// ============================================================
import * as THREE from 'three';
import { Player } from './player.js';
import { Level } from './level.js';
import { EnemyManager } from './enemies.js';
import { ParticleSystem } from './particles.js';
import { UI } from './ui.js';

class Game {
    constructor() {
        this.state = 'MENU'; // MENU, PLAYING, GAME_OVER, LEVEL_COMPLETE
        this.clock = new THREE.Clock(false);
        this.totalTime = 0;
        this.obstacleDamageCooldown = 0;

        this._setupRenderer();
        this._setupCamera();
        this._setupScene();
        this._setupUI();

        // Start render loop (runs even on menu for background)
        this.clock.start();
        this._gameLoop();
    }

    _setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x05050f);
        document.body.prepend(this.renderer.domElement);

        window.addEventListener('resize', () => {
            this._updateCameraSize();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    _setupCamera() {
        const aspect = window.innerWidth / window.innerHeight;
        this.viewHeight = 14;
        const viewWidth = this.viewHeight * aspect;

        this.camera = new THREE.OrthographicCamera(
            -viewWidth / 2, viewWidth / 2,
            this.viewHeight / 2, -this.viewHeight / 2,
            0.1, 100
        );
        this.camera.position.set(0, 5, 10);
        this.camera.lookAt(0, 5, 0);
    }

    _updateCameraSize() {
        const aspect = window.innerWidth / window.innerHeight;
        const viewWidth = this.viewHeight * aspect;
        this.camera.left = -viewWidth / 2;
        this.camera.right = viewWidth / 2;
        this.camera.top = this.viewHeight / 2;
        this.camera.bottom = -this.viewHeight / 2;
        this.camera.updateProjectionMatrix();
    }

    _setupScene() {
        this.scene = new THREE.Scene();

        // Ambient fog for depth
        this.scene.fog = new THREE.Fog(0x05050f, 30, 60);

        // Initialize game objects
        this.level = new Level(this.scene);
        this.player = new Player(this.scene);
        this.enemies = new EnemyManager(this.scene);
        this.particles = new ParticleSystem(this.scene);
    }

    _setupUI() {
        this.ui = new UI();

        this.ui.onStart(() => {
            this.state = 'PLAYING';
            this.clock.start();
        });

        this.ui.onRestart(() => {
            this._restart();
        });
    }

    _restart() {
        this.state = 'PLAYING';
        this.player.reset();
        this.enemies.reset();
        this.ui.resetScore();
        this.ui.hideAllOverlays();
        this.ui.showHud();
        this.obstacleDamageCooldown = 0;
        this.totalTime = 0;
    }

    _gameLoop() {
        requestAnimationFrame(() => this._gameLoop());

        const dt = Math.min(this.clock.getDelta(), 0.05);
        this.totalTime += dt;

        if (this.state === 'PLAYING') {
            this._update(dt);
        }

        // Always update particles and level animations for visual appeal
        this.particles.update(dt);
        this.level.update(dt, this.totalTime);

        // Portal particles always active
        if (this.state === 'PLAYING' || this.state === 'MENU') {
            this.particles.emitPortal(
                this.level.portalPosition.x,
                this.level.portalPosition.y,
                this.totalTime
            );
        }

        this._render();
    }

    _update(dt) {
        // Update player
        this.player.update(dt, this.level.getPlatforms());

        // Update enemies
        this.enemies.update(dt);

        // Update UI
        this.ui.updateHealth(this.player.health, this.player.maxHealth);
        this.ui.updateScoreDisplay(dt);

        // Obstacle damage cooldown
        if (this.obstacleDamageCooldown > 0) {
            this.obstacleDamageCooldown -= dt;
        }

        // Check attack hits
        const attackHitbox = this.player.getAttackHitbox();
        if (attackHitbox) {
            // Emit attack particles
            this.particles.emitAttack(
                attackHitbox.x,
                attackHitbox.y,
                this.player.facingRight
            );

            const hits = this.enemies.checkAttackHits(attackHitbox);
            for (const hit of hits) {
                if (hit.killed) {
                    this.particles.emitEnemyDeath(hit.x, hit.y);
                    this.ui.addScore(100);
                } else {
                    this.particles.emitEnemyHit(hit.x, hit.y);
                    this.ui.addScore(10);
                }
            }
        }

        // Check enemy collision with player
        const playerBounds = this.player.getBounds();
        if (this.enemies.checkPlayerCollision(playerBounds) && !this.player.invincible) {
            this.player.takeDamage();
            this.particles.emitPlayerHit(this.player.x, this.player.y);
        }

        // Check obstacle collision
        if (this.level.checkObstacleCollision(playerBounds) && this.obstacleDamageCooldown <= 0) {
            this.player.takeDamage();
            this.particles.emitPlayerHit(this.player.x, this.player.y);
            this.obstacleDamageCooldown = 1.0;
        }

        // Check portal
        if (this.level.checkPortalCollision(playerBounds)) {
            this._levelComplete();
        }

        // Check death
        if (this.player.health <= 0) {
            this._gameOver();
        }

        // Camera follow
        this._updateCamera();
    }

    _updateCamera() {
        const targetX = this.player.x;
        const targetY = Math.max(this.player.y + 2, 5);

        this.camera.position.x += (targetX - this.camera.position.x) * 0.08;
        this.camera.position.y += (targetY - this.camera.position.y) * 0.05;

        // Clamp camera
        const aspect = window.innerWidth / window.innerHeight;
        const halfW = (this.viewHeight * aspect) / 2;
        this.camera.position.x = Math.max(halfW, Math.min(125 - halfW, this.camera.position.x));
    }

    _gameOver() {
        this.state = 'GAME_OVER';
        this.ui.showGameOver();
    }

    _levelComplete() {
        this.state = 'LEVEL_COMPLETE';
        this.ui.addScore(500); // Completion bonus
        this.particles.emitLevelComplete(this.player.x, this.player.y);
        this.ui.showLevelComplete();
    }

    _render() {
        this.renderer.render(this.scene, this.camera);
    }
}

// Boot the game
const game = new Game();
