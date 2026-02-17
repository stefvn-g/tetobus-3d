import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows, resizeSceneToModel, loadStation } from './stationBase.js';

export function createDomZaKulturaScene(scene, camera, controls) {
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

    const loader = new GLTFLoader();
    loader.load('assets/abandoned_factory.glb', (gltf) => {
        const factory = gltf.scene;
        factory.scale.set(0.8, 0.8, 0.8);
        factory.rotation.y = -Math.PI / 2;
        enableShadows(factory, { roughnessMin: 0.6, metalnessMax: 0.3, envMapIntensity: 0.5 });

        const bbox = new THREE.Box3().setFromObject(factory);
        const size = new THREE.Vector3(); bbox.getSize(size);
        const halfX = size.x / 2;
        const gap = 15;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - halfX - gap;
        factory.position.set(targetX, 0.15, 0);
        scene.add(factory);

        resizeSceneToModel(factory, {
            scene, ground, road, walkwayLeft, walkwayExtension, grid,
            roadWidth, walkwayWidth, extensionWidth, roadLength,
            stripeGeo, stripeMat, applyTextures: applyTex
        });

        loadStation(scene, camera, controls, { walkwayLeft, walkwayHeight });
    });
}