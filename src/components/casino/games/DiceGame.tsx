import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftRight, Dices } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

const CHIPS = [1, 5, 10, 25, 50, 100];

const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[32, 32]],
  2: [[18, 18], [46, 46]],
  3: [[18, 18], [32, 32], [46, 46]],
  4: [[18, 18], [46, 18], [18, 46], [46, 46]],
  5: [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]],
  6: [[18, 16], [46, 16], [18, 32], [46, 32], [18, 48], [46, 48]],
};

const GlossyDie3DSVG: React.FC<{ face: number; accent?: 'emerald' | 'crimson' | 'white' }> = ({
  face,
  accent = 'white',
}) => {
  const pips = PIP_POSITIONS[Math.max(1, Math.min(6, face))] || PIP_POSITIONS[5];
  const bg =
    accent === 'emerald'
      ? 'url(#dieGreen)'
      : accent === 'crimson'
      ? 'url(#dieRed)'
      : 'url(#dieIvory)';
  const pipFill = accent === 'white' ? '#0F172A' : '#FFFFFF';

  return (
    <svg viewBox="0 0 64 64" className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]">
      <defs>
        <linearGradient id="dieIvory" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id="dieGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="dieRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="13" fill={bg} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
      <rect x="8" y="8" width="48" height="20" rx="8" fill="rgba(255,255,255,0.18)" />
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="5.2" fill={pipFill} />
      ))}
    </svg>
  );
};

export const DiceGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [target, setTarget] = useState<number>(50);
  const [condition, setCondition] = useState<'over' | 'under'>('over');
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [rollCount, setRollCount] = useState<number>(0);
  const [history, setHistory] = useState<{ roll: number; won: boolean }[]>([]);

  const winChance = useMemo(() => {
    return condition === 'over' ? Number((100 - target).toFixed(2)) : Number(target.toFixed(2));
  }, [condition, target]);

  const multiplier = useMemo(() => {
    if (winChance <= 0) return 1;
    return Number((99 / winChance).toFixed(4));
  }, [winChance]);

  const handleRoll = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Dados Over/Under')) return;

    const roll = Number((secureRandom() * 100).toFixed(2));
    const won = condition === 'over' ? roll > target : roll < target;
    setLastRoll(roll);
    setLastWon(won);
    setRollCount((c) => c + 1);
    setHistory((prev) => [{ roll, won }, ...prev].slice(0, 14));

    if (won) {
      const payout = Number((bet * multiplier).toFixed(2));
      if (multiplier >= 3) casinoSounds.bigWin();
      else casinoSounds.win();
      onCredit(payout, `Dados (${multiplier.toFixed(2)}x)`);
    } else {
      casinoSounds.loss();
    }
  };

  const die1 = lastRoll !== null ? (Math.floor(lastRoll) % 6) + 1 : 6;
  const die2 = lastRoll !== null ? (Math.floor(lastRoll * 10) % 6) + 1 : 5;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#11141A] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs text-[#10B981] font-semibold">
            Disp: {formatCurrency(availableBalance)}
          </span>
        </div>

        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6B7280]">
            $
          </span>
          <input
            type="number"
            min={1}
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C10] pl-7 pr-14 py-2.5 font-mono text-base font-bold text-white focus:border-white/[0.2] focus:outline-none"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-[#6B7280]">
            MXN
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer',
                bet === c
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                  : 'border-white/[0.06] bg-[#161A22] text-[#CBD5E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-[#0A0C10] p-3 flex items-center justify-between text-xs">
          <span className="text-[#9CA3AF]">Pago si ganas</span>
          <span className="font-mono text-base font-bold text-[#10B981]">
            {formatCurrency(bet * multiplier)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleRoll}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#10B981] py-3 text-sm font-bold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer active:scale-95"
        >
          <Dices className="h-4 w-4" />
          Lanzar Dados ({formatCurrency(bet)})
        </button>
      </div>

      <div className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[radial-gradient(ellipse_at_top,#122238_0%,#0B0D13_75%)] p-5 sm:p-6 flex flex-col justify-between gap-5 min-h-[350px]">
        <CasinoWinOverlay
          visible={lastWon === true && rollCount > 0}
          amount={Number((bet * multiplier).toFixed(2))}
          title="TIRO GANADOR"
          subtitle={`Resultado ${lastRoll?.toFixed(2) ?? ''}`}
          tier={multiplier >= 5 ? 'big' : 'win'}
        />
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {history.length === 0 ? (
            <span className="text-xs text-[#6B7280]">
              Ajusta tu rango objetivo y lanza los dados 3D
            </span>
          ) : (
            history.map((item, idx) => (
              <span
                key={idx}
                className={cn(
                  'shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-bold',
                  item.won
                    ? 'bg-[#10B981]/20 text-[#10B981]'
                    : 'bg-[#EF4444]/15 text-[#FCA5A5]'
                )}
              >
                {item.roll.toFixed(2)}
              </span>
            ))
          )}
        </div>

        <div className="flex flex-col items-center gap-4 my-auto">
          <div className="flex items-center justify-center gap-5">
            <motion.div
              key={`d1_${rollCount}`}
              initial={rollCount > 0 ? { rotate: -210, y: -24, scale: 0.7 } : false}
              animate={{ rotate: -8, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 16 }}
            >
              <GlossyDie3DSVG face={die1} accent="white" />
            </motion.div>

            <motion.div
              key={`d2_${rollCount}`}
              initial={rollCount > 0 ? { rotate: 240, y: -28, scale: 0.7 } : false}
              animate={{ rotate: 10, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.04 }}
            >
              <GlossyDie3DSVG
                face={die2}
                accent={lastWon === true ? 'emerald' : lastWon === false ? 'crimson' : 'emerald'}
              />
            </motion.div>
          </div>

          <motion.div
            key={`num_${rollCount}`}
            initial={{ scale: 0.85, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              'font-mono text-4xl sm:text-5xl font-black tabular-nums',
              lastWon === true
                ? 'text-[#10B981]'
                : lastWon === false
                ? 'text-[#EF4444]'
                : 'text-white'
            )}
          >
            {lastRoll !== null ? lastRoll.toFixed(2) : '50.00'}
          </motion.div>

          <div className="relative w-full pt-7 pb-1">
            {lastRoll !== null && (
              <motion.div
                animate={{ left: `${Math.min(97, Math.max(3, lastRoll))}%` }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className={cn(
                  'absolute top-0 -translate-x-1/2 rounded-md px-2 py-0.5 font-mono text-[11px] font-black shadow-lg',
                  lastWon ? 'bg-[#10B981] text-[#06130E]' : 'bg-[#EF4444] text-white'
                )}
              >
                {lastRoll.toFixed(2)}
              </motion.div>
            )}

            <div className="h-4 w-full rounded-full overflow-hidden flex border border-white/15 shadow-inner bg-black/50 p-0.5">
              <div
                style={{ width: `${target}%` }}
                className={cn(
                  'h-full rounded-l-full transition-all',
                  condition === 'under'
                    ? 'bg-gradient-to-r from-[#059669] to-[#34D399]'
                    : 'bg-gradient-to-r from-[#991B1B] to-[#EF4444]'
                )}
              />
              <div
                style={{ width: `${100 - target}%` }}
                className={cn(
                  'h-full rounded-r-full transition-all',
                  condition === 'over'
                    ? 'bg-gradient-to-r from-[#10B981] to-[#34D399]'
                    : 'bg-gradient-to-r from-[#EF4444] to-[#991B1B]'
                )}
              />
            </div>

            <input
              type="range"
              min={5}
              max={95}
              step={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full -mt-4 relative z-10 opacity-0 h-5 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-3">
            <span className="text-[10px] text-[#6B7280] block">Multiplicador</span>
            <span className="font-mono text-lg font-bold text-[#10B981]">
              {multiplier.toFixed(2)}x
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCondition((c) => (c === 'over' ? 'under' : 'over'))}
            className="rounded-xl border border-white/[0.08] bg-[#151922] hover:border-white/[0.2] p-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[10px] text-[#9CA3AF] flex items-center justify-between">
              {condition === 'over' ? 'Mayor que' : 'Menor que'}
              <ArrowLeftRight className="h-3 w-3 text-[#D4A853]" />
            </span>
            <span className="font-mono text-lg font-bold text-white">
              {condition === 'over' ? `> ${target}` : `< ${target}`}
            </span>
          </button>

          <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-3">
            <span className="text-[10px] text-[#6B7280] block">Probabilidad</span>
            <span className="font-mono text-lg font-bold text-sky-400">
              {winChance.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
