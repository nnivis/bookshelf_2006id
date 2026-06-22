import { auth, get, fadeInImages } from './api.js';

if (!auth.isLoggedIn()) window.location.href = 'login.html';

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());

function renderBookGrid(containerId, books, extraBadge) {
    const grid = document.getElementById(containerId);

    if (!books.length) {
        grid.innerHTML = '<p class="empty-state">Пока нет данных</p>';
        return;
    }

    grid.innerHTML = books.map(book => `
        <a href="book.html?id=${book.id}" class="book-card">
            ${book.coverUrl
                ? `<img class="book-cover" src="${esc(book.coverUrl)}" alt="${esc(book.title)}" loading="lazy">`
                : `<div class="book-cover book-cover-placeholder">${esc(book.title.charAt(0).toUpperCase())}</div>`
            }
            <div class="book-info">
                <p class="book-title">${esc(book.title)}</p>
                <p class="book-author">${esc(book.authorName ?? 'Автор неизвестен')}</p>
                ${extraBadge(book)}
            </div>
        </a>
    `).join('');
    fadeInImages(grid);
}

function renderReviews(reviews) {
    const list = document.getElementById('reviews-list');

    if (!reviews.length) {
        list.innerHTML = '<p class="empty-state">Рецензий пока нет</p>';
        return;
    }

    list.innerHTML = reviews.map(r => `
        <a href="book.html?id=${r.bookId}" class="discover-review-card">
            ${r.bookCover
                ? `<img class="discover-review-cover" src="${esc(r.bookCover)}" alt="${esc(r.bookTitle)}" loading="lazy">`
                : `<div class="discover-review-cover book-cover-placeholder">${esc(r.bookTitle.charAt(0))}</div>`
            }
            <div class="discover-review-body">
                <p class="discover-review-book">${esc(r.bookTitle)}</p>
                <p class="discover-review-text">${esc(r.text)}</p>
                <p class="discover-review-meta">
                    <span class="review-username">${esc(r.username)}</span>
                    <span class="review-date">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</span>
                </p>
            </div>
        </a>
    `).join('');
    fadeInImages(list);
}

async function init() {
    // Скелетон
    ['popular-grid', 'reading-grid'].forEach(id => {
        document.getElementById(id).innerHTML = Array(4).fill(`
            <div class="book-card">
                <div class="book-cover skeleton"></div>
                <div class="skeleton" style="height:11px;width:75%;margin-top:10px"></div>
                <div class="skeleton" style="height:9px;width:50%;margin-top:6px"></div>
            </div>
        `).join('');
    });

    try {
        const data = await get('/discover');

        renderBookGrid('popular-grid', data.popular, b =>
            b.averageRating != null
                ? `<p class="book-rating">${'★'.repeat(Math.round(b.averageRating))}${'☆'.repeat(5 - Math.round(b.averageRating))} ${b.averageRating.toFixed(1)}</p>`
                : ''
        );

        renderBookGrid('reading-grid', data.reading, b =>
            `<p class="book-status">${b.readersCount} читают сейчас</p>`
        );

        renderReviews(data.reviews);
    } catch (err) {
        console.error(err);
    }
}

init();
