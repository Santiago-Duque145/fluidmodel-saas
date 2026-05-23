const BASE_URL = import.meta.env.VITE_API_URL || '';

// ─── API Client (Facade Pattern - Structural) ─────────────────────────────────
class ApiClient {
  private getHeaders(withAuth = false): HeadersInit {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (withAuth) {
      const token = localStorage.getItem('fm_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async get<T>(path: string, withAuth = false): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, { headers: this.getHeaders(withAuth) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Error en servidor');
    return data;
  }

  async post<T>(path: string, body: unknown, withAuth = false): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: this.getHeaders(withAuth),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Error en servidor');
    return data;
  }
}

export const apiClient = new ApiClient();
