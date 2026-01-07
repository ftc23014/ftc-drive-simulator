import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';

// Hugging Face Dataset URLs - VERIFIED EXACT CASE
export const MODEL_URLS = {
    robot: 'https://huggingface.co/datasets/Abhishek3141/Driver-Sim/resolve/main/DECODE%20Robot.glb?download=true',
    field: 'https://huggingface.co/datasets/Abhishek3141/Driver-Sim/resolve/main/DECODE%20FIeld%20(2).gltf?download=true',
    artifact: 'https://huggingface.co/datasets/Abhishek3141/Driver-Sim/resolve/main/Artifact.gltf?download=true'
};

export class AssetLoader {
    constructor(scene) {
        this.scene = scene;
        this.gltfLoader = new GLTFLoader();
        this.objLoader = new OBJLoader();
        this.mtlLoader = new MTLLoader();
        this.assets = {
            robot: null,
            field: null,
            ballPurple: null,
            ballGreen: null
        };

        // ========================================
        // ROBOT CONFIGURATION - EDIT THESE VALUES
        // ========================================
        this.robotConfig = {
            // Robot file to load (must be in /public folder)
            // Options: 'DECODE Robot.obj' or 'DECODE Robot.gltf'
            robotFile: MODEL_URLS.robot,
            //robotMaterial: 'DECODE Robot.mtl', // Optional, set to null if no MTL file

            // Initial position (x, y, z)
            position: { x: 0.3, y: -0.1, z: 1.2 },

            // Initial rotation in RADIANS (x, y, z)
            // Y rotation controls which side faces forward:
            // Math.PI = Faces Forward (Standard for GLB), 0 = Backwards
            rotation: { x: -0.025, y: Math.PI, z: 0 },

            // Scale (usually keep at 1, 1, 1)
            scale: { x: 1.38, y: 1.38, z: 1.38 },

            // Front indicator color (the red box that shows front)
            frontIndicatorColor: 0xff0000, // Red

            // Intake indicator color (the green plane that shows intake side)
            intakeIndicatorColor: 0x00ff00, // Green

            // Front indicator position relative to robot (local coordinates)
            // Adjust these to move the red box to the actual front of your robot
            frontIndicatorOffset: { x: 0, y: 0.15, z: 0.15 },

            // Intake indicator position relative to robot (local coordinates)
            // Adjust these to position the green plane at your intake location
            intakeIndicatorOffset: { x: 0, y: 0.1, z: -0.21 }
        };
    }

    async load() {
        // Load Robot - supports both OBJ and GLTF
        try {
            const fileName = this.robotConfig.robotFile;

            const urlWithoutQuery = fileName.split('?')[0];

            if (urlWithoutQuery.endsWith('.obj')) {
                // Load OBJ (and optional MTL material)
                if (this.robotConfig.robotMaterial) {
                    console.log(`Loading MTL: /${this.robotConfig.robotMaterial}`);
                    const materials = await this.loadMTL(`/${this.robotConfig.robotMaterial}`);
                    this.objLoader.setMaterials(materials);
                }

                console.log(`Loading OBJ: /${fileName}`);
                this.assets.robot = await this.loadOBJ(`/${fileName}`);

            } else if (urlWithoutQuery.endsWith('.gltf') || urlWithoutQuery.endsWith('.glb')) {
                // Load GLTF/GLB
                console.log(`🚀 Loading Model: ${fileName}`);
                const gltf = await this.loadGLTF(fileName);
                console.log(`✅ Model Load Complete: ${fileName}`);
                this.assets.robot = gltf.scene;
            }

            // Enable shadows
            this.assets.robot.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                }
            });

            console.log('✅ Loaded robot successfully');
            console.log('📐 Robot config - Initial rotation (degrees):', {
                x: this.robotConfig.rotation.x * 180 / Math.PI,
                y: this.robotConfig.rotation.y * 180 / Math.PI,
                z: this.robotConfig.rotation.z * 180 / Math.PI
            });

        } catch (e) {
            console.error("❌ Failed to load robot:", e);
            console.log("Using placeholder robot");
            // Fallback to placeholder
            const geometry = new THREE.BoxGeometry(0.4191, 0.4572, 0.4191);
            const material = new THREE.MeshStandardMaterial({ color: 0xffffff });
            this.assets.robot = new THREE.Mesh(geometry, material);
            this.assets.robot.castShadow = true;
        }

        // Load Field
        try {
            console.log(`🚀 Loading Field: ${MODEL_URLS.field}`);
            const gltf = await this.loadGLTF(MODEL_URLS.field);
            console.log(`✅ Field Load Complete: ${MODEL_URLS.field}`);

            // Create a wrapper group for Global Transform
            const wrapper = new THREE.Group();
            wrapper.add(gltf.scene);

            this.assets.field = wrapper;
            this.assets.fieldContent = gltf.scene;

            // Global Transform (Wrapper)
            this.assets.field.position.set(-0.1, 0, 0);
            this.assets.field.rotation.set(0, Math.PI / 2, 0);
            this.assets.field.scale.set(1, 1, 1);

            // Local Transform (Content)
            this.assets.fieldContent.position.set(0.32, -0.5, 0);
            this.assets.fieldContent.rotation.set(-1.5, 0, -1.5);

            this.assets.fieldContent.traverse((child) => {
                if (child.isMesh) {
                    child.receiveShadow = true;
                }
            });

        } catch (e) {
            console.error("Failed to load field:", e);
            // Fallback to placeholder
            const geometry = new THREE.PlaneGeometry(3.66, 3.66);
            const material = new THREE.MeshStandardMaterial({ color: 0x333333, side: THREE.DoubleSide });
            this.assets.field = new THREE.Mesh(geometry, material);
            this.assets.field.rotation.x = -Math.PI / 2;
            this.assets.field.receiveShadow = true;
            const grid = new THREE.GridHelper(3.66, 6);
            this.assets.field.add(grid);
            grid.rotation.x = Math.PI / 2;
        }

        // Load Artifact
        try {
            console.log(`🚀 Loading Artifact: ${MODEL_URLS.artifact}`);
            const gltf = await this.loadGLTF(MODEL_URLS.artifact);
            console.log(`✅ Artifact Load Complete: ${MODEL_URLS.artifact}`);
            this.assets.artifact = gltf.scene;
            console.log('Loaded Artifact.gltf');
        } catch (e) {
            console.error('Failed to load Artifact.gltf:', e);
            // Fallback to sphere
            const ballGeo = new THREE.SphereGeometry(0.0635, 16, 16);
            this.assets.artifact = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ color: 0xff6600 }));
        }
    }

    async loadGLTF(url) {
        try {
            const cacheName = 'drive-sim-models-v1';
            const cache = await caches.open(cacheName);
            let response = await cache.match(url);

            if (response) {
                console.log(`💾 Loaded from Cache: ${url}`);
            } else {
                console.log(`☁️ Downloading from Network (Fallback): ${url}`);
                response = await fetch(url, {
                    mode: 'cors',
                    credentials: 'omit',
                    cache: 'no-store'
                });
                if (!response.ok) throw new Error(`Network response was not ok: ${response.statusText}`);
                await cache.put(url, response.clone());
                console.log(`✅ Cached for future use: ${url}`);
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);

            return new Promise((resolve, reject) => {
                this.gltfLoader.load(objectUrl, (gltf) => {
                    URL.revokeObjectURL(objectUrl); // Clean up memory
                    resolve(gltf);
                }, (xhr) => {
                    // Progress event (optional)
                    // console.log((xhr.loaded / xhr.total * 100) + '% loaded');
                }, (error) => {
                    URL.revokeObjectURL(objectUrl);
                    reject(error);
                });
            });

        } catch (error) {
            console.warn(`Cache system failed, falling back to network: ${error.message}`);
            return new Promise((resolve, reject) => {
                this.gltfLoader.load(url, resolve, undefined, reject);
            });
        }
    }

    loadOBJ(url) {
        return new Promise((resolve, reject) => {
            this.objLoader.load(url, resolve, undefined, reject);
        });
    }

    loadMTL(url) {
        return new Promise((resolve, reject) => {
            this.mtlLoader.load(url, (materials) => {
                materials.preload();
                resolve(materials);
            }, undefined, reject);
        });
    }
}
