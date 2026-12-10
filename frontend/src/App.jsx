import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import RecipesPage from './pages/RecipesPage.jsx';
import RecipeFormPage from './pages/RecipeFormPage.jsx';
import AuthPage from './pages/AuthPage.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Загрузка…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, logout, notice, setNotice } = useAuth();

  return (
    <>
      <header className="header">
        <Link to="/" className="logo">🍲 Книга рецептов</Link>
        <nav>
          <NavLink to="/" end>Рецепты</NavLink>
          {user && <NavLink to="/recipes/new">Добавить</NavLink>}
        </nav>
        <div className="user">
          {user ? (
            <>
              <span>{user.name}</span>
              <button className="link" onClick={() => logout()}>Выйти</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Вход</NavLink>
              <NavLink to="/register">Регистрация</NavLink>
            </>
          )}
        </div>
      </header>

      <main className="container">
        {notice && (
          <div className="alert" onClick={() => setNotice('')}>
            {notice}
          </div>
        )}
        <Routes>
          <Route path="/" element={<RecipesPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/recipes/new" element={<RequireAuth><RecipeFormPage /></RequireAuth>} />
          <Route path="/recipes/:id/edit" element={<RequireAuth><RecipeFormPage /></RequireAuth>} />
          <Route path="*" element={<p>Страница не найдена</p>} />
        </Routes>
      </main>
    </>
  );
}
