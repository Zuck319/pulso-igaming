import React, { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Shield, Sparkles } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type Suit = '♠' | '♥' | '♦' | '♣';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface PlayingCard {
  id: string;
  suit: Suit;
  rank: Rank;
  hidden?: boolean;
}

type Phase = 'betting' | 'playing' | 'dealer' | 'finished';

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const CHIPS = [
  { val: 1, bg: 'bg-slate-200 text-slate-900 border-slate-400' },
  { val: 5, bg: 'bg-rose-600 text-white border-rose-300' },
  { val: 10, bg: 'bg-sky-600 text-white border-sky-300' },
  { val: 25, bg: 'bg-emerald-600 text-white border-emerald-300' },
  { val: 50, bg: 'bg-purple-600 text-white border-purple-300' },
  { val: 100, bg: 'bg-amber-500 text-slate-950 border-amber-200' },
];

function buildSixDeckShoe(): PlayingCard[] {
  const shoe: PlayingCard[] = [];
  let seq = 0;
  for (let d = 0; d < 6; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        shoe.push({ id: `c_${d}_${suit}_${rank}_${seq++}`, suit, rank });
      }
    }
  }
  // Fisher-Yates shuffle using Web Crypto RNG
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = secureInt(0, i);
    const tmp = shoe[i];
    shoe[i] = shoe[j];
    shoe[j] = tmp;
  }
  return shoe;
}

function handValue(cards: PlayingCard[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.hidden) continue;
    if (c.rank === 'A') {
      aces += 1;
      total += 11;
    } else if (c.rank === 'K' || c.rank === 'Q' || c.rank === 'J') {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 && total <= 21 };
}

function isNaturalBlackjack(cards: PlayingCard[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

const CardView: React.FC<{ card: PlayingCard; index: number }> = ({ card, index }) => {
  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <motion.div
      initial={{ opacity: 0, y: -28, rotate: -6, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ duration: 0.24, delay: index * 0.06 }}
      style={{ marginLeft: index === 0 ? 0 : -24 }}
      className={cn(
        'relative h-28 w-20 sm:h-32 sm:w-22 rounded-xl shadow-[0_10px_25px_rgba(0,0,0,0.55)] select-none border shrink-0 flex flex-col justify-between p-2',
        card.hidden
          ? 'bg-gradient-to-br from-[#0B3B2B] via-[#0F172A] to-[#062118] border-[#00E676]/45'
          : 'bg-gradient-to-br from-white via-[#F8FAFC] to-[#E2E8F0] border-slate-300'
      )}
    >
      {card.hidden ? (
        <div className="h-full w-full rounded-lg border border-[#00E676]/30 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(0,230,118,0.18),transparent_70%)]">
          <Sparkles className="h-5 w-5 text-[#00E676]" />
          <span className="mt-1 text-[9px] font-black tracking-widest text-[#00E676]">PULSO</span>
        </div>
      ) : (
        <>
          <div className={cn('leading-none font-black text-sm sm:text-base', isRed ? 'text-rose-600' : 'text-slate-900')}>
            <div>{card.rank}</div>
            <div className="text-xs sm:text-sm">{card.suit}</div>
          </div>
          <div
            className={cn(
              'text-center text-2xl sm:text-3xl leading-none',
              isRed ? 'text-rose-600' : 'text-slate-900'
            )}
          >
            {card.suit}
          </div>
          <div
            className={cn(
              'leading-none font-black text-xs sm:text-sm self-end rotate-180',
              isRed ? 'text-rose-600' : 'text-slate-900'
            )}
          >
            {card.rank}
          </div>
        </>
      )}
    </motion.div>
  );
};

export const BlackjackGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const shoeRef = useRef<PlayingCard[]>(buildSixDeckShoe());
  const [bet, setBet] = useState<number>(10);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [phase, setPhase] = useState<Phase>('betting');
  const [playerCards, setPlayerCards] = useState<PlayingCard[]>([]);
  const [dealerCards, setDealerCards] = useState<PlayingCard[]>([]);
  const [outcomeText, setOutcomeText] = useState<string>('');
  const [outcomeType, setOutcomeType] = useState<'win' | 'loss' | 'push' | 'bj' | null>(null);
  const [lastPayout, setLastPayout] = useState<number>(0);

  const drawCard = useCallback((hidden = false): PlayingCard => {
    if (shoeRef.current.length < 40) {
      shoeRef.current = buildSixDeckShoe();
    }
    const card = shoeRef.current.pop()!;
    return hidden ? { ...card, hidden: true } : { ...card, hidden: false };
  }, []);

  const playerScore = useMemo(() => handValue(playerCards), [playerCards]);
  const dealerScore = useMemo(() => handValue(dealerCards), [dealerCards]);

  const finishDealerTurn = useCallback(
    (pCards: PlayingCard[], dCards: PlayingCard[], wager: number) => {
      setPhase('dealer');
      const revealedDealer: PlayingCard[] = dCards.map((c) => ({ ...c, hidden: false }));
      const pTotal = handValue(pCards).total;

      while (handValue(revealedDealer).total < 17) {
        revealedDealer.push(drawCard(false));
      }

      const dTotal = handValue(revealedDealer).total;
      setDealerCards(revealedDealer);
      setPhase('finished');

      if (dTotal > 21 || pTotal > dTotal) {
        const payout = Number((wager * 2).toFixed(2));
        casinoSounds.win();
        onCredit(payout, 'Blackjack 21 Pro');
        setOutcomeType('win');
        setLastPayout(payout);
        setOutcomeText(
          dTotal > 21
            ? `¡Crupier se pasó (${dTotal})! Ganaste ${formatCurrency(payout)}`
            : `¡Ganaste ${pTotal} vs ${dTotal}! Pago ${formatCurrency(payout)}`
        );
      } else if (pTotal === dTotal) {
        casinoSounds.chip();
        onCredit(wager, 'Blackjack 21 Pro (Empate)');
        setOutcomeType('push');
        setLastPayout(wager);
        setOutcomeText(`Empate en ${pTotal} · Apuesta devuelta (${formatCurrency(wager)})`);
      } else {
        casinoSounds.loss();
        setOutcomeType('loss');
        setLastPayout(0);
        setOutcomeText(`Crupier gana ${dTotal} vs ${pTotal}`);
      }
    },
    [drawCard, onCredit]
  );

  const handleDeal = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Blackjack 21 Pro')) return;

    casinoSounds.card();
    const p1 = drawCard(false);
    const d1 = drawCard(false);
    const p2 = drawCard(false);
    const d2 = drawCard(true);

    const pHand = [p1, p2];
    const dHand = [d1, d2];
    setActiveBet(bet);
    setPlayerCards(pHand);
    setDealerCards(dHand);
    setOutcomeText('');
    setOutcomeType(null);
    setLastPayout(0);

    const playerBJ = isNaturalBlackjack(pHand);
    const dealerFull = [d1, { ...d2, hidden: false }];
    const dealerBJ = isNaturalBlackjack(dealerFull);

    if (playerBJ || dealerBJ) {
      setDealerCards(dealerFull);
      setPhase('finished');
      if (playerBJ && !dealerBJ) {
        const payout = Number((bet * 2.5).toFixed(2));
        casinoSounds.bigWin();
        onCredit(payout, 'Blackjack Natural 3:2');
        setOutcomeType('bj');
        setLastPayout(payout);
        setOutcomeText(`¡BLACKJACK NATURAL 3:2! Ganaste ${formatCurrency(payout)}`);
      } else if (playerBJ && dealerBJ) {
        casinoSounds.chip();
        onCredit(bet, 'Blackjack 21 Pro (Empate)');
        setOutcomeType('push');
        setLastPayout(bet);
        setOutcomeText(`Ambos con Blackjack · Empate (${formatCurrency(bet)} devueltos)`);
      } else {
        casinoSounds.loss();
        setOutcomeType('loss');
        setOutcomeText('El crupier tiene Blackjack natural (21).');
      }
      return;
    }

    setPhase('playing');
  };

  const handleHit = () => {
    if (phase !== 'playing') return;
    casinoSounds.card();
    const nextCards = [...playerCards, drawCard(false)];
    setPlayerCards(nextCards);
    const score = handValue(nextCards).total;
    if (score > 21) {
      casinoSounds.loss();
      setDealerCards((prev) => prev.map((c) => ({ ...c, hidden: false })));
      setPhase('finished');
      setOutcomeType('loss');
      setLastPayout(0);
      setOutcomeText(`Te pasaste con ${score} (Bust).`);
    } else if (score === 21) {
      finishDealerTurn(nextCards, dealerCards, activeBet);
    }
  };

  const handleStand = () => {
    if (phase !== 'playing') return;
    finishDealerTurn(playerCards, dealerCards, activeBet);
  };

  const handleDouble = () => {
    if (phase !== 'playing' || playerCards.length !== 2) return;
    if (availableBalance < activeBet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(activeBet, 'Doblar Blackjack 21 Pro')) return;
    const doubledWager = Number((activeBet * 2).toFixed(2));
    setActiveBet(doubledWager);

    const nextCards = [...playerCards, drawCard(false)];
    setPlayerCards(nextCards);
    const score = handValue(nextCards).total;
    if (score > 21) {
      setDealerCards((prev) => prev.map((c) => ({ ...c, hidden: false })));
      setPhase('finished');
      setOutcomeType('loss');
      setLastPayout(0);
      setOutcomeText(`Doblaste y te pasaste con ${score}.`);
    } else {
      finishDealerTurn(nextCards, dealerCards, doubledWager);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Betting Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-[#252C38] bg-[#14171D] p-4 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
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
              disabled={phase === 'playing' || phase === 'dealer'}
              value={bet || ''}
              onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-[#2B3240] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-base font-extrabold text-white focus:border-[#00E676] focus:outline-none disabled:opacity-50"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#6E7687]">
              MXN
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {CHIPS.map((c) => (
              <button
                key={c.val}
                type="button"
                disabled={phase === 'playing' || phase === 'dealer'}
                onClick={() => {
                  casinoSounds.chip();
                  setBet(c.val);
                }}
                className={cn(
                  'mx-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed font-mono text-xs font-black shadow-lg transition-all cursor-pointer disabled:opacity-40',
                  c.bg,
                  bet === c.val ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'
                )}
              >
                ${c.val}
              </button>
            ))}
          </div>

          {/* Primary Action */}
          {phase === 'betting' || phase === 'finished' ? (
            <button
              type="button"
              onClick={handleDeal}
              className="w-full rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
            >
              {phase === 'finished' ? `Repartir de Nuevo (${formatCurrency(bet)})` : `Repartir Cartas (${formatCurrency(bet)})`}
            </button>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleHit}
                  className="rounded-xl bg-[#00E676] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
                >
                  Pedir (Hit)
                </button>
                <button
                  type="button"
                  onClick={handleStand}
                  className="rounded-xl bg-[#FFB300] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:brightness-110 transition-all cursor-pointer"
                >
                  Plantarse
                </button>
              </div>
              <button
                type="button"
                disabled={playerCards.length !== 2 || availableBalance < activeBet}
                onClick={handleDouble}
                className="w-full rounded-xl border border-sky-400/40 bg-sky-500/15 py-2.5 text-xs font-extrabold text-sky-300 hover:bg-sky-500/25 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                Doblar 2x (+{formatCurrency(activeBet)})
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#232833] bg-[#0F1115] p-3 text-[11px] text-[#8C95A6] space-y-1">
          <div className="flex items-center gap-1.5 text-white font-bold">
            <Shield className="h-3.5 w-3.5 text-[#00E676]" /> Reglas Oficiales Blackjack 21
          </div>
          <p>• Blackjack natural paga 3:2 (2.5x) · 6 barajas</p>
          <p>• Crupier pide hasta 16 y se planta en 17</p>
          <p>• RNG Criptográfico (`crypto.getRandomValues`)</p>
        </div>
      </div>

      {/* Right Luxury Vegas Mahogany-Rail Blackjack Felt Table */}
      <div className="lg:col-span-8 relative rounded-3xl border-[6px] border-[#4A2210] bg-[radial-gradient(ellipse_at_top,#115E3B_0%,#083823_58%,#041F13_100%)] p-5 sm:p-6 min-h-[390px] flex flex-col justify-between overflow-hidden shadow-[inset_0_0_50px_rgba(0,0,0,0.65)]">
        {/* Decorative Gold Table Arc & Card Shoe */}
        <svg viewBox="0 0 600 220" className="pointer-events-none absolute inset-x-0 top-10 w-full opacity-25">
          <path d="M 40 40 Q 300 210 560 40" fill="none" stroke="#FDE68A" strokeWidth="2" />
          <path d="M 70 30 Q 300 185 530 30" fill="none" stroke="#FDE68A" strokeWidth="1" strokeDasharray="6 6" />
        </svg>
        <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 text-[9px] font-mono font-bold text-[#D4A853] tracking-wider">
          ZAPATO 6 BARAJAS
        </div>
        <div className="pointer-events-none absolute inset-x-10 top-1/2 -translate-y-1/2 py-1.5 text-center text-[10px] font-black tracking-[0.28em] text-[#FDE68A]/25 uppercase">
          BLACKJACK PAGA 3 A 2 · CRUPIER SE PLANTA EN 17
        </div>

        {/* Dealer Hand */}
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/80">
              Crupier
            </span>
            {dealerCards.length > 0 && (
              <span className="rounded-full bg-black/50 border border-white/15 px-2.5 py-0.5 font-mono text-xs font-black text-white">
                {dealerScore.total}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center min-h-[120px]">
            {dealerCards.length === 0 ? (
              <div className="h-28 w-20 rounded-xl border border-dashed border-white/15 flex items-center justify-center text-[11px] text-white/30">
                Mesa lista
              </div>
            ) : (
              dealerCards.map((c, idx) => <CardView key={c.id} card={c} index={idx} />)
            )}
          </div>
        </div>

        {/* Center Outcome Banner */}
        <div className="relative z-10 my-2 min-h-[42px] flex items-center justify-center">
          {outcomeText && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn(
                'rounded-xl border px-4 py-2 text-xs sm:text-sm font-black shadow-xl text-center',
                outcomeType === 'bj' || outcomeType === 'win'
                  ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                  : outcomeType === 'push'
                  ? 'border-[#FFB300] bg-[#FFB300]/20 text-[#FFB300]'
                  : 'border-[#FF4D5E] bg-[#FF4D5E]/20 text-[#FF8A95]'
              )}
            >
              {outcomeText}
            </motion.div>
          )}
        </div>

        {/* Player Hand */}
        <div className="relative z-10 flex flex-col items-center gap-2">
          <div className="flex items-center justify-center min-h-[120px]">
            {playerCards.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 text-emerald-200/50 text-xs">
                <RotateCcw className="h-5 w-5 opacity-60" />
                <span>Elige tu apuesta y presiona Repartir</span>
              </div>
            ) : (
              playerCards.map((c, idx) => <CardView key={c.id} card={c} index={idx} />)
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/80">
              Tu Mano
            </span>
            {playerCards.length > 0 && (
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 font-mono text-xs font-black',
                  playerScore.total > 21
                    ? 'bg-[#FF4D5E]/25 border-[#FF4D5E] text-[#FF8A95]'
                    : playerScore.total === 21
                    ? 'bg-[#00E676]/25 border-[#00E676] text-[#00E676]'
                    : 'bg-black/50 border-white/15 text-white'
                )}
              >
                {playerScore.total}
                {playerScore.soft && playerScore.total < 21 ? ' (Suave)' : ''}
              </span>
            )}
            {activeBet > 0 && phase !== 'betting' && (
              <span className="rounded-full bg-[#FFB300]/20 border border-[#FFB300]/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FFB300]">
                En juego: {formatCurrency(activeBet)}
              </span>
            )}
            {lastPayout > 0 && phase === 'finished' && (
              <span className="rounded-full bg-[#00E676]/20 border border-[#00E676]/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#00E676]">
                +{formatCurrency(lastPayout)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
