import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, addGrid, enableShadows } from './stationBase.js';

export function createSharenaDzamijaScene(scene, camera, controls) {
    const placedTreePositionsGlobal = [];
    let mosque = null;
    let mosqueZ = 0;

    clearScene(scene);
    addLighting(scene);
    controls.enabled = false;

    const texLoader = new THREE.TextureLoader();
    let asphaltMap = null, concreteMap = null, grassMap = null;

    const roadLength = 60;
    const roadWidth = 80;
    const roadHeight = 0.1;
    const walkwayWidth = 6;
    const walkwayHeight = 0.06;

    const ground = createGround(scene, { color: '#2b6a2d' });

    const roadGeo = new THREE.BoxGeometry(roadWidth, roadHeight, roadLength);
    const roadMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.051;
    road.castShadow = true;
    scene.add(road);

    const walkwayGeo = new THREE.BoxGeometry(walkwayWidth, walkwayHeight, roadLength);
    const walkwayMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, side: THREE.DoubleSide });
    const walkwayMatLeft = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, side: THREE.DoubleSide });

    const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
    walkway.position.x = (roadWidth / 2) + (walkwayWidth / 2);
    walkway.position.y = 0.041;
    walkway.castShadow = true;
    scene.add(walkway);

    const walkwayLeft = new THREE.Mesh(walkwayGeo.clone(), walkwayMatLeft);
    walkwayLeft.position.x = -((roadWidth / 2) + (walkwayWidth / 2));
    walkwayLeft.position.y = 0.041;
    walkwayLeft.castShadow = true;
    scene.add(walkwayLeft);

    function applyTextures(length) {
        const roadCanvas = document.createElement('canvas');
        roadCanvas.width = 512; roadCanvas.height = 512;
        const roadCtx = roadCanvas.getContext('2d');
        const roadTexture = new THREE.CanvasTexture(roadCanvas);
        roadTexture.wrapS = roadTexture.wrapT = THREE.RepeatWrapping;
        roadTexture.anisotropy = 16;

        function drawRoad(bg = null) {
            if (bg) roadCtx.drawImage(bg, 0, 0, 512, 512);
            else { roadCtx.fillStyle = '#333333'; roadCtx.fillRect(0, 0, 512, 512); }
            roadTexture.needsUpdate = true;
        }
        drawRoad();
        if (asphaltMap) {
            const img = new Image(); img.src = 'textures/asphalt/asphalt_02_diff_2k.jpg';
            img.onload = () => drawRoad(img);
        }
        roadTexture.repeat.set(roadWidth / 10, length / 10);
        road.material.map = roadTexture;
        road.material.needsUpdate = true;

        const walkCanvas = document.createElement('canvas');
        walkCanvas.width = 512; walkCanvas.height = 512;
        const walkCtx = walkCanvas.getContext('2d');
        const walkTexture = new THREE.CanvasTexture(walkCanvas);
        walkTexture.wrapS = walkTexture.wrapT = THREE.RepeatWrapping;
        walkTexture.anisotropy = 16;

        function drawWalk(bg = null) {
            if (bg) walkCtx.drawImage(bg, 0, 0, 512, 512);
            else {
                walkCtx.fillStyle = '#999999'; walkCtx.fillRect(0, 0, 512, 512);
                walkCtx.fillStyle = '#888888';
                for (let i = 0; i < 5000; i++) walkCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
                walkCtx.strokeStyle = '#777777'; walkCtx.lineWidth = 4; walkCtx.beginPath();
                for (let y = 0; y <= 512; y += 64) { walkCtx.moveTo(0, y); walkCtx.lineTo(512, y); }
                walkCtx.moveTo(256, 0); walkCtx.lineTo(256, 512); walkCtx.stroke();
            }
            walkTexture.needsUpdate = true;
        }
        drawWalk();
        if (concreteMap) {
            const img = new Image(); img.src = 'textures/sidewalk/concrete_pavement_02_diff_2k.jpg';
            img.onload = () => drawWalk(img);
        }
        walkTexture.repeat.set(walkwayWidth / 3, length / 10);

        if (walkway && walkway.material) {
            walkway.material.map = walkTexture.clone();
            walkway.material.map.needsUpdate = true;
            walkway.material.needsUpdate = true;
        }
        if (walkwayLeft && walkwayLeft.material) {
            walkwayLeft.material.map = walkTexture.clone();
            walkwayLeft.material.map.needsUpdate = true;
            walkwayLeft.material.needsUpdate = true;
        }

        if (grassMap && ground && ground.material) {
            ground.material.map = grassMap;
            ground.material.map.wrapS = ground.material.map.wrapT = THREE.RepeatWrapping;
            ground.material.map.anisotropy = 16;
            let gw = 30, gh = 30;
            if (ground.geometry && ground.geometry.parameters) {
                gw = ground.geometry.parameters.width || gw;
                gh = ground.geometry.parameters.height || gh;
            }
            ground.material.map.repeat.set(gw / 4, gh / 4);
            ground.material.needsUpdate = true;
        }
    }

    texLoader.load('textures/asphalt/asphalt_02_diff_2k.jpg', (tex) => { asphaltMap = tex; applyTextures(roadLength); });
    texLoader.load('textures/sidewalk/concrete_pavement_02_diff_2k.jpg', (tex) => { concreteMap = tex; applyTextures(roadLength); });
    texLoader.load('texture-grass-field.jpg', (tex) => {
        grassMap = tex;
        grassMap.wrapS = grassMap.wrapT = THREE.RepeatWrapping;
        grassMap.colorSpace = THREE.SRGBColorSpace;
        grassMap.minFilter = THREE.LinearMipmapLinearFilter;
        grassMap.magFilter = THREE.LinearFilter;
        grassMap.anisotropy = 16;
        applyTextures(roadLength);
    });

    const stripeGeo = new THREE.BoxGeometry(0.15, 0.02, 1.8);
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.7, metalness: 0.1 });
    for (let i = -14; i <= 14; i += 4) {
        const s = new THREE.Mesh(stripeGeo, stripeMat);
        s.position.set(0, road.position.y + (roadHeight / 2) + 0.03, i + 0.5);
        s.userData.isStripe = true;
        scene.add(s);
    }

    const grid = addGrid(scene);

    function placeTreesRightOfCamera(opts = {}) {
        const gltfLoader = new GLTFLoader();
        const treeUrl = opts.url || './assets/pine_tree.glb';
        const count = opts.count ?? 10;
        const scaleMultiplier = opts.scaleMultiplier ?? 2.5;
        const areaWidth = opts.areaWidth ?? 16;
        const areaDepth = opts.areaDepth ?? 12;
        const offsetFromMosque = opts.offsetFromMosque ?? 6;
        const minDistance = opts.minDistance ?? 3.5;
        const maxAttempts = opts.maxAttempts ?? 30;

        gltfLoader.load(treeUrl, (gltf) => {
            const base = gltf.scene;
            base.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
            base.scale.multiplyScalar(scaleMultiplier);

            const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
            const camRight = new THREE.Vector3().copy(camDir).cross(camera.up).normalize();

            let areaCenter = new THREE.Vector3();
            if (mosque) {
                const mbbox = new THREE.Box3().setFromObject(mosque);
                const corners = [
                    new THREE.Vector3(mbbox.min.x, mbbox.min.y, mbbox.min.z), new THREE.Vector3(mbbox.min.x, mbbox.min.y, mbbox.max.z),
                    new THREE.Vector3(mbbox.min.x, mbbox.max.y, mbbox.min.z), new THREE.Vector3(mbbox.min.x, mbbox.max.y, mbbox.max.z),
                    new THREE.Vector3(mbbox.max.x, mbbox.min.y, mbbox.min.z), new THREE.Vector3(mbbox.max.x, mbbox.min.y, mbbox.max.z),
                    new THREE.Vector3(mbbox.max.x, mbbox.max.y, mbbox.min.z), new THREE.Vector3(mbbox.max.x, mbbox.max.y, mbbox.max.z),
                ];
                let maxProj = -Infinity;
                for (const c of corners) { const proj = c.clone().sub(mosque.position || new THREE.Vector3()).dot(camRight); if (proj > maxProj) maxProj = proj; }
                areaCenter.copy(mosque.position || new THREE.Vector3()).add(camRight.clone().multiplyScalar(maxProj + offsetFromMosque));
            } else {
                areaCenter.copy(camera.position).add(camRight.clone().multiplyScalar(offsetFromMosque));
            }

            const placedPositions = [];
            for (let i = 0; i < count; i++) {
                const clone = base.clone(true);
                let chosenPos = null;
                for (let attempt = 0; attempt < maxAttempts; attempt++) {
                    const pos = new THREE.Vector3().copy(areaCenter)
                        .add(camRight.clone().multiplyScalar((Math.random() - 0.5) * areaWidth))
                        .add(camDir.clone().multiplyScalar((Math.random() - 0.5) * areaDepth));
                    if (mosque) { const mb = new THREE.Box3().setFromObject(mosque); if (mb.containsPoint(pos)) continue; }
                    let ok = true;
                    for (const p of placedPositions) { if (pos.distanceToSquared(p) < minDistance * minDistance) { ok = false; break; } }
                    if (ok) for (const pg of placedTreePositionsGlobal) { if (pos.distanceToSquared(pg) < minDistance * minDistance) { ok = false; break; } }
                    if (ok) { chosenPos = pos; break; }
                }
                if (!chosenPos) {
                    chosenPos = new THREE.Vector3().copy(areaCenter)
                        .add(camRight.clone().multiplyScalar((Math.random() - 0.5) * areaWidth))
                        .add(camDir.clone().multiplyScalar((Math.random() - 0.5) * areaDepth));
                }
                clone.position.copy(chosenPos);
                const bb = new THREE.Box3().setFromObject(clone);
                if (!bb.isEmpty()) clone.position.y -= bb.min.y;
                clone.rotation.y = Math.random() * Math.PI * 2;
                clone.scale.multiplyScalar(0.8 + Math.random() * 0.6);
                scene.add(clone);
                placedPositions.push(chosenPos.clone());
                placedTreePositionsGlobal.push(chosenPos.clone());
            }
        });
    }

    function placeFenceBehindStop() {
        const gltfLoader = new GLTFLoader();
        scene.children = scene.children.filter(c => !(c.userData && c.userData.isFence));

        gltfLoader.load('./assets/l_fence.glb', (gltf) => {
            const base = gltf.scene;
            base.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
            base.scale.set(0.3, 0.3, 0.3);

            const fenceBbox = new THREE.Box3().setFromObject(base);
            const fenceSize = new THREE.Vector3(); fenceBbox.getSize(fenceSize);
            const segLen = fenceSize.z;
            const spacing = 20;
            const walkwayLen = (walkwayLeft.geometry && walkwayLeft.geometry.parameters) ? walkwayLeft.geometry.parameters.depth : roadLength;
            const count = Math.ceil(walkwayLen / (segLen * spacing));
            const fenceX = walkwayLeft.position.x - (walkwayWidth / 2) + 7;
            const walkwayCenterZ = walkwayLeft.position.z || 0;
            const totalFenceLen = count * segLen * spacing;
            const startZ = walkwayCenterZ - (totalFenceLen / 2) + (segLen / 2);

            for (let i = 0; i < count; i++) {
                const clone = base.clone(true);
                clone.position.set(fenceX, 0.05, startZ + (i * segLen * spacing) - 60);
                clone.rotation.y = Math.PI / 2;
                clone.userData.isFence = true;
                scene.add(clone);
            }
        });
    }

    const gltfLoader = new GLTFLoader();
    const MOSQUE_LEFT_OFFSET = 40;
    const MOSQUE_BACK_OFFSET = 8;

    gltfLoader.load('./assets/mosque.glb', (gltf) => {
        mosque = gltf.scene;
        mosque.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        mosque.scale.set(1, 1, 1);

        const localBbox = new THREE.Box3().setFromObject(mosque);
        const localSize = new THREE.Vector3(); localBbox.getSize(localSize);
        const halfMosqueX = localSize.x / 2;
        const gap = 1.0;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - halfMosqueX - gap;
        const targetZ = walkwayLeft.position.z || 0;
        mosque.position.set(targetX, 0.15, targetZ);

        const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
        const camLeft = new THREE.Vector3().copy(camera.up).cross(camDir).normalize();
        mosque.position.add(camLeft.multiplyScalar(MOSQUE_LEFT_OFFSET));
        mosque.position.add(camDir.multiplyScalar(MOSQUE_BACK_OFFSET));

        scene.add(mosque);
        mosqueZ = mosque.position.z;

        const worldBbox = new THREE.Box3().setFromObject(mosque);
        const margin = 4;
        const maxExtX = Math.max(Math.abs(worldBbox.max.x), Math.abs(worldBbox.min.x));
        const maxExtZ = Math.max(Math.abs(worldBbox.max.z), Math.abs(worldBbox.min.z));
        const requiredHalf = Math.max(maxExtX, maxExtZ) + margin;
        const newPlaneSize = Math.max(30, Math.ceil(requiredHalf * 2));

        if (ground.geometry) ground.geometry.dispose();
        ground.geometry = new THREE.PlaneGeometry(newPlaneSize, newPlaneSize);
        ground.rotation.x = -Math.PI / 2;

        scene.remove(grid);
        const newGrid = new THREE.GridHelper(newPlaneSize, Math.max(2, Math.ceil(newPlaneSize)), '#444444', '#a0a0a0');
        newGrid.position.y = 0.001; newGrid.material.opacity = 0.15; newGrid.material.transparent = true;
        scene.add(newGrid);

        const actualRoadLength = Math.max(newPlaneSize, roadLength);

        if (road.geometry) road.geometry.dispose();
        road.geometry = new THREE.BoxGeometry(roadWidth, roadHeight, actualRoadLength);
        road.position.y = 0.051; road.position.z = 0;

        if (walkway.geometry) walkway.geometry.dispose();
        walkway.geometry = new THREE.BoxGeometry(walkwayWidth, walkwayHeight, actualRoadLength);
        walkway.position.x = (roadWidth / 2) + (walkwayWidth / 2); walkway.position.y = 0.041; walkway.position.z = 0;

        if (walkwayLeft.geometry) walkwayLeft.geometry.dispose();
        walkwayLeft.geometry = new THREE.BoxGeometry(walkwayWidth, walkwayHeight, actualRoadLength);
        walkwayLeft.position.x = -((roadWidth / 2) + (walkwayWidth / 2)); walkwayLeft.position.y = 0.041; walkwayLeft.position.z = 0;

        applyTextures(actualRoadLength);

        scene.children = scene.children.filter(c => !c.userData.isStripe);
        const stripeSpacing = 4;
        const stripeCount = Math.ceil(actualRoadLength / stripeSpacing);
        const stripeXOffset = -28.5;
        const laneOffset = 5;
        for (let i = -Math.floor(stripeCount / 2) * stripeSpacing; i <= Math.floor(stripeCount / 2) * stripeSpacing; i += stripeSpacing) {
            const sL = new THREE.Mesh(stripeGeo, stripeMat);
            sL.position.set(stripeXOffset - laneOffset, road.position.y + (roadHeight / 2) + 0.03, i + 0.5);
            sL.userData.isStripe = true; scene.add(sL);
            const sR = new THREE.Mesh(stripeGeo, stripeMat);
            sR.position.set(stripeXOffset + laneOffset, road.position.y + (roadHeight / 2) + 0.03, i + 0.5);
            sR.userData.isStripe = true; scene.add(sR);
        }

        placeFenceBehindStop();
        placeTreesRightOfCamera({ count: 9, scaleMultiplier: 3.0, areaWidth: 20, areaDepth: 12, offsetFromMosque: 14, minDistance: 4.0, maxAttempts: 40 });
        placeTreesRightOfCamera({ count: 6, scaleMultiplier: 3.0, areaWidth: 12, areaDepth: 10, offsetFromMosque: 32, minDistance: 4.0, maxAttempts: 40 });
        placeTreesRightOfCamera({ count: 12, scaleMultiplier: 3.0, areaWidth: 30, areaDepth: 16, offsetFromMosque: 50, minDistance: 4.0, maxAttempts: 60 });

    }, undefined, (err) => {
        const placeholder = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 6), new THREE.MeshStandardMaterial({ color: '#d4b56a' }));
        placeholder.castShadow = true; placeholder.receiveShadow = true;
        const halfMosqueX = 2; const gap = 1.0;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - halfMosqueX - gap;
        placeholder.position.set(targetX, 2, walkwayLeft.position.z || 0);
        const camDir2 = new THREE.Vector3(); camera.getWorldDirection(camDir2);
        const camLeft2 = new THREE.Vector3().copy(camera.up).cross(camDir2).normalize();
        placeholder.position.add(camLeft2.multiplyScalar(MOSQUE_LEFT_OFFSET));
        placeholder.position.add(camDir2.multiplyScalar(MOSQUE_BACK_OFFSET));
        scene.add(placeholder);
        mosque = placeholder;
        mosqueZ = mosque.position.z;
    });

    gltfLoader.load('models/station.glb', (stg) => {
        const station = stg.scene;
        station.scale.set(0.8, 0.8, 0.8);
        station.rotation.y = Math.PI / 2 + Math.PI;
        station.position.set(walkwayLeft.position.x, walkwayLeft.position.y + (walkwayHeight / 2), mosqueZ);
        scene.add(station);

        const target = station.position.clone();
        const camPos = target.clone().add(new THREE.Vector3(35, 6, 0));
        camera.position.copy(camPos);
        camera.up.set(0, 1, 0);
        camera.lookAt(target);
        controls.target.copy(target);
        controls.update();
        controls.enabled = false;
    });
}