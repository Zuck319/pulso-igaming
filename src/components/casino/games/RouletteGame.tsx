import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Trash2 } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const CHIPS = [1, 5, 10, 25, 50, 100];

type BetKey =
  | `num_${number}`
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low'
  | 'high'
  | 'dozen1'
  | 'dozen2'
  | 'dozen3';

function pocketColor(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green';
  return RED_NUMBERS.has(n) ? 'red' : 'black';
}

function evaluateRoulettePayout(bets: Record<string, number>, winningNumber: number): number {
  let payout = 0;
  const color = pocketColor(winningNumber);

  Object.entries(bets).forEach(([key, amount]) => {
    if (amount <= 0) return;
    if (key.startsWith('num_')) {
      const target = Number(key.replace('num_', ''));
      if (target === winningNumber) payout += amount * 36;
    } else if (key === 'red' && color === 'red') {
      payout += amount * 2;
    } else if (key === 'black' && color === 'black') {
      payout += amount * 2;
    } else if (key === 'even' && winningNumber > 0 && winningNumber % 2 === 0) {
      payout += amount * 2;
    } else if (key === 'odd' && winningNumber > 0 && winningNumber % 2 === 1) {
      payout += amount * 2;
    } else if (key === 'low' && winningNumber >= 1 && winningNumber <= 18) {
      payout += amount * 2;
    } else if (key === 'high' && winningNumber >= 19 && winningNumber <= 36) {
      payout += amount * 2;
    } else if (key === 'dozen1' && winningNumber >= 1 && winningNumber <= 12) {
      payout += amount * 3;
    } else if (key === 'dozen2' && winningNumber >= 13 && winningNumber <= 24) {
      payout += amount * 3;
    } else if (key === 'dozen3' && winningNumber >= 25 && winningNumber <= 36) {
      payout += amount * 3;
    }
  });

  return Number(payout.toFixed(2));
}

export const RouletteGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [selectedChip, setSelectedChip] = useState<number>(10);
  const [bets, setBets] = useState<Record<string, number>>({});
  const [lastBets, setLastBets] = useState<Record<string, number>>({});
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [history, setHistory] = useState<number[]>([17, 0, 32, 15, 21, 4, 19]);
  const [spinDeg, setSpinDeg] = useState<number>(0);

  const totalStake = useMemo(
    () => Object.values(bets).reduce((sum, v) => sum + v, 0),
    [bets]
  );

  const placeChip = (key: BetKey) => {
    if (spinning) return;
    setBets((prev) => ({
      ...prev,
      [key]: Number(((prev[key] || 0) + selectedChip).toFixed(2)),
    }));
  };

  const handleSpin = () => {
    if (spinning || totalStake <= 0) return;
    if (availableBalance < totalStake) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(totalStake, 'Apuesta Ruleta Europea')) return;

    const snapshot = { ...bets };
    setLastBets(snapshot);
    setSpinning(true);
    setLastWin(0);

    const winningNumber = secureInt(0, 36);
    setSpinDeg((prev) => prev + 1080 + winningNumber * 9.73);

    window.setTimeout(() => {
      const payout = evaluateRoulettePayout(snapshot, winningNumber);
      setResult(winningNumber);
      setHistory((prev) => [winningNumber, ...prev].slice(0, 14));
      setLastWin(payout);
      if (payout > 0) {
        onCredit(payout, `Ruleta Europea (#${winningNumber})`);
      }
      setSpinning(false);
    }, 1450);
  };

  return (
    <div className="space-y-4">
      {/* Top Wheel & History Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-2xl border border-[#252C38] bg-[#0B0E14] p-4">
        <div className="lg:col-span-4 flex items-center gap-4">
          <motion.div
            animate={{ rotate: spinDeg }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative h-24 w-24 shrink-0 rounded-full border-4 border-[#FFB300] bg-[conic-gradient(#059669_0deg_10deg,#DC2626_10deg_20deg,#111827_20deg_30deg,#DC2626_30deg_40deg,#111827_40deg_50deg,#DC2626_50deg_60deg,#111827_60deg_70deg,#DC2626_70deg_80deg,#111827_80deg_90deg,#DC2626_90deg_100deg,#111827_100deg_110deg,#DC2626_110deg_120deg,#111827_120deg_130deg,#DC2626_130deg_140deg,#111827_140deg_150deg,#DC2626_150deg_160deg,#111827_160deg_170deg,#DC2626_170deg_180deg,#111827_180deg_190deg,#DC2626_190deg_200deg,#111827_200deg_210deg,#DC2626_210deg_220deg,#111827_220deg_230deg,#DC2626_230deg_240deg,#111827_240deg_250deg,#DC2626_250deg_260deg,#111827_260deg_270deg,#DC2626_270deg_280deg,#111827_280deg_290deg,#DC2626_290deg_300deg,#111827_300deg_310deg,#DC2626_310deg_320deg,#111827_320deg_330deg,#DC2626_330deg_340deg,#111827_340deg_350deg,#DC2626_350deg_360deg)] flex items-center justify-center shadow-[0_0_25px_rgba(255,179,0,0.28)]"
          >
            <div className="h-12 w-12 rounded-full bg-[#0F1115] border-2 border-[#FFB300]/70 flex items-center justify-center">
              <span className="font-mono text-lg font-black text-white">
                {spinning ? '?' : result ?? '0'}
              </span>
            </div>
          </motion.div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D8597] block">
              Último Resultado
            </span>
            {result !== null ? (
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={cn(
                    'rounded-lg px-2.5 py-1 font-mono text-base font-black text-white',
                    pocketColor(result) === 'green'
                      ? 'bg-emerald-600'
                      : pocketColor(result) === 'red'
                      ? 'bg-rose-600'
                      : 'bg-slate-800 border border-slate-600'
                  )}
                >
                  {result}
                </span>
                {lastWin > 0 ? (
                  <span className="text-xs font-extrabold text-[#00E676]">
                    ¡Ganaste {formatCurrency(lastWin)}!
                  </span>
                ) : (
                  <span className="text-xs text-[#8C95A6]">Sin premio</span>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#9BA3B4] mt-1">Coloca tus fichas y gira la ruleta</p>
            )}
          </div>
        </div>

        {/* History Strip */}
        <div className="lg:col-span-8 flex flex-wrap items-center gap-1.5 lg:justify-end">
          {history.map((n, i) => (
            <span
              key={`${n}-${i}`}
              className={cn(
                'h-7 w-7 rounded-lg flex items-center justify-center font-mono text-xs font-black text-white',
                pocketColor(n) === 'green'
                  ? 'bg-emerald-600'
                  : pocketColor(n) === 'red'
                  ? 'bg-rose-600'
                  : 'bg-[#1D222C] border border-[#323A49]'
              )}
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      {/* Betting Felt */}
      <div className="rounded-2xl border border-[#14532D] bg-[#072619] p-3.5 sm:p-4 space-y-3 overflow-x-auto">
        {/* Zero + 1..36 grid */}
        <div className="min-w-[540px] grid grid-cols-13 gap-1">
          <button
            type="button"
            onClick={() => placeChip('num_0')}
            className="row-span-3 rounded-lg bg-emerald-600 hover:brightness-110 text-white font-mono text-sm font-black flex flex-col items-center justify-center relative cursor-pointer border border-emerald-400/50"
          >
            <span>0</span>
            {bets['num_0'] > 0 && (
              <span className="mt-1 rounded-full bg-[#FFB300] px-1.5 text-[9px] font-black text-black">
                ${bets['num_0']}
              </span>
            )}
          </button>

          {[3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34].map(
            (num) => {
              const key: BetKey = `num_${num}`;
              const amt = bets[key] || 0;
              const isRed = RED_NUMBERS.has(num);
              const isWinner = !spinning && result === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => placeChip(key)}
                  className={cn(
                    'h-11 rounded-md font-mono text-xs font-extrabold text-white relative flex flex-col items-center justify-center transition-all cursor-pointer border',
                    isRed
                      ? 'bg-rose-700/90 hover:bg-rose-600 border-rose-500/40'
                      : 'bg-[#141821] hover:bg-[#1E2430] border-white/15',
                    isWinner && 'ring-2 ring-[#FFB300] scale-105 z-10'
                  )}
                >
                  <span>{num}</span>
                  {amt > 0 && (
                    <span className="absolute -top-1.5 -right-1 rounded-full bg-[#FFB300] px-1 text-[9px] font-black text-black shadow">
                      ${amt}
                    </span>
                  )}
                </button>
              );
            }
          )}
        </div>

        {/* Dozens */}
        <div className="min-w-[540px] grid grid-cols-3 gap-1.5">
          {(
            [
              { key: 'dozen1', label: '1ra Docena (1-12) · 3x' },
              { key: 'dozen2', label: '2da Docena (13-24) · 3x' },
              { key: 'dozen3', label: '3ra Docena (25-36) · 3x' },
            ] as { key: BetKey; label: string }[]
          ).map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => placeChip(d.key)}
              className="rounded-lg border border-white/15 bg-black/30 hover:bg-black/45 py-2 text-xs font-bold text-white relative cursor-pointer"
            >
              {d.label}
              {bets[d.key] > 0 && (
                <span className="ml-2 rounded-full bg-[#FFB300] px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                  ${bets[d.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Outside 2x Bets */}
        <div className="min-w-[540px] grid grid-cols-6 gap-1.5">
          {(
            [
              { key: 'low', label: '1 - 18', cls: 'bg-black/30' },
              { key: 'even', label: 'PAR', cls: 'bg-black/30' },
              { key: 'red', label: 'ROJO', cls: 'bg-rose-700/90' },
              { key: 'black', label: 'NEGRO', cls: 'bg-[#12161F]' },
              { key: 'odd', label: 'IMPAR', cls: 'bg-black/30' },
              { key: 'high', label: '19 - 36', cls: 'bg-black/30' },
            ] as { key: BetKey; label: string; cls: string }[]
          ).map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => placeChip(o.key)}
              className={cn(
                'rounded-lg border border-white/15 py-2.5 text-xs font-extrabold text-white hover:brightness-115 cursor-pointer relative',
                o.cls
              )}
            >
              {o.label}
              {bets[o.key] > 0 && (
                <span className="block mx-auto mt-0.5 w-fit rounded-full bg-[#FFB300] px-1.5 font-mono text-[9px] font-black text-black">
                  ${bets[o.key]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Ficha:</span>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedChip(c)}
              className={cn(
                'h-9 w-9 rounded-full border-2 font-mono text-[11px] font-black transition-all cursor-pointer',
                selectedChip === c
                  ? 'border-[#00E676] bg-[#00E676] text-[#08120C] scale-105'
                  : 'border-[#374151] bg-[#181B20] text-white hover:border-[#00E676]/60'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            disabled={spinning || Object.keys(lastBets).length === 0}
            onClick={() => setBets(lastBets)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#2A313E] bg-[#181B20] px-3 py-2 text-xs font-bold text-[#CBD3E1] hover:text-white cursor-pointer disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Repetir
          </button>
          <button
            type="button"
            disabled={spinning || totalStake === 0}
            onClick={() => setBets({})}
            className="inline-flex items-center gap-1 rounded-xl border border-[#2A313E] bg-[#181B20] px-3 py-2 text-xs font-bold text-[#CBD3E1] hover:text-[#FF4D5E] cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Limpiar
          </button>
          <button
            type="button"
            disabled={spinning || totalStake === 0}
            onClick={handleSpin}
            className="rounded-xl bg-[#00E676] px-5 py-2.5 text-xs sm:text-sm font-black text-[#08120C] shadow-[0_6px_20px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-40"
          >
            {spinning ? 'Girando...' : `Girar Ruleta (${formatCurrency(totalStake)})`}
          </button>
        </div>
      </div>
    </div>
  );
};
