import { auth, get, put, del, post, saveTokens, tryRefresh, getCurrentUsername } from './api.js';
import { renderAvatar } from './avatar.js';

if (!auth.isLoggedIn()) window.location.href = 'login.html';

const BASE_URL = 'http://localhost:5152/api';
const CANVAS_SIZE = 120;

let currentProfile = null;
let previewCanvas  = null;
let previewCtx     = null;
let previewImg     = null;
let imgX = 0, imgY = 0, imgScale = 1;
let isDragging = false, lastX = 0, lastY = 0;

function showMsg(el, msg) {
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 3000);
}
function showError(el, msg) { el.textContent = msg; el.classList.remove('hidden'); }
function hideError(el)      { el.classList.add('hidden'); }

// Предзаполняем имя из токена
document.getElementById('new-username').value = getCurrentUsername() ?? '';

function updatePrivacyBtn(isPublic) {
    const btn = document.getElementById('privacy-toggle-btn');
    if (!btn) return;
    btn.textContent  = isPublic ? 'Включён' : 'Выключен';
    btn.className    = isPublic ? 'btn-primary' : 'btn-ghost';
}

async function loadProfile() {
    const username = getCurrentUsername();
    if (!username) return;
    try {
        currentProfile = await get(`/users/${username}`);
        if (currentProfile.bio) document.getElementById('bio').value = currentProfile.bio;
        updatePrivacyBtn(currentProfile.isProfilePublic);
        renderAvatar(
            document.getElementById('avatar-preview'),
            currentProfile.avatarUrl,
            currentProfile.username
        );
    } catch {}
}
loadProfile();

// ============================================================
// Canvas-превью с drag-to-position
// ============================================================
function initCanvasPreview(dataUrl) {
    const preview = document.getElementById('avatar-preview');
    preview.style.background = '';

    previewCanvas = document.createElement('canvas');
    previewCanvas.width  = CANVAS_SIZE;
    previewCanvas.height = CANVAS_SIZE;
    previewCanvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab;';
    preview.innerHTML = '';
    preview.appendChild(previewCanvas);
    previewCtx = previewCanvas.getContext('2d');

    previewImg = new Image();
    previewImg.onload = () => {
        imgScale = Math.max(CANVAS_SIZE / previewImg.naturalWidth, CANVAS_SIZE / previewImg.naturalHeight);
        imgX = (CANVAS_SIZE - previewImg.naturalWidth  * imgScale) / 2;
        imgY = (CANVAS_SIZE - previewImg.naturalHeight * imgScale) / 2;
        drawPreview();
    };
    previewImg.src = dataUrl;

    previewCanvas.addEventListener('mousedown',  onDragStart);
    previewCanvas.addEventListener('touchstart', onTouchStart, { passive: false });
}

function drawPreview() {
    if (!previewCtx || !previewImg.complete) return;
    previewCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    previewCtx.drawImage(
        previewImg,
        imgX, imgY,
        previewImg.naturalWidth  * imgScale,
        previewImg.naturalHeight * imgScale
    );
}

function clampPosition() {
    const sw = previewImg.naturalWidth  * imgScale;
    const sh = previewImg.naturalHeight * imgScale;
    imgX = Math.min(0, Math.max(CANVAS_SIZE - sw, imgX));
    imgY = Math.min(0, Math.max(CANVAS_SIZE - sh, imgY));
}

function onDragStart(e) {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    previewCanvas.style.cursor = 'grabbing';
    e.preventDefault();
}

function onTouchStart(e) {
    isDragging = true;
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
    e.preventDefault();
}

document.addEventListener('mousemove', (e) => {
    if (!isDragging || !previewCanvas) return;
    imgX += e.clientX - lastX;
    imgY += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    clampPosition();
    drawPreview();
});

document.addEventListener('touchmove', (e) => {
    if (!isDragging || !previewCanvas) return;
    imgX += e.touches[0].clientX - lastX;
    imgY += e.touches[0].clientY - lastY;
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
    clampPosition();
    drawPreview();
}, { passive: false });

document.addEventListener('mouseup',  () => { isDragging = false; if (previewCanvas) previewCanvas.style.cursor = 'grab'; });
document.addEventListener('touchend', () => { isDragging = false; });

function getCanvasBlob() {
    return new Promise(resolve => previewCanvas.toBlob(resolve, 'image/jpeg', 0.92));
}

// ============================================================
// Avatar upload
// ============================================================
const fileInput     = document.getElementById('avatar-file');
const uploadBtn     = document.getElementById('upload-avatar-btn');
const removeBtn     = document.getElementById('remove-avatar-btn');
const avatarError   = document.getElementById('avatar-error');
const avatarSuccess = document.getElementById('avatar-success');

fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => initCanvasPreview(e.target.result);
    reader.readAsDataURL(file);
    uploadBtn.classList.remove('hidden');
});

uploadBtn.addEventListener('click', async () => {
    if (!previewCanvas) return;
    hideError(avatarError);
    uploadBtn.disabled = true;

    try {
        const blob = await getCanvasBlob();
        const formData = new FormData();
        formData.append('file', blob, 'avatar.jpg');

        const doUpload = async () => {
            const token = localStorage.getItem('accessToken');
            return fetch(`${BASE_URL}/settings/avatar/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
        };

        let res = await doUpload();
        if (res.status === 401) {
            const refreshed = await tryRefresh();
            if (!refreshed) { auth.logout(); return; }
            res = await doUpload();
        }

        if (!res.ok) {
            let msg = `HTTP ${res.status}`;
            try { const d = await res.json(); msg = d.error ?? msg; } catch {}
            throw new Error(msg);
        }

        const data = await res.json();
        if (currentProfile) currentProfile.avatarUrl = data.avatarUrl;
        previewCanvas = null;
        uploadBtn.classList.add('hidden');
        fileInput.value = '';
        showMsg(avatarSuccess, 'Аватар загружен');
    } catch (err) {
        showError(avatarError, err.message);
    } finally {
        uploadBtn.disabled = false;
    }
});

removeBtn.addEventListener('click', async () => {
    hideError(avatarError);
    try {
        await put('/settings/profile', { avatarUrl: null, bio: currentProfile?.bio ?? null });
        if (currentProfile) currentProfile.avatarUrl = null;
        previewCanvas = null;
        uploadBtn.classList.add('hidden');
        fileInput.value = '';
        renderAvatar(document.getElementById('avatar-preview'), null, getCurrentUsername());
        showMsg(avatarSuccess, 'Аватар удалён');
    } catch (err) {
        showError(avatarError, err.message);
    }
});

// ============================================================
// Смена имени
// ============================================================
document.getElementById('username-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl   = document.getElementById('username-error');
    const successEl = document.getElementById('username-success');
    const btn       = e.target.querySelector('button[type="submit"]');
    hideError(errorEl);
    const newUsername = document.getElementById('new-username').value.trim();
    btn.disabled = true;
    try {
        const tokens = await put('/settings/username', { newUsername });
        saveTokens(tokens);
        showMsg(successEl, 'Имя изменено');
    } catch (err) {
        showError(errorEl, err.message);
    } finally {
        btn.disabled = false;
    }
});

// ============================================================
// Биография
// ============================================================
document.getElementById('bio-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl   = document.getElementById('bio-error');
    const successEl = document.getElementById('bio-success');
    const btn       = e.target.querySelector('button[type="submit"]');
    hideError(errorEl);
    const bio = document.getElementById('bio').value.trim() || null;
    btn.disabled = true;
    try {
        await put('/settings/profile', { avatarUrl: currentProfile?.avatarUrl ?? null, bio });
        if (currentProfile) currentProfile.bio = bio;
        showMsg(successEl, 'Профиль обновлён');
    } catch (err) {
        showError(errorEl, err.message);
    } finally {
        btn.disabled = false;
    }
});

// ============================================================
// Смена пароля
// ============================================================
document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl   = document.getElementById('password-error');
    const successEl = document.getElementById('password-success');
    const btn       = e.target.querySelector('button[type="submit"]');
    hideError(errorEl);

    const currentPassword = document.getElementById('current-password').value;
    const newPassword     = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) { showError(errorEl, 'Пароли не совпадают'); return; }
    if (newPassword.length < 8)          { showError(errorEl, 'Минимум 8 символов'); return; }

    btn.disabled = true;
    try {
        await put('/settings/password', { currentPassword, newPassword });
        showMsg(successEl, 'Пароль изменён');
        e.target.reset();
    } catch (err) {
        const msg = err.message === 'Current password is incorrect.'
            ? 'Неверный текущий пароль' : err.message;
        showError(errorEl, msg);
    } finally {
        btn.disabled = false;
    }
});

// ============================================================
// Опасная зона
// ============================================================
document.getElementById('logout-all-btn').addEventListener('click', async () => {
    if (!confirm('Выйти со всех устройств?')) return;
    try { await post('/settings/logout-all', null); auth.logout(); }
    catch (err) { alert(err.message); }
});

document.getElementById('delete-account-btn').addEventListener('click', async () => {
    if (!confirm('Удалить аккаунт? Это действие необратимо.')) return;
    try { await del('/settings/account'); localStorage.clear(); window.location.href = 'register.html'; }
    catch (err) { alert(err.message); }
});

// --- Приватность ---
document.getElementById('privacy-toggle-btn').addEventListener('click', async () => {
    try {
        const result = await put('/settings/privacy', null);
        updatePrivacyBtn(result.isProfilePublic);
        if (currentProfile) currentProfile.isProfilePublic = result.isProfilePublic;
    } catch (err) { alert(err.message); }
});

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());
