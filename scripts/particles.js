// ============================================================
// Particles Module — Attack, Death, Portal effects
// ============================================================
import * as THREE from 'three';

class ParticleEmitter {
    constructor(scene, maxParticles = 200) {
        this.scene = scene;
        this.maxParticles = maxParticles;
        this.particles = [];

        // Shared geometry
        const positions = new Float32Array(maxParticles * 3);
        const colors = new Float32Array(maxParticles * 3);
        const sizes = new Float32Array(maxParticles);

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const vertexShader = `
            attribute float size;
            varying vec3 vColor;
            void main() {
                vColor = color;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        const fragmentShader = `
            varying vec3 vColor;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = 1.0 - smoothstep(0.2, 0.5, d);
                gl_FragColor = vec4(vColor, alpha);
            }
        `;

        this.material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.points = new THREE.Points(this.geometry, this.material);
        this.scene.add(this.points);
    }

    emit(x, y, count, options = {}) {
        const {
            color = new THREE.Color(0x00f0ff),
            speed = 3,
            lifetime = 0.8,
            size = 4,
            spread = Math.PI * 2,
            angle = 0,
            gravity = -5,
            colorEnd = null
        } = options;

        for (let i = 0; i < count; i++) {
            if (this.particles.length >= this.maxParticles) break;

            const a = angle + (Math.random() - 0.5) * spread;
            const spd = speed * (0.5 + Math.random() * 0.5);

            this.particles.push({
                x, y, z: 0.2,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                life: lifetime * (0.7 + Math.random() * 0.3),
                maxLife: lifetime,
                size: size * (0.5 + Math.random() * 0.5),
                color: color.clone(),
                colorEnd: colorEnd ? colorEnd.clone() : null,
                gravity
            });
        }
    }

    update(dt) {
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        // Update buffers
        const positions = this.geometry.attributes.position.array;
        const colors = this.geometry.attributes.color.array;
        const sizes = this.geometry.attributes.size.array;

        for (let i = 0; i < this.maxParticles; i++) {
            if (i < this.particles.length) {
                const p = this.particles[i];
                const t = 1 - (p.life / p.maxLife);

                positions[i * 3] = p.x;
                positions[i * 3 + 1] = p.y;
                positions[i * 3 + 2] = p.z;

                if (p.colorEnd) {
                    const c = p.color.clone().lerp(p.colorEnd, t);
                    colors[i * 3] = c.r;
                    colors[i * 3 + 1] = c.g;
                    colors[i * 3 + 2] = c.b;
                } else {
                    colors[i * 3] = p.color.r * (1 - t * 0.5);
                    colors[i * 3 + 1] = p.color.g * (1 - t * 0.5);
                    colors[i * 3 + 2] = p.color.b * (1 - t * 0.5);
                }

                sizes[i] = p.size * (1 - t * 0.7);
            } else {
                positions[i * 3] = 0;
                positions[i * 3 + 1] = 0;
                positions[i * 3 + 2] = -100;
                sizes[i] = 0;
            }
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.color.needsUpdate = true;
        this.geometry.attributes.size.needsUpdate = true;
    }

    destroy() {
        this.scene.remove(this.points);
        this.geometry.dispose();
        this.material.dispose();
    }
}

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.emitter = new ParticleEmitter(scene, 500);
    }

    emitAttack(x, y, facingRight) {
        const dir = facingRight ? 0 : Math.PI;
        this.emitter.emit(x, y, 15, {
            color: new THREE.Color(0x00f0ff),
            colorEnd: new THREE.Color(0xff00e5),
            speed: 6,
            lifetime: 0.4,
            size: 5,
            spread: Math.PI * 0.4,
            angle: dir,
            gravity: 0
        });
    }

    emitEnemyDeath(x, y) {
        this.emitter.emit(x, y, 30, {
            color: new THREE.Color(0xff1744),
            colorEnd: new THREE.Color(0xff6d00),
            speed: 5,
            lifetime: 0.8,
            size: 6,
            spread: Math.PI * 2,
            gravity: -3
        });
    }

    emitEnemyHit(x, y) {
        this.emitter.emit(x, y, 8, {
            color: new THREE.Color(0xff6d00),
            speed: 3,
            lifetime: 0.3,
            size: 4,
            spread: Math.PI * 2,
            gravity: 0
        });
    }

    emitPortal(x, y, time) {
        // Orbiting particles
        for (let i = 0; i < 2; i++) {
            const angle = time * 2 + i * Math.PI;
            const px = x + Math.cos(angle) * 1.5;
            const py = y + Math.sin(angle) * 1.5;
            this.emitter.emit(px, py, 1, {
                color: new THREE.Color(0x39ff14),
                speed: 0.5,
                lifetime: 0.5,
                size: 4,
                spread: Math.PI * 2,
                gravity: 0
            });
        }
    }

    emitPlayerHit(x, y) {
        this.emitter.emit(x, y, 12, {
            color: new THREE.Color(0xff1744),
            speed: 4,
            lifetime: 0.5,
            size: 5,
            spread: Math.PI * 2,
            gravity: -2
        });
    }

    emitLevelComplete(x, y) {
        this.emitter.emit(x, y, 50, {
            color: new THREE.Color(0x39ff14),
            colorEnd: new THREE.Color(0x00f0ff),
            speed: 8,
            lifetime: 1.5,
            size: 7,
            spread: Math.PI * 2,
            gravity: -1
        });
    }

    update(dt) {
        this.emitter.update(dt);
    }

    destroy() {
        this.emitter.destroy();
    }
}
