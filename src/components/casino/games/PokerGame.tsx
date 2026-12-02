import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { secureInt, secureRandom } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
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

type Street = 'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

interface SeatState {
  id: 'dealer' | 'bot1' | 'bot2';
  name: string;
  avatar: string;
  cards: Card[];
  folded: boolean;
  actionBadge: string;
  contributed: number;
}

interface HandEvaluation {
  category: number; // 0..9
  label: string;
  score: number; // comparable numeric score including kickers
}

const CHIPS = [1, 5, 10, 25, 50, 100];

const CATEGORY_LABELS = [
  'Carta Alta',
  'Par',
  'Doble Par',
  'Trío',
  'Escalera',
  'Color (Flush)',
  'Full House',
  'Póker (4 Iguales)',
  'Escalera de Color',
  'Escalera Real',
];

function buildShuffledDeck(): Card[] {
  const deck: Card[] = [];
  let seq = 0;
  for (const suit of SUITS) {
    RANKS.forEach((rank, idx) => {
      deck.push({ id: `th_${suit}_${rank}_${seq++}`, suit, rank, value: idx + 2 });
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

function encodeScore(category: number, tiebreakers: number[]): number {
  let s = category;
  for (let i = 0; i < 5; i++) {
    s = s * 15 + (tiebreakers[i] || 0);
  }
  return s;
}

function evaluateFiveCards(cards: Card[]): HandEvaluation {
  const values = cards.map((c) => c.value).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const counts = new Map<number, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  const groups = Array.from(counts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  const uniqueDesc = Array.from(new Set(values));
  let isStraight = false;
  let straightHigh = 0;
  if (uniqueDesc.length === 5) {
    if (uniqueDesc[0] - uniqueDesc[4] === 4) {
      isStraight = true;
      straightHigh = uniqueDesc[0];
    } else if (
      uniqueDesc[0] === 14 &&
      uniqueDesc[1] === 5 &&
      uniqueDesc[2] === 4 &&
      uniqueDesc[3] === 3 &&
      uniqueDesc[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  if (isFlush && isStraight && straightHigh === 14) {
    return { category: 9, label: CATEGORY_LABELS[9], score: encodeScore(9, [14]) };
  }
  if (isFlush && isStraight) {
    return { category: 8, label: CATEGORY_LABELS[8], score: encodeScore(8, [straightHigh]) };
  }
  if (groups[0][1] === 4) {
    return {
      category: 7,
      label: CATEGORY_LABELS[7],
      score: encodeScore(7, [groups[0][0], groups[1][0]]),
    };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      category: 6,
      label: CATEGORY_LABELS[6],
      score: encodeScore(6, [groups[0][0], groups[1][0]]),
    };
  }
  if (isFlush) {
    return { category: 5, label: CATEGORY_LABELS[5], score: encodeScore(5, values) };
  }
  if (isStraight) {
    return { category: 4, label: CATEGORY_LABELS[4], score: encodeScore(4, [straightHigh]) };
  }
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 3,
      label: CATEGORY_LABELS[3],
      score: encodeScore(3, [groups[0][0], ...kickers]),
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      category: 2,
      label: CATEGORY_LABELS[2],
      score: encodeScore(2, [groups[0][0], groups[1][0], groups[2][0]]),
    };
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 1,
      label: CATEGORY_LABELS[1],
      score: encodeScore(1, [groups[0][0], ...kickers]),
    };
  }
  return { category: 0, label: CATEGORY_LABELS[0], score: encodeScore(0, values) };
}

function evaluateBestHand(allCards: Card[]): HandEvaluation {
  if (allCards.length < 5) {
    const sorted = [...allCards].sort((a, b) => b.value - a.value);
    const hasPair = sorted.length >= 2 && sorted[0].value === sorted[1].value;
    if (hasPair) {
      return {
        category: 1,
        label: `Par de ${sorted[0].rank}`,
        score: encodeScore(1, [sorted[0].value]),
      };
    }
    return {
      category: 0,
      label: sorted[0] ? `Carta Alta (${sorted[0].rank})` : 'Sin cartas',
      score: encodeScore(0, sorted.map((c) => c.value)),
    };
  }

  let best: HandEvaluation | null = null;
  const n = allCards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFiveCards([
              allCards[a],
              allCards[b],
              allCards[c],
              allCards[d],
              allCards[e],
            ]);
            if (!best || ev.score > best.score) best = ev;
          }
        }
      }
    }
  }
  return best!;
}

const MiniPokerCard: React.FC<{ card?: Card; hidden?: boolean; size?: 'sm' | 'md' | 'lg' }> = ({
  card,
  hidden,
  size = 'md',
}) => {
  const dim =
    size === 'sm'
      ? 'h-14 w-10 text-[10px] p-1'
      : size === 'lg'
      ? 'h-24 w-17 sm:h-28 sm:w-20 text-sm p-2'
      : 'h-20 w-14 sm:h-24 sm:w-16 text-xs p-1.5';

  if (hidden || !card) {
    return (
      <div
        className={cn(
          dim,
          'rounded-lg border border-[#00E676]/45 bg-gradient-to-br from-[#0B3B2B] via-[#0F172A] to-[#062118] flex items-center justify-center shadow-lg select-none shrink-0'
        )}
      >
        <div className="h-full w-full rounded border border-[#00E676]/30 flex items-center justify-center">
          <Sparkles className="h-3.5 w-3.5 text-[#00E676]/80" />
        </div>
      </div>
    );
  }

  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.86 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22 }}
      className={cn(
        dim,
        'rounded-lg border border-slate-300 bg-gradient-to-br from-white via-[#F8FAFC] to-[#E2E8F0] flex flex-col justify-between shadow-xl select-none shrink-0'
      )}
    >
      <div className={cn('font-black leading-none', isRed ? 'text-rose-600' : 'text-slate-900')}>
        <div>{card.rank}</div>
        <div>{card.suit}</div>
      </div>
      <div
        className={cn(
          'text-center leading-none',
          size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-xl',
          isRed ? 'text-rose-600' : 'text-slate-900'
        )}
      >
        {card.suit}
      </div>
      <div
        className={cn(
          'font-black leading-none self-end rotate-180',
          isRed ? 'text-rose-600' : 'text-slate-900'
        )}
      >
        {card.rank}
      </div>
    </motion.div>
  );
};

export const PokerGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const deckRef = useRef<Card[]>([]);
  const [anteBet, setAnteBet] = useState<number>(10);
  const [street, setStreet] = useState<Street>('idle');
  const [pot, setPot] = useState<number>(0);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [communityCards, setCommunityCards] = useState<Card[]>([]);
  const [seats, setSeats] = useState<SeatState[]>([
    { id: 'bot1', name: 'El Tiburón', avatar: '🦈', cards: [], folded: false, actionBadge: '', contributed: 0 },
    { id: 'dealer', name: 'Crupier VIP', avatar: '🎩', cards: [], folded: false, actionBadge: '', contributed: 0 },
    { id: 'bot2', name: 'La Reina', avatar: '👑', cards: [], folded: false, actionBadge: '', contributed: 0 },
  ]);
  const [winnerBanner, setWinnerBanner] = useState<string>('');
  const [playerWon, setPlayerWon] = useState<boolean | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const playerEval = useMemo(
    () => (playerCards.length > 0 ? evaluateBestHand([...playerCards, ...communityCards]) : null),
    [playerCards, communityCards]
  );

  const handleStartHand = () => {
    if (anteBet < 1) return;
    if (availableBalance < anteBet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(anteBet, 'Ciega Texas Hold’em')) return;

    casinoSounds.card();
    const deck = buildShuffledDeck();
    const pCards = deck.splice(0, 2);
    const b1Cards = deck.splice(0, 2);
    const dCards = deck.splice(0, 2);
    const b2Cards = deck.splice(0, 2);
    deckRef.current = deck;

    setPlayerCards(pCards);
    setCommunityCards([]);
    setSeats([
      { id: 'bot1', name: 'El Tiburón', avatar: '🦈', cards: b1Cards, folded: false, actionBadge: `Ante ${formatCurrency(anteBet)}`, contributed: anteBet },
      { id: 'dealer', name: 'Crupier VIP', avatar: '🎩', cards: dCards, folded: false, actionBadge: `Ante ${formatCurrency(anteBet)}`, contributed: anteBet },
      { id: 'bot2', name: 'La Reina', avatar: '👑', cards: b2Cards, folded: false, actionBadge: `Ante ${formatCurrency(anteBet)}`, contributed: anteBet },
    ]);
    // All 4 seats put the ante into the pot!
    setPot(Number((anteBet * 4).toFixed(2)));
    setWinnerBanner('');
    setPlayerWon(null);
    setWinnerId(null);
    setStreet('preflop');
  };

  const resolveShowdown = (
    finalCommunity: Card[],
    finalSeats: SeatState[],
    finalPot: number
  ) => {
    const pEval = evaluateBestHand([...playerCards, ...finalCommunity]);
    const contenders: { id: string; name: string; evalRes: HandEvaluation }[] = [
      { id: 'player', name: 'Tú', evalRes: pEval },
    ];

    const updatedSeats = finalSeats.map((s) => {
      if (s.folded) return s;
      const ev = evaluateBestHand([...s.cards, ...finalCommunity]);
      contenders.push({ id: s.id, name: s.name, evalRes: ev });
      return { ...s, actionBadge: ev.label };
    });

    contenders.sort((a, b) => b.evalRes.score - a.evalRes.score);
    const topScore = contenders[0].evalRes.score;
    const winners = contenders.filter((c) => c.evalRes.score === topScore);

    setSeats(updatedSeats);
    setStreet('showdown');

    const playerIsWinner = winners.some((w) => w.id === 'player');
    if (playerIsWinner) {
      const share = Number((finalPot / winners.length).toFixed(2));
      if (pEval.category >= 4) casinoSounds.bigWin();
      else casinoSounds.win();
      onCredit(share, `Texas Hold'em · ${pEval.label}`);
      setPlayerWon(true);
      setWinnerId('player');
      setWinnerBanner(
        winners.length > 1
          ? `¡EMPATE! Divides el pozo y cobras ${formatCurrency(share)} (${pEval.label})`
          : `¡GANASTE EL POZO DE ${formatCurrency(share)} con ${pEval.label}!`
      );
    } else {
      casinoSounds.loss();
      setPlayerWon(false);
      setWinnerId(winners[0].id);
      setWinnerBanner(
        `Gana ${winners[0].name} con ${winners[0].evalRes.label} (Tu mano: ${pEval.label})`
      );
    }
  };

  const advanceStreet = (raiseAmount: number) => {
    if (street === 'idle' || street === 'showdown') return;

    if (raiseAmount > 0) {
      if (availableBalance < raiseAmount) {
        onInsufficientBalance();
        return;
      }
      if (!onDebit(raiseAmount, `Subida Texas Hold'em (${street.toUpperCase()})`)) return;
      casinoSounds.chip();
    } else {
      casinoSounds.card();
    }

    let nextPot = pot + raiseAmount;

    // Bots & Dealer react intelligently based on their actual hand strength
    const nextSeats = seats.map((s) => {
      if (s.folded) return s;
      const handEv = evaluateBestHand([...s.cards, ...communityCards]);
      const strength = handEv.category + (s.cards[0].value + s.cards[1].value) / 28;

      if (raiseAmount > 0) {
        // Dealer is stickier, bots fold weak hands against big raises
        const foldThreshold = s.id === 'dealer' ? 0.52 : s.id === 'bot1' ? 0.72 : 0.65;
        if (strength < foldThreshold && secureRandom() < 0.55) {
          return { ...s, folded: true, actionBadge: 'Se retira (Fold)' };
        }
        nextPot += raiseAmount;
        return {
          ...s,
          contributed: s.contributed + raiseAmount,
          actionBadge: `Iguala +${formatCurrency(raiseAmount)}`,
        };
      } else {
        return { ...s, actionBadge: 'Pasa (Check)' };
      }
    });

    nextPot = Number(nextPot.toFixed(2));
    setPot(nextPot);
    setSeats(nextSeats);

    // If every opponent folded, player wins the entire pot immediately!
    const activeOpponents = nextSeats.filter((s) => !s.folded);
    if (activeOpponents.length === 0) {
      casinoSounds.win();
      onCredit(nextPot, `Texas Hold'em (Todos se retiraron)`);
      setStreet('showdown');
      setPlayerWon(true);
      setWinnerId('player');
      setWinnerBanner(`¡Todos se retiraron! Te llevas el pozo de ${formatCurrency(nextPot)}`);
      return;
    }

    // Deal next community cards
    if (street === 'preflop') {
      const flop = deckRef.current.splice(0, 3);
      setCommunityCards(flop);
      setStreet('flop');
    } else if (street === 'flop') {
      const turn = deckRef.current.splice(0, 1);
      setCommunityCards((prev) => [...prev, ...turn]);
      setStreet('turn');
    } else if (street === 'turn') {
      const river = deckRef.current.splice(0, 1);
      setCommunityCards((prev) => [...prev, ...river]);
      setStreet('river');
    } else if (street === 'river') {
      resolveShowdown(communityCards, nextSeats, nextPot);
    }
  };

  const handleFold = () => {
    if (street === 'idle' || street === 'showdown') return;
    casinoSounds.loss();
    setStreet('showdown');
    setPlayerWon(false);
    setWinnerId('dealer');
    setWinnerBanner('Te retiraste de la mano (Fold).');
  };

  const streetLabel: Record<Street, string> = {
    idle: 'Mesa Lista',
    preflop: 'Pre-Flop (2 Cartas)',
    flop: 'Flop (3 Comunitarias)',
    turn: 'Turn (4ta Carta)',
    river: 'River (5ta Carta)',
    showdown: 'Showdown · Cartas Arriba',
  };

  const isPlaying = street !== 'idle' && street !== 'showdown';

  return (
    <div className="space-y-4">
      {/* Luxury Oval Texas Hold'em Poker Table */}
      <div className="relative rounded-3xl border-4 border-[#5C2D16] bg-[radial-gradient(ellipse_at_center,#125B3B_0%,#0B3B26_58%,#062216_100%)] p-4 sm:p-6 shadow-[inset_0_0_50px_rgba(0,0,0,0.65)] space-y-5 overflow-hidden">
        {/* Decorative Felt Inner Oval Border */}
        <div className="pointer-events-none absolute inset-4 rounded-[28px] border border-[#F59E0B]/25" />

        {/* Top Row: 3 Opponents (Bot 1, Dealer, Bot 2) */}
        <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-4">
          {seats.map((seat) => {
            const isSeatWinner = winnerId === seat.id;
            return (
              <div
                key={seat.id}
                className={cn(
                  'rounded-2xl border p-2.5 sm:p-3 flex flex-col items-center gap-1.5 transition-all',
                  seat.folded
                    ? 'border-white/5 bg-black/25 opacity-45'
                    : isSeatWinner
                    ? 'border-[#FFB300] bg-[#FFB300]/20 shadow-[0_0_24px_rgba(255,179,0,0.35)]'
                    : 'border-white/15 bg-black/35'
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{seat.avatar}</span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-white truncate">
                    {seat.name}
                  </span>
                </div>

                {/* Opponent 2 Hole Cards */}
                <div className="flex items-center justify-center gap-1">
                  {seat.cards.length === 0 ? (
                    <>
                      <MiniPokerCard hidden size="sm" />
                      <MiniPokerCard hidden size="sm" />
                    </>
                  ) : (
                    seat.cards.map((c) => (
                      <MiniPokerCard
                        key={c.id}
                        card={c}
                        hidden={street !== 'showdown' || seat.folded}
                        size="sm"
                      />
                    ))
                  )}
                </div>

                {seat.actionBadge && (
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-center',
                      seat.folded
                        ? 'bg-[#FF4D5E]/20 text-[#FF8A95]'
                        : isSeatWinner
                        ? 'bg-[#FFB300] text-[#08120C]'
                        : 'bg-black/50 text-[#CBD3E1]'
                    )}
                  >
                    {seat.actionBadge}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Center Board: Pot + 5 Community Cards */}
        <div className="relative z-10 flex flex-col items-center gap-3 py-1">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 border border-[#FFB300]/50 px-4 py-1 text-xs sm:text-sm font-black text-[#FFB300] shadow-lg">
              <Trophy className="h-3.5 w-3.5" />
              POZO TOTAL: {formatCurrency(pot)}
            </span>
            <span className="rounded-full bg-black/45 border border-white/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
              {streetLabel[street]}
            </span>
          </div>

          {/* 5 Community Slots */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 flex-wrap">
            {Array.from({ length: 5 }).map((_, idx) => {
              const card = communityCards[idx];
              return card ? (
                <MiniPokerCard key={card.id} card={card} size="md" />
              ) : (
                <div
                  key={idx}
                  className="h-20 w-14 sm:h-24 sm:w-16 rounded-lg border-2 border-dashed border-white/20 bg-black/20 flex items-center justify-center text-[10px] font-bold text-white/25"
                >
                  {idx < 3 ? 'FLOP' : idx === 3 ? 'TURN' : 'RIVER'}
                </div>
              );
            })}
          </div>

          {/* Showdown Winner Banner */}
          {winnerBanner && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                'rounded-xl border px-4 py-2 text-xs sm:text-sm font-black text-center shadow-xl',
                playerWon
                  ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                  : 'border-[#FF4D5E] bg-[#FF4D5E]/20 text-[#FF8A95]'
              )}
            >
              {winnerBanner}
            </motion.div>
          )}
        </div>

        {/* Bottom Seat: Player's 2 Hole Cards + Live Best Hand */}
        <div
          className={cn(
            'relative z-10 mx-auto max-w-md rounded-2xl border p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 transition-all',
            winnerId === 'player'
              ? 'border-[#00E676] bg-[#00E676]/15 shadow-[0_0_25px_rgba(0,230,118,0.3)]'
              : 'border-white/15 bg-black/40'
          )}
        >
          <div className="flex items-center gap-2.5">
            {playerCards.length === 0 ? (
              <>
                <MiniPokerCard hidden size="lg" />
                <MiniPokerCard hidden size="lg" />
              </>
            ) : (
              playerCards.map((c) => <MiniPokerCard key={c.id} card={c} size="lg" />)
            )}
          </div>

          <div className="text-center sm:text-right space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
              <Crown className="h-3.5 w-3.5 text-[#FFB300]" /> Tu Mano (2 Cartas)
            </span>
            <p className="font-display text-sm sm:text-base font-black text-white">
              {playerEval ? playerEval.label : 'Presiona Repartir'}
            </p>
            <p className="text-[10px] text-[#9BA3B4] flex items-center justify-center sm:justify-end gap-1">
              <ShieldCheck className="h-3 w-3 text-[#00E676]" /> Mejor 5 de 7 automático
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        {!isPlaying ? (
          <>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Ciega / Ante:</span>
              {CHIPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    casinoSounds.chip();
                    setAnteBet(c);
                  }}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer',
                    anteBet === c
                      ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                      : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1]'
                  )}
                >
                  ${c}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStartHand}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-6 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Repartir Mano (Ante {formatCurrency(anteBet)} · Pozo {formatCurrency(anteBet * 4)})
            </button>
          </>
        ) : (
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleFold}
              className="rounded-xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/15 py-3 text-xs sm:text-sm font-black text-[#FF8A95] hover:bg-[#FF4D5E]/25 transition-colors cursor-pointer"
            >
              Retirarse (Fold)
            </button>
            <button
              type="button"
              onClick={() => advanceStreet(0)}
              className="rounded-xl bg-[#1F2532] border border-[#364156] py-3 text-xs sm:text-sm font-black text-white hover:bg-[#2A3345] transition-colors cursor-pointer"
            >
              {street === 'river' ? 'Pasar → Showdown' : 'Pasar (Check)'}
            </button>
            <button
              type="button"
              onClick={() => advanceStreet(anteBet)}
              className="rounded-xl bg-[#00E676] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
            >
              Subir +{formatCurrency(anteBet)}
            </button>
            <button
              type="button"
              onClick={() => advanceStreet(anteBet * 2)}
              className="rounded-xl bg-[#FFB300] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:brightness-110 transition-all cursor-pointer"
            >
              Subida Fuerte +{formatCurrency(anteBet * 2)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
