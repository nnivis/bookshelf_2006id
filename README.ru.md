# Bookshelf

🇬🇧 [Read in English](README.md)

Веб-приложение для трекинга книг с интерактивной 3D-полкой на Three.js. Ищи книги через Open Library, ставь оценки и пиши рецензии, управляй списком чтения и смотри коллекцию как 3D-сцену.

---

<!-- Сюда скриншоты/гифки -->
<!-- ![preview](assets/preview.gif) -->

---

## О проекте

Bookshelf — портфолио-проект с акцентом на чистую слоистую архитектуру в ASP.NET Core и собственный 3D-рендерер на Three.js. Пользователи ищут настоящие книги через Open Library API, добавляют их на полки по статусу (Читаю / Прочитал / Хочу прочитать), оставляют рецензии и смотрят что читают другие на странице Discover. 3D-полка рендерит обложки книг как текстурированные меши с анимацией при наведении и голографическим shimmer-эффектом.

---

## Возможности

- Поиск книг через Open Library с фильтрацией фанфиков (обложка + автор + количество изданий + теги)
- 3D-полка — три полки по статусу чтения, выдвижение книги при наведении с tilt, голографический shimmer overlay
- Звёздные оценки + текстовые рецензии на каждую книгу
- Байесовский рейтинг на Discover (`score = (n·R + k·C) / (n+k)`)
- Профили пользователей — переключатель публичности, биография, загрузка аватара с drag-to-crop
- Настройки — смена имени (аннулирует все сессии), смена пароля, удаление аккаунта
- JWT-аутентификация — access token 15 мин + refresh token 7 дней, хранится как SHA-256 хеш в БД
- Детерминированный аватар — символ + градиент генерируются из имени пользователя

---

## Архитектура

| Паттерн | Реализация |
|---|---|
| Слоистая архитектура | Domain → Application → Infrastructure → Presentation |
| Аутентификация | `IJwtService` / `IAuthService` — JWT + BCrypt workFactor 12 |
| Сервисы | `IBookService`, `IShelfService`, `IReviewService`, `IUserService` |
| Внешний API | `IOpenLibraryService` — HTTP-клиент с кешированием результатов в БД |
| Rate Limiting | Встроенный в ASP.NET Core — `AuthPolicy` на auth и settings эндпоинтах |
| Миграции | EF Core code-first — `AppDbContext` + Fluent API |

---

## Технологии

- **Backend:** ASP.NET Core 10, EF Core 10, PostgreSQL 18
- **Аутентификация:** JWT Bearer + BCrypt.Net-Next
- **Frontend:** Vanilla JS (ES modules), HTML, CSS
- **3D:** Three.js
- **Внешний API:** Open Library
- **Шрифты:** Sexsmith, Exposure C Two, Drowner, Inter

---

## Запуск

1. Клонировать репозиторий
2. Создать `backend/Bookshelf.API/appsettings.Development.json`:
```json
{
  "ConnectionStrings": {
    "Default": "Host=localhost;Database=bookshelf;Username=postgres;Password=yourpassword"
  },
  "Jwt": {
    "Secret": "your-secret-key-min-32-chars",
    "Issuer": "bookshelf-api",
    "Audience": "bookshelf-client",
    "AccessTokenExpirationMinutes": 15,
    "RefreshTokenExpirationDays": 7
  }
}
```
3. Применить миграции: `dotnet ef database update` в `backend/Bookshelf.API/`
4. Запустить API: `dotnet run` — доступен на `http://localhost:5152`
5. Открыть `frontend/index.html` через локальный сервер (например Live Server на порту 5500)

---

## Контакты

- GitHub: [nnivis](https://github.com/nnivis)
