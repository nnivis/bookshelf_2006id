import * as THREE from 'three';
import { auth, get } from './api.js';

if (!auth.isLoggedIn()) window.location.href = 'login.html';

// ============================================================
// Константы
// ============================================================
const BOOK_H_BASE    = 1.10;
const BOOK_H_VARY    = 0.14;
const BOOK_W_MIN     = 0.58;
const BOOK_W_MAX     = 0.72;
const BOOK_DEPTH     = 0.20;
const BOOK_GAP       = 0.08;
const MAX_PER_SHELF  = 6;
const BASE_ROT_Y     = 0.52;
const SHELF_Y        = [1.7, 0, -1.7];
const PLANK_H       = 0.055;
const PLANK_W       = 6.2;
const LEAN_MAX      = 0.10;               // макс. наклон в покое (рад)
const HOVER_Z       = 0.38;              // насколько книга выдвигается вперёд
const MAX_TILT      = 0.28;              // макс. наклон по краю (рад)
const LERP          = 0.10;              // скорость сглаживания

const STATUS_ORDER  = ['Reading', 'Read', 'WantToRead'];
const STATUS_LABELS = { Reading: 'ЧИТАЮ', Read: 'ПРОЧИТАЛ', WantToRead: 'ХОЧУ ПРОЧИТАТЬ' };

const SPINE_COLORS  = [
    '#0d1a2e', '#1e0d2e', '#0d2e1a', '#2e0d1a',
    '#0d2a2e', '#2a1e0d', '#1a0d2e', '#2e1a0d',
];

// ============================================================
// Renderer / Camera / Scene
// ============================================================
const canvas   = document.getElementById('shelf-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
camera.position.set(0, 0.2, 6.5);

scene.add(new THREE.AmbientLight(0xffffff, 0.45));

const frontLight = new THREE.DirectionalLight(0xffffff, 1.1);
frontLight.position.set(-2, 4, 6);   // сверху-слева-спереди → обложка светлая
scene.add(frontLight);

const rimLight = new THREE.DirectionalLight(0x6699ff, 0.25);
rimLight.position.set(4, 0, -3);      // справа-сзади → подсвечивает корешок
scene.add(rimLight);

function resize() {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ============================================================
// Геометрия шкафа
// ============================================================
const darkWood  = new THREE.MeshLambertMaterial({ color: 0x111111 });
const sideWood  = new THREE.MeshLambertMaterial({ color: 0x0a0a0a });

SHELF_Y.forEach(y => {
    const plank = new THREE.Mesh(
        new THREE.BoxGeometry(PLANK_W, PLANK_H, BOOK_DEPTH + 0.04),
        darkWood
    );
    plank.position.set(0, y - BOOK_H_BASE / 2 - PLANK_H / 2 - 0.015, 0);
    scene.add(plank);
});

// Боковые стенки
[-PLANK_W / 2, PLANK_W / 2].forEach(x => {
    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, Math.abs(SHELF_Y[0] - SHELF_Y[2]) + BOOK_H_BASE + 0.3, BOOK_DEPTH + 0.04),
        sideWood
    );
    wall.position.set(x, (SHELF_Y[0] + SHELF_Y[2]) / 2, 0);
    scene.add(wall);
});

// ============================================================
// Голографическая текстура (переливающийся градиент)
// ============================================================
function createHoloTex() {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0,    '#ffffff');
    g.addColorStop(0.15, '#b8c5d6');
    g.addColorStop(0.35, '#3171C6');
    g.addColorStop(0.55, '#a78bfa');
    g.addColorStop(0.75, '#f0c8ff');
    g.addColorStop(0.9,  '#3171C6');
    g.addColorStop(1,    '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    return tex;
}
const holoTex = createHoloTex();

// ============================================================
// Текстуры
// ============================================================
const texLoader = new THREE.TextureLoader();
texLoader.crossOrigin = 'anonymous';
const texCache  = new Map();

function loadTex(url) {
    // Open Library: меняем -M.jpg на -L.jpg для высокого разрешения
    const hiResUrl = url.replace(/-M\.jpg$/, '-L.jpg');
    if (texCache.has(hiResUrl)) return texCache.get(hiResUrl);
    const t = texLoader.load(hiResUrl);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter  = THREE.LinearMipmapLinearFilter;
    t.magFilter  = THREE.LinearFilter;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texCache.set(hiResUrl, t);
    return t;
}

function spineColor(title) {
    let h = 0;
    for (const c of title) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
    return SPINE_COLORS[Math.abs(h) % SPINE_COLORS.length];
}

// Корешок — canvas с градиентом как у карточек + название
function makeSpineTex(title, color) {
    const key = 'spine:' + title;
    if (texCache.has(key)) return texCache.get(key);

    const cv  = document.createElement('canvas');
    cv.width  = 512;
    cv.height = 2048;
    const ctx = cv.getContext('2d');

    // Основной градиент — сверху светлее, снизу темнее
    const base = ctx.createLinearGradient(0, 0, 0, 2048);
    base.addColorStop(0,    shiftColor(color, 70));
    base.addColorStop(0.4,  shiftColor(color, 30));
    base.addColorStop(1,    shiftColor(color, -50));
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 2048);

    // Диагональный блик
    const shine = ctx.createLinearGradient(0, 400, 512, 1400);
    shine.addColorStop(0,    'rgba(255,255,255,0)');
    shine.addColorStop(0.35, 'rgba(255,255,255,0.20)');
    shine.addColorStop(0.5,  'rgba(255,255,255,0.42)');
    shine.addColorStop(0.65, 'rgba(255,255,255,0.20)');
    shine.addColorStop(1,    'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 512, 2048);

    // Линии по краям для объёма
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    ctx.fillRect(488, 0, 24, 2048);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, 16, 2048);

    // Название — автоподбор размера шрифта
    // Текст от корки до корки — заполняет всю высоту корешка
    const maxW = 1980;
    let fontSize = 310;
    ctx.font = `${fontSize}px Sexsmith, serif`;
    while (ctx.measureText(title).width > maxW && fontSize > 40) {
        fontSize -= 4;
        ctx.font = `${fontSize}px Sexsmith, serif`;
    }
    // Центрируем по вертикали и горизонтали корешка
    const textW = ctx.measureText(title).width;
    ctx.save();
    ctx.translate(256, 1024);        // центр canvas
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillText(title, -textW / 2, fontSize * 0.35); // выравниваем по baseline
    ctx.restore();

    const tex    = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texCache.set(key, tex);
    return tex;
}

function shiftColor(hex, amount) {
    const c = new THREE.Color(hex);
    c.r = Math.max(0, Math.min(1, c.r + amount / 255));
    c.g = Math.max(0, Math.min(1, c.g + amount / 255));
    c.b = Math.max(0, Math.min(1, c.b + amount / 255));
    return '#' + c.getHexString();
}

// ============================================================
// Создание книги
// ============================================================
const allBooks = [];

function createBook(data) {
    const bw  = BOOK_W_MIN + Math.random() * (BOOK_W_MAX - BOOK_W_MIN);
    const bh  = BOOK_H_BASE + (Math.random() - 0.5) * BOOK_H_VARY;
    const geo = new THREE.BoxGeometry(bw, bh, BOOK_DEPTH);

    const col      = spineColor(data.title);

    const darkColor = new THREE.Color(col).multiplyScalar(0.6);
    const baseMat   = new THREE.MeshLambertMaterial({ color: darkColor });
    // Корешок — canvas с градиентом и названием
    const spineMat  = new THREE.MeshLambertMaterial({ map: makeSpineTex(data.title, col) });

    const frontMat = data.coverUrl
        ? new THREE.MeshLambertMaterial({ map: loadTex(data.coverUrl) })
        : new THREE.MeshLambertMaterial({ map: makeSpineTex(data.title, col) });

    // +X -X(корешок слева) +Y -Y +Z(обложка) -Z
    const mat = [baseMat, spineMat, baseMat, baseMat, frontMat, baseMat];

    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = BASE_ROT_Y;

    // Голографический overlay поверх обложки
    const holoMat = new THREE.MeshBasicMaterial({
        map:         holoTex.clone(),
        blending:    THREE.AdditiveBlending,
        transparent: true,
        opacity:     0,
        depthWrite:  false,
    });
    holoMat.map.wrapS = THREE.MirroredRepeatWrapping;
    holoMat.map.wrapT = THREE.MirroredRepeatWrapping;
    const holoMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(bw, bh),
        holoMat
    );
    holoMesh.position.set(0, 0, BOOK_DEPTH / 2 + 0.001);
    holoMesh.raycast = () => {};  // не участвует в raycasting
    mesh.add(holoMesh);

    mesh.userData = {
        id:       data.id,
        width:    bw,
        height:   bh,
        baseZ:    0,
        hovered:  false,
    };

    return mesh;
}

// ============================================================
// Расстановка книг по полкам
// ============================================================
function placeRow(books, shelfY) {
    if (!books.length) return;
    const total = books.reduce((s, m) => s + m.userData.width + BOOK_GAP, -BOOK_GAP);
    let x = -total / 2;
    // Плацка сверху находится на: shelfY - BOOK_H_BASE/2 - 0.015
    // Дно книги должно быть ровно там: shelfY + liftY - bh/2 = shelfY - BOOK_H_BASE/2 - 0.015
    // → liftY = bh/2 - BOOK_H_BASE/2 - 0.015  (индивидуально для каждой книги)
    books.forEach(m => {
        const bh    = m.userData.height;
        const liftY = bh / 2 - BOOK_H_BASE / 2 - 0.015;
        x += m.userData.width / 2;
        m.position.set(x, shelfY + liftY, 0);
        m.userData.baseZ = 0;
        x += m.userData.width / 2 + BOOK_GAP;
        scene.add(m);
        allBooks.push(m);
    });
}

// ============================================================
// Загрузка полки
// ============================================================
async function loadShelf() {
    const shelf  = await get('/shelf');
    const groups = { Reading: [], Read: [], WantToRead: [] };

    shelf.forEach(e => {
        if (groups[e.status]) groups[e.status].push(e);
    });

    let total = 0;
    STATUS_ORDER.forEach((status, i) => {
        const entries = groups[status].slice(0, MAX_PER_SHELF);
        const meshes  = entries.map(e => createBook(e.book));
        placeRow(meshes, SHELF_Y[i]);
        setLabel(i, status, groups[status].length);
        total += entries.length;
    });

    if (total === 0) {
        document.getElementById('shelf-empty').classList.remove('hidden');
    }
}

// ============================================================
// HTML-лейблы (проекция 3D → экран)
// ============================================================
function setLabel(i, status, count) {
    const el = document.getElementById(`label-${i}`);
    if (el) el.textContent = `${STATUS_LABELS[status]}  ·  ${count}`;
}

function projectToScreen(worldPos) {
    const v = worldPos.clone().project(camera);
    return {
        x: ( v.x * 0.5 + 0.5) * canvas.clientWidth,
        y: (-v.y * 0.5 + 0.5) * canvas.clientHeight,
    };
}

function syncLabels() {
    const labelsEl   = document.getElementById('shelf-labels');
    const canvasRect = canvas.getBoundingClientRect();
    const labelsRect = labelsEl.getBoundingClientRect();

    const leftPx = canvasRect.left - labelsRect.left + 390;
    const relTop = canvasRect.top  - labelsRect.top;
    const h      = canvasRect.height;

    const tops = [
        relTop + h * 0.06,
        relTop + h * 0.31,
        relTop + h * 0.64,
    ];

    SHELF_Y.forEach((_, i) => {
        const el = document.getElementById(`label-${i}`);
        if (!el) return;
        el.style.left = `${leftPx}px`;
        el.style.top  = `${tops[i]}px`;
    });
}

// ============================================================
// Взаимодействие — Raycaster + tilt
// ============================================================
const raycaster  = new THREE.Raycaster();
const mouseNDC   = new THREE.Vector2();
const mouseScreen = { x: 0, y: 0 };
let hoveredBook   = null;

function getMouseInBookNDC(book) {
    // Проецируем центр книги на экран
    const sc = projectToScreen(book.position);
    // Приближённые размеры книги в пикселях
    const fov     = camera.fov * Math.PI / 180;
    const dist    = camera.position.z - book.position.z;
    const ppuY    = canvas.clientHeight / (2 * dist * Math.tan(fov / 2));
    const ppuX    = ppuY * (canvas.clientWidth / canvas.clientHeight);
    const halfPxW = book.userData.width  / 2 * ppuX;
    const halfPxH = book.userData.height / 2 * ppuY;

    const nx = (mouseScreen.x - sc.x) / halfPxW;
    const ny = (mouseScreen.y - sc.y) / halfPxH;
    return {
        nx: Math.max(-1, Math.min(1, nx)),
        ny: Math.max(-1, Math.min(1, ny)),
    };
}

canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    mouseNDC.x    = ((e.clientX - r.left) / r.width)  * 2 - 1;
    mouseNDC.y    = -((e.clientY - r.top) / r.height) * 2 + 1;
    mouseScreen.x = e.clientX - r.left;
    mouseScreen.y = e.clientY - r.top;
});

canvas.addEventListener('click', () => {
    if (hoveredBook?.userData.id) {
        window.location.href = `book.html?id=${hoveredBook.userData.id}`;
    }
});

canvas.addEventListener('mouseleave', () => {
    if (hoveredBook) { hoveredBook.userData.hovered = false; hoveredBook = null; }
});

// ============================================================
// Анимация
// ============================================================
function lerp(a, b, t) { return a + (b - a) * t; }

function animate() {
    requestAnimationFrame(animate);

    // Raycasting
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObjects(allBooks);
    const hit  = hits.length ? hits[0].object : null;

    if (hoveredBook && hoveredBook !== hit) {
        hoveredBook.userData.hovered = false;
        hoveredBook = null;
        canvas.style.cursor = 'default';
    }
    if (hit && hit !== hoveredBook) {
        hoveredBook = hit;
        hit.userData.hovered = true;
        canvas.style.cursor = 'pointer';
    }

    // Обновляем трансформации
    allBooks.forEach(book => {
        const ud = book.userData;

        let targetZ    = ud.baseZ;
        let targetRotX = 0;
        let targetRotY = BASE_ROT_Y;   // покой: 3D-вид с обложкой + корешком

        if (ud.hovered) {
            const { nx, ny } = getMouseInBookNDC(book);
            targetZ    = ud.baseZ + HOVER_Z;
            // При hover книга поворачивается к нулю (прямо в камеру)
            // + tilt от позиции мыши по краям
            targetRotY = nx * MAX_TILT;
            targetRotX = -ny * MAX_TILT;
        }

        book.position.z = lerp(book.position.z, targetZ,    LERP);
        book.rotation.x = lerp(book.rotation.x, targetRotX, LERP);
        book.rotation.y = lerp(book.rotation.y, targetRotY, LERP);
        book.rotation.z = lerp(book.rotation.z, 0,          LERP * 0.5);

        // Голографический shimmer
        const holo = book.children[0];
        if (holo) {
            const targetOpacity = ud.hovered ? 0.38 : 0;
            holo.material.opacity = lerp(holo.material.opacity, targetOpacity, 0.12);
            // Анимируем всегда пока opacity > 0
            if (holo.material.opacity > 0.01) {
                holo.material.map.offset.x += 0.009;
                holo.material.map.offset.y += 0.005;
                holo.material.map.needsUpdate = true;
            }
        }
    });

    syncLabels();
    renderer.render(scene, camera);
}

// ============================================================
// Init
// ============================================================
document.getElementById('logout-btn')?.addEventListener('click', () => auth.logout());

// Ждём загрузки кастомных шрифтов перед рендером canvas-текстур
document.fonts.ready.then(() => loadShelf().then(animate));
