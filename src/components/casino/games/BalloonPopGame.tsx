import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Sparkles, Wind } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

type BalloonPhase = 'idle' | 'pumping' | 'popped' | 'cashed';
const CHIPS = [1, 5, 10, 25, 50, 100];
const MAX_PUMPS = 20;

const BURST_SHARDS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 55 + (i % 3) * 28;
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist,
    color: ['#F43F5E', '#FFB300', '#00E676', '#38BDF8', '#EC4899'][i % 5],
    rot: (i * 47) % 360,
  };
});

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
  const [pumpPressed, setPumpPressed] = useState(false);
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

    casinoSounds.chip();
    setActiveBet(bet);
    setPumps(0);
    setWinAmount(0);
    setPhase('pumping');
  };

  const handlePump = () => {
    if (phase !== 'pumping') return;
    setPumpPressed(true);
    window.setTimeout(() => setPumpPressed(false), 160);

    const nextPump = pumps + 1;
    const popChance = popProbabilityForPump(nextPump);

    if (secureRandom() < popChance) {
      casinoSounds.pop();
      setPumps(nextPump);
      setPhase('popped');
      setHistory((prev) => [{ mult: currentMult, won: false }, ...prev].slice(0, 10));
      return;
    }

    casinoSounds.pump(nextPump);
    setPumps(nextPump);
    if (nextPump >= MAX_PUMPS) {
      const finalMult = multiplierForPumps(nextPump);
      const payout = Number((activeBet * finalMult).toFixed(2));
      casinoSounds.bigWin();
      onCredit(payout, `Globo Pop Máximo (${finalMult.toFixed(2)}x)`);
      setWinAmount(payout);
      setPhase('cashed');
      setHistory((prev) => [{ mult: finalMult, won: true }, ...prev].slice(0, 10));
    }
  };

  const handleCashOut = () => {
    if (phase !== 'pumping' || pumps === 0) return;
    const payout = Number((activeBet * currentMult).toFixed(2));
    casinoSounds.win();
    onCredit(payout, `Globo Pop (${currentMult.toFixed(2)}x)`);
    setWinAmount(payout);
    setPhase('cashed');
    setHistory((prev) => [{ mult: currentMult, won: true }, ...prev].slice(0, 10));
  };

  const scale = 0.72 + Math.min(1.02, pumps * 0.085);
  const balloonMainColor =
    pumps >= 10 ? '#EF4444' : pumps >= 6 ? '#F97316' : pumps >= 3 ? '#EC4899' : '#E11D48';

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
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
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
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 py-3.5 text-sm font-black text-white shadow-[0_8px_24px_rgba(244,63,94,0.38)] hover:brightness-110 transition-all cursor-pointer active:scale-95"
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

        {/* Pressure Meter Bar */}
        <div className="rounded-xl border border-[#232833] bg-[#0F1115] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#8C95A6]">Presión del Globo</span>
            <span className="font-mono font-bold text-white">{pumps} / {MAX_PUMPS}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#1C222D] overflow-hidden">
            <div
              style={{ width: `${Math.min(100, (pumps / MAX_PUMPS) * 100)}%` }}
              className={cn(
                'h-full rounded-full transition-all duration-200',
                pumps >= 8 ? 'bg-[#FF4D5E]' : pumps >= 4 ? 'bg-[#FFB300]' : 'bg-[#00E676]'
              )}
            />
          </div>
        </div>
      </div>

      {/* Right Interactive Balloon + Mechanical Air Pump Stage with Pop Shake */}
      <motion.div
        animate={phase === 'popped' ? { x: [-8, 8, -5, 5, -2, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[radial-gradient(circle_at_center,#2B0E1D_0%,#0E1118_74%)] p-5 flex flex-col justify-between items-center min-h-[390px] relative overflow-hidden"
      >
        <CasinoWinOverlay
          visible={phase === 'cashed' && winAmount > 0}
          amount={winAmount}
          title="COBRO A TIEMPO"
          subtitle={`Multiplicador ${currentMult.toFixed(2)}x`}
          tier={currentMult >= 5 ? 'big' : 'win'}
        />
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
              {h.won ? `${h.mult.toFixed(2)}x` : 'PUM'}
            </span>
          ))}
        </div>

        {/* Balloon + Pump Assembly */}
        <div className="my-auto flex items-end justify-center gap-4 sm:gap-8 relative py-2">
          {phase === 'popped' ? (
            <div className="relative h-52 w-52 flex items-center justify-center">
              {/* 14 Flying Confetti Shards */}
              {BURST_SHARDS.map((s, idx) => (
                <motion.div
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: s.dx, y: s.dy, scale: 0.2, opacity: 0, rotate: s.rot }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  style={{ backgroundColor: s.color }}
                  className="absolute h-3 w-3 rounded-sm"
                />
              ))}
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center space-y-2 z-10"
              >
                <svg viewBox="0 0 96 96" className="mx-auto w-20 h-20 drop-shadow-[0_0_24px_rgba(244,63,94,0.7)]">
                  <polygon
                    points="48,6 58,32 86,26 66,48 86,70 58,64 48,90 38,64 10,70 30,48 10,26 38,32"
                    fill="#F43F5E"
                    stroke="#FDE047"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <circle cx="48" cy="48" r="14" fill="#FEF08A" />
                </svg>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D5E]/25 border border-[#FF4D5E] px-4 py-1.5 text-xs sm:text-sm font-black text-[#FF8A95]">
                  <Flame className="h-4 w-4" /> TRONÓ EL GLOBO
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="flex items-end gap-2 sm:gap-5">
              {/* Glossy 3D Balloon */}
              <motion.button
                type="button"
                disabled={phase !== 'pumping'}
                onClick={handlePump}
                animate={{
                  scale,
                  rotate: phase === 'pumping' && pumps > 0 ? [-2.5, 2.5, -1.5, 1.5, 0] : 0,
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                className="relative flex flex-col items-center cursor-pointer disabled:cursor-default focus:outline-none"
              >
                <svg viewBox="0 0 180 215" className="w-40 h-48 sm:w-48 sm:h-56 drop-shadow-[0_18px_36px_rgba(244,63,94,0.45)]">
                  <defs>
                    <radialGradient id="balloonGloss" cx="32%" cy="26%" r="68%">
                      <stop offset="0%" stopColor="#FFE4E6" />
                      <stop offset="28%" stopColor="#FDA4AF" />
                      <stop offset="58%" stopColor={balloonMainColor} />
                      <stop offset="100%" stopColor="#881337" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="90" cy="88" rx="64" ry="74" fill="url(#balloonGloss)" />
                  <ellipse cx="62" cy="56" rx="16" ry="29" fill="rgba(255,255,255,0.32)" transform="rotate(-18 62 56)" />
                  <circle cx="52" cy="88" r="5" fill="rgba(255,255,255,0.22)" />
                  <polygon points="84,161 96,161 90,171" fill={balloonMainColor} />
                  <path d="M 90 171 Q 115 196 168 192" fill="none" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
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

              {/* Animated Mechanical Air Pump */}
              <button
                type="button"
                disabled={phase !== 'pumping'}
                onClick={handlePump}
                title="Bombear aire"
                className="mb-3 flex flex-col items-center cursor-pointer disabled:opacity-45"
              >
                <svg viewBox="0 0 70 105" className="w-14 h-20 sm:w-16 sm:h-24">
                  {/* Moving T-Handle */}
                  <g transform={`translate(0, ${pumpPressed ? 18 : 0})`} style={{ transition: 'transform 120ms ease-out' }}>
                    <rect x="12" y="8" width="46" height="10" rx="5" fill="#FFB300" />
                    <rect x="31" y="18" width="8" height="28" fill="#CBD5E1" />
                  </g>
                  {/* Pump Cylinder */}
                  <rect x="18" y="42" width="34" height="50" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="2" />
                  <rect x="24" y="50" width="22" height="34" rx="3" fill="#0F172A" />
                  <text x="35" y="70" textAnchor="middle" fill="#00E676" fontSize="9" fontWeight="900">AIR</text>
                  {/* Base Foot */}
                  <rect x="8" y="92" width="54" height="8" rx="4" fill="#334155" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Status */}
        <div className="min-h-[36px] flex items-center justify-center">
          {phase === 'cashed' && (
            <span className="rounded-xl border border-[#00E676] bg-[#00E676]/20 px-4 py-1.5 text-xs sm:text-sm font-black text-[#00E676]">
              Cobrado a tiempo · Ganaste {formatCurrency(winAmount)} ({currentMult.toFixed(2)}x)
            </span>
          )}
          {phase === 'pumping' && (
            <span className="text-xs text-[#CBD3E1] font-semibold">
              Toca el globo o la bomba · Pago actual:{' '}
              <strong className="text-[#00E676]">{formatCurrency(activeBet * currentMult)}</strong>
            </span>
          )}
          {phase === 'idle' && (
            <span className="text-xs text-[#7D8597]">
              Inicia un globo e ínflalo tantas veces como te atrevas antes de que reviente
            </span>
          )}
        </div>
      </motion.div>
    </div>
  );
};
