import React from 'react';
import { Eye, EyeOff, PanelLeftClose, PanelLeftOpen, Plus, SlidersHorizontal } from 'lucide-react';
import { useApp, type MainSection } from '../../context/AppContext';
import { cn, formatCurrency } from '../../utils/formatters';

export const Header: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    setSelectedEventId,
    sidebarCollapsed,
    setSidebarCollapsed,
    events,
    bets,
    balance,
    hideBalance,
    setHideBalance,
    openWalletModal,
    oddsFormat,
    setOddsFormat,
    setApiModalOpen,
  } = useApp();

  const liveCount = events.filter((e) => e.isLive).length;
  const openBetsCount = bets.filter((b) => b.status === 'open').length;

  const handleNav = (section: MainSection) => {
    setActiveSection(section);
    if (section === 'sports') {
      setSelectedEventId(null);
    }
  };

  const navItems: { id: MainSection; label: string; badge?: number }[] = [
    { id: 'sports', label: 'Deportes', badge: liveCount > 0 ? liveCount : undefined },
    { id: 'casino', label: 'Casino' },
    { id: 'standings', label: 'Tablas' },
    { id: 'my_bets', label: 'Apuestas', badge: openBetsCount > 0 ? openBetsCount : undefined },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0A0C10]/90 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 gap-4">
        {/* Left: Minimal Brand + Clean Nav */}
        <div className="flex items-center gap-6 min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('sports')}
              className="flex items-center gap-2 cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                PULSO
              </span>
            </button>
          </div>

          {/* Minimalist Horizontal Nav (Desktop) */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={cn(
                    'relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                    active
                      ? 'text-white bg-white/[0.07]'
                      : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.03]'
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'font-mono text-[10px] font-semibold tabular-nums',
                        item.id === 'sports' ? 'text-[#10B981]' : 'text-[#9CA3AF]'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Quiet Balance + Single Deposit CTA + Utility */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOddsFormat(oddsFormat === 'decimal' ? 'american' : 'decimal')}
            className="hidden sm:inline-flex items-center rounded-lg border border-white/[0.06] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#9CA3AF] hover:text-white hover:border-white/[0.12] transition-colors cursor-pointer"
            title="Cambiar formato de momios"
          >
            {oddsFormat === 'decimal' ? 'DEC' : 'AME'}
          </button>

          <button
            type="button"
            onClick={() => setApiModalOpen(true)}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] text-[#9CA3AF] hover:text-white hover:border-white/[0.12] transition-colors cursor-pointer"
            title="Estado de conexiones y servicios"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#11141A] pl-3 pr-1.5 py-1">
            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="font-mono text-xs sm:text-[13px] font-semibold text-white tabular-nums cursor-pointer"
            >
              {hideBalance ? '••••••' : formatCurrency(balance)}
            </button>

            <button
              type="button"
              onClick={() => setHideBalance((h) => !h)}
              className="p-1 text-[#6B7280] hover:text-white transition-colors cursor-pointer"
              title={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
            >
              {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Depositar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Clean 2-Tab Bar */}
      <div className="flex md:hidden items-center gap-2 border-t border-white/[0.05] px-4 py-2">
        <button
          type="button"
          onClick={() => handleNav('sports')}
          className={cn(
            'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
            activeSection === 'sports'
              ? 'bg-white/[0.1] text-white'
              : 'text-[#9CA3AF]'
          )}
        >
          Deportes
        </button>
        <button
          type="button"
          onClick={() => handleNav('casino')}
          className={cn(
            'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
            activeSection === 'casino'
              ? 'bg-white/[0.1] text-white'
              : 'text-[#9CA3AF]'
          )}
        >
          Casino
        </button>
      </div>
    </header>
  );
};
