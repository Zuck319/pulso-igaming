import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

// Authentic European Single-Zero Roulette Wheel Sequence
const WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const CHIPS = [1, 5, 10, 25, 50, 100];
const POCKET_ANGLE = 360 / WHEEL_NUMBERS.length;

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

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${rOuter} ${rOuter} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} A ${rInner} ${rInner} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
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

  // Physics state for wheel & ivory ball
  const [wheelAngle, setWheelAngle] = useState<number>(0);
  const [ballAngle, setBallAngle] = useState<number>(0);
  const [ballRadius, setBallRadius] = useState<number>(102);

  const rafRef = useRef<number | null>(null);
  const wheelAngleRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const totalStake = useMemo(
    () => Number(Object.values(bets).reduce((sum, v) => sum + v, 0).toFixed(2)),
    [bets]
  );

  const remainingBalance = Math.max(0, Number((availableBalance - totalStake).toFixed(2)));

  const placeChip = (key: BetKey) => {
    if (spinning) return;
    const remaining = Number(Math.max(0, availableBalance - totalStake).toFixed(2));
    if (remaining <= 0) {
      onInsufficientBalance();
      return;
    }
    const toAdd = Number(Math.min(selectedChip, remaining).toFixed(2));
    if (toAdd <= 0) return;

    casinoSounds.chip();
    setBets((prev) => ({
      ...prev,
      [key]: Number(((prev[key] || 0) + toAdd).toFixed(2)),
    }));
  };

  const handleRebet = () => {
    if (spinning) return;
    const lastTotal = Object.values(lastBets).reduce((s, v) => s + v, 0);
    if (lastTotal <= 0) return;
    if (lastTotal > availableBalance) {
      onInsufficientBalance();
      return;
    }
    casinoSounds.chip();
    setBets(lastBets);
  };

  const handleSpin = () => {
    if (spinning || totalStake <= 0) return;
    if (availableBalance < totalStake) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(totalStake, 'Apuesta Ruleta Europea Pro')) return;

    casinoSounds.chip();
    const snapshot = { ...bets };
    setLastBets(snapshot);
    setSpinning(true);
    setLastWin(0);

    const winningNumber = secureInt(0, 36);
    const pocketIndex = WHEEL_NUMBERS.indexOf(winningNumber);

    const startWheel = wheelAngleRef.current;
    const wheelDelta = 1440 + secureInt(120, 420);
    const endWheel = startWheel + wheelDelta;

    const winningPocketLocalAngle = pocketIndex * POCKET_ANGLE;
    const finalPocketWorldAngle = (endWheel + winningPocketLocalAngle) % 360;

    const startBall = ballAngle % 360;
    const targetBall = finalPocketWorldAngle - 360 * 7;

    const durationMs = 4600;
    const startTime = performance.now();
    let lastTickSlot = 0;

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);

      const wheelEase = 1 - Math.pow(1 - t, 3.4);
      const ballEase = 1 - Math.pow(1 - t, 4.2);

      const curWheel = startWheel + (endWheel - startWheel) * wheelEase;
      const curBall = startBall + (targetBall - startBall) * ballEase;

      // Crisp pocket click sound as ball decelerates
      const curSlot = Math.floor(Math.abs(curBall) / 36);
      if (curSlot !== lastTickSlot && t < 0.94) {
        lastTickSlot = curSlot;
        casinoSounds.tick(Math.max(0, 4 - t * 4));
      }

      let curRadius = 136;
      if (t > 0.6) {
        const dropT = Math.min(1, (t - 0.6) / 0.34);
        const dropEase = 1 - Math.pow(1 - dropT, 2.6);
        const bounce = dropT > 0.65 && dropT < 0.98 ? Math.sin((dropT - 0.65) * Math.PI * 6) * (1 - dropT) * 9 : 0;
        curRadius = 136 - (136 - 101) * dropEase + bounce;
      }

      wheelAngleRef.current = curWheel;
      setWheelAngle(curWheel);
      setBallAngle(curBall);
      setBallRadius(curRadius);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        const payout = evaluateRoulettePayout(snapshot, winningNumber);
        setResult(winningNumber);
        setHistory((prev) => [winningNumber, ...prev].slice(0, 14));
        setLastWin(payout);
        if (payout > 0) {
          if (payout >= totalStake * 5) casinoSounds.bigWin();
          else casinoSounds.win();
          onCredit(payout, `Ruleta Europea (#${winningNumber})`);
        } else {
          casinoSounds.loss();
        }
        if (availableBalance - totalStake + payout < totalStake) {
          setBets({});
        }
        setSpinning(false);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  const ballPos = polarToCartesian(160, 160, ballRadius, ballAngle);

  return (
    <div className="space-y-4">
      {/* Top Showcase: Big Detailed Wheel + Live Result & History */}
      <div className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-2xl border border-[#252C38] bg-[radial-gradient(circle_at_top,#16202C_0%,#0B0E14_75%)] p-4 sm:p-5">
        <CasinoWinOverlay
          visible={!spinning && lastWin > 0}
          amount={lastWin}
          title={result !== null ? `NÚMERO ${result} GANADOR` : 'PREMIO RULETA'}
          tier={lastWin >= Math.max(1, totalStake) * 10 ? 'mega' : lastWin >= Math.max(1, totalStake) * 3 ? 'big' : 'win'}
        />
        {/* Giant Luxury European Wheel */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-[270px] h-[270px] sm:w-[310px] sm:h-[310px]">
            <svg viewBox="0 0 320 320" className="w-full h-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.75)]">
              <defs>
                <radialGradient id="woodRim" cx="50%" cy="50%" r="50%">
                  <stop offset="76%" stopColor="#3B1A0D" />
                  <stop offset="88%" stopColor="#6D3118" />
                  <stop offset="96%" stopColor="#2A1107" />
                  <stop offset="100%" stopColor="#120703" />
                </radialGradient>
                <radialGradient id="goldTurret" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#78350F" />
                </radialGradient>
                <radialGradient id="ivoryBall" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="65%" stopColor="#E2E8F0" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </radialGradient>
              </defs>

              {/* Outer Mahogany Bowl */}
              <circle cx="160" cy="160" r="156" fill="url(#woodRim)" stroke="#FFB300" strokeWidth="2.5" />
              {/* Ball Track Groove */}
              <circle cx="160" cy="160" r="136" fill="none" stroke="rgba(255,215,120,0.22)" strokeWidth="10" />
              <circle cx="160" cy="160" r="127" fill="#0B0E14" stroke="#B45309" strokeWidth="2" />

              {/* 8 Golden Diamond Deflectors on the Bowl */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const p = polarToCartesian(160, 160, 144, deg);
                return (
                  <circle key={deg} cx={p.x} cy={p.y} r="3" fill="#FCD34D" opacity="0.85" />
                );
              })}

              {/* Rotating Wheel Rotor (37 Pockets) */}
              <g transform={`rotate(${wheelAngle} 160 160)`}>
                {WHEEL_NUMBERS.map((num, idx) => {
                  const start = idx * POCKET_ANGLE - POCKET_ANGLE / 2;
                  const end = start + POCKET_ANGLE;
                  const color = pocketColor(num);
                  const fill =
                    color === 'green' ? '#059669' : color === 'red' ? '#C81E1E' : '#111827';
                  const isWinner = !spinning && result === num;
                  const labelPos = polarToCartesian(160, 160, 114, idx * POCKET_ANGLE);

                  return (
                    <g key={num}>
                      <path
                        d={wedgePath(160, 160, 82, 126, start, end)}
                        fill={fill}
                        stroke={isWinner ? '#FDE047' : '#D97706'}
                        strokeWidth={isWinner ? '2.2' : '0.8'}
                      />
                      {isWinner && (
                        <path
                          d={wedgePath(160, 160, 82, 126, start, end)}
                          fill="rgba(253,224,71,0.28)"
                        />
                      )}
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#FFFFFF"
                        fontSize="7.4"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${idx * POCKET_ANGLE} ${labelPos.x} ${labelPos.y})`}
                      >
                        {num}
                      </text>
                    </g>
                  );
                })}

                {/* Inner Pocket Ring & Spokes */}
                <circle cx="160" cy="160" r="82" fill="#171C26" stroke="#F59E0B" strokeWidth="2" />
                <circle cx="160" cy="160" r="70" fill="#0F141D" stroke="rgba(255,179,0,0.35)" strokeWidth="1" />
                {[0, 90, 180, 270].map((deg) => {
                  const p = polarToCartesian(160, 160, 62, deg);
                  return (
                    <line
                      key={deg}
                      x1="160"
                      y1="160"
                      x2={p.x}
                      y2={p.y}
                      stroke="url(#goldTurret)"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  );
                })}
                <circle cx="160" cy="160" r="24" fill="url(#goldTurret)" stroke="#FEF08A" strokeWidth="1.5" />
                <circle cx="160" cy="160" r="10" fill="#1E1B18" />
              </g>

              {/* Animated Ivory Ball */}
              <g>
                <circle
                  cx={ballPos.x}
                  cy={ballPos.y}
                  r={spinning ? 8.5 : 7}
                  fill="rgba(255,255,255,0.22)"
                />
                <circle
                  cx={ballPos.x}
                  cy={ballPos.y}
                  r="5.6"
                  fill="url(#ivoryBall)"
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                />
              </g>
            </svg>
          </div>
        </div>

        {/* Right Result Banner & Recent Numbers */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[#252C38] bg-[#14171D] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D8597] block">
                Estado de la Ruleta
              </span>
              {spinning ? (
                <p className="mt-1 text-sm sm:text-base font-black text-[#FFB300] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 animate-spin" /> Bola girando... ¡No va más!
                </p>
              ) : result !== null ? (
                <div className="flex items-center gap-2.5 mt-1">
                  <motion.span
                    key={result}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={cn(
                      'rounded-xl px-3.5 py-1.5 font-mono text-xl font-black text-white shadow-lg',
                      pocketColor(result) === 'green'
                        ? 'bg-emerald-600'
                        : pocketColor(result) === 'red'
                        ? 'bg-rose-600'
                        : 'bg-slate-800 border border-slate-500'
                    )}
                  >
                    {result}
                  </motion.span>
                  <div>
                    <p className="text-xs font-bold text-[#CBD3E1]">
                      {pocketColor(result) === 'green'
                        ? 'Cero Verde'
                        : pocketColor(result) === 'red'
                        ? 'Rojo'
                        : 'Negro'}{' '}
                      {result > 0 ? (result % 2 === 0 ? '· Par' : '· Impar') : ''}
                    </p>
                    {lastWin > 0 ? (
                      <p className="text-sm font-black text-[#00E676]">
                        ¡Ganaste {formatCurrency(lastWin)}!
                      </p>
                    ) : (
                      <p className="text-xs text-[#7D8597]">Sin premio esta ronda</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#9BA3B4] mt-1">
                  Coloca tus fichas en el tapete y gira la ruleta
                </p>
              )}
            </div>

            <div className="text-right">
              <span className="text-[10px] text-[#7D8597] block">Apostado en Mesa</span>
              <span className="font-mono text-lg font-black text-white">
                {formatCurrency(totalStake)}
              </span>
              <span className="block font-mono text-[10px] text-[#6B7280]">
                Restante: {formatCurrency(remainingBalance)}
              </span>
            </div>
          </div>

          {/* History Strip */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D8597]">
              Últimos Números
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {history.map((n, i) => (
                <span
                  key={`${n}-${i}`}
                  className={cn(
                    'h-8 w-8 rounded-lg flex items-center justify-center font-mono text-xs font-black text-white',
                    i === 0 && 'ring-2 ring-[#FFB300]',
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

          {/* Chip Selector & Spin CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3">
            <div className="flex items-center gap-1.5 flex-wrap">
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

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                disabled={spinning || Object.keys(lastBets).length === 0}
                onClick={handleRebet}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2A313E] bg-[#181B20] px-2.5 py-2 text-xs font-bold text-[#CBD3E1] hover:text-white cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Repetir
              </button>
              <button
                type="button"
                disabled={spinning || totalStake === 0}
                onClick={() => setBets({})}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2A313E] bg-[#181B20] px-2.5 py-2 text-xs font-bold text-[#CBD3E1] hover:text-[#FF4D5E] cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={spinning || totalStake === 0}
                onClick={handleSpin}
                className="rounded-xl bg-[#00E676] px-4 py-2.5 text-xs sm:text-sm font-black text-[#08120C] shadow-[0_6px_20px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-40"
              >
                {spinning ? 'Girando...' : `Girar (${formatCurrency(totalStake)})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Betting Felt */}
      <div className="rounded-2xl border border-[#14532D] bg-[#072619] p-3.5 sm:p-4 space-y-2.5 overflow-x-auto">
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
                    'h-10 rounded-md font-mono text-xs font-extrabold text-white relative flex flex-col items-center justify-center transition-all cursor-pointer border',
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
                'rounded-lg border border-white/15 py-2 text-xs font-extrabold text-white hover:brightness-115 cursor-pointer relative',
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
    </div>
  );
};
