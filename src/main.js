import * as THREE from 'three';
import { PhysicsWorld } from './physics/PhysicsWorld.js';
import { DriveSystem } from './physics/DriveSystem.js';
import { InputManager } from './input/InputManager.js';
import { AssetLoader, MODEL_URLS } from './game/AssetLoader.js';
import { GameManager } from './game/GameManager.js';
import { CameraSystem } from './game/CameraSystem.js';
import { TuningPanel } from './ui/TuningPanel.js';
import { ControllerUI } from './ui/ControllerUI.js';
import { PolygonSpawnHelper } from './game/PolygonSpawnHelper.js';
import { PreloaderUI } from './ui/PreloaderUI.js';

async function init() {
    // 1. Setup Three.js
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202020);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // 2. Setup Physics
    const physics = new PhysicsWorld();

    // 3. Setup Input
    const input = new InputManager();

    // 4. Load Assets
    const loader = new AssetLoader(scene);
    await loader.load();

    // 5. Setup Drive System
    const drive = new DriveSystem(null);

    // 6. Setup Game Manager
    const game = new GameManager(scene, physics, loader, input, drive);

    // 7. Setup Camera
    const camSystem = new CameraSystem(camera, renderer.domElement);

    // 8. UI
    const ui = new TuningPanel(drive, physics, loader, game);

    // 9. Controller Selection UI
    const controllerUI = new ControllerUI(input);

    // 10. Polygon Helper
    const polyHelper = new PolygonSpawnHelper(scene, game);

    // UI Buttons for Polygon
    const saveButton = document.getElementById('btn-save-polygon');

    document.getElementById('btn-draw-spawn').addEventListener('click', () => {
        camSystem.setTopView();
        polyHelper.startPlacing('spawn');
        saveButton.style.display = 'inline-block';
        console.log("Started drawing Spawn Zone. Click points, then 'Save'.");
    });

    document.getElementById('btn-draw-shoot').addEventListener('click', () => {
        camSystem.setTopView();
        polyHelper.startPlacing('shoot');
        saveButton.style.display = 'inline-block';
        console.log("Started drawing Shoot Zone. Click points, then 'Save'.");
    });

    document.getElementById('btn-save-polygon').addEventListener('click', () => {
        if (polyHelper.isPlacingPoints) {
            polyHelper.stopPlacing();
            saveButton.style.display = 'none';

            // Save to localStorage
            if (polyHelper.mode === 'spawn') {
                // Copy spawnPolygon to polygonPoints (used for spawning and walls)
                game.polygonPoints = [...game.spawnPolygon];

                const data = { points: game.polygonPoints };
                localStorage.setItem('driveSimPolygon', JSON.stringify(data));

                // Update walls
                game.rebuildAllWalls();

                console.log(`Saved Spawn Zone with ${game.polygonPoints.length} points`);
            } else if (polyHelper.mode === 'shoot') {
                // Add current shoot polygon to the array (multiple zones)
                if (polyHelper.currentShootPolygon.length >= 3) {
                    game.shootPolygons.push([...polyHelper.currentShootPolygon]);

                    // Make the temp line permanent
                    if (polyHelper.tempShootLine) {
                        game.shootPolygonLines.push(polyHelper.tempShootLine);
                        polyHelper.tempShootLine = null;
                    }

                    const data = { polygons: game.shootPolygons };
                    localStorage.setItem('driveSimShootPolygon', JSON.stringify(data));
                    console.log(`Saved Shoot Zone #${game.shootPolygons.length}. Total: ${game.shootPolygons.length} zones`);
                }
            }
        }
    });

    document.getElementById('btn-clear-zones').addEventListener('click', () => {
        if (confirm('Are you sure you want to clear ALL zones?')) {
            localStorage.removeItem('driveSimPolygon');
            localStorage.removeItem('driveSimShootPolygon');
            game.polygonPoints = [];
            game.shootPolygons = [];
            game.clearPolygonVisuals();
            game.rebuildAllWalls();
            alert('Zones cleared.');
        }
    });

    document.getElementById('btn-export-zones').addEventListener('click', () => {
        const spawn = localStorage.getItem('driveSimPolygon');
        const shoot = localStorage.getItem('driveSimShootPolygon');

        const data = {
            spawn: spawn ? JSON.parse(spawn) : null,
            shoot: shoot ? JSON.parse(shoot) : null
        };

        const json = JSON.stringify(data, null, 2);
        console.log("ZONE DATA:", json);
        alert("Zone Data logged to Console (F12). Please copy it and send it to the developer to make it permanent!");
    });

    document.getElementById('btn-toggle-zones').addEventListener('click', () => {
        polyHelper.toggleVisibility();
    });

    // Start Match Button
    document.getElementById('btn-start-match').addEventListener('click', () => {
        game.startMatch();
    });

    // Restart Button (in modal)
    document.getElementById('btn-restart').addEventListener('click', () => {
        game.startMatch();
    });

    // Loop
    const clock = new THREE.Clock();

    // FPS Counter
    let frameCount = 0;
    let lastTime = performance.now();
    let fps = 60;

    function animate() {
        requestAnimationFrame(animate);

        const dt = clock.getDelta();

        // Calculate FPS
        frameCount++;
        const currentTime = performance.now();
        if (currentTime - lastTime >= 1000) {
            fps = frameCount;
            frameCount = 0;
            lastTime = currentTime;
            console.log(`FPS: ${fps}`);
        }

        input.update();

        // Physics Step
        physics.step(dt);

        // Drive Physics
        const driveInput = input.getDriveInput();
        if (drive.body) {
            if (driveInput.fieldOriented) {
                const q = drive.body.quaternion;
                const euler = new THREE.Euler().setFromQuaternion(q);
                drive.driveFieldCentric(driveInput.y, driveInput.x, driveInput.rot, euler.y, dt);
            } else {
                drive.update(driveInput.y, driveInput.x, driveInput.rot, dt);
            }
        }

        game.update(dt);
        camSystem.update();

        renderer.render(scene, camera);
    }

    animate();

    // Raycasting for click-to-place polygon points
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    renderer.domElement.addEventListener('click', (event) => {
        // Only work if placing points
        if (!polyHelper.isPlacingPoints) return;

        // Calculate mouse position in normalized device coordinates
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        // Raycast to find intersection with ground plane
        raycaster.setFromCamera(mouse, camera);

        // Create a ground plane at Y = -0.29 (just above floor)
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.29);
        const intersectPoint = new THREE.Vector3();
        raycaster.ray.intersectPlane(groundPlane, intersectPoint);

        if (intersectPoint) {
            polyHelper.handleClick(intersectPoint.x, intersectPoint.z);
        }
    });

    // Keyboard: V to toggle camera view
    window.addEventListener('keydown', (e) => {
        if (e.key === 'v' || e.key === 'V') {
            camSystem.toggleView();
        }
    });

    // Resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// 11. Initialize Preloader
const preloader = new PreloaderUI(MODEL_URLS, () => {
    init();
});
preloader.init();
