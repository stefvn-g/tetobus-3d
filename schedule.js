import * as THREE from 'three';

export const STATIONS = [
    { name: "Palma Mall", t: 0.9970 },
    { name: "Vero", t: 0.0850 },
    { name: "Dom za Kultura", t: 0.1650 },
    { name: "Sparkasse Banka", t: 0.1980 },
    { name: "Sud", t: 0.2280 },
    { name: "Sharena Dzamija", t: 0.2560 },
    { name: "Mostar", t: 0.2920 },
    { name: "Shipad", t: 0.3330 },
    { name: "Mak Petrol", t: 0.3760 },
    { name: "Antilop Mebel", t: 0.4010 },
    { name: "Molino", t: 0.4560 },
    { name: "SEEU", t: 0.4940 },
    { name: "Ultra", t: 0.5160 },
    { name: "Molino", t: 0.5390 },
    { name: "Antilop Mebel", t: 0.5810 },
    { name: "Mak Petrol", t: 0.6070 },
    { name: "Shipad", t: 0.6390 },
    { name: "Rotring", t: 0.6910 },
    { name: "Sharena Dzamija", t: 0.7270 },
    { name: "Comodita", t: 0.7700 },
    { name: "Dom za Kultura", t: 0.8020 },
    { name: "Vero", t: 0.8820 }
];

const SORTED_STATIONS = [...STATIONS].sort((a, b) => a.t - b.t);

const STOPS_A = ["SEEU","Ultra","Antilop Mebel","Mak Petrol","Shipad","Rotring","Sharena Dzamija","Comodita","Dom za Kultura","Vero","Palma Mall"];
const T_VALUES_A = [0.4940, 0.5160, 0.5810, 0.6070, 0.6390, 0.6910, 0.7270, 0.7700, 0.8020, 0.8820, 0.9970];

const DEPARTURES_A = [
    ["07:00", 0, 1, 3, 5, 6, 8, 10, 11, 15, 19, 25],
    ["08:00", 0, 1, 3, 5, 6, 8, 10, 11, 15, 19, 25],
    ["09:00", 0, 1, 3, 5, 6, 8, 10, 11, 15, 19, 25],
    ["09:55", 0, 1, 3, 5, 6, 7, 9, 11, 14, 18, 25],
    ["11:30", 0, 2, 5, 7, 10, 13, 15, 18, 24, 27, 30],
    ["12:45", 0, 3, 6, 8, 10, 12, 15, 17, 23, 25, 30],
    ["14:15", 0, 3, 6, 8, 10, 12, 15, 17, 22, 26, 30],
    ["15:25", 0, 1, 4, 6, 7, 9, 12, 15, 19, 23, 30],
    ["16:30", 0, 1, 4, 6, 8, 10, 13, 15, 20, 22, 25],
    ["17:45", 0, 1, 4, 6, 8, 10, 13, 15, 20, 24, 30],
    ["19:15", 0, 1, 4, 6, 8, 10, 13, 15, 20, 22, 25],
    ["20:20", 0, 1, 4, 6, 8, 10, 13, 15, 20, 22, 25],
    ["21:25", 0, 1, 4, 6, 7, 9, 11, 15, 19, 24, 30],
];

const STOPS_B = ["Palma Mall","Vero","Dom za Kultura","Sparkasse Banka","Sud","Sharena Dzamija","Mostar","Shipad","Mak Petrol","Antilop Mebel","Molino","SEEU"];
const T_VALUES_B = [0.9970, 0.0850, 0.1650, 0.1980, 0.2280, 0.2560, 0.2920, 0.3330, 0.3760, 0.4010, 0.4560, 0.4940];

const DEPARTURES_B = [
    ["07:30", 0, 7, 10, 11, 12, 14, 16, 17, 19, 20, 23, 25],
    ["08:30", 0, 7, 10, 11, 12, 14, 16, 17, 19, 20, 23, 25],
    ["09:30", 0, 2, 5, 6, 8, 9, 11, 13, 14, 16, 19, 20],
    ["10:30", 0, 3, 6, 9, 12, 15, 17, 20, 23, 25, 28, 30],
    ["12:10", 0, 4, 7, 10, 13, 16, 20, 24, 27, 29, 33, 35],
    ["13:25", 0, 4, 7, 10, 13, 16, 20, 24, 27, 29, 33, 35],
    ["14:50", 0, 8, 12, 14, 17, 19, 21, 23, 25, 26, 29, 30],
    ["16:05", 0, 3, 5, 7, 8, 10, 12, 14, 16, 17, 19, 20],
    ["17:10", 0, 2, 3, 5, 7, 9, 10, 11, 14, 16, 19, 20],
    ["18:50", 0, 6, 10, 11, 12, 14, 16, 17, 19, 20, 23, 25],
    ["19:45", 0, 4, 8, 10, 13, 16, 18, 21, 24, 26, 29, 30],
    ["20:50", 0, 4, 8, 10, 13, 16, 18, 21, 24, 25, 28, 30],
    ["22:10", 0, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 20],
];

function parseTime(str) {
    const [h, m] = str.split(':').map(Number);
    return h * 60 + m;
}

let cachedSchedule = null;

export function generateFullSchedule() {
    if (cachedSchedule) return cachedSchedule;

    const timeline = [];

    DEPARTURES_A.forEach(dep => {
        const startMin = parseTime(dep[0]);
        for (let i = 0; i < STOPS_A.length; i++) {
            const time = startMin + dep[i + 1];
            const t = T_VALUES_A[i];
            timeline.push({ time, t });
        }
    });

    DEPARTURES_B.forEach(dep => {
        const startMin = parseTime(dep[0]);
        for (let i = 0; i < STOPS_B.length; i++) {
            const time = startMin + dep[i + 1];
            const t = T_VALUES_B[i];
            timeline.push({ time, t });
        }
    });

    cachedSchedule = timeline.sort((a, b) => a.time - b.time);
    return cachedSchedule;
}

export function getSmoothCurrentMin() {
    const now = new Date();
    return (now.getHours() * 60) + now.getMinutes() + (now.getSeconds() / 60) + (now.getMilliseconds() / 60000);
}

export function formatTime(mins) {
    const h = Math.floor(mins / 60) % 24;
    const m = Math.floor(mins % 60);
    const s = Math.floor((mins * 60) % 60);
    return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
}

export function getBusT(currentMin) {
    const schedule = generateFullSchedule();
    let prev = null, next = null;
    for (let i = 0; i < schedule.length; i++) {
        if (schedule[i].time >= currentMin) {
            next = schedule[i];
            prev = i > 0 ? schedule[i - 1] : schedule[schedule.length - 1];
            break;
        }
    }
    if (!next) { next = schedule[0]; prev = schedule[schedule.length - 1]; }
    if (!prev) { prev = schedule[0]; next = schedule[1] || schedule[0]; }
    const timeDiff = next.time - prev.time;
    if (timeDiff === 0) return prev.t;
    const alpha = Math.max(0, Math.min(1, (currentMin - prev.time) / timeDiff));
    let tDiff = next.t - prev.t;
    if (tDiff > 0.5) tDiff -= 1;
    if (tDiff < -0.5) tDiff += 1;
    const t = (prev.t + alpha * tDiff) % 1;
    return t < 0 ? t + 1 : t;
}

export function updateBusStatus(currentT, infoDiv) {
    let nearestStation = null, minDist = Infinity;
    SORTED_STATIONS.forEach(s => {
        let dist = Math.abs(s.t - currentT);
        if (dist > 0.5) dist = 1.0 - dist;
        if (dist < minDist) { minDist = dist; nearestStation = s; }
    });
    let nextStation = SORTED_STATIONS.find(s => s.t > currentT);
    if (!nextStation) nextStation = SORTED_STATIONS[0];
    if (nearestStation && nextStation) {
        infoDiv.innerHTML = `
            <span style="color: #aaa; font-size: 12px;">NEARBY</span><br>
            <strong>${nearestStation.name}</strong><br>
            <span style="color: #aaa; font-size: 12px; margin-top:5px; display:inline-block;">NEXT STOP</span><br>
            <strong style="color: #44ff44;">${nextStation.name}</strong>
        `;
    }
}