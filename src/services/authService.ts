import type { AdminOverview, AuthUser, WalletTransaction, WithdrawalRequest } from '../types';

const TOKEN_KEY = 'pulso_v4_auth_token';

class AuthService {
  private baseUrl = (import.meta.env.VITE_PAYMENTS_API_URL || '').replace(/\/+$/, '');

  public getToken(): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  public saveToken(token: string | null) {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  public getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return token
      ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      : { 'Content-Type': 'application/json' };
  }

  public async register(params: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
    if (!this.baseUrl) {
      return {
        ok: false,
        error: 'Backend de usuarios no configurado (VITE_PAYMENTS_API_URL).',
      };
    }
    try {
      const resp = await fetch(`${this.baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: json.error || 'No se pudo crear la cuenta.' };
      if (json.token) this.saveToken(json.token);
      return { ok: true, user: json.user };
    } catch {
      return {
        ok: false,
        error: 'No se pudo conectar al servidor (puede estar despertando; intenta de nuevo en unos segundos).',
      };
    }
  }

  public async login(params: {
    email: string;
    password: string;
  }): Promise<{
    ok: boolean;
    user?: AuthUser;
    transactions?: WalletTransaction[];
    error?: string;
  }> {
    if (!this.baseUrl) {
      return {
        ok: false,
        error: 'Backend de usuarios no configurado (VITE_PAYMENTS_API_URL).',
      };
    }
    try {
      const resp = await fetch(`${this.baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: json.error || 'Credenciales incorrectas.' };
      if (json.token) this.saveToken(json.token);
      return { ok: true, user: json.user, transactions: json.transactions || [] };
    } catch {
      return {
        ok: false,
        error: 'No se pudo conectar al servidor (intenta de nuevo en unos segundos).',
      };
    }
  }

  public async fetchMe(): Promise<{
    user?: AuthUser;
    transactions?: WalletTransaction[];
    withdrawals?: WithdrawalRequest[];
  } | null> {
    const token = this.getToken();
    if (!token || !this.baseUrl) return null;
    try {
      const resp = await fetch(`${this.baseUrl}/auth/me`, {
        headers: this.getAuthHeaders(),
      });
      if (!resp.ok) {
        if (resp.status === 401) this.saveToken(null);
        return null;
      }
      return await resp.json();
    } catch {
      return null;
    }
  }

  public async syncBalanceDelta(params: {
    delta: number;
    description: string;
    type: string;
  }): Promise<void> {
    if (!this.baseUrl || !this.getToken()) return;
    try {
      await fetch(`${this.baseUrl}/wallet/balance-sync`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params),
      });
    } catch {
      // Silent background sync
    }
  }

  public async requestSpeiWithdrawal(params: {
    amount: number;
    clabeDestination: string;
    beneficiaryName: string;
  }): Promise<{ ok: boolean; user?: AuthUser; withdrawal?: WithdrawalRequest; error?: string }> {
    if (!this.baseUrl) {
      return { ok: false, error: 'Backend de pagos no configurado.' };
    }
    try {
      const resp = await fetch(`${this.baseUrl}/withdrawals/spei`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: json.error || 'No se pudo solicitar el retiro.' };
      return { ok: true, user: json.user, withdrawal: json.withdrawal };
    } catch {
      return { ok: false, error: 'Error de conexión con el servidor de pagos.' };
    }
  }

  public async fetchAdminOverview(): Promise<{ ok: boolean; data?: AdminOverview; error?: string }> {
    if (!this.baseUrl) return { ok: false, error: 'Backend no configurado.' };
    try {
      const resp = await fetch(`${this.baseUrl}/admin/overview`, {
        headers: this.getAuthHeaders(),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: json.error || 'Acceso denegado.' };
      return { ok: true, data: json };
    } catch {
      return { ok: false, error: 'Error al consultar el panel de administrador.' };
    }
  }

  public async resolveWithdrawal(
    withdrawalId: string,
    action: 'approve' | 'reject',
    note?: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!this.baseUrl) return { ok: false, error: 'Backend no configurado.' };
    try {
      const resp = await fetch(`${this.baseUrl}/admin/withdrawals/${encodeURIComponent(withdrawalId)}/${action}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ note }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: json.error || 'No se pudo actualizar el retiro.' };
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de conexión con el servidor.' };
    }
  }

  public logout() {
    this.saveToken(null);
  }
}

export const authService = new AuthService();
