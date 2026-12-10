import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sqlDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../sql');

// Для хостинга: если в базе ещё нет таблиц, выполняем sql/schema.sql и sql/seed.sql.
// Включается переменной AUTO_INIT_DB=true, локально не используется.
export async function initDbIfEmpty(pool) {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS t");
  if (rows[0].t) return false;

  for (const file of ['schema.sql', 'seed.sql']) {
    const sql = await fs.readFile(path.join(sqlDir, file), 'utf8');
    await pool.query(sql);
  }
  return true;
}
