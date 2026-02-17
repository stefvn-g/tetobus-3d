import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows, loadStation } from './stationBase.js';

export function createSEEUScene(scene, camera, controls) {
    clearScene(scene);
    addLighting(scene);
    controls.enabled = false;

    const ground = createGround(scene, { size: 300 });
    const layout = createRoadLayout(scene, { roadLength: 200 });
    const { road, walkwayLeft, walkwayExtension, roadWidth, walkwayWidth, walkwayHeight, extensionWidth, roadLength } = layout;

    const applyTex = (len, rw, ww) => applyStationTextures(road, walkwayLeft, walkwayExtension, { length: len, roadW: rw, walkwayW: ww });
    applyTex(roadLength, roadWidth, walkwayWidth);

    addStripes(scene, { rangeStart: -100, rangeEnd: 100 });
    addGrid(scene, { size: 300, divisions: 60 });

    const asphaltAreaWidth = 80, asphaltAreaLength = 200;
    const asphaltGeo = new THREE.PlaneGeometry(asphaltAreaWidth, asphaltAreaLength);
    const asphaltMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
    const asphaltArea = new THREE.Mesh(asphaltGeo, asphaltMat);
    asphaltArea.rotation.x = -Math.PI / 2;
    const gap = 15;
    const asphaltTargetX = walkwayLeft.position.x - (walkwayWidth / 2) - (asphaltAreaWidth / 2) - gap;
    asphaltArea.position.set(asphaltTargetX, 0.045, 0);
    asphaltArea.castShadow = true; asphaltArea.receiveShadow = true;
    scene.add(asphaltArea);

    const asphaltCanvas = document.createElement('canvas');
    asphaltCanvas.width = 512; asphaltCanvas.height = 512;
    const asphaltCtx = asphaltCanvas.getContext('2d');
    const asphaltTexture = new THREE.CanvasTexture(asphaltCanvas);
    asphaltTexture.wrapS = asphaltTexture.wrapT = THREE.RepeatWrapping;
    asphaltTexture.anisotropy = 16;

    function drawAsphalt(bg = null) {
        if (bg) asphaltCtx.drawImage(bg, 0, 0, 512, 512);
        else { asphaltCtx.fillStyle = '#333333'; asphaltCtx.fillRect(0, 0, 512, 512); }
        asphaltTexture.needsUpdate = true;
    }
    drawAsphalt();
    const asphaltImg = new Image();
    asphaltImg.src = 'textures/asphalt/asphalt_02_diff_2k.jpg';
    asphaltImg.onload = () => drawAsphalt(asphaltImg);
    asphaltTexture.repeat.set(asphaltAreaWidth / 10, asphaltAreaLength / 10);
    asphaltArea.material.map = asphaltTexture;
    asphaltArea.material.needsUpdate = true;

    const gltfLoader = new GLTFLoader();

    gltfLoader.load('assets/free_basic_campus_scene.glb', (g) => {
        const campus = g.scene; campus.scale.set(80, 80, 80); campus.rotation.y = -Math.PI / 15;
        enableShadows(campus); campus.position.set(-110, 0.05, -80); scene.add(campus);
    });

    gltfLoader.load('assets/restraunt.glb', (g) => {
        const r = g.scene; r.scale.set(1.5, 1.5, 1.5); r.rotation.y = Math.PI / 2;
        enableShadows(r); r.position.set(-75, 0.05, 30); scene.add(r);
    });

    gltfLoader.load('assets/low-poly_cars.glb', (g) => {
        const c = g.scene; c.scale.set(0.2, 0.2, 0.2); c.rotation.y = 7.7;
        enableShadows(c); c.position.set(-75, 0.75, -5); scene.add(c);
    });

    gltfLoader.load('assets/transformer_booth__lowpoly.glb', (g) => {
        const t = g.scene; t.scale.set(0.2, 0.2, 0.2); t.rotation.y = 1.5;
        enableShadows(t); t.position.set(-105, 0.05, 2); scene.add(t);
    });

    gltfLoader.load('assets/weathered_electric_box__game_ready__4k.glb', (g) => {
        const e = g.scene; e.scale.set(5, 5, 5); e.rotation.y = 0;
        enableShadows(e); e.position.set(-103, 0.05, -15); scene.add(e);
    });

    gltfLoader.load('assets/weathered_electric_box__game_ready__4k.glb', (g) => {
        const e2 = g.scene; e2.scale.set(5, 5, 5); e2.rotation.y = 0;
        enableShadows(e2); e2.position.set(-103, 0.05, -22); scene.add(e2);
    });

    [-10, -5, -15, -20, 0, 5, 10, 15].forEach(zPos => {
        gltfLoader.load('assets/fance.glb', (g) => {
            const fence = g.scene; fence.scale.set(2, 2, 2); fence.rotation.y = Math.PI / 2;
            enableShadows(fence); fence.position.set(-97, 0.05, zPos); scene.add(fence);
        });
    });

    loadStation(scene, camera, controls, { walkwayLeft, walkwayHeight });
}