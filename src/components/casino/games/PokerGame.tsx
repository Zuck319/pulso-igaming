import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, HelpCircle, ShieldCheck, Sparkles, Trophy, X } from 'lucide-react';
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
  stack: number;
  cards: Card[];
  folded: boolean;
  actionBadge: string;
  contributed: number;
}

interface HandEvaluation {
  category: number; // 0..9
  label: string;
  score: number;
  bestCardIds: string[];
}

const CHIPS = [
  { val: 1, bg: 'bg-slate-200 text-slate-900 border-slate-400' },
  { val: 5, bg: 'bg-rose-600 text-white border-rose-300' },
  { val: 10, bg: 'bg-sky-600 text-white border-sky-300' },
  { val: 25, bg: 'bg-emerald-600 text-white border-emerald-300' },
  { val: 50, bg: 'bg-purple-600 text-white border-purple-300' },
  { val: 100, bg: 'bg-amber-500 text-slate-950 border-amber-200' },
];

const HAND_GUIDE = [
  { rank: '1. Escalera Real', ex: 'A♠ K♠ Q♠ J♠ 10♠', desc: 'Del 10 al As del mismo palo' },
  { rank: '2. Escalera de Color', ex: '9♥ 8♥ 7♥ 6♥ 5♥', desc: '5 seguidas del mismo palo' },
  { rank: '3. Póker', ex: 'K♠ K♥ K♦ K♣ 4♠', desc: '4 cartas iguales' },
  { rank: '4. Full House', ex: 'Q♠ Q♥ Q♦ 7♣ 7♠', desc: 'Un Trío + un Par' },
  { rank: '5. Color (Flush)', ex: 'A♦ J♦ 8♦ 5♦ 2♦', desc: '5 cartas del mismo palo' },
  { rank: '6. Escalera', ex: '10♠ 9♦ 8♣ 7♥ 6♠', desc: '5 cartas seguidas' },
  { rank: '7. Trío', ex: '8♠ 8♥ 8♦ K♣ 3♠', desc: '3 cartas iguales' },
  { rank: '8. Doble Par', ex: 'J♠ J♦ 5♥ 5♣ A♠', desc: '2 pares distintos' },
  { rank: '9. Par', ex: 'A♠ A♥ 9♦ 6♣ 2♠', desc: '2 cartas iguales' },
  { rank: '10. Carta Alta', ex: 'A♠ Q♦ 9♣ 6♥ 3♠', desc: 'Gana la carta más alta' },
];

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
  const ids = cards.map((c) => c.id);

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
    return { category: 9, label: CATEGORY_LABELS[9], score: encodeScore(9, [14]), bestCardIds: ids };
  }
  if (isFlush && isStraight) {
    return { category: 8, label: CATEGORY_LABELS[8], score: encodeScore(8, [straightHigh]), bestCardIds: ids };
  }
  if (groups[0][1] === 4) {
    return { category: 7, label: CATEGORY_LABELS[7], score: encodeScore(7, [groups[0][0], groups[1][0]]), bestCardIds: ids };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { category: 6, label: CATEGORY_LABELS[6], score: encodeScore(6, [groups[0][0], groups[1][0]]), bestCardIds: ids };
  }
  if (isFlush) {
    return { category: 5, label: CATEGORY_LABELS[5], score: encodeScore(5, values), bestCardIds: ids };
  }
  if (isStraight) {
    return { category: 4, label: CATEGORY_LABELS[4], score: encodeScore(4, [straightHigh]), bestCardIds: ids };
  }
  if (groups[0][1] === 3) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return { category: 3, label: CATEGORY_LABELS[3], score: encodeScore(3, [groups[0][0], ...kickers]), bestCardIds: ids };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return { category: 2, label: CATEGORY_LABELS[2], score: encodeScore(2, [groups[0][0], groups[1][0], groups[2][0]]), bestCardIds: ids };
  }
  if (groups[0][1] === 2) {
    const kickers = groups.slice(1).map((g) => g[0]);
    return { category: 1, label: CATEGORY_LABELS[1], score: encodeScore(1, [groups[0][0], ...kickers]), bestCardIds: ids };
  }
  return { category: 0, label: CATEGORY_LABELS[0], score: encodeScore(0, values), bestCardIds: ids };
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
        bestCardIds: [sorted[0].id, sorted[1].id],
      };
    }
    return {
      category: 0,
      label: sorted[0] ? `Carta Alta (${sorted[0].rank})` : 'Sin cartas',
      score: encodeScore(0, sorted.map((c) => c.value)),
      bestCardIds: sorted[0] ? [sorted[0].id] : [],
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

function handStrengthInfo(ev: HandEvaluation | null, holeCards: Card[]) {
  if (!ev) return { pct: 0, label: 'Listo', color: 'bg-slate-500', tip: 'Presiona Repartir para iniciar' };
  const highHole = holeCards.length === 2 && holeCards[0].value >= 11 && holeCards[1].value >= 11;
  if (ev.category >= 5) return { pct: 96, label: '🔥 MONSTRUO', color: 'bg-[#00E676]', tip: '¡Jugada enorme! Sube para agrandar el pozo.' };
  if (ev.category >= 3) return { pct: 80, label: 'MUY FUERTE', color: 'bg-[#00E676]', tip: 'Excelente mano, ideal para Subir.' };
  if (ev.category === 2) return { pct: 66, label: 'FUERTE', color: 'bg-emerald-400', tip: 'Doble Par sólido · Puedes Subir o Igualar.' };
  if (ev.category === 1) return { pct: 48, label: 'MEDIA', color: 'bg-[#FFB300]', tip: 'Tienes un Par · Conviene Pasar o Igualar.' };
  if (highHole) return { pct: 35, label: 'PROYECTO', color: 'bg-sky-400', tip: 'Cartas altas · Mira las comunitarias.' };
  return { pct: 18, label: 'DÉBIL', color: 'bg-[#FF4D5E]', tip: 'Mano baja · Pasa gratis o retírate si suben.' };
}

const PokerCardView: React.FC<{
  card?: Card;
  hidden?: boolean;
  highlighted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}> = ({ card, hidden, highlighted, size = 'md' }) => {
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
      animate={{ opacity: 1, y: highlighted ? -5 : 0, scale: 1 }}
      transition={{ duration: 0.22 }}
      className={cn(
        dim,
        'rounded-lg border-2 bg-gradient-to-br from-white via-[#F8FAFC] to-[#E2E8F0] flex flex-col justify-between shadow-xl select-none shrink-0 transition-all',
        highlighted
          ? 'border-[#FFB300] ring-2 ring-[#FFB300]/75 shadow-[0_0_22px_rgba(255,179,0,0.45)]'
          : 'border-slate-300'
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
  const [toCall, setToCall] = useState<number>(0);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [communityCards, setCommunityCards] = useState<Card[]>([]);
  const [showGuide, setShowGuide] = useState(false);
  const [seats, setSeats] = useState<SeatState[]>([
    { id: 'bot1', name: 'El Tiburón', avatar: '🦈', stack: 2500, cards: [], folded: false, actionBadge: '', contributed: 0 },
    { id: 'dealer', name: 'Crupier VIP', avatar: '🎩', stack: 5000, cards: [], folded: false, actionBadge: '', contributed: 0 },
    { id: 'bot2', name: 'La Reina', avatar: '👑', stack: 3200, cards: [], folded: false, actionBadge: '', contributed: 0 },
  ]);
  const [winnerBanner, setWinnerBanner] = useState<string>('');
  const [playerWon, setPlayerWon] = useState<boolean | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const playerEval = useMemo(
    () => (playerCards.length > 0 ? evaluateBestHand([...playerCards, ...communityCards]) : null),
    [playerCards, communityCards]
  );

  const bestCardIdSet = useMemo(
    () => new Set(playerEval?.bestCardIds || []),
    [playerEval]
  );

  const strength = useMemo(
    () => handStrengthInfo(playerEval, playerCards),
    [playerEval, playerCards]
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
    setSeats((prev) => [
      { ...prev[0], cards: b1Cards, folded: false, actionBadge: `Ciega ${formatCurrency(anteBet)}`, contributed: anteBet },
      { ...prev[1], cards: dCards, folded: false, actionBadge: `Ciega ${formatCurrency(anteBet)}`, contributed: anteBet },
      { ...prev[2], cards: b2Cards, folded: false, actionBadge: `Ciega ${formatCurrency(anteBet)}`, contributed: anteBet },
    ]);
    setPot(Number((anteBet * 4).toFixed(2)));
    setToCall(0);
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
    setToCall(0);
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
        `Gana ${winners[0].name} con ${winners[0].evalRes.label} · (Tu mano: ${pEval.label})`
      );
    }
  };

  const handlePlayerAction = (extraRaise: number) => {
    if (street === 'idle' || street === 'showdown') return;
    const totalNeeded = Number((toCall + extraRaise).toFixed(2));

    if (totalNeeded > 0) {
      if (availableBalance < totalNeeded) {
        onInsufficientBalance();
        return;
      }
      if (!onDebit(totalNeeded, `Apuesta Texas Hold'em (${street.toUpperCase()})`)) return;
      casinoSounds.chip();
    } else {
      casinoSounds.card();
    }

    let nextPot = pot + totalNeeded;

    // Opponents react to player's Check/Call/Raise
    const nextSeats = seats.map((s) => {
      if (s.folded) return s;
      const handEv = evaluateBestHand([...s.cards, ...communityCards]);
      const strengthScore = handEv.category + (s.cards[0].value + s.cards[1].value) / 28;

      if (extraRaise > 0) {
        const foldThreshold = s.id === 'dealer' ? 0.52 : s.id === 'bot1' ? 0.72 : 0.65;
        if (strengthScore < foldThreshold && secureRandom() < 0.52) {
          return { ...s, folded: true, actionBadge: 'Se retira (Fold)' };
        }
        nextPot += extraRaise;
        return {
          ...s,
          contributed: s.contributed + extraRaise,
          actionBadge: `Iguala +${formatCurrency(extraRaise)}`,
        };
      }
      return { ...s, actionBadge: toCall > 0 ? 'Iguala' : 'Pasa (Check)' };
    });

    nextPot = Number(nextPot.toFixed(2));

    const activeOpponents = nextSeats.filter((s) => !s.folded);
    if (activeOpponents.length === 0) {
      casinoSounds.win();
      onCredit(nextPot, `Texas Hold'em (Rivales se retiraron)`);
      setPot(nextPot);
      setSeats(nextSeats);
      setToCall(0);
      setStreet('showdown');
      setPlayerWon(true);
      setWinnerId('player');
      setWinnerBanner(`¡Todos se retiraron! Te llevas el pozo de ${formatCurrency(nextPot)}`);
      return;
    }

    // Deal next street or resolve Showdown
    let nextCommunity = communityCards;
    let nextStreet: Street = street;

    if (street === 'preflop') {
      nextCommunity = deckRef.current.splice(0, 3);
      nextStreet = 'flop';
    } else if (street === 'flop') {
      nextCommunity = [...communityCards, ...deckRef.current.splice(0, 1)];
      nextStreet = 'turn';
    } else if (street === 'turn') {
      nextCommunity = [...communityCards, ...deckRef.current.splice(0, 1)];
      nextStreet = 'river';
    } else if (street === 'river') {
      setPot(nextPot);
      resolveShowdown(communityCards, nextSeats, nextPot);
      return;
    }

    // Occasionally an active strong bot fires a bet on the new street for authentic Texas Hold'em action!
    let nextToCall = 0;
    const seatsAfterLead = nextSeats.map((s) => {
      if (s.folded || nextToCall > 0) return s;
      const ev = evaluateBestHand([...s.cards, ...nextCommunity]);
      if (ev.category >= 1 && secureRandom() < 0.38) {
        nextToCall = anteBet;
        nextPot = Number((nextPot + anteBet).toFixed(2));
        return { ...s, actionBadge: `Apuesta ${formatCurrency(anteBet)}` };
      }
      return s;
    });

    setCommunityCards(nextCommunity);
    setPot(nextPot);
    setSeats(seatsAfterLead);
    setToCall(nextToCall);
    setStreet(nextStreet);
  };

  const handleFold = () => {
    if (street === 'idle' || street === 'showdown') return;
    casinoSounds.loss();
    setStreet('showdown');
    setToCall(0);
    setPlayerWon(false);
    setWinnerId('dealer');
    setWinnerBanner('Te retiraste de la mano (Fold).');
  };

  const streetSteps: { id: Street; label: string }[] = [
    { id: 'preflop', label: '1. Pre-Flop' },
    { id: 'flop', label: '2. Flop (3)' },
    { id: 'turn', label: '3. Turn (4)' },
    { id: 'river', label: '4. River (5)' },
    { id: 'showdown', label: '5. Showdown' },
  ];

  const isPlaying = street !== 'idle' && street !== 'showdown';

  return (
    <div className="space-y-4">
      {/* Top Progress & How-to-Play Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#252C38] bg-[#14171D] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {streetSteps.map((st) => (
            <span
              key={st.id}
              className={cn(
                'shrink-0 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-extrabold transition-colors',
                street === st.id
                  ? 'bg-[#00E676] text-[#08120C]'
                  : 'bg-[#0F1115] text-[#7D8597]'
              )}
            >
              {st.label}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB300]/40 bg-[#FFB300]/15 px-3 py-1 text-[11px] font-extrabold text-[#FFB300] hover:bg-[#FFB300]/25 transition-colors cursor-pointer"
        >
          {showGuide ? <X className="h-3.5 w-3.5" /> : <HelpCircle className="h-3.5 w-3.5" />}
          {showGuide ? 'Cerrar Guía' : '¿Cómo se juega? · Manos'}
        </button>
      </div>

      {/* Collapsible Beginner-Friendly Poker Hand Guide */}
      {showGuide && (
        <div className="rounded-2xl border border-[#FFB300]/35 bg-[#14171D] p-4 space-y-3">
          <div className="text-xs text-[#CBD3E1] leading-relaxed">
            <strong className="text-[#00E676]">Regla simple del Texas Hold&apos;em:</strong> Recibes{' '}
            <strong>2 cartas privadas</strong> y al centro salen <strong>5 cartas comunitarias</strong>. Combina tus 2 cartas con las del centro para formar la mejor jugada de 5 cartas. Las cartas que forman tu jugada brillan en <strong className="text-[#FFB300]">dorado</strong> automáticamente.
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {HAND_GUIDE.map((h) => (
              <div key={h.rank} className="rounded-xl border border-[#242B37] bg-[#0F1115] p-2">
                <span className="block text-[10px] font-black text-white">{h.rank}</span>
                <span className="block font-mono text-[10px] text-[#00E676] mt-0.5">{h.ex}</span>
                <span className="block text-[9px] text-[#7D8597] mt-0.5">{h.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Luxury Oval Texas Hold'em Table */}
      <div className="relative rounded-3xl border-4 border-[#5C2D16] bg-[radial-gradient(ellipse_at_center,#125B3B_0%,#0B3B26_58%,#062216_100%)] p-4 sm:p-6 shadow-[inset_0_0_50px_rgba(0,0,0,0.65)] space-y-5 overflow-hidden">
        <div className="pointer-events-none absolute inset-4 rounded-[28px] border border-[#F59E0B]/25" />

        {/* Top Row: Crupier + 2 Bots */}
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

                <div className="flex items-center justify-center gap-1">
                  {seat.cards.length === 0 ? (
                    <>
                      <PokerCardView hidden size="sm" />
                      <PokerCardView hidden size="sm" />
                    </>
                  ) : (
                    seat.cards.map((c) => (
                      <PokerCardView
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
                        : seat.actionBadge.startsWith('Apuesta')
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 border border-[#FFB300]/60 px-4 py-1 text-xs sm:text-sm font-black text-[#FFB300] shadow-lg">
              <Trophy className="h-3.5 w-3.5" />
              POZO EN JUEGO: {formatCurrency(pot)}
            </span>
            {toCall > 0 && isPlaying && (
              <span className="rounded-full bg-[#FF4D5E]/25 border border-[#FF4D5E] px-3 py-1 text-[11px] font-black text-[#FF8A95] animate-pulse">
                Un rival apostó {formatCurrency(toCall)} · Iguala o Retírate
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 flex-wrap">
            {Array.from({ length: 5 }).map((_, idx) => {
              const card = communityCards[idx];
              return card ? (
                <PokerCardView
                  key={card.id}
                  card={card}
                  highlighted={bestCardIdSet.has(card.id)}
                  size="md"
                />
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

        {/* Bottom Seat: Player's 2 Hole Cards + Live Strength Meter & Smart Tip */}
        <div
          className={cn(
            'relative z-10 mx-auto max-w-xl rounded-2xl border p-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 transition-all',
            winnerId === 'player'
              ? 'border-[#00E676] bg-[#00E676]/15 shadow-[0_0_25px_rgba(0,230,118,0.3)]'
              : 'border-white/15 bg-black/45'
          )}
        >
          <div className="flex items-center gap-2.5 shrink-0">
            {playerCards.length === 0 ? (
              <>
                <PokerCardView hidden size="lg" />
                <PokerCardView hidden size="lg" />
              </>
            ) : (
              playerCards.map((c) => (
                <PokerCardView
                  key={c.id}
                  card={c}
                  highlighted={bestCardIdSet.has(c.id)}
                  size="lg"
                />
              ))
            )}
          </div>

          <div className="flex-1 w-full space-y-2 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <Crown className="h-3.5 w-3.5 text-[#FFB300]" /> Tu Jugada Actual
              </span>
              {playerEval && (
                <span className="rounded bg-black/50 px-2 py-0.5 text-[10px] font-black text-white">
                  {strength.label}
                </span>
              )}
            </div>

            <p className="font-display text-base sm:text-lg font-black text-white">
              {playerEval ? playerEval.label : 'Presiona Repartir para iniciar'}
            </p>

            {/* Strength Progress Bar */}
            <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
              <div
                style={{ width: `${strength.pct}%` }}
                className={cn('h-full rounded-full transition-all duration-300', strength.color)}
              />
            </div>

            <p className="text-[11px] text-emerald-100/80 flex items-center justify-center sm:justify-start gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00E676] shrink-0" />
              <span>{strength.tip}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        {!isPlaying ? (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Ciega:</span>
              {CHIPS.map((c) => (
                <button
                  key={c.val}
                  type="button"
                  onClick={() => {
                    casinoSounds.chip();
                    setAnteBet(c.val);
                  }}
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed font-mono text-[11px] font-black shadow-lg transition-all cursor-pointer',
                    c.bg,
                    anteBet === c.val ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'
                  )}
                >
                  ${c.val}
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
              onClick={() => handlePlayerAction(0)}
              className="rounded-xl bg-[#1F2532] border border-[#364156] py-3 text-xs sm:text-sm font-black text-white hover:bg-[#2A3345] transition-colors cursor-pointer"
            >
              {toCall > 0
                ? `Igualar ${formatCurrency(toCall)}`
                : street === 'river'
                ? 'Pasar → Showdown'
                : 'Pasar (Check)'}
            </button>
            <button
              type="button"
              onClick={() => handlePlayerAction(anteBet)}
              className="rounded-xl bg-[#00E676] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
            >
              Subir +{formatCurrency(anteBet)}
            </button>
            <button
              type="button"
              onClick={() => handlePlayerAction(anteBet * 2)}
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
