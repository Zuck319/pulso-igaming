import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Flame, ReceiptText, XCircle, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { BetStatus } from '../../types';
import { cn, formatCurrency, formatOdds } from '../../utils/formatters';

type FilterTab = 'all' | BetStatus;

export const MyBetsView: React.FC = () => {
  const { bets, cashOutBet, oddsFormat, setActiveSection } = useApp();
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? bets : bets.filter((b) => b.status === filter)),
    [bets, filter]
  );

  const openBets = bets.filter((b) => b.status === 'open');
  const wonBets = bets.filter((b) => b.status === 'won');
  const activeExposure = openBets.reduce((acc, b) => acc + b.stake, 0);
  const potentialReturn = openBets.reduce((acc, b) => acc + b.potentialPayout, 0);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: bets.length },
    { id: 'open', label: 'Abiertas', count: openBets.length },
    { id: 'won', label: 'Ganadas', count: wonBets.length },
    { id: 'lost', label: 'Perdidas', count: bets.filter((b) => b.status === 'lost').length },
    { id: 'cashed_out', label: 'Cash Out', count: bets.filter((b) => b.status === 'cashed_out').length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Mis Apuestas</h1>
          <p className="text-xs sm:text-sm text-[#8C95A6]">
            Monitorea tus tickets en tiempo real y ejecuta Cash Out instantáneo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('sports')}
          className="self-start sm:self-auto rounded-xl bg-[#00E676] px-4 py-2 text-xs font-extrabold text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
        >
          + Nueva Apuesta
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-4">
          <span className="text-[11px] font-semibold text-[#7D8597]">Tickets Abiertos</span>
          <p className="mt-1 font-mono text-2xl font-black text-white">{openBets.length}</p>
        </div>
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-4">
          <span className="text-[11px] font-semibold text-[#7D8597]">En Juego</span>
          <p className="mt-1 font-mono text-xl font-black text-white tabular-nums">
            {formatCurrency(activeExposure)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#00E676]/25 bg-[#181B20] p-4">
          <span className="text-[11px] font-semibold text-[#7D8597]">Pago Potencial Activo</span>
          <p className="mt-1 font-mono text-xl font-black text-[#00E676] tabular-nums">
            {formatCurrency(potentialReturn)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#FFB300]/25 bg-[#181B20] p-4">
          <span className="text-[11px] font-semibold text-[#7D8597]">Apuestas Ganadas</span>
          <p className="mt-1 font-mono text-2xl font-black text-[#FFB300]">{wonBets.length}</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={cn(
              'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer',
              filter === t.id
                ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
            )}
          >
            <span>{t.label}</span>
            <span className="rounded-md bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Tickets Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-12 text-center">
          <ReceiptText className="h-10 w-10 text-[#565E70] mx-auto mb-3" />
          <p className="text-sm font-bold text-white">No hay apuestas en esta categoría</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((bet) => {
            const statusConfig =
              bet.status === 'open'
                ? { label: 'EN JUEGO', icon: Clock, cls: 'bg-[#00E676]/15 text-[#00E676] border-[#00E676]/30' }
                : bet.status === 'won'
                ? { label: 'GANADA', icon: CheckCircle2, cls: 'bg-[#00E676]/20 text-[#00E676] border-[#00E676]/40' }
                : bet.status === 'cashed_out'
                ? { label: 'CASH OUT', icon: Zap, cls: 'bg-[#FFB300]/15 text-[#FFB300] border-[#FFB300]/35' }
                : { label: 'PERDIDA', icon: XCircle, cls: 'bg-[#FF4D5E]/15 text-[#FF4D5E] border-[#FF4D5E]/35' };

            const StatusIcon = statusConfig.icon;

            return (
              <motion.div
                key={bet.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-[#242934] bg-[#181B20] p-4 flex flex-col justify-between gap-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#222732]">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold',
                          statusConfig.cls
                        )}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {statusConfig.label}
                      </span>
                      <span className="text-xs font-bold text-[#CBD3E1]">
                        {bet.type === 'parlay'
                          ? `Parlay · ${bet.selections.length} Selecciones`
                          : 'Apuesta Sencilla'}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#7D8597]">{bet.placedAt}</span>
                  </div>

                  {/* Legs */}
                  <div className="mt-3 space-y-2.5">
                    {bet.selections.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-start justify-between gap-2 border-l-2 border-[#00E676] pl-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white leading-tight">
                            {s.selectionLabel}
                          </p>
                          <p className="text-[11px] text-[#8C95A6] truncate">
                            {s.marketName} · {s.eventName}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-extrabold text-[#00E676] shrink-0">
                          {formatOdds(s.odds, oddsFormat)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financials & Cash Out */}
                <div className="pt-3 border-t border-[#222732] space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#7D8597] block">Apostado</span>
                      <span className="font-mono font-bold text-white">{formatCurrency(bet.stake)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#7D8597] block">Momio Total</span>
                      <span className="font-mono font-bold text-white">
                        {formatOdds(bet.totalOdds, oddsFormat)}x
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#7D8597] block">
                        {bet.status === 'open' ? 'Pago Potencial' : 'Pago Final'}
                      </span>
                      <span
                        className={cn(
                          'font-mono font-extrabold',
                          bet.status === 'lost' ? 'text-[#FF4D5E]' : 'text-[#00E676]'
                        )}
                      >
                        {formatCurrency(
                          bet.status === 'open' ? bet.potentialPayout : bet.settledPayout || 0
                        )}
                      </span>
                    </div>
                  </div>

                  {bet.status === 'open' && bet.cashOutValue && (
                    <button
                      type="button"
                      onClick={() => cashOutBet(bet.id)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#00E676]/40 bg-[#00E676]/12 py-2.5 text-xs font-extrabold text-[#00E676] hover:bg-[#00E676] hover:text-[#08120C] transition-all cursor-pointer"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Ejecutar Cash Out · {formatCurrency(bet.cashOutValue)}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
