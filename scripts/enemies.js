// ============================================================
// Enemies Module — Patrol AI, Damage, Death
// ============================================================
import * as THREE from 'three';

class Enemy {
    constructor(scene, x, y, patrolLeft, patrolRight) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.startX = x;
        this.patrolLeft = patrolLeft;
        this.patrolRight = patrolRight;
        this.width = 0.7;
        this.height = 0.9;
        this.speed = 2.5;
        this.direction = 1;
        this.health = 2;
        this.alive = true;
        this.hitFlashTimer = 0;
        this.animTime = 0;

        this._buildMesh();
    }

    _buildMesh() {
        this.group = new THREE.Group();

        // Body
        const bodyGeo = new THREE.BoxGeometry(0.6, 0.7, 0.3);
        const bodyMat = new THREE.MeshBasicMaterial({ color: 0x2a0a0a });
        this.body = new THREE.Mesh(bodyGeo, bodyMat);
        this.group.add(this.body);

        // Body outline
        const outlineGeo = new THREE.EdgesGeometry(bodyGeo);
        const outlineMat = new THREE.LineBasicMaterial({ color: 0xff1744 });
        this.outline = new THREE.LineSegments(outlineGeo, outlineMat);
        this.group.add(this.outline);

        // Eyes (two glowing dots)
        const eyeGeo = new THREE.CircleGeometry(0.08, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });

        this.leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        this.leftEye.position.set(-0.12, 0.15, 0.16);
        this.group.add(this.leftEye);

        this.rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        this.rightEye.position.set(0.12, 0.15, 0.16);
        this.group.add(this.rightEye);

        // Legs
        const legGeo = new THREE.BoxGeometry(0.15, 0.3, 0.15);
        const legMat = new THREE.MeshBasicMaterial({ color: 0x1a0505 });

        this.leftLeg = new THREE.Mesh(legGeo, legMat);
        this.leftLeg.position.set(-0.15, -0.5, 0);
        this.group.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, legMat);
        this.rightLeg.position.set(0.15, -0.5, 0);
        this.group.add(this.rightLeg);

        // Antenna
        const antGeo = new THREE.PlaneGeometry(0.04, 0.3);
        const antMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
        this.antenna = new THREE.Mesh(antGeo, antMat);
        this.antenna.position.set(0, 0.5, 0);
        this.group.add(this.antenna);

        // Antenna tip glow
        const tipGeo = new THREE.CircleGeometry(0.06, 8);
        const tipMat = new THREE.MeshBasicMaterial({
            color: 0xff1744,
            transparent: true,
            opacity: 0.8
        });
        this.antennaTip = new THREE.Mesh(tipGeo, tipMat);
        this.antennaTip.position.set(0, 0.65, 0.01);
        this.group.add(this.antennaTip);

        this.group.position.set(this.x, this.y, 0);
        this.scene.add(this.group);
    }

    update(dt) {
        if (!this.alive) return;

        this.animTime += dt;

        // Patrol movement
        this.x += this.speed * this.direction * dt;
        if (this.x >= this.patrolRight) {
            this.x = this.patrolRight;
            this.direction = -1;
        }
        if (this.x <= this.patrolLeft) {
            this.x = this.patrolLeft;
            this.direction = 1;
        }

        this.group.scale.x = this.direction;
        this.group.position.set(this.x, this.y, 0);

        // Leg animation
        const legSwing = Math.sin(this.animTime * 8) * 0.25;
        this.leftLeg.rotation.z = legSwing;
        this.rightLeg.rotation.z = -legSwing;

        // Antenna bob
        this.antenna.rotation.z = Math.sin(this.animTime * 4) * 0.15;
        this.antennaTip.position.x = Math.sin(this.animTime * 4) * 0.05;

        // Hit flash
        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer -= dt;
            this.body.material.color.setHex(0xffffff);
            this.outline.material.color.setHex(0xffffff);
        } else {
            this.body.material.color.setHex(0x2a0a0a);
            this.outline.material.color.setHex(0xff1744);
        }
    }

    takeDamage() {
        this.health -= 1;
        this.hitFlashTimer = 0.15;
        if (this.health <= 0) {
            this.alive = false;
            this.scene.remove(this.group);
        }
    }

    getBounds() {
        return {
            x: this.x,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

export class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this._spawnEnemies();
    }

    _spawnEnemies() {
        const spawns = [
            // Ground patrol enemies
            { x: 10, y: 0.2, left: 7, right: 13 },
            { x: 22, y: 0.2, left: 19, right: 25 },
            { x: 35, y: 0.2, left: 31, right: 39 },
            { x: 48, y: 0.2, left: 44, right: 52 },
            { x: 60, y: 0.2, left: 56, right: 64 },
            { x: 77, y: 0.2, left: 73, right: 81 },
            { x: 92, y: 0.2, left: 88, right: 96 },
            { x: 102, y: 0.2, left: 98, right: 106 },

            // Platform enemies
            { x: 14, y: 3.7, left: 13, right: 15.5 },
            { x: 40, y: 7.2, left: 39, right: 41.5 },
            { x: 68, y: 6.2, left: 67, right: 69.5 },
            { x: 84, y: 4.7, left: 83, right: 85 },
            { x: 110, y: 2.2, left: 107, right: 113 },
        ];

        for (const s of spawns) {
            this.enemies.push(new Enemy(this.scene, s.x, s.y, s.left, s.right));
        }
    }

    update(dt) {
        for (const enemy of this.enemies) {
            enemy.update(dt);
        }
    }

    checkPlayerCollision(playerBounds) {
        for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            const eb = enemy.getBounds();
            if (this._overlap(playerBounds, eb)) {
                return true;
            }
        }
        return false;
    }

    checkAttackHits(attackHitbox) {
        const hits = [];
        if (!attackHitbox) return hits;

        for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            const eb = enemy.getBounds();
            if (this._overlap(attackHitbox, eb)) {
                enemy.takeDamage();
                hits.push({
                    x: enemy.x,
                    y: enemy.y,
                    killed: !enemy.alive
                });
            }
        }
        return hits;
    }

    _overlap(a, b) {
        return Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
               Math.abs(a.y - b.y) < (a.height + b.height) / 2;
    }

    getAliveCount() {
        return this.enemies.filter(e => e.alive).length;
    }

    reset() {
        for (const e of this.enemies) {
            if (e.group.parent) this.scene.remove(e.group);
        }
        this.enemies = [];
        this._spawnEnemies();
    }

    destroy() {
        for (const e of this.enemies) {
            if (e.group.parent) this.scene.remove(e.group);
        }
        this.enemies = [];
    }
}
