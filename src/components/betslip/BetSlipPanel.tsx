import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ReceiptText, Ticket, Trash2, X } from 'lucide-react';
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
  const [parlayStake, setParlayStake] = useState<number>(100);
  const [singleStakes, setSingleStakes] = useState<Record<string, number>>({});
  const [confirmCashOutId, setConfirmCashOutId] = useState<string | null>(null);

  const openBets = useMemo(() => bets.filter((b) => b.status === 'open'), [bets]);

  useEffect(() => {
    if (betSlip.length >= 2) {
      setBetMode('parlay');
    } else {
      setBetMode('single');
    }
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
    <div className="flex flex-col h-full bg-[#0C0F14] border-l border-white/[0.06]">
      {/* Calm Header Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <div className="flex flex-1 rounded-lg bg-[#11141A] p-0.5 border border-white/[0.05]">
          <button
            type="button"
            onClick={() => setPanelTab('slip')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
              panelTab === 'slip'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#6B7280] hover:text-white'
            )}
          >
            <span>Boleto</span>
            {betSlip.length > 0 && (
              <span className="font-mono text-[10px] text-[#10B981]">{betSlip.length}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPanelTab('active')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer',
              panelTab === 'active'
                ? 'bg-white/[0.1] text-white font-semibold'
                : 'text-[#6B7280] hover:text-white'
            )}
          >
            <span>Activas</span>
            {openBets.length > 0 && (
              <span className="font-mono text-[10px] text-[#9CA3AF]">{openBets.length}</span>
            )}
          </button>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {panelTab === 'slip' ? (
        <>
          {betSlip.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
              <div className="inline-flex rounded-lg bg-[#11141A] p-0.5 border border-white/[0.05]">
                <button
                  type="button"
                  onClick={() => setBetMode('single')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                    betMode === 'single' ? 'bg-white/[0.1] text-white' : 'text-[#6B7280] hover:text-white'
                  )}
                >
                  Sencillas ({betSlip.length})
                </button>
                <button
                  type="button"
                  disabled={betSlip.length < 2}
                  onClick={() => setBetMode('parlay')}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-35',
                    betMode === 'parlay' ? 'bg-white/[0.1] text-white' : 'text-[#6B7280] hover:text-white'
                  )}
                >
                  Parlay
                </button>
              </div>

              <button
                type="button"
                onClick={clearBetSlip}
                className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#EF4444] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Limpiar
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2.5 no-scrollbar">
            {betSlip.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <Ticket className="h-7 w-7 text-[#374151] mb-3" />
                <p className="text-sm font-medium text-[#D1D5DB]">Tu boleto está vacío</p>
                <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
                  Selecciona cualquier cuota para armar apuestas sencillas o parlays.
                </p>
              </div>
            ) : (
              betSlip.map((sel) => (
                <div
                  key={sel.id}
                  className="rounded-xl border border-white/[0.06] bg-[#11141A] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white truncate block">
                        {sel.selectionLabel}
                      </span>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5 truncate">{sel.marketName}</p>
                      <p className="text-[10px] text-[#6B7280] truncate">{sel.eventName}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => removeSelection(sel.id)}
                        className="text-[#6B7280] hover:text-white transition-colors cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-xs font-semibold text-[#10B981] tabular-nums">
                        {formatOdds(sel.odds, oddsFormat)}
                      </span>
                    </div>
                  </div>

                  {betMode === 'single' && (
                    <div className="mt-2.5 pt-2.5 border-t border-white/[0.05] flex items-center justify-between gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#6B7280]">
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
                          className="w-full rounded-lg border border-white/[0.07] bg-[#0A0C10] pl-6 pr-2 py-1.5 font-mono text-xs font-semibold text-white focus:border-white/[0.2] focus:outline-none tabular-nums"
                        />
                      </div>
                      <div className="text-right leading-tight">
                        <span className="block text-[9px] text-[#6B7280]">Paga</span>
                        <span className="font-mono text-xs font-semibold text-[#10B981] tabular-nums">
                          {formatCurrency((singleStakes[sel.id] || 0) * sel.odds)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {betSlip.length > 0 && (
            <div className="border-t border-white/[0.06] bg-[#0E1117] p-4 space-y-3">
              {betMode === 'parlay' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
                    <span>
                      {parlayBoostPct > 0 ? `Boost +${parlayBoostPct}%` : 'Parlay'}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {formatOdds(boostedParlayOdds, oddsFormat)}x
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-[#6B7280]">
                      $
                    </span>
                    <input
                      type="number"
                      min={10}
                      value={parlayStake || ''}
                      onChange={(e) => setParlayStake(Math.max(0, Number(e.target.value)))}
                      placeholder="Monto MXN"
                      className="w-full rounded-lg border border-white/[0.08] bg-[#0A0C10] pl-7 pr-12 py-2 font-mono text-sm font-semibold text-white focus:border-white/[0.2] focus:outline-none tabular-nums"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#6B7280]">
                      MXN
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {QUICK_STAKES.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setParlayStake(amt)}
                        className="rounded-md border border-white/[0.06] bg-[#11141A] py-1 font-mono text-[10px] text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
                      >
                        ${amt}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setParlayStake(balance > 0 ? Math.floor(balance) : 100)}
                      className="rounded-md border border-white/[0.08] bg-white/[0.04] py-1 font-mono text-[10px] font-semibold text-white cursor-pointer"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between text-[#6B7280]">
                  <span>Saldo disponible</span>
                  <span className="font-mono text-[#9CA3AF] tabular-nums">
                    {formatCurrency(balance)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#9CA3AF]">
                  <span>Total a apostar</span>
                  <span className="font-mono font-medium text-white tabular-nums">
                    {formatCurrency(totalStake)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#D1D5DB] font-medium">Pago potencial</span>
                  <span className="font-mono text-sm font-bold text-[#10B981] tabular-nums">
                    {formatCurrency(potentialPayout)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="w-full rounded-lg bg-[#10B981] py-2.5 text-xs sm:text-sm font-semibold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer"
              >
                Apostar {formatCurrency(totalStake)}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 no-scrollbar">
          {openBets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <ReceiptText className="h-7 w-7 text-[#374151] mb-3" />
              <p className="text-sm font-medium text-[#D1D5DB]">Sin apuestas abiertas</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Tus apuestas activas aparecerán aquí.
              </p>
            </div>
          ) : (
            openBets.map((bet) => {
              const isConfirming = confirmCashOutId === bet.id;
              return (
                <div
                  key={bet.id}
                  className="rounded-xl border border-white/[0.06] bg-[#11141A] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#10B981]">
                      {bet.type === 'parlay' ? `Parlay (${bet.selections.length})` : 'Sencilla'}
                    </span>
                    <span className="font-mono text-white">
                      {formatOdds(bet.totalOdds, oddsFormat)}x
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {bet.selections.map((s) => (
                      <div key={s.id} className="border-l-2 border-[#10B981]/60 pl-2">
                        <p className="text-xs font-medium text-white leading-tight">{s.selectionLabel}</p>
                        <p className="text-[10px] text-[#6B7280] truncate">{s.eventName}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.05]">
                    <div>
                      <span className="text-[#6B7280] block">Apostado</span>
                      <span className="font-mono text-white">{formatCurrency(bet.stake)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#6B7280] block">Pago potencial</span>
                      <span className="font-mono font-semibold text-[#10B981]">
                        {formatCurrency(bet.potentialPayout)}
                      </span>
                    </div>
                  </div>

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
                        'w-full rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer',
                        isConfirming
                          ? 'bg-[#D4A853] text-[#0A0C10]'
                          : 'border border-white/[0.1] bg-white/[0.04] text-white hover:bg-white/[0.08]'
                      )}
                    >
                      {isConfirming
                        ? `Confirmar Cash Out ${formatCurrency(bet.cashOutValue)}`
                        : `Cash Out ${formatCurrency(bet.cashOutValue)}`}
                    </button>
                  )}
                </div>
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
      {(activeSection === 'sports' || activeSection === 'standings' || activeSection === 'my_bets') && (
        <aside className="hidden lg:block w-[300px] xl:w-[320px] shrink-0 sticky top-16 h-[calc(100vh-4rem)]">
          <BetSlipContent />
        </aside>
      )}

      <AnimatePresence>
        {mobileSlipOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSlipOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-[82vh] w-full rounded-t-2xl overflow-hidden border-t border-white/[0.1]"
            >
              <BetSlipContent onCloseMobile={() => setMobileSlipOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
