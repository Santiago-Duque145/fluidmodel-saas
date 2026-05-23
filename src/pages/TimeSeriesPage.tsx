import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ComposedChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { Navbar } from '../components/Navbar';
import { useFileParser } from '../hooks';

function movingAverage(data: number[], window: number): (number | null)[] {
  return data.map((_, i) => {
    if (i < window - 1) return null;
    const slice = data.slice(i - window + 1, i + 1);
    return slice.reduce((a, v) => a + v, 0) / window;
  });
}

function linearTrend(data: number[]): number[] {
  const n = data.length;
  const xs = data.map((_, i) => i);
  const sumX = xs.reduce((a, v) => a + v, 0);
  const sumY = data.reduce((a, v) => a + v, 0);
  const sumXY = xs.reduce((a, v, i) => a + v * data[i], 0);
  const sumX2 = xs.reduce((a, v) => a + v * v, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return xs.map(x => slope * x + intercept);
}

function forecast(data: number[], steps: number): number[] {
  const n = data.length;
  const xs = data.map((_, i) => i);
  const sumX = xs.reduce((a, v) => a + v, 0);
  const sumY = data.reduce((a, v) => a + v, 0);
  const sumXY = xs.reduce((a, v, i) => a + v * data[i], 0);
  const sumX2 = xs.reduce((a, v) => a + v * v, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return Array.from({ length: steps }, (_, i) => slope * (n + i) + intercept);
}

export default function TimeSeriesPage() {
  const { result, loading, parse } = useFileParser();
  const [valueCol, setValueCol] = useState('');
  const [windowSize, setWindowSize] = useState(3);
  const [forecastSteps, setForecastSteps] = useState(5);
  const [chartData, setChartData] = useState<Record<string, number | null | string>[]>([]);
  const [stats, setStats] = useState<{ mean: number; std: number; min: number; max: number; trend: string } | null>(null);

  const numCols = result?.columns.filter(c => {
    const vals = result.rows.slice(0, 5).map(r => r[c]);
    return vals.some(v => typeof v === 'number');
  }) ?? [];

  const handleRun = useCallback(() => {
    if (!result || !valueCol) return;
    const values = result.rows.map(r => Number(r[valueCol])).filter(isFinite);
    const ma = movingAverage(values, windowSize);
    const trend = linearTrend(values);
    const fc = forecast(values, forecastSteps);
    const mean = values.reduce((a, v) => a + v, 0) / values.length;
    const std = Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length);
    const trendSlope = trend[trend.length - 1] - trend[0];

    const data = values.map((v, i) => ({
      t: i + 1,
      original: v,
      ma: ma[i],
      trend: +trend[i].toFixed(3),
    }));

    // Add forecast points
    for (let i = 0; i < forecastSteps; i++) {
      data.push({ t: values.length + i + 1, original: null as unknown as number, ma: null, trend: null as unknown as number, forecast: +fc[i].toFixed(3) } as Record<string, number | null | string>);
    }

    setChartData(data);
    setStats({ mean, std, min: Math.min(...values), max: Math.max(...values), trend: trendSlope > 0 ? '↑ Creciente' : trendSlope < 0 ? '↓ Decreciente' : '→ Estable' });
  }, [result, valueCol, windowSize, forecastSteps]);

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="module-layout-simple">
        <div className="module-header">
          <Link to="/" className="breadcrumb">← Inicio</Link>
          <h1 className="module-title-main">Series de Tiempo</h1>
          <p className="module-subtitle">Tendencia, media móvil y pronóstico sobre datos temporales</p>
        </div>

        <div className="eda-toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          <label className="btn-upload" style={{ cursor: 'pointer' }}>
            {loading ? 'Cargando…' : result ? `✓ ${result.fileName}` : '+ Cargar CSV / XLSX'}
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && parse(e.target.files[0])} />
          </label>
          {result && <>
            <select className="sidebar-select" style={{ maxWidth: 200 }} value={valueCol} onChange={e => setValueCol(e.target.value)}>
              <option value="">-- Columna de valores --</option>
              {numCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <label style={{ fontSize: 13, color: '#2d2d45', display: 'flex', alignItems: 'center', gap: 6 }}>
              Ventana MA:
              <input type="number" min={2} max={20} value={windowSize}
                onChange={e => setWindowSize(Number(e.target.value))}
                style={{ width: 60, padding: '6px 8px', border: '1px solid #e8e8f4', borderRadius: 7, fontSize: 13 }} />
            </label>
            <label style={{ fontSize: 13, color: '#2d2d45', display: 'flex', alignItems: 'center', gap: 6 }}>
              Pronóstico:
              <input type="number" min={1} max={20} value={forecastSteps}
                onChange={e => setForecastSteps(Number(e.target.value))}
                style={{ width: 60, padding: '6px 8px', border: '1px solid #e8e8f4', borderRadius: 7, fontSize: 13 }} />
            </label>
            <button className="btn-run" style={{ width: 'auto', padding: '8px 20px' }}
              disabled={!valueCol} onClick={handleRun}>
              ▶ Analizar
            </button>
          </>}
        </div>

        {!result && (
          <div className="empty-state">
            <div className="empty-icon">🕐</div>
            <h2>Carga un dataset de serie temporal</h2>
            <p>El archivo debe tener una columna numérica con valores ordenados en el tiempo.</p>
          </div>
        )}

        {stats && chartData.length > 0 && (
          <div className="eda-content" style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
              {[['Media', stats.mean.toFixed(2)], ['Desv. estándar', stats.std.toFixed(2)],
                ['Mínimo', stats.min.toFixed(2)], ['Máximo', stats.max.toFixed(2)],
                ['Tendencia', stats.trend]].map(([label, val]) => (
                <div key={label} className="eda-stat-card" style={{ minWidth: 140 }}>
                  <span className="eda-stat-label">{label}</span>
                  <span className="eda-stat-val" style={{ fontSize: 14 }}>{val}</span>
                </div>
              ))}
            </div>

            <h3 className="eda-chart-title">Serie temporal — Media móvil, Tendencia y Pronóstico</h3>
            <ResponsiveContainer width="100%" height={360}>
              <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="t" label={{ value: 'Período', position: 'insideBottom', offset: -4, fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(v: number) => v?.toFixed(3)} />
                <Legend />
                <ReferenceLine x={chartData.findIndex(d => d['forecast'] !== undefined) + 1}
                  stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Pronóstico →', fontSize: 11, fill: '#dc2626' }} />
                <Line type="monotone" dataKey="original" name="Original" stroke="#6366f1" strokeWidth={2} dot={false} connectNulls={false} />
                <Line type="monotone" dataKey="ma" name={`Media móvil (${windowSize})`} stroke="#f59e0b" strokeWidth={2} dot={false} connectNulls={false} />
                <Line type="monotone" dataKey="trend" name="Tendencia lineal" stroke="#10b981" strokeWidth={1.5} strokeDasharray="5 3" dot={false} connectNulls={false} />
                <Line type="monotone" dataKey="forecast" name="Pronóstico" stroke="#ef4444" strokeWidth={2} strokeDasharray="6 3" dot={{ fill: '#ef4444', r: 4 }} connectNulls={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
