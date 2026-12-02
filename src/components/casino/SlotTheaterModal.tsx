import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  Gamepad2,
  Lock,
  Plus,
  Server,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { slotsService, type GameSession } from '../../services/slotsService';
import { cn, formatCurrency } from '../../utils/formatters';

export const SlotTheaterModal: React.FC = () => {
  const {
    activeCasinoGame,
    activeCasinoMode,
    setActiveCasinoMode,
    closeCasinoGame,
    balance,
    openWalletModal,
  } = useApp();

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [session, setSession] = useState<GameSession | null>(null);

  useEffect(() => {
    if (!activeCasinoGame) return;
    setIframeLoaded(false);
    let mounted = true;
    slotsService
      .launchGameSession(activeCasinoGame, activeCasinoMode, balance)
      .then((sess) => {
        if (mounted) setSession(sess);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeCasinoGame, activeCasinoMode, balance]);

  if (!activeCasinoGame) return null;

  const isReal = activeCasinoMode === 'real';
  const hasOfficialDemo = Boolean(activeCasinoGame.demoLaunchUrl);
  const rgsSpec = slotsService.getRgsEndpointsSpec();
  const activeIframeUrl = isReal ? session?.launchUrl : activeCasinoGame.demoLaunchUrl;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeCasinoGame}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="relative z-10 flex flex-col w-full max-w-6xl h-[92vh] overflow-hidden rounded-3xl border border-[#2C3240] bg-[#12151B] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        >
          {/* Theater Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242A36] bg-[#161920] px-4 py-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {activeCasinoGame.coverImage ? (
                <img
                  src={activeCasinoGame.coverImage}
                  alt={activeCasinoGame.title}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover border border-white/10"
                />
              ) : (
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-2xl shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${activeCasinoGame.gradient[0]}, ${activeCasinoGame.gradient[2]})`,
                  }}
                >
                  {activeCasinoGame.symbols[0]}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                    {activeCasinoGame.title}
                  </h2>
                  <span className="hidden sm:inline-block rounded-md bg-[#232833] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#00E676]">
                    RTP {activeCasinoGame.rtp}%
                  </span>
                </div>
                <p className="text-[11px] text-[#8C95A6] flex items-center gap-1.5">
                  <span className="font-semibold text-[#CBD3E1]">{activeCasinoGame.provider}</span>
                  <span>·</span>
                  <ShieldCheck className="h-3 w-3 text-[#00E676]" />
                  <span>{isReal ? 'Sesión RGS Dinero Real' : 'Servidor Oficial HTML5'}</span>
                </p>
              </div>
            </div>

            {/* Demo vs Real Money Switcher */}
            <div className="flex items-center rounded-xl bg-[#0F1115] p-1 border border-[#262C38]">
              <button
                type="button"
                onClick={() => setActiveCasinoMode('demo')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer',
                  !isReal ? 'bg-[#00E676] text-[#08120C]' : 'text-[#8C95A6] hover:text-white'
                )}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                Modo Demo Oficial
              </button>
              <button
                type="button"
                onClick={() => setActiveCasinoMode('real')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer',
                  isReal ? 'bg-[#FFB300] text-[#08120C]' : 'text-[#8C95A6] hover:text-white'
                )}
              >
                Dinero Real
              </button>
            </div>

            {/* Visible Real Balance Bar ($0.00 MXN default) + Deposit CTA */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-[#2A313E] bg-[#0F1115] pl-3 pr-1.5 py-1">
                <Wallet className="h-4 w-4 text-[#00E676]" />
                <div className="leading-tight">
                  <span className="block text-[9px] uppercase font-bold text-[#7D8597]">
                    Saldo Real MXN
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-extrabold text-white tabular-nums">
                    {formatCurrency(balance)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openWalletModal('deposit')}
                  className="ml-1 inline-flex items-center gap-1 rounded-lg bg-[#00E676] px-2.5 py-1.5 text-[11px] font-extrabold text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
                >
                  <Plus className="h-3 w-3 stroke-[3]" />
                  Depositar
                </button>
              </div>

              {activeIframeUrl && (
                <a
                  href={activeIframeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[#272D38] bg-[#181B20] text-[#9BA3B4] hover:text-[#00E676] hover:border-[#00E676]/40 transition-colors"
                  title="Abrir juego en ventana nueva"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}

              <button
                type="button"
                onClick={closeCasinoGame}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#272D38] bg-[#181B20] text-[#9BA3B4] hover:text-white hover:border-[#3A4354] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* STAGE */}
          {activeIframeUrl ? (
            <div className="relative flex-1 bg-black w-full h-full">
              {!iframeLoaded && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0D1016] gap-3 p-6 text-center">
                  <div className="h-10 w-10 rounded-full border-3 border-[#00E676] border-t-transparent animate-spin" />
                  <div>
                    <p className="font-display text-sm font-extrabold text-white">
                      Conectando con el servidor oficial de {activeCasinoGame.provider}...
                    </p>
                    <p className="text-xs text-[#8C95A6] mt-1">
                      {activeCasinoGame.title} · Español (MXN)
                    </p>
                  </div>
                </div>
              )}
              <iframe
                key={activeIframeUrl}
                src={activeIframeUrl}
                title={activeCasinoGame.title}
                onLoad={() => setIframeLoaded(true)}
                allow="autoplay; fullscreen; encrypted-media"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            /* REAL MONEY GATEWAY SCREEN WHEN BALANCE IS $0.00 MXN OR LIVE TABLE NEEDS LICENSED RGS */
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-[#131720] to-[#0D1016] overflow-y-auto">
              <div className="max-w-lg w-full rounded-3xl border border-[#283040] bg-[#161A23] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFB300]/15 border border-[#FFB300]/35 text-[#FFB300]">
                  <Lock className="h-7 w-7" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-extrabold text-white">
                    {isReal
                      ? `Modo Dinero Real · Saldo ${formatCurrency(balance)}`
                      : `${activeCasinoGame.title} (${activeCasinoGame.provider})`}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#9BA3B4] leading-relaxed">
                    {isReal
                      ? session?.message ||
                        'Para iniciar una sesión oficial por Dinero Real necesitas saldo disponible en tu cartera y conectar tus llaves de agregador RGS.'
                      : 'Las mesas de Casino En Vivo con crupier real (Evolution) requieren sesión autenticada RGS con saldo real.'}
                  </p>
                </div>

                {/* Seamless Wallet / RGS Endpoints Ready */}
                <div className="rounded-2xl border border-[#252C3A] bg-[#0F1115] p-3.5 text-left space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#00E676]">
                    <Server className="h-3.5 w-3.5" />
                    APIs Seamless Wallet / RGS Preparadas ({activeCasinoGame.provider})
                  </div>
                  <div className="font-mono text-[10px] text-[#8C95A6] space-y-0.5">
                    <p>POST {rgsSpec.launchRealUrl}</p>
                    <p>POST {rgsSpec.seamlessBalance} · {rgsSpec.seamlessBet} · {rgsSpec.seamlessWin}</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openWalletModal('deposit')}
                    className="flex-1 rounded-xl bg-[#00E676] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
                  >
                    Depositar (Mercado Pago / SPEI)
                  </button>
                  {hasOfficialDemo && (
                    <button
                      type="button"
                      onClick={() => setActiveCasinoMode('demo')}
                      className="flex-1 rounded-xl border border-white/15 bg-white/5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Jugar Demo Oficial Gratis
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
