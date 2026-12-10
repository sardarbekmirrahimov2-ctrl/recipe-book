import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function RecipesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: '', maxMinutes: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api('/categories').then(setCategories).catch((e) => setError(errorText(e)));
  }, []);

  // Перезагрузка списка при изменении фильтров (с задержкой для поиска по тексту)
  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    const timer = setTimeout(() => {
      setLoading(true);
      api(`/recipes?${params}`)
        .then((rows) => {
          setRecipes(rows);
          setError('');
        })
        .catch((e) => setError(errorText(e)))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  async function remove(recipe) {
    if (!confirm(`Удалить рецепт «${recipe.title}»?`)) return;
    try {
      await api(`/recipes/${recipe.id}`, { method: 'DELETE' });
      setRecipes((list) => list.filter((r) => r.id !== recipe.id));
      setMessage('Рецепт удалён');
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function favorite(recipe) {
    try {
      await api(`/recipes/${recipe.id}/favorite`, { method: 'POST' });
      setMessage(`«${recipe.title}» добавлен в избранное`);
      setError('');
    } catch (e) {
      setError(e.status === 409 ? 'Этот рецепт уже в избранном' : errorText(e));
    }
  }

  return (
    <section>
      <h1>Рецепты</h1>

      <div className="filters">
        <input name="q" placeholder="Поиск по названию" value={filters.q} onChange={change} />
        <select name="category" value={filters.category} onChange={change}>
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.recipeCount})
            </option>
          ))}
        </select>
        <input
          name="maxMinutes"
          type="number"
          min="1"
          placeholder="До N минут"
          value={filters.maxMinutes}
          onChange={change}
        />
      </div>

      {error && <div className="error">{error}</div>}
      {message && <div className="success" onClick={() => setMessage('')}>{message}</div>}

      {loading ? (
        <p>Загрузка…</p>
      ) : recipes.length === 0 ? (
        <p>Ничего не найдено.</p>
      ) : (
        <ul className="cards">
          {recipes.map((r) => (
            <li key={r.id} className="card">
              <div className="card-head">
                <h3>{r.title}</h3>
                <span className="badge">{r.categoryName}</span>
              </div>
              <p>{r.description}</p>
              <p className="meta">
                ⏱ {r.cookMinutes} мин · автор: {r.authorName}
              </p>
              {user && (
                <div className="actions">
                  <button onClick={() => favorite(r)}>★ В избранное</button>
                  {user.id === r.authorId && (
                    <>
                      <Link className="button" to={`/recipes/${r.id}/edit`}>Изменить</Link>
                      <button className="danger" onClick={() => remove(r)}>Удалить</button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
