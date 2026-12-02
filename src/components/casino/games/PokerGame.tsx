import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Sparkles } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type Suit = '♠' | '♥' | '♦' | '♣';
const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
type Rank = (typeof RANKS)[number];

interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  value: number; // 2..14
}

const CHIPS = [1, 5, 10, 25, 50, 100];

const PAYTABLE = [
  { id: 'royal_flush', label: 'Escalera Real', mult: 250 },
  { id: 'straight_flush', label: 'Escalera de Color', mult: 50 },
  { id: 'four_kind', label: 'Póker (4 Iguales)', mult: 25 },
  { id: 'full_house', label: 'Full House', mult: 9 },
  { id: 'flush', label: 'Color (Flush)', mult: 6 },
  { id: 'straight', label: 'Escalera', mult: 4 },
  { id: 'three_kind', label: 'Trío', mult: 3 },
  { id: 'two_pair', label: 'Doble Par', mult: 2 },
  { id: 'jacks_better', label: 'Par de Jotas o +', mult: 1 },
] as const;

function buildShuffledDeck(): Card[] {
  const deck: Card[] = [];
  let seq = 0;
  for (const suit of SUITS) {
    RANKS.forEach((rank, idx) => {
      deck.push({ id: `pk_${suit}_${rank}_${seq++}`, suit, rank, value: idx + 2 });
    });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = secureInt(0, i);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

function evaluatePokerHand(cards: Card[]): { id: string; label: string; mult: number } | null {
  if (cards.length !== 5) return null;
  const counts = new Map<number, number>();
  cards.forEach((c) => counts.set(c.value, (counts.get(c.value) || 0) + 1));
  const freq = Array.from(counts.values()).sort((a, b) => b - a);
  const values = cards.map((c) => c.value).sort((a, b) => a - b);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);
  const isWheel =
    values[0] === 2 && values[1] === 3 && values[2] === 4 && values[3] === 5 && values[4] === 14;
  const isNormalStraight =
    new Set(values).size === 5 && values[4] - values[0] === 4;
  const isStraight = isNormalStraight || isWheel;

  if (isFlush && isNormalStraight && values[0] === 10) return PAYTABLE[0];
  if (isFlush && isStraight) return PAYTABLE[1];
  if (freq[0] === 4) return PAYTABLE[2];
  if (freq[0] === 3 && freq[1] === 2) return PAYTABLE[3];
  if (isFlush) return PAYTABLE[4];
  if (isStraight) return PAYTABLE[5];
  if (freq[0] === 3) return PAYTABLE[6];
  if (freq[0] === 2 && freq[1] === 2) return PAYTABLE[7];
  if (freq[0] === 2) {
    for (const [val, cnt] of counts.entries()) {
      if (cnt === 2 && val >= 11) return PAYTABLE[8]; // J(11), Q(12), K(13), A(14)
    }
  }
  return null;
}

export const PokerGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const deckRef = useRef<Card[]>([]);
  const [bet, setBet] = useState<number>(10);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [phase, setPhase] = useState<'betting' | 'holding' | 'finished'>('betting');
  const [hand, setHand] = useState<Card[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [result, setResult] = useState<{ id: string; label: string; mult: number } | null>(null);
  const [payout, setPayout] = useState<number>(0);

  const handleDeal = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Video Poker Pro')) return;

    const freshDeck = buildShuffledDeck();
    const firstFive = freshDeck.splice(0, 5);
    deckRef.current = freshDeck;
    setActiveBet(bet);
    setHand(firstFive);
    setHeld([false, false, false, false, false]);
    setResult(evaluatePokerHand(firstFive));
    setPayout(0);
    setPhase('holding');
  };

  const toggleHold = (idx: number) => {
    if (phase !== 'holding') return;
    setHeld((prev) => prev.map((h, i) => (i === idx ? !h : h)));
  };

  const handleDraw = () => {
    if (phase !== 'holding') return;
    const nextHand = hand.map((card, idx) =>
      held[idx] ? card : deckRef.current.shift()!
    );
    const evalRes = evaluatePokerHand(nextHand);
    setHand(nextHand);
    setResult(evalRes);
    setPhase('finished');

    if (evalRes) {
      const winAmt = Number((activeBet * evalRes.mult).toFixed(2));
      setPayout(winAmt);
      onCredit(winAmt, `Video Poker · ${evalRes.label} (${evalRes.mult}x)`);
    } else {
      setPayout(0);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Highlighted Paytable */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5 rounded-2xl border border-[#252C38] bg-[#14171D] p-2.5">
        {PAYTABLE.map((row) => {
          const active = result?.id === row.id;
          return (
            <div
              key={row.id}
              className={cn(
                'rounded-xl border p-2 text-center transition-all',
                active
                  ? 'border-[#00E676] bg-[#00E676]/20 shadow-[0_0_16px_rgba(0,230,118,0.3)]'
                  : 'border-[#232936] bg-[#0F1115]'
              )}
            >
              <span className="block text-[9px] font-bold text-[#9BA3B4] leading-tight">
                {row.label}
              </span>
              <span
                className={cn(
                  'mt-0.5 block font-mono text-xs font-black',
                  active ? 'text-[#00E676]' : 'text-[#FFB300]'
                )}
              >
                {row.mult}x
              </span>
            </div>
          );
        })}
      </div>

      {/* Felt Card Table */}
      <div className="rounded-2xl border border-sky-500/30 bg-[radial-gradient(ellipse_at_top,#102A4C_0%,#0B1526_60%,#090D16_100%)] p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-sky-300">
            {phase === 'holding'
              ? 'Toca las cartas que quieras MANTENER (HOLD) y presiona Cambiar Cartas'
              : 'Video Poker · Jacks or Better (5 Cartas)'}
          </span>
          {result && (
            <span className="rounded-lg bg-[#00E676]/20 border border-[#00E676]/45 px-2.5 py-1 font-extrabold text-[#00E676]">
              {result.label} ({result.mult}x)
            </span>
          )}
        </div>

        {/* 5 Interactive Cards */}
        <div className="grid grid-cols-5 gap-2 sm:gap-4 max-w-2xl mx-auto">
          {hand.length === 0
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[5/7] rounded-xl border border-dashed border-sky-300/25 bg-black/25 flex items-center justify-center text-[11px] font-bold text-sky-200/40"
                >
                  PULSO
                </div>
              ))
            : hand.map((card, idx) => {
                const isRed = card.suit === '♥' || card.suit === '♦';
                const isHeld = held[idx];
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    initial={{ opacity: 0, y: -18, rotateY: 90 }}
                    animate={{ opacity: 1, y: isHeld ? -8 : 0, rotateY: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    onClick={() => toggleHold(idx)}
                    className={cn(
                      'relative aspect-[5/7] rounded-xl border-2 bg-gradient-to-br from-white via-[#F8FAFC] to-[#E2E8F0] p-2 sm:p-3 flex flex-col justify-between text-left shadow-2xl transition-all cursor-pointer select-none',
                      isHeld
                        ? 'border-[#00E676] ring-2 ring-[#00E676]/60 shadow-[0_12px_28px_rgba(0,230,118,0.3)]'
                        : 'border-slate-300 hover:-translate-y-1'
                    )}
                  >
                    {isHeld && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-md bg-[#00E676] px-2 py-0.5 text-[9px] font-black text-[#08120C] shadow">
                        <Lock className="h-2.5 w-2.5" /> HOLD
                      </span>
                    )}
                    <div className={cn('font-black leading-none text-sm sm:text-lg', isRed ? 'text-rose-600' : 'text-slate-900')}>
                      <div>{card.rank}</div>
                      <div className="text-xs sm:text-base">{card.suit}</div>
                    </div>
                    <div className={cn('text-center text-2xl sm:text-4xl leading-none', isRed ? 'text-rose-600' : 'text-slate-900')}>
                      {card.suit}
                    </div>
                    <div className={cn('font-black leading-none text-xs sm:text-sm self-end rotate-180', isRed ? 'text-rose-600' : 'text-slate-900')}>
                      {card.rank}
                    </div>
                  </motion.button>
                );
              })}
        </div>

        {/* Outcome Message */}
        {phase === 'finished' && (
          <div
            className={cn(
              'mx-auto max-w-md rounded-xl border px-4 py-2.5 text-center text-xs sm:text-sm font-black',
              payout > 0
                ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                : 'border-[#FF4D5E]/40 bg-[#FF4D5E]/15 text-[#FF8A95]'
            )}
          >
            {payout > 0
              ? `¡${result?.label}! Ganaste ${formatCurrency(payout)}`
              : 'Sin combinación ganadora · ¡Intenta otra mano!'}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Apuesta:</span>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={phase === 'holding'}
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1] hover:text-white'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        {phase === 'holding' ? (
          <button
            type="button"
            onClick={handleDraw}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#FFB300] px-6 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(255,179,0,0.35)] hover:brightness-110 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Cambiar Cartas ({held.filter(Boolean).length} retenidas)
          </button>
        ) : (
          <button
            type="button"
            onClick={handleDeal}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-6 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            Repartir Mano ({formatCurrency(bet)})
          </button>
        )}
      </div>
    </div>
  );
};
