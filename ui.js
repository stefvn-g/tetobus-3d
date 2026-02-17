const STATION_ORDER = [
    "SEEU","Ultra","Molino","Antilop Mebel","Mak Petrol","Shipad","Rotring",
    "Mostar","Sharena Dzamija","Sud","Comodita","Sparkasse Banka","Dom za Kultura","Vero","Palma Mall"
];

export function createStationSelect() {
    const sel = document.createElement('select');
    Object.assign(sel.style, {
        position: 'absolute', top: '20px', left: '20px', padding: '10px',
        fontSize: '16px', zIndex: '100', borderRadius: '5px', border: '2px solid #333', cursor: 'pointer'
    });
    sel.innerHTML = '<option value="" disabled selected>Go to Station</option>';
    STATION_ORDER.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name; opt.innerText = name;
        sel.appendChild(opt);
    });
    document.body.appendChild(sel);
    return sel;
}

export function createTooltip() {
    const el = document.createElement('div');
    Object.assign(el.style, {
        position: 'absolute', background: 'rgba(0,0,0,0.8)', color: 'white',
        padding: '5px 10px', borderRadius: '4px', pointerEvents: 'none', display: 'none',
        fontFamily: 'sans-serif', fontSize: '14px', zIndex: '100'
    });
    document.body.appendChild(el);
    return el;
}

export function createBackButton(onClickFn) {
    const btn = document.createElement('button');
    btn.innerText = "⬅ Back to Map";
    Object.assign(btn.style, {
        position: 'absolute', top: '20px', left: '20px', padding: '10px 20px',
        fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', display: 'none',
        zIndex: '100', background: 'white', border: '2px solid #333', borderRadius: '5px'
    });
    btn.onclick = (e) => { e.stopPropagation(); onClickFn(); };
    document.body.appendChild(btn);
    return btn;
}

export function createCamToggleBtn() {
    const container = document.createElement('div');
    Object.assign(container.style, {
        position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)',
        display: 'flex', gap: '10px', zIndex: '100'
    });
    document.body.appendChild(container);

    const btn = document.createElement('button');
    btn.innerText = "Follow Bus";
    Object.assign(btn.style, {
        padding: '12px 24px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer',
        background: 'white', border: '2px solid #333', borderRadius: '30px', boxShadow: '0 4px 6px rgba(0,0,0,0.2)'
    });
    container.appendChild(btn);
    return { uiContainer: container, camToggleBtn: btn };
}

export function createClockDiv() {
    const el = document.createElement('div');
    Object.assign(el.style, {
        position: 'fixed', top: '10px', right: '10px', background: 'rgba(0,0,0,0.7)',
        color: 'white', padding: '10px 20px', fontFamily: 'monospace', fontSize: '24px', borderRadius: '5px'
    });
    el.innerHTML = "07:00";
    document.body.appendChild(el);
    return el;
}

export function createInfoDiv() {
    const el = document.createElement('div');
    Object.assign(el.style, {
        position: 'fixed', top: '60px', right: '10px', background: 'rgba(0,0,0,0.7)',
        color: 'white', padding: '10px', fontFamily: 'sans-serif', fontSize: '14px',
        borderRadius: '5px', textAlign: 'right', lineHeight: '1.4'
    });
    el.innerHTML = "Nearest: -<br>Next: -";
    document.body.appendChild(el);
    return el;
}