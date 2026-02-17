import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clearScene, addLighting, createGround, createRoadLayout, applyStationTextures, addStripes, addGrid, enableShadows } from './stationBase.js';

export function createShipadScene(scene, camera, controls) {
    clearScene(scene);
    addLighting(scene);
    controls.enabled = false;

    const ground = createGround(scene, { size: 300 });
    const layout = createRoadLayout(scene, { roadLength: 140, extensionWidth: 50 });
    const { road, walkwayLeft, walkwayExtension, roadWidth, walkwayWidth, walkwayHeight, extensionWidth, roadLength } = layout;

    const applyTex = (len, rw, ww) => applyStationTextures(road, walkwayLeft, walkwayExtension, { length: len, roadW: rw, walkwayW: ww });
    applyTex(roadLength, roadWidth, walkwayWidth);

    addStripes(scene);
    const grid = addGrid(scene, { size: 300, divisions: 150 });

    const stripeGeo = new THREE.BoxGeometry(1.8, 0.02, 0.15);
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.7, metalness: 0.1 });

    const gltfLoader = new GLTFLoader();
    gltfLoader.load('./assets/mancini_pizzabeer.glb', (gltf) => {
        const pizzeria1 = gltf.scene;
        pizzeria1.scale.set(3, 3, 3);
        pizzeria1.rotation.y = 1.6;
        pizzeria1.traverse(c => {
            if (c.isMesh) {
                c.castShadow = true; c.receiveShadow = true;
                if (c.material) { c.material.needsUpdate = true; c.material.roughness = Math.max(c.material.roughness || 0.7, 0.5); c.material.metalness = Math.min(c.material.metalness || 0.1, 0.2); c.material.envMapIntensity = 1.0; }
            }
        });
        pizzeria1.position.set(-40, 0.15, 20);
        scene.add(pizzeria1);

        gltfLoader.load('./assets/mancini_pizzabeer.glb', (g2) => {
            const pizzeria2 = g2.scene; pizzeria2.scale.set(3, 3, 3); pizzeria2.rotation.y = 1.6;
            pizzeria2.traverse(c => {
                if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material) { c.material.needsUpdate = true; c.material.roughness = Math.max(c.material.roughness || 0.7, 0.5); c.material.metalness = Math.min(c.material.metalness || 0.1, 0.2); c.material.envMapIntensity = 1.0; } }
            });
            pizzeria2.position.set(-40, 0.15, -20);
            scene.add(pizzeria2);
        });

        gltfLoader.load('./assets/exterior_building.glb', (g3) => {
            const ext = g3.scene; ext.scale.set(2, 2, 2); ext.rotation.y = 1.6;
            ext.traverse(c => {
                if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; if (c.material) { c.material.needsUpdate = true; c.material.roughness = Math.max(c.material.roughness || 0.7, 0.5); c.material.metalness = Math.min(c.material.metalness || 0.1, 0.2); c.material.envMapIntensity = 1.0; } }
            });
            ext.position.set(-50, 0.15, 0);
            scene.add(ext);
        });

        const bbox = new THREE.Box3().setFromObject(pizzeria1);
        const margin = 4;
        const maxExtX = Math.max(Math.abs(bbox.max.x), Math.abs(bbox.min.x));
        const maxExtZ = Math.max(Math.abs(bbox.max.z), Math.abs(bbox.min.z));
        const requiredHalf = Math.max(maxExtX, maxExtZ) + margin;
        const newPlaneSize = Math.max(30, Math.ceil(requiredHalf * 2));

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

        gltfLoader.load('./assets/stop_bus_ussr.glb', (stg) => {
            const station = stg.scene;
            station.scale.set(1.5, 1.5, 1.5);
            station.rotation.y = Math.PI / 2;
            enableShadows(station);
            station.position.set(-30, 0.1, 0);
            scene.add(station);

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