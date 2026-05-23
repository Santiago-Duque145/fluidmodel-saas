import { useRef } from 'react';
import type { ParseResult } from '../types';
import { ModelFactory } from '../lib/models';

interface Props {
  parseResult: ParseResult | null;
  xCol: string;
  yCol: string;
  selectedTechniques: string[];
  onFileLoad: (file: File) => void;
  onXChange: (col: string) => void;
  onYChange: (col: string) => void;
  onTechniqueToggle: (t: string) => void;
  onRun: () => void;
  onExportPDF: () => void;
  isRunning: boolean;
  isExporting: boolean;
  canExport: boolean;
  parseLoading: boolean;
}

export function Sidebar({
  parseResult, xCol, yCol, selectedTechniques, onFileLoad,
  onXChange, onYChange, onTechniqueToggle, onRun, onExportPDF,
  isRunning, isExporting, canExport, parseLoading,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const techniques = ModelFactory.getAll();
  const numericCols = parseResult?.columns.filter(c => {
    const vals = parseResult.rows.slice(0, 10).map(r => r[c]);
    return vals.every(v => typeof v === 'number');
  }) ?? [];

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <label className="sidebar-label">Archivo de datos</label>
        <button className="btn-upload" onClick={() => fileRef.current?.click()}>
          {parseLoading ? 'Cargando…' : parseResult ? `✓ ${parseResult.fileName}` : '+ Cargar CSV / XLSX'}
        </button>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }}
          onChange={e => e.target.files?.[0] && onFileLoad(e.target.files[0])} />
        {parseResult && (
          <p className="sidebar-hint">{parseResult.rowCount.toLocaleString()} filas · {parseResult.columns.length} columnas</p>
        )}
      </div>

      {numericCols.length > 0 && (
        <>
          <div className="sidebar-section">
            <label className="sidebar-label">Eje X (variable independiente)</label>
            <select className="sidebar-select" value={xCol} onChange={e => onXChange(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sidebar-section">
            <label className="sidebar-label">Eje Y (variable objetivo)</label>
            <select className="sidebar-select" value={yCol} onChange={e => onYChange(e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {numericCols.filter(c => c !== xCol).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sidebar-section">
            <label className="sidebar-label">Técnicas de regresión</label>
            {techniques.map(t => (
              <label key={t.techniqueName} className="checkbox-row">
                <input type="checkbox"
                  checked={selectedTechniques.includes(t.techniqueName)}
                  onChange={() => onTechniqueToggle(t.techniqueName)} />
                <span className="checkbox-dot" style={{ background: t.color }} />
                {t.label}
              </label>
            ))}
          </div>
        </>
      )}

      <div className="sidebar-actions">
        <button className="btn-run" disabled={!xCol || !yCol || selectedTechniques.length === 0 || isRunning}
          onClick={onRun}>
          {isRunning ? 'Calculando…' : '▶ Ejecutar modelos'}
        </button>
        {canExport ? (
          <button className="btn-pdf" disabled={isExporting} onClick={onExportPDF}>
            {isExporting ? 'Generando PDF…' : '↓ Descargar PDF'}
          </button>
        ) : (
          <p className="sidebar-auth-hint">🔒 Inicia sesión para descargar PDF</p>
        )}
      </div>
    </aside>
  );
}
