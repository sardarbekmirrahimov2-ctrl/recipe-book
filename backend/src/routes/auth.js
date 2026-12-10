import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db.js';
import { users, recipes, categories, favorites } from '../schema.js';
import { asyncHandler, HttpError, notFound } from '../errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  name: z.string().trim().min(2, 'Имя минимум 2 символа').max(100),
  password: z.string().min(6, 'Пароль минимум 6 символов').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль'),
});

// Что отдаём клиенту о пользователе (без хеша пароля)
const publicUser = { id: users.id, email: users.email, name: users.name, createdAt: users.createdAt };

// POST /api/auth/register
router.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email));
    if (existing) throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');

    const passwordHash = await bcrypt.hash(data.password, 10);
    const [user] = await db
      .insert(users)
      .values({ email: data.email, name: data.name, passwordHash })
      .returning(publicUser);

    res.status(201).json({ token: signToken(user), user });
  }),
);

// POST /api/auth/login
router.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);

    const [user] = await db.select().from(users).where(eq(users.email, data.email));
    const ok = user && (await bcrypt.compare(data.password, user.passwordHash));
    if (!ok) throw new HttpError(401, 'Неверный email или пароль');

    const { passwordHash, ...safe } = user;
    res.json({ token: signToken(safe), user: safe });
  }),
);

// GET /api/me: текущий пользователь
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [user] = await db.select(publicUser).from(users).where(eq(users.id, req.userId));
    if (!user) throw notFound('Пользователь');
    res.json(user);
  }),
);

// GET /api/me/favorites: избранные рецепты текущего пользователя (JOIN трёх таблиц)
router.get(
  '/me/favorites',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await db
      .select({
        id: recipes.id,
        title: recipes.title,
        cookMinutes: recipes.cookMinutes,
        categoryName: categories.name,
      })
      .from(favorites)
      .innerJoin(recipes, eq(favorites.recipeId, recipes.id))
      .innerJoin(categories, eq(recipes.categoryId, categories.id))
      .where(eq(favorites.userId, req.userId))
      .orderBy(desc(recipes.createdAt));
    res.json(rows);
  }),
);

export default router;
