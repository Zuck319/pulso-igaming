import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Crown,
  Dices,
  Eye,
  EyeOff,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  Trophy,
  Wallet,
  Wifi,
} from 'lucide-react';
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
    apiStatus,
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

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#242933] bg-[#0F1115]/90 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between px-3 sm:px-5 gap-3">
        {/* Left: Sidebar toggle + Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl border border-[#242933] bg-[#181B20] text-[#9BA3B4] hover:text-white hover:border-[#343B49] transition-colors cursor-pointer"
            title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('sports')}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#00E676] to-[#00B25A] shadow-[0_0_20px_rgba(0,230,118,0.28)]">
              <Activity className="h-5 w-5 text-[#08120C] stroke-[2.6]" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#FFB300] ring-2 ring-[#0F1115]" />
            </div>
            <div className="flex flex-col text-left leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                PULSO<span className="text-[#00E676]">.</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7D8597]">
                Sports & Casino
              </span>
            </div>
          </button>

          {/* Primary 2-Module Switcher (Desktop & Tablet) */}
          <nav className="hidden md:flex items-center ml-4 rounded-2xl bg-[#181B20] p-1 border border-[#242933]">
            <button
              type="button"
              onClick={() => handleNav('sports')}
              className={cn(
                'relative flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer',
                activeSection === 'sports' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
              )}
            >
              {activeSection === 'sports' && (
                <motion.span
                  layoutId="headerMainTab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#00E676] shadow-[0_0_18px_rgba(0,230,118,0.3)]"
                />
              )}
              <Trophy className="relative z-10 h-4 w-4" />
              <span className="relative z-10">Deportes</span>
              <span
                className={cn(
                  'relative z-10 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                  activeSection === 'sports'
                    ? 'bg-[#08120C]/15 text-[#08120C]'
                    : 'bg-[#FF4D5E]/15 text-[#FF4D5E]'
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current live-dot" />
                {liveCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('casino')}
              className={cn(
                'relative flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer',
                activeSection === 'casino' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
              )}
            >
              {activeSection === 'casino' && (
                <motion.span
                  layoutId="headerMainTab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#FFB300] to-[#FFC83D] shadow-[0_0_18px_rgba(255,179,0,0.3)]"
                />
              )}
              <Dices className="relative z-10 h-4 w-4" />
              <span className="relative z-10">Casino & Slots</span>
            </button>
          </nav>

          {/* Secondary Desktop Links */}
          <div className="hidden xl:flex items-center gap-1 ml-2">
            <button
              type="button"
              onClick={() => handleNav('standings')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                activeSection === 'standings'
                  ? 'bg-[#1F242D] text-white border border-[#2E3543]'
                  : 'text-[#8C95A6] hover:text-white hover:bg-[#181B20]'
              )}
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#00E676]" />
              Tablas
            </button>
            <button
              type="button"
              onClick={() => handleNav('my_bets')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                activeSection === 'my_bets'
                  ? 'bg-[#1F242D] text-white border border-[#2E3543]'
                  : 'text-[#8C95A6] hover:text-white hover:bg-[#181B20]'
              )}
            >
              <ReceiptText className="h-3.5 w-3.5 text-[#00E676]" />
              Mis Apuestas
              {openBetsCount > 0 && (
                <span className="rounded-full bg-[#00E676]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00E676] tabular-nums">
                  {openBetsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNav('history')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                activeSection === 'history'
                  ? 'bg-[#1F242D] text-white border border-[#2E3543]'
                  : 'text-[#8C95A6] hover:text-white hover:bg-[#181B20]'
              )}
            >
              <History className="h-3.5 w-3.5 text-[#9BA3B4]" />
              Historial
            </button>
          </div>
        </div>

        {/* Right: Live APIs Pill + Odds Format + Wallet + Deposit CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setApiModalOpen(true)}
            className="hidden md:flex items-center gap-1.5 rounded-xl border border-[#242933] bg-[#181B20] px-2.5 py-1.5 text-[11px] font-bold text-[#CBD3E1] hover:border-[#00E676]/50 hover:text-white transition-colors cursor-pointer"
            title="Ver estado de APIs en vivo (ESPN, CoinGecko, HLS)"
          >
            <Wifi className={cn('h-3.5 w-3.5', apiStatus.espnConnected ? 'text-[#00E676]' : 'text-[#FFB300]')} />
            <span>APIs</span>
            <span className="rounded bg-[#00E676]/15 px-1 py-0.2 font-mono text-[10px] text-[#00E676]">
              {apiStatus.espnEventsCount > 0 ? `${apiStatus.espnEventsCount}` : '...'}
            </span>
          </button>

          {/* Odds Format Switcher */}
          <button
            type="button"
            onClick={() => setOddsFormat(oddsFormat === 'decimal' ? 'american' : 'decimal')}
            className="hidden sm:flex items-center gap-1 rounded-xl border border-[#242933] bg-[#181B20] px-2.5 py-1.5 text-[11px] font-mono font-semibold text-[#9BA3B4] hover:text-white hover:border-[#343B49] transition-colors cursor-pointer"
            title="Cambiar formato de momios (Decimal / Americano)"
          >
            <span className="text-[#00E676]">{oddsFormat === 'decimal' ? 'DEC' : 'AME'}</span>
            <span className="text-[#565E70]">|</span>
            <span>{oddsFormat === 'decimal' ? '2.10' : '+110'}</span>
          </button>

          {/* Always-visible Wallet Pill */}
          <div className="flex items-center rounded-xl border border-[#262C37] bg-[#181B20] pl-2.5 pr-1 py-1 gap-2">
            <button
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <div className="hidden xs:flex h-7 w-7 items-center justify-center rounded-lg bg-[#00E676]/12 text-[#00E676]">
                <Wallet className="h-3.5 w-3.5" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-medium text-[#7D8597] hidden sm:block">Saldo MXN</span>
                <span className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                  {hideBalance ? '••••••••' : formatCurrency(balance)}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setHideBalance((h) => !h)}
              className="p-1.5 rounded-lg text-[#7D8597] hover:text-white hover:bg-[#232833] transition-colors cursor-pointer"
              title={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
            >
              {hideBalance ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => openWalletModal('deposit')}
              className="flex items-center gap-1.5 rounded-lg bg-[#00E676] px-3 py-1.5 text-xs font-extrabold text-[#08120C] shadow-[0_0_16px_rgba(0,230,118,0.28)] hover:bg-[#19F088] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[3]" />
              <span>Depositar</span>
            </motion.button>
          </div>

          {/* VIP Profile Chip */}
          <button
            type="button"
            onClick={() => openWalletModal('withdraw')}
            className="hidden sm:flex items-center gap-2 rounded-xl border border-[#FFB300]/25 bg-gradient-to-b from-[#231F16] to-[#181B20] px-2.5 py-1.5 hover:border-[#FFB300]/50 transition-colors cursor-pointer"
            title="Nivel VIP Oro · Retiros prioritarios SPEI"
          >
            <Crown className="h-4 w-4 text-[#FFB300]" />
            <div className="hidden lg:flex flex-col text-left leading-none">
              <span className="text-[11px] font-bold text-white">Dylan M.</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#FFB300]">VIP Oro</span>
            </div>
          </button>
        </div>
      </div>

      {/* Mobile Secondary Top Bar for Sports / Casino quick switch */}
      <div className="flex md:hidden items-center justify-center gap-2 border-t border-[#20242E] bg-[#0F1115]/95 px-3 py-1.5">
        <button
          type="button"
          onClick={() => handleNav('sports')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold transition-all',
            activeSection === 'sports'
              ? 'bg-[#00E676] text-[#08120C]'
              : 'bg-[#181B20] text-[#9BA3B4]'
          )}
        >
          <Trophy className="h-3.5 w-3.5" />
          Deportes ({liveCount})
        </button>
        <button
          type="button"
          onClick={() => handleNav('casino')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold transition-all',
            activeSection === 'casino'
              ? 'bg-[#FFB300] text-[#08120C]'
              : 'bg-[#181B20] text-[#9BA3B4]'
          )}
        >
          <Dices className="h-3.5 w-3.5" />
          Casino & Slots
        </button>
      </div>
    </header>
  );
};
