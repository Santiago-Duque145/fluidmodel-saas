import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useFileParser } from '../hooks';

interface CleaningReport {
  totalRows: number;
  nullsPerCol: Record<string, number>;
  duplicates: number;
  outliersPerCol: Record<string, { count: number; lower: number; upper: number }>;
  cleanedRows: number;
  preview: Record<string, unknown>[];
}

function detectOutliers(values: number[]): { lower: number; upper: number; outliers: number[] } {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  const outliers = values.filter(v => v < lower || v > upper);
  return { lower, upper, outliers };
}

export default function CleaningPage() {
  const { result, loading, parse } = useFileParser();
  const [report, setReport] = useState<CleaningReport | null>(null);
  const [cleaned, setCleaned] = useState(false);

  const numCols = result?.columns.filter(c => {
    const vals = result.rows.slice(0, 10).map(r => r[c]);
    return vals.some(v => typeof v === 'number');
  }) ?? [];

  const handleAnalyze = useCallback(() => {
    if (!result) return;
    const { rows, columns } = result;

    // Nulls per column
    const nullsPerCol: Record<string, number> = {};
    for (const col of columns) {
      nullsPerCol[col] = rows.filter(r => r[col] === null || r[col] === undefined || r[col] === '').length;
    }

    // Duplicates (stringify comparison)
    const seen = new Set<string>();
    let duplicates = 0;
    for (const row of rows) {
      const key = JSON.stringify(row);
      if (seen.has(key)) duplicates++;
      else seen.add(key);
    }

    // Outliers per numeric column
    const outliersPerCol: Record<string, { count: number; lower: number; upper: number }> = {};
    for (const col of numCols) {
      const vals = rows.map(r => Number(r[col])).filter(isFinite);
      if (vals.length > 4) {
        const { lower, upper, outliers } = detectOutliers(vals);
        outliersPerCol[col] = { count: outliers.length, lower: +lower.toFixed(3), upper: +upper.toFixed(3) };
      }
    }

    // Cleaned rows (remove nulls, duplicates, outliers)
    const seenClean = new Set<string>();
    const cleanedData = rows.filter(row => {
      const hasNull = columns.some(c => row[c] === null || row[c] === undefined || row[c] === '');
      if (hasNull) return false;
      const key = JSON.stringify(row);
      if (seenClean.has(key)) return false;
      seenClean.add(key);
      for (const col of numCols) {
        const v = Number(row[col]);
        const o = outliersPerCol[col];
        if (o && (v < o.lower || v > o.upper)) return false;
      }
      return true;
    });

    setReport({
      totalRows: rows.length,
      nullsPerCol,
      duplicates,
      outliersPerCol,
      cleanedRows: cleanedData.length,
      preview: cleanedData.slice(0, 10),
    });
    setCleaned(false);
  }, [result, numCols]);

  const totalNulls = report ? Object.values(report.nullsPerCol).reduce((a, v) => a + v, 0) : 0;
  const totalOutliers = report ? Object.values(report.outliersPerCol).reduce((a, v) => a + v.count, 0) : 0;
  const removedRows = report ? report.totalRows - report.cleanedRows : 0;

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="module-layout-simple">
        <div className="module-header">
          <Link to="/" className="breadcrumb">← Inicio</Link>
          <h1 className="module-title-main">Limpieza de Datos</h1>
          <p className="module-subtitle">Detecta y elimina valores nulos, duplicados y outliers de tu dataset</p>
        </div>

        <div className="eda-toolbar" style={{ gap: 10 }}>
          <label className="btn-upload" style={{ cursor: 'pointer' }}>
            {loading ? 'Cargando…' : result ? `✓ ${result.fileName}` : '+ Cargar CSV / XLSX'}
            <input type="file" accept=".csv,.xlsx" style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && parse(e.target.files[0])} />
          </label>
          {result && (
            <button className="btn-run" style={{ width: 'auto', padding: '8px 20px' }} onClick={handleAnalyze}>
              🔍 Analizar dataset
            </button>
          )}
        </div>

        {!result && (
          <div className="empty-state">
            <div className="empty-icon">🧹</div>
            <h2>Carga un dataset para limpiar</h2>
            <p>Detectaremos valores nulos, filas duplicadas y outliers automáticamente.</p>
          </div>
        )}

        {report && (
          <div className="eda-content" style={{ marginTop: 20 }}>
            {/* Summary cards */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
              {[
                { label: 'Total filas', val: report.totalRows, color: '#4f46e5' },
                { label: 'Valores nulos', val: totalNulls, color: totalNulls > 0 ? '#dc2626' : '#059669' },
                { label: 'Filas duplicadas', val: report.duplicates, color: report.duplicates > 0 ? '#d97706' : '#059669' },
                { label: 'Outliers detectados', val: totalOutliers, color: totalOutliers > 0 ? '#d97706' : '#059669' },
                { label: 'Filas limpias', val: report.cleanedRows, color: '#059669' },
                { label: 'Filas eliminadas', val: removedRows, color: removedRows > 0 ? '#dc2626' : '#059669' },
              ].map(({ label, val, color }) => (
                <div key={label} className="eda-stat-card" style={{ minWidth: 140 }}>
                  <span className="eda-stat-label">{label}</span>
                  <span className="eda-stat-val" style={{ color }}>{val}</span>
                </div>
              ))}
            </div>

            {/* Nulls per column */}
            <h3 className="eda-chart-title">Valores nulos por columna</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 24 }}>
              <thead>
                <tr>
                  {['Columna', 'Nulos', 'Total', '% Nulos', 'Estado'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', background: '#f4f4fc', border: '1px solid #e8e8f4', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result?.columns.map(col => {
                  const n = report.nullsPerCol[col];
                  const pct = ((n / report.totalRows) * 100).toFixed(1);
                  return (
                    <tr key={col}>
                      <td style={tdS}><code style={{ fontFamily: 'monospace', fontSize: 12 }}>{col}</code></td>
                      <td style={tdS}>{n}</td>
                      <td style={tdS}>{report.totalRows}</td>
                      <td style={tdS}>{pct}%</td>
                      <td style={tdS}>
                        <span style={{ color: n === 0 ? '#059669' : '#dc2626', fontWeight: 600 }}>
                          {n === 0 ? '✓ OK' : '⚠ Tiene nulos'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Outliers */}
            {Object.keys(report.outliersPerCol).length > 0 && <>
              <h3 className="eda-chart-title">Outliers por columna (método IQR)</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 24 }}>
                <thead>
                  <tr>
                    {['Columna', 'Outliers', 'Límite inferior', 'Límite superior'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', background: '#f4f4fc', border: '1px solid #e8e8f4', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(report.outliersPerCol).map(([col, o]) => (
                    <tr key={col}>
                      <td style={tdS}><code style={{ fontFamily: 'monospace', fontSize: 12 }}>{col}</code></td>
                      <td style={{ ...tdS, color: o.count > 0 ? '#d97706' : '#059669', fontWeight: 600 }}>{o.count}</td>
                      <td style={tdS}>{o.lower}</td>
                      <td style={tdS}>{o.upper}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>}

            {/* Result */}
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '16px 20px', marginBottom: 20 }}>
              <p style={{ fontSize: 14, color: '#166534', fontWeight: 600 }}>
                ✅ Dataset limpio: <strong>{report.cleanedRows}</strong> filas
                ({removedRows > 0 ? `se eliminaron ${removedRows} filas con nulos, duplicados u outliers` : 'sin filas problemáticas detectadas'})
              </p>
            </div>

            {/* Preview */}
            <h3 className="eda-chart-title">Vista previa — datos limpios (primeras 10 filas)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr>
                    {result?.columns.map(c => (
                      <th key={c} style={{ padding: '7px 10px', background: '#f4f4fc', border: '1px solid #e8e8f4', fontWeight: 600, whiteSpace: 'nowrap' }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.preview.map((row, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? 'white' : '#fafafe' }}>
                      {result?.columns.map(c => (
                        <td key={c} style={{ padding: '6px 10px', border: '1px solid #e8e8f4', fontFamily: 'monospace' }}>
                          {String(row[c] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const tdS: React.CSSProperties = { padding: '7px 12px', border: '1px solid #e8e8f4' };
