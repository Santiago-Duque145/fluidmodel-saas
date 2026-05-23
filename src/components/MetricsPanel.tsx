import type { ModelResult } from '../types';

interface Props { results: ModelResult[] }

export function MetricsPanel({ results }: Props) {
  if (results.length === 0) return null;

  const best = results.reduce((b, r) => (r.r2 > b.r2 ? r : b), results[0]);

  return (
    <div className="metrics-panel" id="metrics-export">
      <h3 className="metrics-title">Métricas de Evaluación</h3>
      <div className="metrics-grid">
        {results.map((r) => (
          <div key={r.technique} className={`metric-card ${r.technique === best.technique ? 'metric-best' : ''}`}
            style={{ borderLeftColor: r.color }}>
            <div className="metric-header">
              <span className="metric-dot" style={{ background: r.color }} />
              <span className="metric-name">{r.label}</span>
              {r.technique === best.technique && <span className="metric-badge">MEJOR</span>}
            </div>
            <div className="metric-row"><span>RMSE</span><strong>{r.rmse.toFixed(4)}</strong></div>
            <div className="metric-row"><span>MSE</span><strong>{r.mse.toFixed(4)}</strong></div>
            <div className="metric-row"><span>R²</span><strong className={r.r2 > 0.8 ? 'metric-good' : r.r2 > 0.5 ? 'metric-ok' : 'metric-bad'}>{r.r2.toFixed(4)}</strong></div>
          </div>
        ))}
      </div>
    </div>
  );
}
