import { auth, get, getCurrentUsername, fadeInImages } from './api.js';
import { renderAvatar } from './avatar.js';

if (!auth.isLoggedIn()) window.location.href = 'login.html';

const STATUS_LABELS = {
    Reading:    'Читаю',
    Read:       'Прочитал',
    WantToRead: 'Хочу прочитать',
};

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Если ?user= задан — смотрим чужой профиль, иначе свой
const urlParams   = new URLSearchParams(window.location.search);
const viewUser    = urlParams.get('user');
const isOwnProfile = !viewUser;

async function init() {
    const username = viewUser ?? getCurrentUsername();
    if (!username) return;

    const encoded = encodeURIComponent(username);

    try {
        const [profile, reviews] = await Promise.all([
            get(`/users/${encoded}`),
            get(`/users/${encoded}/reviews`),
        ]);

        // Чужой профиль может быть скрыт
        if (!isOwnProfile && !profile.isProfilePublic) {
            document.querySelector('main').innerHTML = `
                <div class="profile-private">
                    <p class="profile-private-title">Профиль скрыт</p>
                    <p class="profile-private-desc">Этот пользователь закрыл свой профиль</p>
                </div>
            `;
            return;
        }

        renderProfile(profile);
        renderStats(profile);
        renderReviews(reviews);

        // Полка — только свой профиль
        if (isOwnProfile) {
            const shelf = await get('/shelf');
            renderShelf(shelf);
            // Показываем кнопку настроек только для своего профиля
            document.getElementById('settings-link')?.classList.remove('hidden');
        } else {
            document.getElementById('shelf-section')?.classList.add('hidden');
            document.getElementById('settings-link')?.classList.add('hidden');
        }
    } catch {
        document.querySelector('main').innerHTML = '<p class="error-message">Пользователь не найден.</p>';
    }
}

function renderProfile(profile) {
    document.title = `${profile.username} — Bookshelf`;
    document.getElementById('profile-username').textContent = profile.username;
    document.getElementById('profile-joined').textContent =
        'На сайте с ' + new Date(profile.createdAt).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });

    const bioEl = document.getElementById('profile-bio');
    bioEl.textContent = profile.bio ?? '';
    bioEl.classList.toggle('hidden', !profile.bio);

    const avatarEl = document.getElementById('avatar');
    renderAvatar(avatarEl, profile.avatarUrl, profile.username);
    fadeInImages(avatarEl);
}

function renderStats(profile) {
    document.getElementById('stat-read').textContent     = profile.booksRead;
    document.getElementById('stat-reading').textContent  = profile.booksReading;
    document.getElementById('stat-want').textContent     = profile.booksWantToRead;
    document.getElementById('stat-reviews').textContent  = profile.reviewsCount;
}

function renderShelf(shelf) {
    const list = document.getElementById('shelf-list');
    if (shelf.length === 0) {
        list.innerHTML = '<p class="empty-state">Полка пуста — найдите книги в поиске.</p>';
        return;
    }
    list.innerHTML = shelf.map(entry => `
        <a href="book.html?id=${entry.book.id}" class="book-card">
            ${entry.book.coverUrl
                ? `<img class="book-cover" src="${esc(entry.book.coverUrl)}" alt="${esc(entry.book.title)}" loading="lazy">`
                : `<div class="book-cover book-cover-placeholder">${esc(entry.book.title.charAt(0).toUpperCase())}</div>`
            }
            <div class="book-info">
                <p class="book-title">${esc(entry.book.title)}</p>
                <p class="book-author">${esc(entry.book.authorName ?? 'Автор неизвестен')}</p>
                <p class="book-status">${esc(STATUS_LABELS[entry.status] ?? entry.status)}</p>
                ${entry.rating ? `<p class="book-rating">${'★'.repeat(entry.rating)}${'☆'.repeat(5 - entry.rating)}</p>` : ''}
            </div>
        </a>
    `).join('');
    fadeInImages(list);
}

function renderReviews(reviews) {
    const list = document.getElementById('reviews-list');
    if (reviews.length === 0) {
        list.innerHTML = '<p class="empty-state">Рецензий пока нет.</p>';
        return;
    }
    list.innerHTML = reviews.map(r => `
        <a href="book.html?id=${r.bookId}" class="review-card">
            <div class="review-header">
                <span class="review-book-title">${esc(r.bookTitle ?? 'Книга')}</span>
                <span class="review-date">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</span>
            </div>
            <p class="review-text">${esc(r.text)}</p>
        </a>
    `).join('');
}

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());

init();
window.addEventListener('pageshow', (e) => { if (e.persisted) init(); });
