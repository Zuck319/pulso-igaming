import React from 'react';
import { BarChart3, Flame, History, ReceiptText, ShieldCheck, Sparkles } from 'lucide-react';
import { SPORT_CATEGORIES } from '../../data/sportsData';
import { useApp } from '../../context/AppContext';
import type { SportId } from '../../types';
import { cn, formatCurrency } from '../../utils/formatters';

export const Sidebar: React.FC = () => {
  const {
    sidebarCollapsed,
    activeSection,
    setActiveSection,
    selectedSport,
    setSelectedSport,
    setSelectedEventId,
    events,
    races,
    bets,
    balance,
    openWalletModal,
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
        'hidden lg:flex flex-col shrink-0 border-r border-[#222731] bg-[#12151A] transition-all duration-300 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto no-scrollbar',
        sidebarCollapsed ? 'w-[74px] px-2' : 'w-[244px] px-3'
      )}
    >
      <div className="py-4 flex flex-col gap-5 flex-1">
        {/* Sports Navigation */}
        <div>
          {!sidebarCollapsed && (
            <div className="px-2.5 mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E7687]">
                Deportes En Vivo
              </span>
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#00E676]">
                <Flame className="h-3 w-3" /> Real
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {SPORT_CATEGORIES.map((sport) => {
              const active = activeSection === 'sports' && selectedSport === sport.id;
              const count = getCountForSport(sport.id);
              return (
                <button
                  key={sport.id}
                  type="button"
                  onClick={() => handleSelectSport(sport.id)}
                  title={sidebarCollapsed ? sport.label : undefined}
                  className={cn(
                    'group flex items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition-all cursor-pointer',
                    active
                      ? 'bg-[#00E676]/12 text-white border border-[#00E676]/30 shadow-[inset_0_0_12px_rgba(0,230,118,0.08)]'
                      : 'text-[#9BA3B4] hover:bg-[#1A1E26] hover:text-white border border-transparent'
                  )}
                >
                  <div className={cn('flex items-center gap-2.5 min-w-0', sidebarCollapsed && 'mx-auto')}>
                    <span className="text-base leading-none">{sport.emoji}</span>
                    {!sidebarCollapsed && (
                      <span className="truncate font-semibold text-[13px]">{sport.label}</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[11px] font-mono font-bold tabular-nums',
                        active ? 'bg-[#00E676] text-[#08120C]' : 'bg-[#1D222B] text-[#7D8597] group-hover:text-[#CBD3E1]'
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

        {/* Account & Live Standings */}
        <div className="border-t border-[#222731] pt-4">
          {!sidebarCollapsed && (
            <span className="px-2.5 mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-[#6E7687]">
              Estadísticas & Cuenta
            </span>
          )}
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveSection('standings')}
              title={sidebarCollapsed ? 'Tablas En Vivo' : undefined}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                activeSection === 'standings'
                  ? 'bg-[#00E676]/12 text-[#00E676] border border-[#00E676]/30'
                  : 'text-[#9BA3B4] hover:bg-[#1A1E26] hover:text-white border border-transparent'
              )}
            >
              <BarChart3 className={cn('h-4 w-4 text-[#00E676]', sidebarCollapsed && 'mx-auto')} />
              {!sidebarCollapsed && <span>Tablas En Vivo</span>}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('my_bets')}
              title={sidebarCollapsed ? 'Mis Apuestas' : undefined}
              className={cn(
                'flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                activeSection === 'my_bets'
                  ? 'bg-[#1F242E] text-white border border-[#2F3645]'
                  : 'text-[#9BA3B4] hover:bg-[#1A1E26] hover:text-white border border-transparent'
              )}
            >
              <div className={cn('flex items-center gap-2.5', sidebarCollapsed && 'mx-auto')}>
                <ReceiptText className="h-4 w-4 text-[#00E676]" />
                {!sidebarCollapsed && <span>Mis Apuestas</span>}
              </div>
              {!sidebarCollapsed && openBetsCount > 0 && (
                <span className="rounded-full bg-[#00E676]/15 px-2 py-0.5 text-[10px] font-bold text-[#00E676]">
                  {openBetsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('history')}
              title={sidebarCollapsed ? 'Historial de Transacciones' : undefined}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                activeSection === 'history'
                  ? 'bg-[#1F242E] text-white border border-[#2F3645]'
                  : 'text-[#9BA3B4] hover:bg-[#1A1E26] hover:text-white border border-transparent'
              )}
            >
              <History className={cn('h-4 w-4 text-[#9BA3B4]', sidebarCollapsed && 'mx-auto')} />
              {!sidebarCollapsed && <span>Transacciones</span>}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('casino')}
              title={sidebarCollapsed ? 'Slots & Casino' : undefined}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                activeSection === 'casino'
                  ? 'bg-[#FFB300]/12 text-[#FFB300] border border-[#FFB300]/30'
                  : 'text-[#9BA3B4] hover:bg-[#1A1E26] hover:text-white border border-transparent'
              )}
            >
              <Sparkles className={cn('h-4 w-4 text-[#FFB300]', sidebarCollapsed && 'mx-auto')} />
              {!sidebarCollapsed && <span>Casino & Slots</span>}
            </button>
          </div>
        </div>

        {/* Real Wallet Gateway Status Card */}
        {!sidebarCollapsed && (
          <div className="mt-auto rounded-2xl border border-[#242B37] bg-gradient-to-br from-[#171C24] to-[#13161D] p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#00E676]" />
                <span className="text-xs font-extrabold text-white">CARTERA REAL</span>
              </div>
              <span className="font-mono text-xs font-bold text-[#00E676]">
                {formatCurrency(balance)}
              </span>
            </div>
            <p className="text-[11px] text-[#8C95A6] leading-snug mb-2.5">
              Pagos preparados para <strong>Mercado Pago</strong> y <strong>Transferencia SPEI</strong>.
            </p>
            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="w-full rounded-xl bg-[#00E676]/15 border border-[#00E676]/30 py-1.5 text-[11px] font-bold text-[#00E676] hover:bg-[#00E676]/25 transition-colors cursor-pointer"
            >
              Ver Métodos de Pago
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
