import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowLeftRight,
  Box,
  Flag,
  Flame,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import { oddsService } from '../../services/oddsService';
import type { EventDetailSummary, RealTimelineItem, SportEvent } from '../../types';
import { cn } from '../../utils/formatters';
import { SportArenaCanvas } from './SportArenaCanvas';

interface MatchTracker2DProps {
  event: SportEvent;
  summary?: EventDetailSummary | null;
}

interface PitchPoint {
  x: number; // 0-100
  y: number; // 0-100
}

type AlertStyle = 'goal' | 'yellow' | 'red' | 'corner' | 'throw_in' | 'sub' | 'shot';

interface CenterAlert {
  id: string;
  style: AlertStyle;
  title: string;
  subtitle: string;
  clock: string;
  teamLabel: string;
}

interface BallMoveState {
  id: string;
  from: PitchPoint;
  to: PitchPoint;
  curved: boolean;
  curveBend: number;
  strokeColor: string;
  zone: 'home_danger' | 'away_danger' | 'home_attack' | 'away_attack' | 'midfield';
  activeSide: 'home' | 'away';
  holderTeamShort: string;
  holderTeamColor: string;
  holderPlayer: string;
  statusText: string;
}

interface QuickPreviewButton {
  label: string;
  colorCls: string;
  item: (homeName: string, awayName: string, clock: string) => RealTimelineItem;
}

function getSportPreviewButtons(sportId: SportEvent['sportId']): QuickPreviewButton[] {
  switch (sportId) {
    case 'basketball':
      return [
        {
          label: '🏀 Triple (+3)',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡TRIPLE desde la esquina de ${h}! (+3)`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '🙌 Saque Lateral',
          colorCls: 'border-teal-400/30 bg-teal-400/10 text-teal-300 hover:bg-teal-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Saque lateral en campo ofensivo para ${h}`, type: 'throw_in', teamSide: 'home' }),
        },
        {
          label: '🔥 Volcada',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡Volcada en contraataque de ${a}! (+2)`, type: 'shot', teamSide: 'away', scoringPlay: true }),
        },
        {
          label: '⚠️ Falta',
          colorCls: 'border-[#FF4D5E]/30 bg-[#FF4D5E]/10 text-[#FF4D5E] hover:bg-[#FF4D5E]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Falta personal · 2 tiros libres para ${a}`, type: 'yellow_card', teamSide: 'away' }),
        },
      ];
    case 'nfl':
      return [
        {
          label: '🏈 Touchdown',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡TOUCHDOWN de ${h}! Pase de 34 yardas a la zona de anotación`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '🎯 Gol de Campo',
          colorCls: 'border-sky-400/30 bg-sky-400/10 text-sky-300 hover:bg-sky-400/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡Gol de Campo bueno de 48 yardas para ${a}! (+3)`, type: 'shot', teamSide: 'away', scoringPlay: true }),
        },
        {
          label: '🚩 Pañuelo',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Castigo · Interferencia de pase en contra de ${a}`, type: 'yellow_card', teamSide: 'away' }),
        },
        {
          label: '⚡ 1st & 10',
          colorCls: 'border-purple-400/30 bg-purple-400/10 text-purple-300 hover:bg-purple-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Pase completo de ${h} · Primero y Diez en zona roja`, type: 'corner', teamSide: 'home' }),
        },
      ];
    case 'baseball':
      return [
        {
          label: '⚾ Home Run',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡HOME RUN por el jardín central para ${h}!`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '💥 Doblete',
          colorCls: 'border-sky-400/30 bg-sky-400/10 text-sky-300 hover:bg-sky-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Línea sólida al jardín derecho · Doblete de ${h}`, type: 'corner', teamSide: 'home' }),
        },
        {
          label: '🔥 Ponche',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡STRIKEOUT tirándole! Recta a 99 mph de ${a}`, type: 'shot', teamSide: 'away' }),
        },
        {
          label: '🔄 Cambio Pitcher',
          colorCls: 'border-purple-400/30 bg-purple-400/10 text-purple-300 hover:bg-purple-400/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Relevo en la lomita para ${a}`, type: 'sub', teamSide: 'away' }),
        },
      ];
    case 'tennis':
      return [
        {
          label: '🎾 Ace',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡ACE a 212 km/h de ${h}!`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '⚡ Winner',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Derecha cruzada ganadora de ${a}`, type: 'shot', teamSide: 'away' }),
        },
        {
          label: '🚩 Break Point',
          colorCls: 'border-sky-400/30 bg-sky-400/10 text-sky-300 hover:bg-sky-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Oportunidad de quiebre para ${h}`, type: 'corner', teamSide: 'home' }),
        },
        {
          label: '⚠️ Doble Falta',
          colorCls: 'border-[#FF4D5E]/30 bg-[#FF4D5E]/10 text-[#FF4D5E] hover:bg-[#FF4D5E]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Doble falta en el servicio de ${a}`, type: 'yellow_card', teamSide: 'away' }),
        },
      ];
    case 'mma':
    case 'boxing':
      return [
        {
          label: '🥊 Knockdown',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡KNOCKDOWN! Derechazo limpio de ${h}`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '💥 Golpe Poder',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Combinación conectada por ${a}`, type: 'shot', teamSide: 'away' }),
        },
        {
          label: '⚠️ Advertencia',
          colorCls: 'border-[#FF4D5E]/30 bg-[#FF4D5E]/10 text-[#FF4D5E] hover:bg-[#FF4D5E]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Advertencia del réferi a ${a}`, type: 'yellow_card', teamSide: 'away' }),
        },
      ];
    case 'football':
    default:
      return [
        {
          label: '⚽ Gol',
          colorCls: 'border-[#00E676]/30 bg-[#00E676]/10 text-[#00E676] hover:bg-[#00E676]/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `¡GOL de ${h}! Disparo colocado al ángulo`, type: 'goal', teamSide: 'home', scoringPlay: true }),
        },
        {
          label: '🙌 Banda',
          colorCls: 'border-teal-400/30 bg-teal-400/10 text-teal-300 hover:bg-teal-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Saque de banda en zona ofensiva para ${h}`, type: 'throw_in', teamSide: 'home' }),
        },
        {
          label: '🚩 Córner',
          colorCls: 'border-sky-400/30 bg-sky-400/10 text-sky-300 hover:bg-sky-400/20',
          item: (h, _, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Tiro de esquina cerrado al área · ${h}`, type: 'corner', teamSide: 'home' }),
        },
        {
          label: '🟨 Tarjeta',
          colorCls: 'border-[#FFB300]/30 bg-[#FFB300]/10 text-[#FFB300] hover:bg-[#FFB300]/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Tarjeta amarilla por falta táctica · ${a}`, type: 'yellow_card', teamSide: 'away' }),
        },
        {
          label: '🔄 Cambio',
          colorCls: 'border-purple-400/30 bg-purple-400/10 text-purple-300 hover:bg-purple-400/20',
          item: (_, a, c) => ({ id: `p_${Date.now()}`, clock: c, text: `Sustitución en ${a} · Ingresa jugador fresco`, type: 'sub', teamSide: 'away' }),
        },
      ];
  }
}

function getSportEventTitle(sportId: SportEvent['sportId'], type: RealTimelineItem['type']): string {
  if (type === 'goal') {
    if (sportId === 'basketball') return '¡CANASTA / TRIPLE!';
    if (sportId === 'nfl') return '¡TOUCHDOWN!';
    if (sportId === 'baseball') return '¡HOME RUN!';
    if (sportId === 'tennis') return '¡ACE / PUNTO!';
    if (sportId === 'mma' || sportId === 'boxing') return '¡KNOCKDOWN!';
    return '¡GOOOOL!';
  }
  if (type === 'red_card') return 'TARJETA ROJA';
  if (type === 'yellow_card') {
    if (sportId === 'nfl') return 'PAÑUELO / CASTIGO';
    if (sportId === 'basketball') return 'FALTA PERSONAL';
    if (sportId === 'tennis') return 'DOBLE FALTA';
    return 'TARJETA AMARILLA';
  }
  if (type === 'throw_in') {
    if (sportId === 'basketball') return 'SAQUE LATERAL';
    return 'SAQUE DE BANDA';
  }
  if (type === 'corner') {
    if (sportId === 'baseball') return 'EXTRA BASE / HIT';
    if (sportId === 'nfl') return 'AVANCE CLAVE';
    if (sportId === 'tennis') return 'BREAK POINT';
    return 'TIRO DE ESQUINA';
  }
  if (type === 'sub') {
    if (sportId === 'basketball') return 'TIEMPO FUERA / CAMBIO';
    if (sportId === 'baseball') return 'CAMBIO DE PITCHER';
    return 'CAMBIO / SUSTITUCIÓN';
  }
  if (type === 'shot') {
    if (sportId === 'basketball') return 'ATAQUE AL ARO';
    if (sportId === 'nfl') return 'GOL DE CAMPO / PASE';
    if (sportId === 'baseball') return 'PONCHE / JUGADA';
    if (sportId === 'tennis') return 'WINNER';
    if (sportId === 'mma' || sportId === 'boxing') return 'GOLPE SIGNIFICATIVO';
    return 'TIRO A PUERTA';
  }
  return 'EN JUEGO';
}

function hashPos(seed: string, min: number, max: number): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const norm = (Math.abs(h) % 1000) / 1000;
  return Number((min + norm * (max - min)).toFixed(1));
}

function buildBallTrajectoryPath(
  from: PitchPoint,
  to: PitchPoint,
  curved: boolean,
  curveBend: number
): string {
  const x1 = from.x * 4;
  const y1 = from.y * 2.25;
  const x2 = to.x * 4;
  const y2 = to.y * 2.25;

  if (!curved) {
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = mx + nx * curveBend;
  const cy = my + ny * curveBend;

  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function getBallStyle(sportId: SportEvent['sportId']) {
  switch (sportId) {
    case 'basketball':
      return { bg: 'bg-[#FF6D00]', emoji: '🏀', shape: 'rounded-full h-5 w-5' };
    case 'nfl':
      return { bg: 'bg-[#8D4925]', emoji: '🏈', shape: 'rounded-full h-5 w-5' };
    case 'tennis':
      return { bg: 'bg-[#D4FF00]', emoji: '', shape: 'rounded-full h-3.5 w-3.5' };
    case 'baseball':
      return { bg: 'bg-white', emoji: '⚾', shape: 'rounded-full h-4 w-4' };
    case 'mma':
    case 'boxing':
      return { bg: 'bg-[#FF4D5E]', emoji: '🥊', shape: 'rounded-full h-5 w-5' };
    default:
      return { bg: 'bg-white', emoji: '', shape: 'rounded-full h-4 w-4' };
  }
}

export const MatchTracker2D: React.FC<MatchTracker2DProps> = ({ event, summary }) => {
  const { tracker, stats, home, away, sportId } = event;

  const [view3D, setView3D] = useState(true);
  const hasRealStats = Boolean(summary && summary.stats.length > 0);
  const hasRealTimeline = Boolean(summary && summary.timeline.length > 0);

  const initialPoint: PitchPoint =
    sportId === 'baseball' ? { x: 50, y: 68 } : { x: 50, y: 50 };

  const resolveHolderPlayer = useCallback(
    (side: 'home' | 'away', explicitPlayer?: string, seed = '0'): string => {
      if (explicitPlayer && explicitPlayer.trim()) return explicitPlayer.trim();
      const starters = side === 'home' ? summary?.homeStarters : summary?.awayStarters;
      if (starters && starters.length > 0) {
        const idx = Math.floor(hashPos(seed, 0, starters.length - 0.01));
        const p = starters[idx] || starters[0];
        return p.jersey && p.jersey !== '·' ? `#${p.jersey} ${p.name}` : p.name;
      }
      return side === 'home' ? home.name : away.name;
    },
    [summary?.homeStarters, summary?.awayStarters, home.name, away.name]
  );

  const [moveState, setMoveState] = useState<BallMoveState>(() => ({
    id: `init_${event.id}`,
    from: initialPoint,
    to: initialPoint,
    curved: false,
    curveBend: 0,
    strokeColor: '#00E676',
    zone: 'midfield',
    activeSide: 'home',
    holderTeamShort: home.shortName,
    holderTeamColor: home.color,
    holderPlayer: home.name,
    statusText: tracker.eventText,
  }));

  const [centerAlert, setCenterAlert] = useState<CenterAlert | null>(null);
  const alertTimerRef = useRef<number | null>(null);
  const lastProcessedPlayIdRef = useRef<string | null>(oddsService.getLastSeenPlayId(event.id));
  const lastPosRef = useRef<PitchPoint>(initialPoint);

  const showAlert = useCallback((alert: CenterAlert) => {
    setCenterAlert(alert);
    if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    alertTimerRef.current = window.setTimeout(() => {
      setCenterAlert(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    };
  }, []);

  /**
   * Projects any real ESPN play onto sport-accurate arena coordinates + curve/line + center alert
   */
  const playTimelineItem = useCallback(
    (item: RealTimelineItem) => {
      const side: 'home' | 'away' = item.teamSide === 'away' ? 'away' : 'home';
      const isHome = side === 'home';
      const teamLabel = isHome ? home.name : away.name;
      const teamShort = isHome ? home.shortName : away.shortName;
      const teamColor = isHome ? home.color : away.color;
      const holderPlayer = resolveHolderPlayer(side, item.playerName, item.id);
      const prev = lastPosRef.current;

      let from: PitchPoint = prev;
      let to: PitchPoint = initialPoint;
      let curved = true;
      let curveBend = isHome ? -30 : 30;
      let strokeColor = '#00E676';
      let zone: BallMoveState['zone'] = 'midfield';
      let alert: CenterAlert | null = null;

      if (sportId === 'baseball') {
        if (item.type === 'goal' || item.scoringPlay) {
          from = { x: 50, y: 90 };
          to = { x: hashPos(item.id, 30, 70), y: 12 };
          curved = true;
          curveBend = -34;
          strokeColor = '#00E676';
          zone = 'home_danger';
        } else if (item.type === 'corner') {
          from = { x: 50, y: 90 };
          to = { x: hashPos(item.id, 24, 78), y: hashPos(`${item.id}_y`, 30, 48) };
          curved = true;
          curveBend = -22;
          strokeColor = '#38BDF8';
          zone = 'home_attack';
        } else if (item.type === 'shot') {
          from = { x: 50, y: 67 };
          to = { x: 50, y: 90 };
          curved = false;
          curveBend = 0;
          strokeColor = '#FFB300';
          zone = 'away_danger';
        } else {
          to = { x: 50, y: 67 };
          curved = false;
          curveBend = 0;
          strokeColor = '#A855F7';
        }
      } else if (sportId === 'tennis') {
        from = { x: isHome ? 12 : 88, y: hashPos(`${item.id}_fy`, 24, 76) };
        to = { x: isHome ? 86 : 14, y: hashPos(`${item.id}_ty`, 24, 76) };
        curved = item.type === 'corner';
        curveBend = -20;
        strokeColor = item.type === 'goal' ? '#D4FF00' : '#38BDF8';
        zone = isHome ? 'home_danger' : 'away_danger';
      } else if (sportId === 'mma' || sportId === 'boxing') {
        from = { x: isHome ? 38 : 62, y: 50 };
        to = { x: isHome ? 58 : 42, y: hashPos(`${item.id}_fy`, 36, 64) };
        curved = false;
        curveBend = 0;
        strokeColor = item.type === 'goal' ? '#00E676' : '#FF4D5E';
        zone = isHome ? 'home_danger' : 'away_danger';
      } else {
        // Football, Basketball, NFL, eSports (Left <-> Right)
        if (item.type === 'goal' || item.scoringPlay) {
          from = {
            x: isHome ? hashPos(item.id, 70, 82) : hashPos(item.id, 18, 30),
            y: hashPos(`${item.id}_y`, 24, 76),
          };
          to = { x: isHome ? 94 : 6, y: 50 };
          curved = sportId === 'basketball' || sportId === 'nfl';
          curveBend = isHome ? -28 : 28;
          strokeColor = '#00E676';
          zone = isHome ? 'home_danger' : 'away_danger';
        } else if (item.type === 'throw_in') {
          // Throw-in from top or bottom touchline arching into play!
          const topSide = hashPos(`${item.id}_side`, 0, 1) > 0.5;
          const xStart = isHome ? hashPos(item.id, 54, 78) : hashPos(item.id, 22, 46);
          from = { x: xStart, y: topSide ? 5 : 95 };
          to = {
            x: isHome ? Math.min(86, xStart + 10) : Math.max(14, xStart - 10),
            y: topSide ? 28 : 72,
          };
          curved = true;
          curveBend = topSide ? (isHome ? -26 : 26) : isHome ? 26 : -26;
          strokeColor = '#2DD4BF';
          zone = isHome ? 'home_attack' : 'away_attack';
        } else if (item.type === 'corner') {
          const topCorner = hashPos(item.id, 0, 1) > 0.5;
          from = { x: isHome ? 96 : 4, y: topCorner ? 8 : 92 };
          to = { x: isHome ? 84 : 16, y: hashPos(`${item.id}_cy`, 36, 64) };
          curved = true;
          curveBend = topCorner ? (isHome ? -38 : 38) : isHome ? 38 : -38;
          strokeColor = '#38BDF8';
          zone = isHome ? 'home_danger' : 'away_danger';
        } else if (item.type === 'yellow_card' || item.type === 'red_card') {
          const isRed = item.type === 'red_card';
          to = { x: hashPos(item.id, 26, 74), y: hashPos(`${item.id}_cy`, 20, 80) };
          curved = false;
          curveBend = 0;
          strokeColor = isRed ? '#FF4D5E' : '#FFB300';
          zone = 'midfield';
        } else if (item.type === 'sub') {
          to = { x: isHome ? 44 : 56, y: 92 };
          curved = true;
          curveBend = 20;
          strokeColor = '#A855F7';
          zone = 'midfield';
        } else if (item.type === 'shot') {
          from = {
            x: isHome ? hashPos(item.id, 66, 78) : hashPos(item.id, 22, 34),
            y: hashPos(`${item.id}_sy`, 22, 78),
          };
          to = { x: isHome ? 92 : 8, y: hashPos(`${item.id}_ty`, 40, 60) };
          curved = sportId === 'basketball';
          curveBend = isHome ? -24 : 24;
          strokeColor = '#FFB300';
          zone = isHome ? 'home_danger' : 'away_danger';
        } else {
          to = {
            x: isHome ? hashPos(item.id, 52, 80) : hashPos(item.id, 20, 48),
            y: hashPos(`${item.id}_py`, 18, 82),
          };
          curved = Math.hypot(to.x - from.x, to.y - from.y) > 22;
          curveBend = hashPos(`${item.id}_b`, 0, 1) > 0.5 ? 28 : -28;
          strokeColor = '#00E676';
          zone = isHome ? 'home_attack' : 'away_attack';
        }
      }

      if (
        item.type === 'goal' ||
        item.scoringPlay ||
        item.type === 'yellow_card' ||
        item.type === 'red_card' ||
        item.type === 'corner' ||
        item.type === 'throw_in' ||
        item.type === 'sub' ||
        item.type === 'shot'
      ) {
        const alertStyle: AlertStyle =
          item.type === 'goal' || item.scoringPlay
            ? 'goal'
            : item.type === 'red_card'
            ? 'red'
            : item.type === 'yellow_card'
            ? 'yellow'
            : item.type === 'throw_in'
            ? 'throw_in'
            : item.type === 'corner'
            ? 'corner'
            : item.type === 'sub'
            ? 'sub'
            : 'shot';

        alert = {
          id: `${item.id}_${Date.now()}`,
          style: alertStyle,
          title: getSportEventTitle(sportId, item.type),
          subtitle: item.text,
          clock: item.clock,
          teamLabel,
        };
      }

      lastPosRef.current = to;
      setMoveState({
        id: `${item.id}_${Date.now()}`,
        from,
        to,
        curved,
        curveBend,
        strokeColor,
        zone,
        activeSide: side,
        holderTeamShort: teamShort,
        holderTeamColor: teamColor,
        holderPlayer,
        statusText: `${item.clock} · ${item.text}`,
      });

      if (alert) showAlert(alert);
    },
    [home.name, away.name, home.shortName, away.shortName, home.color, away.color, sportId, showAlert, resolveHolderPlayer, initialPoint.x, initialPoint.y]
  );

  const pauseUntilRef = useRef<number>(0);

  // Pause background live ball motion briefly when a real ESPN key event or user preview fires
  const playWithPause = useCallback(
    (item: RealTimelineItem) => {
      pauseUntilRef.current = Date.now() + 4800;
      playTimelineItem(item);
    },
    [playTimelineItem]
  );

  // Sync automatically when a new real ESPN timeline event arrives
  useEffect(() => {
    const newest = summary?.timeline?.[0];
    if (newest && newest.id !== lastProcessedPlayIdRef.current) {
      lastProcessedPlayIdRef.current = newest.id;
      oddsService.setLastSeenPlayId(event.id, newest.id);
      playWithPause(newest);
    }
  }, [event.id, summary?.timeline, playWithPause]);

  // Continuous live play flow while match is LIVE (weighted by real ESPN possession % & real starters)
  useEffect(() => {
    if (!event.isLive) return;

    const possStat = summary?.stats?.find((s) => s.label.toLowerCase().includes('posesi'));
    const homePossProb = possStat
      ? Math.min(0.8, Math.max(0.2, possStat.homeNum / Math.max(1, possStat.homeNum + possStat.awayNum)))
      : 0.5;

    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;

      const prev = lastPosRef.current;
      const isHome = Math.random() < homePossProb;
      const side: 'home' | 'away' = isHome ? 'home' : 'away';

      let next: PitchPoint;
      let zone: BallMoveState['zone'] = isHome ? 'home_attack' : 'away_attack';
      let strokeColor = '#00E676';

      if (sportId === 'baseball') {
        next = { x: 40 + Math.random() * 20, y: 55 + Math.random() * 35 };
      } else if (sportId === 'tennis') {
        next = {
          x: isHome ? 64 + Math.random() * 24 : 12 + Math.random() * 24,
          y: 22 + Math.random() * 56,
        };
      } else if (sportId === 'mma' || sportId === 'boxing') {
        next = {
          x: 38 + Math.random() * 24,
          y: 34 + Math.random() * 32,
        };
      } else {
        const dangerRoll = Math.random();
        if (dangerRoll > 0.72) {
          next = {
            x: isHome ? 76 + Math.random() * 14 : 10 + Math.random() * 14,
            y: 22 + Math.random() * 56,
          };
          zone = isHome ? 'home_danger' : 'away_danger';
          strokeColor = '#FFB300';
        } else {
          next = {
            x: isHome ? 46 + Math.random() * 30 : 24 + Math.random() * 30,
            y: 16 + Math.random() * 68,
          };
        }
      }

      const dist = Math.hypot(next.x - prev.x, next.y - prev.y);
      const seed = `${Date.now()}_${Math.round(next.x)}`;
      const holderPlayer = resolveHolderPlayer(side, undefined, seed);
      const teamName = isHome ? home.name : away.name;

      lastPosRef.current = next;
      setMoveState({
        id: `live_${Date.now()}`,
        from: prev,
        to: next,
        curved: dist > 18,
        curveBend: isHome ? (next.y > 50 ? 26 : -26) : next.y > 50 ? -26 : 26,
        strokeColor,
        zone,
        activeSide: side,
        holderTeamShort: isHome ? home.shortName : away.shortName,
        holderTeamColor: isHome ? home.color : away.color,
        holderPlayer,
        statusText:
          zone === 'home_danger' || zone === 'away_danger'
            ? `Ataque peligroso · ${teamName} (${holderPlayer})`
            : `Posesión en juego · ${teamName} (${holderPlayer})`,
      });
    }, 2700);

    return () => window.clearInterval(timer);
  }, [
    event.isLive,
    sportId,
    summary?.stats,
    home.name,
    away.name,
    home.shortName,
    away.shortName,
    home.color,
    away.color,
    resolveHolderPlayer,
  ]);

  const isDanger = moveState.zone === 'home_danger' || moveState.zone === 'away_danger';
  const activeColor = moveState.activeSide === 'home' ? home.color : away.color;
  const hasTrajectory = Math.hypot(moveState.to.x - moveState.from.x, moveState.to.y - moveState.from.y) > 2;
  const trajectoryPath = buildBallTrajectoryPath(
    moveState.from,
    moveState.to,
    moveState.curved,
    moveState.curveBend
  );
  const ballStyle = getBallStyle(sportId);
  const previewButtons = getSportPreviewButtons(sportId);

  const fallbackStatRows =
    sportId === 'basketball'
      ? [
          { label: 'Posesión %', homeValue: `${stats.possession[0]}%`, awayValue: `${stats.possession[1]}%`, homeNum: stats.possession[0], awayNum: stats.possession[1] },
          { label: 'Tiros de Campo', homeValue: `${stats.shotsOnTarget[0]}`, awayValue: `${stats.shotsOnTarget[1]}`, homeNum: stats.shotsOnTarget[0], awayNum: stats.shotsOnTarget[1] },
          { label: 'Ataques en Pintura', homeValue: `${stats.dangerousAttacks[0]}`, awayValue: `${stats.dangerousAttacks[1]}`, homeNum: stats.dangerousAttacks[0], awayNum: stats.dangerousAttacks[1] },
          { label: 'Triples Anotados', homeValue: `${stats.corners[0]}`, awayValue: `${stats.corners[1]}`, homeNum: stats.corners[0], awayNum: stats.corners[1] },
        ]
      : [
          { label: 'Posesión', homeValue: `${stats.possession[0]}%`, awayValue: `${stats.possession[1]}%`, homeNum: stats.possession[0], awayNum: stats.possession[1] },
          { label: 'Tiros a Puerta', homeValue: `${stats.shotsOnTarget[0]}`, awayValue: `${stats.shotsOnTarget[1]}`, homeNum: stats.shotsOnTarget[0], awayNum: stats.shotsOnTarget[1] },
          { label: 'Ataques Peligrosos', homeValue: `${stats.dangerousAttacks[0]}`, awayValue: `${stats.dangerousAttacks[1]}`, homeNum: stats.dangerousAttacks[0], awayNum: stats.dangerousAttacks[1] },
          { label: 'Tiros de Esquina', homeValue: `${stats.corners[0]}`, awayValue: `${stats.corners[1]}`, homeNum: stats.corners[0], awayNum: stats.corners[1] },
        ];

  const displayedStats = hasRealStats ? summary!.stats.slice(0, 6) : fallbackStatRows;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
      {/* 3D / 2D Sport-Specific Virtual Arena */}
      <div className="xl:col-span-7 relative overflow-hidden rounded-2xl border border-[#262C38] bg-gradient-to-b from-[#0E131B] via-[#0B0F15] to-[#090D12] p-3 sm:p-4 flex flex-col justify-between min-h-[300px]">
        {/* Stadium Top Floodlight Ambient Glow */}
        <div
          className="pointer-events-none absolute -top-12 left-1/4 h-32 w-1/2 rounded-full blur-3xl opacity-30"
          style={{ background: `radial-gradient(circle, ${moveState.strokeColor}, transparent 70%)` }}
        />

        {/* Top Live Status Bar + 3D/2D Perspective Toggle */}
        <div className="flex items-center justify-between gap-2 mb-2 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0',
                event.matchState === 'finished'
                  ? 'bg-[#262C38] text-[#CBD3E1]'
                  : isDanger
                  ? 'bg-[#FF4D5E]/20 text-[#FF4D5E] border border-[#FF4D5E]/35'
                  : 'bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/30'
              )}
            >
              {isDanger ? <Flame className="h-3 w-3" /> : <Activity className="h-3 w-3" />}
              {event.matchState === 'live'
                ? isDanger
                  ? 'Peligro'
                  : 'En Vivo'
                : event.matchState === 'finished'
                ? 'Replay ESPN'
                : 'Previa'}
            </span>
            <span className="text-xs font-semibold text-white truncate">{moveState.statusText}</span>
          </div>

          {/* 3D / 2D Camera Toggle */}
          <button
            type="button"
            onClick={() => setView3D((v) => !v)}
            className={cn(
              'shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition-all cursor-pointer',
              view3D
                ? 'border-[#00E676]/50 bg-[#00E676]/15 text-[#00E676]'
                : 'border-[#2E3646] bg-[#161B23] text-[#CBD3E1] hover:text-white'
            )}
            title="Alternar cámara 3D / 2D"
          >
            <Box className="h-3 w-3" />
            {view3D ? 'Vista 3D' : 'Vista 2D'}
          </button>
        </div>

        {/* 3D Perspective Stage */}
        <div
          className="relative w-full py-2 flex items-center justify-center"
          style={{ perspective: '920px' }}
        >
          <motion.div
            animate={{
              rotateX: view3D ? 30 : 0,
              scale: view3D ? 0.96 : 1,
            }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            style={{ transformStyle: 'preserve-3d' }}
            className={cn(
              'relative w-full aspect-[16/9] rounded-xl overflow-hidden border transition-shadow duration-500',
              view3D
                ? 'border-white/20 shadow-[0_24px_38px_rgba(0,0,0,0.85),0_6px_0_#1D2430]'
                : 'border-[#25323B] shadow-lg'
            )}
          >
            {/* Dynamic Zone Glow Overlay */}
            <motion.div
              animate={{
                opacity: isDanger ? [0.16, 0.36, 0.16] : 0.08,
                left:
                  moveState.zone === 'home_danger'
                    ? '70%'
                    : moveState.zone === 'home_attack'
                    ? '50%'
                    : moveState.zone === 'away_danger'
                    ? '0%'
                    : moveState.zone === 'away_attack'
                    ? '20%'
                    : '35%',
                width: '30%',
              }}
              transition={{ duration: 1.2, repeat: isDanger ? Infinity : 0 }}
              className="absolute inset-y-0 pointer-events-none blur-md z-10"
              style={{
                background: `linear-gradient(90deg, transparent, ${activeColor}, transparent)`,
              }}
            />

            {/* Sport-Specific Arena SVG + Dynamic Ball Trajectory Curve */}
            <svg viewBox="0 0 400 225" className="absolute inset-0 h-full w-full">
              <defs>
                <linearGradient id="ballTrailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={moveState.strokeColor} stopOpacity="0.15" />
                  <stop offset="60%" stopColor={moveState.strokeColor} stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
                </linearGradient>
                <filter id="trailGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <SportArenaCanvas
                sportId={sportId}
                homeColor={home.color}
                awayColor={away.color}
                homeShort={home.shortName}
                awayShort={away.shortName}
              />

              {/* Dynamic Ball Movement Line / Curve — auto-removed on next move */}
              {hasTrajectory && (
                <g key={moveState.id}>
                  <motion.circle
                    cx={moveState.from.x * 4}
                    cy={moveState.from.y * 2.25}
                    r="3.4"
                    fill={moveState.strokeColor}
                    initial={{ opacity: 0.9, scale: 0.6 }}
                    animate={{ opacity: 0.45, scale: 1 }}
                    transition={{ duration: 0.4 }}
                  />
                  <motion.path
                    d={trajectoryPath}
                    fill="none"
                    stroke={moveState.strokeColor}
                    strokeOpacity="0.4"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    filter="url(#trailGlow)"
                    initial={{ pathLength: 0, opacity: 0.85 }}
                    animate={{ pathLength: 1, opacity: 0.55 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  />
                  <motion.path
                    d={trajectoryPath}
                    fill="none"
                    stroke="url(#ballTrailGrad)"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeDasharray={moveState.curved ? '6 4' : 'none'}
                    initial={{ pathLength: 0, opacity: 1 }}
                    animate={{ pathLength: 1, opacity: 0.95 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  />
                </g>
              )}
            </svg>

            {/* Team Side Labels */}
            <span
              className="absolute left-3 bottom-2 rounded bg-[#0F1115]/80 px-1.5 py-0.5 text-[10px] font-extrabold z-10"
              style={{ color: home.color }}
            >
              {home.shortName}
            </span>
            <span
              className="absolute right-3 bottom-2 rounded bg-[#0F1115]/80 px-1.5 py-0.5 text-[10px] font-extrabold z-10"
              style={{ color: away.color }}
            >
              {away.shortName}
            </span>

            {/* Animated 3D Ball + Floating Team & Player Tag */}
            <motion.div
              animate={{
                left: `${moveState.to.x}%`,
                top: `${moveState.to.y}%`,
              }}
              transition={{ type: 'spring', stiffness: 85, damping: 15 }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <div className="relative flex items-center justify-center">
                {/* 3D Ground Shadow */}
                {view3D && (
                  <span className="absolute top-3 h-2 w-4 rounded-full bg-black/70 blur-[2px]" />
                )}
                <span
                  className="absolute h-9 w-9 rounded-full opacity-40 animate-ping"
                  style={{ backgroundColor: moveState.strokeColor }}
                />
                <span
                  className={cn(
                    'relative flex items-center justify-center shadow-[0_0_18px_rgba(255,255,255,0.9)] ring-2 text-[11px] leading-none select-none',
                    ballStyle.bg,
                    ballStyle.shape
                  )}
                  style={{ borderColor: moveState.strokeColor }}
                >
                  {ballStyle.emoji}
                </span>

                {/* Floating Team + Player Possession Pill beside the ball */}
                <div
                  className={cn(
                    'absolute top-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1.5 rounded-full border border-white/20 bg-[#0F1115]/92 backdrop-blur-md px-2 py-0.5 shadow-[0_6px_18px_rgba(0,0,0,0.75)] whitespace-nowrap',
                    moveState.to.x > 62 ? 'right-6' : 'left-6'
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0 ring-1 ring-white/40"
                    style={{ backgroundColor: moveState.holderTeamColor }}
                  />
                  <span
                    className="font-mono text-[9px] font-black tracking-wide shrink-0"
                    style={{ color: moveState.holderTeamColor }}
                  >
                    {moveState.holderTeamShort}
                  </span>
                  <span className="text-[10px] font-bold text-white max-w-[110px] truncate">
                    {moveState.holderPlayer}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* CENTER-OF-ARENA IMPORTANT EVENT ALERT (Un-skewed crisp floating HUD above 3D pitch!) */}
          <AnimatePresence mode="wait">
            {centerAlert && (
              <motion.div
                key={centerAlert.id}
                initial={{ opacity: 0, scale: 0.78, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: -8 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="absolute inset-0 z-30 flex items-center justify-center p-4 pointer-events-none"
              >
                <div
                  className={cn(
                    'max-w-[90%] sm:max-w-[330px] rounded-2xl border backdrop-blur-xl px-4 py-3 text-center shadow-[0_18px_50px_rgba(0,0,0,0.85)]',
                    centerAlert.style === 'goal' &&
                      'border-[#00E676] bg-[#0B1F15]/92 shadow-[0_0_38px_rgba(0,230,118,0.45)]',
                    centerAlert.style === 'yellow' &&
                      'border-[#FFB300] bg-[#211B0C]/92 shadow-[0_0_32px_rgba(255,179,0,0.38)]',
                    centerAlert.style === 'red' &&
                      'border-[#FF4D5E] bg-[#260D12]/92 shadow-[0_0_32px_rgba(255,77,94,0.45)]',
                    centerAlert.style === 'throw_in' &&
                      'border-teal-400 bg-[#0A2220]/92 shadow-[0_0_30px_rgba(45,212,191,0.38)]',
                    centerAlert.style === 'corner' &&
                      'border-sky-400 bg-[#0C1B26]/92 shadow-[0_0_30px_rgba(56,189,248,0.38)]',
                    centerAlert.style === 'sub' &&
                      'border-purple-400 bg-[#1B1126]/92 shadow-[0_0_30px_rgba(168,85,247,0.38)]',
                    centerAlert.style === 'shot' &&
                      'border-[#FFB300]/80 bg-[#1A1812]/92'
                  )}
                >
                  <div className="flex items-center justify-center gap-2 mb-1">
                    {centerAlert.style === 'goal' && <Sparkles className="h-5 w-5 text-[#00E676]" />}
                    {centerAlert.style === 'yellow' && (
                      <span className="inline-block h-5 w-3.5 rounded-[3px] bg-[#FACC15] shadow-[0_0_10px_#FACC15] -rotate-6" />
                    )}
                    {centerAlert.style === 'red' && (
                      <span className="inline-block h-5 w-3.5 rounded-[3px] bg-[#FF4D5E] shadow-[0_0_10px_#FF4D5E] -rotate-6" />
                    )}
                    {centerAlert.style === 'throw_in' && (
                      <span className="text-base leading-none">🙌</span>
                    )}
                    {centerAlert.style === 'corner' && <Flag className="h-4 w-4 text-sky-400" />}
                    {centerAlert.style === 'sub' && <ArrowLeftRight className="h-4 w-4 text-purple-400" />}
                    {centerAlert.style === 'shot' && <Target className="h-4 w-4 text-[#FFB300]" />}

                    <span
                      className={cn(
                        'font-display text-sm sm:text-base font-black tracking-wide',
                        centerAlert.style === 'goal' && 'text-[#00E676]',
                        centerAlert.style === 'yellow' && 'text-[#FACC15]',
                        centerAlert.style === 'red' && 'text-[#FF4D5E]',
                        centerAlert.style === 'throw_in' && 'text-teal-300',
                        centerAlert.style === 'corner' && 'text-sky-300',
                        centerAlert.style === 'sub' && 'text-purple-300',
                        centerAlert.style === 'shot' && 'text-[#FFB300]'
                      )}
                    >
                      {centerAlert.title}
                    </span>

                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {centerAlert.clock}
                    </span>
                  </div>

                  <p className="text-[11px] font-extrabold text-white">{centerAlert.teamLabel}</p>
                  <p className="mt-0.5 text-[11px] text-[#CBD3E1] line-clamp-2 leading-snug">
                    {centerAlert.subtitle}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Sport-Specific Quick Preview Buttons */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 z-10">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-bold uppercase text-[#7D8597] shrink-0">
              Probar:
            </span>
            {previewButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() =>
                  playWithPause(
                    btn.item(home.name, away.name, event.isLive ? `${event.minute}'` : "65'")
                  )
                }
                className={cn(
                  'shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer',
                  btn.colorCls
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>
          {hasRealTimeline && (
            <span className="text-[10px] text-[#7D8597]">
              Clic en jugada real para animar →
            </span>
          )}
        </div>
      </div>

      {/* Live Real Statistics & Clickable Real Play-by-Play Panel */}
      <div className="xl:col-span-5 rounded-2xl border border-[#262C38] bg-[#14171D] p-4 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between mb-3.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Target className="h-4 w-4 text-[#00E676]" />
              {hasRealStats ? 'Estadísticas Reales ESPN' : 'Estadísticas del Partido'}
            </span>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: home.color }} />
                {home.shortName}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: away.color }} />
                {away.shortName}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {displayedStats.map((row) => {
              const total = Math.max(0.01, row.homeNum + row.awayNum);
              const homePct = Math.round((row.homeNum / total) * 100);
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs font-mono mb-1">
                    <span className="font-bold text-white tabular-nums">{row.homeValue}</span>
                    <span className="font-sans text-[11px] font-medium text-[#8C95A6] text-center px-2">
                      {row.label}
                    </span>
                    <span className="font-bold text-white tabular-nums">{row.awayValue}</span>
                  </div>
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#242A35] gap-0.5">
                    <motion.div
                      animate={{ width: `${homePct}%` }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-l-full"
                      style={{ backgroundColor: home.color }}
                    />
                    <motion.div
                      animate={{ width: `${100 - homePct}%` }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-r-full"
                      style={{ backgroundColor: away.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clickable Real Play-by-Play List */}
        <div className="rounded-xl border border-[#222833] bg-[#181B20] p-3">
          <div className="flex items-center justify-between text-[11px] text-[#9BA3B4] mb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-[#FFB300]" />
              {hasRealTimeline ? 'Jugadas Reales ESPN (Clic para animar)' : 'Estado del Partido'}
            </span>
            {hasRealTimeline && (
              <span className="font-mono text-[10px] text-[#00E676]">
                {summary!.timeline.length}
              </span>
            )}
          </div>
          <div className="space-y-1 max-h-[112px] overflow-y-auto no-scrollbar">
            {hasRealTimeline
              ? summary!.timeline.slice(0, 8).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => playTimelineItem(ev)}
                    className="w-full text-left flex items-start gap-2 rounded-lg px-2 py-1 text-[11px] hover:bg-[#222733] transition-colors cursor-pointer"
                  >
                    <span className="font-mono font-bold text-[#00E676] shrink-0 w-10">
                      {ev.clock}
                    </span>
                    <span
                      className={cn(
                        'leading-snug truncate',
                        ev.scoringPlay ? 'text-white font-bold' : 'text-[#CBD3E1]'
                      )}
                    >
                      {ev.type === 'goal' && '⚽ '}
                      {ev.type === 'yellow_card' && '🟨 '}
                      {ev.type === 'red_card' && '🟥 '}
                      {ev.type === 'corner' && '🚩 '}
                      {ev.type === 'sub' && '🔄 '}
                      {ev.type === 'shot' && '🎯 '}
                      {ev.text}
                    </span>
                  </button>
                ))
              : tracker.recentEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-2 text-[11px] px-1">
                    <span className="font-mono font-bold text-[#00E676] shrink-0 w-10">
                      {ev.minute}
                    </span>
                    <span className="text-[#CBD3E1] leading-snug">{ev.description}</span>
                  </div>
                ))}
          </div>
        </div>
      </div>
    </div>
  );
};
