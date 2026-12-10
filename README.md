# Книга рецептов

Fullstack-приложение, где пользователи делятся рецептами. Каждый рецепт относится к категории, а понравившиеся рецепты можно добавлять в избранное. Смотреть рецепты может любой посетитель. Добавлять, изменять и удалять их могут только авторизованные пользователи, причём изменять и удалять — только свои.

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

Нужны **Node.js 20+** и **Docker Desktop**.

### 1. Backend

```bash
cd backend
cp .env.example .env        # в Windows: copy .env.example .env
docker compose up -d        # PostgreSQL; schema.sql и seed.sql применятся сами при первом запуске
npm install
npm run dev                 # http://localhost:3000/api
```

Пересоздать БД с нуля: `docker compose down`, удалить папку `pgdata`, затем снова `docker compose up -d`.

Без Docker (локальный PostgreSQL 16):

```bash
psql -U postgres -c "CREATE ROLE recipes LOGIN PASSWORD 'recipes';" -c "CREATE DATABASE recipes OWNER recipes;"
psql -U postgres -d recipes -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"
psql -U recipes -d recipes -f sql/schema.sql -f sql/seed.sql
```

Те же две последние команды пересоздают таблицы и тестовые данные заново.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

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
