import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class GameManager {
    constructor(scene, physicsWorld, assetLoader, inputManager, driveSystem) {
        this.scene = scene;
        this.physicsWorld = physicsWorld;
        this.assets = assetLoader.assets;
        this.input = inputManager;
        this.drive = driveSystem;

        // Hardcoded Zones from User
        const savedSpawn = {
            "points": [
                { "x": -1.3861060256634896, "z": -1.9647115116251657 },
                { "x": 0.8878754387637846, "z": -2.0285898145108194 },
                { "x": 1.2647322826011782, "z": -1.562281750717793 },
                { "x": 1.4435505431323477, "z": -0.3614166375875247 },
                { "x": 1.552134704160823, "z": -0.3103172038197224 },
                { "x": 1.6989943129332625, "z": 1.2545551509798805 },
                { "x": -1.7373070047187071, "z": 1.5739054808985018 },
                { "x": -1.8395601711615837, "z": -0.11230783040378194 },
                { "x": -1.6479421057083967, "z": -0.20173123484250113 },
                { "x": -1.7693412789854248, "z": -1.3706506831768668 }
            ]
        };

        const savedShoot = {
            "polygons": [
                [
                    { "x": -1.4819199851786362, "z": -1.971099334971856 },
                    { "x": 0.8623256911722053, "z": -2.06691687028904 },
                    { "x": 1.1369862147807728, "z": -1.7794653056162821 },
                    { "x": -0.1405225683409292, "z": -0.342254338355885 },
                    { "x": -1.5713372735730264, "z": -1.6708733052596334 }
                ],
                [
                    { "x": -0.4981998962075095, "z": 1.407843790551556 },
                    { "x": -0.0319362185423985, "z": 0.8649425268263555 },
                    { "x": 0.5429106021625478, "z": 1.3631346957795396 }
                ],
                [
                    { "x": -1.5968859305817347, "z": -1.61977134170609 },
                    { "x": -0.0766486366208705, "z": -0.31670462764196705 },
                    { "x": 1.1433739158451395, "z": -1.7858530842267122 },
                    { "x": 0.8495507009114447, "z": -2.0796925678896163 },
                    { "x": -1.3477814898871472, "z": -2.003038474844873 }
                ],
                [
                    { "x": -0.5429102088543636, "z": 1.4014567816397279 },
                    { "x": -0.038323480759869036, "z": 0.8393939575200876 },
                    { "x": 0.5301363630709198, "z": 1.3503606548207092 }
                ],
                [
                    { "x": -1.667149112831447, "z": -1.626159081751151 },
                    { "x": -0.14052267014505251, "z": -0.3805789507016402 },
                    { "x": 1.1369863520694687, "z": -1.7858530842267117 },
                    { "x": 0.8814890165019176, "z": -2.0988561258603298 },
                    { "x": -1.3924946198834036, "z": -2.003038474844873 }
                ],
                [
                    { "x": -0.5429096844443402, "z": 1.452552809748791 },
                    { "x": -0.006387248335728168, "z": 0.8266196636126033 },
                    { "x": 0.5492981836533143, "z": 1.3248125543948774 }
                ]
            ]
        };

        this.polygonPoints = savedSpawn.points;
        this.spawnPolygon = savedSpawn.points;
        this.shootPolygons = savedShoot.polygons;

        this.polygonLines = [];
        this.shootPolygonLines = [];
        this.shootPolygonMarkers = [];
        this.wallBodies = [];
        this.wallMeshes = [];

        this.balls = [];
        this.score = 0;
        this.inventory = 0;
        this.scoredCount = 0;

        // Game State
        this.gameState = 'waiting'; // 'waiting', 'playing', 'finished'
        this.matchTime = 120; // 2 minutes in seconds
        this.timeRemaining = 120;

        // Ball collection system
        this.collectedBalls = []; // Array of {index, guaranteed, available}

        // Cycle tracking
        this.cycleStartTime = 0;
        this.cycleTimes = []; // Array of cycle times in seconds

        // Setup Robot
        this.robotMesh = this.assets.robot.clone();

        // Add Front Indicator (Red Box) - REMOVED
        // const indicatorGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        // const indicatorMat = new THREE.MeshBasicMaterial({ color: assetLoader.robotConfig.frontIndicatorColor });
        // const indicator = new THREE.Mesh(indicatorGeo, indicatorMat);
        // indicator.position.set(
        //     assetLoader.robotConfig.frontIndicatorOffset.x,
        //     assetLoader.robotConfig.frontIndicatorOffset.y,
        //     assetLoader.robotConfig.frontIndicatorOffset.z
        // );
        // this.robotMesh.add(indicator);

        // Create Pivot Group for Centering
        this.robotPivot = new THREE.Group();
        this.scene.add(this.robotPivot);

        // Center the robot mesh
        const box = new THREE.Box3().setFromObject(this.robotMesh);
        const center = box.getCenter(new THREE.Vector3());

        // Offset mesh to center it within the pivot
        this.robotMesh.position.x = -center.x;
        this.robotMesh.position.z = -center.z;
        // Keep Y relative to bottom or center? Let's center Y too for rotation, but might need adjustment for ground.
        // Usually we want pivot at bottom center for a robot.
        // Let's try centering X and Z only first, as Y is handled by physics body position.

        // VISUAL OFFSET: Lower the mesh slightly so it looks like it's on the ground
        // even though the physics body is floating slightly to avoid drift.
        this.robotMesh.position.y = -0.4;

        this.robotPivot.add(this.robotMesh);

        // Green Intake Indicator REMOVED as requested
        // const intakeGeo = new THREE.PlaneGeometry(0.3, 0.1);
        // const intakeMat = new THREE.MeshBasicMaterial({ color: assetLoader.robotConfig.intakeIndicatorColor, side: THREE.DoubleSide });
        // const intakeMesh = new THREE.Mesh(intakeGeo, intakeMat);
        // intakeMesh.position.set(
        //     assetLoader.robotConfig.intakeIndicatorOffset.x,
        //     assetLoader.robotConfig.intakeIndicatorOffset.y,
        //     assetLoader.robotConfig.intakeIndicatorOffset.z
        // );
        // this.robotPivot.add(intakeMesh);

        // Robot Physics Body
        // Apply Scale to Physics Shape
        const s = assetLoader.robotConfig.scale;
        const shape = new CANNON.Box(new CANNON.Vec3(
            0.20955 * s.x,
            0.2286 * s.y,
            0.20955 * s.z
        ));
        this.robotBody = new CANNON.Body({ mass: 100 }); // Mass 100 (Heavy)
        this.robotBody.addShape(shape);

        // Apply configured position
        this.robotBody.position.set(
            assetLoader.robotConfig.position.x,
            assetLoader.robotConfig.position.y,
            assetLoader.robotConfig.position.z
        );

        this.robotBody.velocity.set(0, 0, 0);
        this.robotBody.angularVelocity.set(0, 0, 0);

        // Apply configured rotation
        const q = new CANNON.Quaternion();
        q.setFromEuler(
            assetLoader.robotConfig.rotation.x,
            assetLoader.robotConfig.rotation.y,
            assetLoader.robotConfig.rotation.z
        );
        this.robotBody.quaternion.copy(q);
        this.robotBody.linearDamping = 0.5;
        this.robotBody.angularDamping = 0.5;

        // Lock Y movement and X/Z rotation
        this.robotBody.linearFactor = new CANNON.Vec3(1, 0, 1);
        this.robotBody.angularFactor = new CANNON.Vec3(0, 1, 0);

        // Enable CCD to prevent tunneling through walls at high speed
        this.robotBody.ccdSpeedThreshold = 1;
        this.robotBody.ccdIterations = 10;

        this.physicsWorld.world.addBody(this.robotBody);

        // Link DriveSystem
        this.drive.body = this.robotBody;

        // Collision Event Listener
        this.robotBody.addEventListener('collide', (e) => {
            this.handleCollision(e);
        });

        // Setup Field
        this.scene.add(this.assets.field);

        // Create Walls (Spawn Zone)
        this.rebuildAllWalls();

        // Spawn initial 3 balls for practice
        this.spawnBalls(3);

        // this.createReferenceBox();
    }

    startMatch() {
        this.gameState = 'playing';
        this.score = 0;
        this.inventory = 0;
        this.scoredCount = 0;
        this.timeRemaining = 120; // 2 minutes
        this.collectedBalls = []; // Reset collected balls
        this.cycleTimes = []; // Reset cycles

        // Spawn 3 balls and start cycle timer
        this.spawnBalls(3);
        this.currentCycleStart = Date.now();

        console.log("Match Started! 2 Minutes.");

        // Update UI
        const scoreDisplay = document.getElementById('dashboard-score');
        if (scoreDisplay) scoreDisplay.textContent = `Score: 0`;

        const invDisplay = document.getElementById('dashboard-inv');
        if (invDisplay) invDisplay.textContent = `0/3`;

        const ballsDisplay = document.getElementById('dashboard-balls');
        if (ballsDisplay) ballsDisplay.innerHTML = '';

        // Hide Game Over modal if open
        const modal = document.getElementById('game-over-modal');
        if (modal) modal.style.display = 'none';

        // Hide Start Button
        const startBtn = document.getElementById('btn-start-match');
        if (startBtn) startBtn.style.display = 'none';
    }

    endMatch() {
        this.gameState = 'finished';
        console.log("Match Finished!");

        // Save Score
        this.saveScore(this.score);

        // Show Game Over Modal
        const modal = document.getElementById('game-over-modal');
        const finalScore = document.getElementById('final-score');
        const startBtn = document.getElementById('btn-start-match');

        if (finalScore) finalScore.textContent = this.score;
        if (modal) {
            modal.style.display = 'flex';

            // Add Leaderboard to Modal
            let leaderboardDiv = document.getElementById('leaderboard-display');
            if (!leaderboardDiv) {
                leaderboardDiv = document.createElement('div');
                leaderboardDiv.id = 'leaderboard-display';
                leaderboardDiv.style.marginTop = '20px';
                leaderboardDiv.style.textAlign = 'center';
                // Insert before the restart button
                const restartBtn = document.getElementById('btn-restart');
                modal.insertBefore(leaderboardDiv, restartBtn);
            }

            const topScores = this.getLeaderboard();
            let html = '<h3 style="color: #2196F3; margin-bottom: 10px;">LEADERBOARD</h3>';
            topScores.forEach((s, i) => {
                html += `<div style="font-size: 18px; margin: 5px 0;">${i + 1}. ${s.date} - <span style="color: #FFC107; font-weight: bold;">${s.score}</span></div>`;
            });
            leaderboardDiv.innerHTML = html;
        }

        if (startBtn) startBtn.style.display = 'inline-block'; // Show start button again (behind modal)
    }

    saveScore(score) {
        try {
            const saved = localStorage.getItem('driveSimLeaderboard');
            let scores = saved ? JSON.parse(saved) : [];

            const date = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            scores.push({ score: score, date: date, timestamp: Date.now() });

            // Sort descending
            scores.sort((a, b) => b.score - a.score);

            // Keep top 5
            scores = scores.slice(0, 5);

            localStorage.setItem('driveSimLeaderboard', JSON.stringify(scores));
        } catch (e) {
            console.error("Failed to save score:", e);
        }
    }

    getLeaderboard() {
        try {
            const saved = localStorage.getItem('driveSimLeaderboard');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    }

    spawnBalls(count = 3) {
        // Clear existing artifacts
        this.balls.forEach(ball => {
            this.scene.remove(ball.mesh);
            this.physicsWorld.world.removeBody(ball.body);
        });
        this.balls = [];

        // Only spawn if playing
        if (this.gameState !== 'playing') return;

        // Use polygon from localStorage if available
        const usePolygon = this.polygonPoints && this.polygonPoints.length >= 3;
        const spawnArea = usePolygon ? this.polygonPoints : [
            { x: -0.5, z: -0.5 },
            { x: 0.5, z: -0.5 },
            { x: 0.5, z: 0.5 },
            { x: -0.5, z: 0.5 }
        ];

        if (usePolygon) {
            console.log(`Spawning ${count} artifacts in Polygon`);
            this.clearPolygonVisuals();
            // Walls are handled in rebuildAllWalls
        } else {
            console.log(`Spawning ${count} artifacts in Default Area`);
        }

        for (let i = 0; i < count; i++) {
            const mesh = this.assets.artifact.clone();
            const point = this.getRandomPointInPolygon(spawnArea);

            // Spawn at Y = -0.4 as requested
            mesh.position.set(point.x, -0.4, point.z);
            this.scene.add(mesh);

            const shape = new CANNON.Sphere(0.075); // Larger radius to prevent phasing
            const body = new CANNON.Body({ mass: 0.1 }); // Mass 0.1 (Light)
            body.addShape(shape);
            body.position.set(point.x, -0.4, point.z);
            body.linearDamping = 0.95; // Higher damping for more stable physics
            body.angularDamping = 0.95;
            body.userData = { type: 'artifact' };
            this.physicsWorld.world.addBody(body);

            this.balls.push({ mesh, body, active: true, type: 'artifact' });
        }
    }

    getRandomPointInPolygon(polygon) {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;

        polygon.forEach(p => {
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minZ = Math.min(minZ, p.z);
            maxZ = Math.max(maxZ, p.z);
        });

        let attempts = 0;
        while (attempts < 1000) {
            const x = minX + Math.random() * (maxX - minX);
            const z = minZ + Math.random() * (maxZ - minZ);

            if (this.isPointInPolygon(x, z, polygon)) {
                return { x, z };
            }
            attempts++;
        }

        return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
    }

    isPointInPolygon(x, z, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, zi = polygon[i].z;
            const xj = polygon[j].x, zj = polygon[j].z;

            const intersect = ((zi > z) !== (zj > z))
                && (x < (xj - xi) * (z - zi) / (zj - zi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    loadPolygonFromStorage() {
        try {
            const saved = localStorage.getItem('driveSimPolygon');
            if (saved) {
                const polygonData = JSON.parse(saved);
                this.polygonPoints = polygonData.points || [];
            }

            const savedShoot = localStorage.getItem('driveSimShootPolygon');
            if (savedShoot) {
                const shootData = JSON.parse(savedShoot);
                this.shootPolygons = shootData.polygons || [];
            }
        } catch (e) {
            console.error('Failed to load polygon from storage:', e);
        }
    }

    getClosestPointOnPolygon(x, z, polygon) {
        let minDistSq = Infinity;
        let closestX = x;
        let closestZ = z;

        for (let i = 0; i < polygon.length; i++) {
            const p1 = polygon[i];
            const p2 = polygon[(i + 1) % polygon.length];

            const point = this.getClosestPointOnSegment(x, z, p1.x, p1.z, p2.x, p2.z);
            const distSq = (x - point.x) ** 2 + (z - point.z) ** 2;

            if (distSq < minDistSq) {
                minDistSq = distSq;
                closestX = point.x;
                closestZ = point.z;
            }
        }

        return { x: closestX, z: closestZ };
    }

    getClosestPointOnSegment(px, pz, x1, z1, x2, z2) {
        const dx = x2 - x1;
        const dz = z2 - z1;
        const lenSq = dx * dx + dz * dz;

        if (lenSq === 0) return { x: x1, z: z1 };

        // Project point onto line, clamped between 0 and 1
        let t = ((px - x1) * dx + (pz - z1) * dz) / lenSq;
        t = Math.max(0, Math.min(1, t));

        return {
            x: x1 + t * dx,
            z: z1 + t * dz
        };
    }

    clearPolygonVisuals() {
        if (this.polygonMarkers) {
            this.polygonMarkers.forEach(marker => {
                this.scene.remove(marker);
            });
            this.polygonMarkers = [];
        }

        if (this.polygonLines) {
            this.scene.remove(this.polygonLines);
            this.polygonLines = null;
        }
    }

    rebuildAllWalls() {
        // Clear existing walls
        this.wallBodies.forEach(body => {
            this.physicsWorld.world.removeBody(body);
        });
        this.wallBodies = [];

        // Clear existing wall meshes
        this.wallMeshes.forEach(mesh => {
            this.scene.remove(mesh);
        });
        this.wallMeshes = [];

        // Create Spawn Zone Walls
        if (this.polygonPoints && this.polygonPoints.length >= 3) {
            // Scale polygon by 1.0 (Original size)
            const scaledPolygon = this.scalePolygon(this.polygonPoints, 1.0);
            this.createPolygonWalls(scaledPolygon);
        }

        console.log(`Rebuilt walls. Total wall bodies: ${this.wallBodies.length}`);
    }

    scalePolygon(points, scale) {
        // Calculate Centroid
        let cx = 0, cz = 0;
        points.forEach(p => { cx += p.x; cz += p.z; });
        cx /= points.length;
        cz /= points.length;

        return points.map(p => {
            return {
                x: cx + (p.x - cx) * scale,
                z: cz + (p.z - cz) * scale
            };
        });
    }

    createPolygonWalls(polygon) {
        if (polygon.length < 3) return;

        // Create a material for the walls with low restitution (bounce)
        const wallMaterial = new CANNON.Material('wall');
        const wallContactMaterial = new CANNON.ContactMaterial(
            this.physicsWorld.defaultMaterial,
            wallMaterial,
            { friction: 0.0, restitution: 0.0 } // Friction 0 to prevent climbing, no bounce
        );
        this.physicsWorld.world.addContactMaterial(wallContactMaterial);

        // Visual Material (Semi-transparent white/gray)
        const visualMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });

        for (let i = 0; i < polygon.length; i++) {
            const p1 = polygon[i];
            const p2 = polygon[(i + 1) % polygon.length];

            const length = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.z - p1.z, 2));
            const center = {
                x: (p1.x + p2.x) / 2,
                z: (p1.z + p2.z) / 2
            };
            const angle = Math.atan2(p2.z - p1.z, p2.x - p1.x);

            // Infinite Height Physics
            const physHeight = 100;
            // Thinner walls (0.1m) as requested
            const physShape = new CANNON.Box(new CANNON.Vec3(length / 2, physHeight / 2, 0.1));
            const body = new CANNON.Body({ mass: 0, material: wallMaterial }); // Mass 0 = Static
            body.addShape(physShape);
            body.position.set(center.x, physHeight / 2 - 1, center.z); // Center Y so it goes from -1 to +99

            const q = new CANNON.Quaternion();
            q.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -angle);
            body.quaternion.copy(q);

            this.physicsWorld.world.addBody(body);
            this.wallBodies.push(body);

            // Visual Mesh (1m High)
            const visHeight = 1.0;
            const visGeo = new THREE.BoxGeometry(length, visHeight, 0.1); // Match physics thickness
            const mesh = new THREE.Mesh(visGeo, visualMaterial);

            // Position visual mesh
            // Center Y at 0 (so it goes from -0.5 to +0.5). 
            // If ground is -0.45, it sticks out ~0.95m. Perfect.
            mesh.position.set(center.x, 0, center.z);
            mesh.rotation.y = -angle;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.visible = false; // Hide walls as requested

            this.scene.add(mesh);
            this.wallMeshes.push(mesh);
        }

    }

    update(dt) {
        // Sync Robot Pivot
        this.robotPivot.position.copy(this.robotBody.position);
        this.robotPivot.quaternion.copy(this.robotBody.quaternion);

        // Sync Artifacts
        this.balls.forEach(ball => {
            if (ball.active) {
                ball.mesh.position.copy(ball.body.position);
                ball.mesh.quaternion.copy(ball.body.quaternion);
            }
        });

        // GAME LOGIC: Only when playing
        if (this.gameState === 'playing') {
            // Timer Logic
            this.timeRemaining -= dt;
            if (this.timeRemaining <= 0) {
                this.timeRemaining = 0;
                this.endMatch();
            }

            // Proximity-based intake check (backup for collision detection)
            this.checkProximityIntake();

            // Update Cycle Timer Display
            const timerDisplay = document.getElementById('dashboard-timer');
            if (timerDisplay && this.currentCycleStart) {
                const currentCycleTime = (Date.now() - this.currentCycleStart) / 1000;
                timerDisplay.textContent = `${currentCycleTime.toFixed(1)}s`;
            }

            // Update average cycle time display
            const scoreDisplay = document.getElementById('dashboard-score');
            if (scoreDisplay) {
                if (this.cycleTimes.length > 0) {
                    const avgTime = this.cycleTimes.reduce((a, b) => a + b, 0) / this.cycleTimes.length;
                    scoreDisplay.textContent = `Avg: ${avgTime.toFixed(1)}s`;
                } else {
                    scoreDisplay.textContent = `Avg: --`;
                }
            }

            // Shooting Logic - only works when IN ZONE, RT pressed
            // Works in 'playing'
            // DEBOUNCE: Only fire if button wasn't pressed last frame

            // Check if in shooting zone (always, not just when shooting)
            let inZone = false;
            if (this.shootPolygons && this.shootPolygons.length > 0) {
                const robotPos = this.robotBody.position;
                for (const polygon of this.shootPolygons) {
                    if (polygon.length >= 3 && this.isPointInPolygon(robotPos.x, robotPos.z, polygon)) {
                        inZone = true;
                        break;
                    }
                }
            }

            // Update zone display
            const zoneDisplay = document.getElementById('zone-display');
            if (zoneDisplay) {
                zoneDisplay.textContent = `In Zone: ${inZone}`;
                zoneDisplay.style.color = inZone ? '#4CAF50' : '#f44336';
            }

            if (this.input.buttons.shoot && !this.wasShooting && this.inventory > 0 && inZone) {
                let pointsScored = 0;
                let ballsToRemove = 0;

                // Logic:
                // If 1 ball: Scores (100%)
                // If 2 balls: Both Score (100%)
                // If 3 balls: 2 Score (100%), 3rd has 50% chance.
                // If 3rd fails, it stays in inventory.

                if (this.inventory === 3) {
                    // First 2 score
                    pointsScored += 2;
                    ballsToRemove += 2;

                    // 3rd ball check
                    if (Math.random() < 0.5) {
                        // Success
                        pointsScored += 1;
                        ballsToRemove += 1;
                    } else {
                        // Fail - stays in inventory
                        console.log("3rd ball missed!");
                    }
                } else {
                    // 1 or 2 balls - all score
                    pointsScored += this.inventory;
                    ballsToRemove += this.inventory;
                }

                this.score += pointsScored;
                this.scoredCount += pointsScored;
                this.inventory -= ballsToRemove;
                this.collectedBalls = []; // Reset collected info

                // Track cycle time
                if (this.currentCycleStart) {
                    const cycleTime = (Date.now() - this.currentCycleStart) / 1000;
                    this.cycleTimes.push(cycleTime);
                    console.log(`Cycle ${this.cycleTimes.length} completed in ${cycleTime.toFixed(2)}s`);

                    // Calculate average
                    const avgTime = this.cycleTimes.reduce((a, b) => a + b, 0) / this.cycleTimes.length;
                    console.log(`Average cycle time: ${avgTime.toFixed(2)}s`);
                }

                // Respawn 3 balls and restart cycle timer
                this.spawnBalls(3);
                this.currentCycleStart = Date.now();

                // Update UI
                const invDisplay = document.getElementById('dashboard-inv');
                if (invDisplay) invDisplay.textContent = `${this.inventory}/3`;

                const ballsDisplay = document.getElementById('dashboard-balls');
                if (ballsDisplay) ballsDisplay.innerHTML = '';

                const scoreDisplay = document.getElementById('dashboard-score');
                if (scoreDisplay) scoreDisplay.textContent = `Score: ${this.score}`;

                console.log(`Scored ${pointsScored}. Inventory now: ${this.inventory}. New balls spawned!`);
            }

            // Update debounce state
            this.wasShooting = this.input.buttons.shoot;

            // HARD BOUNDARY LOGIC: Constrain robot to scaled polygon
            if (this.polygonPoints && this.polygonPoints.length >= 3) {
                // Use 1.0 scale (original size) as requested
                const scaledPolygon = this.scalePolygon(this.polygonPoints, 1.0);

                const robotPos = this.robotBody.position;
                if (!this.isPointInPolygon(robotPos.x, robotPos.z, scaledPolygon)) {
                    // Robot is outside! 
                    // Instead of clamping to the wall (which puts it inside the physics wall),
                    // we TELEPORT it slightly inward towards the center of the zone.
                    // This "bounces" it back into play and prevents getting stuck in the wall.

                    const clamped = this.getClosestPointOnPolygon(robotPos.x, robotPos.z, scaledPolygon);

                    // Calculate vector from clamped point towards centroid
                    let cx = 0, cz = 0;
                    scaledPolygon.forEach(p => { cx += p.x; cz += p.z; });
                    cx /= scaledPolygon.length;
                    cz /= scaledPolygon.length;

                    const toCenterX = cx - clamped.x;
                    const toCenterZ = cz - clamped.z;
                    const len = Math.sqrt(toCenterX * toCenterX + toCenterZ * toCenterZ);

                    // Move 0.5m inward
                    const pushIn = 0.5;
                    const finalX = clamped.x + (toCenterX / len) * pushIn;
                    const finalZ = clamped.z + (toCenterZ / len) * pushIn;

                    // Apply position
                    this.robotBody.position.x = finalX;
                    this.robotBody.position.z = finalZ;

                    // Kill velocity to stop momentum
                    this.robotBody.velocity.set(0, 0, 0);
                    this.robotBody.angularVelocity.set(0, 0, 0);
                }
            }

        } else {
            // Waiting State UI Updates (Timer shows 2:00 or 0:00)
            const timerDisplay = document.getElementById('dashboard-timer');
            if (timerDisplay) {
                if (this.gameState === 'waiting') {
                    timerDisplay.textContent = "2:00";
                } else {
                    timerDisplay.textContent = "0:00";
                }
            }
        }
    }

    checkProximityIntake() {
        // Max 3 balls
        if (this.inventory >= 3) return;

        // MANUAL INTAKE: Only collect when left trigger is pressed
        if (!this.input.buttons.intake) return;

        const robotPos = this.robotBody.position;
        // FLIPPED INTAKE: Now checks -Z (Back) instead of +Z (Front)
        const robotForward = new THREE.Vector3(0, 0, -1);
        robotForward.applyQuaternion(this.robotPivot.quaternion);

        // Check each active ball
        for (const ball of this.balls) {
            if (!ball.active) continue;

            const ballPos = ball.body.position;
            const toBall = new THREE.Vector3(
                ballPos.x - robotPos.x,
                ballPos.y - robotPos.y,
                ballPos.z - robotPos.z
            );

            const distance = toBall.length();

            // If ball is within 0.4 units (close proximity)
            if (distance < 0.4) {
                // Check if it's in front (wide cone)
                const dot = toBall.normalize().dot(robotForward);

                // 72° cone - very forgiving
                if (dot > 0.3) {
                    this.collectBall(ball);
                    break; // Only collect one per frame
                }
            }
        }
    }

    collectBall(ball) {
        // Removed gameState check so practice works

        // Max 3 balls
        if (this.inventory >= 3) return;

        ball.active = false;
        this.scene.remove(ball.mesh);
        this.physicsWorld.world.removeBody(ball.body);
        this.inventory++;

        // Determine scoring properties based on which ball this is (1st, 2nd, or 3rd)
        let guaranteed = true;
        let available = true;

        if (this.inventory === 3) {
            // 3rd ball: 50% chance of working
            guaranteed = false;
            available = Math.random() < 0.5;
        }
        // 1st and 2nd balls: always guaranteed

        this.collectedBalls.push({
            index: this.inventory,
            guaranteed: guaranteed,
            available: available
        });

        // Update UI
        const invDisplay = document.getElementById('dashboard-inv');
        if (invDisplay) invDisplay.textContent = `${this.inventory}/3`;

        const ballsDisplay = document.getElementById('dashboard-balls');
        if (ballsDisplay) {
            let ballsHTML = '';
            for (let i = 1; i <= this.inventory; i++) {
                const ballInfo = this.collectedBalls.find(b => b.index === i);
                const avail = ballInfo ? ballInfo.available : true;
                const bgColor = avail ? '#4CAF50' : '#ff6b6b';
                const label = i <= 2 ? `B${i}✓` : avail ? `B${i}✓` : `B${i}✗`;
                ballsHTML += `<div style="display: inline-block; padding: 4px 8px; margin: 2px; background: ${bgColor}; border-radius: 3px; font-size: 12px; font-weight: bold;">${label}</div>`;
            }
            ballsDisplay.innerHTML = ballsHTML;
        }

        console.log("Collected! Inventory: " + this.inventory);
    }

    handleCollision(e) {
        // Only allow collection if playing
        if (this.gameState !== 'playing') return;

        // MANUAL INTAKE: Only collect when left trigger is pressed
        if (!this.input.buttons.intake) return;

        const contactBody = e.body;

        // Check if we hit an artifact
        if (contactBody.userData && contactBody.userData.type === 'artifact') {
            // MANUAL INTAKE: Check if it's in front AND left trigger pressed

            // Directional Intake Check - only front (green) side
            const robotPos = this.robotBody.position;
            const artifactPos = contactBody.position;

            // Vector from Robot to Artifact
            const toArtifact = new THREE.Vector3().subVectors(artifactPos, robotPos);

            // Robot Forward Vector (Local -Z = intake side now)
            const robotForward = new THREE.Vector3(0, 0, -1);
            robotForward.applyQuaternion(this.robotPivot.quaternion);

            // Dot product
            const dot = toArtifact.normalize().dot(robotForward);

            // If dot > 0.3 (approx 72 degrees cone - very wide), it's in front
            if (dot > 0.3) {
                const ball = this.balls.find(b => b.body === contactBody);
                if (ball && ball.active) {
                    this.collectBall(ball);
                }
            }
        }
    }

    createReferenceBox() {
        const w = 17 * 0.0254;
        const h = 18 * 0.0254;
        const d = 17 * 0.0254;

        const geometry = new THREE.BoxGeometry(w, h, d);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const box = new THREE.Mesh(geometry, material);
        box.position.set(0.33, -0.3, 1.19);
        box.rotation.z = 0;
        this.scene.add(box);
    }

    updateRobotSize(width, height, depth) {
        this.robotBody.shapes = [];
        this.robotBody.shapeOffsets = [];
        this.robotBody.shapeOrientations = [];

        // Apply Scale to Physics Shape
        const s = this.assets.robotConfig ? this.assets.robotConfig.scale : { x: 1, y: 1, z: 1 };
        // Note: updateRobotSize is called from TuningPanel which passes raw dimensions.
        // We should probably respect the tuning panel dimensions directly if that's the intent,
        // OR apply the scale factor.
        // The previous code was:
        // const shape = new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2));
        // Let's stick to the raw dimensions passed in, as TuningPanel controls the "base" size.

        const shape = new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2));
        this.robotBody.addShape(shape);
        this.robotBody.updateBoundingRadius();

        const originalW = 0.4191;
        const originalH = 0.4572;
        const originalD = 0.4191;

        this.robotMesh.scale.set(
            width / originalW,
            height / originalH,
            depth / originalD
        );

        // Re-center after scale change
        const box = new THREE.Box3().setFromObject(this.robotMesh);
        const center = box.getCenter(new THREE.Vector3());
        this.robotMesh.position.x = -center.x;
        this.robotMesh.position.z = -center.z;
    }
}
