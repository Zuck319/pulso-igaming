import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SLOT_CATEGORIES } from '../../data/casinoData';
import { useApp } from '../../context/AppContext';
import { slotsService } from '../../services/slotsService';
import type { SlotCategory } from '../../types';
import { cn, formatCurrency } from '../../utils/formatters';
import { SlotCard } from './SlotCard';

export const CasinoHub: React.FC = () => {
  const { openCasinoGame, balance, openWalletModal } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<SlotCategory>('Todos');
  const [search, setSearch] = useState('');

  const games = useMemo(
    () =>
      slotsService.getCatalog({
        category: selectedCategory,
        search,
      }),
    [selectedCategory, search]
  );

  return (
    <div className="space-y-6">
      {/* Clean Minimalist Casino Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-[#14171D] px-5 py-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00E676]">
            PULSO Originals · 100% Propios
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
            Casino
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8C95A6]">
            11 juegos propios con RNG criptográfico · Apuestas desde $1.00 MXN o Práctica Gratis.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="rounded-xl border border-white/[0.06] bg-[#0F1115] px-4 py-2.5 text-right">
            <span className="block text-[10px] font-semibold text-[#7D8597]">Saldo Real</span>
            <span className="font-mono text-sm sm:text-base font-black text-white tabular-nums">
              {formatCurrency(balance)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openWalletModal('deposit')}
            className="rounded-xl bg-[#00E676] px-4 py-3 text-xs font-extrabold text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            Depositar
          </button>
        </div>
      </div>

      {/* Calm Filter & Search Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {SLOT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer',
                  active
                    ? 'bg-[#00E676] border-[#00E676] text-[#08120C]'
                    : 'bg-[#14171D] border-white/[0.06] text-[#9BA3B4] hover:text-white'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative md:w-64 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7687]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar juego..."
            className="w-full rounded-xl border border-white/[0.07] bg-[#14171D] pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-[#6E7687] focus:border-[#00E676] focus:outline-none"
          />
        </div>
      </div>

      {/* Spacious Games Grid */}
      {games.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.06] bg-[#14171D] p-12 text-center">
          <p className="text-sm font-bold text-white">No se encontraron juegos</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {games.map((game) => (
            <SlotCard
              key={game.id}
              game={game}
              onPlay={(g, mode) => openCasinoGame(g, mode)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
