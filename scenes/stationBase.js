import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function clearScene(scene) {
    while (scene.children.length > 0) {
        const child = scene.children[0];
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
        }
        scene.remove(child);
    }
}

export function addLighting(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const sun = new THREE.DirectionalLight(0xfff4e6, 1.2);
    sun.position.set(50, 80, 30);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 0.1, far: 200 });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0001;
    scene.add(sun);

    scene.add(new THREE.HemisphereLight(0x87ceeb, 0x544a3a, 0.6));

    const fill = new THREE.DirectionalLight(0xffffff, 0.2);
    fill.position.set(-30, 10, -30);
    scene.add(fill);

    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 50, 200);
}

export function createGround(scene, { size = 30, color = '#2b2b2b' } = {}) {
    const geo = new THREE.PlaneGeometry(size, size);
    const mat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9, metalness: 0.0 });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    scene.add(ground);
    return ground;
}

export function createRoadLayout(scene, {
    roadLength = 60, roadWidth = 50, roadHeight = 0.1,
    walkwayWidth = 6, walkwayHeight = 0.1, extensionWidth = 20
} = {}) {
    const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength);
    const roadMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.051;
    road.castShadow = true;
    road.receiveShadow = true;
    scene.add(road);

    const wGeo = new THREE.PlaneGeometry(walkwayWidth, roadLength);
    const wMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide });

    const walkwayLeft = new THREE.Mesh(wGeo.clone(), wMat.clone());
    walkwayLeft.rotation.x = -Math.PI / 2;
    walkwayLeft.position.x = -((roadWidth / 2) + (walkwayWidth / 2));
    walkwayLeft.position.y = 0.041;
    walkwayLeft.castShadow = true;
    walkwayLeft.receiveShadow = true;
    scene.add(walkwayLeft);

    const extGeo = new THREE.PlaneGeometry(extensionWidth, roadLength);
    const walkwayExtension = new THREE.Mesh(extGeo, wMat.clone());
    walkwayExtension.rotation.x = -Math.PI / 2;
    walkwayExtension.position.x = walkwayLeft.position.x - (walkwayWidth / 2) - (extensionWidth / 2);
    walkwayExtension.position.y = 0.041;
    walkwayExtension.castShadow = true;
    walkwayExtension.receiveShadow = true;
    scene.add(walkwayExtension);

    return { road, walkwayLeft, walkwayExtension, roadWidth, roadHeight, walkwayWidth, walkwayHeight, extensionWidth, roadLength };
}

export function applyStationTextures(road, walkwayLeft, walkwayExtension, { length, roadW, walkwayW, drawRoadLine = true }) {
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512; roadCanvas.height = 512;
    const roadCtx = roadCanvas.getContext('2d');
    const roadTexture = new THREE.CanvasTexture(roadCanvas);
    roadTexture.wrapS = roadTexture.wrapT = THREE.RepeatWrapping;
    roadTexture.anisotropy = 16;

    function drawRoad(bg = null) {
        if (bg) roadCtx.drawImage(bg, 0, 0, 512, 512);
        else { roadCtx.fillStyle = '#333333'; roadCtx.fillRect(0, 0, 512, 512); }
        if (drawRoadLine) { roadCtx.fillStyle = '#ffffff'; roadCtx.fillRect(250, 0, 12, 256); }
        roadTexture.needsUpdate = true;
    }
    drawRoad();
    const roadImg = new Image();
    roadImg.src = 'textures/asphalt/asphalt_02_diff_2k.jpg';
    roadImg.onload = () => drawRoad(roadImg);

    roadTexture.repeat.set(roadW / 10, length / 10);
    road.material.map = roadTexture;
    road.material.needsUpdate = true;

    const walkCanvas = document.createElement('canvas');
    walkCanvas.width = 512; walkCanvas.height = 512;
    const walkCtx = walkCanvas.getContext('2d');
    const walkTexture = new THREE.CanvasTexture(walkCanvas);
    walkTexture.wrapS = walkTexture.wrapT = THREE.RepeatWrapping;
    walkTexture.anisotropy = 16;

    function drawWalk(bg = null) {
        if (bg) { walkCtx.drawImage(bg, 0, 0, 512, 512); }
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
    const walkImg = new Image();
    walkImg.src = 'textures/sidewalk/concrete_pavement_02_diff_2k.jpg';
    walkImg.onload = () => drawWalk(walkImg);

    walkTexture.repeat.set(walkwayW / 3, length / 10);
    walkwayLeft.material.map = walkTexture;
    walkwayLeft.material.needsUpdate = true;

    if (walkwayExtension) {
        const tc = walkTexture.clone(); tc.needsUpdate = true;
        walkwayExtension.material.map = tc;
        walkwayExtension.material.needsUpdate = true;
    }
}

export function addStripes(scene, { rangeStart = -14, rangeEnd = 14, spacing = 4, y = 0.08 } = {}) {
    const geo = new THREE.BoxGeometry(1.8, 0.02, 0.15);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.7, metalness: 0.1 });
    for (let i = rangeStart; i <= rangeEnd; i += spacing) {
        const s = new THREE.Mesh(geo, mat);
        s.position.set(0, y, i + 0.5);
        s.userData.isStripe = true;
        scene.add(s);
    }
    return { geo, mat };
}

export function addGrid(scene, { size = 30, divisions = 30 } = {}) {
    const grid = new THREE.GridHelper(size, divisions, '#444444', '#a0a0a0');
    grid.position.y = 0.001;
    grid.material.opacity = 0.15;
    grid.material.transparent = true;
    scene.add(grid);
    return grid;
}

export function enableShadows(model, { roughnessMin = 0.5, metalnessMax = 0.4, envMapIntensity = null } = {}) {
    model.traverse(child => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
            child.material.roughness = Math.max(child.material.roughness || 0.7, roughnessMin);
            child.material.metalness = Math.min(child.material.metalness || 0.2, metalnessMax);
            if (envMapIntensity !== null) child.material.envMapIntensity = envMapIntensity;
        }
    });
}

export function resizeSceneToModel(model, {
    scene, ground, road, walkwayLeft, walkwayExtension, grid,
    roadWidth, walkwayWidth, extensionWidth, roadLength,
    stripeGeo, stripeMat, margin = 4, minPlaneSize = 30,
    applyTextures
}) {
    const bbox = new THREE.Box3().setFromObject(model);
    const maxExtX = Math.max(Math.abs(bbox.max.x), Math.abs(bbox.min.x));
    const maxExtZ = Math.max(Math.abs(bbox.max.z), Math.abs(bbox.min.z));
    const requiredHalf = Math.max(maxExtX, maxExtZ) + margin;
    const newPlaneSize = Math.max(minPlaneSize, Math.ceil(requiredHalf * 2));

    if (ground.geometry) ground.geometry.dispose();
    ground.geometry = new THREE.PlaneGeometry(newPlaneSize, newPlaneSize);

    scene.remove(grid);
    const newGrid = new THREE.GridHelper(newPlaneSize, Math.max(2, Math.ceil(newPlaneSize)), '#444444', '#a0a0a0');
    newGrid.position.y = 0.001; newGrid.material.opacity = 0.15; newGrid.material.transparent = true;
    scene.add(newGrid);

    const actualLen = Math.max(newPlaneSize, roadLength);

    if (road.geometry) road.geometry.dispose();
    road.geometry = new THREE.PlaneGeometry(roadWidth, actualLen);
    road.rotation.x = -Math.PI / 2;

    if (walkwayLeft.geometry) walkwayLeft.geometry.dispose();
    walkwayLeft.geometry = new THREE.PlaneGeometry(walkwayWidth, actualLen);
    walkwayLeft.rotation.x = -Math.PI / 2;

    if (walkwayExtension && walkwayExtension.geometry) {
        walkwayExtension.geometry.dispose();
        walkwayExtension.geometry = new THREE.PlaneGeometry(extensionWidth, actualLen);
        walkwayExtension.rotation.x = -Math.PI / 2;
    }

    applyTextures(actualLen, roadWidth, walkwayWidth);

    scene.children = scene.children.filter(c => !c.userData.isStripe);
    const stripeSpacing = 4;
    const stripeCount = Math.ceil(actualLen / stripeSpacing);
    for (let i = -Math.floor(stripeCount / 2) * stripeSpacing; i <= Math.floor(stripeCount / 2) * stripeSpacing; i += stripeSpacing) {
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.set(0, 0.08, i + 0.5);
        stripe.userData.isStripe = true;
        scene.add(stripe);
    }

    return { newPlaneSize, actualLen };
}

export function loadStation(scene, camera, controls, {
    walkwayLeft, walkwayHeight, stationZ = 0,
    modelPath = 'models/station.glb',
    stationScale = [0.8, 0.8, 0.8],
    stationRotationY = Math.PI / 2 + Math.PI,
    stationPos = null,
    cameraOffset = new THREE.Vector3(35, 6, 0)
} = {}) {
    const loader = new GLTFLoader();
    loader.load(modelPath, (stg) => {
        const station = stg.scene;
        station.scale.set(...stationScale);
        station.rotation.y = stationRotationY;
        enableShadows(station);

        if (stationPos) {
            station.position.copy(stationPos);
        } else {
            station.position.set(walkwayLeft.position.x, walkwayLeft.position.y + (walkwayHeight / 2), stationZ);
        }
        scene.add(station);

        const target = station.position.clone();
        const camPos = target.clone().add(cameraOffset);
        camera.position.copy(camPos);
        camera.up.set(0, 1, 0);
        camera.lookAt(target);
        controls.target.copy(target);
        controls.update();
    });
}