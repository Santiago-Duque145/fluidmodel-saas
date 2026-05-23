import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

interface Props {
  title: string;
  icon: string;
  description: string;
}

export function ComingSoonPage({ title, icon, description }: Props) {
  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="auth-center">
        <div className="coming-card">
          <div className="coming-icon">{icon}</div>
          <h1>{title}</h1>
          <p>{description}</p>
          <span className="coming-badge">En desarrollo</span>
          <Link to="/" className="btn-auth-primary" style={{ marginTop: 24 }}>← Volver al Hub</Link>
        </div>
      </div>
    </div>
  );
}
