import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Plus, RotateCcw, ShieldCheck, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { casinoSounds } from '../../utils/casinoSounds';
import { cn, formatCurrency } from '../../utils/formatters';
import { BaccaratGame } from './games/BaccaratGame';
import { BalloonPopGame } from './games/BalloonPopGame';
import { BlackjackGame } from './games/BlackjackGame';
import { ChickenCrossGame } from './games/ChickenCrossGame';
import { CrashGame } from './games/CrashGame';
import { DiceGame } from './games/DiceGame';
import { MinesGame } from './games/MinesGame';
import { PlinkoGame } from './games/PlinkoGame';
import { PokerGame } from './games/PokerGame';
import { PulsoSlotsGame } from './games/PulsoSlotsGame';
import { RouletteGame } from './games/RouletteGame';
import { GameStageBackdrop } from './GameStageBackdrop';

export const SlotTheaterModal: React.FC = () => {
  const {
    activeCasinoGame,
    activeCasinoMode,
    setActiveCasinoMode,
    closeCasinoGame,
    balance,
    adjustWalletForCasino,
    openWalletModal,
    addToast,
  } = useApp();

  const [demoBalance, setDemoBalance] = useState<number>(1000);
  const [muted, setMuted] = useState<boolean>(() => casinoSounds.isMuted());

  useEffect(() => {
    if (activeCasinoGame) {
      setDemoBalance(1000);
    }
  }, [activeCasinoGame?.id]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    casinoSounds.setMuted(next);
  };

  if (!activeCasinoGame) return null;

  const isReal = activeCasinoMode === 'real';
  const currentBalance = isReal ? balance : demoBalance;

  const handleDebit = (amount: number, label: string): boolean => {
    if (amount <= 0) return false;
    if (isReal) {
      if (balance < amount) {
        addToast({
          type: 'warning',
          title: 'Saldo real insuficiente',
          message: `Tu saldo es ${formatCurrency(balance)}. Deposita por Mercado Pago o SPEI para jugar.`,
        });
        openWalletModal('deposit');
        return false;
      }
      adjustWalletForCasino(-amount, label, false);
      return true;
    }

    if (demoBalance < amount) {
      addToast({
        type: 'info',
        title: 'Créditos de práctica agotados',
        message: 'Presiona "Recargar Práctica" para obtener otros $1,000 virtuales.',
      });
      return false;
    }
    setDemoBalance((prev) => Number(Math.max(0, prev - amount).toFixed(2)));
    return true;
  };

  const handleCredit = (amount: number, label: string) => {
    if (amount <= 0) return;
    if (isReal) {
      adjustWalletForCasino(amount, label, true);
    } else {
      setDemoBalance((prev) => Number((prev + amount).toFixed(2)));
    }
  };

  const handleInsufficientBalance = () => {
    if (isReal) {
      addToast({
        type: 'warning',
        title: 'Saldo real insuficiente',
        message: 'Deposita desde $1.00 MXN por Mercado Pago o SPEI, o cambia a Práctica Gratis.',
      });
      openWalletModal('deposit');
    } else {
      addToast({
        type: 'info',
        title: 'Créditos de práctica insuficientes',
        message: 'Presiona el botón de recargar práctica arriba para continuar.',
      });
    }
  };

  const sharedProps = {
    availableBalance: currentBalance,
    mode: activeCasinoMode,
    onDebit: handleDebit,
    onCredit: handleCredit,
    onInsufficientBalance: handleInsufficientBalance,
  };

  const renderGameEngine = () => {
    switch (activeCasinoGame.engineType) {
      case 'blackjack':
        return <BlackjackGame {...sharedProps} />;
      case 'crash':
        return <CrashGame {...sharedProps} />;
      case 'mines':
        return <MinesGame {...sharedProps} />;
      case 'roulette':
        return <RouletteGame {...sharedProps} />;
      case 'dice':
        return <DiceGame {...sharedProps} />;
      case 'slots':
        return <PulsoSlotsGame {...sharedProps} />;
      case 'poker':
        return <PokerGame {...sharedProps} />;
      case 'chicken':
        return <ChickenCrossGame {...sharedProps} />;
      case 'baccarat':
        return <BaccaratGame {...sharedProps} />;
      case 'balloon':
        return <BalloonPopGame {...sharedProps} />;
      case 'plinko':
        return <PlinkoGame {...sharedProps} />;
      default:
        return <BlackjackGame {...sharedProps} />;
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[55] flex items-center justify-center p-1.5 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeCasinoGame}
          className="absolute inset-0 bg-black/85 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[1120px] max-h-[96dvh] flex flex-col rounded-2xl border border-white/[0.08] bg-[#0B0D12] shadow-2xl overflow-hidden"
        >
          {/* Compact Responsive Theater Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#11141A] px-3.5 sm:px-5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 text-lg">
                {activeCasinoGame.symbols[0]}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                    {activeCasinoGame.title}
                  </h2>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[#00E676]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00E676]">
                    <ShieldCheck className="h-3 w-3" /> RTP {activeCasinoGame.rtp}%
                  </span>
                </div>
                <p className="text-[11px] text-[#8C95A6] truncate">
                  PULSO Originals · Motor propio 100% interno
                </p>
              </div>
            </div>

            {/* Mode Switcher + Balance */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded-xl bg-[#0F1115] p-1 border border-[#262C38]">
                <button
                  type="button"
                  onClick={() => setActiveCasinoMode('real')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer',
                    isReal
                      ? 'bg-[#00E676] text-[#08120C]'
                      : 'text-[#8C95A6] hover:text-white'
                  )}
                >
                  Dinero Real
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCasinoMode('demo')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer',
                    !isReal
                      ? 'bg-[#FFB300] text-[#08120C]'
                      : 'text-[#8C95A6] hover:text-white'
                  )}
                >
                  Práctica Gratis
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#262C38] bg-[#0F1115] px-3 py-1.5">
                <Coins className={cn('h-3.5 w-3.5', isReal ? 'text-[#00E676]' : 'text-[#FFB300]')} />
                <span className="font-mono text-xs font-black text-white tabular-nums">
                  {formatCurrency(currentBalance)}
                </span>
                {isReal ? (
                  <button
                    type="button"
                    onClick={() => openWalletModal('deposit')}
                    className="ml-1 inline-flex items-center gap-0.5 rounded-md bg-[#00E676] px-1.5 py-0.5 text-[10px] font-black text-[#08120C] hover:bg-[#22F08C] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 stroke-[3]" /> Depositar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDemoBalance(1000)}
                    title="Recargar $1,000 de práctica"
                    className="ml-1 inline-flex items-center gap-0.5 rounded-md bg-[#232936] px-1.5 py-0.5 text-[10px] font-bold text-[#FFB300] hover:bg-[#2E3647] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> $1,000
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={toggleMute}
                title={muted ? 'Activar sonido' : 'Silenciar sonido'}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#272D38] bg-[#181B20] text-[#9BA3B4] hover:text-white cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4 text-[#FF4D5E]" /> : <Volume2 className="h-4 w-4 text-[#00E676]" />}
              </button>

              <button
                type="button"
                onClick={closeCasinoGame}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#272D38] bg-[#181B20] text-[#9BA3B4] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Auto-Fitted Responsive Game Viewport with Themed Backdrop */}
          <div className="relative flex-1 overflow-y-auto p-3 sm:p-5 no-scrollbar flex flex-col justify-center">
            <GameStageBackdrop engineType={activeCasinoGame.engineType} />

            <div className="relative z-10 w-full">
              {isReal && balance <= 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FFB300]/35 bg-[#FFB300]/10 px-4 py-2.5 text-xs text-[#FFE082] backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#FFB300] shrink-0" />
                    <span>
                      Tu saldo real está en <strong>$0.00 MXN</strong>. Deposita desde $1.00 MXN con Mercado Pago/SPEI o cambia arriba a <strong>Práctica Gratis</strong> para probar el juego.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openWalletModal('deposit')}
                    className="rounded-lg bg-[#00E676] px-3 py-1 text-[11px] font-black text-[#08120C] cursor-pointer"
                  >
                    Depositar Ahora
                  </button>
                </div>
              )}

              {renderGameEngine()}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
