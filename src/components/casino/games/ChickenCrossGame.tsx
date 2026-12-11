import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Flame, ShieldCheck } from 'lucide-react';
import { secureInt, secureRandom } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

type Difficulty = 'easy' | 'medium' | 'hard' | 'daredevil';

const DIFFICULTIES: Record<
  Difficulty,
  { label: string; crashChance: number; color: string; desc: string }
> = {
  easy: { label: 'Fácil', crashChance: 0.12, color: 'text-[#10B981]', desc: '12% riesgo / carril' },
  medium: { label: 'Medio', crashChance: 0.22, color: 'text-sky-400', desc: '22% riesgo / carril' },
  hard: { label: 'Difícil', crashChance: 0.35, color: 'text-[#D4A853]', desc: '35% riesgo / carril' },
  daredevil: { label: 'Extremo', crashChance: 0.5, color: 'text-[#EF4444]', desc: '50% riesgo · 1.98x' },
};

const TOTAL_LANES = 10;
const CHIPS = [1, 5, 10, 25, 50, 100];

type VehicleStyle = 'sport' | 'taxi' | 'truck' | 'police';
const LANE_VEHICLES: { style: VehicleStyle; color: string; speed: number }[] = [
  { style: 'sport', color: '#DC2626', speed: 1.65 },
  { style: 'taxi', color: '#F59E0B', speed: 2.15 },
  { style: 'truck', color: '#3B82F6', speed: 2.65 },
  { style: 'police', color: '#1E293B', speed: 1.5 },
  { style: 'sport', color: '#9333EA', speed: 1.85 },
  { style: 'truck', color: '#059669', speed: 2.45 },
  { style: 'taxi', color: '#EAB308', speed: 2.0 },
  { style: 'sport', color: '#EC4899', speed: 1.55 },
  { style: 'police', color: '#0F172A', speed: 1.7 },
  { style: 'truck', color: '#EA580C', speed: 2.35 },
];

type DeathCauseId = 'car' | 'trashcan' | 'rostizado' | 'bucket' | 'meteor' | 'ufo' | 'piano';

interface DeathCause {
  id: DeathCauseId;
  headline: (lane: number) => string;
}

const DEATH_CAUSES: DeathCause[] = [
  { id: 'car', headline: (lane) => `Lo atropelló un deportivo en el carril #${lane}` },
  { id: 'trashcan', headline: (lane) => `Le cayó un bote de basura del cielo en el carril #${lane}` },
  { id: 'rostizado', headline: (lane) => `Llegó el de la rosticería y lo hizo pollo rostizado en el carril #${lane}` },
  { id: 'bucket', headline: (lane) => `Lo metieron a una cubeta de pollo frito (PFC) en el carril #${lane}` },
  { id: 'meteor', headline: (lane) => `Le cayó un meteorito espacial en el carril #${lane}` },
  { id: 'ufo', headline: (lane) => `Un OVNI abdujo al pollo en el carril #${lane}` },
  { id: 'piano', headline: (lane) => `Le cayó un piano de cola en el carril #${lane}` },
];

const FEATHERS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  return {
    dx: Math.cos(angle) * (36 + (i % 3) * 18),
    dy: Math.sin(angle) * (32 + (i % 2) * 20) - 10,
    rot: (i * 65) % 360,
  };
});

function laneMultiplier(lane: number, crashChance: number): number {
  if (lane <= 0) return 1;
  const surviveProb = Math.pow(1 - crashChance, lane);
  return Number((0.99 / surviveProb).toFixed(2));
}

const DetailedVehicleSVG: React.FC<{
  style: VehicleStyle;
  color: string;
  goingDown: boolean;
}> = ({ style, color, goingDown }) => {
  const isTruck = style === 'truck';
  const isPolice = style === 'police';
  const isTaxi = style === 'taxi';

  return (
    <svg
      viewBox={isTruck ? '0 0 46 104' : '0 0 44 86'}
      className={cn(
        isTruck ? 'w-10 h-22' : 'w-9 h-18',
        'drop-shadow-[0_10px_12px_rgba(0,0,0,0.72)]',
        !goingDown && 'rotate-180'
      )}
    >
      <defs>
        <linearGradient id="headlightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Volumetric Headlight Cones */}
      <polygon
        points={isTruck ? '7,84 0,104 20,104 16,84' : '7,68 0,86 19,86 15,68'}
        fill="url(#headlightCone)"
      />
      <polygon
        points={isTruck ? '30,84 26,104 46,104 39,84' : '29,68 25,86 44,86 37,68'}
        fill="url(#headlightCone)"
      />

      {/* Tires */}
      <rect x="2" y="14" width="5" height="14" rx="2" fill="#090D16" />
      <rect x={isTruck ? 39 : 37} y="14" width="5" height="14" rx="2" fill="#090D16" />
      <rect x="2" y={isTruck ? 64 : 48} width="5" height="14" rx="2" fill="#090D16" />
      <rect x={isTruck ? 39 : 37} y={isTruck ? 64 : 48} width="5" height="14" rx="2" fill="#090D16" />

      {isTruck ? (
        <>
          {/* Cargo Box */}
          <rect x="6" y="4" width="34" height="54" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <line x1="23" y1="6" x2="23" y2="56" stroke="#CBD5E1" strokeWidth="1" />
          {/* Cab */}
          <rect x="7" y="60" width="32" height="24" rx="6" fill={color} stroke="rgba(255,255,255,0.25)" />
          <rect x="11" y="69" width="24" height="9" rx="2.5" fill="#0F172A" opacity="0.88" />
          <rect x="9" y="81" width="7" height="3" rx="1" fill="#FEF08A" />
          <rect x="30" y="81" width="7" height="3" rx="1" fill="#FEF08A" />
        </>
      ) : (
        <>
          {/* Car Chassis */}
          <rect x="6" y="6" width="32" height="64" rx="9" fill={color} stroke="rgba(255,255,255,0.24)" strokeWidth="1.2" />
          {/* Windshield & Cabin */}
          <rect x="10" y="18" width="24" height="34" rx="5" fill="#0F172A" opacity="0.86" />
          <rect x="12" y="24" width="20" height="18" rx="3" fill={isPolice ? '#FFFFFF' : color} opacity="0.94" />
          {/* Roof Details */}
          {isTaxi && (
            <rect x="16" y="30" width="12" height="5" rx="1.5" fill="#111827" stroke="#FEF08A" strokeWidth="0.9" />
          )}
          {isPolice && (
            <g>
              <rect x="13" y="30" width="9" height="4" rx="1" fill="#EF4444" />
              <rect x="22" y="30" width="9" height="4" rx="1" fill="#3B82F6" />
            </g>
          )}
          {/* Taillights & Headlights */}
          <rect x="9" y="6" width="8" height="3" rx="1" fill="#EF4444" />
          <rect x="27" y="6" width="8" height="3" rx="1" fill="#EF4444" />
          <rect x="9" y="67" width="8" height="3" rx="1" fill="#FEF08A" />
          <rect x="27" y="67" width="8" height="3" rx="1" fill="#FEF08A" />
        </>
      )}
    </svg>
  );
};

const LivingChickenSVG: React.FC<{ jumping?: boolean }> = ({ jumping }) => (
  <svg viewBox="0 0 52 52" className="w-12 h-12 drop-shadow-[0_8px_10px_rgba(0,0,0,0.65)]">
    {/* Legs */}
    <line
      x1="21"
      y1="35"
      x2={jumping ? '16' : '19'}
      y2={jumping ? '43' : '45'}
      stroke="#F59E0B"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <line
      x1="29"
      y1="35"
      x2={jumping ? '34' : '31'}
      y2={jumping ? '43' : '45'}
      stroke="#F59E0B"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Tail Feathers */}
    <path d="M12 24 L5 18 L9 27 L6 31 L14 30 Z" fill="#F1F5F9" />
    {/* Plump White Body */}
    <ellipse cx="24" cy="27" rx="13" ry="11.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
    {/* Flapping Wing */}
    <ellipse
      cx="20"
      cy={jumping ? '23' : '28'}
      rx="6"
      ry="4"
      fill="#F8FAFC"
      stroke="#CBD5E1"
      strokeWidth="1.1"
      transform={jumping ? 'rotate(-24 20 23)' : 'rotate(6 20 28)'}
    />
    {/* Red Comb */}
    <path d="M22 13 C22 8, 26 8, 26 13 C28 9, 32 11, 29 16 L21 16 Z" fill="#EF4444" />
    {/* Expressive Eye */}
    <circle cx="30" cy="21.5" r="2.6" fill="#0F172A" />
    <circle cx="30.8" cy="20.7" r="0.9" fill="#FFFFFF" />
    {/* Beak */}
    <polygon points="36,22.5 44,25.5 36,28.5" fill="#F59E0B" />
    {/* Red Wattle */}
    <circle cx="35" cy="29.5" r="2.5" fill="#EF4444" />
  </svg>
);

const CinematicDeathScene: React.FC<{ cause: DeathCauseId }> = ({ cause }) => {
  return (
    <div className="relative flex items-center justify-center w-20 h-20">
      {/* Exploding White Feathers for physical impacts */}
      {cause !== 'ufo' &&
        FEATHERS.map((f, i) => (
          <motion.div
            key={i}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: f.dx, y: f.dy, opacity: 0, scale: 0.4, rotate: f.rot }}
            transition={{ duration: 0.72, ease: 'easeOut' }}
            className="pointer-events-none absolute h-2.5 w-1.5 rounded-full bg-white shadow"
          />
        ))}

      {cause === 'meteor' && (
        <>
          {/* Scorched Crater + Shockwave */}
          <motion.div
            initial={{ scale: 0.2, opacity: 0.9 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="absolute h-12 w-12 rounded-full border-4 border-orange-400"
          />
          <div className="absolute h-14 w-14 rounded-full bg-black/75 border-2 border-orange-600/60" />
          <motion.svg
            initial={{ x: 75, y: -170, scale: 0.4 }}
            animate={{ x: 0, y: 0, scale: 1.1 }}
            transition={{ duration: 0.22, ease: 'easeIn' }}
            viewBox="0 0 60 60"
            className="relative z-10 w-16 h-16 drop-shadow-[0_0_20px_rgba(249,115,22,0.9)]"
          >
            <polygon points="32,2 58,18 38,34" fill="#F97316" opacity="0.8" />
            <polygon points="36,8 52,22 36,34" fill="#FDE047" opacity="0.9" />
            <circle cx="28" cy="36" r="15" fill="#7C2D12" stroke="#F97316" strokeWidth="2.5" />
            <circle cx="23" cy="32" r="3.5" fill="#431407" />
            <circle cx="33" cy="40" r="4" fill="#431407" />
          </motion.svg>
        </>
      )}

      {cause === 'ufo' && (
        <div className="relative flex flex-col items-center">
          {/* Glowing Tractor Beam */}
          <motion.div
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ duration: 0.28 }}
            style={{ transformOrigin: 'top' }}
            className="absolute -top-12 w-16 h-28 bg-gradient-to-b from-[#10B981]/65 via-[#10B981]/25 to-transparent [clip-path:polygon(30%_0%,70%_0%,100%_100%,0%_100%)]"
          />
          {/* Saucer hovering above */}
          <motion.svg
            initial={{ y: -90, opacity: 0 }}
            animate={{ y: -38, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            viewBox="0 0 64 32"
            className="relative z-20 w-16 h-8 drop-shadow-[0_0_16px_rgba(16,185,129,0.85)]"
          >
            <ellipse cx="32" cy="14" rx="13" ry="9" fill="#38BDF8" opacity="0.85" />
            <ellipse cx="32" cy="18" rx="28" ry="8" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="16" cy="18" r="2.2" fill="#00E676" />
            <circle cx="32" cy="20" r="2.2" fill="#FACC15" />
            <circle cx="48" cy="18" r="2.2" fill="#00E676" />
          </motion.svg>
          {/* Chicken levitating & spinning up into the UFO */}
          <motion.div
            initial={{ y: 8, scale: 1, rotate: 0, opacity: 1 }}
            animate={{ y: -36, scale: 0.25, rotate: 540, opacity: 0 }}
            transition={{ duration: 1.05, ease: 'easeIn' }}
            className="relative z-10 -mt-3"
          >
            <LivingChickenSVG jumping />
          </motion.div>
        </div>
      )}

      {cause === 'rostizado' && (
        <motion.div
          initial={{ scale: 0.3, rotate: -140 }}
          animate={{ scale: 1.1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
          className="relative z-10"
        >
          <svg viewBox="0 0 64 64" className="w-16 h-16 drop-shadow-[0_0_18px_rgba(249,115,22,0.8)]">
            <motion.path
              animate={{ scaleY: [1, 1.18, 0.94, 1] }}
              transition={{ duration: 0.45, repeat: Infinity }}
              d="M10 56 Q20 34 30 48 Q38 30 48 48 Q54 38 56 56 Z"
              fill="#F97316"
            />
            <path d="M18 56 Q26 42 32 50 Q38 40 46 56 Z" fill="#FACC15" />
            <line x1="4" y1="30" x2="60" y2="30" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="32" cy="30" rx="16" ry="12" fill="#B45309" stroke="#F59E0B" strokeWidth="1.8" />
            <ellipse cx="28" cy="25" rx="6" ry="3.5" fill="#FBBF24" opacity="0.55" />
          </svg>
        </motion.div>
      )}

      {cause === 'bucket' && (
        <motion.div
          initial={{ y: -150, scaleX: 0.8, scaleY: 1.25 }}
          animate={{ y: 0, scaleX: [1.2, 0.92, 1], scaleY: [0.8, 1.08, 1] }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative z-10"
        >
          <svg viewBox="0 0 60 66" className="w-16 h-16 drop-shadow-[0_10px_16px_rgba(220,38,38,0.6)]">
            <ellipse cx="22" cy="17" rx="7" ry="9" fill="#D97706" transform="rotate(-18 22 17)" />
            <ellipse cx="38" cy="17" rx="7" ry="9" fill="#B45309" transform="rotate(18 38 17)" />
            <ellipse cx="30" cy="14" rx="7" ry="8" fill="#F59E0B" />
            <polygon points="10,22 50,22 44,60 16,60" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
            <polygon points="19,22 25,22 23,60 19,60" fill="#FFFFFF" />
            <polygon points="35,22 41,22 41,60 37,60" fill="#FFFFFF" />
            <rect x="15" y="34" width="30" height="14" rx="3" fill="#111827" />
            <text x="30" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">PFC</text>
          </svg>
        </motion.div>
      )}

      {cause === 'trashcan' && (
        <motion.div
          initial={{ y: -160, rotate: -30 }}
          animate={{ y: 0, rotate: [0, -10, 7, 0] }}
          transition={{ type: 'spring', stiffness: 360, damping: 14 }}
          className="relative z-10"
        >
          <svg viewBox="0 0 60 60" className="w-16 h-16 drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)]">
            <rect x="14" y="18" width="32" height="34" rx="4" fill="#64748B" stroke="#CBD5E1" strokeWidth="1.8" />
            <line x1="22" y1="23" x2="22" y2="46" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="30" y1="23" x2="30" y2="46" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="38" y1="23" x2="38" y2="46" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="10" y="10" width="40" height="6" rx="2.5" fill="#94A3B8" stroke="#E2E8F0" transform="rotate(-14 30 13)" />
            <text x="30" y="57" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDE047">¡BONK!</text>
          </svg>
        </motion.div>
      )}

      {cause === 'piano' && (
        <motion.div
          initial={{ y: -170, scaleY: 1.2 }}
          animate={{ y: 0, scaleY: [0.75, 1.08, 1] }}
          transition={{ duration: 0.28, ease: 'easeIn' }}
          className="relative z-10"
        >
          <svg viewBox="0 0 64 58" className="w-16 h-16 drop-shadow-[0_10px_16px_rgba(0,0,0,0.85)]">
            <rect x="8" y="16" width="48" height="30" rx="5" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.8" />
            <rect x="12" y="36" width="40" height="8" rx="1.5" fill="#FFFFFF" />
            {[16, 22, 30, 36, 44].map((x) => (
              <rect key={x} x={x} y="36" width="3.5" height="5" fill="#0F172A" />
            ))}
            <circle cx="14" cy="10" r="2.2" fill="#FDE047" />
            <circle cx="50" cy="11" r="2.2" fill="#38BDF8" />
          </svg>
        </motion.div>
      )}

      {cause === 'car' && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1.1, opacity: 1 }}
          className="relative z-10 flex flex-col items-center"
        >
          <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-[0_0_16px_rgba(239,68,68,0.8)]">
            <polygon
              points="32,4 40,22 60,18 46,34 58,52 38,44 32,60 26,44 6,52 18,34 4,18 24,22"
              fill="#EF4444"
              stroke="#FEF08A"
              strokeWidth="2.2"
            />
            <circle cx="32" cy="32" r="8" fill="#FEF08A" />
          </svg>
        </motion.div>
      )}
    </div>
  );
};

export const ChickenCrossGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [phase, setPhase] = useState<'idle' | 'playing' | 'splat' | 'cashed'>('idle');
  const [activeBet, setActiveBet] = useState<number>(0);
  const [currentLane, setCurrentLane] = useState<number>(0);
  const [hitLane, setHitLane] = useState<number | null>(null);
  const [deathCause, setDeathCause] = useState<DeathCause | null>(null);
  const [jumping, setJumping] = useState<boolean>(false);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [lastWin, setLastWin] = useState<number>(0);

  const cfg = DIFFICULTIES[difficulty];
  const currentMult = useMemo(
    () => laneMultiplier(currentLane, cfg.crashChance),
    [currentLane, cfg.crashChance]
  );
  const nextMult = useMemo(
    () => laneMultiplier(currentLane + 1, cfg.crashChance),
    [currentLane, cfg.crashChance]
  );

  const handleStart = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, `Apuesta Pollo Cruza la Calle (${cfg.label})`)) return;

    casinoSounds.chip();
    setActiveBet(bet);
    setCurrentLane(0);
    setHitLane(null);
    setDeathCause(null);
    setLastWin(0);
    setPhase('playing');
  };

  const handleCrossNextLane = () => {
    if (phase !== 'playing' || jumping) return;
    const nextLane = currentLane + 1;
    const roll = secureRandom();

    // Trigger physical parabolic jump animation
    setJumping(true);
    setCurrentLane(nextLane);
    window.setTimeout(() => setJumping(false), 320);

    if (roll < cfg.crashChance) {
      const randomCause = DEATH_CAUSES[secureInt(0, DEATH_CAUSES.length - 1)];
      window.setTimeout(() => {
        casinoSounds.pop();
        setHitLane(nextLane);
        setDeathCause(randomCause);
        setShakeKey((k) => k + 1);
        setPhase('splat');
      }, 170);
      return;
    }

    casinoSounds.hop();
    if (nextLane >= TOTAL_LANES) {
      const maxMult = laneMultiplier(TOTAL_LANES, cfg.crashChance);
      const payout = Number((activeBet * maxMult).toFixed(2));
      casinoSounds.bigWin();
      onCredit(payout, `Pollo Cruza la Calle (${maxMult.toFixed(2)}x)`);
      setLastWin(payout);
      setPhase('cashed');
    }
  };

  const handleCashOut = () => {
    if (phase !== 'playing' || currentLane === 0) return;
    const payout = Number((activeBet * currentMult).toFixed(2));
    casinoSounds.win();
    onCredit(payout, `Pollo Cruza la Calle (${currentMult.toFixed(2)}x)`);
    setLastWin(payout);
    setPhase('cashed');
  };

  // Continuous horizontal X% position of our persistent chicken across all 11 columns (0 = sidewalk, 1..10 = lanes)
  const chickenLeftPct = ((currentLane + 0.5) / 11) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#11141A] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs font-semibold text-[#10B981]">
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
            disabled={phase === 'playing'}
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C10] pl-7 pr-14 py-2.5 font-mono text-base font-bold text-white focus:border-white/[0.2] focus:outline-none disabled:opacity-50"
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
              disabled={phase === 'playing'}
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                  : 'border-white/[0.06] bg-[#161A22] text-[#CBD5E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#9CA3AF] block">Dificultad</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                disabled={phase === 'playing'}
                onClick={() => setDifficulty(d)}
                className={cn(
                  'rounded-xl border p-2 text-left transition-all cursor-pointer disabled:opacity-40',
                  difficulty === d
                    ? 'border-[#D4A853] bg-[#D4A853]/12 text-white'
                    : 'border-white/[0.06] bg-[#0A0C10] text-[#9CA3AF]'
                )}
              >
                <span className={cn('block text-xs font-bold', DIFFICULTIES[d].color)}>
                  {DIFFICULTIES[d].label}
                </span>
                <span className="text-[10px] text-[#6B7280]">{DIFFICULTIES[d].desc}</span>
              </button>
            ))}
          </div>
        </div>

        {phase === 'playing' ? (
          <div className="space-y-2">
            <button
              type="button"
              disabled={jumping}
              onClick={handleCrossNextLane}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#10B981] py-3 text-sm font-bold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer disabled:opacity-60"
            >
              Saltar al Carril #{currentLane + 1} ({nextMult.toFixed(2)}x)
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentLane === 0 || jumping}
              onClick={handleCashOut}
              className="w-full rounded-xl bg-[#D4A853] py-2.5 text-xs sm:text-sm font-bold text-[#0A0C10] hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {currentLane === 0
                ? 'Cruza 1 carril para retirar'
                : `Retirar ${formatCurrency(activeBet * currentMult)} (${currentMult.toFixed(2)}x)`}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="w-full rounded-xl bg-[#10B981] py-3 text-sm font-bold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer"
          >
            Iniciar Cruce ({formatCurrency(bet)})
          </button>
        )}
      </div>

      {/* Right Living Highway Game Viewport with Camera Impact Shake */}
      <motion.div
        key={shakeKey}
        animate={shakeKey > 0 ? { x: [-8, 8, -5, 5, -2, 2, 0] } : undefined}
        transition={{ duration: 0.35 }}
        className="lg:col-span-8 relative rounded-2xl border border-white/[0.07] bg-[#0B0E14] p-4 flex flex-col justify-between gap-3 overflow-hidden"
      >
        <CasinoWinOverlay
          visible={phase === 'cashed' && lastWin > 0}
          amount={lastWin}
          title="CRUCE EXITOSO"
          subtitle={`Multiplicador ${currentMult.toFixed(2)}x`}
          tier={currentMult >= 5 ? 'big' : 'win'}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[28px]">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            Carril {currentLane} / {TOTAL_LANES}
          </span>
          {phase === 'cashed' && (
            <span className="rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 px-3 py-1 text-xs font-bold text-[#10B981]">
              Pollo a salvo · Ganaste {formatCurrency(lastWin)} ({currentMult.toFixed(2)}x)
            </span>
          )}
          {phase === 'splat' && hitLane !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/40 px-3 py-1 text-xs font-bold text-[#FCA5A5]">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              {deathCause ? deathCause.headline(hitLane) : `¡Eliminado en el carril #${hitLane}!`}
            </span>
          )}
        </div>

        <div className="overflow-x-auto no-scrollbar pb-1">
          <div className="relative w-full min-w-[540px] h-[300px] rounded-xl overflow-hidden border border-white/[0.08] shadow-2xl">
            {/* 11-Column Road Grid */}
            <div className="grid grid-cols-11 h-full">
              {/* Green Sidewalk Start */}
              <div className="relative bg-gradient-to-b from-[#0E462C] via-[#125B39] to-[#0A3823] border-r-4 border-slate-300/75 flex flex-col items-center justify-between py-3 px-1">
                <span className="rounded bg-black/50 px-1.5 py-0.5 text-[8px] font-bold uppercase text-emerald-200">
                  INICIO
                </span>
                <span className="font-mono text-[10px] font-bold text-emerald-200">1.00x</span>
              </div>

              {/* 10 Asphalt Lanes */}
              {Array.from({ length: TOTAL_LANES }).map((_, idx) => {
                const laneNum = idx + 1;
                const mult = laneMultiplier(laneNum, cfg.crashChance);
                const passed = currentLane >= laneNum && hitLane !== laneNum;
                const isNext = phase === 'playing' && currentLane + 1 === laneNum;
                const isHit = hitLane === laneNum;
                const veh = LANE_VEHICLES[idx % LANE_VEHICLES.length];
                const goingDown = idx % 2 === 0;

                return (
                  <button
                    key={laneNum}
                    type="button"
                    disabled={!isNext || jumping}
                    onClick={handleCrossNextLane}
                    className={cn(
                      'relative border-r border-dashed border-amber-300/30 flex flex-col items-center justify-between py-3 px-1 overflow-hidden transition-colors',
                      isHit
                        ? 'bg-[#2D1217]'
                        : passed
                        ? 'bg-[#14221E]'
                        : isNext
                        ? 'bg-[#1F2532] hover:bg-[#272F40] cursor-pointer shadow-[inset_0_0_22px_rgba(212,168,83,0.22)]'
                        : 'bg-[#151921]'
                    )}
                  >
                    {/* Animated Road Barrier Gate that drops down once lane is cleared */}
                    <AnimatePresence>
                      {passed && (
                        <motion.div
                          initial={{ y: -40, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                          className="relative z-10 w-full px-0.5"
                        >
                          <div className="h-3.5 w-full rounded-sm bg-[repeating-linear-gradient(45deg,#F59E0B,#F59E0B_5px,#111827_5px,#111827_10px)] border border-amber-300/70 shadow" />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {!passed && (
                      <span className="relative z-10 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#9CA3AF]">
                        #{laneNum}
                      </span>
                    )}

                    {/* Skid marks on car crash */}
                    {isHit && deathCause?.id === 'car' && (
                      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 flex gap-4 h-36 opacity-55">
                        <div className="w-1 h-full bg-black/80" />
                        <div className="w-1 h-full bg-black/80" />
                      </div>
                    )}

                    {/* Moving Detailed SVG Vehicle */}
                    {!passed && !(isHit && deathCause && deathCause.id !== 'car') && (
                      <motion.div
                        animate={
                          isHit && deathCause?.id === 'car'
                            ? { y: 112 }
                            : { y: goingDown ? [-110, 340] : [340, -110] }
                        }
                        transition={
                          isHit && deathCause?.id === 'car'
                            ? { duration: 0.16, ease: 'easeOut' }
                            : {
                                duration: veh.speed,
                                repeat: Infinity,
                                ease: 'linear',
                                delay: idx * 0.27,
                              }
                        }
                        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
                      >
                        <DetailedVehicleSVG
                          style={veh.style}
                          color={veh.color}
                          goingDown={goingDown}
                        />
                      </motion.div>
                    )}

                    {/* Center Golden Manhole Multiplier Marker */}
                    <div className="relative z-10 flex items-center justify-center h-12">
                      {currentLane !== laneNum && (
                        <div
                          className={cn(
                            'h-10 w-10 rounded-full border flex items-center justify-center font-mono text-[9px] font-bold transition-all',
                            passed
                              ? 'border-[#10B981]/60 bg-[#10B981]/15 text-[#10B981]'
                              : isNext
                              ? 'border-[#D4A853] bg-[#D4A853]/20 text-[#FDE68A] scale-105'
                              : 'border-white/10 bg-black/45 text-[#9CA3AF]'
                          )}
                        >
                          {mult}x
                        </div>
                      )}
                    </div>

                    <span
                      className={cn(
                        'relative z-10 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold',
                        passed
                          ? 'bg-[#10B981] text-[#06130E]'
                          : isNext
                          ? 'bg-[#D4A853] text-[#0A0C10]'
                          : 'bg-black/60 text-[#CBD5E1]'
                      )}
                    >
                      {mult}x
                    </span>
                  </button>
                );
              })}
            </div>

            {/* PERSISTENT CONTINUOUSLY-ANIMATED CHICKEN LAYER (Real parabolic jump across lanes!) */}
            <motion.div
              animate={{ left: `${chickenLeftPct}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center justify-center"
            >
              {phase === 'splat' && deathCause ? (
                <CinematicDeathScene cause={deathCause.id} />
              ) : (
                <div className="relative flex flex-col items-center">
                  {/* Dynamic Ground Shadow (shrinks while jumping high!) */}
                  <motion.div
                    animate={
                      jumping
                        ? { scale: [1, 0.5, 1], opacity: [0.55, 0.2, 0.55] }
                        : { scale: 1, opacity: 0.5 }
                    }
                    transition={{ duration: 0.32 }}
                    className="absolute -bottom-1 h-3 w-9 rounded-full bg-black/70 blur-[2px]"
                  />

                  {/* Parabolic Jump Arc + Squash & Stretch */}
                  <motion.div
                    animate={
                      jumping
                        ? {
                            y: [0, -34, 0],
                            scaleX: [1, 1.14, 0.9, 1],
                            scaleY: [1, 0.88, 1.14, 1],
                          }
                        : { y: [0, -4, 0] }
                    }
                    transition={
                      jumping
                        ? { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
                        : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                    }
                  >
                    <LivingChickenSVG jumping={jumping} />
                  </motion.div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
