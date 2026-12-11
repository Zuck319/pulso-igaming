import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Rocket, TrendingUp } from 'lucide-react';
import { generateCrashPoint } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

type CrashPhase = 'idle' | 'running' | 'crashed' | 'cashed_out';

const CHIPS = [1, 5, 10, 25, 50, 100];
const STARS = [
  { x: 80, y: 40, r: 1.4 },
  { x: 170, y: 75, r: 1.1 },
  { x: 260, y: 35, r: 1.8 },
  { x: 350, y: 60, r: 1.2 },
  { x: 450, y: 42, r: 1.5 },
  { x: 510, y: 95, r: 1.2 },
  { x: 130, y: 145, r: 1.0 },
  { x: 420, y: 135, r: 1.6 },
];

export const CrashGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [autoCashOut, setAutoCashOut] = useState<number>(2.0);
  const [useAutoCashOut, setUseAutoCashOut] = useState<boolean>(false);
  const [phase, setPhase] = useState<CrashPhase>('idle');
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [cashedAt, setCashedAt] = useState<number | null>(null);
  const [crashPointDisplay, setCrashPointDisplay] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([2.41, 1.18, 5.82, 1.74, 3.12, 1.04]);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const targetCrashRef = useRef<number>(1.5);
  const activeBetRef = useRef<number>(0);
  const settledRef = useRef<boolean>(false);

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopLoop();
  }, []);

  const executeCashOut = (currentMult: number) => {
    if (settledRef.current) return;
    settledRef.current = true;
    stopLoop();
    const payout = Number((activeBetRef.current * currentMult).toFixed(2));
    if (currentMult >= 3) {
      casinoSounds.bigWin();
    } else {
      casinoSounds.win();
    }
    onCredit(payout, `Pulso Crash (${currentMult.toFixed(2)}x)`);
    setCashedAt(currentMult);
    setCrashPointDisplay(targetCrashRef.current);
    setPhase('cashed_out');
    setHistory((prev) => [targetCrashRef.current, ...prev].slice(0, 12));
  };

  const handleLaunch = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Pulso Crash')) return;

    casinoSounds.chip();
    stopLoop();
    const crashTarget = generateCrashPoint();
    targetCrashRef.current = crashTarget;
    activeBetRef.current = bet;
    settledRef.current = false;
    setCashedAt(null);
    setCrashPointDisplay(null);
    setMultiplier(1.0);
    setPhase('running');
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsedSec = (now - startTimeRef.current) / 1000;
      const current = Number(Math.pow(Math.E, 0.145 * elapsedSec).toFixed(2));

      if (useAutoCashOut && autoCashOut >= 1.05 && current >= autoCashOut && autoCashOut < crashTarget) {
        setMultiplier(autoCashOut);
        executeCashOut(autoCashOut);
        return;
      }

      if (current >= crashTarget) {
        settledRef.current = true;
        casinoSounds.pop();
        setMultiplier(crashTarget);
        setCrashPointDisplay(crashTarget);
        setPhase('crashed');
        setHistory((prev) => [crashTarget, ...prev].slice(0, 12));
        return;
      }

      setMultiplier(current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const progress = Math.min(1, Math.log(Math.max(1, multiplier)) / Math.log(12));
  const endX = 40 + progress * 470;
  const endY = 230 - Math.pow(progress, 1.35) * 182;
  const ctrlX = 40 + (endX - 40) * 0.62;
  const ctrlY = 230 - (230 - endY) * 0.12;
  const curvePath = `M 40 230 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  const areaPath = `${curvePath} L ${endX.toFixed(1)} 230 Z`;

  // Tangent angle at end of quadratic Bezier curve so rocket points smoothly along trajectory
  const tangentDeg =
    (Math.atan2(endY - ctrlY, endX - ctrlX) * 180) / Math.PI + 45;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-[#252C38] bg-[#14171D] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9BA3B4]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs text-[#00E676] font-bold">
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
            disabled={phase === 'running'}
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
              disabled={phase === 'running'}
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1] hover:text-white'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-[#252B37] bg-[#0F1115] p-3 space-y-2">
          <label className="flex items-center justify-between text-xs font-bold text-[#CBD3E1] cursor-pointer">
            <span>Auto Cash Out</span>
            <input
              type="checkbox"
              disabled={phase === 'running'}
              checked={useAutoCashOut}
              onChange={(e) => setUseAutoCashOut(e.target.checked)}
              className="accent-[#00E676] h-4 w-4"
            />
          </label>
          <div className="relative">
            <input
              type="number"
              step={0.1}
              min={1.05}
              disabled={!useAutoCashOut || phase === 'running'}
              value={autoCashOut}
              onChange={(e) => setAutoCashOut(Math.max(1.05, Number(e.target.value)))}
              className="w-full rounded-lg border border-[#2A313E] bg-[#14171D] px-3 py-1.5 font-mono text-xs font-bold text-white disabled:opacity-40"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-[#00E676]">
              x
            </span>
          </div>
        </div>

        {phase === 'running' ? (
          <button
            type="button"
            onClick={() => executeCashOut(multiplier)}
            className="w-full rounded-xl bg-[#FFB300] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(255,179,0,0.45)] hover:brightness-110 transition-all cursor-pointer"
          >
            RETIRAR · {formatCurrency(activeBetRef.current * multiplier)} ({multiplier.toFixed(2)}x)
          </button>
        ) : (
          <button
            type="button"
            onClick={handleLaunch}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Rocket className="h-4 w-4" />
            Despegar ({formatCurrency(bet)})
          </button>
        )}
      </div>

      {/* Right Space Rocket Graph with Crash Shake */}
      <motion.div
        animate={phase === 'crashed' ? { x: [-7, 7, -5, 5, -2, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[radial-gradient(ellipse_at_bottom_left,#0E2433_0%,#090C12_70%)] p-4 flex flex-col justify-between min-h-[370px]"
      >
        <CasinoWinOverlay
          visible={phase === 'cashed_out' && cashedAt !== null}
          amount={cashedAt ? Number((activeBetRef.current * cashedAt).toFixed(2)) : 0}
          title={cashedAt && cashedAt >= 5 ? 'MEGA RETIRO' : 'RETIRO EXITOSO'}
          subtitle={cashedAt ? `Multiplicador ${cashedAt.toFixed(2)}x` : undefined}
          tier={cashedAt && cashedAt >= 5 ? 'mega' : cashedAt && cashedAt >= 2.5 ? 'big' : 'win'}
        />
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
          <span className="text-[10px] font-bold uppercase text-[#6E7687] shrink-0 mr-1">
            Historial:
          </span>
          {history.map((h, i) => (
            <span
              key={`${h}-${i}`}
              className={cn(
                'shrink-0 rounded-lg px-2 py-0.5 font-mono text-[11px] font-extrabold',
                h >= 2
                  ? 'bg-[#00E676]/15 text-[#00E676]'
                  : h >= 1.5
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'bg-[#FF4D5E]/15 text-[#FF6B7B]'
              )}
            >
              {h.toFixed(2)}x
            </span>
          ))}
        </div>

        <div className="relative flex-1 flex items-center justify-center">
          <svg viewBox="0 0 560 260" className="w-full h-64">
            <defs>
              <linearGradient id="crashFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={phase === 'crashed' ? '#FF4D5E' : '#00E676'}
                  stopOpacity="0.34"
                />
                <stop
                  offset="100%"
                  stopColor={phase === 'crashed' ? '#FF4D5E' : '#00E676'}
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            {/* Starfield */}
            {STARS.map((s, idx) => (
              <circle key={idx} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity="0.32" />
            ))}

            {[60, 115, 170, 230].map((y) => (
              <line
                key={y}
                x1="40"
                y1={y}
                x2="530"
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
            ))}

            {phase !== 'idle' && (
              <>
                <path d={areaPath} fill="url(#crashFill)" />
                <path
                  d={curvePath}
                  fill="none"
                  stroke={phase === 'crashed' ? '#FF4D5E' : '#00E676'}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />

                {phase === 'crashed' ? (
                  <g transform={`translate(${endX}, ${endY})`}>
                    <circle r="30" fill="rgba(239,68,68,0.22)" />
                    <circle r="20" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeDasharray="5 4" />
                    <polygon
                      points="0,-18 5,-6 18,-8 8,2 15,15 2,9 -8,18 -6,5 -18,0 -6,-6"
                      fill="#F97316"
                      stroke="#FEF08A"
                      strokeWidth="1.5"
                    />
                    <circle r="6" fill="#FEF9C3" />
                  </g>
                ) : (
                  <g transform={`translate(${endX}, ${endY}) rotate(${tangentDeg})`}>
                    {/* Thruster Flame */}
                    <polygon points="-4,10 0,24 4,10" fill="#FFB300" opacity="0.92" />
                    {/* Rocket Body */}
                    <path d="M0 -14 C6 -6 6 5 4 10 L-4 10 C-6 5 -6 -6 0 -14 Z" fill="#FFFFFF" />
                    <circle cx="0" cy="-2" r="2.5" fill="#00E676" />
                    <polygon points="-5,5 -10,12 -4,10" fill="#FF4D5E" />
                    <polygon points="5,5 10,12 4,10" fill="#FF4D5E" />
                  </g>
                )}
              </>
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div
              className={cn(
                'font-mono text-5xl sm:text-6xl font-black tracking-tight tabular-nums drop-shadow-2xl',
                phase === 'crashed'
                  ? 'text-[#FF4D5E]'
                  : phase === 'cashed_out'
                  ? 'text-[#00E676]'
                  : 'text-white'
              )}
            >
              {multiplier.toFixed(2)}x
            </div>
            {phase === 'crashed' && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FF4D5E]/20 border border-[#FF4D5E]/40 px-3 py-1 text-xs font-extrabold text-[#FF8A95]">
                <Flame className="h-3.5 w-3.5" /> ¡CRASH EN {crashPointDisplay?.toFixed(2)}x!
              </span>
            )}
            {phase === 'cashed_out' && cashedAt && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#00E676]/20 border border-[#00E676]/40 px-3 py-1 text-xs font-extrabold text-[#00E676]">
                <TrendingUp className="h-3.5 w-3.5" /> Retirado en {cashedAt.toFixed(2)}x · +
                {formatCurrency(activeBetRef.current * cashedAt)} (Crash fue {crashPointDisplay?.toFixed(2)}x)
              </span>
            )}
            {phase === 'idle' && (
              <span className="mt-2 text-xs text-[#7D8597] font-semibold">
                Presiona Despegar para lanzar el cohete
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
