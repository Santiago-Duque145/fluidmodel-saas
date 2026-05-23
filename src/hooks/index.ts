import { useState, useCallback } from 'react';
import type { ParseResult, ModelResult, DataPoint } from '../types';
import { parseFile } from '../lib/parsers';
import { ModelFactory } from '../lib/models';
import { useAuth } from '../context/AuthContext';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// ─── useFileParser ────────────────────────────────────────────────────────────
export function useFileParser() {
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const parse = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const res = await parseFile(file);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar archivo');
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => { setResult(null); setError(null); }, []);

  return { result, error, loading, parse, reset };
}

// ─── useModelExecution ────────────────────────────────────────────────────────
export function useModelExecution() {
  const [results, setResults] = useState<ModelResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(
    async (data: DataPoint[], techniques: string[]) => {
      if (data.length < 5) { setError('Se necesitan al menos 5 puntos de datos'); return; }
      setLoading(true);
      setError(null);
      try {
        const xValues = data.map(p => p.x);
        const xRange: [number, number] = [Math.min(...xValues), Math.max(...xValues)];
        const modelResults = techniques.map(t => ModelFactory.get(t).execute(data, xRange));
        setResults(modelResults);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error ejecutando modelos');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const reset = useCallback(() => { setResults([]); setError(null); }, []);

  return { results, loading, error, execute, reset };
}

// ─── usePDFExport (requires auth) ────────────────────────────────────────────
export function usePDFExport() {
  const { isAuthenticated } = useAuth();
  const [exporting, setExporting] = useState(false);

  const exportPDF = useCallback(
    async (elementId: string, fileName = 'fluidmodel-report') => {
      if (!isAuthenticated) throw new Error('Debes iniciar sesión para descargar el PDF');
      setExporting(true);
      try {
        const el = document.getElementById(elementId);
        if (!el) throw new Error('Elemento no encontrado');
        const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const imgH = (canvas.height * pageW) / canvas.width;
        let y = 0;
        if (imgH > pageH) {
          let remaining = imgH;
          while (remaining > 0) {
            pdf.addImage(imgData, 'PNG', 0, y === 0 ? 0 : -(imgH - remaining), pageW, imgH);
            remaining -= pageH;
            if (remaining > 0) { pdf.addPage(); y = -(imgH - remaining); }
          }
        } else {
          pdf.addImage(imgData, 'PNG', 0, 0, pageW, imgH);
        }
        pdf.save(`${fileName}.pdf`);
      } finally {
        setExporting(false);
      }
    },
    [isAuthenticated]
  );

  return { exportPDF, exporting, canExport: isAuthenticated };
}

// ─── useAnalysisHistory ───────────────────────────────────────────────────────
import { apiClient } from '../services/api';
import type { AnalysisRecord } from '../types';

export function useAnalysisHistory() {
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<{ success: boolean; data: AnalysisRecord[] }>('/api/analysis', true);
      setHistory(res.data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  const saveAnalysis = useCallback(async (record: Omit<AnalysisRecord, 'id' | 'userId' | 'createdAt'>) => {
    try {
      await apiClient.post('/api/analysis', record, true);
    } catch { /* silent */ }
  }, []);

  return { history, loading, fetchHistory, saveAnalysis };
}
