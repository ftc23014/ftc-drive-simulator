export class InputManager {
    constructor() {
        this.gamepadIndex = null;

        // State
        this.driveInput = { x: 0, y: 0, rot: 0 }; // x=strafe, y=fwd, rot=turn
        this.buttons = {
            shoot: false,
            intake: false,
            slowMode: false,
            fieldOriented: false,
            reset: false
        };

        // Toggles (Edge detection)
        this.wasFieldOrientedBtn = false;
        this.isFieldOriented = false; // Default to Robot Oriented as per user code default? User code says "MainTeleOp (Pinpoint FO) init OK" but boolean fieldOriented = false initially.

        // Keyboard State
        this.keys = {
            w: false, a: false, s: false, d: false,
            shift: false
        };

        // Mouse State
        this.mouseX = 0;
        this.windowHalfX = window.innerWidth / 2;

        window.addEventListener("gamepadconnected", (e) => {
            console.log("Gamepad connected at index %d: %s. %d buttons, %d axes.",
                e.gamepad.index, e.gamepad.id,
                e.gamepad.buttons.length, e.gamepad.axes.length);
            this.gamepadIndex = e.gamepad.index;
        });

        // Keyboard Listeners
        window.addEventListener('keydown', (e) => this.onKeyDown(e), false);
        window.addEventListener('keyup', (e) => this.onKeyUp(e), false);

        // Mouse Listeners
        window.addEventListener('mousemove', (e) => this.onMouseMove(e), false);
        window.addEventListener('resize', () => {
            this.windowHalfX = window.innerWidth / 2;
        });

        // On-Screen Controls
        const bindBtn = (id, key) => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.addEventListener('mousedown', () => { this.keys[key] = true; });
                btn.addEventListener('mouseup', () => { this.keys[key] = false; });
                btn.addEventListener('touchstart', (e) => { e.preventDefault(); this.keys[key] = true; });
                btn.addEventListener('touchend', (e) => { e.preventDefault(); this.keys[key] = false; });
            }
        };

        bindBtn('btn-w', 'w');
        bindBtn('btn-a', 'a');
        bindBtn('btn-s', 's');
        bindBtn('btn-d', 'd');
        bindBtn('btn-left', 'arrowLeft');
        bindBtn('btn-right', 'arrowRight');
    }

    onKeyDown(event) {
        switch (event.key.toLowerCase()) {
            case 'w': this.keys.w = true; break;
            case 'a': this.keys.a = true; break;
            case 's': this.keys.s = true; break;
            case 'd': this.keys.d = true; break;
            case 'shift': this.keys.shift = true; break;
            case ' ': this.buttons.shoot = true; break; // Space to shoot
            case 'e': this.buttons.intake = true; break; // E to intake
            case 'arrowleft': this.keys.arrowLeft = true; break;
            case 'arrowright': this.keys.arrowRight = true; break;
        }
    }

    onKeyUp(event) {
        switch (event.key.toLowerCase()) {
            case 'w': this.keys.w = false; break;
            case 'a': this.keys.a = false; break;
            case 's': this.keys.s = false; break;
            case 'd': this.keys.d = false; break;
            case 'shift': this.keys.shift = false; break;
            case ' ': this.buttons.shoot = false; break;
            case 'e': this.buttons.intake = false; break;
            case 'arrowleft': this.keys.arrowLeft = false; break;
            case 'arrowright': this.keys.arrowRight = false; break;
        }
    }

    onMouseMove(event) {
        // Normalize mouse X to -1 to 1 range for rotation
        // Center is 0
        this.mouseX = (event.clientX - this.windowHalfX) / this.windowHalfX;
    }

    update() {
        // Get debug elements
        const debugLeftStick = document.getElementById('debug-left-stick');
        const debugRightStick = document.getElementById('debug-right-stick');
        const debugDriveInput = document.getElementById('debug-drive-input');

        if (this.gamepadIndex !== null) {
            const gp = navigator.getGamepads()[this.gamepadIndex];
            if (gp) {
                // DualSense Controller Mapping:
                // Left Stick: axes[0] = strafe (X), axes[1] = forward/backward (Y)
                // Right Stick: axes[2] = rotation (X), axes[3] = unused (Y)
                // Buttons[3] = Y/Triangle for slow mode

                // Left Stick for drive and strafe
                // Note: Gamepad Y axis is inverted (up is -1), we want up to be +1 for forward
                const rawFwd = -gp.axes[1]; // Forward/Backward (inverted)
                const rawStr = gp.axes[0];  // Left/Right strafe

                // Right Stick X for rotation
                const rawRot = gp.axes[2];  // Rotation

                // Update visual debug display
                if (debugLeftStick) {
                    debugLeftStick.textContent = `X:${rawStr.toFixed(2)}, Y:${rawFwd.toFixed(2)}`;
                }
                if (debugRightStick) {
                    debugRightStick.textContent = `X:${rawRot.toFixed(2)}, Y:${gp.axes[3].toFixed(2)}`;
                }

                // Y button for slow mode
                this.buttons.slowMode = gp.buttons[3] ? gp.buttons[3].pressed : false; // Triangle/Y button

                // Keep other buttons for compatibility
                this.buttons.intake = gp.buttons[6] ? gp.buttons[6].pressed : false;   // LT (L2) - Left Trigger
                this.buttons.shoot = gp.buttons[7] ? gp.buttons[7].pressed : false;    // RT (R2) - Right Trigger

                // Toggle Field Oriented (X button)
                const xPressed = gp.buttons[2] ? gp.buttons[2].pressed : false;
                if (xPressed && !this.wasFieldOrientedBtn) {
                    this.isFieldOriented = !this.isFieldOriented;
                    console.log(`Field Oriented: ${this.isFieldOriented}`);
                }
                this.wasFieldOrientedBtn = xPressed;

                const slowScale = this.buttons.slowMode ? 0.40 : 1.0;

                // Map to drive input - use same orientation as keyboard
                // Keyboard: y=forward, x=strafe
                this.driveInput.y = rawFwd * slowScale;  // Forward/back
                this.driveInput.x = rawStr * slowScale;  // Strafe
                this.driveInput.rot = rawRot * slowScale; // Rotation

                // Update drive input debug
                if (debugDriveInput) {
                    const mode = this.isFieldOriented ? "FIELD" : "ROBOT";
                    debugDriveInput.textContent = `Fwd: ${this.driveInput.y.toFixed(2)} | Str: ${this.driveInput.x.toFixed(2)} | Rot: ${this.driveInput.rot.toFixed(2)} | ${mode}`;
                }

                return;
            }
        }

        // Clear debug display when no gamepad
        if (debugLeftStick) debugLeftStick.textContent = '0.00, 0.00';
        if (debugRightStick) debugRightStick.textContent = '0.00, 0.00';
        if (debugDriveInput) debugDriveInput.textContent = 'Fwd: 0.00 | Str: 0.00 | Rot: 0.00';

        // Keyboard Input
        let kFwd = 0;
        let kStr = 0;
        let kRot = 0;

        if (this.keys.w) kFwd += 1;
        if (this.keys.s) kFwd -= 1;
        if (this.keys.a) kStr -= 1;
        if (this.keys.d) kStr += 1;

        if (this.keys.arrowLeft) kRot += 1; // Left arrow turns left (positive)
        if (this.keys.arrowRight) kRot -= 1; // Right arrow turns right (negative)

        // Mouse Rotation (Optional mix-in, but arrows requested)
        // If mouse is moved significantly, use it? Or just disable for now to avoid conflict?
        // User asked for "arrow keys for heading chages". I'll prioritize arrows.
        // If arrows are not pressed, maybe check mouse? 
        // Let's just use arrows as requested and ignore mouse for rotation to be clean.

        const kSlow = this.keys.shift ? 0.4 : 1.0;

        this.driveInput.x = kStr * kSlow;
        this.driveInput.y = kFwd * kSlow;
        this.driveInput.rot = kRot * kSlow;
    }

    getDriveInput() {
        return { ...this.driveInput, fieldOriented: this.isFieldOriented };
    }
}
