import * as CANNON from 'cannon-es';

export class PhysicsWorld {
    constructor() {
        this.world = new CANNON.World();
        this.world.gravity.set(0, -9.82, 0); // Standard gravity

        // Use SAPBroadphase for better performance with many objects
        this.world.broadphase = new CANNON.SAPBroadphase(this.world);

        // Increased iterations for better collision detection (was 5)
        this.world.solver.iterations = 10;

        // Allow sleeping for inactive objects to save processing
        this.world.allowSleep = true;

        // Default material
        this.defaultMaterial = new CANNON.Material('default');
        const defaultContactMaterial = new CANNON.ContactMaterial(
            this.defaultMaterial,
            this.defaultMaterial,
            {
                friction: 0.3,
                restitution: 0.0, // No bounce for robot/floor
            }
        );
        this.world.addContactMaterial(defaultContactMaterial);

        // Floor
        const groundShape = new CANNON.Plane();
        this.groundBody = new CANNON.Body({ mass: 0, material: this.defaultMaterial });
        this.groundBody.addShape(groundShape);
        this.groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0); // Rotate to be flat (Cannon planes face +Z by default)
        this.groundBody.position.y = -0.82; // Initial ground level (lowered for robot)
        this.world.addBody(this.groundBody);
    }

    setGroundPlaneY(y) {
        if (this.groundBody) {
            this.groundBody.position.y = y;
        }
    }

    step(dt) {
        // Increased maxSubSteps to 20 for better stability at high speeds/collisions
        this.world.step(1 / 60, dt, 20);
    }
}
