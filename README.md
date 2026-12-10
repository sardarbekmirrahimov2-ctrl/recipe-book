# Книга рецептов

Fullstack-приложение, где пользователи делятся рецептами. Каждый рецепт относится к категории, а понравившиеся рецепты можно добавлять в избранное. Смотреть рецепты может любой посетитель. Добавлять, изменять и удалять их могут только авторизованные пользователи, причём изменять и удалять — только свои.

**Демо:** https://recipe-book-hwlc.onrender.com (вход: `anna@example.com` / `password123`; после простоя первая загрузка занимает около минуты)

## Стек

| Часть | Технологии |
|---|---|
| Backend | Node.js, Express, Drizzle ORM, PostgreSQL 16, bcryptjs, jsonwebtoken (JWT), zod (валидация), cors |
| Frontend | React 18, Vite, React Router, fetch |
| Инфраструктура | Docker Compose (PostgreSQL) |

## Структура

```
backend/
  docker-compose.yml   PostgreSQL, данные в ./pgdata
  sql/schema.sql       создание таблиц
  sql/seed.sql         тестовые данные
  src/schema.js        те же таблицы в Drizzle
  src/routes/          auth, categories, recipes
  src/middleware/      проверка JWT
  src/errors.js        единая обработка ошибок
frontend/
  src/api.js           fetch + заголовок Authorization
  src/AuthContext.jsx  вход, регистрация, хранение токена
  src/pages/           список рецептов, форма рецепта, вход/регистрация
```

## База данных

Четыре таблицы в 3НФ: `users`, `categories`, `recipes`, `favorites`.

![ER-диаграмма](docs/er-diagram.png)

Та же схема в Mermaid:

```mermaid
erDiagram
    USERS ||--o{ RECIPES : "пишет (author_id)"
    CATEGORIES ||--o{ RECIPES : "содержит (category_id)"
    USERS ||--o{ FAVORITES : "user_id"
    RECIPES ||--o{ FAVORITES : "recipe_id"

    USERS {
        serial id PK
        varchar email UK
        varchar name
        varchar password_hash
        timestamptz created_at
    }
    CATEGORIES {
        serial id PK
        varchar name UK
    }
    RECIPES {
        serial id PK
        varchar title
        text description
        int cook_minutes
        int category_id FK
        int author_id FK
        timestamptz created_at
    }
    FAVORITES {
        int user_id PK,FK
        int recipe_id PK,FK
    }
```

- **1:N**: `users → recipes` и `categories → recipes`.
- **M:N**: `users ↔ recipes` через таблицу `favorites`.
- **ON DELETE**:
  - `recipes.category_id` — `RESTRICT`: категорию с рецептами удалить нельзя, API ответит `409`.
  - `recipes.author_id` — `CASCADE`: вместе с пользователем удаляются его рецепты.
  - `favorites.*` — `CASCADE`: запись в избранном без пользователя или рецепта не имеет смысла.

## Установка и запуск

Команды ниже даны для PowerShell (Windows). В macOS и Linux вместо `Copy-Item` используйте `cp`, а `psql` вызывайте просто как `psql`.

### 1. Что установить

- **Node.js 20+** (LTS): https://nodejs.org
- **Git**: https://git-scm.com
- База данных, один из вариантов:
  - **Docker Desktop**: проще всего, база поднимается одной командой;
  - **PostgreSQL 16** без Docker.

### 2. Скачать проект

```powershell
git clone https://github.com/sardarbekmirrahimov2-ctrl/recipe-book.git
cd recipe-book
```

### 3. Поднять базу данных

**Вариант А: Docker**

```powershell
cd backend
docker compose up -d
```

При первом запуске Docker создаст базу и заполнит её из `sql/schema.sql` и `sql/seed.sql`. Пересоздать базу с нуля: `docker compose down`, удалить папку `pgdata`, затем снова `docker compose up -d`.

**Вариант Б: PostgreSQL без Docker**

В установщике PostgreSQL задайте пароль для пользователя `postgres`. Затем в папке `backend` выполните команды; первые две спросят этот пароль, последняя — пароль `recipes`:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -c "CREATE ROLE recipes LOGIN PASSWORD 'recipes';" -c "CREATE DATABASE recipes OWNER recipes;"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d recipes -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U recipes -d recipes -f sql/schema.sql -f sql/seed.sql
```

Последняя команда, если выполнить её повторно, пересоздаёт таблицы и тестовые данные заново.

### 4. Запустить backend

В папке `backend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Должна появиться строка `API: http://localhost:3000/api`. Не закрывайте это окно.

`.env` не хранится в репозитории, поэтому на каждом компьютере его создают из `.env.example`. Для учебного запуска значений из примера достаточно; `JWT_SECRET` можно заменить на любую длинную случайную строку.

### 5. Запустить frontend

Во **втором** окне терминала, в папке `frontend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Откройте http://localhost:5173.

### Частые проблемы

| Симптом | Причина и решение |
|---|---|
| «Сервер недоступен» на сайте | Не запущен backend: проверьте первое окно. |
| `ECONNREFUSED 5432` в окне backend | База не запущена: запустите Docker Desktop или службу PostgreSQL. |
| `password authentication failed` | Пароль в `DATABASE_URL` в `backend/.env` не совпадает с паролем пользователя `recipes` в базе. |
| Порт 5432 занят (Docker) | Уже работает другой PostgreSQL. Укажите `DB_PORT=5433` в `.env` и поменяйте порт в `DATABASE_URL`. |
| `npm` не найден | Закройте и снова откройте терминал после установки Node.js. |
| Тестовые данные не появились (Docker) | Скрипты выполняются только при пустой базе: `docker compose down`, удалить `pgdata`, `docker compose up -d`. |

### Выкладка в интернет

Всё описано в `render.yaml` и разворачивается на [Render](https://render.com) одной кнопкой:

- **recipe-book-db** — бесплатная база PostgreSQL. Её адрес Render сам передаёт сервису в `DATABASE_URL`.
- **recipe-book** — один веб-сервис: `npm run build` в корне собирает фронтенд, и Express отдаёт его вместе с `/api`. При первом запуске (`AUTO_INIT_DB=true`) сервер видит пустую базу и выполняет `sql/schema.sql` и `sql/seed.sql`. `JWT_SECRET` Render генерирует сам.

Как развернуть: Render → **New → Blueprint** → указать этот репозиторий → **Deploy Blueprint**. Через 5–10 минут сайт откроется по адресу вида `https://recipe-book-xxxx.onrender.com`.

Ограничения бесплатного тарифа: сервис засыпает после 15 минут без запросов, и первое открытие после этого занимает около минуты. Бесплатная база Render работает 30 дней, потом её нужно пересоздать.

### Тестовые пользователи

`anna@example.com`, `boris@example.com`, `vera@example.com`, `gleb@example.com`, `dina@example.com`. Пароль у всех: `password123`.

## Эндпоинты

Базовый адрес: `http://localhost:3000/api`. 🔒 — нужен заголовок `Authorization: Bearer <token>`, без него ответ `401`.

### Авторизация

| Метод | Путь | Описание | Коды |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` → `{ token, user }` | 201, 400, 409 |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` | 200, 400, 401 |
| GET 🔒 | `/me` | Текущий пользователь | 200, 401, 404 |
| GET 🔒 | `/me/favorites` | Избранные рецепты текущего пользователя | 200, 401 |

### Рецепты

| Метод | Путь | Описание | Коды |
|---|---|---|---|
| GET | `/recipes` | Список с JOIN категорий и авторов. Фильтры: `?category=1&q=суп&author=2&maxMinutes=30` | 200, 400 |
| GET | `/recipes/:id` | Один рецепт | 200, 400, 404 |
| POST 🔒 | `/recipes` | `{ title, description, cookMinutes, categoryId }` | 201, 400, 401 |
| PUT 🔒 | `/recipes/:id` | Изменить свой рецепт | 200, 400, 401, 403, 404 |
| DELETE 🔒 | `/recipes/:id` | Удалить свой рецепт | 200, 401, 403, 404 |
| POST 🔒 | `/recipes/:id/favorite` | Добавить в избранное | 201, 401, 404, 409 |
| DELETE 🔒 | `/recipes/:id/favorite` | Убрать из избранного | 200, 401, 404 |

### Категории

| Метод | Путь | Описание | Коды |
|---|---|---|---|
| GET | `/categories` | Список с количеством рецептов (LEFT JOIN) | 200 |
| GET | `/categories/:id` | Одна категория | 200, 400, 404 |
| POST 🔒 | `/categories` | `{ name }` | 201, 400, 401, 409 |
| PUT 🔒 | `/categories/:id` | `{ name }` | 200, 400, 401, 404, 409 |
| DELETE 🔒 | `/categories/:id` | Удалить (если в категории есть рецепты — 409) | 200, 401, 404, 409 |

Ошибки всегда приходят в JSON: `{ "error": "текст", "details": [{ "field": "...", "message": "..." }] }`. Битый JSON, неверный `id` и неизвестный маршрут не роняют сервер: в ответ приходит `400` или `404`.

### Пример

```bash
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"anna@example.com\",\"password\":\"password123\"}"
curl "http://localhost:3000/api/recipes?category=2&q=суп"
```
