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
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#242933] bg-[#0F1115]/95 backdrop-blur-xl px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 items-center h-16">
        <button
          type="button"
          onClick={() => {
            setActiveSection('sports');
            setSelectedEventId(null);
          }}
          className={cn(
            'flex flex-col items-center justify-center gap-1 text-[10px] font-semibold',
            activeSection === 'sports' ? 'text-[#00E676]' : 'text-[#7D8597]'
          )}
        >
          <Trophy className="h-5 w-5" />
          <span>Deportes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('casino')}
          className={cn(
            'flex flex-col items-center justify-center gap-1 text-[10px] font-semibold',
            activeSection === 'casino' ? 'text-[#FFB300]' : 'text-[#7D8597]'
          )}
        >
          <Dices className="h-5 w-5" />
          <span>Casino</span>
        </button>

        {/* Center Elevated Bet Slip Button */}
        <button
          type="button"
          onClick={() => setMobileSlipOpen(true)}
          className="relative -mt-4 flex flex-col items-center justify-center"
        >
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00E676] text-[#08120C] shadow-[0_6px_22px_rgba(0,230,118,0.4)]">
            <Ticket className="h-5 w-5 stroke-[2.5]" />
            {betSlip.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0F1115] px-1 text-[11px] font-mono font-extrabold text-[#00E676] ring-2 ring-[#00E676]">
                {betSlip.length}
              </span>
            )}
          </div>
          <span className="mt-0.5 text-[10px] font-bold text-white">Boleto</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('my_bets')}
          className={cn(
            'relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold',
            activeSection === 'my_bets' ? 'text-[#00E676]' : 'text-[#7D8597]'
          )}
        >
          <div className="relative">
            <ReceiptText className="h-5 w-5" />
            {openBetsCount > 0 && (
              <span className="absolute -top-1 -right-2 h-4 min-w-4 rounded-full bg-[#00E676] px-1 text-[9px] font-extrabold text-[#08120C] flex items-center justify-center">
                {openBetsCount}
              </span>
            )}
          </div>
          <span>Apuestas</span>
        </button>

        <button
          type="button"
          onClick={() => openWalletModal('deposit')}
          className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#7D8597] active:text-[#00E676]"
        >
          <Wallet className="h-5 w-5" />
          <span>Cartera</span>
        </button>
      </div>
    </nav>
  );
};
