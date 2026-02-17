import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows, resizeSceneToModel, loadStation } from './stationBase.js';

export function createVeroJumboScene(scene, camera, controls) {
    clearScene(scene);
    addLighting(scene);
    controls.enabled = false;

    const ground = createGround(scene);
    const layout = createRoadLayout(scene);
    const { road, walkwayLeft, walkwayExtension, roadWidth, walkwayWidth, walkwayHeight, extensionWidth, roadLength } = layout;

    const applyTex = (len, rw, ww) => applyStationTextures(road, walkwayLeft, walkwayExtension, { length: len, roadW: rw, walkwayW: ww });
    applyTex(roadLength, roadWidth, walkwayWidth);

    const { geo: stripeGeo, mat: stripeMat } = addStripes(scene);
    const grid = addGrid(scene);

    const gltfLoader = new GLTFLoader();
    gltfLoader.load('assets/parking_lot.glb', (gltf) => {
        function setupParkingLot(s) {
            const lot = s.clone();
            lot.scale.set(0.8, 0.8, 0.8);
            lot.rotation.y = -Math.PI / 2;
            lot.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
            return lot;
        }

        const tempLot = setupParkingLot(gltf.scene);
        const bbox = new THREE.Box3().setFromObject(tempLot);
        const size = new THREE.Vector3(); bbox.getSize(size);
        const halfParkingX = size.x / 2;
        const lotDepthZ = size.z;

        const gap = 15;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - halfParkingX - gap;

        tempLot.position.set(targetX, 0.15, 0);
        scene.add(tempLot);

        const parkingFront = setupParkingLot(gltf.scene);
        parkingFront.position.set(targetX, 0.15, lotDepthZ);
        scene.add(parkingFront);

        const parkingBack = setupParkingLot(gltf.scene);
        parkingBack.position.set(targetX, 0.15, -lotDepthZ);
        scene.add(parkingBack);

        gltfLoader.load('assets/condo_nast_building_new_york.glb', (bg) => {
            const building = bg.scene;
            building.scale.set(0.5, 0.5, 0.5);
            building.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
            const bbx = new THREE.Box3().setFromObject(building);
            building.position.set(targetX - 50, -bbx.min.y, 1);
            scene.add(building);
        });

        gltfLoader.load('assets/maybank.glb', (mg) => {
            const maybank = mg.scene;
            maybank.scale.set(30, 30, 30);
            maybank.rotation.y = Math.PI / 2;
            maybank.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
            maybank.position.set(targetX - 45, 0.01, -20);
            scene.add(maybank);
        });

        const worldBbox = new THREE.Box3().setFromObject(tempLot).expandByObject(parkingFront).expandByObject(parkingBack);
        const margin = 60;
        const maxExtX = Math.max(Math.abs(worldBbox.max.x), Math.abs(worldBbox.min.x));
        const maxExtZ = Math.max(Math.abs(worldBbox.max.z), Math.abs(worldBbox.min.z));
        const requiredHalf = Math.max(maxExtX, maxExtZ) + margin;
        const newPlaneSize = Math.max(100, Math.ceil(requiredHalf * 2));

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
        if (walkwayExtension.geometry) walkwayExtension.geometry.dispose();
        walkwayExtension.geometry = new THREE.PlaneGeometry(extensionWidth, actualLen);
        walkwayExtension.rotation.x = -Math.PI / 2;

        applyTex(actualLen, roadWidth, walkwayWidth);

        scene.children = scene.children.filter(c => !c.userData.isStripe);
        const sp = 4, cnt = Math.ceil(actualLen / sp);
        for (let i = -Math.floor(cnt / 2) * sp; i <= Math.floor(cnt / 2) * sp; i += sp) {
            const s = new THREE.Mesh(stripeGeo, stripeMat);
            s.position.set(0, 0.08, i + 0.5);
            s.userData.isStripe = true; scene.add(s);
        }

        loadStation(scene, camera, controls, { walkwayLeft, walkwayHeight });
    });
}