// ============================================================
// Level Module — Platforms, Obstacles, Portal, Background
// ============================================================
import * as THREE from 'three';

export class Level {
    constructor(scene) {
        this.scene = scene;
        this.platforms = [];
        this.obstacles = [];
        this.portalPosition = { x: 115, y: 3 };

        this._buildBackground();
        this._buildPlatforms();
        this._buildObstacles();
        this._buildPortal();
        this._buildDecorations();
    }

    _buildBackground() {
        // Gradient background plane
        const bgGeo = new THREE.PlaneGeometry(200, 50);
        const bgMat = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    vec3 col1 = vec3(0.02, 0.02, 0.06);
                    vec3 col2 = vec3(0.05, 0.0, 0.12);
                    vec3 col = mix(col1, col2, vUv.y);
                    
                    // Subtle grid lines
                    float gridX = step(0.98, fract(vUv.x * 40.0));
                    float gridY = step(0.98, fract(vUv.y * 20.0));
                    col += vec3(0.0, 0.05, 0.08) * (gridX + gridY) * 0.3;
                    
                    gl_FragColor = vec4(col, 1.0);
                }
            `,
            depthWrite: false
        });
        this.bgMesh = new THREE.Mesh(bgGeo, bgMat);
        this.bgMesh.position.set(60, 10, -5);
        this.scene.add(this.bgMesh);

        // City skyline silhouettes in the background
        this._buildSkyline();
    }

    _buildSkyline() {
        const skylineGroup = new THREE.Group();
        const buildingColor = 0x0a0a1a;
        const windowColor = 0x00f0ff;

        const buildingData = [
            { x: 5, w: 3, h: 12 }, { x: 10, w: 2, h: 18 },
            { x: 14, w: 4, h: 10 }, { x: 20, w: 2.5, h: 22 },
            { x: 25, w: 3, h: 14 }, { x: 30, w: 2, h: 20 },
            { x: 35, w: 4, h: 16 }, { x: 42, w: 3, h: 24 },
            { x: 48, w: 2, h: 12 }, { x: 53, w: 3.5, h: 19 },
            { x: 58, w: 2, h: 15 }, { x: 63, w: 4, h: 21 },
            { x: 70, w: 2.5, h: 17 }, { x: 76, w: 3, h: 13 },
            { x: 82, w: 2, h: 25 }, { x: 88, w: 3.5, h: 11 },
            { x: 94, w: 2, h: 20 }, { x: 100, w: 4, h: 16 },
            { x: 106, w: 2.5, h: 23 }, { x: 112, w: 3, h: 14 },
        ];

        for (const b of buildingData) {
            const geo = new THREE.BoxGeometry(b.w, b.h, 0.1);
            const mat = new THREE.MeshBasicMaterial({ color: buildingColor });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(b.x, b.h / 2 - 2, -3);
            skylineGroup.add(mesh);

            // Add some glowing windows
            const windowCount = Math.floor(b.h / 2) * 2;
            for (let i = 0; i < windowCount; i++) {
                if (Math.random() > 0.4) continue;
                const wx = b.x + (Math.random() - 0.5) * (b.w * 0.6);
                const wy = (Math.random() * b.h * 0.8) - 2 + b.h * 0.1;
                const wGeo = new THREE.PlaneGeometry(0.15, 0.15);
                const brightness = 0.3 + Math.random() * 0.7;
                const wMat = new THREE.MeshBasicMaterial({
                    color: new THREE.Color(0, brightness * 0.94, brightness),
                    transparent: true,
                    opacity: 0.5 + Math.random() * 0.5
                });
                const wMesh = new THREE.Mesh(wGeo, wMat);
                wMesh.position.set(wx, wy, -2.9);
                skylineGroup.add(wMesh);
            }
        }

        this.scene.add(skylineGroup);
    }

    _buildPlatforms() {
        // Ground platform
        this._addPlatform(60, -1.5, 130, 1.5, 0x1a0a2e, 0xff00e5);

        // Platformer sections - hand-crafted level design
        const layouts = [
            // Section 1: Easy intro
            { x: 8, y: 1.5, w: 4, h: 0.4 },
            { x: 14, y: 3, w: 3, h: 0.4 },
            { x: 20, y: 2, w: 5, h: 0.4 },
            { x: 26, y: 4, w: 3, h: 0.4 },

            // Section 2: Ascending platforms
            { x: 32, y: 2.5, w: 3, h: 0.4 },
            { x: 36, y: 4.5, w: 2.5, h: 0.4 },
            { x: 40, y: 6.5, w: 3, h: 0.4 },
            { x: 44, y: 4, w: 4, h: 0.4 },

            // Section 3: Gap jumps
            { x: 50, y: 2, w: 2.5, h: 0.4 },
            { x: 55, y: 3.5, w: 2, h: 0.4 },
            { x: 59, y: 2, w: 3, h: 0.4 },

            // Section 4: Vertical challenge
            { x: 65, y: 3, w: 2, h: 0.4 },
            { x: 68, y: 5.5, w: 2.5, h: 0.4 },
            { x: 72, y: 3.5, w: 3, h: 0.4 },

            // Section 5: Final gauntlet
            { x: 78, y: 2, w: 4, h: 0.4 },
            { x: 84, y: 4, w: 2, h: 0.4 },
            { x: 88, y: 2.5, w: 3, h: 0.4 },
            { x: 93, y: 5, w: 2.5, h: 0.4 },
            { x: 98, y: 3, w: 3, h: 0.4 },
            { x: 103, y: 2, w: 4, h: 0.4 },

            // Final platform before portal
            { x: 110, y: 1.5, w: 6, h: 0.4 },
        ];

        const colors = [0x00f0ff, 0xff00e5, 0xf5ff00, 0x39ff14];
        layouts.forEach((p, i) => {
            this._addPlatform(p.x, p.y, p.w, p.h, 0x1a1a2e, colors[i % colors.length]);
        });
    }

    _addPlatform(x, y, w, h, fillColor, edgeColor) {
        const geo = new THREE.BoxGeometry(w, h, 0.5);
        const mat = new THREE.MeshBasicMaterial({ color: fillColor });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, 0);
        this.scene.add(mesh);

        // Neon edge glow
        const edgeGeo = new THREE.EdgesGeometry(geo);
        const edgeMat = new THREE.LineBasicMaterial({ color: edgeColor });
        const edges = new THREE.LineSegments(edgeGeo, edgeMat);
        edges.position.copy(mesh.position);
        this.scene.add(edges);

        // Top surface glow line
        const topLineGeo = new THREE.PlaneGeometry(w, 0.06);
        const topLineMat = new THREE.MeshBasicMaterial({
            color: edgeColor,
            transparent: true,
            opacity: 0.6
        });
        const topLine = new THREE.Mesh(topLineGeo, topLineMat);
        topLine.position.set(x, y + h / 2 + 0.03, 0.3);
        this.scene.add(topLine);

        this.platforms.push({ x, y, width: w, height: h, mesh });
    }

    _buildObstacles() {
        // Spike traps on ground
        const spikePositions = [12, 24, 38, 52, 62, 75, 86, 95, 105];
        for (const sx of spikePositions) {
            this._addSpike(sx, -0.5);
        }

        // Laser barriers
        const laserPositions = [
            { x: 18, y: 1.5, h: 3 },
            { x: 46, y: 0.5, h: 4 },
            { x: 70, y: 1, h: 3.5 },
            { x: 90, y: 0.5, h: 3.5 },
        ];
        for (const l of laserPositions) {
            this._addLaser(l.x, l.y, l.h);
        }
    }

    _addSpike(x, y) {
        const shape = new THREE.Shape();
        shape.moveTo(-0.3, 0);
        shape.lineTo(0, 0.5);
        shape.lineTo(0.3, 0);
        shape.closePath();

        const geo = new THREE.ShapeGeometry(shape);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xff1744,
            transparent: true,
            opacity: 0.9
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, 0.1);
        this.scene.add(mesh);

        // Spike glow
        const glowGeo = new THREE.ShapeGeometry(shape);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xff1744,
            transparent: true,
            opacity: 0.3
        });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        glowMesh.position.set(x, y, 0.05);
        glowMesh.scale.set(1.3, 1.3, 1);
        this.scene.add(glowMesh);

        // Add second spike
        const mesh2 = mesh.clone();
        mesh2.position.x = x + 0.5;
        this.scene.add(mesh2);

        this.obstacles.push({
            type: 'spike',
            x: x + 0.25,
            y: y + 0.2,
            width: 1.0,
            height: 0.5
        });
    }

    _addLaser(x, baseY, height) {
        // Laser beam
        const beamGeo = new THREE.PlaneGeometry(0.08, height);
        const beamMat = new THREE.MeshBasicMaterial({
            color: 0xff1744,
            transparent: true,
            opacity: 0.9
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(x, baseY + height / 2, 0.1);
        this.scene.add(beam);

        // Laser glow
        const glowGeo = new THREE.PlaneGeometry(0.25, height);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xff1744,
            transparent: true,
            opacity: 0.2
        });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.set(x, baseY + height / 2, 0.05);
        this.scene.add(glow);

        // Emitters (top and bottom)
        const emitterGeo = new THREE.BoxGeometry(0.3, 0.15, 0.2);
        const emitterMat = new THREE.MeshBasicMaterial({ color: 0x330a0a });
        const topEmitter = new THREE.Mesh(emitterGeo, emitterMat);
        topEmitter.position.set(x, baseY + height, 0.1);
        this.scene.add(topEmitter);

        const bottomEmitter = new THREE.Mesh(emitterGeo, emitterMat);
        bottomEmitter.position.set(x, baseY, 0.1);
        this.scene.add(bottomEmitter);

        this.obstacles.push({
            type: 'laser',
            x: x,
            y: baseY + height / 2,
            width: 0.3,
            height: height,
            beam,
            glow
        });
    }

    _buildPortal() {
        this.portalGroup = new THREE.Group();

        // Outer ring
        const ringGeo = new THREE.RingGeometry(1.2, 1.5, 32);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x39ff14,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        this.portalRing = new THREE.Mesh(ringGeo, ringMat);
        this.portalGroup.add(this.portalRing);

        // Inner glow
        const innerGeo = new THREE.CircleGeometry(1.2, 32);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0x39ff14,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide
        });
        const inner = new THREE.Mesh(innerGeo, innerMat);
        this.portalGroup.add(inner);

        // Second ring
        const ring2Geo = new THREE.RingGeometry(0.8, 1.0, 6);
        const ring2Mat = new THREE.MeshBasicMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        this.portalRing2 = new THREE.Mesh(ring2Geo, ring2Mat);
        this.portalGroup.add(this.portalRing2);

        this.portalGroup.position.set(this.portalPosition.x, this.portalPosition.y, 0.1);
        this.scene.add(this.portalGroup);
    }

    _buildDecorations() {
        // Floating neon bars for atmosphere
        const barPositions = [
            { x: 7, y: 8, w: 1.5, color: 0x00f0ff },
            { x: 22, y: 9, w: 2, color: 0xff00e5 },
            { x: 38, y: 7, w: 1, color: 0xf5ff00 },
            { x: 55, y: 10, w: 1.8, color: 0x39ff14 },
            { x: 72, y: 8.5, w: 1.2, color: 0x00f0ff },
            { x: 90, y: 9, w: 2, color: 0xff00e5 },
            { x: 108, y: 7.5, w: 1.5, color: 0xf5ff00 },
        ];

        for (const bar of barPositions) {
            const geo = new THREE.PlaneGeometry(bar.w, 0.05);
            const mat = new THREE.MeshBasicMaterial({
                color: bar.color,
                transparent: true,
                opacity: 0.5
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(bar.x, bar.y, -1);
            this.scene.add(mesh);
        }
    }

    update(dt, time) {
        // Animate portal
        if (this.portalRing) {
            this.portalRing.rotation.z += dt * 1.5;
            this.portalRing2.rotation.z -= dt * 2.5;
            const pulse = 0.9 + Math.sin(time * 3) * 0.1;
            this.portalGroup.scale.set(pulse, pulse, 1);
        }

        // Animate lasers
        for (const obs of this.obstacles) {
            if (obs.type === 'laser' && obs.beam) {
                const flicker = 0.7 + Math.sin(time * 20) * 0.3;
                obs.beam.material.opacity = flicker;
                obs.glow.material.opacity = flicker * 0.3;
            }
        }
    }

    checkObstacleCollision(playerBounds) {
        for (const obs of this.obstacles) {
            if (this._aabbOverlap(playerBounds, obs)) {
                return true;
            }
        }
        return false;
    }

    checkPortalCollision(playerBounds) {
        const portalBounds = {
            x: this.portalPosition.x,
            y: this.portalPosition.y,
            width: 2,
            height: 2.5
        };
        return this._aabbOverlap(playerBounds, portalBounds);
    }

    _aabbOverlap(a, b) {
        return Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
               Math.abs(a.y - b.y) < (a.height + b.height) / 2;
    }

    getPlatforms() {
        return this.platforms;
    }

    destroy() {
        // Scene cleanup would go here for full reset
    }
}
