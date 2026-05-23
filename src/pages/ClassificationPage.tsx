import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { Navbar } from '../components/Navbar';
import { useFileParser } from '../hooks';
import type { ParseResult } from '../types';

// ─── KNN Classifier (Domain logic) ───────────────────────────────────────────
function knnClassify(
  train: { x: number; y: number; label: string }[],
  point: { x: number; y: number },
  k = 3
): string {
  const sorted = [...train].sort((a, b) => {
    const da = Math.sqrt((a.x - point.x) ** 2 + (a.y - point.y) ** 2);
    const db = Math.sqrt((b.x - point.x) ** 2 + (b.y - point.y) ** 2);
    return da - db;
  });
  const neighbors = sorted.slice(0, k);
  const votes: Record<string, number> = {};
  for (const n of neighbors) votes[n.label] = (votes[n.label] || 0) + 1;
  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
}

function buildConfusionMatrix(actual: string[], predicted: string[], classes: string[]) {
  const matrix: number[][] = classes.map(() => classes.map(() => 0));
  for (let i = 0; i < actual.length; i++) {
    const r = classes.indexOf(actual[i]);
    const c = classes.indexOf(predicted[i]);
    if (r >= 0 && c >= 0) matrix[r][c]++;
  }
  return matrix;
}

const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#0891b2'];

export default function ClassificationPage() {
  const { result, loading, parse } = useFileParser();
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [labelCol, setLabelCol] = useState('');
  const [results, setResults] = useState<{
    trainData: { x: number; y: number; label: string }[];
    predictions: { x: number; y: number; actual: string; predicted: string }[];
    classes: string[];
    matrix: number[][];
    accuracy: number;
  } | null>(null);
  const [running, setRunning] = useState(false);

  const numCols = result?.columns.filter(c => {
    const vals = result.rows.slice(0, 5).map(r => r[c]);
    return vals.some(v => typeof v === 'number');
  }) ?? [];
  const allCols = result?.columns ?? [];

  const handleRun = useCallback(() => {
    if (!result || !xCol || !yCol || !labelCol) return;
    setRunning(true);
    setTimeout(() => {
      const data = result.rows
        .map(r => ({ x: Number(r[xCol]), y: Number(r[yCol]), label: String(r[labelCol]) }))
        .filter(p => isFinite(p.x) && isFinite(p.y) && p.label);

      const classes = [...new Set(data.map(d => d.label))].sort();
      // 80/20 split
      const shuffled = [...data].sort(() => Math.random() - 0.5);
      const splitIdx = Math.floor(shuffled.length * 0.8);
      const train = shuffled.slice(0, splitIdx);
      const test = shuffled.slice(splitIdx);

      const predictions = test.map(p => ({
        x: p.x, y: p.y, actual: p.label,
        predicted: knnClassify(train, { x: p.x, y: p.y }, 5),
      }));

      const actual = predictions.map(p => p.actual);
      const predicted = predictions.map(p => p.predicted);
      const correct = actual.filter((a, i) => a === predicted[i]).length;
      const accuracy = actual.length > 0 ? correct / actual.length : 0;
      const matrix = buildConfusionMatrix(actual, predicted, classes);

      setResults({ trainData: train, predictions, classes, matrix, accuracy });
      setRunning(false);
    }, 100);
  }, [result, xCol, yCol, labelCol]);

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="module-layout-simple">
        <div className="module-header">
          <Link to="/" className="breadcrumb">← Inicio</Link>
          <h1 className="module-title-main">Clasificación <span className="badge-beta">KNN</span></h1>
          <p className="module-subtitle">Clasifica datos con K-Nearest Neighbors y evalúa con matriz de confusión</p>
        </div>

        {/* Toolbar */}
        <div className="eda-toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          <label className="btn-upload" style={{ cursor: 'pointer' }}>
            {loading ? 'Cargando…' : result ? `✓ ${result.fileName}` : '+ Cargar CSV / XLSX'}
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && parse(e.target.files[0])} />
          </label>
          {result && <>
            <select className="sidebar-select" style={{ maxWidth: 180 }} value={xCol} onChange={e => setXCol(e.target.value)}>
              <option value="">-- Eje X --</option>
              {numCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="sidebar-select" style={{ maxWidth: 180 }} value={yCol} onChange={e => setYCol(e.target.value)}>
              <option value="">-- Eje Y --</option>
              {numCols.filter(c => c !== xCol).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="sidebar-select" style={{ maxWidth: 180 }} value={labelCol} onChange={e => setLabelCol(e.target.value)}>
              <option value="">-- Columna clase --</option>
              {allCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button className="btn-run" style={{ width: 'auto', padding: '8px 20px' }}
              disabled={!xCol || !yCol || !labelCol || running} onClick={handleRun}>
              {running ? 'Clasificando…' : '▶ Ejecutar KNN'}
            </button>
          </>}
        </div>

        {!result && (
          <div className="empty-state">
            <div className="empty-icon">🏷️</div>
            <h2>Carga un dataset con columna de clase</h2>
            <p>El archivo debe tener columnas numéricas (X, Y) y una columna de etiqueta/clase.</p>
          </div>
        )}

        {results && (
          <div className="eda-content" style={{ marginTop: 20 }}>
            {/* Accuracy */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
              <div className="eda-stat-card" style={{ minWidth: 160 }}>
                <span className="eda-stat-label">Precisión (Accuracy)</span>
                <span className="eda-stat-val" style={{ color: results.accuracy > 0.8 ? '#059669' : results.accuracy > 0.5 ? '#d97706' : '#dc2626' }}>
                  {(results.accuracy * 100).toFixed(1)}%
                </span>
              </div>
              <div className="eda-stat-card" style={{ minWidth: 160 }}>
                <span className="eda-stat-label">Muestras test</span>
                <span className="eda-stat-val">{results.predictions.length}</span>
              </div>
              <div className="eda-stat-card" style={{ minWidth: 160 }}>
                <span className="eda-stat-label">Clases</span>
                <span className="eda-stat-val">{results.classes.length}</span>
              </div>
              <div className="eda-stat-card" style={{ minWidth: 160 }}>
                <span className="eda-stat-label">K vecinos</span>
                <span className="eda-stat-val">5</span>
              </div>
            </div>

            {/* Scatter plot */}
            <h3 className="eda-chart-title">Distribución por clase (entrenamiento)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="x" name={xCol} type="number" />
                <YAxis dataKey="y" name={yCol} type="number" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                {results.classes.map((cls, i) => (
                  <Scatter key={cls} name={cls}
                    data={results.trainData.filter(d => d.label === cls)}
                    fill={COLORS[i % COLORS.length]} opacity={0.7} />
                ))}
              </ScatterChart>
            </ResponsiveContainer>

            {/* Confusion Matrix */}
            <h3 className="eda-chart-title" style={{ marginTop: 28 }}>Matriz de Confusión</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', fontSize: 13, minWidth: 300 }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Real \ Pred</th>
                    {results.classes.map((c, i) => (
                      <th key={c} style={{ ...thStyle, color: COLORS[i % COLORS.length] }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.classes.map((cls, r) => (
                    <tr key={cls}>
                      <td style={{ ...thStyle, color: COLORS[r % COLORS.length] }}>{cls}</td>
                      {results.matrix[r].map((val, c) => (
                        <td key={c} style={{
                          ...tdStyle,
                          background: r === c ? (val > 0 ? '#d1fae5' : '#fee2e2') : val > 0 ? '#fef3c7' : 'white',
                          fontWeight: r === c ? 700 : 400,
                        }}>{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: 12, color: '#6b6b8a', marginTop: 8 }}>
              ✅ Diagonal = predicciones correctas &nbsp;|&nbsp; 🟡 Fuera de diagonal = errores de clasificación
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = { padding: '8px 14px', border: '1px solid #e8e8f4', background: '#f4f4fc', fontWeight: 600, textAlign: 'center' };
const tdStyle: React.CSSProperties = { padding: '8px 14px', border: '1px solid #e8e8f4', textAlign: 'center', minWidth: 50 };
