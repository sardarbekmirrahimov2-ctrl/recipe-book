import jwt from 'jsonwebtoken';
import { HttpError } from '../errors.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// Проверяет заголовок Authorization: Bearer <token>. Нет токена или он неверный → 401
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Требуется авторизация'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = Number(payload.sub);
    return next();
  } catch {
    return next(new HttpError(401, 'Токен недействителен или истёк'));
  }
}
