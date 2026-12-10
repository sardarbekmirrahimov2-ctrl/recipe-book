import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errorText } from '../api.js';

// Одна страница для входа и регистрации
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      // 401 — неверный пароль, 409 — email уже занят
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="narrow">
      <h1>{isRegister ? 'Регистрация' : 'Вход'}</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="form">
        {isRegister && (
          <label>
            Имя
            <input name="name" value={form.name} onChange={change} required minLength={2} />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={change} required />
        </label>
        <label>
          Пароль
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            required
            minLength={isRegister ? 6 : 1}
          />
        </label>
        <button type="submit" disabled={busy}>{isRegister ? 'Зарегистрироваться' : 'Войти'}</button>
      </form>
      <p>
        {isRegister ? (
          <>Уже есть аккаунт? <Link to="/login">Войти</Link></>
        ) : (
          <>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></>
        )}
      </p>
    </section>
  );
}
