import * as CANNON from 'cannon-es';

export class DriveSystem {
    constructor(body) {
        this.body = body; // Cannon.js Body

        // ---- Tunables ----
        this.SPEED_SCALAR = 80; // Force multiplier for linear movement
        this.TORQUE_SCALAR = 40; // Torque multiplier for rotation

        this.MOVE_SPEED = 1.5; // Meters per second
        this.ROT_SPEED = 2.0;  // Radians per second

        this.ROTATION_GAIN = 0.75;
        this.DRIVE_GAIN = 0.8;
        this.STRAFE_GAIN = 0.8;

        this.DEADZONE = 0.25; // Increased to prevent drift
        this.FILTER_ALPHA = 0.70;
        this.SLEW_STEP = 0.08;
        this.MAX_OUTPUT = 0.90;
        this.OMEGA_RESERVE = 0.40;

        // Drift fix: Higher damping to stop sliding
        this.LINEAR_DAMPING = 0.95;
        this.ANGULAR_DAMPING = 0.95;

        // Control Inversions (Configurable)
        this.invertForward = true;
        this.invertStrafe = false; // Fixed: Left Stick Left now moves Left
        this.invertRotation = true;

        // Internal filtered inputs
        this.fVx = 0;
        this.fVy = 0;
        this.fOm = 0;
    }

    update(forward, strafe, rotation, dt = 0.016) {
        if (!this.body) return;

        // Apply deadzone
        forward = this.applyDeadzone(forward, this.DEADZONE);
        strafe = this.applyDeadzone(strafe, this.DEADZONE);
        rotation = this.applyDeadzone(rotation, this.DEADZONE);

        // STRICT ZERO CHECK (PARKING BRAKE): If all inputs are zero, ensure NO movement
        if (forward === 0 && strafe === 0 && rotation === 0) {
            // Only zero out X and Z to allow gravity (Y) to still work
            this.body.velocity.x = 0;
            this.body.velocity.z = 0;
            this.body.angularVelocity.set(0, 0, 0);
            return;
        }

        // Apply Inversions
        const fwdFinal = this.invertForward ? -forward : forward;
        const strFinal = this.invertStrafe ? -strafe : strafe;
        const rotFinal = this.invertRotation ? -rotation : rotation;

        // Calculate LOCAL movement vector
        // Forward is +Z (relative to robot)
        // Strafe Right is +X (relative to robot)
        const localMove = new CANNON.Vec3(
            strFinal * this.MOVE_SPEED * dt,
            0,
            fwdFinal * this.MOVE_SPEED * dt
        );

        // Transform local movement to WORLD space using robot's rotation
        const worldMove = this.body.quaternion.vmult(localMove);

        // Update position
        this.body.position.x += worldMove.x;
        this.body.position.z += worldMove.z;
        // Keep Y constant (no flying)

        // Update rotation
        const deltaRot = rotFinal * this.ROT_SPEED * dt;
        const rotQuat = new CANNON.Quaternion();
        rotQuat.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), deltaRot);
        this.body.quaternion = this.body.quaternion.mult(rotQuat);

        // Reset velocities (Kinematic movement)
        this.body.velocity.set(0, 0, 0);
        this.body.angularVelocity.set(0, 0, 0);
    }

    driveFieldCentric(fwd, str, rot, headingRad, dt) {
        const cosH = Math.cos(-headingRad);
        const sinH = Math.sin(-headingRad);
        const vx = fwd * cosH - str * sinH;
        const vy = fwd * sinH + str * cosH;
        this.update(vx, vy, rot, dt);
    }

    // ---- Helpers ----
    applyDeadzone(v, dz) {
        return Math.abs(v) < dz ? 0.0 : v;
    }

    curve(v) {
        return Math.sign(v) * (v * v);
    }

    lerp(a, b, t) {
        t = Math.max(0, Math.min(1, t));
        return a + (b - a) * t;
    }

    slew(current, target, step) {
        const delta = target - current;
        if (delta > step) return current + step;
        if (delta < -step) return current - step;
        return target;
    }
}
