import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createDomZaKulturaScene, createSharenaDzamijaScene, createVeroJumboScene, createMakPetrolScene, createSEEUScene, createPalmaMallScene, createMolinoScene, createShipadScene, createDefaultStationScene } from './stationScenes.js';
import { SAVED_ROUTE } from './routeData.js';
import { STATIONS, generateFullSchedule, getSmoothCurrentMin, formatTime, getBusT, updateBusStatus } from './schedule.js';
import { smoothPath, fixOverlaps, createTexturedRoad, createDivider, createSidewalk } from './roadBuilder.js';
import { createStationSelect, createTooltip, createBackButton, createCamToggleBtn, createClockDiv, createInfoDiv } from './ui.js';
import { createMinimap, updateMinimap } from './minimap.js';
import { loadBuildingModels, loadBuildingsFromJSON } from './buildings.js';

const ZOOM = 17;
const MIN_X = 73166, MAX_X = 73179;
const MIN_Y = 48648, MAX_Y = 48664;
const R_EARTH = 6378137;
const WORLD_SIZE = 2 * Math.PI * R_EARTH;
const TILE_SIZE = WORLD_SIZE / Math.pow(2, ZOOM);
const MAP_WIDTH = (MAX_X - MIN_X) * TILE_SIZE;
const MAP_HEIGHT = (MAX_Y - MIN_Y) * TILE_SIZE;

const MAP_BOUNDS = {
    minX: -200, maxX: MAP_WIDTH + 200,
    minZ: -200, maxZ: MAP_HEIGHT + 200
};

const BUS_SCALE = 5;
const BUS_Y_OFFSET = -4.8;
const BUS_LANE_OFFSET = 3.5;
const STATION_ROAD_OFFSET = 12;
const STATION_LABEL_HEIGHT = 55;
const STATION_BEAM_HEIGHT = 25;

const WHEEL_NAMES = [
    'Circle038_Material037_0','Circle039_Material036_0','Circle022_Material033_0',
    'Circle027_Material036_0','Circle007_Material037_0','Circle025_Material057_0',
    'Circle026_Material036_0','Circle009_Material037_0','Circle023_Material033_0',
    'Circle021_Material033_0','Circle004_Material036_0','Circle036_Material037_0'
];

const mapScene = new THREE.Scene();
mapScene.background = new THREE.Color(0xaaccff);

const stationScene = new THREE.Scene();
stationScene.background = new THREE.Color(0x222222);

let activeScene = mapScene;

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 20000);
camera.position.set(0, 500, 500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new MapControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.1;
controls.minDistance = 10;
controls.maxDistance = 2000;

const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
mapScene.add(hemi);
const dir = new THREE.DirectionalLight(0xffffff, 1.5);
dir.position.set(1000, 2000, 500);
dir.castShadow = true;
dir.shadow.mapSize.set(2048, 2048);
mapScene.add(dir);

const stationHemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.5);
stationScene.add(stationHemi);
const stationDir = new THREE.DirectionalLight(0xffffff, 1.0);
stationDir.position.set(10, 20, 10);
stationScene.add(stationDir);

const mapGroup = new THREE.Group();
mapScene.add(mapGroup);

function initTerrain() {
    const loader = new THREE.TextureLoader();
    const texture = loader.load('textures/rocky-terrain/rocky_terrain_02_diff_2k.jpg');
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(100, 100);
    texture.colorSpace = THREE.SRGBColorSpace;
    const terrain = new THREE.Mesh(
        new THREE.PlaneGeometry(20000, 20000),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, color: 0x888888 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.5;
    terrain.receiveShadow = true;
    mapScene.add(terrain);
}

let bus = null;
let busWheels = [];
let lastBusPos = null;
let routeCurve = null;
let routePoints = null;
const stationMeshes = [];

function initRoad() {
    let processedPoints = smoothPath(SAVED_ROUTE, 1);
    processedPoints = fixOverlaps(processedPoints, 17, 20);

    routeCurve = new THREE.CatmullRomCurve3(processedPoints);
    routeCurve.closed = true;
    routePoints = routeCurve.getSpacedPoints(1600);

    mapScene.add(createTexturedRoad(routeCurve, routePoints));
    mapScene.add(createDivider(routeCurve, routePoints));
    mapScene.add(createSidewalk(routeCurve, routePoints));

    const loader = new GLTFLoader();

    loader.load('models/bus.glb', (gltf) => {
        const rawModel = gltf.scene;
        busWheels = [];

        const fixPivot = (mesh) => {
            if (!mesh.isMesh || !mesh.geometry) return;
            mesh.geometry.computeBoundingBox();
            const center = new THREE.Vector3();
            mesh.geometry.boundingBox.getCenter(center);
            if (center.lengthSq() < 0.001) return;
            mesh.geometry.translate(-center.x, -center.y, -center.z);
            mesh.position.add(center);
        };

        rawModel.traverse(child => {
            if (child.isMesh && WHEEL_NAMES.includes(child.name)) busWheels.push(child);
        });
        busWheels.forEach(fixPivot);

        rawModel.position.set(0, 0, 0);
        rawModel.rotation.set(0, 0, 0);
        rawModel.scale.set(BUS_SCALE, BUS_SCALE, BUS_SCALE);

        const busModelRoot = new THREE.Group();
        busModelRoot.add(rawModel);

        const busContainer = new THREE.Group();
        busContainer.add(busModelRoot);

        const headlight = new THREE.SpotLight(0xffffff, 2);
        headlight.position.set(0, 2, 0);
        headlight.target.position.set(0, 0, 20);
        headlight.angle = Math.PI / 6;
        headlight.penumbra = 0.2;
        headlight.distance = 60;
        headlight.castShadow = true;
        busContainer.add(headlight);
        busContainer.add(headlight.target);

        bus = busContainer;
        mapScene.add(bus);
    }, undefined, () => {
        bus = new THREE.Mesh(
            new THREE.BoxGeometry(4.5, 4, 12),
            new THREE.MeshStandardMaterial({ color: 0xffaa00 })
        );
        mapScene.add(bus);
    });

    loader.load('models/station.glb', (gltf) => {
        const stationModel = gltf.scene;
        STATIONS.forEach(s => {
            const pt = routeCurve.getPointAt(s.t);
            const tangent = routeCurve.getTangentAt(s.t).normalize();
            const up = new THREE.Vector3(0, 1, 0);
            const right = new THREE.Vector3().crossVectors(tangent, up).multiplyScalar(STATION_ROAD_OFFSET);

            const instance = stationModel.clone();
            instance.position.copy(pt).add(right);
            instance.position.y = 0;
            instance.lookAt(pt);
            instance.scale.set(0.8, 0.8, 0.8);
            instance.rotateY(Math.PI);
            mapScene.add(instance);

            const beam = new THREE.Mesh(
                new THREE.CylinderGeometry(5, 5, 50, 8),
                new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.1 })
            );
            beam.position.copy(instance.position);
            beam.position.y += STATION_BEAM_HEIGHT;
            mapScene.add(beam);

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = 512; canvas.height = 128;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(0, 0, 512, 128);
            ctx.font = 'bold 48px Arial';
            ctx.fillStyle = 'white';
            ctx.textAlign = 'center';
            ctx.fillText(s.name, 256, 80);
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
            sprite.position.copy(instance.position);
            sprite.position.y += STATION_LABEL_HEIGHT;
            sprite.scale.set(20, 5, 1);
            mapScene.add(sprite);

            const hitBox = new THREE.Mesh(
                new THREE.BoxGeometry(2, 3, 3),
                new THREE.MeshBasicMaterial({ visible: false })
            );
            hitBox.position.copy(instance.position);
            hitBox.position.y += 1;
            hitBox.userData = {
                name: s.name,
                t: s.t,
                roadPosition: pt.clone(),
                stationPosition: instance.position.clone()
            };
            mapScene.add(hitBox);
            stationMeshes.push(hitBox);
        });
    });
}

const stationSelect = createStationSelect();
const tooltip = createTooltip();
const clockDiv = createClockDiv();
const infoDiv = createInfoDiv();
const { uiContainer, camToggleBtn } = createCamToggleBtn();
const backBtn = createBackButton(() => returnToMap());
const { canvas: minimapCanvas, ctx: minimapCtx, busIndicator } = createMinimap();

let isFollowingBus = false;

camToggleBtn.onclick = () => {
    isFollowingBus = !isFollowingBus;
    if (isFollowingBus) {
        camToggleBtn.innerText = "Free Roam";
        camToggleBtn.style.background = '#ffaa00';
        camToggleBtn.style.color = 'white';
        camToggleBtn.style.border = '2px solid white';
    } else {
        camToggleBtn.innerText = "Follow Bus";
        camToggleBtn.style.background = 'white';
        camToggleBtn.style.color = 'black';
        camToggleBtn.style.border = '2px solid #333';
    }
};

stationSelect.addEventListener('change', (e) => {
    focusOnStation(e.target.value);
    stationSelect.value = "";
    e.target.blur();
});

let isTransitioning = false, transitionStart = 0;
const transitionDuration = 1500;
const startCamPos = new THREE.Vector3(), endCamPos = new THREE.Vector3();
const startTarget = new THREE.Vector3(), endTarget = new THREE.Vector3();

let isFlying = false, flyStartTime = 0;
const flyDuration = 2000;
const flyStartCam = new THREE.Vector3(), flyEndCam = new THREE.Vector3();
const flyStartTarget = new THREE.Vector3(), flyEndTarget = new THREE.Vector3();

const savedMapState = { position: new THREE.Vector3(), target: new THREE.Vector3() };

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredStation = null;

const STATION_SCENE_CREATORS = {
    "Dom za Kultura": createDomZaKulturaScene,
    "Sharena Dzamija": createSharenaDzamijaScene,
    "Vero": createVeroJumboScene,
    "Mak Petrol": createMakPetrolScene,
    "SEEU": createSEEUScene,
    "Palma Mall": createPalmaMallScene,
    "Molino": createMolinoScene,
    "Shipad": createShipadScene
};

function flyTo(camPos, lookAt) {
    isFlying = true;
    flyStartTime = performance.now();
    flyStartCam.copy(camera.position);
    flyEndCam.copy(camPos);
    flyStartTarget.copy(controls.target);
    flyEndTarget.copy(lookAt);
}

function focusOnStation(name) {
    const matches = stationMeshes.filter(m => m.userData.name === name);
    if (matches.length === 0) return;
    let mesh = matches[0];
    if (matches.length > 1) {
        const pref = matches.find(m => m.userData.t >= 0.49);
        if (pref) mesh = pref;
    }
    isFollowingBus = false;
    camToggleBtn.innerText = "Follow Bus";
    camToggleBtn.style.background = 'white';
    camToggleBtn.style.color = 'black';
    flyTo(mesh.position.clone().add(new THREE.Vector3(0, 150, 150)), mesh.position.clone());
}

function startCameraTransition(stationMesh) {
    isFollowingBus = false;
    isFlying = false;
    camToggleBtn.innerText = "Follow Bus";
    camToggleBtn.style.background = 'white';
    camToggleBtn.style.color = 'black';
    isTransitioning = true;
    transitionStart = performance.now();
    savedMapState.position.copy(camera.position);
    savedMapState.target.copy(controls.target);
    startCamPos.copy(camera.position);
    startTarget.copy(controls.target);
    endTarget.copy(stationMesh.userData.stationPosition);
    endTarget.y += 2;
    endCamPos.copy(stationMesh.userData.roadPosition);
    endCamPos.y += 3;
}

function enterStationView(stationName) {
    activeScene = stationScene;
    stationSelect.style.display = 'none';
    backBtn.style.display = 'block';
    clockDiv.style.display = 'none';
    tooltip.style.display = 'none';
    uiContainer.style.display = 'none';
    while (stationScene.children.length > 2) stationScene.remove(stationScene.children[2]);

    const creator = STATION_SCENE_CREATORS[stationName];
    if (creator) {
        creator(stationScene, camera, controls);
    } else {
        createDefaultStationScene(stationScene, stationName);
        camera.position.set(30, 20, 30);
        controls.target.set(0, 10, 0);
        controls.update();
    }
}

function returnToMap() {
    activeScene = mapScene;
    backBtn.style.display = 'none';
    stationSelect.style.display = 'block';
    clockDiv.style.display = 'block';
    uiContainer.style.display = 'flex';
    controls.enabled = true;
    camera.position.copy(savedMapState.position);
    controls.target.copy(savedMapState.target);
    controls.update();
    hoveredStation = null;
    tooltip.style.display = 'none';
}

function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

window.addEventListener('mousemove', (event) => {
    if (activeScene !== mapScene) return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    tooltip.style.left = (event.clientX + 15) + 'px';
    tooltip.style.top = (event.clientY + 15) + 'px';
});

window.addEventListener('click', (event) => {
    if (event.target.tagName === 'BUTTON') return;
    if (activeScene !== mapScene) return;
    if (hoveredStation && !isTransitioning) startCameraTransition(hoveredStation);
});

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

(async () => {
    initRoad();
    initTerrain();
    loadBuildingModels(MAP_WIDTH, MAP_HEIGHT);
    await loadBuildingsFromJSON(mapScene);

    const currentMin = getSmoothCurrentMin();
    if (routeCurve) {
        const t = getBusT(currentMin);
        const startPos = routeCurve.getPointAt(t);
        controls.target.copy(startPos);
        camera.position.set(startPos.x, 80, startPos.z + 80);
        controls.update();
        updateBusStatus(t, infoDiv);
        lastBusPos = startPos.clone();
    }
})();

function updateBusPosition(currentMin) {
    if (!bus || !routeCurve) return null;

    const t = getBusT(currentMin);
    updateBusStatus(t, infoDiv);
    const pos = routeCurve.getPointAt(t);

    if (lastBusPos) {
        const dist = pos.distanceTo(lastBusPos);
        if (dist < 50) {
            const rotAmt = (dist / 2.0) * 10;
            busWheels.forEach(w => { w.rotation.z += rotAmt; });
        }
    }
    lastBusPos = pos.clone();

    const tangent = routeCurve.getTangentAt(t).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const busPos = pos.clone().add(right.multiplyScalar(BUS_LANE_OFFSET));
    bus.position.copy(busPos);
    bus.position.y = BUS_Y_OFFSET;

    const forward = tangent.clone().normalize();
    const upVec = new THREE.Vector3(0, 1, 0);
    const rightVec = new THREE.Vector3().crossVectors(upVec, forward).normalize();
    const correctedUp = new THREE.Vector3().crossVectors(forward, rightVec).normalize();
    const m = new THREE.Matrix4();
    m.makeBasis(rightVec, correctedUp, forward);
    bus.quaternion.setFromRotationMatrix(m);

    return { t, busPos, tangent };
}

function updateFollowCamera(busPos, tangent) {
    if (!isFollowingBus || isTransitioning || activeScene !== mapScene) return;
    const fwd = tangent.clone().normalize();
    const desiredCam = busPos.clone().add(fwd.clone().multiplyScalar(-25)).add(new THREE.Vector3(0, 8, 0));
    camera.position.lerp(desiredCam, 0.05);
    controls.target.lerp(busPos.clone().add(fwd.multiplyScalar(15)), 0.05);
}

function clampCameraToBounds() {
    if (activeScene !== mapScene || isFollowingBus || isTransitioning || isFlying) return;
    controls.target.x = Math.max(MAP_BOUNDS.minX, Math.min(MAP_BOUNDS.maxX, controls.target.x));
    controls.target.z = Math.max(MAP_BOUNDS.minZ, Math.min(MAP_BOUNDS.maxZ, controls.target.z));
    camera.position.x = Math.max(MAP_BOUNDS.minX - 1000, Math.min(MAP_BOUNDS.maxX + 1000, camera.position.x));
    camera.position.z = Math.max(MAP_BOUNDS.minZ - 1000, Math.min(MAP_BOUNDS.maxZ + 1000, camera.position.z));
}

function updateFlyAnimation() {
    if (!isFlying || activeScene !== mapScene) return;
    const progress = Math.min((performance.now() - flyStartTime) / flyDuration, 1);
    const ease = easeInOutCubic(progress);
    camera.position.lerpVectors(flyStartCam, flyEndCam, ease);
    controls.target.lerpVectors(flyStartTarget, flyEndTarget, ease);
    if (progress >= 1) isFlying = false;
}

function updateStationHover() {
    if (isTransitioning || activeScene !== mapScene) return;

    raycaster.setFromCamera(mouse, camera);
    const ints = raycaster.intersectObjects(stationMeshes);
    if (ints.length > 0) {
        const hit = ints[0].object;
        if (hoveredStation !== hit) {
            if (hoveredStation) {
                hoveredStation.scale.set(1, 1, 1);
                hoveredStation.material.color.setHex(0xff0000);
            }
            hoveredStation = hit;
            hoveredStation.scale.set(1.5, 1.5, 1.5);
            hoveredStation.material.color.setHex(0xffff00);
            tooltip.style.display = 'block';
            tooltip.innerText = hoveredStation.userData.name;
            document.body.style.cursor = 'pointer';
        }
    } else if (hoveredStation) {
        hoveredStation.scale.set(1, 1, 1);
        hoveredStation.material.color.setHex(0xff0000);
        hoveredStation = null;
        tooltip.style.display = 'none';
        document.body.style.cursor = 'default';
    }
}

function updateStationTransition() {
    if (!isTransitioning) return;
    const progress = Math.min((performance.now() - transitionStart) / transitionDuration, 1);
    const ease = easeInOutCubic(progress);
    camera.position.lerpVectors(startCamPos, endCamPos, ease);
    controls.target.lerpVectors(startTarget, endTarget, ease);
    if (progress >= 1) {
        isTransitioning = false;
        enterStationView(hoveredStation.userData.name);
    }
}

function animate() {
    requestAnimationFrame(animate);

    const currentMin = getSmoothCurrentMin();
    clockDiv.innerHTML = formatTime(currentMin);

    const busState = updateBusPosition(currentMin);

    if (busState) updateFollowCamera(busState.busPos, busState.tangent);
    clampCameraToBounds();
    updateFlyAnimation();

    updateStationHover();
    updateStationTransition();

    updateMinimap(minimapCtx, busIndicator, bus, routeCurve, routePoints);

    controls.update();
    renderer.render(activeScene, camera);
}
animate();