const BASE_URL = 'http://localhost:5152/api';

export function saveTokens(tokens) {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
}

function clearTokens() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
}

export async function tryRefresh() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) return false;

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
    });

    if (!res.ok) return false;

    saveTokens(await res.json());
    return true;
}

async function request(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('accessToken');
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const init = { method, headers, cache: 'no-store' };
    if (body !== null) init.body = JSON.stringify(body);

    let res = await fetch(`${BASE_URL}${path}`, init);

    if (res.status === 401) {
        const refreshed = await tryRefresh();
        if (!refreshed) {
            clearTokens();
            window.location.href = 'login.html';
            return null;
        }
        headers['Authorization'] = `Bearer ${localStorage.getItem('accessToken')}`;
        res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
    }

    if (res.status === 204) return null;

    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
    return data;
}

export const auth = {
    async register(email, username, password) {
        const tokens = await request('POST', '/auth/register', { email, username, password });
        saveTokens(tokens);
        return tokens;
    },

    async login(email, password) {
        const tokens = await request('POST', '/auth/login', { email, password });
        saveTokens(tokens);
        return tokens;
    },

    async logout() {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
            fetch(`${BASE_URL}/auth/logout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken })
            }).catch(() => {});
        }
        clearTokens();
        window.location.href = 'login.html';
    },

    isLoggedIn: () => !!localStorage.getItem('accessToken'),
};

// Unicode-safe JWT decode (atob ломает кириллицу и emoji)
export function getCurrentUsername() {
    const token = localStorage.getItem('accessToken');
    if (!token) return null;
    try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const json = decodeURIComponent(
            atob(base64).split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
        );
        return JSON.parse(json).username ?? null;
    } catch { return null; }
}

// Плавное появление обложек после загрузки
export function fadeInImages(container) {
    container.querySelectorAll('img.book-cover, img.book-cover-large, img.avatar-img').forEach(img => {
        if (img.complete) {
            img.classList.add('loaded');
        } else {
            img.addEventListener('load',  () => img.classList.add('loaded'));
            img.addEventListener('error', () => img.classList.add('loaded')); // показываем даже если ошибка
        }
    });
}

export const get = (path) => request('GET', path);
export const post = (path, body) => request('POST', path, body);
export const put = (path, body) => request('PUT', path, body);
export const del = (path) => request('DELETE', path);
