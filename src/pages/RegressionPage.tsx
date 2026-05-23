import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { ModelChart } from '../components/ModelChart';
import { MetricsPanel } from '../components/MetricsPanel';
import { useFileParser, useModelExecution, usePDFExport, useAnalysisHistory } from '../hooks';
import type { DataPoint } from '../types';

export default function RegressionPage() {
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [techniques, setTechniques] = useState<string[]>(['linear']);

  const { result: parseResult, loading: parseLoading, parse, reset: resetParse } = useFileParser();
  const { results, loading: modelLoading, error: modelError, execute, reset: resetModel } = useModelExecution();
  const { exportPDF, exporting, canExport } = usePDFExport();
  const { saveAnalysis } = useAnalysisHistory();

  const toggleTechnique = useCallback((t: string) => {
    setTechniques(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  }, []);

  const handleRun = useCallback(async () => {
    if (!parseResult || !xCol || !yCol) return;
    const data: DataPoint[] = parseResult.rows
      .map(r => ({ x: Number(r[xCol]), y: Number(r[yCol]) }))
      .filter(p => isFinite(p.x) && isFinite(p.y));
    await execute(data, techniques);
  }, [parseResult, xCol, yCol, techniques, execute]);

  const handleExportPDF = useCallback(async () => {
    try {
      await exportPDF('pdf-report-area', `fluidmodel-regression-${Date.now()}`);
      if (results.length > 0) {
        const best = results.reduce((b, r) => (r.r2 > b.r2 ? r : b), results[0]);
        await saveAnalysis({
          moduleName: 'Regresión',
          fileName: parseResult?.fileName ?? 'unknown',
          technique: best.label,
          rmse: best.rmse,
          r2: best.r2,
        });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al exportar');
    }
  }, [exportPDF, results, saveAnalysis, parseResult]);

  const rawData: DataPoint[] = parseResult && xCol && yCol
    ? parseResult.rows.map(r => ({ x: Number(r[xCol]), y: Number(r[yCol]) })).filter(p => isFinite(p.x) && isFinite(p.y))
    : [];

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="module-layout">
        <Sidebar
          parseResult={parseResult}
          xCol={xCol}
          yCol={yCol}
          selectedTechniques={techniques}
          onFileLoad={parse}
          onXChange={(c) => { setXCol(c); resetModel(); }}
          onYChange={(c) => { setYCol(c); resetModel(); }}
          onTechniqueToggle={toggleTechnique}
          onRun={handleRun}
          onExportPDF={handleExportPDF}
          isRunning={modelLoading}
          isExporting={exporting}
          canExport={canExport}
          parseLoading={parseLoading}
        />

        <main className="module-content">
          <div className="module-header">
            <Link to="/" className="breadcrumb">← Inicio</Link>
            <h1 className="module-title-main">Módulo de Regresión</h1>
            <p className="module-subtitle">Ajusta modelos predictivos a tus datos numéricos</p>
          </div>

          {!parseResult && (
            <div className="empty-state">
              <div className="empty-icon">📊</div>
              <h2>Carga un dataset para comenzar</h2>
              <p>Sube un archivo CSV o XLSX desde el panel lateral.<br />El archivo debe contener columnas numéricas.</p>
              <div className="sample-hint">
                <p>¿No tienes un dataset? Descarga uno de ejemplo:</p>
                <a href="data:text/csv;charset=utf-8,x,y%0A1,2.1%0A2,3.9%0A3,6.2%0A4,7.8%0A5,10.1%0A6,12.0%0A7,14.2%0A8,16.1%0A9,17.9%0A10,20.3%0A11,22.0%0A12,24.1"
                  download="sample_data.csv" className="btn-sample">↓ sample_data.csv</a>
              </div>
            </div>
          )}

          {parseResult && results.length === 0 && !modelLoading && (
            <div className="ready-state">
              <p>✓ Archivo cargado: <strong>{parseResult.fileName}</strong> ({parseResult.rowCount} filas)</p>
              <p>Selecciona las columnas X e Y y las técnicas que deseas comparar, luego haz clic en <strong>Ejecutar modelos</strong>.</p>
            </div>
          )}

          {modelError && <div className="error-banner">⚠ {modelError}</div>}

          {results.length > 0 && (
            <div id="pdf-report-area" className="report-area">
              <div className="report-meta">
                <h2>Reporte de Regresión</h2>
                <p>Archivo: {parseResult?.fileName} · {rawData.length} muestras · {new Date().toLocaleDateString('es-CO')}</p>
              </div>
              <ModelChart rawData={rawData} results={results} />
              <MetricsPanel results={results} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
