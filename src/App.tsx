import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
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
import { AppProvider, useApp } from './context/AppContext';

const AppShell: React.FC = () => {
  const { activeSection } = useApp();

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#F4F6FA] flex flex-col">
      <Header />

      <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
        <Sidebar />

        {/* Center Main Stage */}
        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 pb-24 lg:pb-10">
          <div className="mx-auto max-w-[1160px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {activeSection === 'sports' && <SportsHub />}
                {activeSection === 'standings' && <LiveStandingsView />}
                {activeSection === 'casino' && <CasinoHub />}
                {activeSection === 'my_bets' && <MyBetsView />}
                {activeSection === 'history' && <TransactionHistoryView />}
              </motion.div>
            </AnimatePresence>

            {/* Minimal Responsible Gaming Footer */}
            <footer className="mt-10 border-t border-[#20242E] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#6E7687]">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#2C3240] bg-[#181B20] font-mono text-[10px] font-extrabold text-[#FFB300]">
                  18+
                </span>
                <span>
                  PULSO México · Juega con responsabilidad. Conectado a APIs deportivas y cripto en tiempo real.
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[#8C95A6]">
                <ShieldCheck className="h-4 w-4 text-[#00E676]" />
                <span>ESPN API · CoinGecko FX · HLS.js · SPEI · OXXO Pay</span>
              </div>
            </footer>
          </div>
        </main>

        {/* Smart Bet Slip (Docked on Desktop / Drawer on Mobile) */}
        <BetSlipPanel />
      </div>

      {/* Mobile-First Bottom Navigation */}
      <MobileNav />

      {/* Modals & Toasts */}
      <SlotTheaterModal />
      <WalletModal />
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
