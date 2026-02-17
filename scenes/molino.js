import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows, resizeSceneToModel, loadStation } from './stationBase.js';

export function createMolinoScene(scene, camera, controls) {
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
    gltfLoader.load('./assets/city_building.glb', (gltf) => {
        const building = gltf.scene;
        building.scale.set(0.8, 0.8, 0.8);
        building.rotation.y = -Math.PI / 2;
        enableShadows(building, { roughnessMin: 0.6, metalnessMax: 0.3, envMapIntensity: 0.5 });

        const bbox = new THREE.Box3().setFromObject(building);
        const size = new THREE.Vector3(); bbox.getSize(size);
        const gap = 15;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - 0 - gap;
        building.position.set(targetX, 0.15, -10);
        scene.add(building);

        const building2 = building.clone();
        building2.position.set(targetX, 0.15, -60.3);
        scene.add(building2);

        resizeSceneToModel(building, {
            scene, ground, road, walkwayLeft, walkwayExtension, grid,
            roadWidth, walkwayWidth, extensionWidth, roadLength,
            stripeGeo, stripeMat, applyTextures: applyTex
        });

        loadStation(scene, camera, controls, { walkwayLeft, walkwayHeight });
    });
}