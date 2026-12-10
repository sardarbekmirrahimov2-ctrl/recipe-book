-- Схема БД «Книга рецептов» (3НФ)
-- users 1:N recipes, categories 1:N recipes, users M:N recipes (через favorites)

DROP TABLE IF EXISTS favorites;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE recipes (
    id           SERIAL PRIMARY KEY,
    title        VARCHAR(200) NOT NULL,
    description  TEXT         NOT NULL DEFAULT '',
    cook_minutes INTEGER      NOT NULL CHECK (cook_minutes > 0),
    -- Категорию нельзя удалить, пока в ней есть рецепты: иначе рецепты «потеряются»
    category_id  INTEGER      NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    -- Удалили пользователя — удаляются и его рецепты
    author_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX recipes_category_idx ON recipes(category_id);
CREATE INDEX recipes_author_idx   ON recipes(author_id);

-- Избранное: связь M:N между users и recipes.
-- Запись не имеет смысла без пользователя или рецепта, поэтому CASCADE с обеих сторон.
CREATE TABLE favorites (
    user_id   INTEGER NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
    recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, recipe_id)
);
