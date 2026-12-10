import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import recipeRoutes from './routes/recipes.js';
import { errorHandler, notFoundHandler } from './errors.js';
import { pool } from './db.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET не задан. Скопируйте .env.example в .env');
  process.exit(1);
}

const app = express();

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
});

app.use('/api', authRoutes); // /api/auth/*, /api/me
app.use('/api/categories', categoryRoutes);
app.use('/api/recipes', recipeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

// Последняя линия защиты: процесс не завершается из-за случайной ошибки
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API: http://localhost:${port}/api`));
