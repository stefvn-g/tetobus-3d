import * as THREE from 'three';

export { createDomZaKulturaScene } from './scenes/domZaKultura.js';
export { createSharenaDzamijaScene } from './scenes/sharenaDzamija.js';
export { createVeroJumboScene } from './scenes/veroJumbo.js';
export { createMakPetrolScene } from './scenes/makPetrol.js';
export { createSEEUScene } from './scenes/seeu.js';
export { createPalmaMallScene } from './scenes/palmaMall.js';
export { createMolinoScene } from './scenes/molino.js';
export { createShipadScene } from './scenes/shipad.js';

export function createDefaultStationScene(scene, name) {
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({ color: 0x444444 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(10, 20, 10),
        new THREE.MeshStandardMaterial({ color: 0x888888 })
    );
    box.position.y = 10;
    scene.add(box);
}