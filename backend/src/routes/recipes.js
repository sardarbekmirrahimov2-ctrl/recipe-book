import { Router } from 'express';
import { z } from 'zod';
import { and, eq, ilike, lte, desc } from 'drizzle-orm';
import { db } from '../db.js';
import { recipes, categories, users, favorites } from '../schema.js';
import { asyncHandler, HttpError, notFound, parseId } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const recipeSchema = z.object({
  title: z.string().trim().min(2, 'Название минимум 2 символа').max(200),
  description: z.string().trim().max(5000).default(''),
  cookMinutes: z.coerce
    .number({ invalid_type_error: 'Время должно быть числом' })
    .int('Время — целое число минут')
    .positive('Время должно быть больше 0')
    .max(10000),
  categoryId: z.coerce.number().int().positive('Выберите категорию'),
});

// Параметры фильтрации: ?category=1&q=суп&author=2&maxMinutes=30
const listQuerySchema = z.object({
  category: z.coerce.number().int().positive().optional(),
  author: z.coerce.number().int().positive().optional(),
  maxMinutes: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(100).optional(),
});

// Поля рецепта вместе с данными из categories и users (JOIN)
const recipeWithJoins = {
  id: recipes.id,
  title: recipes.title,
  description: recipes.description,
  cookMinutes: recipes.cookMinutes,
  createdAt: recipes.createdAt,
  categoryId: recipes.categoryId,
  categoryName: categories.name,
  authorId: recipes.authorId,
  authorName: users.name,
};

const selectRecipes = () =>
  db
    .select(recipeWithJoins)
    .from(recipes)
    .innerJoin(categories, eq(recipes.categoryId, categories.id))
    .innerJoin(users, eq(recipes.authorId, users.id));

// Проверка, что категория существует: понятный 400 вместо ошибки внешнего ключа
async function assertCategoryExists(categoryId) {
  const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, categoryId));
  if (!cat) throw new HttpError(400, 'Категория не существует', [{ field: 'categoryId', message: 'Нет такой категории' }]);
}

// Рецепт существует и принадлежит текущему пользователю
async function loadOwnRecipe(id, userId) {
  const [row] = await db.select().from(recipes).where(eq(recipes.id, id));
  if (!row) throw notFound('Рецепт');
  if (row.authorId !== userId) throw new HttpError(403, 'Можно изменять только свои рецепты');
  return row;
}

// GET /api/recipes: список с JOIN и фильтрами
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const f = listQuerySchema.parse(req.query);
    const conditions = [];
    if (f.category) conditions.push(eq(recipes.categoryId, f.category));
    if (f.author) conditions.push(eq(recipes.authorId, f.author));
    if (f.maxMinutes) conditions.push(lte(recipes.cookMinutes, f.maxMinutes));
    if (f.q) conditions.push(ilike(recipes.title, `%${f.q}%`));

    const rows = await selectRecipes()
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(recipes.createdAt), desc(recipes.id));
    res.json(rows);
  }),
);

// GET /api/recipes/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [row] = await selectRecipes().where(eq(recipes.id, id));
    if (!row) throw notFound('Рецепт');
    res.json(row);
  }),
);

// POST /api/recipes: автор — текущий пользователь
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = recipeSchema.parse(req.body);
    await assertCategoryExists(data.categoryId);
    const [created] = await db
      .insert(recipes)
      .values({ ...data, authorId: req.userId })
      .returning({ id: recipes.id });
    const [row] = await selectRecipes().where(eq(recipes.id, created.id));
    res.status(201).json(row);
  }),
);

// PUT /api/recipes/:id
router.put(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const data = recipeSchema.parse(req.body);
    await loadOwnRecipe(id, req.userId);
    await assertCategoryExists(data.categoryId);
    await db.update(recipes).set(data).where(eq(recipes.id, id));
    const [row] = await selectRecipes().where(eq(recipes.id, id));
    res.json(row);
  }),
);

// DELETE /api/recipes/:id
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await loadOwnRecipe(id, req.userId);
    await db.delete(recipes).where(eq(recipes.id, id));
    res.json({ message: 'Рецепт удалён', id });
  }),
);

// POST /api/recipes/:id/favorite: добавить в избранное (уже есть → 409)
router.post(
  '/:id/favorite',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [exists] = await db.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, id));
    if (!exists) throw notFound('Рецепт');
    await db.insert(favorites).values({ userId: req.userId, recipeId: id });
    res.status(201).json({ message: 'Добавлено в избранное', recipeId: id });
  }),
);

// DELETE /api/recipes/:id/favorite
router.delete(
  '/:id/favorite',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [row] = await db
      .delete(favorites)
      .where(and(eq(favorites.userId, req.userId), eq(favorites.recipeId, id)))
      .returning();
    if (!row) throw notFound('Рецепт в избранном');
    res.json({ message: 'Удалено из избранного', recipeId: id });
  }),
);

export default router;
