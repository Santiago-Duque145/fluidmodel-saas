import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Navbar } from '../components/Navbar';
import { useFileParser } from '../hooks';

export default function EDAPage() {
  const { result, loading, parse } = useFileParser();
  const [selectedCol, setSelectedCol] = useState('');

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) parse(e.target.files[0]);
  }, [parse]);

  // Compute stats for selected column
  const stats = (() => {
    if (!result || !selectedCol) return null;
    const vals = result.rows.map(r => Number(r[selectedCol])).filter(isFinite).sort((a, b) => a - b);
    if (vals.length === 0) return null;
    const n = vals.length;
    const mean = vals.reduce((a, v) => a + v, 0) / n;
    const variance = vals.reduce((a, v) => a + (v - mean) ** 2, 0) / n;
    const std = Math.sqrt(variance);
    const median = n % 2 === 0 ? (vals[n / 2 - 1] + vals[n / 2]) / 2 : vals[Math.floor(n / 2)];
    const q1 = vals[Math.floor(n * 0.25)];
    const q3 = vals[Math.floor(n * 0.75)];
    const min = vals[0], max = vals[n - 1];

    // Build histogram
    const bins = 10;
    const binSize = (max - min) / bins || 1;
    const histogram = Array.from({ length: bins }, (_, i) => ({
      label: `${(min + i * binSize).toFixed(1)}`,
      count: vals.filter(v => v >= min + i * binSize && v < min + (i + 1) * binSize).length,
    }));

    return { n, mean, std, median, min, max, q1, q3, histogram };
  })();

  const numCols = result?.columns.filter(c => {
    const vals = result.rows.slice(0, 5).map(r => r[c]);
    return vals.some(v => typeof v === 'number');
  }) ?? [];

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="module-layout-simple">
        <div className="module-header">
          <Link to="/" className="breadcrumb">← Inicio</Link>
          <h1 className="module-title-main">Exploración EDA <span className="badge-beta">Beta</span></h1>
          <p className="module-subtitle">Estadísticas descriptivas e histogramas de tus columnas</p>
        </div>

        <div className="eda-toolbar">
          <label className="btn-upload" style={{ cursor: 'pointer' }}>
            {loading ? 'Cargando…' : result ? `✓ ${result.fileName}` : '+ Cargar CSV / XLSX'}
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }} onChange={handleFile} />
          </label>
          {numCols.length > 0 && (
            <select className="sidebar-select" style={{ maxWidth: 260 }} value={selectedCol}
              onChange={e => setSelectedCol(e.target.value)}>
              <option value="">-- Seleccionar columna --</option>
              {numCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
        </div>

        {!result && (
          <div className="empty-state"><div className="empty-icon">🔍</div><h2>Carga un dataset para explorar</h2></div>
        )}

        {stats && (
          <div className="eda-content">
            <h2 className="eda-col-title">Columna: <strong>{selectedCol}</strong></h2>
            <div className="eda-stats-grid">
              {[
                ['N', stats.n], ['Media', stats.mean.toFixed(3)], ['Desv. estándar', stats.std.toFixed(3)],
                ['Mediana', stats.median.toFixed(3)], ['Mínimo', stats.min.toFixed(3)],
                ['Máximo', stats.max.toFixed(3)], ['Q1', stats.q1.toFixed(3)], ['Q3', stats.q3.toFixed(3)],
              ].map(([label, val]) => (
                <div key={label as string} className="eda-stat-card">
                  <span className="eda-stat-label">{label}</span>
                  <span className="eda-stat-val">{val}</span>
                </div>
              ))}
            </div>
            <h3 className="eda-chart-title">Histograma</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stats.histogram}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
