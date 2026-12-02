import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  ReceiptText,
  Sparkles,
  Ticket,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn, formatCurrency, formatOdds } from '../../utils/formatters';

const QUICK_STAKES = [50, 100, 250, 500];

const BetSlipContent: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const {
    betSlip,
    removeSelection,
    clearBetSlip,
    placeBet,
    bets,
    cashOutBet,
    balance,
    oddsFormat,
  } = useApp();

  const [panelTab, setPanelTab] = useState<'slip' | 'active'>('slip');
  const [betMode, setBetMode] = useState<'single' | 'parlay'>('single');
  const [parlayStake, setParlayStake] = useState<number>(200);
  const [singleStakes, setSingleStakes] = useState<Record<string, number>>({});
  const [confirmCashOutId, setConfirmCashOutId] = useState<string | null>(null);

  const openBets = useMemo(() => bets.filter((b) => b.status === 'open'), [bets]);

  // Auto-switch to parlay if 2+ selections added, or back to single if <= 1
  useEffect(() => {
    if (betSlip.length >= 2) {
      setBetMode('parlay');
    } else {
      setBetMode('single');
    }
    // Seed default stake for newly added single selections
    setSingleStakes((prev) => {
      const next = { ...prev };
      betSlip.forEach((sel) => {
        if (next[sel.id] === undefined) next[sel.id] = 100;
      });
      return next;
    });
  }, [betSlip.length]);

  const rawParlayOdds = useMemo(
    () => betSlip.reduce((acc, s) => acc * s.odds, 1),
    [betSlip]
  );

  const parlayBoostPct = betSlip.length >= 4 ? 10 : betSlip.length === 3 ? 5 : 0;
  const boostedParlayOdds = Number((rawParlayOdds * (1 + parlayBoostPct / 100)).toFixed(2));

  const totalStake = useMemo(() => {
    if (betSlip.length === 0) return 0;
    if (betMode === 'parlay') return parlayStake;
    return betSlip.reduce((sum, s) => sum + Number(singleStakes[s.id] || 0), 0);
  }, [betMode, betSlip, parlayStake, singleStakes]);

  const potentialPayout = useMemo(() => {
    if (betSlip.length === 0) return 0;
    if (betMode === 'parlay') return Number((parlayStake * boostedParlayOdds).toFixed(2));
    return Number(
      betSlip
        .reduce((sum, s) => sum + Number(singleStakes[s.id] || 0) * s.odds, 0)
        .toFixed(2)
    );
  }, [betMode, betSlip, parlayStake, boostedParlayOdds, singleStakes]);

  const handleConfirm = () => {
    placeBet({ mode: betMode, parlayStake, singleStakes });
  };

  return (
    <div className="flex flex-col h-full bg-[#14171D] border-l border-[#222732]">
      {/* Header Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-[#222732] px-3.5 py-3">
        <div className="flex flex-1 rounded-xl bg-[#0F1115] p-1 border border-[#242934]">
          <button
            type="button"
            onClick={() => setPanelTab('slip')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer',
              panelTab === 'slip'
                ? 'bg-[#00E676] text-[#08120C]'
                : 'text-[#8C95A6] hover:text-white'
            )}
          >
            <Ticket className="h-3.5 w-3.5" />
            Boleto
            {betSlip.length > 0 && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.2 text-[10px] font-mono font-extrabold',
                  panelTab === 'slip' ? 'bg-[#08120C]/20 text-[#08120C]' : 'bg-[#00E676]/20 text-[#00E676]'
                )}
              >
                {betSlip.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPanelTab('active')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer',
              panelTab === 'active'
                ? 'bg-[#1F242E] text-white'
                : 'text-[#8C95A6] hover:text-white'
            )}
          >
            <Zap className="h-3.5 w-3.5 text-[#FFB300]" />
            Activas
            {openBets.length > 0 && (
              <span className="rounded-full bg-[#FFB300]/20 px-1.5 py-0.2 text-[10px] font-mono font-extrabold text-[#FFB300]">
                {openBets.length}
              </span>
            )}
          </button>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D222B] text-[#9BA3B4] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* BODY */}
      {panelTab === 'slip' ? (
        <>
          {/* Mode Switcher (Sencilla / Parlay) */}
          {betSlip.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2">
              <div className="inline-flex rounded-lg bg-[#0F1115] p-0.5 border border-[#242934]">
                <button
                  type="button"
                  onClick={() => setBetMode('single')}
                  className={cn(
                    'rounded-md px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer',
                    betMode === 'single' ? 'bg-[#232833] text-white' : 'text-[#7D8597] hover:text-white'
                  )}
                >
                  Sencillas ({betSlip.length})
                </button>
                <button
                  type="button"
                  disabled={betSlip.length < 2}
                  onClick={() => setBetMode('parlay')}
                  className={cn(
                    'rounded-md px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                    betMode === 'parlay' ? 'bg-[#00E676]/20 text-[#00E676]' : 'text-[#7D8597] hover:text-white'
                  )}
                >
                  Parlay {betSlip.length >= 2 ? `(${betSlip.length}x)` : ''}
                </button>
              </div>

              <button
                type="button"
                onClick={clearBetSlip}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7D8597] hover:text-[#FF4D5E] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Limpiar
              </button>
            </div>
          )}

          {/* Selections List */}
          <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-2.5 no-scrollbar">
            {betSlip.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1A1F28] border border-[#272E3B] mb-3">
                  <Ticket className="h-7 w-7 text-[#565E70]" />
                </div>
                <p className="text-sm font-bold text-white">Tu boleto está vacío</p>
                <p className="mt-1 text-xs text-[#7D8597] leading-relaxed">
                  Haz clic en cualquier cuota de Deportes o Carreras de Caballos para armar apuestas Sencillas o Parlays con Boost.
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {betSlip.map((sel) => {
                  const oddsDiff = sel.odds - sel.initialOdds;
                  return (
                    <motion.div
                      key={sel.id}
                      layout
                      initial={{ opacity: 0, x: 24, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -24, scale: 0.94 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="rounded-2xl border border-[#262C38] bg-[#181B20] p-3 relative"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {sel.isLive && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot shrink-0" />
                            )}
                            <span className="text-xs font-extrabold text-white truncate">
                              {sel.selectionLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9BA3B4] mt-0.5 truncate">{sel.marketName}</p>
                          <p className="text-[10px] text-[#6E7687] truncate">{sel.eventName}</p>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => removeSelection(sel.id)}
                            className="text-[#6E7687] hover:text-[#FF4D5E] transition-colors cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <div className="flex items-center gap-1">
                            {oddsDiff > 0.005 && (
                              <ArrowUpRight className="h-3.5 w-3.5 text-[#00E676]" />
                            )}
                            {oddsDiff < -0.005 && (
                              <ArrowDownRight className="h-3.5 w-3.5 text-[#FF4D5E]" />
                            )}
                            <span className="rounded-lg bg-[#00E676]/12 border border-[#00E676]/25 px-2 py-0.5 font-mono text-xs font-extrabold text-[#00E676] tabular-nums">
                              {formatOdds(sel.odds, oddsFormat)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Individual Stake Input when in Singles Mode */}
                      {betMode === 'single' && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#232833] flex items-center justify-between gap-2">
                          <div className="relative flex-1">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#7D8597]">
                              $
                            </span>
                            <input
                              type="number"
                              min={10}
                              value={singleStakes[sel.id] ?? ''}
                              onChange={(e) =>
                                setSingleStakes((prev) => ({
                                  ...prev,
                                  [sel.id]: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              className="w-full rounded-lg border border-[#2B313F] bg-[#0F1115] pl-6 pr-2 py-1.5 font-mono text-xs font-bold text-white focus:border-[#00E676] focus:outline-none tabular-nums"
                            />
                          </div>
                          <div className="text-right leading-tight">
                            <span className="block text-[9px] text-[#7D8597]">Paga</span>
                            <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
                              {formatCurrency((singleStakes[sel.id] || 0) * sel.odds)}
                            </span>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>

          {/* Footer Checkout Area */}
          {betSlip.length > 0 && (
            <div className="border-t border-[#242934] bg-[#12151B] p-3.5 space-y-3">
              {/* Parlay Boost Banner */}
              {betMode === 'parlay' && (
                <div className="rounded-xl border border-[#FFB300]/25 bg-[#FFB300]/8 px-3 py-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FFB300]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {parlayBoostPct > 0
                      ? `Parlay Boost +${parlayBoostPct}% aplicado`
                      : 'Agrega 1 selección más para +5% Boost'}
                  </div>
                  <span className="font-mono text-xs font-black text-white">
                    {formatOdds(boostedParlayOdds, oddsFormat)}x
                  </span>
                </div>
              )}

              {/* Parlay Stake Input + Quick Chips */}
              {betMode === 'parlay' && (
                <div className="space-y-2">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#7D8597]">
                      $
                    </span>
                    <input
                      type="number"
                      min={10}
                      value={parlayStake || ''}
                      onChange={(e) => setParlayStake(Math.max(0, Number(e.target.value)))}
                      placeholder="Monto MXN"
                      className="w-full rounded-xl border border-[#2C3341] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-sm font-extrabold text-white focus:border-[#00E676] focus:outline-none tabular-nums"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#6E7687]">
                      MXN
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {QUICK_STAKES.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setParlayStake(amt)}
                        className="rounded-lg border border-[#262C38] bg-[#181B20] py-1 font-mono text-[11px] font-bold text-[#CBD3E1] hover:border-[#00E676] hover:text-[#00E676] transition-colors cursor-pointer"
                      >
                        ${amt}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setParlayStake(balance > 0 ? Math.floor(balance) : 100)}
                      className="rounded-lg border border-[#FFB300]/30 bg-[#FFB300]/10 py-1 font-mono text-[11px] font-extrabold text-[#FFB300] hover:bg-[#FFB300]/20 transition-colors cursor-pointer"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[#9BA3B4]">
                  <span>Saldo Real Disponible</span>
                  <span className="font-mono font-bold text-[#CBD3E1] tabular-nums">
                    {formatCurrency(balance)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#9BA3B4]">
                  <span>Total a Apostar</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatCurrency(totalStake)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#CBD3E1]">Ganancia Potencial</span>
                  <span className="font-mono text-base font-black text-[#00E676] tabular-nums">
                    {formatCurrency(potentialPayout)}
                  </span>
                </div>
              </div>

              {/* Submit CTA */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleConfirm}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3 text-sm font-extrabold text-[#08120C] shadow-[0_6px_24px_rgba(0,230,118,0.3)] hover:bg-[#1EF08A] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
                Apostar {formatCurrency(totalStake)}
              </motion.button>
            </div>
          )}
        </>
      ) : (
        /* ACTIVE BETS & LIVE CASH OUT TAB */
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 no-scrollbar">
          {openBets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <ReceiptText className="h-10 w-10 text-[#565E70] mb-3" />
              <p className="text-sm font-bold text-white">Sin apuestas abiertas</p>
              <p className="mt-1 text-xs text-[#7D8597]">
                Tus apuestas activas aparecerán aquí con Cash Out en tiempo real.
              </p>
            </div>
          ) : (
            openBets.map((bet) => {
              const isConfirming = confirmCashOutId === bet.id;
              return (
                <motion.div
                  key={bet.id}
                  layout
                  className="rounded-2xl border border-[#262C38] bg-[#181B20] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#00E676]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#00E676]">
                      <Flame className="h-3 w-3" />
                      {bet.type === 'parlay' ? `PARLAY (${bet.selections.length})` : 'SENCILLA'}
                    </span>
                    <span className="font-mono text-xs font-bold text-white">
                      {formatOdds(bet.totalOdds, oddsFormat)}x
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {bet.selections.map((s) => (
                      <div key={s.id} className="border-l-2 border-[#00E676] pl-2">
                        <p className="text-xs font-bold text-white leading-tight">{s.selectionLabel}</p>
                        <p className="text-[10px] text-[#7D8597] truncate">{s.eventName}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#232833]">
                    <div>
                      <span className="text-[#7D8597] block">Apostado</span>
                      <span className="font-mono font-bold text-white">{formatCurrency(bet.stake)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#7D8597] block">Pago Potencial</span>
                      <span className="font-mono font-bold text-[#00E676]">
                        {formatCurrency(bet.potentialPayout)}
                      </span>
                    </div>
                  </div>

                  {/* Live Dynamic Cash Out Button */}
                  {bet.cashOutValue && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isConfirming) {
                          cashOutBet(bet.id);
                          setConfirmCashOutId(null);
                        } else {
                          setConfirmCashOutId(bet.id);
                          window.setTimeout(() => setConfirmCashOutId(null), 4000);
                        }
                      }}
                      className={cn(
                        'w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-all cursor-pointer',
                        isConfirming
                          ? 'bg-[#FFB300] text-[#08120C] shadow-[0_0_16px_rgba(255,179,0,0.35)]'
                          : 'bg-[#1F242E] border border-[#00E676]/40 text-[#00E676] hover:bg-[#00E676]/15'
                      )}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {isConfirming
                        ? `Confirmar Cash Out ${formatCurrency(bet.cashOutValue)}`
                        : `Cash Out ${formatCurrency(bet.cashOutValue)}`}
                    </button>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export const BetSlipPanel: React.FC = () => {
  const { mobileSlipOpen, setMobileSlipOpen, activeSection } = useApp();

  return (
    <>
      {/* Desktop Sticky Right Bet Slip (shown on sports, standings & my_bets) */}
      {(activeSection === 'sports' || activeSection === 'standings' || activeSection === 'my_bets') && (
        <aside className="hidden lg:block w-[320px] xl:w-[348px] shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
          <BetSlipContent />
        </aside>
      )}

      {/* Mobile Slide-Up Bet Slip Drawer */}
      <AnimatePresence>
        {mobileSlipOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSlipOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 h-[82vh] w-full rounded-t-3xl overflow-hidden border-t border-[#2E3545] shadow-2xl"
            >
              <BetSlipContent onCloseMobile={() => setMobileSlipOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
