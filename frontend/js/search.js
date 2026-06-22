import { auth, get, fadeInImages } from './api.js';

if (!auth.isLoggedIn()) {
    window.location.href = 'login.html';
}

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const HISTORY_KEY = 'bookshelf_search_history';
const STATE_KEY   = 'bookshelf_search_state';

const form       = document.getElementById('search-form');
const input      = document.getElementById('search-input');
const grid       = document.getElementById('books-grid');
const hint       = document.getElementById('hint');
const errorMsg   = document.getElementById('error-msg');
const historyEl  = document.getElementById('search-history');

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());

// ============================================================
// История поиска
// ============================================================
function getHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]'); }
    catch { return []; }
}

function addToHistory(query) {
    const history = [query, ...getHistory().filter(q => q !== query)].slice(0, 8);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function removeFromHistory(query) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(getHistory().filter(q => q !== query)));
}

function renderHistory() {
    const history = getHistory();
    if (history.length === 0 || input.value.trim()) {
        historyEl.classList.add('hidden');
        return;
    }

    historyEl.innerHTML = history.map(q => `
        <div class="history-item" data-query="${esc(q)}">
            <span class="history-query">${esc(q)}</span>
            <button class="history-remove" data-query="${esc(q)}" title="Удалить">×</button>
        </div>
    `).join('');
    historyEl.classList.remove('hidden');

    historyEl.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
            input.value = item.dataset.query;
            historyEl.classList.add('hidden');
            doSearch(item.dataset.query);
        });
    });

    historyEl.querySelectorAll('.history-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeFromHistory(btn.dataset.query);
            renderHistory();
        });
    });
}

input.addEventListener('focus', () => {
    if (!input.value.trim()) renderHistory();
});

input.addEventListener('input', () => {
    if (input.value.trim()) {
        historyEl.classList.add('hidden');
    } else {
        renderHistory();
    }
});

input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') historyEl.classList.add('hidden');
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) historyEl.classList.add('hidden');
});

// ============================================================
// Сохранение / восстановление состояния
// ============================================================
function saveState(query, books) {
    sessionStorage.setItem(STATE_KEY, JSON.stringify({ query, books }));
}

function restoreState() {
    try {
        const raw = sessionStorage.getItem(STATE_KEY);
        if (!raw) return false;
        const { query, books } = JSON.parse(raw);
        if (!query || !books) return false;
        input.value = query;
        hint.classList.add('hidden');
        renderBooks(books);
        return true;
    } catch { return false; }
}

// ============================================================
// Рендер книг
// ============================================================
function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove('hidden');
}

function hideError() {
    errorMsg.classList.add('hidden');
}

function renderBooks(books) {
    grid.innerHTML = '';
    hint.classList.add('hidden');

    if (books.length === 0) {
        hint.textContent = 'Ничего не найдено';
        hint.classList.remove('hidden');
        return;
    }

    for (const book of books) {
        const id   = book.id ?? book.openLibraryKey;
        const card = document.createElement('a');
        card.href      = `book.html?id=${id}`;
        card.className = 'book-card';
        card.innerHTML = `
            ${book.coverUrl
                ? `<img class="book-cover" src="${book.coverUrl}" alt="${esc(book.title)}" loading="lazy">`
                : `<div class="book-cover book-cover-placeholder">${esc(book.title.charAt(0).toUpperCase())}</div>`
            }
            <div class="book-info">
                <p class="book-title">${esc(book.title)}</p>
                <p class="book-author">${esc(book.authorName ?? 'Автор неизвестен')}</p>
                ${book.year ? `<p class="book-year">${book.year}</p>` : ''}
            </div>
        `;
        grid.appendChild(card);
    }
    fadeInImages(grid);
}

// ============================================================
// Поиск
// ============================================================
async function doSearch(q) {
    hideError();
    historyEl.classList.add('hidden');
    hint.classList.add('hidden');

    grid.innerHTML = Array(5).fill(`
        <div class="book-card">
            <div class="book-cover skeleton"></div>
            <div class="skeleton" style="height:11px;width:75%;margin-top:10px"></div>
            <div class="skeleton" style="height:9px;width:50%;margin-top:6px"></div>
        </div>
    `).join('');

    try {
        const books = await get(`/books/search?q=${encodeURIComponent(q)}`);
        renderBooks(books);
        saveState(q, books);
        addToHistory(q);
    } catch (err) {
        grid.innerHTML = '';
        showError(err.message);
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) doSearch(q);
});

// При обновлении страницы сбрасываем состояние, при навигации назад — восстанавливаем
const navType = performance.getEntriesByType('navigation')[0]?.type;
if (navType === 'reload') {
    sessionStorage.removeItem(STATE_KEY);
} else {
    restoreState();
}

// Возврат через bfcache (кнопка "Назад" — страница из кеша браузера)
window.addEventListener('pageshow', (e) => {
    if (e.persisted) restoreState();
});
