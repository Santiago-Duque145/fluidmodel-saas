import { useState, FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';

// ─── Login Page ───────────────────────────────────────────────────────────────
export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    }
  };

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="auth-center">
        <div className="auth-card">
          <div className="auth-logo">⬡ FluidModel</div>
          <h1 className="auth-title">Iniciar sesión</h1>
          <p className="auth-sub">Accede a tus análisis y descarga reportes PDF</p>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="field-group">
              <label>Correo electrónico</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="demo@fluidmodel.com" required autoComplete="email" />
            </div>
            <div className="field-group">
              <label>Contraseña</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" required autoComplete="current-password" />
            </div>
            <button type="submit" className="btn-auth-primary" disabled={isLoading}>
              {isLoading ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
          <p className="auth-switch">¿No tienes cuenta? <Link to="/register">Regístrate aquí</Link></p>
          <div className="auth-demo">
            <p>Demo: <code>demo@fluidmodel.com</code> / <code>demo1234</code></p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Register Page ────────────────────────────────────────────────────────────
export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return; }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    try {
      await register({ name, email, password });
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrarse');
    }
  };

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="auth-center">
        <div className="auth-card">
          <div className="auth-logo">⬡ FluidModel</div>
          <h1 className="auth-title">Crear cuenta</h1>
          <p className="auth-sub">Únete a FluidModel y analiza tus datos</p>
          {error && <div className="auth-error">{error}</div>}
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="field-group">
              <label>Nombre completo</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                placeholder="Tu nombre" required />
            </div>
            <div className="field-group">
              <label>Correo electrónico</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com" required />
            </div>
            <div className="field-group">
              <label>Contraseña</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres" required />
            </div>
            <div className="field-group">
              <label>Confirmar contraseña</label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                placeholder="Repite tu contraseña" required />
            </div>
            <button type="submit" className="btn-auth-primary" disabled={isLoading}>
              {isLoading ? 'Registrando…' : 'Crear cuenta'}
            </button>
          </form>
          <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
        </div>
      </div>
    </div>
  );
}
