# Bookshelf — Project Status

## Стек
- **Backend:** ASP.NET Core 10, EF Core 10, PostgreSQL 18
- **Frontend:** Vanilla JS + HTML + CSS + Three.js
- **Auth:** JWT (Access 15 мин + Refresh 7 дней)
- **External API:** Open Library
- **Deploy:** Railway (backend) + GitHub Pages (frontend)

## Архитектура (backend)
```
Domain/         ← сущности (User, Book, UserBook, Review, RefreshToken, UserBookStatus)
Application/
  DTOs/         ← Auth, Books, Shelf, Reviews
  Services/     ← сервисы + интерфейсы
Infrastructure/
  Persistence/  ← AppDbContext, миграции, репозитории
  ExternalApis/ ← OpenLibraryService
Presentation/
  Controllers/  ← Auth, Books, Shelf, Reviews, Users
  Middleware/   ← ExceptionMiddleware
```

---

## Фаза 0 — Окружение ✅
- [x] .NET SDK 10.0.202
- [x] PostgreSQL 18 (локально)
- [x] dotnet-ef 10.0.9
- [x] База данных `bookshelf` создана в pgAdmin
- [x] Проект `dotnet new webapi -n Bookshelf.API`
- [x] Пакеты: Npgsql.EF, EF.Tools, BCrypt.Net-Next, JwtBearer

---

## Фаза 1 — Backend

### Дни 1–2: Модели и БД ✅
- [x] Domain сущности: User, Book, UserBook, Review, RefreshToken, UserBookStatus
- [x] DTOs: Auth, Books, Shelf, Reviews
- [x] AppDbContext (Infrastructure/Persistence/)
- [x] Fluent API конфигурация (уникальные индексы, FK)
- [x] appsettings.json — строка подключения к PostgreSQL
- [x] Первая миграция + database update
- [x] Program.cs — подключить EF Core, JWT, CORS

### Дни 3–4: Авторизация ✅
- [x] IJwtService + JwtService (Application/Services/)
- [x] IAuthService + AuthService
- [x] AuthController (Presentation/Controllers/)
- [x] Чекпоинт: Postman — register → login → получить токены

### Дни 5–6: Open Library + книги ✅
- [x] IOpenLibraryService + OpenLibraryService (Infrastructure/ExternalApis/)
- [x] IBookService + BookService (Application/Services/)
- [x] BooksController
- [x] Чекпоинт: поиск книги → данные кэшируются в БД

### Дни 7–8: Полка + Рецензии ✅
- [x] IShelfService + ShelfService
- [x] IReviewService + ReviewService
- [x] ShelfController, ReviewsController
- [ ] Загрузка обложки в wwwroot/uploads/ (отложено на дни 9–10)

### Дни 9–10: Профиль + Финализация ✅
- [x] UsersController (профиль + статистика)
- [x] ExceptionMiddleware
- [x] CORS настройка
- [x] Полный прогон всех эндпоинтов через Swagger (Scalar)
- [x] JsonStringEnumConverter (enum как строки в JSON)
- [x] Scalar UI — http://localhost:5152/scalar

---

## Фаза 2 — Frontend базовый

### Дни 1–2: api.js
- [ ] fetch-обёртки get/post/put/delete с JWT
- [ ] Автообновление токена при 401

### Дни 3–4: Auth + Поиск
- [ ] login.html, register.html
- [ ] search.html — карточки книг

### Дни 5–6: Книга + Профиль
- [ ] book.html — обложка, статус, рецензии
- [ ] profile.html — аватар, статистика, лента

### День 7: CSS
- [ ] Тёмная тема, палитра, типографика (Playfair Display + Inter)

---

## Фаза 3 — Three.js 3D полка

### Дни 1–2: Базовая сцена
- [ ] Рендерер, камера, освещение
- [ ] Геометрия полки

### Дни 3–4: Текстуры + Hover
- [ ] Загрузка обложек через TextureLoader
- [ ] Raycaster — поворот и выдвижение книги при наведении

### Дни 5–6: Листание
- [ ] Кнопки ← → с lerp-анимацией

### День 7: Интеграция
- [ ] Загрузка реальных книг из API
- [ ] Клик → переход на страницу книги

---

## Фаза 4 — Деплой

- [ ] Backend на Railway
- [ ] PostgreSQL на Railway
- [ ] Frontend на GitHub Pages
- [ ] README + гифка 3D полки

---

## API эндпоинты

| Метод | Путь | Сервис | Статус |
|-------|------|--------|--------|
| POST | /api/auth/register | AuthService | ✅ |
| POST | /api/auth/login | AuthService | ✅ |
| POST | /api/auth/refresh | AuthService | ✅ |
| POST | /api/auth/logout | AuthService | ✅ |
| GET | /api/books/search | BookService | ✅ |
| GET | /api/books/{id} | BookService | ✅ |
| GET | /api/books/{id}/reviews | ReviewService | ✅ |
| POST | /api/books/custom | BookService | ✅ |
| PUT | /api/books/custom/{id} | BookService | ✅ |
| DELETE | /api/books/custom/{id} | BookService | ✅ |
| GET | /api/shelf | ShelfService | ✅ |
| POST | /api/shelf | ShelfService | ✅ |
| PUT | /api/shelf/{id} | ShelfService | ✅ |
| DELETE | /api/shelf/{id} | ShelfService | ✅ |
| POST | /api/reviews | ReviewService | ✅ |
| PUT | /api/reviews/{id} | ReviewService | ✅ |
| DELETE | /api/reviews/{id} | ReviewService | ✅ |
| GET | /api/users/{username} | UsersController | ✅ |
| GET | /api/users/{username}/reviews | ReviewService | ✅ |
| PUT | /api/profile | UsersController | ✅ |

---

## Текущий статус
**Фаза:** 2 — Frontend базовый  
**Текущий шаг:** api.js — fetch-обёртки с JWT  
**Следующий шаг:** api.js → login.html / register.html → search.html
