import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import type { AppModule } from '../types';

const MODULES: AppModule[] = [
  {
    id: 'regression',
    title: 'Regresión',
    description: 'Ajusta curvas a tus datos con 5 técnicas: OLS, Polinómica, KNN, Random Forest y SVR. Descarga reporte PDF.',
    icon: '📈',
    route: '/regression',
    status: 'available',
    tags: ['OLS', 'Polinómica', 'KNN', 'RF', 'SVR'],
  },
  {
    id: 'eda',
    title: 'Exploración EDA',
    description: 'Analiza distribuciones, correlaciones, outliers y estadísticas descriptivas de tu dataset.',
    icon: '🔍',
    route: '/eda',
    status: 'available',
    tags: ['Histogramas', 'Estadísticas', 'Distribución'],
  },
  {
    id: 'classification',
    title: 'Clasificación',
    description: 'Clasifica datos con K-Nearest Neighbors. Visualiza clases y evalúa con matriz de confusión.',
    icon: '🏷️',
    route: '/classification',
    status: 'available',
    tags: ['KNN', 'Matriz de confusión', 'Accuracy'],
  },
  {
    id: 'timeseries',
    title: 'Series de Tiempo',
    description: 'Detecta tendencias, calcula media móvil y genera pronósticos sobre datos temporales.',
    icon: '🕐',
    route: '/timeseries',
    status: 'available',
    tags: ['Tendencia', 'Media móvil', 'Pronóstico'],
  },
  {
    id: 'cleaning',
    title: 'Limpieza de Datos',
    description: 'Detecta y elimina valores nulos, duplicados y outliers de tus datasets automáticamente.',
    icon: '🧹',
    route: '/cleaning',
    status: 'available',
    tags: ['Nulos', 'Duplicados', 'Outliers IQR'],
  },
  {
    id: 'benchmark',
    title: 'Benchmark',
    description: 'Comparación de rendimiento entre modelos y técnicas. Próximamente disponible.',
    icon: '📊',
    route: '/benchmark',
    status: 'coming-soon',
    tags: ['Comparación', 'Rendimiento', 'Métricas'],
  },
];

const statusLabel: Record<string, string> = {
  available: 'Disponible',
  beta: 'Beta',
  'coming-soon': 'Próximamente',
};

export default function HomePage() {
  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="home-main">
        <header className="home-header">
          <div className="home-header-inner">
            <p className="home-subtitle">Plataforma de Análisis Estadístico</p>
            <h1 className="home-title">Modela tus datos.<br /><span>Sin instalar nada.</span></h1>
            <p className="home-desc">
              Carga un CSV o XLSX, elige un módulo analítico y obtén resultados con visualizaciones
              y reportes PDF descargables.
            </p>
          </div>
        </header>

        <section className="modules-section">
          <h2 className="modules-heading">Módulos disponibles</h2>
          <div className="modules-grid">
            {MODULES.map((mod) => (
              <div key={mod.id} className={`module-card module-${mod.status}`}>
                <div className="module-card-header">
                  <span className="module-icon">{mod.icon}</span>
                  <span className={`module-status status-${mod.status}`}>{statusLabel[mod.status]}</span>
                </div>
                <h3 className="module-title">{mod.title}</h3>
                <p className="module-desc">{mod.description}</p>
                <div className="module-tags">
                  {mod.tags.map(t => <span key={t} className="module-tag">{t}</span>)}
                </div>
                {mod.status === 'available' ? (
                  <Link to={mod.route} className="module-btn">Abrir módulo →</Link>
                ) : mod.status === 'beta' ? (
                  <Link to={mod.route} className="module-btn module-btn-beta">Probar Beta →</Link>
                ) : (
                  <span className="module-btn module-btn-disabled">En desarrollo</span>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
