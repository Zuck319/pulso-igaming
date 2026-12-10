import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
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
      {/* Editorial Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Casino
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#6B7280]">
            11 juegos originales PULSO · Apuestas desde $1.00 MXN o Práctica Gratis
          </p>
        </div>

        <div className="relative sm:w-60 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B7280]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar juego..."
            className="w-full rounded-lg border border-white/[0.07] bg-[#11141A] pl-8 pr-3 py-2 text-xs text-white placeholder-[#6B7280] focus:border-white/[0.2] focus:outline-none"
          />
        </div>
      </div>

      {/* Minimal Category Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.06] pb-3">
        {SLOT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-white text-[#0A0C10] font-semibold'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04]'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Spacious Gallery Grid */}
      {games.length === 0 ? (
        <div className="rounded-xl border border-white/[0.05] bg-[#11141A] p-12 text-center">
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
