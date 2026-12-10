import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, errorText } from '../api.js';

const empty = { title: '', description: '', cookMinutes: '', categoryId: '' };

export default function RecipeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/categories').then(setCategories).catch((e) => setError(errorText(e)));
    if (isEdit) {
      api(`/recipes/${id}`)
        .then((r) =>
          setForm({
            title: r.title,
            description: r.description,
            cookMinutes: String(r.cookMinutes),
            categoryId: String(r.categoryId),
          }),
        )
        .catch((e) => setError(errorText(e)));
    }
  }, [id, isEdit]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api(isEdit ? `/recipes/${id}` : '/recipes', {
        method: isEdit ? 'PUT' : 'POST',
        body: form,
      });
      navigate('/');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="narrow">
      <h1>{isEdit ? 'Изменить рецепт' : 'Новый рецепт'}</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="form">
        <label>
          Название
          <input name="title" value={form.title} onChange={change} required minLength={2} />
        </label>
        <label>
          Категория
          <select name="categoryId" value={form.categoryId} onChange={change} required>
            <option value="">— выберите —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          Время приготовления, мин
          <input name="cookMinutes" type="number" min="1" value={form.cookMinutes} onChange={change} required />
        </label>
        <label>
          Описание
          <textarea name="description" rows={5} value={form.description} onChange={change} />
        </label>
        <button type="submit" disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить'}</button>
      </form>
    </section>
  );
}
