import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let buildingGroups = [];
let _modelsReady = null;

export function loadBuildingModels(MAP_WIDTH, MAP_HEIGHT) {
    _modelsReady = new Promise((resolve) => {
        const loader = new GLTFLoader();
        const filesToLoad = [
            { path: 'models/buildings_1.glb', indexOffset: 0 },
            { path: 'models/buildings_2.glb', indexOffset: 10 }
        ];
        let loadedCount = 0;
        filesToLoad.forEach(({ path, indexOffset }) => {
            loader.load(path, (gltf) => {
                const allMeshes = [];
                gltf.scene.traverse(child => {
                    if (child.isMesh) allMeshes.push({ mesh: child, worldPos: child.getWorldPosition(new THREE.Vector3()) });
                });
                const groups = [];
                const PROXIMITY_THRESHOLD = 10;
                allMeshes.forEach(({ mesh, worldPos }) => {
                    let found = groups.find(g => worldPos.distanceTo(g.center) < PROXIMITY_THRESHOLD);
                    if (found) {
                        found.meshes.push(mesh);
                        found.center.multiplyScalar(found.meshes.length - 1).add(worldPos).divideScalar(found.meshes.length);
                    } else {
                        groups.push({ meshes: [mesh], center: worldPos.clone(), name: mesh.name || `Building_${groups.length}` });
                    }
                });
                groups.forEach((group, localIndex) => {
                    const bg = new THREE.Group();
                    let minY = Infinity;
                    group.meshes.forEach(mesh => {
                        const mc = mesh.clone();
                        const wp = mesh.getWorldPosition(new THREE.Vector3());
                        const wr = mesh.getWorldQuaternion(new THREE.Quaternion());
                        const ws = mesh.getWorldScale(new THREE.Vector3());
                        mc.position.copy(wp); mc.quaternion.copy(wr); mc.scale.copy(ws);
                        if (mc.material) {
                            mc.material = Array.isArray(mc.material) ? mc.material.map(m => m.clone()) : mc.material.clone();
                        }
                        bg.add(mc);
                        if (mc.geometry) {
                            mc.geometry.computeBoundingBox();
                            const bb = mc.geometry.boundingBox;
                            minY = Math.min(minY, wp.y + bb.min.y * ws.y);
                        }
                    });
                    const center = new THREE.Vector3();
                    bg.children.forEach(c => center.add(c.position));
                    center.divideScalar(bg.children.length);
                    bg.children.forEach(c => { c.position.x -= center.x; c.position.z -= center.z; c.position.y -= minY; });
                    const gi = indexOffset + localIndex;
                    bg.position.set(MAP_WIDTH/2 + (gi%10)*40, -0.5, MAP_HEIGHT/2 + Math.floor(gi/10)*40);
                    bg.userData = { buildingName: `Template_${gi}_${group.name}`, baseName: group.name, modelPath: path, templateIndex: gi };
                    buildingGroups[gi] = bg;
                });
                loadedCount++;
                if (loadedCount === filesToLoad.length) resolve();
            });
        });
    });
}

export async function loadBuildingsFromJSON(mapScene) {
    const response = await fetch('buildings-data.json');
    const data = await response.json();
    if (_modelsReady) await _modelsReady;

    const SCALE_OVERRIDES = { 12: 3, 15: 3, 16: 3, 10: 3, 11: 3, 14: 3 };
    let placedCount = 0;
    data.buildings.forEach(bd => {
        if (bd.buildingIndex === undefined) return;
        const template = buildingGroups[bd.buildingIndex];
        if (!template) return;
        const clone = new THREE.Group();
        template.children.forEach(child => {
            const mc = child.clone();
            if (mc.material) mc.material = Array.isArray(mc.material) ? mc.material.map(m => m.clone()) : mc.material.clone();
            clone.add(mc);
        });
        clone.position.set(...bd.pos);
        clone.rotation.set(...bd.rot);
        const bs = bd.scale, so = SCALE_OVERRIDES[bd.buildingIndex];
        if (so !== undefined) clone.scale.set(bs[0]*so, bs[1]*so, bs[2]*so);
        else clone.scale.set(...bs);
        clone.userData = { buildingName: `Placed_${template.userData.baseName}_${placedCount}`, modelPath: bd.model, templateIndex: bd.buildingIndex, fromJSON: true };
        mapScene.add(clone);
        placedCount++;
    });
    await new Promise(r => setTimeout(r, 500));
    snapBuildingsToGround(mapScene);
}

function snapBuildingsToGround(mapScene) {
    const downRay = new THREE.Raycaster();
    const downDir = new THREE.Vector3(0, -1, 0);
    const terrainMeshes = [];
    mapScene.traverse(obj => {
        if (obj.isMesh) {
            const isB = obj.userData.fromJSON || obj.userData.buildingName || obj.userData.templateIndex !== undefined || obj.userData.autoPlaced;
            if (!isB && !obj.userData.name) terrainMeshes.push(obj);
        }
    });
    if (terrainMeshes.length === 0) return;
    mapScene.traverse(obj => {
        if (obj.isGroup && obj.userData.fromJSON) {
            obj.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(obj);
            const origin = new THREE.Vector3(obj.position.x, 1000, obj.position.z);
            downRay.set(origin, downDir);
            const hits = downRay.intersectObjects(terrainMeshes, true);
            if (hits.length > 0) {
                const groundY = hits[0].point.y;
                const bottomOffset = obj.position.y - box.min.y;
                obj.position.y = groundY + bottomOffset;
            }
        }
    });
}