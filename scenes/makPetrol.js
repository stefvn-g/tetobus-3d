import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows, resizeSceneToModel, loadStation } from './stationBase.js';

export function createMakPetrolScene(scene, camera, controls) {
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
    gltfLoader.load('./assets/small_red_gas_station.glb', (gltf) => {
        const gasStation = gltf.scene;
        gasStation.scale.set(2, 2, 2);
        gasStation.rotation.y = 0;
        enableShadows(gasStation, { roughnessMin: 0.6, metalnessMax: 0.3, envMapIntensity: 0.5 });

        const bbox = new THREE.Box3().setFromObject(gasStation);
        const size = new THREE.Vector3(); bbox.getSize(size);
        const halfX = size.x / 2.5;
        const gap = 15;
        const targetX = walkwayLeft.position.x - (walkwayWidth / 2) - halfX - gap;
        gasStation.position.set(targetX, 0.15, 0);
        scene.add(gasStation);

        resizeSceneToModel(gasStation, {
            scene, ground, road, walkwayLeft, walkwayExtension, grid,
            roadWidth, walkwayWidth, extensionWidth, roadLength,
            stripeGeo, stripeMat, applyTextures: applyTex
        });

        gltfLoader.load('models/station.glb', (stg) => {
            const station = stg.scene;
            station.scale.set(0.8, 0.8, 0.8);
            station.rotation.y = Math.PI / 2 + Math.PI;
            enableShadows(station);
            station.position.set(walkwayLeft.position.x, walkwayLeft.position.y + (walkwayHeight / 2), 0);
            scene.add(station);

            gltfLoader.load('assets/mancini_pizzabeer.glb', (pg) => {
                const pizzeria = pg.scene;
                pizzeria.scale.set(4, 4, 4);
                pizzeria.rotation.y = Math.PI / 2;
                enableShadows(pizzeria);
                pizzeria.position.set(walkwayLeft.position.x - 20, walkwayLeft.position.y + (walkwayHeight / 2), 38);
                scene.add(pizzeria);
            });

            const target = station.position.clone();
            const camPos = target.clone().add(new THREE.Vector3(35, 6, 0));
            camera.position.copy(camPos);
            camera.up.set(0, 1, 0);
            camera.lookAt(target);
            controls.target.copy(target);
            controls.update();
        });
    });
}