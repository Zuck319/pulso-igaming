import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Flame, Play, Search, ShieldCheck, Sparkles } from 'lucide-react';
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

  const heroGame = useMemo(() => slotsService.getCatalog()[0], []);

  return (
    <div className="space-y-6">
      {/* PULSO Originals Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#00E676]/30 bg-gradient-to-br from-[#0A291C] via-[#131823] to-[#111319] p-5 sm:p-7"
      >
        <div className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full bg-[#00E676]/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#FFB300]/12 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/35 px-3 py-1 text-[11px] font-extrabold text-[#00E676]">
              <Crown className="h-3.5 w-3.5" />
              PULSO ORIGINALS · 100% JUEGOS PROPIOS SIN APIS EXTERNAS
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-black text-white tracking-tight">
              Casino Propio PULSO{' '}
              <span className="bg-gradient-to-r from-[#00E676] to-[#FFB300] bg-clip-text text-transparent">
                en Tiempo Real
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#A5AEBF] leading-relaxed">
              11 juegos propios programados nativamente: Ruleta Europea Pro, Pulso 777 Neon, Pollo Cruza la Calle, Plinko Drops, Blackjack 21, Video Poker, Baccarat VIP, Globo Pop, Crash, Minas 5×5 y Dados.
            </p>
            {heroGame && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openCasinoGame(heroGame, 'real')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#08120C] shadow-[0_6px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-all cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Jugar {heroGame.title}
                </button>
                <button
                  type="button"
                  onClick={() => openCasinoGame(heroGame, 'demo')}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Probar Gratis
                </button>
              </div>
            )}
          </div>

          {/* Real Wallet Status Card */}
          <div className="shrink-0 rounded-2xl border border-[#283140] bg-[#0F1115]/90 backdrop-blur-xl p-5 lg:min-w-[290px] shadow-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#00E676]">
              <ShieldCheck className="h-3.5 w-3.5" /> Tu Cartera de Casino
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-black text-white tabular-nums">
              {formatCurrency(balance)}
            </div>
            <p className="text-[11px] text-[#8C95A6]">
              Apuestas desde $1.00 MXN · Retiros por SPEI
            </p>
            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="w-full rounded-xl bg-[#FFB300] py-2 text-xs font-black text-[#08120C] hover:brightness-110 transition-all cursor-pointer"
            >
              Recargar con Mercado Pago / SPEI
            </button>
          </div>
        </div>
      </motion.div>

      {/* Filters Toolbar: Categories + Search */}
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
                  'shrink-0 flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all cursor-pointer',
                  active
                    ? 'bg-[#00E676] border-[#00E676] text-[#08120C] shadow-[0_0_16px_rgba(0,230,118,0.28)]'
                    : 'bg-[#181B20] border-[#252A35] text-[#9BA3B4] hover:text-white hover:border-[#374051]'
                )}
              >
                {cat === 'Populares' && <Flame className="h-3.5 w-3.5" />}
                {cat === 'Slots Propios' && <Sparkles className="h-3.5 w-3.5" />}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="relative md:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7687]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar Blackjack, Crash, Minas..."
            className="w-full rounded-xl border border-[#262C37] bg-[#181B20] pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-[#6E7687] focus:border-[#00E676] focus:outline-none"
          />
        </div>
      </div>

      {/* Games Grid */}
      {games.length === 0 ? (
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-12 text-center">
          <p className="text-sm font-bold text-white">No se encontraron juegos</p>
          <p className="mt-1 text-xs text-[#7D8597]">
            Prueba limpiando los filtros o escribiendo otro nombre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
