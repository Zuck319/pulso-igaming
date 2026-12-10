import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AdminWithdrawalsView } from './components/admin/AdminWithdrawalsView';
import { AuthModal } from './components/auth/AuthModal';
import { BetSlipPanel } from './components/betslip/BetSlipPanel';
import { CasinoHub } from './components/casino/CasinoHub';
import { SlotTheaterModal } from './components/casino/SlotTheaterModal';
import { ApiStatusModal } from './components/layout/ApiStatusModal';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/layout/ToastContainer';
import { LiveStandingsView } from './components/sports/LiveStandingsView';
import { SportsHub } from './components/sports/SportsHub';
import { MyBetsView } from './components/wallet/MyBetsView';
import { TransactionHistoryView } from './components/wallet/TransactionHistoryView';
import { WalletModal } from './components/wallet/WalletModal';
import { AppProvider, useApp, type MainSection } from './context/AppContext';

const SECTION_ORDER: MainSection[] = ['sports', 'casino', 'standings', 'my_bets', 'history', 'admin'];

const pageVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 32 : -32,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -24 : 24,
    scale: 0.985,
  }),
};

const AppShell: React.FC = () => {
  const { activeSection } = useApp();
  const prevIndexRef = useRef<number>(0);
  const currentIndex = SECTION_ORDER.indexOf(activeSection);
  const direction = currentIndex >= prevIndexRef.current ? 1 : -1;

  useEffect(() => {
    prevIndexRef.current = currentIndex;
  }, [currentIndex]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#F3F4F6] flex flex-col">
      <Header />

      <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
        <Sidebar />

        {/* Center Main Stage */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12 overflow-x-clip">
          <div className="mx-auto max-w-[1080px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeSection}
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeSection === 'sports' && <SportsHub />}
                {activeSection === 'standings' && <LiveStandingsView />}
                {activeSection === 'casino' && <CasinoHub />}
                {activeSection === 'my_bets' && <MyBetsView />}
                {activeSection === 'history' && <TransactionHistoryView />}
                {activeSection === 'admin' && <AdminWithdrawalsView />}
              </motion.div>
            </AnimatePresence>

            {/* Minimal Editorial Footer */}
            <footer className="mt-14 border-t border-white/[0.05] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#6B7280]">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-5 px-1.5 items-center justify-center rounded border border-white/[0.1] font-mono text-[10px] font-semibold text-[#9CA3AF]">
                  18+
                </span>
                <span>PULSO México · Juega con responsabilidad.</span>
              </div>
              <span>Mercado Pago · SPEI · PULSO Originals</span>
            </footer>
          </div>
        </main>

        {/* Smart Bet Slip */}
        <BetSlipPanel />
      </div>

      <MobileNav />
      <SlotTheaterModal />
      <WalletModal />
      <AuthModal />
      <ApiStatusModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
