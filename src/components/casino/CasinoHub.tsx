import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Diamond, Plus, Search, Sparkles } from 'lucide-react';
import { SLOT_CATEGORIES } from '../../data/casinoData';
import { useApp } from '../../context/AppContext';
import { slotsService } from '../../services/slotsService';
import type { SlotCategory } from '../../types';
import { cn } from '../../utils/formatters';
import { SlotCard } from './SlotCard';

export const CasinoHub: React.FC = () => {
  const { openCasinoGame, openWalletModal } = useApp();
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
      {/* SALA VIP Highlights Bar */}
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar rounded-xl border border-purple-400/25 bg-gradient-to-r from-[#240B29]/90 via-[#0E1733]/90 to-[#2B0A16]/90 px-3 py-2 text-xs shadow-[0_6px_24px_rgba(0,0,0,0.4)]">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] live-dot" />
          Sala VIP
        </span>
        <div className="flex items-center gap-4 text-[#CBD5E1] whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5">
            Ruleta Europea paga
            <span className="rounded bg-[#D4A853]/20 border border-[#D4A853]/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FDE68A]">
              x36
            </span>
          </span>
          <span className="h-1 w-1 rounded-full bg-[#D4A853]/50" />
          <span className="inline-flex items-center gap-1.5">
            Blackjack Natural 3:2
            <span className="rounded bg-[#10B981]/20 border border-[#10B981]/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#34D399]">
              x2.5
            </span>
          </span>
          <span className="h-1 w-1 rounded-full bg-[#D4A853]/50" />
          <span className="inline-flex items-center gap-1.5">
            <Diamond className="h-3 w-3 text-[#FDE68A]" />
            Pollo Cruza hasta
            <span className="rounded bg-[#D4A853]/20 border border-[#D4A853]/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FDE68A]">
              1,200x
            </span>
          </span>
        </div>
      </div>

      {/* Luxury VIP Casino Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-400/30 bg-gradient-to-br from-[#2B0B2E] via-[#0E1635] to-[#320A19] p-6 sm:p-8 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
        {/* Ornamental Gold Corner Brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-[#D4A853]/55 rounded-tl-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-[#D4A853]/55 rounded-tr-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-[#D4A853]/55 rounded-bl-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-[#D4A853]/55 rounded-br-sm" />

        {/* Geometric Casino Ring Watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] opacity-[0.14]"
        >
          <circle cx="160" cy="160" r="145" fill="none" stroke="#D4A853" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="160" cy="160" r="115" fill="none" stroke="#10B981" strokeWidth="1" />
          <circle cx="160" cy="160" r="82" fill="none" stroke="#D4A853" strokeWidth="1.2" />
          <polygon points="160,22 280,160 160,298 40,160" fill="none" stroke="#D4A853" strokeWidth="0.9" />
        </svg>

        {/* Ambient Spotlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-56 w-[520px] rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.28)_0%,rgba(225,29,72,0.18)_48%,transparent_75%)] blur-2xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A853]/40 bg-[#081715]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FDE68A] mb-3">
              <Crown className="h-3 w-3 text-[#D4A853]" />
              100% Pesos Mexicanos (MXN) · Pagos Reales
            </div>
            <h1 className="font-casino text-2xl sm:text-4xl font-extrabold tracking-wide text-white leading-tight">
              EXPERIENCIA VIP DE{' '}
              <span className="casino-gold-text">CASINO EN LÍNEA</span>
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#B7C7C4] leading-relaxed">
              11 juegos originales PULSO con mesas inmersivas, gráficos en vivo y apuestas desde{' '}
              <span className="font-semibold text-[#34D399]">$1.00 MXN</span> o modo Práctica Gratis.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openWalletModal('deposit')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#E6B84D] px-4 py-2.5 text-xs font-extrabold text-[#05140E] shadow-[0_6px_22px_rgba(16,185,129,0.3)] hover:brightness-110 transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.8]" />
                Abonar Saldo (desde $10 MXN)
              </button>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D4A853]">
                <Sparkles className="h-3.5 w-3.5" />
                Audio procedural y mesas sin scroll
              </span>
            </div>
          </div>

          <div className="relative lg:w-64 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9BB3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar juego..."
              className="w-full rounded-xl border border-[#D4A853]/25 bg-[#071316]/90 pl-9 pr-3.5 py-2.5 text-xs text-white placeholder-[#7B9491] focus:border-[#D4A853]/65 focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-[#D4A853]/15 pb-3.5">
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
                  ? 'bg-gradient-to-r from-[#E6B84D] to-[#C98A2C] text-[#08120C] font-bold shadow-[0_4px_16px_rgba(212,168,83,0.32)]'
                  : 'text-[#A3B8B4] hover:text-white hover:bg-white/[0.06] border border-white/[0.06]'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Spacious Gallery Grid */}
      {games.length === 0 ? (
        <div className="rounded-2xl border border-[#D4A853]/20 bg-[#0A181A]/80 p-12 text-center">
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
