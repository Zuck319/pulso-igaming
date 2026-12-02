import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

// Private Mercado Pago Production Access Token (NEVER expose in frontend!)
const MP_ACCESS_TOKEN = (process.env.MP_ACCESS_TOKEN || '').trim();
const FRONTEND_URL = (process.env.FRONTEND_URL || 'https://pulso-igaming.onrender.com').replace(/\/+$/, '');
const BACKEND_URL = (process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');

// In-memory ledger of verified payment IDs (prevents double-crediting across webhook + redirect)
const verifiedPayments = new Map();
const withdrawalRequests = [];

app.use(
  cors({
    origin: [
      FRONTEND_URL,
      'https://pulso-igaming.onrender.com',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

/**
 * Helper: Query official Mercado Pago Payments API to verify a payment's true status
 */
async function fetchMercadoPagoPayment(paymentId) {
  if (!MP_ACCESS_TOKEN) {
    throw new Error('MP_ACCESS_TOKEN no está configurado en las variables de entorno del servidor.');
  }
  const resp = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: {
      Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
    },
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.message || `Mercado Pago API HTTP ${resp.status}`);
  }
  return data;
}

/**
 * Health check endpoint
 */
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pulso-igaming-api',
    mercadoPagoConfigured: Boolean(MP_ACCESS_TOKEN),
    frontendUrl: FRONTEND_URL,
    backendUrl: BACKEND_URL || 'auto',
    verifiedPaymentsCount: verifiedPayments.size,
  });
});

/**
 * POST /mercadopago/preference
 * Creates a real Mercado Pago Checkout Pro preference (supports Mercado Pago, Cards, OXXO & SPEI México)
 */
app.post('/mercadopago/preference', async (req, res) => {
  try {
    if (!MP_ACCESS_TOKEN) {
      return res.status(503).json({
        error: 'MP_ACCESS_TOKEN no configurado en Render.',
      });
    }

    const rawAmount = Number(req.body?.unit_price ?? req.body?.amount ?? 0);
    if (!Number.isFinite(rawAmount) || rawAmount < 1) {
      return res.status(400).json({
        error: 'El monto mínimo permitido es de $1.00 MXN.',
      });
    }

    const amount = Number(rawAmount.toFixed(2));
    const title = req.body?.title || `Recarga Cartera PULSO (${amount} MXN)`;
    const payerEmail = req.body?.payer?.email || req.body?.userEmail || 'usuario@pulso.mx';
    const externalReference = `PULSO-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const preferencePayload = {
      items: [
        {
          id: 'pulso_mxn_deposit',
          title,
          quantity: 1,
          currency_id: 'MXN',
          unit_price: amount,
        },
      ],
      payer: {
        email: payerEmail,
      },
      external_reference: externalReference,
      back_urls: {
        success: `${FRONTEND_URL}/?mp_status=approved`,
        pending: `${FRONTEND_URL}/?mp_status=pending`,
        failure: `${FRONTEND_URL}/?mp_status=failure`,
      },
      auto_return: 'approved',
      statement_descriptor: 'PULSO MX',
    };

    if (BACKEND_URL) {
      preferencePayload.notification_url = `${BACKEND_URL}/webhooks/mercadopago`;
    }

    const mpResp = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(preferencePayload),
    });

    const mpData = await mpResp.json();
    if (!mpResp.ok) {
      console.error('[MP Preference Error]', mpResp.status, mpData);
      return res.status(mpResp.status).json({
        error: mpData?.message || 'No se pudo crear la preferencia en Mercado Pago.',
        details: mpData,
      });
    }

    return res.json({
      id: mpData.id,
      preferenceId: mpData.id,
      init_point: mpData.init_point,
      initPointUrl: mpData.init_point,
      sandbox_init_point: mpData.sandbox_init_point,
      externalReference,
    });
  } catch (err) {
    console.error('[POST /mercadopago/preference]', err);
    return res.status(500).json({ error: err.message || 'Error interno creando preferencia.' });
  }
});

/**
 * POST /webhooks/mercadopago
 * Official Webhook / IPN listener called directly by Mercado Pago servers when a payment settles
 */
app.post('/webhooks/mercadopago', async (req, res) => {
  // Always respond 200 quickly so Mercado Pago marks the webhook as delivered
  res.status(200).json({ received: true });

  try {
    const paymentId =
      req.body?.data?.id ||
      req.query?.['data.id'] ||
      (req.query?.topic === 'payment' ? req.query?.id : null);

    if (!paymentId || !MP_ACCESS_TOKEN) return;

    const payment = await fetchMercadoPagoPayment(String(paymentId));
    console.log(
      `[MP Webhook] Payment ${payment.id} | status=${payment.status} | amount=${payment.transaction_amount} ${payment.currency_id} | method=${payment.payment_method_id}`
    );

    if (payment.status === 'approved') {
      verifiedPayments.set(String(payment.id), {
        paymentId: String(payment.id),
        status: payment.status,
        amount: Number(payment.transaction_amount || 0),
        currency: payment.currency_id || 'MXN',
        paymentMethodId: payment.payment_method_id || 'mercadopago',
        paymentTypeId: payment.payment_type_id || 'account_money',
        externalReference: payment.external_reference || `MP-${payment.id}`,
        approvedAt: payment.date_approved || new Date().toISOString(),
        claimedByClient: verifiedPayments.get(String(payment.id))?.claimedByClient || false,
      });
    }
  } catch (err) {
    console.error('[MP Webhook Error]', err.message);
  }
});

/**
 * GET /mercadopago/verify/:paymentId
 * Called by PULSO frontend when user returns from Mercado Pago Checkout Pro (?payment_id=...)
 * Always verifies directly against Mercado Pago API using server-side MP_ACCESS_TOKEN.
 */
app.get('/mercadopago/verify/:paymentId', async (req, res) => {
  try {
    const paymentId = String(req.params.paymentId || '').trim();
    if (!paymentId) {
      return res.status(400).json({ approved: false, error: 'paymentId requerido' });
    }

    const existing = verifiedPayments.get(paymentId);
    if (existing && existing.status === 'approved') {
      const newlyClaimed = !existing.claimedByClient;
      existing.claimedByClient = true;
      return res.json({
        approved: true,
        newlyCredited: newlyClaimed,
        ...existing,
      });
    }

    const payment = await fetchMercadoPagoPayment(paymentId);
    if (payment.status === 'approved') {
      const record = {
        paymentId: String(payment.id),
        status: payment.status,
        amount: Number(payment.transaction_amount || 0),
        currency: payment.currency_id || 'MXN',
        paymentMethodId: payment.payment_method_id || 'mercadopago',
        paymentTypeId: payment.payment_type_id || 'account_money',
        externalReference: payment.external_reference || `MP-${payment.id}`,
        approvedAt: payment.date_approved || new Date().toISOString(),
        claimedByClient: true,
      };
      verifiedPayments.set(record.paymentId, record);

      return res.json({
        approved: true,
        newlyCredited: true,
        ...record,
      });
    }

    return res.json({
      approved: false,
      paymentId: String(payment.id),
      status: payment.status,
      statusDetail: payment.status_detail,
      amount: Number(payment.transaction_amount || 0),
    });
  } catch (err) {
    console.error('[GET /mercadopago/verify]', err.message);
    return res.status(500).json({ approved: false, error: err.message });
  }
});

/**
 * POST /withdrawals/spei
 * Records a real SPEI withdrawal request for manual or STP payout processing
 */
app.post('/withdrawals/spei', (req, res) => {
  const amount = Number(req.body?.amount || 0);
  const clabe = String(req.body?.clabeDestination || '').replace(/\D/g, '');
  if (!Number.isFinite(amount) || amount < 10) {
    return res.status(400).json({ ok: false, error: 'Monto mínimo de retiro: $10.00 MXN' });
  }
  if (clabe.length !== 18) {
    return res.status(400).json({ ok: false, error: 'La CLABE destino debe tener 18 dígitos.' });
  }

  const entry = {
    id: `WDR-${Date.now()}`,
    amount,
    clabeDestination: clabe,
    status: 'Procesando',
    createdAt: new Date().toISOString(),
  };
  withdrawalRequests.push(entry);
  console.log('[SPEI Withdrawal Request]', entry);
  return res.json({ ok: true, withdrawal: entry });
});

app.listen(PORT, () => {
  console.log(`PULSO Payments API escuchando en puerto ${PORT}`);
  console.log(`Frontend permitido: ${FRONTEND_URL}`);
  console.log(`Mercado Pago configurado: ${Boolean(MP_ACCESS_TOKEN)}`);
});
