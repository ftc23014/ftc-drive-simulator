import * as THREE from 'three';

export class CameraSystem {
    constructor(camera, rendererDomElement) {
        this.camera = camera;
        this.isTopView = false;

        // View positions
        const fieldHalfWidth = 1.83;
        this.sidePos = new THREE.Vector3(-(fieldHalfWidth + 1.0), 1.0, 0);
        this.topPos = new THREE.Vector3(0, 5, 0);

        this.camera.position.copy(this.sidePos);
        this.camera.lookAt(0, 0, 0);
    }

    toggleView() {
        this.isTopView = !this.isTopView;
        if (this.isTopView) {
            this.camera.position.copy(this.topPos);
            this.camera.lookAt(0, -0.3, 0);
            console.log("Camera: Top view (for polygon drawing)");
        } else {
            this.camera.position.copy(this.sidePos);
            this.camera.lookAt(0, 0, 0);
            console.log("Camera: Side view");
        }
    }

    setTopView() {
        if (!this.isTopView) {
            this.toggleView();
        }
    }

    update() {
        // Future: smooth transitions
    }
}
