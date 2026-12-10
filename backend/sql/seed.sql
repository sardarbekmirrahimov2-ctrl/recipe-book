-- Тестовые данные. У всех пользователей пароль: password123
-- Хеш bcrypt строит сам Postgres (расширение pgcrypto), формат совместим с bcryptjs.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (email, name, password_hash) VALUES
    ('anna@example.com',  'Анна',    crypt('password123', gen_salt('bf', 10))),
    ('boris@example.com', 'Борис',   crypt('password123', gen_salt('bf', 10))),
    ('vera@example.com',  'Вера',    crypt('password123', gen_salt('bf', 10))),
    ('gleb@example.com',  'Глеб',    crypt('password123', gen_salt('bf', 10))),
    ('dina@example.com',  'Дина',    crypt('password123', gen_salt('bf', 10)));

INSERT INTO categories (name) VALUES
    ('Завтраки'),
    ('Супы'),
    ('Горячее'),
    ('Салаты'),
    ('Десерты');

INSERT INTO recipes (title, description, cook_minutes, category_id, author_id) VALUES
    ('Сырники',          'Творог, яйцо, мука, сахар. Обжарить с двух сторон.',       25, 1, 1),
    ('Овсяная каша',     'Овсянка на молоке с бананом и мёдом.',                      10, 1, 2),
    ('Борщ',             'Свёкла, капуста, картофель, говядина. Подавать со сметаной.', 120, 2, 1),
    ('Тыквенный суп',    'Крем-суп из запечённой тыквы со сливками.',                 45, 2, 3),
    ('Плов',             'Рис, баранина, морковь, лук, зира. Готовить в казане.',     90, 3, 4),
    ('Паста карбонара',  'Спагетти, гуанчиале, желтки, пекорино.',                   20, 3, 2),
    ('Цезарь',           'Романо, курица, гренки, соус на основе анчоусов.',          30, 4, 5),
    ('Чизкейк',          'Сливочный сыр, печенье, сливочное масло. Выпекать на водяной бане.', 80, 5, 3);

INSERT INTO favorites (user_id, recipe_id) VALUES
    (1, 5), (1, 8), (2, 1), (3, 3), (4, 6), (5, 2);
