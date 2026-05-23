import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="brand-icon">⬡</span>
        <span className="brand-text">FluidModel</span>
        <span className="brand-badge">SaaS</span>
      </Link>
      <div className="navbar-actions">
        {isAuthenticated ? (
          <>
            <span className="navbar-user">👤 {user?.name}</span>
            <button className="btn-nav-ghost" onClick={handleLogout}>Salir</button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn-nav-ghost">Iniciar sesión</Link>
            <Link to="/register" className="btn-nav-primary">Registrarse</Link>
          </>
        )}
      </div>
    </nav>
  );
}
