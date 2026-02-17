import { STATIONS } from './schedule.js';
import { getBusT, getSmoothCurrentMin } from './schedule.js';

let hoveredMinimapStation = null;

let _bus = null;
let _routeCurve = null;
let _cosA = 1;
let _sinA = 0;
let _currentT = 0;
let _scale = 0.4;

export function createMinimap() {
    const container = document.createElement('div');
    Object.assign(container.style, {
        position: 'fixed', bottom: '20px', right: '20px', width: '220px', height: '220px',
        background: 'rgba(0,0,0,0.7)', border: '4px solid rgba(255,255,255,0.9)', borderRadius: '50%',
        overflow: 'hidden', zIndex: '100',
        boxShadow: '0 0 30px rgba(0,0,0,0.9), inset 0 0 20px rgba(0,0,0,0.5)'
    });
    document.body.appendChild(container);

    const canvas = document.createElement('canvas');
    canvas.width = 220; canvas.height = 220;
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const busIndicator = document.createElement('div');
    Object.assign(busIndicator.style, {
        position: 'absolute', left: '50%', top: '50%', width: '12px', height: '12px',
        background: 'linear-gradient(135deg, #ffaa00 0%, #ff6600 100%)', borderRadius: '50%',
        transform: 'translate(-50%, -50%)', zIndex: '102', border: '2px solid white',
        boxShadow: '0 0 10px rgba(255,170,0,1), inset 0 0 5px rgba(255,255,255,0.5)'
    });
    container.appendChild(busIndicator);

    const tooltip = document.createElement('div');
    Object.assign(tooltip.style, {
        position: 'absolute', bottom: '-40px', left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(0,0,0,0.95)', color: 'white', padding: '6px 12px', borderRadius: '6px',
        fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', display: 'none',
        pointerEvents: 'none', zIndex: '103', border: '2px solid rgba(255,255,255,0.3)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.5)'
    });
    container.appendChild(tooltip);

    container.addEventListener('mousemove', (event) => {
        if (!_bus || !_routeCurve) return;
        const rect = container.getBoundingClientRect();
        const mx = event.clientX - rect.left - 110;
        const my = event.clientY - rect.top - 110;

        const busPos = _bus.position;
        let found = null, minD = Infinity;
        STATIONS.forEach(s => {
            const pt = _routeCurve.getPointAt(s.t);
            const dx = (pt.x - busPos.x) * _scale;
            const dz = (pt.z - busPos.z) * _scale;
            const { sx, sy } = worldToMinimap(dx, dz, _cosA, _sinA);
            const d = Math.sqrt((sx - mx) ** 2 + (sy - my) ** 2);
            if (d < 12 && d < minD) { minD = d; found = s.name; }
        });
        if (found !== hoveredMinimapStation) {
            hoveredMinimapStation = found;
            tooltip.textContent = found || '';
            tooltip.style.display = found ? 'block' : 'none';
        }
    });

    container.addEventListener('mouseleave', () => {
        hoveredMinimapStation = null;
        tooltip.style.display = 'none';
    });

    return { container, canvas, ctx, busIndicator, tooltip };
}

function worldToMinimap(dx, dz, cos, sin) {
    const sx = dx * cos + dz * sin;
    const sy = -dx * sin + dz * cos;
    return { sx, sy };
}

export function updateMinimap(minimapCtx, busIndicator, bus, routeCurve, routePoints) {
    if (!bus || !routeCurve || !routePoints) return;

    const ctx = minimapCtx;
    const centerX = 110, centerY = 110, radius = 100;
    const scale = 0.4;

    ctx.fillStyle = 'rgba(20, 20, 20, 0.95)';
    ctx.fillRect(0, 0, 220, 220);

    const busPos = bus.position;
    const currentT = getBusT(getSmoothCurrentMin());
    const busTangent = routeCurve.getTangentAt(currentT);

    const headingAngle = Math.atan2(busTangent.x, busTangent.z) + Math.PI;
    const cosA = Math.cos(-headingAngle);
    const sinA = Math.sin(-headingAngle);

    _bus = bus;
    _routeCurve = routeCurve;
    _cosA = cosA;
    _sinA = sinA;
    _currentT = currentT;
    _scale = scale;

    busIndicator.style.transform = `translate(-50%, -50%)`;

    ctx.save();
    ctx.translate(centerX, centerY);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let r = 20; r <= radius; r += 20) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.shadowColor = 'rgba(255,255,255,0.5)';
    ctx.shadowBlur = 3;
    ctx.strokeStyle = 'rgba(200,200,200,0.7)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let first = true;
    routePoints.forEach(point => {
        const dx = (point.x - busPos.x) * scale;
        const dz = (point.z - busPos.z) * scale;
        const { sx, sy } = worldToMinimap(dx, dz, cosA, sinA);
        if (Math.sqrt(sx * sx + sy * sy) > radius + 10) return;
        if (first) { ctx.moveTo(sx, sy); first = false; }
        else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    STATIONS.forEach(s => {
        const pt = routeCurve.getPointAt(s.t);
        const dx = (pt.x - busPos.x) * scale;
        const dz = (pt.z - busPos.z) * scale;
        const { sx, sy } = worldToMinimap(dx, dz, cosA, sinA);
        const distC = Math.sqrt(sx * sx + sy * sy);
        if (distC > radius) return;

        let distT = Math.abs(s.t - currentT);
        if (distT > 0.5) distT = 1.0 - distT;
        const nearBus = distT < 0.03;
        const isHov = hoveredMinimapStation === s.name;
        const time = Date.now() * 0.003;
        const pulse = nearBus ? 1 + Math.sin(time) * 0.4 : 1;
        const sz = (isHov ? 8 : 6) * pulse;

        if (nearBus || isHov) {
            ctx.shadowColor = isHov ? 'rgba(0,255,0,0.8)' : 'rgba(255,255,0,0.8)';
            ctx.shadowBlur = 10;
        }
        ctx.fillStyle = nearBus ? '#ffff00' : (isHov ? '#00ff00' : '#00ddff');
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (distC < 50 || isHov) {
            ctx.fillStyle = 'rgba(0,0,0,0.9)';
            ctx.fillRect(sx - 35, sy + 10, 70, 16);
            ctx.fillStyle = 'white';
            ctx.font = 'bold 11px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s.name.substring(0, 10), sx, sy + 18);
        }
    });

    ctx.fillStyle = 'rgba(255,170,0,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -radius + 8);
    ctx.lineTo(-6, -radius + 20);
    ctx.lineTo(6, -radius + 20);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();
}