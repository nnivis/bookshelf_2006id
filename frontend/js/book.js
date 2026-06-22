import { auth, get, post, put, del, getCurrentUsername, fadeInImages } from './api.js';

const params  = new URLSearchParams(window.location.search);
const bookId  = params.get('id');

if (!bookId) window.location.href = 'search.html';

const loggedIn = auth.isLoggedIn();

const STATUS_LABELS = {
    Reading:    'Читаю',
    Read:       'Прочитал',
    WantToRead: 'Хочу прочитать',
};

// Экранируем пользовательские строки перед вставкой в innerHTML
function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}


function plural(n, one, few, many) {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
}

let book             = null;
let shelfEntry       = null;
let myReview         = null;
let isEditingShelf   = false;
const currentUsername = getCurrentUsername();

async function init() {
    // Показываем скелетон пока грузятся данные с сервера
    document.getElementById('cover').classList.add('skeleton');
    document.getElementById('book-title').innerHTML  = '<span class="skeleton" style="display:block;height:2.5rem;width:70%;border-radius:4px"></span>';
    document.getElementById('book-author').innerHTML = '<span class="skeleton" style="display:block;height:1rem;width:40%;border-radius:4px;margin-top:8px"></span>';

    try {
        book = await get(`/books/${bookId}`);
    } catch {
        document.querySelector('main').innerHTML = '<p class="error-message">Книга не найдена.</p>';
        return;
    }

    renderBook(book);
    document.title = `${book.title} — Bookshelf`;

    const [reviews, shelf] = await Promise.all([
        get(`/books/${book.id}/reviews`),
        loggedIn ? get('/shelf') : Promise.resolve([]),
    ]);

    if (loggedIn) {
        shelfEntry = shelf.find(e => e.book.id === book.id) ?? null;
        myReview   = reviews.find(r => r.username === currentUsername) ?? null;
        renderShelfControls();
        renderReviewForm();
    }

    renderReviews(reviews);
}

function renderBook(b) {
    const cover = document.getElementById('cover');
    cover.classList.remove('skeleton');
    cover.src = b.coverUrl ?? 'img/no-cover.svg';
    cover.alt = b.title;
    fadeInImages(cover.parentElement);

    document.getElementById('book-title').textContent  = b.title;
    document.getElementById('book-author').textContent = b.authorName ?? 'Автор неизвестен';
    document.getElementById('book-year').textContent   = b.year ?? '';
    document.getElementById('book-desc').textContent   = b.description ?? '';

    const ratingEl = document.getElementById('book-rating-avg');
    if (b.averageRating != null && b.ratingsCount > 0) {
        const stars = Math.round(b.averageRating);
        ratingEl.innerHTML =
            `<span class="avg-stars">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</span>` +
            `<span class="avg-value">${b.averageRating.toFixed(1)}</span>` +
            `<span class="avg-count">${b.ratingsCount} ${plural(b.ratingsCount, 'оценка', 'оценки', 'оценок')}</span>`;
    } else {
        ratingEl.textContent = '';
    }
}

function renderShelfControls() {
    const container = document.getElementById('shelf-controls');

    if (!shelfEntry) {
        container.innerHTML = `
            <p class="shelf-label">Добавить на полку:</p>
            <div class="shelf-buttons">
                ${Object.entries(STATUS_LABELS).map(([val, label]) =>
                    `<button class="btn-shelf" data-status="${val}">${esc(label)}</button>`
                ).join('')}
            </div>
        `;
        container.querySelectorAll('.btn-shelf').forEach(btn =>
            btn.addEventListener('click', () => addToShelf(btn.dataset.status))
        );
        return;
    }

    if (!isEditingShelf) {
        const stars = shelfEntry.rating
            ? '★'.repeat(shelfEntry.rating) + '☆'.repeat(5 - shelfEntry.rating)
            : null;
        container.innerHTML = `
            <p class="shelf-label">На полке:</p>
            <p class="shelf-status-text">${esc(STATUS_LABELS[shelfEntry.status])}</p>
            ${stars ? `
            <p class="shelf-rating-display">
                Ваша оценка — <span class="shelf-stars">${stars}</span>
            </p>` : ''}
            <div class="shelf-actions">
                <button id="edit-shelf-btn" class="btn-ghost">Изменить</button>
                <button id="remove-shelf-btn" class="btn-ghost">Удалить с полки</button>
            </div>
        `;
        document.getElementById('edit-shelf-btn').addEventListener('click', () => {
            isEditingShelf = true;
            renderShelfControls();
        });
        document.getElementById('remove-shelf-btn').addEventListener('click', removeFromShelf);
        return;
    }

    container.innerHTML = `
        <p class="shelf-label">На полке:</p>
        <select id="status-select">
            ${Object.entries(STATUS_LABELS).map(([val, label]) =>
                `<option value="${val}" ${shelfEntry.status === val ? 'selected' : ''}>${esc(label)}</option>`
            ).join('')}
        </select>
        ${shelfEntry.status === 'Read' ? `
        <label class="rating-label">Оценка (1–5):
            <input type="number" id="rating-input" min="1" max="5"
                value="${shelfEntry.rating ?? ''}" placeholder="—">
        </label>` : ''}
        <div class="shelf-actions">
            <button id="update-shelf-btn" class="btn-primary">Сохранить</button>
            <button id="cancel-shelf-btn" class="btn-ghost">Отмена</button>
            <button id="remove-shelf-btn" class="btn-ghost">Удалить с полки</button>
        </div>
    `;
    document.getElementById('update-shelf-btn').addEventListener('click', updateShelf);
    document.getElementById('cancel-shelf-btn').addEventListener('click', () => {
        isEditingShelf = false;
        renderShelfControls();
    });
    document.getElementById('remove-shelf-btn').addEventListener('click', removeFromShelf);
}

async function addToShelf(status) {
    try {
        shelfEntry = await post('/shelf', { bookId: book.id, status });
        // Если добавили как "Прочитал" — сразу открываем форму с оценкой
        isEditingShelf = status === 'Read';
        renderShelfControls();
        renderReviewForm();
    } catch (err) { alert(err.message); }
}

async function updateShelf() {
    const status = document.getElementById('status-select').value;
    const ratingInput = document.getElementById('rating-input');
    const rating = (status === 'Read' && ratingInput)
        ? (ratingInput.value ? parseInt(ratingInput.value, 10) : null)
        : null;

    try {
        shelfEntry = await put(`/shelf/${shelfEntry.id}`, { status, rating });
        isEditingShelf = false;
        renderShelfControls();
        renderReviewForm();
    } catch (err) { alert(err.message); }
}

async function removeFromShelf() {
    try {
        await del(`/shelf/${shelfEntry.id}`);
        shelfEntry = null;
        renderShelfControls();
        renderReviewForm();
    } catch (err) { alert(err.message); }
}

function renderReviewForm() {
    const container = document.getElementById('review-form-container');

    if (myReview) {
        container.innerHTML = `
            <div class="my-review-controls">
                <p class="review-own-label">Ваша рецензия</p>
                <div class="review-actions">
                    <button id="edit-review-btn" class="btn-ghost">Редактировать</button>
                    <button id="delete-review-btn" class="btn-ghost">Удалить</button>
                </div>
            </div>
        `;
        document.getElementById('edit-review-btn').addEventListener('click', showEditForm);
        document.getElementById('delete-review-btn').addEventListener('click', deleteReview);
        return;
    }

    if (shelfEntry?.status !== 'Read') {
        container.innerHTML = `
            <p class="review-hint">
                ${shelfEntry ? 'Отметьте книгу как «Прочитал», чтобы оставить рецензию' : 'Добавьте книгу на полку и отметьте как «Прочитал»'}
            </p>
        `;
        return;
    }

    container.innerHTML = `
        <form id="add-review-form" class="review-form">
            <textarea id="review-text" placeholder="Напишите рецензию..." rows="4" required></textarea>
            <button type="submit" class="btn-primary">Опубликовать</button>
        </form>
    `;
    document.getElementById('add-review-form').addEventListener('submit', submitReview);
}

function showEditForm() {
    const container = document.getElementById('review-form-container');
    container.innerHTML = `
        <form id="edit-review-form" class="review-form">
            <textarea id="review-text-edit" rows="4" required>${esc(myReview.text)}</textarea>
            <div class="shelf-actions">
                <button type="submit" class="btn-primary">Сохранить</button>
                <button type="button" id="cancel-edit-btn" class="btn-ghost">Отмена</button>
            </div>
        </form>
    `;
    document.getElementById('edit-review-form').addEventListener('submit', updateReview);
    document.getElementById('cancel-edit-btn').addEventListener('click', renderReviewForm);
}

async function submitReview(e) {
    e.preventDefault();
    const text = document.getElementById('review-text').value.trim();
    if (!text) return;

    try {
        myReview = await post('/reviews', { bookId: book.id, text });
        renderReviewForm();
        await refreshReviews();
    } catch (err) { alert(err.message); }
}

async function updateReview(e) {
    e.preventDefault();
    const text = document.getElementById('review-text-edit').value.trim();
    if (!text) return;

    try {
        myReview = await put(`/reviews/${myReview.id}`, { text });
        renderReviewForm();
        await refreshReviews();
    } catch (err) { alert(err.message); }
}

async function deleteReview() {
    try {
        await del(`/reviews/${myReview.id}`);
        myReview = null;
        renderReviewForm();
        await refreshReviews();
    } catch (err) { alert(err.message); }
}

async function refreshReviews() {
    const reviews = await get(`/books/${book.id}/reviews`);
    renderReviews(reviews);
}

function renderReviews(reviews) {
    const list = document.getElementById('reviews-list');

    if (reviews.length === 0) {
        list.innerHTML = '<p class="no-reviews">Рецензий пока нет.</p>';
        return;
    }

    list.innerHTML = reviews.map(r => {
        const isOwn = r.username === currentUsername;
        const usernameHtml = r.isProfilePublic
            ? `<a href="profile.html?user=${encodeURIComponent(r.username)}" class="review-username review-username-link">${esc(r.username)}</a>`
            : `<span class="review-username">${esc(r.username)}</span>`;
        return `
        <div class="review-card ${isOwn ? 'my-review-card' : ''}">
            <div class="review-header">
                ${usernameHtml}
                <span class="review-date">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</span>
            </div>
            <p class="review-text">${esc(r.text)}</p>
        </div>`;
    }).join('');
}

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());

init();
