import * as THREE from 'three';

export function createRoadTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    function draw(bg = null) {
        if (bg) ctx.drawImage(bg, 0, 0, 512, 512);
        else { ctx.fillStyle = '#333333'; ctx.fillRect(0, 0, 512, 512); }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(250, 0, 12, 256);
        texture.needsUpdate = true;
    }
    draw();
    const img = new Image(); img.src = 'textures/asphalt/asphalt_02_diff_2k.jpg';
    img.onload = () => draw(img);
    return texture;
}

export function createSidewalkTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 16;
    function draw(bg = null) {
        if (bg) ctx.drawImage(bg, 0, 0, 512, 512);
        else {
            ctx.fillStyle = '#999999'; ctx.fillRect(0, 0, 512, 512);
            ctx.fillStyle = '#888888';
            for (let i = 0; i < 5000; i++) ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
            ctx.strokeStyle = '#777777'; ctx.lineWidth = 4; ctx.beginPath();
            for (let y = 0; y <= 512; y += 64) { ctx.moveTo(0, y); ctx.lineTo(512, y); }
            ctx.moveTo(256, 0); ctx.lineTo(256, 512); ctx.stroke();
        }
        texture.needsUpdate = true;
    }
    draw();
    const img = new Image(); img.src = 'textures/sidewalk/concrete_pavement_02_diff_2k.jpg';
    img.onload = () => draw(img);
    return texture;
}

export function createDividerTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    function draw(bg = null) {
        if (bg) ctx.drawImage(bg, 0, 0, 64, 512);
        else {
            ctx.fillStyle = '#777777'; ctx.fillRect(0, 0, 64, 512);
            ctx.fillStyle = '#555555';
            for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 64, 2);
            ctx.fillStyle = '#666666';
            for (let i = 0; i < 200; i++) ctx.fillRect(Math.random() * 64, Math.random() * 512, 2, 2);
        }
        texture.needsUpdate = true;
    }
    draw();
    const img = new Image(); img.src = 'textures/curb/concrete_tiles_02_diff_2k.jpg';
    img.onload = () => draw(img);
    return texture;
}

export function smoothPath(points, iterations = 1) {
    let cur = points.map(p => p.clone());
    for (let k = 0; k < iterations; k++) {
        const next = [];
        const len = cur.length;
        for (let i = 0; i < len; i++) {
            const prev = cur[(i - 1 + len) % len];
            const curr = cur[i];
            const nx = cur[(i + 1) % len];
            next.push(new THREE.Vector3((prev.x+curr.x+nx.x)/3, (prev.y+curr.y+nx.y)/3, (prev.z+curr.z+nx.z)/3));
        }
        cur = next;
    }
    return cur;
}

export function fixOverlaps(points, minDistance = 17, iterations = 10) {
    const len = points.length;
    const protectedCount = 20;
    for (let iter = 0; iter < iterations; iter++) {
        for (let i = 0; i < len; i++) {
            if (i < protectedCount || i > len - protectedCount) continue;
            for (let j = i + 1; j < len; j++) {
                if (j < protectedCount || j > len - protectedCount) continue;
                let idxDiff = Math.abs(i - j);
                if (idxDiff > len / 2) idxDiff = len - idxDiff;
                if (idxDiff < 15) continue;
                const p1 = points[i], p2 = points[j];
                const d2 = (p1.x - p2.x) ** 2 + (p1.z - p2.z) ** 2;
                if (d2 < minDistance * minDistance) {
                    const dist = Math.sqrt(d2);
                    const overlap = minDistance - dist;
                    let dx = p1.x - p2.x, dz = p1.z - p2.z;
                    if (dist > 0.001) { dx /= dist; dz /= dist; } else { dx = 1; dz = 0; }
                    const sx = dx * overlap * 0.25, sz = dz * overlap * 0.25;
                    p1.x += sx; p1.z += sz; p2.x -= sx; p2.z -= sz;
                }
            }
        }
    }
    return points;
}

export function createBandFromPoints(points, innerOffset, outerOffset, y = 0.0, uvScale = 1.0, material) {
    const len = points.length;
    const positions = [], uvs = [], indices = [];
    let vAccum = 0;
    const lastTan = new THREE.Vector2(1, 0);
    const lastNorm = new THREE.Vector2(0, 1);

    for (let i = 0; i < len; i++) {
        const prev = points[(i - 1 + len) % len];
        const curr = points[i];
        const next = points[(i + 1) % len];
        const t1 = new THREE.Vector2(curr.x - prev.x, curr.z - prev.z);
        const t2 = new THREE.Vector2(next.x - curr.x, next.z - curr.z);
        const tan = t1.add(t2);
        if (tan.lengthSq() > 1e-6) {
            tan.normalize();
            if (tan.dot(lastTan) < 0) tan.multiplyScalar(-1);
            lastTan.copy(tan);
            const n = new THREE.Vector2(-tan.y, tan.x);
            if (n.dot(lastNorm) < 0) n.multiplyScalar(-1);
            lastNorm.copy(n);
        }
        const nx = lastNorm.x, nz = lastNorm.y;
        positions.push(curr.x + nx*innerOffset, curr.y + y, curr.z + nz*innerOffset);
        positions.push(curr.x + nx*outerOffset, curr.y + y, curr.z + nz*outerOffset);
        if (i > 0) vAccum += curr.distanceTo(points[i - 1]);
        const v = vAccum / uvScale;
        uvs.push(0, v, 1, v);
    }

    for (let i = 0; i < len; i++) {
        const i0 = i*2, i1 = i0+1, n0 = ((i+1)%len)*2, n1 = n0+1;
        indices.push(i0, i1, n0, i1, n1, n0);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return new THREE.Mesh(geom, material);
}

export function createTexturedRoad(curve, routePoints) {
    const texture = createRoadTexture();
    const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.FrontSide, roughness: 0.8 });
    const pts = routePoints ?? curve.getSpacedPoints(Math.max(1500, Math.floor(curve.getLength() / 2)));
    return createBandFromPoints(pts, -6, +6, 0.2, 40, material);
}

export function createDivider(curve, routePoints) {
    const texture = createDividerTexture();
    const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.FrontSide, roughness: 0.8, color: 0xffffff });
    const pts = routePoints ?? curve.getSpacedPoints(Math.max(1500, Math.floor(curve.getLength() / 2)));
    return createBandFromPoints(pts, +6.0, +7.0, 0.35, 2, material);
}

export function createSidewalk(curve, routePoints) {
    const texture = createSidewalkTexture();
    const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.FrontSide, roughness: 0.9, color: 0xcccccc });
    const pts = routePoints ?? curve.getSpacedPoints(Math.max(1500, Math.floor(curve.getLength() / 2)));
    return createBandFromPoints(pts, +7.0, +10.5, 0.35, 5, material);
}