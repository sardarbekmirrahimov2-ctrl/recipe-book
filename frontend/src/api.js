// Обёртка над fetch: базовый URL, JSON, токен в Authorization и понятные ошибки
// Для разработки — отдельный backend на :3000; в продакшене сайт и API на одном домене
const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3000/api');
const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Подписка на 401: AuthContext разлогинивает пользователя
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Сервер недоступен. Проверьте, что backend запущен.');
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.error || `Ошибка ${res.status}`;
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status, message, data?.details);
  }
  return data;
}

// Текст ошибки для показа пользователю
export function errorText(err) {
  if (!(err instanceof ApiError)) return 'Что-то пошло не так';
  const prefix = {
    400: 'Проверьте данные',
    401: 'Ошибка авторизации',
    403: 'Нет доступа',
    404: 'Не найдено',
    409: 'Конфликт',
  }[err.status];
  const details = err.details?.map((d) => d.message).join('; ');
  return [prefix, err.message, details].filter(Boolean).join(': ');
}
