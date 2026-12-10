import React from 'react';
import { Dices, ReceiptText, Ticket, Trophy, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/formatters';

export const MobileNav: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    setSelectedEventId,
    betSlip,
    setMobileSlipOpen,
    openWalletModal,
    bets,
  } = useApp();

  const openBetsCount = bets.filter((b) => b.status === 'open').length;

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.06] bg-[#0A0C10]/95 backdrop-blur-xl px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 items-center h-15">
        <button
          type="button"
          onClick={() => {
            setActiveSection('sports');
            setSelectedEventId(null);
          }}
          className={cn(
            'flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
            activeSection === 'sports' ? 'text-white' : 'text-[#6B7280]'
          )}
        >
          <Trophy className="h-4 w-4" />
          <span>Deportes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('casino')}
          className={cn(
            'flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
            activeSection === 'casino' ? 'text-white' : 'text-[#6B7280]'
          )}
        >
          <Dices className="h-4 w-4" />
          <span>Casino</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSlipOpen(true)}
          className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#10B981]"
        >
          <div className="relative">
            <Ticket className="h-4 w-4" />
            {betSlip.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 text-[9px] font-mono font-bold text-[#06130E]">
                {betSlip.length}
              </span>
            )}
          </div>
          <span>Boleto</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('my_bets')}
          className={cn(
            'relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
            activeSection === 'my_bets' ? 'text-white' : 'text-[#6B7280]'
          )}
        >
          <div className="relative">
            <ReceiptText className="h-4 w-4" />
            {openBetsCount > 0 && (
              <span className="absolute -top-1 -right-2 h-3.5 min-w-3.5 rounded-full bg-white/20 px-1 text-[9px] font-semibold text-white flex items-center justify-center">
                {openBetsCount}
              </span>
            )}
          </div>
          <span>Apuestas</span>
        </button>

        <button
          type="button"
          onClick={() => openWalletModal('deposit')}
          className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#6B7280]"
        >
          <Wallet className="h-4 w-4" />
          <span>Cartera</span>
        </button>
      </div>
    </nav>
  );
};
