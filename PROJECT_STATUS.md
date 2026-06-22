# Bookshelf — Project Status

## Стек
- **Backend:** ASP.NET Core 10, EF Core 10, PostgreSQL 18
- **Frontend:** Vanilla JS + HTML + CSS + Three.js (3D полка)
- **Auth:** JWT (Access 15 мин + Refresh 7 дней)
- **External API:** Open Library
- **Шрифты:** Sexsmith, Exposure C Two, Drowner, Inter
- **Deploy:** Railway (backend) + GitHub Pages (frontend)

## Архитектура (backend)
```
Domain/         ← User, Book, UserBook, Review, RefreshToken, UserBookStatus
Application/
  DTOs/         ← Auth, Books, Shelf, Reviews, Users
  Services/     ← IJwtService, IAuthService, IBookService, IShelfService,
                   IReviewService, IUserService
Infrastructure/
  Persistence/  ← AppDbContext, миграции
  ExternalApis/ ← OpenLibraryService
Presentation/
  Controllers/  ← Auth, Books, Shelf, Reviews, Users, Settings, Discover
  Middleware/   ← ExceptionMiddleware
```

---

## Фаза 0 — Окружение ✅

---

## Фаза 1 — Backend ✅

Все 15+ эндпоинтов реализованы и протестированы.

---

## Фаза 2 — Frontend ✅

### Страницы
- [x] `index.html` — лендинг для незалогиненных (анимированные символы, hero, features)
- [x] `login.html` + `register.html` — авторизация
- [x] `search.html` — поиск книг + история запросов + сохранение состояния
- [x] `book.html` — страница книги (полка, рейтинг, рецензии)
- [x] `profile.html` — профиль (свой + чужой через ?user=)
- [x] `settings.html` — настройки профиля
- [x] `discover.html` — главная: лучшие книги, читают сейчас, последние рецензии

### JS модули
- [x] `api.js` — fetch + JWT auto-refresh + saveTokens + getCurrentUsername + fadeInImages
- [x] `auth.js` — login / register
- [x] `search.js` — поиск, история (localStorage), сохранение состояния (sessionStorage)
- [x] `book.js` — страница книги, полка, рецензии, средняя оценка
- [x] `profile.js` — профиль (свой/чужой), bfcache refresh
- [x] `settings.js` — аватар (upload + drag-to-crop), имя, пароль, bio, приватность
- [x] `discover.js` — дискавери-страница
- [x] `avatar.js` — детерминированный аватар (символ + градиент по username)

### CSS / Дизайн
- [x] Dark grain aesthetic (#0a0a0a + SVG noise)
- [x] Holographic gradient на логотипе и title
- [x] Shimmer skeleton для загрузки
- [x] Fade-in для обложек книг
- [x] Анимированные символы на лендинге (.𖥔 ✦ ᯓ ★)
- [x] Sexsmith / Exposure / Drowner / Inter типографика

---

## Фаза 2.5 — Расширения backend ✅

### Новые поля / миграции
- [x] `User.Bio` — биография
- [x] `User.IsProfilePublic` — видимость профиля

### Новые эндпоинты
| Метод | Путь | Описание |
|-------|------|----------|
| PUT | /api/settings/username | Смена имени + новые токены |
| PUT | /api/settings/password | Смена пароля (bcrypt) |
| PUT | /api/settings/profile | Аватар URL + bio |
| POST | /api/settings/avatar/upload | Загрузка файла аватара |
| PUT | /api/settings/privacy | Тоггл IsProfilePublic |
| POST | /api/settings/logout-all | Выйти со всех устройств |
| DELETE | /api/settings/account | Удалить аккаунт |
| GET | /api/discover | Лучшие / читают / рецензии |

### Улучшения
- [x] `BookDto` — `AverageRating` + `RatingsCount`
- [x] `ReviewDto` — `IsProfilePublic`
- [x] `UserProfileDto` — `Bio` + `IsProfilePublic`
- [x] OpenLibrary поиск — фильтрация фанфиков (cover + author + edition_count + subjects)
- [x] Байесовский рейтинг в Discover (`score = (n*R + k*C) / (n+k)`)
- [x] `wwwroot/avatars/` — загрузка аватаров на сервер

---

## Фаза 3 — Three.js 3D полка ✅

- [x] `shelf.html` + `js/shelf.js` — отдельная страница полки
- [x] WebGLRenderer, PerspectiveCamera, AmbientLight + DirectionalLight
- [x] 3 полки (ЧИТАЮ / ПРОЧИТАЛ / ХОЧУ ПРОЧИТАТЬ) с планками и боковинами
- [x] Книги — BoxGeometry, обложка на +Z грани, корешок с градиентом и шрифтом Sexsmith
- [x] Текстуры: Open Library `-L.jpg`, анизотропная фильтрация
- [x] Raycaster — hover: книга выдвигается вперёд + tilt по позиции мыши
- [x] Голографический shimmer overlay при наведении (AdditiveBlending)
- [x] Клик → переход на `book.html`
- [x] HTML лейблы с количеством книг на каждой полке
- [x] Ссылка "Полка" в навигации всех страниц

### Планируется (backlog полки)
- [ ] Стикеры — draggable поверх canvas (drag + localStorage)
- [ ] Кастомизация темы полки (цвет фона, тема)
- [ ] Декор между книгами

---

## Фаза 4 — Деплой

- [ ] Backend на Railway
- [ ] PostgreSQL на Railway
- [ ] Frontend на GitHub Pages
- [ ] README + гифка 3D полки

---

## Запланировано (backlog)

- [ ] Стикеры — draggable книжные стикеры на страницах (drag + localStorage позиции)
- [ ] Discover — публичные профили пользователей (поиск по username)
- [ ] Сортировка в поиске Open Library по языку

---

## API эндпоинты (полный список)

| Метод | Путь | Статус |
|-------|------|--------|
| POST | /api/auth/register | ✅ |
| POST | /api/auth/login | ✅ |
| POST | /api/auth/refresh | ✅ |
| POST | /api/auth/logout | ✅ |
| GET | /api/books/search | ✅ |
| GET | /api/books/{id} | ✅ |
| GET | /api/books/{id}/reviews | ✅ |
| POST | /api/books/custom | ✅ |
| PUT | /api/books/custom/{id} | ✅ |
| DELETE | /api/books/custom/{id} | ✅ |
| GET | /api/shelf | ✅ |
| POST | /api/shelf | ✅ |
| PUT | /api/shelf/{id} | ✅ |
| DELETE | /api/shelf/{id} | ✅ |
| POST | /api/reviews | ✅ |
| PUT | /api/reviews/{id} | ✅ |
| DELETE | /api/reviews/{id} | ✅ |
| GET | /api/users/{username} | ✅ |
| GET | /api/users/{username}/reviews | ✅ |
| PUT | /api/settings/username | ✅ |
| PUT | /api/settings/password | ✅ |
| PUT | /api/settings/profile | ✅ |
| POST | /api/settings/avatar/upload | ✅ |
| PUT | /api/settings/privacy | ✅ |
| POST | /api/settings/logout-all | ✅ |
| DELETE | /api/settings/account | ✅ |
| GET | /api/discover | ✅ |

---

## Текущий статус
**Фаза:** 4 — Деплой  
**Что готово:** Фаза 1 (backend) + Фаза 2 (frontend) + Фаза 3 (3D полка) + все расширения  
**Следующий шаг:** Деплой на Railway + GitHub Pages, или стикеры
