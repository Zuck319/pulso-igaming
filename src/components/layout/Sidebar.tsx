import React from 'react';
import { BarChart3, Dices, History, ReceiptText, Shield, Sparkles, Trophy } from 'lucide-react';
import { INITIAL_CASINO_GAMES } from '../../data/casinoData';
import { SPORT_CATEGORIES } from '../../data/sportsData';
import { useApp } from '../../context/AppContext';
import type { SportId } from '../../types';
import { cn } from '../../utils/formatters';

export const Sidebar: React.FC = () => {
  const {
    sidebarCollapsed,
    activeSection,
    setActiveSection,
    selectedSport,
    setSelectedSport,
    setSelectedEventId,
    activeCasinoGame,
    openCasinoGame,
    events,
    races,
    bets,
    currentUser,
  } = useApp();

  const openBetsCount = bets.filter((b) => b.status === 'open').length;

  const getCountForSport = (sportId: SportId) => {
    const active = events.filter((e) => e.matchState === 'live' || e.matchState === 'upcoming');
    if (sportId === 'all') return active.length;
    if (sportId === 'horses') return races.length;
    return active.filter((e) => e.sportId === sportId).length;
  };

  const handleSelectSport = (sportId: SportId) => {
    setActiveSection('sports');
    setSelectedEventId(null);
    setSelectedSport(sportId);
  };

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col shrink-0 border-r border-purple-400/15 bg-gradient-to-b from-[#13081C]/90 via-[#0B1024]/90 to-[#160711]/90 backdrop-blur-xl transition-all duration-200 h-full overflow-y-auto no-scrollbar',
        sidebarCollapsed ? 'w-[68px] px-2' : 'w-[228px] px-3'
      )}
    >
      <div className="py-5 flex flex-col gap-6 flex-1">
        {/* Deportes (solo en el apartado de deportes) */}
        {activeSection === 'sports' && (
          <div>
            {!sidebarCollapsed && (
              <div className="px-3 mb-2.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  Deportes
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]/80" />
              </div>
            )}

            <div className="flex flex-col gap-0.5">
              {SPORT_CATEGORIES.map((sport) => {
                const active = selectedSport === sport.id;
                const count = getCountForSport(sport.id);
                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => handleSelectSport(sport.id)}
                    title={sidebarCollapsed ? sport.label : undefined}
                    className={cn(
                      'group relative flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-all cursor-pointer',
                      active
                        ? 'bg-gradient-to-r from-[#10B981]/14 to-white/[0.04] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                        : 'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#10B981] shadow-[0_0_8px_#10B981]" />
                    )}
                    <div className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'mx-auto')}>
                      {sidebarCollapsed ? (
                        <Trophy className="h-4 w-4 shrink-0" />
                      ) : (
                        <span className="truncate">{sport.label}</span>
                      )}
                    </div>
                    {!sidebarCollapsed && count > 0 && (
                      <span
                        className={cn(
                          'font-mono text-[11px] tabular-nums',
                          active ? 'text-[#10B981]' : 'text-[#6B7280]'
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Juegos de Casino (solo en el apartado de casino) */}
        {activeSection === 'casino' && (
          <div>
            {!sidebarCollapsed && (
              <div className="px-3 mb-2.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4A853]">
                  Juegos
                </span>
                <Sparkles className="h-3 w-3 text-[#D4A853]/80" />
              </div>
            )}

            <div className="flex flex-col gap-0.5">
              {INITIAL_CASINO_GAMES.map((game) => {
                const active = activeCasinoGame?.id === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => openCasinoGame(game)}
                    title={sidebarCollapsed ? game.title : undefined}
                    className={cn(
                      'group relative flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-all cursor-pointer',
                      active
                        ? 'bg-gradient-to-r from-[#D4A853]/16 to-white/[0.04] text-white font-semibold shadow-[inset_0_1px_0_rgba(212,168,83,0.12)]'
                        : 'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#D4A853] shadow-[0_0_8px_#D4A853]" />
                    )}
                    <div className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'mx-auto')}>
                      <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded bg-white/[0.06] px-1 font-mono text-[9px] font-bold text-[#D4A853] shrink-0">{game.symbols[0] ?? 'VIP'}</span>
                      {!sidebarCollapsed && <span className="truncate">{game.title}</span>}
                    </div>
                    {!sidebarCollapsed && game.isHot && (
                      <span className="rounded bg-[#D4A853]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#D4A853]">
                        HOT
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Navegación secundaria (solo fuera de Deportes y Casino) */}
        {activeSection !== 'sports' && activeSection !== 'casino' && (
          <div>
            {!sidebarCollapsed && (
              <span className="px-3 mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                General
              </span>
            )}

            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => setActiveSection('casino')}
                title={sidebarCollapsed ? 'Casino' : undefined}
                className={cn(
                  'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer',
                  'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                )}
              >
                <Dices className={cn('h-4 w-4 text-[#D4A853]', sidebarCollapsed && 'mx-auto')} />
                {!sidebarCollapsed && <span>Casino</span>}
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('standings')}
                title={sidebarCollapsed ? 'Tablas' : undefined}
                className={cn(
                  'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer',
                  activeSection === 'standings'
                    ? 'bg-white/[0.07] text-white font-semibold'
                    : 'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                )}
              >
                {activeSection === 'standings' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#10B981]" />
                )}
                <BarChart3 className={cn('h-4 w-4 text-[#9CA3AF]', sidebarCollapsed && 'mx-auto')} />
                {!sidebarCollapsed && <span>Tablas</span>}
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('my_bets')}
                title={sidebarCollapsed ? 'Mis Apuestas' : undefined}
                className={cn(
                  'relative flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer',
                  activeSection === 'my_bets'
                    ? 'bg-white/[0.07] text-white font-semibold'
                    : 'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                )}
              >
                {activeSection === 'my_bets' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#10B981]" />
                )}
                <div className={cn('flex items-center gap-2.5', sidebarCollapsed && 'mx-auto')}>
                  <ReceiptText className="h-4 w-4 text-[#9CA3AF]" />
                  {!sidebarCollapsed && <span>Mis Apuestas</span>}
                </div>
                {!sidebarCollapsed && openBetsCount > 0 && (
                  <span className="font-mono text-[11px] text-[#10B981]">{openBetsCount}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('history')}
                title={sidebarCollapsed ? 'Historial' : undefined}
                className={cn(
                  'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer',
                  activeSection === 'history'
                    ? 'bg-white/[0.07] text-white font-semibold'
                    : 'text-[#9CA3AF] hover:bg-white/[0.035] hover:text-white font-medium'
                )}
              >
                {activeSection === 'history' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#10B981]" />
                )}
                <History className={cn('h-4 w-4 text-[#9CA3AF]', sidebarCollapsed && 'mx-auto')} />
                {!sidebarCollapsed && <span>Historial</span>}
              </button>

              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setActiveSection('admin')}
                  title={sidebarCollapsed ? 'Panel Admin' : undefined}
                  className={cn(
                    'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer',
                    activeSection === 'admin'
                      ? 'bg-[#10B981]/12 text-[#10B981] font-semibold'
                      : 'text-[#10B981]/80 hover:bg-white/[0.035] hover:text-[#10B981] font-medium'
                  )}
                >
                  {activeSection === 'admin' && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2.5px] rounded-r bg-[#10B981]" />
                  )}
                  <Shield className={cn('h-4 w-4', sidebarCollapsed && 'mx-auto')} />
                  {!sidebarCollapsed && <span>Panel Admin</span>}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
