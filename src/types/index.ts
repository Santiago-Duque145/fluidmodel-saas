// ─── Domain Types ─────────────────────────────────────────────────────────────
export interface DataPoint {
  x: number;
  y: number;
}

export interface ModelResult {
  technique: string;
  label: string;
  color: string;
  predictions: DataPoint[];
  rmse: number;
  mse: number;
  r2: number;
}

export interface ParseResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  fileName: string;
}

// ─── Auth Types ───────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}

// ─── Module Types ─────────────────────────────────────────────────────────────
export type ModuleStatus = 'available' | 'beta' | 'coming-soon';

export interface AppModule {
  id: string;
  title: string;
  description: string;
  icon: string;
  route: string;
  status: ModuleStatus;
  tags: string[];
}

// ─── API Types ────────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ─── Analysis History ─────────────────────────────────────────────────────────
export interface AnalysisRecord {
  id: string;
  userId: string;
  moduleName: string;
  fileName: string;
  technique: string;
  rmse: number;
  r2: number;
  createdAt: string;
}
