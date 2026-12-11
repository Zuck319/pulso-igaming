import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Sparkles } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type Suit = '♠' | '♥' | '♦' | '♣';
const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
type Rank = (typeof RANKS)[number];

interface BacCard {
  id: string;
  suit: Suit;
  rank: Rank;
  points: number;
}

type BacSide = 'player' | 'banker' | 'tie';

const CHIPS = [
  { val: 1, bg: 'bg-slate-200 text-slate-900 border-slate-400' },
  { val: 5, bg: 'bg-rose-600 text-white border-rose-300' },
  { val: 10, bg: 'bg-sky-600 text-white border-sky-300' },
  { val: 25, bg: 'bg-emerald-600 text-white border-emerald-300' },
  { val: 50, bg: 'bg-purple-600 text-white border-purple-300' },
  { val: 100, bg: 'bg-amber-500 text-slate-950 border-amber-200' },
];

function buildShoe(): BacCard[] {
  const shoe: BacCard[] = [];
  let seq = 0;
  for (let d = 0; d < 8; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        const points =
          rank === 'A' ? 1 : rank === '10' || rank === 'J' || rank === 'Q' || rank === 'K' ? 0 : Number(rank);
        shoe.push({ id: `bc_${d}_${suit}_${rank}_${seq++}`, suit, rank, points });
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = secureInt(0, i);
    const tmp = shoe[i];
    shoe[i] = shoe[j];
    shoe[j] = tmp;
  }
  return shoe;
}

function bacTotal(cards: BacCard[]): number {
  return cards.reduce((s, c) => s + c.points, 0) % 10;
}

const MiniCard: React.FC<{ card: BacCard; idx: number }> = ({ card, idx }) => {
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <motion.div
      initial={{ opacity: 0, y: -22, scale: 0.88 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, delay: idx * 0.14 }}
      className="h-24 w-17 sm:h-28 sm:w-20 rounded-xl border border-slate-300 bg-gradient-to-br from-white via-[#F8FAFC] to-[#E2E8F0] p-2 flex flex-col justify-between shadow-xl select-none"
    >
      <div className={cn('font-black leading-none text-xs sm:text-sm', isRed ? 'text-rose-600' : 'text-slate-900')}>
        <div>{card.rank}</div>
        <div>{card.suit}</div>
      </div>
      <div className={cn('text-center text-xl sm:text-2xl leading-none', isRed ? 'text-rose-600' : 'text-slate-900')}>
        {card.suit}
      </div>
      <div className={cn('font-black leading-none text-[10px] self-end rotate-180', isRed ? 'text-rose-600' : 'text-slate-900')}>
        {card.rank}
      </div>
    </motion.div>
  );
};

export const BaccaratGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const shoeRef = useRef<BacCard[]>(buildShoe());
  const [bet, setBet] = useState<number>(10);
  const [selectedSide, setSelectedSide] = useState<BacSide>('player');
  const [dealing, setDealing] = useState(false);
  const [playerCards, setPlayerCards] = useState<BacCard[]>([]);
  const [bankerCards, setBankerCards] = useState<BacCard[]>([]);
  const [winner, setWinner] = useState<BacSide | null>(null);
  const [payout, setPayout] = useState<number>(0);
  const [history, setHistory] = useState<BacSide[]>(['banker', 'player', 'banker', 'tie', 'player']);

  const draw = (): BacCard => {
    if (shoeRef.current.length < 20) shoeRef.current = buildShoe();
    return shoeRef.current.pop()!;
  };

  const handleDeal = () => {
    if (dealing || bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, `Apuesta Baccarat VIP (${selectedSide.toUpperCase()})`)) return;

    casinoSounds.card();
    setDealing(true);
    setWinner(null);
    setPayout(0);

    const pHand: BacCard[] = [draw(), draw()];
    const bHand: BacCard[] = [draw(), draw()];

    const pInit = bacTotal(pHand);
    const bInit = bacTotal(bHand);

    // Official Casino Baccarat 3rd-card drawing rules
    if (pInit < 8 && bInit < 8) {
      let playerThird: BacCard | null = null;
      if (pInit <= 5) {
        playerThird = draw();
        pHand.push(playerThird);
      }

      if (!playerThird) {
        if (bInit <= 5) bHand.push(draw());
      } else {
        const pt = playerThird.points;
        const bankerDraws =
          bInit <= 2 ||
          (bInit === 3 && pt !== 8) ||
          (bInit === 4 && pt >= 2 && pt <= 7) ||
          (bInit === 5 && pt >= 4 && pt <= 7) ||
          (bInit === 6 && (pt === 6 || pt === 7));
        if (bankerDraws) bHand.push(draw());
      }
    }

    setPlayerCards(pHand);
    setBankerCards(bHand);

    window.setTimeout(() => {
      const pFinal = bacTotal(pHand);
      const bFinal = bacTotal(bHand);
      const roundWinner: BacSide =
        pFinal > bFinal ? 'player' : bFinal > pFinal ? 'banker' : 'tie';

      setWinner(roundWinner);
      setHistory((prev) => [roundWinner, ...prev].slice(0, 14));

      let winAmt = 0;
      if (selectedSide === roundWinner) {
        const mult = roundWinner === 'player' ? 2 : roundWinner === 'banker' ? 1.95 : 9;
        winAmt = Number((bet * mult).toFixed(2));
      } else if (roundWinner === 'tie' && selectedSide !== 'tie') {
        // Push on tie when betting Player or Banker
        winAmt = bet;
      }

      setPayout(winAmt);
      if (winAmt > 0) {
        if (roundWinner === 'tie' && selectedSide === 'tie') casinoSounds.bigWin();
        else casinoSounds.win();
        onCredit(
          winAmt,
          roundWinner === 'tie' && selectedSide !== 'tie'
            ? 'Baccarat VIP (Empate · Devolución)'
            : `Baccarat VIP (${roundWinner.toUpperCase()})`
        );
      }
      setDealing(false);
    }, 620);
  };

  return (
    <div className="space-y-4">
      {/* Luxury Mahogany-Rail Macau Baccarat Table */}
      <div className="rounded-3xl border-[6px] border-[#4A2210] bg-[radial-gradient(ellipse_at_top,#5B1226_0%,#2A0914_58%,#12060A_100%)] p-5 sm:p-6 space-y-5 shadow-[inset_0_0_50px_rgba(0,0,0,0.7)]">
        {/* Bead Road History */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFB300]">
            <Crown className="h-4 w-4" /> Baccarat Punto y Banca (8 Barajas)
          </span>
          <div className="flex items-center gap-1">
            {history.map((h, i) => (
              <span
                key={i}
                className={cn(
                  'h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-black text-white',
                  h === 'player'
                    ? 'bg-sky-600'
                    : h === 'banker'
                    ? 'bg-rose-600'
                    : 'bg-emerald-600'
                )}
              >
                {h === 'player' ? 'P' : h === 'banker' ? 'B' : 'E'}
              </span>
            ))}
          </div>
        </div>

        {/* Hands Comparison */}
        <div className="grid grid-cols-2 gap-4 items-start">
          <div
            className={cn(
              'rounded-2xl border p-4 flex flex-col items-center gap-3 transition-all',
              winner === 'player'
                ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_25px_rgba(56,189,248,0.28)]'
                : 'border-white/10 bg-black/25'
            )}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-sky-300">
                Jugador (Punto)
              </span>
              {playerCards.length > 0 && (
                <span className="rounded-lg bg-sky-500 px-2 py-0.5 font-mono text-sm font-black text-white">
                  {bacTotal(playerCards)}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-1.5 min-h-[112px]">
              {playerCards.length === 0 ? (
                <span className="text-xs text-white/30">Esperando reparto...</span>
              ) : (
                playerCards.map((c, idx) => <MiniCard key={c.id} card={c} idx={idx} />)
              )}
            </div>
          </div>

          <div
            className={cn(
              'rounded-2xl border p-4 flex flex-col items-center gap-3 transition-all',
              winner === 'banker'
                ? 'border-rose-400 bg-rose-500/15 shadow-[0_0_25px_rgba(244,63,94,0.28)]'
                : 'border-white/10 bg-black/25'
            )}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-rose-300">
                Banca (Banker)
              </span>
              {bankerCards.length > 0 && (
                <span className="rounded-lg bg-rose-600 px-2 py-0.5 font-mono text-sm font-black text-white">
                  {bacTotal(bankerCards)}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-1.5 min-h-[112px]">
              {bankerCards.length === 0 ? (
                <span className="text-xs text-white/30">Esperando reparto...</span>
              ) : (
                bankerCards.map((c, idx) => <MiniCard key={c.id} card={c} idx={idx} />)
              )}
            </div>
          </div>
        </div>

        {/* Result Banner */}
        {winner && (
          <div
            className={cn(
              'rounded-xl border px-4 py-2 text-center text-xs sm:text-sm font-black',
              payout > 0
                ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                : 'border-[#FF4D5E]/40 bg-[#FF4D5E]/15 text-[#FF8A95]'
            )}
          >
            {winner === 'player'
              ? 'Gana JUGADOR'
              : winner === 'banker'
              ? 'Gana BANCA'
              : '¡EMPATE!'}
            {payout > 0 ? ` · Cobraste ${formatCurrency(payout)}` : ' · Intenta la siguiente mano'}
          </div>
        )}

        {/* Bet Side Selector */}
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'player', label: 'JUGADOR', mult: '2.00x', cls: 'border-sky-400 bg-sky-500/20 text-sky-200' },
              { id: 'tie', label: 'EMPATE', mult: '9.00x', cls: 'border-emerald-400 bg-emerald-500/20 text-emerald-200' },
              { id: 'banker', label: 'BANCA', mult: '1.95x', cls: 'border-rose-400 bg-rose-500/20 text-rose-200' },
            ] as { id: BacSide; label: string; mult: string; cls: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={dealing}
              onClick={() => setSelectedSide(s.id)}
              className={cn(
                'rounded-xl border-2 py-3 text-center transition-all cursor-pointer',
                selectedSide === s.id
                  ? s.cls
                  : 'border-white/10 bg-black/30 text-[#9BA3B4] hover:text-white'
              )}
            >
              <span className="block text-xs sm:text-sm font-black">{s.label}</span>
              <span className="font-mono text-[11px] font-bold opacity-85">Paga {s.mult}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Chips & Deal */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Ficha:</span>
          {CHIPS.map((c) => (
            <button
              key={c.val}
              type="button"
              disabled={dealing}
              onClick={() => {
                casinoSounds.chip();
                setBet(c.val);
              }}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed font-mono text-[11px] font-black shadow-lg transition-all cursor-pointer disabled:opacity-40',
                c.bg,
                bet === c.val ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'
              )}
            >
              ${c.val}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={dealing}
          onClick={handleDeal}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-6 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {dealing ? 'Repartiendo...' : `Repartir (${formatCurrency(bet)})`}
        </button>
      </div>
    </div>
  );
};
