
const fs = require('fs');
const path = require('path');

console.log("Starting script...");
const filePath = "c:\\Users\\abhis\\Drive_Sim\\public\\DECODE Field.gltf";
console.log("Target file:", filePath);

const targetNames = [
    "Artifact Triple <5>",
    "Artifact Triple <6>",
    "Artifact Triple <7>",
    "Artifact Triple <8>",
    "Artifact Assembly <2>",
    "Artifact Triple <1>",
    "Artifact Triple <2>",
    "Artifact Triple <3>",
    "Artifact Triple <4>",
    "Artifact Assembly <1>"
];

try {
    const data = fs.readFileSync(filePath, 'utf8');
    const gltf = JSON.parse(data);

    if (!gltf.nodes) {
        console.log("No nodes found in GLTF.");
        process.exit(0);
    }

    // Find indices of nodes to remove
    const nodesToRemove = [];
    gltf.nodes.forEach((node, index) => {
        if (node.name && targetNames.includes(node.name)) {
            nodesToRemove.push(index);
            console.log(`Found node to remove: ${node.name} (Index: ${index})`);
        }
    });

    if (nodesToRemove.length === 0) {
        console.log("No matching nodes found.");
        process.exit(0);
    }

    // Remove from scenes
    if (gltf.scenes) {
        gltf.scenes.forEach(scene => {
            if (scene.nodes) {
                const originalLength = scene.nodes.length;
                scene.nodes = scene.nodes.filter(nodeIndex => !nodesToRemove.includes(nodeIndex));
                if (scene.nodes.length < originalLength) {
                    console.log(`Removed ${originalLength - scene.nodes.length} nodes from scene.`);
                }
            }
        });
    }

    // Remove from other nodes' children
    gltf.nodes.forEach(node => {
        if (node.children) {
            const originalLength = node.children.length;
            node.children = node.children.filter(childIndex => !nodesToRemove.includes(childIndex));
            if (node.children.length < originalLength) {
                console.log(`Removed ${originalLength - node.children.length} children from node ${node.name || 'unnamed'}.`);
            }
        }
    });

    // Write back
    fs.writeFileSync(filePath, JSON.stringify(gltf, null, 2));
    console.log("Successfully updated GLTF file.");

} catch (err) {
    console.error("Error processing GLTF:", err);
}
