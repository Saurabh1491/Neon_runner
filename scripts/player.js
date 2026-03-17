// ============================================================
// Player Module — Movement, Physics, Animation, Combat
// ============================================================
import * as THREE from 'three';

export class Player {
    constructor(scene) {
        this.scene = scene;

        // Position & physics
        this.x = 2;
        this.y = 2;
        this.width = 0.8;
        this.height = 1.4;
        this.vx = 0;
        this.vy = 0;
        this.speed = 8;
        this.jumpForce = 14;
        this.gravity = -32;
        this.grounded = false;
        this.facingRight = true;

        // Health
        this.maxHealth = 5;
        this.health = this.maxHealth;
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 1.0;

        // Attack
        this.attacking = false;
        this.attackTimer = 0;
        this.attackDuration = 0.3;
        this.attackCooldown = 0;
        this.attackCooldownDuration = 0.4;
        this.attackHitbox = null;

        // Animation state
        this.state = 'idle'; // idle, run, jump, attack
        this.animTime = 0;

        // Input
        this.keys = {};

        // Build mesh
        this._buildMesh();
        this._setupInput();
    }

    _buildMesh() {
        this.group = new THREE.Group();

        // Body
        const bodyGeo = new THREE.BoxGeometry(0.7, 1.0, 0.3);
        const bodyMat = new THREE.MeshBasicMaterial({ color: 0x1a1a2e });
        this.body = new THREE.Mesh(bodyGeo, bodyMat);
        this.body.position.y = 0.1;
        this.group.add(this.body);

        // Body neon outline
        const outlineGeo = new THREE.EdgesGeometry(bodyGeo);
        const outlineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, linewidth: 2 });
        this.bodyOutline = new THREE.LineSegments(outlineGeo, outlineMat);
        this.bodyOutline.position.copy(this.body.position);
        this.group.add(this.bodyOutline);

        // Head
        const headGeo = new THREE.BoxGeometry(0.45, 0.4, 0.3);
        const headMat = new THREE.MeshBasicMaterial({ color: 0x1a1a2e });
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.y = 0.8;
        this.group.add(this.head);

        const headOutlineGeo = new THREE.EdgesGeometry(headGeo);
        const headOutlineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff });
        this.headOutline = new THREE.LineSegments(headOutlineGeo, headOutlineMat);
        this.headOutline.position.copy(this.head.position);
        this.group.add(this.headOutline);

        // Visor (neon eyes)
        const visorGeo = new THREE.PlaneGeometry(0.35, 0.1);
        const visorMat = new THREE.MeshBasicMaterial({ color: 0xff00e5 });
        this.visor = new THREE.Mesh(visorGeo, visorMat);
        this.visor.position.set(0, 0.82, 0.16);
        this.group.add(this.visor);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);
        const legMat = new THREE.MeshBasicMaterial({ color: 0x0d0d1a });

        this.leftLeg = new THREE.Mesh(legGeo, legMat);
        this.leftLeg.position.set(-0.15, -0.6, 0);
        this.group.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, legMat);
        this.rightLeg.position.set(0.15, -0.6, 0);
        this.group.add(this.rightLeg);

        // Arm for attack
        const armGeo = new THREE.BoxGeometry(0.6, 0.15, 0.15);
        const armMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        this.attackArm = new THREE.Mesh(armGeo, armMat);
        this.attackArm.position.set(0.6, 0.2, 0);
        this.attackArm.visible = false;
        this.group.add(this.attackArm);

        // Attack slash effect
        const slashGeo = new THREE.RingGeometry(0.3, 0.6, 8, 1, 0, Math.PI);
        const slashMat = new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });
        this.slashEffect = new THREE.Mesh(slashGeo, slashMat);
        this.slashEffect.position.set(0.8, 0.2, 0.1);
        this.slashEffect.visible = false;
        this.group.add(this.slashEffect);

        this.group.position.set(this.x, this.y, 0);
        this.scene.add(this.group);
    }

    _setupInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    update(dt, platforms) {
        if (dt > 0.1) dt = 0.1; // cap delta

        this._handleInput(dt);
        this._applyPhysics(dt);
        this._resolveCollisions(platforms);
        this._updateAnimation(dt);
        this._updateAttack(dt);
        this._updateInvincibility(dt);

        this.group.position.set(this.x, this.y, 0);
    }

    _handleInput(dt) {
        // Movement
        let moveDir = 0;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) moveDir = -1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) moveDir = 1;

        this.vx = moveDir * this.speed;

        if (moveDir !== 0) {
            this.facingRight = moveDir > 0;
            this.group.scale.x = this.facingRight ? 1 : -1;
        }

        // Jump
        if ((this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW']) && this.grounded) {
            this.vy = this.jumpForce;
            this.grounded = false;
        }

        // Attack
        if (this.keys['KeyJ'] && !this.attacking && this.attackCooldown <= 0) {
            this.attacking = true;
            this.attackTimer = this.attackDuration;
            this.attackCooldown = this.attackCooldownDuration;
        }

        // State
        if (this.attacking) {
            this.state = 'attack';
        } else if (!this.grounded) {
            this.state = 'jump';
        } else if (moveDir !== 0) {
            this.state = 'run';
        } else {
            this.state = 'idle';
        }
    }

    _applyPhysics(dt) {
        this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Floor limit
        if (this.y < -5) {
            this.health = 0;
        }
    }

    _resolveCollisions(platforms) {
        this.grounded = false;

        for (const plat of platforms) {
            const px = plat.x;
            const py = plat.y;
            const pw = plat.width;
            const ph = plat.height;

            // Player AABB
            const pLeft = this.x - this.width / 2;
            const pRight = this.x + this.width / 2;
            const pBottom = this.y - this.height / 2;
            const pTop = this.y + this.height / 2;

            // Platform AABB
            const platLeft = px - pw / 2;
            const platRight = px + pw / 2;
            const platBottom = py - ph / 2;
            const platTop = py + ph / 2;

            // Check overlap
            if (pRight > platLeft && pLeft < platRight && pTop > platBottom && pBottom < platTop) {
                // Calculate overlap on each axis
                const overlapLeft = pRight - platLeft;
                const overlapRight = platRight - pLeft;
                const overlapBottom = pTop - platBottom;
                const overlapTop = platTop - pBottom;

                const minOverlap = Math.min(overlapLeft, overlapRight, overlapBottom, overlapTop);

                if (minOverlap === overlapBottom && this.vy <= 0) {
                    // Landing on top
                    this.y = platTop + this.height / 2;
                    this.vy = 0;
                    this.grounded = true;
                } else if (minOverlap === overlapTop && this.vy > 0) {
                    // Hitting from below
                    this.y = platBottom - this.height / 2;
                    this.vy = 0;
                } else if (minOverlap === overlapLeft) {
                    this.x = platLeft - this.width / 2;
                    this.vx = 0;
                } else if (minOverlap === overlapRight) {
                    this.x = platRight + this.width / 2;
                    this.vx = 0;
                }
            }
        }
    }

    _updateAnimation(dt) {
        this.animTime += dt;

        // Leg animation for running
        if (this.state === 'run') {
            const legSwing = Math.sin(this.animTime * 12) * 0.3;
            this.leftLeg.rotation.z = legSwing;
            this.rightLeg.rotation.z = -legSwing;
        } else {
            this.leftLeg.rotation.z = 0;
            this.rightLeg.rotation.z = 0;
        }

        // Jump squash/stretch
        if (this.state === 'jump') {
            this.body.scale.set(0.9, 1.1, 1);
        } else {
            this.body.scale.set(1, 1, 1);
        }

        // Idle bob
        if (this.state === 'idle') {
            this.group.position.y = this.y + Math.sin(this.animTime * 3) * 0.03;
        }

        // Invincibility flash
        if (this.invincible) {
            this.group.visible = Math.floor(this.animTime * 15) % 2 === 0;
        } else {
            this.group.visible = true;
        }
    }

    _updateAttack(dt) {
        if (this.attackCooldown > 0) {
            this.attackCooldown -= dt;
        }

        if (this.attacking) {
            this.attackTimer -= dt;
            this.attackArm.visible = true;
            this.slashEffect.visible = true;

            // Animate slash
            const progress = 1 - (this.attackTimer / this.attackDuration);
            this.slashEffect.rotation.z = progress * Math.PI * 0.5;
            this.slashEffect.material.opacity = 0.7 * (1 - progress);
            this.slashEffect.scale.set(1 + progress * 0.5, 1 + progress * 0.5, 1);

            if (this.attackTimer <= 0) {
                this.attacking = false;
                this.attackArm.visible = false;
                this.slashEffect.visible = false;
            }
        }
    }

    _updateInvincibility(dt) {
        if (this.invincible) {
            this.invincibleTimer -= dt;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
    }

    takeDamage(amount = 1) {
        if (this.invincible) return;
        this.health -= amount;
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;

        // Knockback
        this.vy = 6;
        this.vx = this.facingRight ? -5 : 5;
    }

    getAttackHitbox() {
        if (!this.attacking) return null;
        const dir = this.facingRight ? 1 : -1;
        return {
            x: this.x + dir * 0.8,
            y: this.y,
            width: 1.2,
            height: 1.0
        };
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }

    reset() {
        this.x = 2;
        this.y = 2;
        this.vx = 0;
        this.vy = 0;
        this.health = this.maxHealth;
        this.invincible = false;
        this.attacking = false;
        this.attackTimer = 0;
        this.attackCooldown = 0;
        this.grounded = false;
        this.state = 'idle';
        this.facingRight = true;
        this.group.scale.x = 1;
        this.group.visible = true;
    }

    destroy() {
        this.scene.remove(this.group);
    }
}
