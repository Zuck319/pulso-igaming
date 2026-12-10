import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

const MP_ACCESS_TOKEN = (process.env.MP_ACCESS_TOKEN || '').trim();
const FRONTEND_URL = (process.env.FRONTEND_URL || 'https://pulso-igaming.onrender.com').replace(/\/+$/, '');
const BACKEND_URL = (process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const TOKEN_SECRET = (process.env.SESSION_SECRET || MP_ACCESS_TOKEN || 'pulso_mx_local_secret_v1').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || 'admin123').trim();

// Lightweight JSON persistence (survives restarts within container; ready for PostgreSQL upgrade)
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'pulso-db.json');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createSignedToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function loadDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
        creditedPayments: parsed.creditedPayments || {},
      };
    }
  } catch (err) {
    console.error('[DB Load Warning]', err.message);
  }
  return {
    users: [],
    transactions: [],
    withdrawals: [],
    creditedPayments: {},
  };
}

const db = loadDb();

function saveDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB Save Warning]', err.message);
  }
}

// Seed Admin user (Dylan) if not present
function ensureAdminAccount() {
  const existingAdmin = db.users.find(
    (u) => u.role === 'admin' || u.email.toLowerCase() === 'admin@pulso.mx'
  );
  if (!existingAdmin) {
    db.users.push({
      id: 'usr_admin_dylan',
      name: 'Dylan (Admin)',
      username: 'admin',
      email: 'admin@pulso.mx',
      passwordHash: hashPassword(ADMIN_PASSWORD),
      role: 'admin',
      balance: 0,
      totalDeposited: 0,
      createdAt: new Date().toISOString(),
    });
    saveDb();
  }
}
ensureAdminAccount();

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    balance: Number((u.balance || 0).toFixed(2)),
    totalDeposited: Number((u.totalDeposited || 0).toFixed(2)),
    createdAt: u.createdAt,
  };
}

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

// Auth Middlewares
function extractUserFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const decoded = verifySignedToken(token);
  if (!decoded?.userId) return null;
  return db.users.find((u) => u.id === decoded.userId) || null;
}

function requireAuth(req, res, next) {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Debes iniciar sesión para continuar.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = extractUserFromRequest(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso restringido solo para Administrador.' });
  }
  req.user = user;
  next();
}

/**
 * Helper: Query official Mercado Pago Payments API to verify a payment's true status
 */
async function fetchMercadoPagoPayment(paymentId) {
  if (!MP_ACCESS_TOKEN) {
    throw new Error('MP_ACCESS_TOKEN no está configurado en el servidor.');
  }
  const resp = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` },
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.message || `Mercado Pago API HTTP ${resp.status}`);
  }
  return data;
}

// ============================================================
// HEALTH
// ============================================================
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pulso-igaming-api',
    mercadoPagoConfigured: Boolean(MP_ACCESS_TOKEN),
    frontendUrl: FRONTEND_URL,
    backendUrl: BACKEND_URL || 'auto',
    usersCount: db.users.length,
    pendingWithdrawals: db.withdrawals.filter((w) => w.status === 'pendiente').length,
    verifiedPaymentsCount: Object.keys(db.creditedPayments).length,
  });
});

// ============================================================
// AUTHENTICATION (REGISTER / LOGIN / ME)
// ============================================================
app.post('/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (name.length < 2) {
    return res.status(400).json({ error: 'Ingresa tu nombre completo.' });
  }
  if (!email.includes('@') || email.length < 5) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
  }

  const exists = db.users.some((u) => u.email.toLowerCase() === email);
  if (exists) {
    return res.status(409).json({ error: 'Este correo ya está registrado. Inicia sesión.' });
  }

  const newUser = {
    id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    name,
    username: email.split('@')[0],
    email,
    passwordHash: hashPassword(password),
    role: 'user',
    balance: 0,
    totalDeposited: 0,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDb();

  const token = createSignedToken({ userId: newUser.id, role: newUser.role });
  return res.status(201).json({
    token,
    user: sanitizeUser(newUser),
  });
});

app.post('/auth/login', (req, res) => {
  const identifier = String(req.body?.email || req.body?.identifier || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Ingresa tu correo/usuario y contraseña.' });
  }

  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === identifier ||
      (u.username && u.username.toLowerCase() === identifier) ||
      (u.role === 'admin' && (identifier === 'dylan' || identifier === 'admin'))
  );

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Credenciales incorrectas.' });
  }

  const token = createSignedToken({ userId: user.id, role: user.role });
  const userTxs = db.transactions.filter((t) => t.userId === user.id).slice(0, 60);
  const userWithdrawals = db.withdrawals.filter((w) => w.userId === user.id).slice(0, 30);

  return res.json({
    token,
    user: sanitizeUser(user),
    transactions: userTxs,
    withdrawals: userWithdrawals,
  });
});

app.get('/auth/me', requireAuth, (req, res) => {
  const user = req.user;
  const userTxs = db.transactions.filter((t) => t.userId === user.id).slice(0, 60);
  const userWithdrawals = db.withdrawals.filter((w) => w.userId === user.id).slice(0, 30);
  return res.json({
    user: sanitizeUser(user),
    transactions: userTxs,
    withdrawals: userWithdrawals,
  });
});

/**
 * POST /wallet/balance-sync
 * Syncs client-side real-money gameplay adjustments for the signed-in user
 */
app.post('/wallet/balance-sync', requireAuth, (req, res) => {
  const delta = Number(req.body?.delta || 0);
  const description = String(req.body?.description || 'Movimiento Cartera').slice(0, 120);
  const type = String(req.body?.type || 'casino');

  if (!Number.isFinite(delta) || delta === 0) {
    return res.json({ user: sanitizeUser(req.user) });
  }

  const nextBal = Number(Math.max(0, (req.user.balance || 0) + delta).toFixed(2));
  req.user.balance = nextBal;

  if (Math.abs(delta) >= 1 && (type === 'bet' || type === 'win' || type === 'cashout' || delta > 0)) {
    db.transactions.unshift({
      id: `tx_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      userId: req.user.id,
      type,
      description,
      amount: Number(delta.toFixed(2)),
      status: 'Completado',
      reference: `PL-${Math.floor(100000 + Math.random() * 899999)}`,
      createdAt: new Date().toLocaleString('es-MX'),
    });
  }

  saveDb();
  return res.json({ user: sanitizeUser(req.user) });
});

// ============================================================
// MERCADO PAGO CHECKOUT PRO & WEBHOOK
// ============================================================
app.post('/mercadopago/preference', requireAuth, async (req, res) => {
  try {
    if (!MP_ACCESS_TOKEN) {
      return res.status(503).json({ error: 'MP_ACCESS_TOKEN no configurado en Render.' });
    }

    const authUser = req.user;
    const rawAmount = Number(req.body?.unit_price ?? req.body?.amount ?? 0);
    if (!Number.isFinite(rawAmount) || rawAmount < 1) {
      return res.status(400).json({ error: 'El monto mínimo permitido es de $1.00 MXN.' });
    }

    const amount = Number(rawAmount.toFixed(2));
    const title = req.body?.title || `Recarga Cartera PULSO (${amount} MXN)`;
    const payerEmail = authUser?.email || req.body?.payer?.email || 'usuario@pulso.mx';
    const externalReference = `PULSO|${authUser?.id || 'guest'}|${Date.now()}`;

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
      payer: { email: payerEmail },
      external_reference: externalReference,
      back_urls: {
        success: `${FRONTEND_URL}/?mp_status=approved&section=casino`,
        pending: `${FRONTEND_URL}/?mp_status=pending&section=casino`,
        failure: `${FRONTEND_URL}/?mp_status=failure&section=casino`,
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
      return res.status(mpResp.status).json({
        error: mpData?.message || 'No se pudo crear la preferencia en Mercado Pago.',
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
    return res.status(500).json({ error: err.message || 'Error interno creando preferencia.' });
  }
});

function creditPaymentToUser(payment) {
  const pid = String(payment.id);
  if (db.creditedPayments[pid]) {
    return { newlyCredited: false, record: db.creditedPayments[pid] };
  }

  const amount = Number(payment.transaction_amount || 0);
  const extRef = String(payment.external_reference || '');
  const parts = extRef.split('|');
  const userId = parts.length >= 2 && parts[1] !== 'guest' ? parts[1] : null;

  const record = {
    paymentId: pid,
    userId,
    status: payment.status,
    amount,
    currency: payment.currency_id || 'MXN',
    paymentMethodId: payment.payment_method_id || 'mercadopago',
    externalReference: extRef || `MP-${pid}`,
    approvedAt: payment.date_approved || new Date().toISOString(),
  };

  db.creditedPayments[pid] = record;

  if (userId) {
    const user = db.users.find((u) => u.id === userId);
    if (user && amount > 0) {
      user.balance = Number(((user.balance || 0) + amount).toFixed(2));
      user.totalDeposited = Number(((user.totalDeposited || 0) + amount).toFixed(2));
      db.transactions.unshift({
        id: `tx_mp_${pid}`,
        userId: user.id,
        type: 'deposit',
        method: 'mercadopago',
        description: 'Depósito Mercado Pago Verificado',
        amount,
        status: 'Completado',
        reference: `MP-${pid}`,
        createdAt: new Date().toLocaleString('es-MX'),
      });
    }
  }

  saveDb();
  return { newlyCredited: true, record };
}

app.post('/webhooks/mercadopago', async (req, res) => {
  res.status(200).json({ received: true });
  try {
    const paymentId =
      req.body?.data?.id ||
      req.query?.['data.id'] ||
      (req.query?.topic === 'payment' ? req.query?.id : null);
    if (!paymentId || !MP_ACCESS_TOKEN) return;

    const payment = await fetchMercadoPagoPayment(String(paymentId));
    if (payment.status === 'approved') {
      creditPaymentToUser(payment);
    }
  } catch (err) {
    console.error('[MP Webhook Error]', err.message);
  }
});

app.get('/mercadopago/verify/:paymentId', async (req, res) => {
  try {
    const paymentId = String(req.params.paymentId || '').trim();
    if (!paymentId) return res.status(400).json({ approved: false, error: 'paymentId requerido' });

    const authUser = extractUserFromRequest(req);

    if (db.creditedPayments[paymentId]) {
      const rec = db.creditedPayments[paymentId];
      const targetUser =
        (rec.userId ? db.users.find((u) => u.id === rec.userId) : null) || authUser;
      return res.json({
        approved: true,
        newlyCredited: false,
        updatedBalance: targetUser ? Number((targetUser.balance || 0).toFixed(2)) : undefined,
        ...rec,
      });
    }

    const payment = await fetchMercadoPagoPayment(paymentId);
    if (payment.status === 'approved') {
      const { newlyCredited, record } = creditPaymentToUser(payment);
      const targetUser =
        (record.userId ? db.users.find((u) => u.id === record.userId) : null) || authUser;
      return res.json({
        approved: true,
        newlyCredited,
        updatedBalance: targetUser ? Number((targetUser.balance || 0).toFixed(2)) : undefined,
        ...record,
      });
    }

    return res.json({
      approved: false,
      paymentId: String(payment.id),
      status: payment.status,
      amount: Number(payment.transaction_amount || 0),
    });
  } catch (err) {
    return res.status(500).json({ approved: false, error: err.message });
  }
});

// ============================================================
// SPEI WITHDRAWALS (OPTION A: USER REQUESTS -> ADMIN PAYS SPEI)
// ============================================================
app.post('/withdrawals/spei', requireAuth, (req, res) => {
  const amount = Number(req.body?.amount || 0);
  const clabe = String(req.body?.clabeDestination || '').replace(/\D/g, '');
  const beneficiaryName = String(req.body?.beneficiaryName || req.user.name || '').trim();

  if (!Number.isFinite(amount) || amount < 10) {
    return res.status(400).json({ ok: false, error: 'El retiro mínimo es de $10.00 MXN.' });
  }
  if (clabe.length !== 18) {
    return res.status(400).json({ ok: false, error: 'La CLABE debe tener exactamente 18 dígitos.' });
  }
  if (beneficiaryName.length < 3) {
    return res.status(400).json({ ok: false, error: 'Ingresa el nombre del titular de la cuenta.' });
  }
  if ((req.user.balance || 0) < amount) {
    return res.status(400).json({ ok: false, error: 'Saldo insuficiente en tu cuenta.' });
  }

  req.user.balance = Number((req.user.balance - amount).toFixed(2));
  const wdrId = `WDR-${Date.now().toString().slice(-6)}`;
  const createdAt = new Date().toLocaleString('es-MX');

  const withdrawal = {
    id: wdrId,
    userId: req.user.id,
    userName: req.user.name,
    userEmail: req.user.email,
    beneficiaryName,
    clabe,
    amount: Number(amount.toFixed(2)),
    status: 'pendiente',
    adminNote: '',
    createdAt,
    updatedAt: createdAt,
  };

  db.withdrawals.unshift(withdrawal);
  db.transactions.unshift({
    id: `tx_${wdrId}`,
    userId: req.user.id,
    type: 'withdrawal',
    method: 'spei',
    description: `Retiro SPEI a CLABE ${clabe.slice(0, 4)}••••${clabe.slice(-4)}`,
    amount: -Number(amount.toFixed(2)),
    status: 'Procesando',
    reference: wdrId,
    createdAt,
  });

  saveDb();
  return res.json({
    ok: true,
    withdrawal,
    user: sanitizeUser(req.user),
  });
});

// ============================================================
// ADMIN PANEL ENDPOINTS (ONLY ROLE === 'admin')
// ============================================================
app.get('/admin/overview', requireAdmin, (_req, res) => {
  const pendingWithdrawals = db.withdrawals.filter((w) => w.status === 'pendiente');
  const paidWithdrawals = db.withdrawals.filter((w) => w.status === 'pagado');

  return res.json({
    summary: {
      totalUsers: db.users.length,
      pendingCount: pendingWithdrawals.length,
      pendingAmountMxn: Number(pendingWithdrawals.reduce((s, w) => s + w.amount, 0).toFixed(2)),
      paidCount: paidWithdrawals.length,
      paidAmountMxn: Number(paidWithdrawals.reduce((s, w) => s + w.amount, 0).toFixed(2)),
      verifiedDepositsCount: Object.keys(db.creditedPayments).length,
    },
    withdrawals: db.withdrawals,
    users: db.users.map(sanitizeUser),
  });
});

app.post('/admin/withdrawals/:id/approve', requireAdmin, (req, res) => {
  const wdr = db.withdrawals.find((w) => w.id === req.params.id);
  if (!wdr) return res.status(404).json({ error: 'Solicitud de retiro no encontrada.' });
  if (wdr.status !== 'pendiente') {
    return res.status(400).json({ error: `Esta solicitud ya está en estado "${wdr.status}".` });
  }

  wdr.status = 'pagado';
  wdr.adminNote = String(req.body?.note || 'Transferencia SPEI enviada por Admin').trim();
  wdr.updatedAt = new Date().toLocaleString('es-MX');

  const tx = db.transactions.find((t) => t.reference === wdr.id);
  if (tx) tx.status = 'Completado';

  saveDb();
  return res.json({ ok: true, withdrawal: wdr });
});

app.post('/admin/withdrawals/:id/reject', requireAdmin, (req, res) => {
  const wdr = db.withdrawals.find((w) => w.id === req.params.id);
  if (!wdr) return res.status(404).json({ error: 'Solicitud de retiro no encontrada.' });
  if (wdr.status !== 'pendiente') {
    return res.status(400).json({ error: `Esta solicitud ya está en estado "${wdr.status}".` });
  }

  wdr.status = 'rechazado';
  wdr.adminNote = String(req.body?.note || 'Rechazado y reembolsado al saldo').trim();
  wdr.updatedAt = new Date().toLocaleString('es-MX');

  const targetUser = db.users.find((u) => u.id === wdr.userId);
  if (targetUser) {
    targetUser.balance = Number(((targetUser.balance || 0) + wdr.amount).toFixed(2));
    db.transactions.unshift({
      id: `tx_ref_${Date.now()}`,
      userId: targetUser.id,
      type: 'deposit',
      method: 'spei',
      description: `Reembolso retiro rechazado (${wdr.id})`,
      amount: wdr.amount,
      status: 'Completado',
      reference: `REF-${wdr.id}`,
      createdAt: new Date().toLocaleString('es-MX'),
    });
  }

  saveDb();
  return res.json({ ok: true, withdrawal: wdr });
});

app.listen(PORT, () => {
  console.log(`PULSO API escuchando en puerto ${PORT} | Admin: admin@pulso.mx`);
});
