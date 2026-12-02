import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type RiskLevel = 'low' | 'medium' | 'high';
type RowCount = 8 | 12 | 16;

interface ActiveBall {
  id: string;
  path: { x: number; y: number }[];
  progress: number; // 0..(path.length - 1)
  slotIndex: number;
  mult: number;
  bet: number;
}

const CHIPS = [1, 5, 10, 25, 50, 100];

const MULTIPLIER_TABLES: Record<RowCount, Record<RiskLevel, number[]>> = {
  8: {
    low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
    medium: [13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
    high: [29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
  },
  12: {
    low: [10, 3, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3, 10],
    medium: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    high: [76, 18, 5, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 5, 18, 76],
  },
  16: {
    low: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
    medium: [58, 15, 7, 4, 1.9, 1.2, 0.9, 0.7, 0.3, 0.7, 0.9, 1.2, 1.9, 4, 7, 15, 58],
    high: [130, 26, 9, 4, 2, 0.8, 0.4, 0.2, 0.2, 0.2, 0.4, 0.8, 2, 4, 9, 26, 130],
  },
};

const SVG_W = 540;
const SVG_H = 380;

export const PlinkoGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [rows, setRows] = useState<RowCount>(12);
  const [risk, setRisk] = useState<RiskLevel>('medium');
  const [balls, setBalls] = useState<ActiveBall[]>([]);
  const [litBucket, setLitBucket] = useState<number | null>(null);
  const [history, setHistory] = useState<{ mult: number; payout: number }[]>([]);

  const ballsRef = useRef<ActiveBall[]>([]);
  const rafRef = useRef<number | null>(null);
  const onCreditRef = useRef(onCredit);

  useEffect(() => {
    onCreditRef.current = onCredit;
  }, [onCredit]);

  const multipliers = useMemo(() => MULTIPLIER_TABLES[rows][risk], [rows, risk]);

  // Compute peg coordinates for the pyramid
  const geometry = useMemo(() => {
    const topY = 26;
    const bottomY = SVG_H - 48;
    const rowStepY = (bottomY - topY) / rows;
    const maxCols = rows + 2;
    const spacingX = (SVG_W - 60) / maxCols;

    const pegs: { x: number; y: number; r: number; c: number }[] = [];
    for (let r = 0; r < rows; r++) {
      const count = r + 3;
      const rowWidth = (count - 1) * spacingX;
      const startX = (SVG_W - rowWidth) / 2;
      for (let c = 0; c < count; c++) {
        pegs.push({
          x: startX + c * spacingX,
          y: topY + r * rowStepY,
          r,
          c,
        });
      }
    }

    const bucketCount = rows + 1;
    const bucketsRowWidth = (bucketCount - 1) * spacingX;
    const bucketStartX = (SVG_W - bucketsRowWidth) / 2;
    const buckets = Array.from({ length: bucketCount }).map((_, idx) => ({
      x: bucketStartX + idx * spacingX,
      y: bottomY + 14,
      width: Math.max(22, spacingX - 4),
    }));

    return { pegs, buckets, topY, rowStepY, spacingX };
  }, [rows]);

  // Continuous 60fps animation loop for all active Plinko balls
  useEffect(() => {
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (ballsRef.current.length > 0) {
        const remaining: ActiveBall[] = [];
        for (const ball of ballsRef.current) {
          const nextProg = ball.progress + dt * 7.2;
          if (nextProg >= ball.path.length - 1) {
            const payout = Number((ball.bet * ball.mult).toFixed(2));
            if (payout > 0) {
              onCreditRef.current(payout, `Plinko Drops (${ball.mult}x)`);
            }
            setLitBucket(ball.slotIndex);
            setHistory((prev) => [{ mult: ball.mult, payout }, ...prev].slice(0, 12));
          } else {
            remaining.push({ ...ball, progress: nextProg });
          }
        }
        ballsRef.current = remaining;
        setBalls(remaining);
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleDropBall = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Plinko Drops')) return;

    // Generate authentic binomial path (left or right at each of `rows` rows)
    let rightSteps = 0;
    const path: { x: number; y: number }[] = [{ x: SVG_W / 2, y: 8 }];

    for (let r = 0; r < rows; r++) {
      const goRight = secureRandom() >= 0.5 ? 1 : 0;
      rightSteps += goRight;
      const offsetCols = rightSteps - (r + 1) / 2;
      const jitter = (secureRandom() - 0.5) * 4;
      path.push({
        x: SVG_W / 2 + offsetCols * geometry.spacingX + jitter,
        y: geometry.topY + (r + 0.55) * geometry.rowStepY,
      });
    }

    const bucket = geometry.buckets[rightSteps];
    path.push({ x: bucket.x, y: bucket.y });

    const newBall: ActiveBall = {
      id: `plk_${Date.now()}_${Math.random()}`,
      path,
      progress: 0,
      slotIndex: rightSteps,
      mult: multipliers[rightSteps],
      bet,
    };

    ballsRef.current = [...ballsRef.current, newBall];
    setBalls(ballsRef.current);
  };

  const getBallXY = (ball: ActiveBall) => {
    const i = Math.min(ball.path.length - 2, Math.floor(ball.progress));
    const frac = ball.progress - i;
    const p1 = ball.path[i];
    const p2 = ball.path[i + 1];
    // Parabolic bounce arc between pegs
    const bounceLift = Math.sin(frac * Math.PI) * 7;
    return {
      x: p1.x + (p2.x - p1.x) * frac,
      y: p1.y + (p2.y - p1.y) * frac - bounceLift,
    };
  };

  const bucketColor = (mult: number) => {
    if (mult >= 10) return '#FF4D5E';
    if (mult >= 2) return '#FFB300';
    if (mult >= 1) return '#00E676';
    return '#334155';
  };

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
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-[#2B3240] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-base font-extrabold text-white focus:border-[#00E676] focus:outline-none"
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
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        {/* Risk Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#9BA3B4] block">Nivel de Riesgo</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'low', label: 'Bajo' },
                { id: 'medium', label: 'Medio' },
                { id: 'high', label: 'Alto' },
              ] as { id: RiskLevel; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={balls.length > 0}
                onClick={() => setRisk(r.id)}
                className={cn(
                  'rounded-xl border py-2 text-xs font-extrabold transition-all cursor-pointer disabled:opacity-40',
                  risk === r.id
                    ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300]'
                    : 'border-[#252B37] bg-[#0F1115] text-[#8C95A6]'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Rows Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#9BA3B4] block">Filas de Pines</span>
          <div className="grid grid-cols-3 gap-1.5">
            {([8, 12, 16] as RowCount[]).map((rc) => (
              <button
                key={rc}
                type="button"
                disabled={balls.length > 0}
                onClick={() => setRows(rc)}
                className={cn(
                  'rounded-xl border py-2 font-mono text-xs font-extrabold transition-all cursor-pointer disabled:opacity-40',
                  rows === rc
                    ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                    : 'border-[#252B37] bg-[#0F1115] text-[#8C95A6]'
                )}
              >
                {rc} Filas
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDropBall}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          Soltar Bola ({formatCurrency(bet)})
        </button>

        <p className="text-[11px] text-[#7D8597] text-center">
          Puedes presionar varias veces seguidas para soltar múltiples bolas simultáneas.
        </p>
      </div>

      {/* Right Plinko Pyramid Board */}
      <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[#0B0E14] p-4 flex flex-col justify-between gap-2">
        {/* Recent Drops Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-h-[26px]">
          {history.length === 0 ? (
            <span className="text-[11px] text-[#6E7687]">
              Suelta una bola para ver los multiplicadores caer en tiempo real
            </span>
          ) : (
            history.map((h, i) => (
              <span
                key={i}
                style={{ backgroundColor: `${bucketColor(h.mult)}25`, color: bucketColor(h.mult) }}
                className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-black"
              >
                {h.mult}x
              </span>
            ))
          )}
        </div>

        {/* SVG Peg Pyramid */}
        <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-[330px] sm:h-[360px]">
          {/* Pegs */}
          {geometry.pegs.map((peg, idx) => (
            <circle
              key={idx}
              cx={peg.x}
              cy={peg.y}
              r={rows === 16 ? 3 : 4}
              fill="#CBD5E1"
              opacity="0.88"
            />
          ))}

          {/* Multiplier Buckets */}
          {geometry.buckets.map((b, idx) => {
            const mult = multipliers[idx];
            const fill = bucketColor(mult);
            const isLit = litBucket === idx;
            return (
              <g key={idx}>
                <rect
                  x={b.x - b.width / 2}
                  y={b.y - 11}
                  width={b.width}
                  height={24}
                  rx="5"
                  fill={fill}
                  opacity={isLit ? 1 : 0.85}
                  stroke={isLit ? '#FFFFFF' : 'none'}
                  strokeWidth={isLit ? '1.8' : '0'}
                />
                <text
                  x={b.x}
                  y={b.y + 1.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={mult >= 1 ? '#08120C' : '#E2E8F0'}
                  fontSize={rows === 16 ? '7.5' : '9'}
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  {mult}x
                </text>
              </g>
            );
          })}

          {/* Active Bouncing Energy Balls */}
          {balls.map((ball) => {
            const pos = getBallXY(ball);
            return (
              <g key={ball.id}>
                <circle cx={pos.x} cy={pos.y} r="9" fill="rgba(0,230,118,0.28)" />
                <circle cx={pos.x} cy={pos.y} r="5.5" fill="#00E676" stroke="#FFFFFF" strokeWidth="1.2" />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
