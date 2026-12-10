import type { PaymentMethod, WalletTransaction } from '../types';
import { generateId } from '../utils/formatters';
import { authService } from './authService';

/**
 * Production-Ready Payment Gateway Service (Mercado Pago & SPEI México)
 * --------------------------------------------------------------------------
 * Prepared for direct integration with:
 * 1. Mercado Pago Checkout Pro / Bricks API:
 *    - Backend Endpoint: POST ${VITE_PAYMENTS_API_URL}/mercadopago/preference
 *    - Mercado Pago REST: POST https://api.mercadopago.com/checkout/preferences
 *    - Webhook IPN/Webhooks: POST ${VITE_PAYMENTS_API_URL}/webhooks/mercadopago
 * 2. Transferencia SPEI (STP / Mercado Pago SPEI):
 *    - Backend Endpoint: POST ${VITE_PAYMENTS_API_URL}/spei/order
 *    - Verification Webhook: POST ${VITE_PAYMENTS_API_URL}/webhooks/spei
 * 3. CoinGecko Public FX API (Active live rate feed for MXN reference)
 *
 * NOTE: Wallet starts strictly at $0.00 MXN. No fake/demo balance is injected.
 */

export interface SpeiDepositDetails {
  clabe: string;
  bank: string;
  beneficiary: string;
  concept: string;
  reference: string;
  expiresAt: string;
}

export interface MercadoPagoPreferenceResponse {
  configured: boolean;
  preferenceId?: string;
  initPointUrl?: string;
  publicKey?: string;
  endpointReady: string;
  webhookReady: string;
  message: string;
}

export interface LiveCryptoRates {
  usdtMxn: number;
  btcMxn: number;
  connected: boolean;
}

export interface MercadoPagoVerificationResponse {
  approved: boolean;
  newlyCredited?: boolean;
  updatedBalance?: number;
  paymentId?: string;
  amount?: number;
  status?: string;
  paymentMethodId?: string;
  externalReference?: string;
  error?: string;
}

class PaymentService {
  private baseUrl = (import.meta.env.VITE_PAYMENTS_API_URL || '').replace(/\/+$/, '');
  private mpPublicKey = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY || '';
  private speiBeneficiaryClabe =
    import.meta.env.VITE_SPEI_CLABE || '646180157000000000'; // Replace with real STP / bank CLABE
  private speiBeneficiaryName =
    import.meta.env.VITE_SPEI_BENEFICIARY || 'PENDIENTE CONFIGURAR BENEFICIARIO';

  private liveUsdtMxn = 19.85;
  private liveBtcMxn = 1850000;
  private coingeckoConnected = false;

  public isGatewayConfigured(): boolean {
    return Boolean(this.baseUrl);
  }

  public getGatewayConfigSummary() {
    const displayBase = this.baseUrl || '/api/v1/payments';
    return {
      paymentsApiUrl: displayBase,
      backendConnected: Boolean(this.baseUrl),
      mercadoPagoPublicKeyConfigured: Boolean(this.mpPublicKey || this.baseUrl),
      speiConfigured: Boolean(import.meta.env.VITE_SPEI_CLABE),
      mpPreferenceEndpoint: `${displayBase}/mercadopago/preference`,
      mpWebhookEndpoint: `${displayBase}/webhooks/mercadopago`,
      speiVerifyEndpoint: `${displayBase}/spei/verify`,
      withdrawalEndpoint: `${displayBase}/withdrawals/spei`,
    };
  }

  /**
   * Fetches real live USDT & BTC exchange rates in MXN from CoinGecko Public API
   */
  public async fetchLiveCryptoRates(): Promise<LiveCryptoRates> {
    try {
      const resp = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=tether,bitcoin&vs_currencies=mxn'
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const usdt = Number(data?.tether?.mxn);
      const btc = Number(data?.bitcoin?.mxn);
      if (!Number.isNaN(usdt) && usdt > 0) {
        this.liveUsdtMxn = Number(usdt.toFixed(2));
        this.coingeckoConnected = true;
      }
      if (!Number.isNaN(btc) && btc > 0) {
        this.liveBtcMxn = Math.round(btc);
      }
    } catch {
      // Keep fallback rate silently
    }
    return {
      usdtMxn: this.liveUsdtMxn,
      btcMxn: this.liveBtcMxn,
      connected: this.coingeckoConnected,
    };
  }

  public getUsdtMxnRate(): number {
    return this.liveUsdtMxn;
  }

  /**
   * Creates a real Mercado Pago Checkout Pro Preference via backend API when configured
   */
  public async createMercadoPagoPreference(params: {
    amount: number;
    userEmail?: string;
    channel?: 'mercadopago' | 'spei';
  }): Promise<MercadoPagoPreferenceResponse> {
    const displayBase = this.baseUrl || '/api/v1/payments';
    const endpointReady = `${displayBase}/mercadopago/preference`;
    const webhookReady = `${displayBase}/webhooks/mercadopago`;

    if (this.baseUrl) {
      try {
        const resp = await fetch(endpointReady, {
          method: 'POST',
          headers: authService.getAuthHeaders(),
          body: JSON.stringify({
            title:
              params.channel === 'spei'
                ? `Recarga SPEI PULSO (${params.amount} MXN)`
                : `Recarga Cartera PULSO (${params.amount} MXN)`,
            quantity: 1,
            currency_id: 'MXN',
            unit_price: params.amount,
            payer: { email: params.userEmail || 'usuario@pulso.mx' },
          }),
        });
        const json = await resp.json().catch(() => ({}));
        if (resp.ok && (json.init_point || json.initPointUrl)) {
          return {
            configured: true,
            preferenceId: json.id || json.preferenceId,
            initPointUrl: json.init_point || json.initPointUrl,
            publicKey: this.mpPublicKey,
            endpointReady,
            webhookReady,
            message: 'Preferencia de Mercado Pago creada correctamente.',
          };
        }
        return {
          configured: false,
          endpointReady,
          webhookReady,
          message:
            json?.error ||
            `El backend respondió HTTP ${resp.status}. Verifica MP_ACCESS_TOKEN en Render.`,
        };
      } catch {
        return {
          configured: false,
          endpointReady,
          webhookReady,
          message:
            'No se pudo contactar el backend de pagos en Render (puede estar despertando; intenta de nuevo en 10 segundos).',
        };
      }
    }

    return {
      configured: false,
      publicKey: this.mpPublicKey || undefined,
      endpointReady,
      webhookReady,
      message:
        'Configura VITE_PAYMENTS_API_URL en Render Static Site apuntando a tu Web Service (pulso-igaming-api) para abrir el cobro real de Mercado Pago.',
    };
  }

  /**
   * Verifies a returning Mercado Pago Checkout Pro payment directly through the backend server
   */
  public async verifyMercadoPagoPayment(
    paymentId: string
  ): Promise<MercadoPagoVerificationResponse> {
    if (!this.baseUrl || !paymentId) {
      return { approved: false, error: 'Backend no configurado' };
    }
    try {
      const resp = await fetch(
        `${this.baseUrl}/mercadopago/verify/${encodeURIComponent(paymentId)}`,
        { headers: authService.getAuthHeaders() }
      );
      const json = await resp.json().catch(() => ({}));
      return {
        approved: Boolean(json?.approved),
        newlyCredited: Boolean(json?.newlyCredited),
        updatedBalance:
          typeof json?.updatedBalance === 'number' ? json.updatedBalance : undefined,
        paymentId: json?.paymentId || paymentId,
        amount: Number(json?.amount || 0),
        status: json?.status,
        paymentMethodId: json?.paymentMethodId,
        externalReference: json?.externalReference,
        error: json?.error,
      };
    } catch {
      return { approved: false, error: 'Error al verificar pago con el servidor.' };
    }
  }

  /**
   * Returns SPEI transfer instructions (ready for STP / Mercado Pago SPEI CLABE)
   */
  public getSpeiOrderDetails(referenceCode = 'PULSO-8842'): SpeiDepositDetails {
    return {
      clabe: this.speiBeneficiaryClabe,
      bank: 'STP / SPEI Interbancario',
      beneficiary: this.speiBeneficiaryName,
      concept: referenceCode,
      reference: String(Math.floor(1000000 + Math.random() * 8999999)),
      expiresAt: 'Acreditación vía Webhook SPEI al conectar cuenta STP / Mercado Pago',
    };
  }

  /**
   * Verifies a SPEI transfer via backend CEP / STP webhook when configured
   */
  public async verifySpeiDeposit(params: {
    amount: number;
    trackingKey: string;
  }): Promise<{ verified: boolean; transaction?: WalletTransaction; message: string }> {
    if (import.meta.env.VITE_PAYMENTS_API_URL) {
      try {
        const resp = await fetch(`${this.baseUrl}/spei/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        if (resp.ok) {
          const json = await resp.json();
          if (json?.verified) {
            return {
              verified: true,
              transaction: {
                id: json.id || generateId('tx'),
                type: 'deposit',
                method: 'spei',
                description: 'Depósito SPEI Verificado',
                amount: params.amount,
                status: 'Completado',
                reference: params.trackingKey,
                createdAt: new Date().toLocaleString('es-MX'),
              },
              message: 'Transferencia SPEI acreditada.',
            };
          }
        }
      } catch {
        // Fall through
      }
    }

    return {
      verified: false,
      message:
        'Endpoint SPEI listo (/api/v1/payments/spei/verify). Conecta tu webhook STP o Mercado Pago para acreditar saldo real.',
    };
  }

  /**
   * Submits a real-money SPEI withdrawal request when balance > 0 and backend is connected
   */
  public async requestRealWithdrawal(params: {
    method: PaymentMethod;
    amount: number;
    clabeDestination: string;
  }): Promise<{ ok: boolean; transaction?: WalletTransaction; message: string }> {
    if (import.meta.env.VITE_PAYMENTS_API_URL) {
      try {
        const resp = await fetch(`${this.baseUrl}/withdrawals/spei`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        if (resp.ok) {
          const masked = `${params.clabeDestination.slice(0, 4)}••••${params.clabeDestination.slice(-4)}`;
          return {
            ok: true,
            transaction: {
              id: generateId('tx'),
              type: 'withdrawal',
              method: 'spei',
              description: `Retiro SPEI a CLABE ${masked}`,
              amount: -Math.abs(params.amount),
              status: 'Procesando',
              reference: `WDR-${Math.floor(100000 + Math.random() * 899999)}`,
              createdAt: new Date().toLocaleString('es-MX'),
            },
            message: 'Solicitud de retiro SPEI enviada.',
          };
        }
      } catch {
        // Fall through
      }
    }

    return {
      ok: false,
      message: 'Endpoint de retiros SPEI listo para conectar con tu backend.',
    };
  }
}

export const paymentService = new PaymentService();
