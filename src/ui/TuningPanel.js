import GUI from 'lil-gui';
import * as THREE from 'three';

export class TuningPanel {
    constructor(driveSystem, physicsWorld, assetLoader, gameManager) {
        this.gui = new GUI();
        this.gui.close(); // Closed by default as requested
        this.drive = driveSystem;
        this.world = physicsWorld;
        this.assets = assetLoader.assets;
        this.game = gameManager;

        const driveFolder = this.gui.addFolder('Drive Constants');

        // New Speed Constants
        driveFolder.add(this.drive, 'MOVE_SPEED', 0, 10).name('Move Speed (m/s)');
        driveFolder.add(this.drive, 'ROT_SPEED', 0, 10).name('Rot Speed (rad/s)');

        driveFolder.add(this.drive, 'DEADZONE', 0, 0.5);

        driveFolder.add(this.drive, 'invertForward').name('Invert Forward');
        driveFolder.add(this.drive, 'invertStrafe').name('Invert Strafe');
        driveFolder.add(this.drive, 'invertRotation').name('Invert Rotation');

        const sizeFolder = this.gui.addFolder('Robot Size');
        this.size = { w: 16.5, h: 18, d: 16.5 };

        const updateSize = () => {
            if (this.game) {
                this.game.updateRobotSize(
                    this.size.w * 0.0254,
                    this.size.h * 0.0254,
                    this.size.d * 0.0254
                );
            }
        };

        sizeFolder.add(this.size, 'w', 10, 24).name('Width (in)').onChange(updateSize);
        sizeFolder.add(this.size, 'h', 10, 24).name('Height (in)').onChange(updateSize);
        sizeFolder.add(this.size, 'd', 10, 24).name('Depth (in)').onChange(updateSize);

        const posFolder = this.gui.addFolder('Robot Transform');
        this.pos = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0 };

        const updateBodyPos = () => {
            if (this.drive.body) {
                this.drive.body.position.set(this.pos.x, this.pos.y, this.pos.z);
                this.drive.body.velocity.set(0, 0, 0);
                this.drive.body.angularVelocity.set(0, 0, 0);
            }
        };

        const updateBodyRot = () => {
            if (this.drive.body) {
                const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pos.rotX, this.pos.rotY, this.pos.rotZ));
                this.drive.body.quaternion.copy(q);
                this.drive.body.velocity.set(0, 0, 0);
                this.drive.body.angularVelocity.set(0, 0, 0);
            }
        };

        posFolder.add(this.pos, 'x', -5, 5).listen().onChange(updateBodyPos);
        posFolder.add(this.pos, 'y', -5, 5).listen().onChange(updateBodyPos);
        posFolder.add(this.pos, 'z', -5, 5).listen().onChange(updateBodyPos);

        if (this.drive.body) {
            this.pos.x = this.drive.body.position.x;
            this.pos.y = this.drive.body.position.y;
            this.pos.z = this.drive.body.position.z;

            const euler = new THREE.Euler().setFromQuaternion(this.drive.body.quaternion);
            this.pos.rotX = euler.x;
            this.pos.rotY = euler.y;
            this.pos.rotZ = euler.z;
        }

        // Ground Plane Control
        const groundFolder = this.gui.addFolder('Ground Plane');
        this.groundY = { y: -0.45 }; // Default to -0.82

        // Apply immediately
        if (this.world.setGroundPlaneY) {
            this.world.setGroundPlaneY(this.groundY.y);
        }

        groundFolder.add(this.groundY, 'y', -2, 2).name('Height (Y)').listen().onChange((val) => {
            if (this.world.setGroundPlaneY) {
                this.world.setGroundPlaneY(val);
            }
        });
    }
}
