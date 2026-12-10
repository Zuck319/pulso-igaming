import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Info,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { authService } from '../../services/authService';
import { paymentService } from '../../services/paymentService';
import { cn, formatCurrency } from '../../utils/formatters';

const PRESET_AMOUNTS = [1, 50, 100, 250, 500];

export const WalletModal: React.FC = () => {
  const {
    walletModalOpen,
    walletModalTab,
    closeWalletModal,
    balance,
    addTransactionAndAdjustBalance,
    addToast,
    currentUser,
    setAuthModalOpen,
    refreshUserSession,
  } = useApp();

  const [tab, setTab] = useState<'deposit' | 'withdraw'>(walletModalTab);
  const [method, setMethod] = useState<'mercadopago' | 'spei'>('mercadopago');
  const [amount, setAmount] = useState<number>(100);
  const [processing, setProcessing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [trackingKey, setTrackingKey] = useState('');
  const [withdrawClabe, setWithdrawClabe] = useState('');
  const [withdrawName, setWithdrawName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  React.useEffect(() => {
    setTab(walletModalTab);
    setStatusMessage(null);
  }, [walletModalTab, walletModalOpen]);

  const speiDetails = useMemo(() => paymentService.getSpeiOrderDetails('PULSO-MX'), []);
  const gatewayInfo = useMemo(() => paymentService.getGatewayConfigSummary(), []);

  if (!walletModalOpen) return null;

  const copyText = (text: string, key: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    addToast({ type: 'info', title: `${label} copiado`, message: text });
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleMercadoPagoCheckout = async (channel: 'mercadopago' | 'spei' = 'mercadopago') => {
    if (!currentUser) {
      addToast({
        type: 'warning',
        title: 'Cuenta requerida para depositar',
        message: 'Inicia sesión o regístrate antes de realizar un depósito.',
      });
      closeWalletModal();
      setAuthModalOpen(true);
      return;
    }
    if (amount < 1) {
      addToast({ type: 'warning', title: 'El monto mínimo es de $1.00 MXN' });
      return;
    }
    setProcessing(true);
    setStatusMessage(null);
    try {
      const res = await paymentService.createMercadoPagoPreference({ amount, channel });
      if (res.configured && res.initPointUrl) {
        window.location.href = res.initPointUrl;
        return;
      }
      setStatusMessage(res.message);
      addToast({
        type: 'info',
        title: 'Conecta el backend de pagos en Render',
        message: 'Saldo mantenido en $0.00 MXN hasta recibir confirmación real.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSpeiVerify = async () => {
    if (!trackingKey.trim()) {
      addToast({
        type: 'warning',
        title: 'Ingresa la Clave de Rastreo SPEI',
        message: 'Necesaria para validar el CEP con Banxico / STP.',
      });
      return;
    }
    setProcessing(true);
    setStatusMessage(null);
    try {
      const res = await paymentService.verifySpeiDeposit({
        amount,
        trackingKey: trackingKey.trim(),
      });
      if (res.verified && res.transaction) {
        addTransactionAndAdjustBalance(res.transaction);
        addToast({ type: 'success', title: 'Depósito SPEI acreditado' });
        closeWalletModal();
      } else {
        setStatusMessage(res.message);
        addToast({
          type: 'info',
          title: 'Endpoint SPEI preparado',
          message: 'Conecta el webhook STP / Mercado Pago para acreditar pagos reales.',
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!currentUser) {
      addToast({
        type: 'info',
        title: 'Inicia sesión para retirar',
        message: 'Necesitas una cuenta registrada para solicitar un retiro SPEI.',
      });
      closeWalletModal();
      setAuthModalOpen(true);
      return;
    }
    if (balance <= 0) {
      addToast({ type: 'warning', title: 'Tu saldo disponible es $0.00 MXN' });
      return;
    }
    if (amount < 10 || amount > balance) {
      addToast({ type: 'warning', title: 'El retiro mínimo es $10 MXN y no puede superar tu saldo' });
      return;
    }
    if (withdrawClabe.replace(/\D/g, '').length !== 18) {
      addToast({ type: 'warning', title: 'Ingresa una CLABE válida de 18 dígitos' });
      return;
    }
    if ((withdrawName.trim() || currentUser.name).length < 3) {
      addToast({ type: 'warning', title: 'Ingresa el nombre del titular de la cuenta' });
      return;
    }
    setProcessing(true);
    setStatusMessage(null);
    try {
      const res = await authService.requestSpeiWithdrawal({
        amount,
        clabeDestination: withdrawClabe.trim(),
        beneficiaryName: withdrawName.trim() || currentUser.name,
      });
      if (res.ok) {
        await refreshUserSession();
        addToast({
          type: 'success',
          title: 'Solicitud de retiro SPEI enviada',
          message: `Tu retiro de ${formatCurrency(amount)} está en revisión para transferencia SPEI.`,
        });
        setWithdrawClabe('');
        closeWalletModal();
      } else {
        setStatusMessage(res.error || 'No se pudo procesar el retiro.');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeWalletModal}
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl border border-[#2B313F] bg-[#14171D] shadow-2xl"
        >
          {/* Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#242934] bg-[#14171D]/95 backdrop-blur-md px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">Cartera Real MXN</h2>
              <p className="text-xs text-[#8C95A6]">
                Saldo real disponible:{' '}
                <span className="font-mono font-bold text-[#00E676]">{formatCurrency(balance)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={closeWalletModal}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272D38] bg-[#181B20] text-[#9BA3B4] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Deposit / Withdraw Switcher */}
            <div className="grid grid-cols-2 rounded-2xl bg-[#0F1115] p-1 border border-[#242934]">
              <button
                type="button"
                onClick={() => setTab('deposit')}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
                  tab === 'deposit'
                    ? 'bg-[#00E676] text-[#08120C] shadow-[0_0_16px_rgba(0,230,118,0.25)]'
                    : 'text-[#8C95A6] hover:text-white'
                )}
              >
                <ArrowDownLeft className="h-4 w-4" />
                Depositar
              </button>
              <button
                type="button"
                onClick={() => setTab('withdraw')}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-extrabold transition-all cursor-pointer',
                  tab === 'withdraw'
                    ? 'bg-[#1F242E] text-white border border-[#303848]'
                    : 'text-[#8C95A6] hover:text-white'
                )}
              >
                <ArrowUpRight className="h-4 w-4" />
                Retirar por SPEI
              </button>
            </div>

            {tab === 'deposit' ? (
              <div className="space-y-4">
                {/* 2 Primary Methods Requested: Mercado Pago & SPEI */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMethod('mercadopago');
                      setStatusMessage(null);
                    }}
                    className={cn(
                      'flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                      method === 'mercadopago'
                        ? 'border-[#00B1EA] bg-[#00B1EA]/12 text-white shadow-[0_0_20px_rgba(0,177,234,0.18)]'
                        : 'border-[#252B36] bg-[#181B20] text-[#9BA3B4] hover:border-[#374051]'
                    )}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <CreditCard
                        className={cn(
                          'h-5 w-5',
                          method === 'mercadopago' ? 'text-[#00B1EA]' : 'text-[#7D8597]'
                        )}
                      />
                      <span className="rounded bg-[#00B1EA]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#38BDF8]">
                        CHECKOUT PRO
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-white">Mercado Pago</span>
                    <span className="text-[11px] text-[#8C95A6] mt-0.5">
                      Tarjetas, Saldo MP, OXXO y SPEI
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMethod('spei');
                      setStatusMessage(null);
                    }}
                    className={cn(
                      'flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                      method === 'spei'
                        ? 'border-[#00E676] bg-[#00E676]/10 text-white shadow-[0_0_20px_rgba(0,230,118,0.15)]'
                        : 'border-[#252B36] bg-[#181B20] text-[#9BA3B4] hover:border-[#374051]'
                    )}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <Building2
                        className={cn(
                          'h-5 w-5',
                          method === 'spei' ? 'text-[#00E676]' : 'text-[#7D8597]'
                        )}
                      />
                      <span className="rounded bg-[#00E676]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#00E676]">
                        0% COMISIÓN
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-white">Transferencia SPEI</span>
                    <span className="text-[11px] text-[#8C95A6] mt-0.5">
                      CLABE directa 24/7 (México)
                    </span>
                  </button>
                </div>

                {/* Amount Input & Presets */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#9BA3B4]">Monto a Depositar (MXN)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-base font-bold text-[#7D8597]">
                      $
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={amount || ''}
                      onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-2xl border border-[#2A313E] bg-[#0F1115] pl-8 pr-16 py-3 font-mono text-lg font-extrabold text-white focus:border-[#00E676] focus:outline-none tabular-nums"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6E7687]">
                      MXN
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(preset)}
                        className={cn(
                          'rounded-xl border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer',
                          amount === preset
                            ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                            : 'border-[#262C38] bg-[#181B20] text-[#9BA3B4] hover:text-white'
                        )}
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* MERCADO PAGO PANEL */}
                {method === 'mercadopago' && (
                  <div className="rounded-2xl border border-[#00B1EA]/30 bg-[#181B20] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-white">
                        Mercado Pago Checkout Pro (México)
                      </span>
                      <span className="rounded-md bg-[#00B1EA]/15 px-2 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                        {gatewayInfo.backendConnected ? 'Conectado' : 'API Lista'}
                      </span>
                    </div>

                    <p className="text-xs text-[#9BA3B4] leading-relaxed">
                      Al pagar serás redirigido de forma segura a <strong>Mercado Pago</strong> para completar tu depósito con tarjeta Visa/Mastercard, saldo Mercado Pago, SPEI u OXXO, con acreditación automática al instante.
                    </p>

                    <div className="rounded-xl bg-[#0F1115] border border-[#242B37] p-3 text-[11px] font-mono text-[#7D8597] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0">Preference API:</span>
                        <span className="text-[#CBD3E1] truncate">{gatewayInfo.mpPreferenceEndpoint}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0">Webhook IPN:</span>
                        <span className="text-[#CBD3E1] truncate">{gatewayInfo.mpWebhookEndpoint}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => void handleMercadoPagoCheckout('mercadopago')}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#00B1EA] py-3.5 text-sm font-black text-white shadow-[0_8px_24px_rgba(0,177,234,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {processing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Conectando con Mercado Pago...
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-4 w-4" />
                          Pagar {formatCurrency(amount)} con Mercado Pago
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* SPEI PANEL */}
                {method === 'spei' && (
                  <div className="rounded-2xl border border-[#262C38] bg-[#181B20] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-white">
                        Transferencia SPEI Automática (México)
                      </span>
                      <span className="rounded-md bg-[#00E676]/15 px-2 py-0.5 text-[10px] font-bold text-[#00E676]">
                        {gatewayInfo.backendConnected ? 'SPEI Activo' : 'Listo'}
                      </span>
                    </div>

                    <p className="text-xs text-[#9BA3B4] leading-relaxed">
                      Genera tu orden de <strong>Transferencia SPEI</strong> desde la pasarela de Mercado Pago para acreditar automáticamente desde BBVA, Nu, Santander, Banamex o cualquier banco mexicano.
                    </p>

                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => void handleMercadoPagoCheckout('spei')}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.28)] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {processing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generando orden SPEI...
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-4 w-4" />
                          Depositar {formatCurrency(amount)} por SPEI Automático
                        </>
                      )}
                    </button>

                    {gatewayInfo.speiConfigured && (
                      <div className="pt-3 border-t border-[#242B37] space-y-2.5">
                        <div className="rounded-xl border border-[#2B3342] bg-[#0F1115] p-3 flex items-center justify-between gap-2">
                          <div>
                            <span className="block text-[10px] uppercase tracking-wider text-[#7D8597]">
                              CLABE Directa (18 dígitos)
                            </span>
                            <span className="font-mono text-sm font-extrabold text-[#00E676] tracking-wider">
                              {speiDetails.clabe}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyText(speiDetails.clabe, 'clabe', 'CLABE SPEI')}
                            className="flex items-center gap-1.5 rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 px-3 py-2 text-xs font-bold text-[#00E676] hover:bg-[#00E676]/25 transition-colors cursor-pointer shrink-0"
                          >
                            {copiedKey === 'clabe' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedKey === 'clabe' ? 'Copiada' : 'Copiar'}
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={trackingKey}
                            onChange={(e) => setTrackingKey(e.target.value)}
                            placeholder="Clave de Rastreo SPEI (CEP)..."
                            className="flex-1 rounded-xl border border-[#2A313E] bg-[#0F1115] px-3 py-2 font-mono text-xs text-white placeholder-[#565E70] focus:border-[#00E676] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={processing}
                            onClick={handleSpeiVerify}
                            className="rounded-xl border border-[#00E676]/40 bg-[#00E676]/15 px-3 py-2 text-xs font-bold text-[#00E676] hover:bg-[#00E676]/25 cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {statusMessage && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#FFB300]/35 bg-[#FFB300]/10 p-3.5 text-xs text-[#FFE082]">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#FFB300]" />
                    <p className="leading-relaxed">{statusMessage}</p>
                  </div>
                )}
              </div>
            ) : (
              /* WITHDRAWAL TAB (SPEI) */
              <div className="space-y-4">
                {!currentUser && (
                  <div className="rounded-xl border border-white/[0.08] bg-[#0A0C10] p-3.5 flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#9CA3AF]">Inicia sesión para solicitar retiros a tu CLABE.</span>
                    <button
                      type="button"
                      onClick={() => {
                        closeWalletModal();
                        setAuthModalOpen(true);
                      }}
                      className="shrink-0 rounded-lg bg-[#10B981] px-3 py-1.5 font-semibold text-[#06130E] cursor-pointer"
                    >
                      Entrar
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#9BA3B4]">
                    Nombre del Titular de la Cuenta
                  </label>
                  <input
                    type="text"
                    value={withdrawName}
                    onChange={(e) => setWithdrawName(e.target.value)}
                    placeholder={currentUser?.name || 'Nombre completo del beneficiario'}
                    className="w-full rounded-2xl border border-[#2A313E] bg-[#0F1115] px-4 py-3 text-sm text-white placeholder-[#565E70] focus:border-[#00E676] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#9BA3B4]">
                    CLABE Interbancaria Destino (18 dígitos)
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={withdrawClabe}
                    onChange={(e) => setWithdrawClabe(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ingresa los 18 dígitos de tu cuenta bancaria"
                    className="w-full rounded-2xl border border-[#2A313E] bg-[#0F1115] px-4 py-3 font-mono text-sm text-white placeholder-[#565E70] focus:border-[#00E676] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#9BA3B4]">Monto a Retirar (Mín. $10 MXN)</label>
                    <span className="text-[11px] font-mono text-[#7D8597]">
                      Disponible: {formatCurrency(balance)}
                    </span>
                  </div>
                  <input
                    type="number"
                    min={10}
                    max={balance}
                    value={amount || ''}
                    onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-2xl border border-[#2A313E] bg-[#0F1115] px-4 py-3 font-mono text-lg font-extrabold text-white focus:border-[#00E676] focus:outline-none tabular-nums"
                  />
                </div>

                {statusMessage && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <p>{statusMessage}</p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={processing || balance <= 0}
                  onClick={() => void handleWithdraw()}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-black text-[#08120C] hover:bg-[#E5E7EB] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {balance <= 0
                    ? 'Sin saldo disponible ($0.00 MXN)'
                    : `Solicitar Retiro ${formatCurrency(amount)} por SPEI`}
                </button>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#7D8597] pt-1">
              <ShieldCheck className="h-4 w-4 text-[#00E676]" />
              <span>Arquitectura lista para Mercado Pago Checkout Pro & SPEI México</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
