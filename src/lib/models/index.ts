import type { DataPoint, ModelResult } from '../../types';

// ─── Strategy Interface (Strategy Pattern + ISP) ──────────────────────────────
export interface IRegressionStrategy {
  readonly techniqueName: string;
  readonly label: string;
  readonly color: string;
  execute(data: DataPoint[], xRange: [number, number], steps?: number): ModelResult;
}

// ─── Linear Regression (OLS) ─────────────────────────────────────────────────
export class LinearRegression implements IRegressionStrategy {
  readonly techniqueName = 'linear';
  readonly label = 'Mínimos Cuadrados';
  readonly color = '#6366f1';

  execute(data: DataPoint[], xRange: [number, number], steps = 100): ModelResult {
    const n = data.length;
    const sumX = data.reduce((a, p) => a + p.x, 0);
    const sumY = data.reduce((a, p) => a + p.y, 0);
    const sumXY = data.reduce((a, p) => a + p.x * p.y, 0);
    const sumX2 = data.reduce((a, p) => a + p.x * p.x, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    const predict = (x: number) => slope * x + intercept;
    return this._buildResult(data, predict, xRange, steps);
  }

  protected _buildResult(
    data: DataPoint[],
    predict: (x: number) => number,
    xRange: [number, number],
    steps: number
  ): ModelResult {
    const step = (xRange[1] - xRange[0]) / steps;
    const predictions: DataPoint[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = xRange[0] + i * step;
      predictions.push({ x, y: predict(x) });
    }
    const residuals = data.map(p => p.y - predict(p.x));
    const mse = residuals.reduce((a, r) => a + r * r, 0) / data.length;
    const rmse = Math.sqrt(mse);
    const meanY = data.reduce((a, p) => a + p.y, 0) / data.length;
    const ssTot = data.reduce((a, p) => a + (p.y - meanY) ** 2, 0);
    const ssRes = residuals.reduce((a, r) => a + r * r, 0);
    const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
    return { technique: this.techniqueName, label: this.label, color: this.color, predictions, rmse, mse, r2 };
  }
}

// ─── Polynomial Regression (degree 3) ────────────────────────────────────────
export class PolynomialRegression extends LinearRegression {
  readonly techniqueName = 'polynomial';
  readonly label = 'Polinómica (grado 3)';
  readonly color = '#f59e0b';

  execute(data: DataPoint[], xRange: [number, number], steps = 100): ModelResult {
    const degree = 3;
    const n = data.length;
    // Build Vandermonde matrix and solve via normal equations
    const X = data.map(p => Array.from({ length: degree + 1 }, (_, i) => Math.pow(p.x, i)));
    const y = data.map(p => p.y);
    const XtX = this._matMul(this._transpose(X), X);
    const XtY = this._matVec(this._transpose(X), y);
    const coeffs = this._gaussElim(XtX, XtY);
    const predict = (x: number) => coeffs.reduce((sum, c, i) => sum + c * Math.pow(x, i), 0);
    return this._buildResult(data, predict, xRange, steps);
  }

  private _transpose(m: number[][]): number[][] {
    return m[0].map((_, i) => m.map(row => row[i]));
  }
  private _matMul(a: number[][], b: number[][]): number[][] {
    return a.map(row => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
  }
  private _matVec(m: number[][], v: number[]): number[] {
    return m.map(row => row.reduce((s, val, i) => s + val * v[i], 0));
  }
  private _gaussElim(A: number[][], b: number[]): number[] {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let row = col + 1; row < n; row++) if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
      [M[col], M[maxRow]] = [M[maxRow], M[col]];
      for (let row = col + 1; row < n; row++) {
        const factor = M[row][col] / M[col][col];
        for (let k = col; k <= n; k++) M[row][k] -= factor * M[col][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      x[i] = M[i][n];
      for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
      x[i] /= M[i][i];
    }
    return x;
  }
}

// ─── KNN Regression ───────────────────────────────────────────────────────────
export class KNNRegression extends LinearRegression {
  readonly techniqueName = 'knn';
  readonly label = 'KNN';
  readonly color = '#10b981';
  private k: number;
  constructor(k = 5) { super(); this.k = k; }

  execute(data: DataPoint[], xRange: [number, number], steps = 100): ModelResult {
    const predict = (x: number) => {
      const sorted = [...data].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
      const neighbors = sorted.slice(0, Math.min(this.k, data.length));
      return neighbors.reduce((s, p) => s + p.y, 0) / neighbors.length;
    };
    return this._buildResult(data, predict, xRange, steps);
  }
}

// ─── Random Forest (simplified ensemble) ─────────────────────────────────────
export class RandomForestRegression extends LinearRegression {
  readonly techniqueName = 'rf';
  readonly label = 'Random Forest';
  readonly color = '#ec4899';
  private nTrees: number;
  constructor(nTrees = 10) { super(); this.nTrees = nTrees; }

  execute(data: DataPoint[], xRange: [number, number], steps = 100): ModelResult {
    const trees: Array<(x: number) => number> = [];
    for (let t = 0; t < this.nTrees; t++) {
      const sample = Array.from({ length: data.length }, () => data[Math.floor(Math.random() * data.length)]);
      const sumX = sample.reduce((a, p) => a + p.x, 0);
      const sumY = sample.reduce((a, p) => a + p.y, 0);
      const sumXY = sample.reduce((a, p) => a + p.x * p.y, 0);
      const sumX2 = sample.reduce((a, p) => a + p.x * p.x, 0);
      const n = sample.length;
      const denom = n * sumX2 - sumX * sumX;
      const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
      const intercept = (sumY - slope * sumX) / n;
      trees.push((x: number) => slope * x + intercept);
    }
    const predict = (x: number) => trees.reduce((s, f) => s + f(x), 0) / trees.length;
    return this._buildResult(data, predict, xRange, steps);
  }
}

// ─── SVR (epsilon-insensitive, simplified) ────────────────────────────────────
export class SVRRegression extends LinearRegression {
  readonly techniqueName = 'svr';
  readonly label = 'SVR';
  readonly color = '#ef4444';
  private epsilon: number;
  constructor(epsilon = 0.1) { super(); this.epsilon = epsilon; }

  execute(data: DataPoint[], xRange: [number, number], steps = 100): ModelResult {
    // Simplified SVR: OLS with epsilon-insensitive loss weighting
    const n = data.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (const p of data) { sumX += p.x; sumY += p.y; sumXY += p.x * p.y; sumX2 += p.x * p.x; }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX) || 0;
    const intercept = (sumY - slope * sumX) / n;
    const residuals = data.map(p => Math.abs(p.y - (slope * p.x + intercept)));
    const weights = residuals.map(r => r > this.epsilon ? this.epsilon / r : 1);
    let wSumX = 0, wSumY = 0, wSumXY = 0, wSumX2 = 0, wSum = 0;
    for (let i = 0; i < n; i++) {
      const w = weights[i]; wSum += w; wSumX += w * data[i].x; wSumY += w * data[i].y;
      wSumXY += w * data[i].x * data[i].y; wSumX2 += w * data[i].x * data[i].x;
    }
    const denom = wSum * wSumX2 - wSumX * wSumX;
    const slopeW = denom !== 0 ? (wSum * wSumXY - wSumX * wSumY) / denom : slope;
    const interceptW = (wSumY - slopeW * wSumX) / wSum;
    const predict = (x: number) => slopeW * x + interceptW;
    return this._buildResult(data, predict, xRange, steps);
  }
}

// ─── ModelFactory (Factory Pattern - Creational) ─────────────────────────────
export class ModelFactory {
  private static registry: Map<string, IRegressionStrategy> = new Map([
    ['linear', new LinearRegression()],
    ['polynomial', new PolynomialRegression()],
    ['knn', new KNNRegression()],
    ['rf', new RandomForestRegression()],
    ['svr', new SVRRegression()],
  ]);

  static getAll(): IRegressionStrategy[] {
    return Array.from(this.registry.values());
  }

  static get(technique: string): IRegressionStrategy {
    const strategy = this.registry.get(technique);
    if (!strategy) throw new Error(`Unknown technique: ${technique}`);
    return strategy;
  }

  static getNames(): string[] {
    return Array.from(this.registry.keys());
  }
}
