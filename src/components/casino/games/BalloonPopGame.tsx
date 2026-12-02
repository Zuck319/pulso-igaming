import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Sparkles, Wind } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type BalloonPhase = 'idle' | 'pumping' | 'popped' | 'cashed';
const CHIPS = [1, 5, 10, 25, 50, 100];
const MAX_PUMPS = 20;

// Progressive pop probability per pump (fair 99% RTP curve)
function popProbabilityForPump(nextPump: number): number {
  return Math.min(0.42, 0.09 + nextPump * 0.015);
}

function multiplierForPumps(pumps: number): number {
  if (pumps <= 0) return 1;
  let surviveProb = 1;
  for (let i = 1; i <= pumps; i++) {
    surviveProb *= 1 - popProbabilityForPump(i);
  }
  return Number((0.99 / surviveProb).toFixed(2));
}

export const BalloonPopGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [phase, setPhase] = useState<BalloonPhase>('idle');
  const [pumps, setPumps] = useState<number>(0);
  const [winAmount, setWinAmount] = useState<number>(0);
  const [history, setHistory] = useState<{ mult: number; won: boolean }[]>([]);

  const currentMult = useMemo(() => multiplierForPumps(pumps), [pumps]);
  const nextMult = useMemo(() => multiplierForPumps(pumps + 1), [pumps]);

  const handleStart = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Globo Pop')) return;

    setActiveBet(bet);
    setPumps(0);
    setWinAmount(0);
    setPhase('pumping');
  };

  const handlePump = () => {
    if (phase !== 'pumping') return;
    const nextPump = pumps + 1;
    const popChance = popProbabilityForPump(nextPump);

    if (secureRandom() < popChance) {
      setPumps(nextPump);
      setPhase('popped');
      setHistory((prev) => [{ mult: currentMult, won: false }, ...prev].slice(0, 10));
      return;
    }

    setPumps(nextPump);
    if (nextPump >= MAX_PUMPS) {
      const finalMult = multiplierForPumps(nextPump);
      const payout = Number((activeBet * finalMult).toFixed(2));
      onCredit(payout, `Globo Pop Máximo (${finalMult.toFixed(2)}x)`);
      setWinAmount(payout);
      setPhase('cashed');
      setHistory((prev) => [{ mult: finalMult, won: true }, ...prev].slice(0, 10));
    }
  };

  const handleCashOut = () => {
    if (phase !== 'pumping' || pumps === 0) return;
    const payout = Number((activeBet * currentMult).toFixed(2));
    onCredit(payout, `Globo Pop (${currentMult.toFixed(2)}x)`);
    setWinAmount(payout);
    setPhase('cashed');
    setHistory((prev) => [{ mult: currentMult, won: true }, ...prev].slice(0, 10));
  };

  // Visual balloon scale & color tension
  const scale = 0.72 + Math.min(1.05, pumps * 0.085);
  const balloonMainColor =
    pumps >= 10 ? '#F43F5E' : pumps >= 6 ? '#F97316' : pumps >= 3 ? '#EC4899' : '#E11D48';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-[#252C38] bg-[#14171D] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9BA3B4]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs font-bold text-[#00E676]">
            Disp: {formatCurrency(availableBalance)}
          </span>
        </div>

        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#7D8597]">
            $
          </span>
          <input
            type="number"
            min={1}
            disabled={phase === 'pumping'}
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-[#2B3240] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-base font-extrabold text-white focus:border-[#00E676] focus:outline-none disabled:opacity-50"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#6E7687]">
            MXN
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={phase === 'pumping'}
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        {phase === 'pumping' ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handlePump}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 py-3.5 text-sm font-black text-white shadow-[0_8px_24px_rgba(244,63,94,0.38)] hover:brightness-110 transition-all cursor-pointer"
            >
              <Wind className="h-4 w-4" />
              Inflar Globo → {nextMult.toFixed(2)}x
            </button>
            <button
              type="button"
              disabled={pumps === 0}
              onClick={handleCashOut}
              className="w-full rounded-xl bg-[#00E676] py-3 text-sm font-black text-[#08120C] shadow-[0_8px_20px_rgba(0,230,118,0.28)] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {pumps === 0
                ? 'Infla al menos 1 vez'
                : `Cobrar ${formatCurrency(activeBet * currentMult)} (${currentMult.toFixed(2)}x)`}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Nuevo Globo ({formatCurrency(bet)})
          </button>
        )}

        <div className="rounded-xl border border-[#232833] bg-[#0F1115] p-3 text-[11px] text-[#8C95A6] flex items-center justify-between">
          <span>Infladas actuales:</span>
          <span className="font-mono font-bold text-white">{pumps} / {MAX_PUMPS}</span>
        </div>
      </div>

      {/* Right Interactive Balloon Stage */}
      <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[radial-gradient(circle_at_center,#2B0E1D_0%,#0E1118_72%)] p-5 flex flex-col justify-between items-center min-h-[370px] relative overflow-hidden">
        {/* History Strip */}
        <div className="w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {history.map((h, i) => (
            <span
              key={i}
              className={cn(
                'shrink-0 rounded-lg px-2 py-0.5 font-mono text-[11px] font-black',
                h.won ? 'bg-[#00E676]/20 text-[#00E676]' : 'bg-[#FF4D5E]/20 text-[#FF8A95]'
              )}
            >
              {h.won ? `${h.mult.toFixed(2)}x` : '💥 PUM'}
            </span>
          ))}
        </div>

        {/* Glossy Animated SVG Balloon or Burst Explosion */}
        <div className="my-auto flex flex-col items-center justify-center relative">
          {phase === 'popped' ? (
            <motion.div
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 1.35, opacity: 1 }}
              className="text-center space-y-2"
            >
              <div className="text-7xl select-none">💥</div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D5E]/20 border border-[#FF4D5E] px-4 py-1.5 text-xs sm:text-sm font-black text-[#FF8A95]">
                <Flame className="h-4 w-4" /> ¡TRONÓ EL GLOBO!
              </div>
            </motion.div>
          ) : (
            <motion.button
              type="button"
              disabled={phase !== 'pumping'}
              onClick={handlePump}
              animate={{
                scale,
                rotate: phase === 'pumping' && pumps > 0 ? [-2, 2, -1.5, 1.5, 0] : 0,
              }}
              transition={{ type: 'spring', stiffness: 280, damping: 14 }}
              className="relative flex flex-col items-center cursor-pointer disabled:cursor-default focus:outline-none"
            >
              <svg viewBox="0 0 180 215" className="w-40 h-48 sm:w-48 sm:h-56 drop-shadow-[0_18px_35px_rgba(244,63,94,0.45)]">
                <defs>
                  <radialGradient id="balloonGloss" cx="35%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#FDA4AF" />
                    <stop offset="45%" stopColor={balloonMainColor} />
                    <stop offset="100%" stopColor="#881337" />
                  </radialGradient>
                </defs>
                {/* Balloon Body */}
                <ellipse cx="90" cy="88" rx="64" ry="74" fill="url(#balloonGloss)" />
                {/* Specular Gloss Highlight */}
                <ellipse cx="64" cy="58" rx="16" ry="28" fill="rgba(255,255,255,0.28)" transform="rotate(-18 64 58)" />
                {/* Knot */}
                <polygon points="84,161 96,161 90,171" fill={balloonMainColor} />
                {/* String */}
                <path d="M 90 171 Q 82 186 92 198 Q 98 206 88 214" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
                {/* Multiplier Text Inside Balloon */}
                <text
                  x="90"
                  y="94"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="26"
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  {currentMult.toFixed(2)}x
                </text>
              </svg>
            </motion.button>
          )}
        </div>

        {/* Bottom Status */}
        <div className="min-h-[36px] flex items-center justify-center">
          {phase === 'cashed' && (
            <span className="rounded-xl border border-[#00E676] bg-[#00E676]/20 px-4 py-1.5 text-xs sm:text-sm font-black text-[#00E676]">
              🎈 ¡Cobrado a tiempo! Ganaste {formatCurrency(winAmount)} ({currentMult.toFixed(2)}x)
            </span>
          )}
          {phase === 'pumping' && (
            <span className="text-xs text-[#CBD3E1] font-semibold">
              Toca el globo o presiona <strong>Inflar Globo</strong> · Pago actual:{' '}
              <strong className="text-[#00E676]">{formatCurrency(activeBet * currentMult)}</strong>
            </span>
          )}
          {phase === 'idle' && (
            <span className="text-xs text-[#7D8597]">
              Inicia un globo e ínflalo tantas veces como te atrevas antes de que reviente
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
