import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Search, Sparkles } from 'lucide-react';
import { SLOT_CATEGORIES } from '../../data/casinoData';
import { useApp } from '../../context/AppContext';
import { slotsService } from '../../services/slotsService';
import type { SlotCategory } from '../../types';
import { cn } from '../../utils/formatters';
import { SlotCard } from './SlotCard';

export const CasinoHub: React.FC = () => {
  const { openCasinoGame } = useApp();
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
      {/* Luxury Casino Lobby Header */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4A853]/20 bg-gradient-to-br from-[#16131A] via-[#10131A] to-[#0D1117] p-5 sm:p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.18)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/30 bg-[#D4A853]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E6C06E] mb-2">
              <Crown className="h-3 w-3" />
              PULSO VIP CASINO
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              Sala de Casino
              <Sparkles className="h-5 w-5 text-[#D4A853]" />
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#9CA3AF]">
              11 juegos originales PULSO · Apuestas desde $1.00 MXN o Práctica Gratis
            </p>
          </div>

          <div className="relative sm:w-64 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar juego..."
              className="w-full rounded-xl border border-white/[0.09] bg-[#0B0D13]/90 pl-9 pr-3.5 py-2.5 text-xs text-white placeholder-[#6B7280] focus:border-[#D4A853]/50 focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-white/[0.06] pb-3.5">
        {SLOT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-[#D4A853] to-[#B9892F] text-[#0A0C10] font-bold shadow-[0_4px_14px_rgba(212,168,83,0.28)]'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06]'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Spacious Gallery Grid */}
      {games.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.06] bg-[#11141A] p-12 text-center">
          <p className="text-sm font-medium text-[#D1D5DB]">No se encontraron juegos</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {games.map((game, idx) => (
            <motion.div
              key={game.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.035, ease: [0.22, 1, 0.36, 1] }}
            >
              <SlotCard
                game={game}
                onPlay={(g, mode) => openCasinoGame(g, mode)}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
