import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class PolygonSpawnHelper {
    constructor(scene, gameManager) {
        this.scene = scene;
        this.game = gameManager;
        this.isPlacingPoints = false;
        this.mode = 'spawn'; // 'spawn' or 'shoot'
        this.visible = true;

        this.currentShootPolygon = []; // Temporary storage for current shoot zone being drawn
        this.tempShootLine = null;
    }

    startPlacing(mode = 'spawn') {
        this.mode = mode;
        this.isPlacingPoints = true;

        if (mode === 'shoot') {
            this.currentShootPolygon = []; // Start fresh polygon
        }

        console.log(`Click on the field to place ${mode} polygon points. Click 'Save' to finish.`);
    }

    stopPlacing() {
        this.isPlacingPoints = false;
        console.log("Polygon placement stopped.");
    }

    handleClick(x, z) {
        if (!this.isPlacingPoints) return;

        // Add point to polygon based on mode
        if (this.mode === 'spawn') {
            this.game.spawnPolygon.push({ x, z });
        } else if (this.mode === 'shoot') {
            this.currentShootPolygon.push({ x, z });
        }

        // Create visual marker
        const markerGeo = new THREE.SphereGeometry(0.05, 8, 8);

        // Colors: Red (Spawn), Blue (Shoot)
        let color = 0xff0000;
        if (this.mode === 'shoot') color = 0x0000ff;

        const markerMat = new THREE.MeshBasicMaterial({ color: color });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.set(x, -0.29, z);
        this.scene.add(marker);

        if (this.mode === 'spawn') {
            this.game.polygonMarkers.push(marker);
        } else if (this.mode === 'shoot') {
            this.game.shootPolygonMarkers.push(marker);
        }

        // Update polygon lines
        this.updatePolygonLines();

        console.log(`Added ${this.mode} point: (${x.toFixed(2)}, ${z.toFixed(2)})`);
    }

    updatePolygonLines() {
        let polygon = [];

        if (this.mode === 'spawn') {
            polygon = this.game.spawnPolygon;
        } else if (this.mode === 'shoot') {
            polygon = this.currentShootPolygon;
        }

        // Remove old line
        if (this.mode === 'spawn') {
            if (this.game.polygonLines) this.scene.remove(this.game.polygonLines);
        } else if (this.mode === 'shoot') {
            if (this.tempShootLine) {
                this.scene.remove(this.tempShootLine);
                this.tempShootLine = null;
            }
        }

        if (polygon.length < 2) return;

        // Create line geometry
        const points = [];
        polygon.forEach(p => {
            points.push(new THREE.Vector3(p.x, -0.29, p.z));
        });
        // Close the polygon
        if (polygon.length > 2) {
            points.push(new THREE.Vector3(polygon[0].x, -0.29, polygon[0].z));
        }

        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);

        let color = 0xff0000;
        if (this.mode === 'shoot') color = 0x0000ff;

        const lineMat = new THREE.LineBasicMaterial({ color: color, linewidth: 2 });

        const newLine = new THREE.Line(lineGeo, lineMat);
        this.scene.add(newLine);

        if (this.mode === 'spawn') {
            this.game.polygonLines = newLine;
        } else if (this.mode === 'shoot') {
            this.tempShootLine = newLine;
        }
    }

    clearPolygon(mode = 'spawn') {
        if (mode === 'spawn') {
            // Remove all markers
            this.game.polygonMarkers.forEach(marker => this.scene.remove(marker));
            this.game.polygonMarkers = [];

            // Remove lines
            if (this.game.polygonLines) {
                this.scene.remove(this.game.polygonLines);
                this.game.polygonLines = null;
            }

            // Clear polygon points
            this.game.spawnPolygon = [];

        } else if (mode === 'shoot') {
            // Remove all markers
            this.game.shootPolygonMarkers.forEach(marker => this.scene.remove(marker));
            this.game.shootPolygonMarkers = [];

            // Remove lines (all saved lines)
            this.game.shootPolygonLines.forEach(line => this.scene.remove(line));
            this.game.shootPolygonLines = [];

            // Clear polygon points
            this.game.shootPolygons = [];
        }

        console.log(`${mode} polygon cleared`);
    }

    toggleVisibility() {
        this.visible = !this.visible;

        // Toggle Spawn Visuals
        if (this.game.polygonLines) this.game.polygonLines.visible = this.visible;
        this.game.polygonMarkers.forEach(m => m.visible = this.visible);

        // Toggle Shoot Visuals
        this.game.shootPolygonLines.forEach(l => l.visible = this.visible);
        this.game.shootPolygonMarkers.forEach(m => m.visible = this.visible);

        console.log(`Zones visibility: ${this.visible}`);
    }

    // Point-in-polygon algorithm (ray casting)
    static isPointInPolygon(x, z, polygon) {
        if (polygon.length < 3) return false;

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
}
