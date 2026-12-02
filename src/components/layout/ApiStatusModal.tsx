import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Coins,
  KeyRound,
  Radio,
  RefreshCw,
  Tv,
  Wifi,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { oddsService } from '../../services/oddsService';
import { cn, formatCurrency } from '../../utils/formatters';

export const ApiStatusModal: React.FC = () => {
  const { apiModalOpen, setApiModalOpen, apiStatus, syncAllApis, saveTheOddsApiKey } = useApp();
  const [oddsKeyInput, setOddsKeyInput] = useState(() => oddsService.getTheOddsApiKey());
  const [savingKey, setSavingKey] = useState(false);

  if (!apiModalOpen) return null;

  const handleSaveKey = async () => {
    setSavingKey(true);
    try {
      await saveTheOddsApiKey(oddsKeyInput);
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setApiModalOpen(false)}
          className="absolute inset-0 bg-black/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative z-10 w-full max-w-lg rounded-3xl border border-[#2B313F] bg-[#14171D] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#242934] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00E676]/15 text-[#00E676]">
                <Wifi className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-white">
                  Conexiones API En Vivo
                </h2>
                <p className="text-[11px] text-[#8C95A6]">
                  Última sincronización: {apiStatus.lastSyncedAt || 'Conectando...'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApiModalOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#181B20] border border-[#262C38] text-[#9BA3B4] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 space-y-3.5">
            {/* ESPN Public Sports API */}
            <div className="rounded-2xl border border-[#252B37] bg-[#181B20] p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Radio className="h-5 w-5 text-[#00E676] mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">ESPN Public Sports API</span>
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px] font-extrabold',
                        apiStatus.espnConnected
                          ? 'bg-[#00E676]/15 text-[#00E676]'
                          : 'bg-[#FFB300]/15 text-[#FFB300]'
                      )}
                    >
                      {apiStatus.espnConnected ? 'CONECTADA' : 'CONECTANDO'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8C95A6] mt-0.5">
                    35+ ligas y copas reales: Basquetbol (NBA + NCAA en vivo), Liga MX, DFB-Pokal, Saudi Pro League, Copa del Rey, Champions, Premier, LaLiga, NFL, MLB, UFC (cartelera completa) y Tenis ATP/WTA + Tablas de Posiciones en Vivo.
                  </p>
                  <p className="text-[11px] font-mono text-[#CBD3E1] mt-1">
                    <span className="text-[#FF4D5E] font-bold">{apiStatus.espnLiveCount} En Vivo</span> ·{' '}
                    <span className="text-[#00E676] font-bold">{apiStatus.espnUpcomingCount} Próximos</span>
                    {apiStatus.espnLatencyMs ? ` · ${apiStatus.espnLatencyMs} ms` : ''}
                  </p>
                </div>
              </div>
              <CheckCircle2
                className={cn(
                  'h-5 w-5 shrink-0',
                  apiStatus.espnConnected ? 'text-[#00E676]' : 'text-[#565E70]'
                )}
              />
            </div>

            {/* PULSO Originals In-House Casino Engine */}
            <div className="rounded-2xl border border-[#252B37] bg-[#181B20] p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Tv className="h-5 w-5 text-[#FFB300] mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">PULSO Originals · Casino Propio</span>
                    <span className="rounded-md bg-[#00E676]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00E676]">
                      100% INTERNO
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8C95A6] mt-0.5">
                    Blackjack 21 Pro, Pulso Crash, Minas 5×5, Ruleta Europea, Dados Over/Under y Pulso 777 Neon. Cero APIs externas de slots; RNG criptográfico nativo conectado directo a tu saldo MXN.
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-[#00E676] shrink-0" />
            </div>

            {/* Mercado Pago + SPEI Real-Money Gateway + CoinGecko FX */}
            <div className="rounded-2xl border border-[#252B37] bg-[#181B20] p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Coins className="h-5 w-5 text-[#009EE3] mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Mercado Pago · SPEI · CoinGecko FX</span>
                    <span className="rounded-md bg-[#FFB300]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFB300]">
                      SALDO $0.00
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8C95A6] mt-0.5">
                    Endpoints listos para Checkout Pro (`/mercadopago/preference` + webhook IPN) y Transferencia SPEI CLABE (`/spei/verify`). Sin saldo demo falso.
                  </p>
                  <p className="text-[11px] font-mono text-[#00E676] mt-1">
                    FX Real: 1 USDT = ${apiStatus.usdtMxnRate.toFixed(2)} MXN · 1 BTC ={' '}
                    {formatCurrency(apiStatus.btcMxnRate)}
                  </p>
                </div>
              </div>
              <CheckCircle2
                className={cn(
                  'h-5 w-5 shrink-0',
                  apiStatus.coingeckoConnected ? 'text-[#00E676]' : 'text-[#565E70]'
                )}
              />
            </div>

            {/* HLS.js Streaming Engine */}
            <div className="rounded-2xl border border-[#252B37] bg-[#181B20] p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Tv className="h-5 w-5 text-sky-400 mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Motor HLS.js (.m3u8 Real)</span>
                    <span className="rounded-md bg-[#00E676]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00E676]">
                      ACTIVO
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8C95A6] mt-0.5">
                    Reproducción real de video adaptativo HLS (Mux Stream precargado + soporte URL propia).
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-[#00E676] shrink-0" />
            </div>

            {/* Optional: The Odds API v4 Key */}
            <div className="rounded-2xl border border-[#252B37] bg-[#181B20] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#FFB300]" />
                  <span className="text-xs font-extrabold text-white">
                    The Odds API v4 (Opcional · Cuotas Casas Vegas)
                  </span>
                </div>
                {apiStatus.theOddsApiConnected && (
                  <span className="rounded-md bg-[#00E676]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00E676]">
                    +{apiStatus.theOddsApiEventsCount} cuotas
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={oddsKeyInput}
                  onChange={(e) => setOddsKeyInput(e.target.value)}
                  placeholder="Pega tu API key gratis de the-odds-api.com..."
                  className="flex-1 rounded-xl border border-[#2A313E] bg-[#0F1115] px-3 py-2 text-xs text-white placeholder-[#565E70] focus:border-[#00E676] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingKey}
                  onClick={handleSaveKey}
                  className="rounded-xl bg-[#232936] hover:bg-[#2E3647] px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {savingKey ? '...' : 'Guardar'}
                </button>
              </div>
            </div>

            {/* Manual Force Sync CTA */}
            <button
              type="button"
              disabled={apiStatus.isSyncing}
              onClick={() => void syncAllApis()}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#00E676] py-3 text-xs font-extrabold text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={cn('h-4 w-4', apiStatus.isSyncing && 'animate-spin')} />
              {apiStatus.isSyncing ? 'Sincronizando APIs Reales...' : 'Sincronizar Todas las APIs Ahora'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
