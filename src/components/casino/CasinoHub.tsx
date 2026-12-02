import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Flame, Play, Search, Sparkles } from 'lucide-react';
import { SLOT_CATEGORIES, SLOT_PROVIDERS } from '../../data/casinoData';
import { useApp } from '../../context/AppContext';
import { slotsService } from '../../services/slotsService';
import type { SlotCategory, SlotProvider } from '../../types';
import { cn, formatCurrency } from '../../utils/formatters';
import { SlotCard } from './SlotCard';

export const CasinoHub: React.FC = () => {
  const { openCasinoGame } = useApp();
  const [selectedProvider, setSelectedProvider] = useState<SlotProvider>('Todos');
  const [selectedCategory, setSelectedCategory] = useState<SlotCategory>('Todos');
  const [search, setSearch] = useState('');
  const [jackpot, setJackpot] = useState<number>(() => slotsService.getGlobalJackpot());

  // Tick progressive jackpot every 1.4s
  useEffect(() => {
    const id = window.setInterval(() => {
      setJackpot(slotsService.tickJackpot());
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  const games = useMemo(
    () =>
      slotsService.getCatalog({
        provider: selectedProvider,
        category: selectedCategory,
        search,
      }),
    [selectedProvider, selectedCategory, search]
  );

  const heroGame = useMemo(() => slotsService.getCatalog()[0], []);

  return (
    <div className="space-y-6">
      {/* Golden VIP Jackpot Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#FFB300]/30 bg-gradient-to-br from-[#2A1D0D] via-[#1B1823] to-[#13151B] p-5 sm:p-7"
      >
        <div className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full bg-[#FFB300]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB300]/15 border border-[#FFB300]/35 px-3 py-1 text-[11px] font-extrabold text-[#FFB300]">
              <Crown className="h-3.5 w-3.5" />
              JACKPOT PROGRESIVO PULSO · PRAGMATIC & EVOLUTION
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-black text-white tracking-tight">
              Casino Online & Slots{' '}
              <span className="bg-gradient-to-r from-[#FFB300] to-[#FFE082] bg-clip-text text-transparent">
                de Alto Voltaje
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#A5AEBF] leading-relaxed">
              Disfruta los títulos más icónicos de Pragmatic Play, Hacksaw Gaming, Evolution, PG Soft y Play&apos;n GO con pagos instantáneos y Modo Demo sin riesgo.
            </p>
            {heroGame && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openCasinoGame(heroGame, 'demo')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FFB300] to-[#FFC940] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#08120C] shadow-[0_6px_24px_rgba(255,179,0,0.35)] hover:brightness-110 transition-all cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Jugar {heroGame.title} (Oficial)
                </button>
                <button
                  type="button"
                  onClick={() => openCasinoGame(heroGame, 'real')}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Jugar con Saldo Real
                </button>
              </div>
            )}
          </div>

          {/* Live Jackpot Ticker Box */}
          <div className="shrink-0 rounded-2xl border border-[#FFB300]/35 bg-[#0F1115]/85 backdrop-blur-xl p-5 text-center lg:min-w-[300px] shadow-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FFB300] mb-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Gran Jackpot Acumulado
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-black text-white tabular-nums tracking-tight drop-shadow-[0_0_16px_rgba(255,179,0,0.35)]">
              {formatCurrency(jackpot)}
            </div>
            <div className="mt-2 flex items-center justify-center gap-3 text-[11px] text-[#8C95A6]">
              <span className="flex items-center gap-1 text-[#00E676] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E676] live-dot" />
                14,210 jugadores activos
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Filters Toolbar: Categories + Search */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Categories */}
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
                      ? 'bg-[#FFB300] border-[#FFB300] text-[#08120C] shadow-[0_0_16px_rgba(255,179,0,0.28)]'
                      : 'bg-[#181B20] border-[#252A35] text-[#9BA3B4] hover:text-white hover:border-[#374051]'
                  )}
                >
                  {cat === 'Populares' && <Flame className="h-3.5 w-3.5" />}
                  {cat === 'Jackpots' && <Sparkles className="h-3.5 w-3.5" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Instant Search */}
          <div className="relative md:w-72 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7687]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar slot, proveedor o tema..."
              className="w-full rounded-xl border border-[#262C37] bg-[#181B20] pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-[#6E7687] focus:border-[#FFB300] focus:outline-none"
            />
          </div>
        </div>

        {/* Providers Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7687] shrink-0 mr-1">
            Proveedores:
          </span>
          {SLOT_PROVIDERS.map((prov) => {
            const active = selectedProvider === prov;
            return (
              <button
                key={prov}
                type="button"
                onClick={() => setSelectedProvider(prov)}
                className={cn(
                  'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer',
                  active
                    ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                    : 'border-[#242934] bg-[#14171D] text-[#8C95A6] hover:text-white hover:border-[#343C4C]'
                )}
              >
                {prov}
              </button>
            );
          })}
        </div>
      </div>

      {/* Games Grid */}
      {games.length === 0 ? (
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-12 text-center">
          <p className="text-sm font-bold text-white">No se encontraron juegos</p>
          <p className="mt-1 text-xs text-[#7D8597]">
            Prueba limpiando los filtros o seleccionando otro proveedor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3.5 sm:gap-4">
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
