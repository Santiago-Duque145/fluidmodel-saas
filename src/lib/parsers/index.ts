import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { ParseResult } from '../../types';

// ─── CSV Parser (Adapter Pattern - Structural) ────────────────────────────────
export function parseCSV(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete(results) {
        const rows = results.data as Record<string, unknown>[];
        const columns = results.meta.fields ?? [];
        resolve({ columns, rows, rowCount: rows.length, fileName: file.name });
      },
      error(err) { reject(new Error(err.message)); },
    });
  });
}

// ─── XLSX Parser (Adapter Pattern - Structural) ───────────────────────────────
export function parseXLSX(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: null }) as Record<string, unknown>[];
        const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
        resolve({ columns, rows, rowCount: rows.length, fileName: file.name });
      } catch (err) {
        reject(new Error('Error leyendo archivo XLSX'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsArrayBuffer(file);
  });
}

// ─── Unified file parser (SRP: single decision point) ────────────────────────
export async function parseFile(file: File): Promise<ParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'csv') return parseCSV(file);
  if (ext === 'xlsx' || ext === 'xls') return parseXLSX(file);
  throw new Error(`Formato no soportado: .${ext}. Usa CSV o XLSX.`);
}
