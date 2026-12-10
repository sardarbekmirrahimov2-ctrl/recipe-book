import { Router } from 'express';
import { z } from 'zod';
import { eq, asc, count } from 'drizzle-orm';
import { db } from '../db.js';
import { categories, recipes } from '../schema.js';
import { asyncHandler, notFound, parseId } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Название минимум 2 символа').max(100),
});

// GET /api/categories: список с количеством рецептов (LEFT JOIN)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await db
      .select({ id: categories.id, name: categories.name, recipeCount: count(recipes.id) })
      .from(categories)
      .leftJoin(recipes, eq(recipes.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.name));
    res.json(rows);
  }),
);

// GET /api/categories/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [row] = await db.select().from(categories).where(eq(categories.id, id));
    if (!row) throw notFound('Категория');
    res.json(row);
  }),
);

// POST /api/categories (дубликат названия → 409 из обработчика ошибок)
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = categorySchema.parse(req.body);
    const [row] = await db.insert(categories).values(data).returning();
    res.status(201).json(row);
  }),
);

// PUT /api/categories/:id
router.put(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const data = categorySchema.parse(req.body);
    const [row] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    if (!row) throw notFound('Категория');
    res.json(row);
  }),
);

// DELETE /api/categories/:id (есть рецепты → ON DELETE RESTRICT → 409)
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [row] = await db.delete(categories).where(eq(categories.id, id)).returning();
    if (!row) throw notFound('Категория');
    res.json({ message: 'Категория удалена', id: row.id });
  }),
);

export default router;
