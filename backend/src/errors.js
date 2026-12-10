import { ZodError } from 'zod';

// Ошибка с HTTP-кодом, которую можно бросить из любого обработчика
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (what = 'Ресурс') => new HttpError(404, `${what} не найден`);

// Express 4 не ловит ошибки из async-функций сам: эта обёртка передаёт их в next()
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Разбор :id из URL; не число → 400
export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'Некорректный id');
  }
  return id;
}

// Неизвестный маршрут
export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Маршрут ${req.method} ${req.originalUrl} не найден` });
}

// Единый обработчик ошибок: сервер отвечает JSON и не падает
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Ошибка валидации',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  // Битый JSON в теле запроса
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
  }

  // Ошибки Postgres. Drizzle заворачивает их, исходная лежит в err.cause
  const pgErr = err.code ? err : err.cause;
  switch (pgErr?.code) {
    case '23505': // unique_violation
      return res.status(409).json({ error: 'Такая запись уже существует' });
    case '23503': // foreign_key_violation
    case '23001': // restrict_violation (ON DELETE RESTRICT в PostgreSQL 17+)
      return res.status(409).json({
        error: 'Операция нарушает связь между таблицами (запись используется или ссылается на несуществующую)',
      });
    case '22P02': // invalid_text_representation
    case '23514': // check_violation
      return res.status(400).json({ error: 'Некорректные данные' });
    default:
      break;
  }

  console.error(err);
  return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
}
