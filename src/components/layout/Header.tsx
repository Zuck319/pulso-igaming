import React from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LogIn, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Shield, SlidersHorizontal } from 'lucide-react';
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
    currentUser,
    setAuthModalOpen,
    logoutUser,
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
    ...(currentUser?.role === 'admin' ? [{ id: 'admin' as MainSection, label: 'Admin' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-purple-400/20 bg-gradient-to-r from-[#17091F]/95 via-[#0B1228]/95 to-[#1F0814]/95 backdrop-blur-xl shadow-[0_6px_28px_rgba(0,0,0,0.5)]">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 gap-4">
        {/* Left: Luxury Brand + Clean Nav */}
        <div className="flex items-center gap-6 min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[#8BA3A0] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
              title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('sports')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D4A853]/45 bg-gradient-to-br from-[#9333EA]/35 via-[#1E3A8A]/35 to-[#E11D48]/35 shadow-[0_0_14px_rgba(168,85,247,0.4)] group-hover:scale-105 transition-transform">
                <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-[#F43F5E] via-[#A855F7] to-[#FDE68A]" />
              </span>
              <div className="flex flex-col items-start leading-none">
                <span className="font-casino text-base sm:text-lg font-extrabold tracking-wider casino-gold-text">
                  PULSO
                </span>
                <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#86A7A1] mt-0.5">
                  Casino VIP · MXN
                </span>
              </div>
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
                    'relative flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                    active ? 'text-white' : 'text-[#9CA3AF] hover:text-white'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="headerActivePill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className={cn(
                        'absolute inset-0 rounded-lg border',
                        item.id === 'casino'
                          ? 'bg-gradient-to-r from-[#D4A853]/18 to-[#D4A853]/6 border-[#D4A853]/30 shadow-[0_0_16px_rgba(212,168,83,0.12)]'
                          : 'bg-white/[0.08] border-white/[0.08]'
                      )}
                    />
                  )}
                  {item.id === 'admin' && <Shield className="relative z-10 h-3.5 w-3.5 text-[#10B981]" />}
                  <span className="relative z-10">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'relative z-10 font-mono text-[10px] font-semibold tabular-nums',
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

        {/* Right: Quiet Balance + Deposit + Auth */}
        <div className="flex items-center gap-2">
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

          <div className="flex items-center gap-2 rounded-xl border border-purple-400/25 bg-[#0D0A1B]/90 pl-3 pr-1.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="font-mono text-xs sm:text-[13px] font-bold text-[#FDE68A] tabular-nums cursor-pointer"
            >
              {hideBalance ? '••••••' : formatCurrency(balance)}
            </button>

            <button
              type="button"
              onClick={() => setHideBalance((h) => !h)}
              className="p-1 text-[#7B9491] hover:text-white transition-colors cursor-pointer"
              title={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
            >
              {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#D4A853] px-3 py-1.5 text-xs font-extrabold text-[#05140E] shadow-[0_2px_14px_rgba(16,185,129,0.3)] hover:brightness-110 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="hidden xs:inline">Depositar</span>
            </button>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-1.5">
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#10B981] hover:bg-[#10B981]/20 cursor-pointer"
                >
                  <Shield className="h-3 w-3" />
                  Admin
                </button>
              )}
              <button
                type="button"
                onClick={logoutUser}
                title={`Cerrar sesión (${currentUser.name})`}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] text-[#9CA3AF] hover:text-white hover:border-white/[0.15] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Clean Tab Bar */}
      <div className="flex md:hidden items-center gap-2 border-t border-white/[0.05] px-4 py-2">
        <button
          type="button"
          onClick={() => handleNav('sports')}
          className={cn(
            'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
            activeSection === 'sports' ? 'bg-white/[0.1] text-white' : 'text-[#9CA3AF]'
          )}
        >
          Deportes
        </button>
        <button
          type="button"
          onClick={() => handleNav('casino')}
          className={cn(
            'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
            activeSection === 'casino' ? 'bg-white/[0.1] text-white' : 'text-[#9CA3AF]'
          )}
        >
          Casino
        </button>
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={cn(
              'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
              activeSection === 'admin' ? 'bg-[#10B981]/20 text-[#10B981]' : 'text-[#10B981]/80'
            )}
          >
            Admin
          </button>
        )}
      </div>
    </header>
  );
};
