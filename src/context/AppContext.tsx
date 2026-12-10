import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { oddsService } from '../services/oddsService';
import { paymentService } from '../services/paymentService';
import type {
  ApiFeedStatus,
  AuthUser,
  BetSlipSelection,
  CasinoGame,
  HorseRace,
  OddsFormat,
  PlacedBet,
  SportEvent,
  SportId,
  ToastNotification,
  WalletTransaction,
} from '../types';
import { formatCurrency, generateId } from '../utils/formatters';

export type MainSection = 'sports' | 'standings' | 'casino' | 'my_bets' | 'history' | 'admin';

const STORAGE_KEYS = {
  balance: 'pulso_v3_balance',
  bets: 'pulso_v3_bets',
  transactions: 'pulso_v3_transactions',
  betSlip: 'pulso_v3_betslip',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface AppContextValue {
  // Navigation
  activeSection: MainSection;
  setActiveSection: (sec: MainSection) => void;
  selectedSport: SportId;
  setSelectedSport: (sport: SportId) => void;
  selectedEventId: string | null;
  setSelectedEventId: (eventId: string | null) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;

  // Live Feed & Real APIs
  events: SportEvent[];
  races: HorseRace[];
  oddsFormat: OddsFormat;
  setOddsFormat: (f: OddsFormat) => void;
  apiStatus: ApiFeedStatus;
  apiModalOpen: boolean;
  setApiModalOpen: (open: boolean) => void;
  syncAllApis: () => Promise<void>;
  saveTheOddsApiKey: (key: string) => Promise<void>;

  // Wallet (Strictly $0.00 MXN default, zero fake credits)
  balance: number;
  bonusBalance: number;
  hideBalance: boolean;
  setHideBalance: React.Dispatch<React.SetStateAction<boolean>>;
  walletModalOpen: boolean;
  walletModalTab: 'deposit' | 'withdraw';
  openWalletModal: (tab?: 'deposit' | 'withdraw') => void;
  closeWalletModal: () => void;
  addTransactionAndAdjustBalance: (tx: WalletTransaction) => void;
  adjustWalletForCasino: (delta: number, gameTitle: string, isWin?: boolean) => void;

  // Bet Slip & Bets (Persisted in localStorage, zero fake demo bets)
  betSlip: BetSlipSelection[];
  mobileSlipOpen: boolean;
  setMobileSlipOpen: (open: boolean) => void;
  toggleSelection: (selection: BetSlipSelection) => void;
  removeSelection: (selectionId: string) => void;
  clearBetSlip: () => void;
  isSelected: (selectionId: string) => boolean;
  placeBet: (params: {
    mode: 'single' | 'parlay';
    parlayStake: number;
    singleStakes: Record<string, number>;
  }) => boolean;
  bets: PlacedBet[];
  cashOutBet: (betId: string) => void;
  transactions: WalletTransaction[];

  // Casino Theater
  activeCasinoGame: CasinoGame | null;
  activeCasinoMode: 'real' | 'demo';
  openCasinoGame: (game: CasinoGame, mode?: 'real' | 'demo') => void;
  closeCasinoGame: () => void;
  setActiveCasinoMode: (mode: 'real' | 'demo') => void;

  // Auth & Roles
  currentUser: AuthUser | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginUser: (params: { email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (params: { name: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => void;
  refreshUserSession: () => Promise<void>;

  // Notifications
  toasts: ToastNotification[];
  addToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeSection, setActiveSection] = useState<MainSection>('sports');
  const [selectedSport, setSelectedSport] = useState<SportId>('all');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [events, setEvents] = useState<SportEvent[]>(() => oddsService.getSnapshot().events);
  const [races, setRaces] = useState<HorseRace[]>(() => oddsService.getSnapshot().races);
  const [oddsFormat, setOddsFormat] = useState<OddsFormat>('decimal');
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiFeedStatus>({
    espnConnected: false,
    espnEventsCount: 0,
    espnLiveCount: 0,
    espnUpcomingCount: 0,
    espnLatencyMs: null,
    lastSyncedAt: null,
    theOddsApiConnected: false,
    theOddsApiEventsCount: 0,
    coingeckoConnected: false,
    usdtMxnRate: paymentService.getUsdtMxnRate(),
    btcMxnRate: 1850000,
    isSyncing: true,
  });

  // Real-money state initialized to 0 and persisted in localStorage (no fake demo bets/transactions)
  const [balance, setBalance] = useState<number>(() => readStorage<number>(STORAGE_KEYS.balance, 0));
  const [bonusBalance] = useState<number>(0);
  const [hideBalance, setHideBalance] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletModalTab, setWalletModalTab] = useState<'deposit' | 'withdraw'>('deposit');

  const [betSlip, setBetSlip] = useState<BetSlipSelection[]>(() =>
    readStorage<BetSlipSelection[]>(STORAGE_KEYS.betSlip, [])
  );
  const [mobileSlipOpen, setMobileSlipOpen] = useState(false);
  const [bets, setBets] = useState<PlacedBet[]>(() =>
    readStorage<PlacedBet[]>(STORAGE_KEYS.bets, [])
  );
  const [transactions, setTransactions] = useState<WalletTransaction[]>(() =>
    readStorage<WalletTransaction[]>(STORAGE_KEYS.transactions, [])
  );

  // Auth & Role State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Sync wallet, bets, transactions & betSlip to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.balance, JSON.stringify(balance));
    } catch {
      // Ignore storage quota errors
    }
  }, [balance]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bets, JSON.stringify(bets));
    } catch {
      // Ignore
    }
  }, [bets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore
    }
  }, [transactions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.betSlip, JSON.stringify(betSlip));
    } catch {
      // Ignore
    }
  }, [betSlip]);

  const [activeCasinoGame, setActiveCasinoGame] = useState<CasinoGame | null>(null);
  const [activeCasinoMode, setActiveCasinoMode] = useState<'real' | 'demo'>('demo');
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const addToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshUserSession = useCallback(async () => {
    const me = await authService.fetchMe();
    if (me?.user) {
      setCurrentUser(me.user);
      setBalance(me.user.balance);
      if (Array.isArray(me.transactions) && me.transactions.length > 0) {
        setTransactions(me.transactions);
      }
    }
  }, []);

  useEffect(() => {
    void refreshUserSession();
  }, [refreshUserSession]);

  const loginUser = useCallback(
    async (params: { email: string; password: string }) => {
      const res = await authService.login(params);
      if (res.ok && res.user) {
        setCurrentUser(res.user);
        setBalance(res.user.balance);
        if (res.transactions) setTransactions(res.transactions);
        addToast({
          type: 'success',
          title: `Bienvenido, ${res.user.name}`,
          message:
            res.user.role === 'admin'
              ? 'Sesión de Administrador activa. Ya puedes abrir el Panel Admin.'
              : 'Sesión iniciada correctamente.',
        });
        return { ok: true };
      }
      return { ok: false, error: res.error };
    },
    [addToast]
  );

  const registerUser = useCallback(
    async (params: { name: string; email: string; password: string }) => {
      const res = await authService.register(params);
      if (res.ok && res.user) {
        setCurrentUser(res.user);
        setBalance(res.user.balance);
        setTransactions([]);
        addToast({
          type: 'success',
          title: `Cuenta creada · ${res.user.name}`,
          message: 'Ya puedes depositar con Mercado Pago / SPEI y solicitar retiros.',
        });
        return { ok: true };
      }
      return { ok: false, error: res.error };
    },
    [addToast]
  );

  const logoutUser = useCallback(() => {
    authService.logout();
    setCurrentUser(null);
    setBalance(0);
    setTransactions([]);
    setActiveSection('sports');
    addToast({ type: 'info', title: 'Sesión cerrada' });
  }, [addToast]);

  const syncCryptoRates = useCallback(async () => {
    const rates = await paymentService.fetchLiveCryptoRates();
    setApiStatus((prev) => ({
      ...prev,
      coingeckoConnected: rates.connected,
      usdtMxnRate: rates.usdtMxn,
      btcMxnRate: rates.btcMxn,
    }));
  }, []);

  const syncAllApis = useCallback(async () => {
    await Promise.all([oddsService.syncRealApis(), syncCryptoRates()]);
    addToast({
      type: 'success',
      title: 'APIs sincronizadas',
      message: 'Marcadores ESPN y tasas FX actualizados en tiempo real.',
    });
  }, [syncCryptoRates, addToast]);

  const saveTheOddsApiKey = useCallback(
    async (key: string) => {
      await oddsService.setTheOddsApiKey(key);
      addToast({
        type: 'info',
        title: key.trim() ? 'The Odds API conectada' : 'API key eliminada',
        message: key.trim()
          ? 'Se consultaron las cuotas en vivo de bookmakers internacionales.'
          : 'Usando feed principal de ESPN + DraftKings.',
      });
    },
    [addToast]
  );

  useEffect(() => {
    void syncCryptoRates();
    const timer = window.setInterval(() => {
      void syncCryptoRates();
    }, 60000);
    return () => window.clearInterval(timer);
  }, [syncCryptoRates]);

  // Verify returning Mercado Pago Checkout Pro deposits (?payment_id=...&status=approved)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get('payment_id') || params.get('collection_id');
    const mpStatus = params.get('mp_status') || params.get('status');
    if (!paymentId && !mpStatus) return;

    const cleanUrl = () => {
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // Ignore history errors
      }
    };

    if (mpStatus === 'failure') {
      addToast({
        type: 'error',
        title: 'Pago cancelado o rechazado',
        message: 'Mercado Pago no realizó ningún cargo. Tu saldo sigue intacto.',
      });
      cleanUrl();
      return;
    }

    if (mpStatus === 'pending' && !paymentId) {
      addToast({
        type: 'info',
        title: 'Pago pendiente de acreditación',
        message: 'En cuanto se confirme tu transferencia SPEI u OXXO se acreditará tu saldo.',
      });
      cleanUrl();
      return;
    }

    if (!paymentId) return;

    const creditedKey = 'pulso_v3_mp_credited_ids';
    const alreadyCreditedIds: string[] = (() => {
      try {
        return JSON.parse(window.localStorage.getItem(creditedKey) || '[]');
      } catch {
        return [];
      }
    })();

    if (alreadyCreditedIds.includes(paymentId)) {
      cleanUrl();
      return;
    }

    let cancelled = false;
    void (async () => {
      const verification = await paymentService.verifyMercadoPagoPayment(paymentId);
      if (cancelled) return;

      if (verification.approved && verification.amount && verification.amount > 0) {
        const nextIds = [...alreadyCreditedIds, paymentId];
        try {
          window.localStorage.setItem(creditedKey, JSON.stringify(nextIds));
        } catch {
          // Ignore quota errors
        }

        const isSpei =
          verification.paymentMethodId?.toLowerCase().includes('clabe') ||
          verification.paymentMethodId?.toLowerCase().includes('spei');

        setTransactions((prev) => [
          {
            id: generateId('tx'),
            type: 'deposit',
            method: isSpei ? 'spei' : 'mercadopago',
            description: isSpei
              ? 'Depósito SPEI (Mercado Pago Verificado)'
              : 'Depósito Mercado Pago Checkout Pro',
            amount: verification.amount!,
            status: 'Completado',
            reference: `MP-${paymentId}`,
            createdAt: new Date().toLocaleString('es-MX'),
          },
          ...prev,
        ]);
        setBalance((prev) => Number((prev + verification.amount!).toFixed(2)));
        addToast({
          type: 'success',
          title: `¡Depósito acreditado! +${formatCurrency(verification.amount)}`,
          message: `Pago verificado con Mercado Pago (ID #${paymentId}).`,
        });
      } else if (verification.status === 'pending' || verification.status === 'in_process') {
        addToast({
          type: 'info',
          title: 'Pago en proceso',
          message: `Mercado Pago reporta estado "${verification.status}". Se acreditará al confirmarse.`,
        });
      }
      cleanUrl();
    })();

    return () => {
      cancelled = true;
    };
  }, [addToast]);

  // Subscribe to live real-time odds engine + ESPN API updates
  useEffect(() => {
    const unsubscribe = oddsService.subscribe(
      ({ events: nextEvents, races: nextRaces, apiStatus: nextApi }) => {
        setEvents(nextEvents);
        setRaces(nextRaces);
        setApiStatus((prev) => ({ ...prev, ...nextApi }));

        const latestOddsMap = new Map<string, number>();
        nextEvents.forEach((ev) => {
          ev.markets.forEach((m) => {
            m.selections.forEach((s) => latestOddsMap.set(s.id, s.odds));
          });
        });
        nextRaces.forEach((race) => {
          race.runners.forEach((r) => {
            latestOddsMap.set(`${race.id}_${r.id}_win`, r.winOdds);
            latestOddsMap.set(`${race.id}_${r.id}_place`, r.placeOdds);
          });
        });

        setBetSlip((prev) =>
          prev.map((item) => {
            const updated = latestOddsMap.get(item.id);
            if (updated && updated !== item.odds) {
              return { ...item, odds: updated };
            }
            return item;
          })
        );

        setBets((prev) =>
          prev.map((bet) => {
            if (bet.status !== 'open') return bet;
            let ratioProduct = 1;
            bet.selections.forEach((sel) => {
              const currentOdds = latestOddsMap.get(sel.id) || sel.odds;
              ratioProduct *= sel.initialOdds / currentOdds;
            });
            const dynamicVal = Math.min(
              bet.potentialPayout * 0.94,
              Math.max(bet.stake * 0.35, bet.stake * ratioProduct * 0.94)
            );
            return {
              ...bet,
              cashOutValue: Number(dynamicVal.toFixed(2)),
            };
          })
        );
      }
    );
    return unsubscribe;
  }, []);

  const openWalletModal = useCallback(
    (tab: 'deposit' | 'withdraw' = 'deposit') => {
      if (!currentUser) {
        addToast({
          type: 'info',
          title: 'Inicia sesión primero',
          message: 'Crea una cuenta o inicia sesión para depositar o retirar dinero.',
        });
        setAuthModalOpen(true);
        return;
      }
      setWalletModalTab(tab);
      setWalletModalOpen(true);
    },
    [currentUser, addToast]
  );

  const closeWalletModal = useCallback(() => {
    setWalletModalOpen(false);
  }, []);

  const addTransactionAndAdjustBalance = useCallback((tx: WalletTransaction) => {
    setTransactions((prev) => [tx, ...prev]);
    setBalance((prev) => Number(Math.max(0, prev + tx.amount).toFixed(2)));
  }, []);

  const adjustWalletForCasino = useCallback(
    (delta: number, gameTitle: string, isWin = false) => {
      setBalance((prev) => Number(Math.max(0, prev + delta).toFixed(2)));
      void authService.syncBalanceDelta({
        delta,
        description: isWin ? `Premio Casino · ${gameTitle}` : `Apuesta Casino · ${gameTitle}`,
        type: 'casino',
      });
      if (isWin && delta > 0) {
        setTransactions((prev) => [
          {
            id: generateId('tx'),
            type: 'casino',
            description: `Premio Casino · ${gameTitle}`,
            amount: Number(delta.toFixed(2)),
            status: 'Completado',
            reference: `PO-${Math.floor(100000 + Math.random() * 899999)}`,
            createdAt: new Date().toLocaleString('es-MX'),
          },
          ...prev,
        ]);
      }
    },
    []
  );

  const toggleSelection = useCallback((selection: BetSlipSelection) => {
    setBetSlip((prev) => {
      const exists = prev.some((s) => s.id === selection.id);
      if (exists) {
        return prev.filter((s) => s.id !== selection.id);
      }
      const filtered = prev.filter(
        (s) => !(s.eventId === selection.eventId && s.marketName === selection.marketName)
      );
      return [...filtered, selection];
    });
  }, []);

  const removeSelection = useCallback((selectionId: string) => {
    setBetSlip((prev) => prev.filter((s) => s.id !== selectionId));
  }, []);

  const clearBetSlip = useCallback(() => {
    setBetSlip([]);
  }, []);

  const isSelected = useCallback(
    (selectionId: string) => betSlip.some((s) => s.id === selectionId),
    [betSlip]
  );

  const placeBet = useCallback(
    ({
      mode,
      parlayStake,
      singleStakes,
    }: {
      mode: 'single' | 'parlay';
      parlayStake: number;
      singleStakes: Record<string, number>;
    }): boolean => {
      if (betSlip.length === 0) return false;

      const nowStr = new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (mode === 'parlay') {
        if (parlayStake <= 0) {
          addToast({ type: 'warning', title: 'Ingresa un monto válido para el Parlay' });
          return false;
        }
        if (parlayStake > balance) {
          addToast({
            type: 'error',
            title: `Saldo insuficiente (${formatCurrency(balance)})`,
            message: 'Deposita con Mercado Pago o SPEI para confirmar tu apuesta.',
          });
          openWalletModal('deposit');
          return false;
        }

        const rawMultiplier = betSlip.reduce((acc, s) => acc * s.odds, 1);
        const boostFactor = betSlip.length >= 4 ? 1.1 : betSlip.length === 3 ? 1.05 : 1;
        const totalOdds = Number((rawMultiplier * boostFactor).toFixed(2));
        const potentialPayout = Number((parlayStake * totalOdds).toFixed(2));

        // Optional real backend ticket sync hook
        const bettingApi = import.meta.env.VITE_BETTING_API_URL;
        if (bettingApi) {
          fetch(`${bettingApi}/tickets`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'parlay', stake: parlayStake, selections: betSlip }),
          }).catch(() => {});
        }

        const newBet: PlacedBet = {
          id: generateId('bet'),
          type: 'parlay',
          selections: [...betSlip],
          stake: parlayStake,
          totalOdds,
          potentialPayout,
          cashOutValue: Number((parlayStake * 0.95).toFixed(2)),
          status: 'open',
          placedAt: `Hoy · ${nowStr}`,
        };

        setBets((prev) => [newBet, ...prev]);
        addTransactionAndAdjustBalance({
          id: generateId('tx'),
          type: 'bet',
          description: `Parlay (${betSlip.length} selecciones · ${totalOdds.toFixed(2)}x)`,
          amount: -parlayStake,
          status: 'Completado',
          reference: `BET-${Math.floor(100000 + Math.random() * 899999)}`,
          createdAt: `Hoy · ${nowStr}`,
        });

        setBetSlip([]);
        setMobileSlipOpen(false);
        addToast({
          type: 'success',
          title: '¡Parlay confirmado!',
          message: `Ganancia potencial: ${formatCurrency(potentialPayout)}`,
        });
        return true;
      } else {
        const validEntries = betSlip
          .map((sel) => ({ sel, stake: Number(singleStakes[sel.id] || 0) }))
          .filter((entry) => entry.stake > 0);

        if (validEntries.length === 0) {
          addToast({ type: 'warning', title: 'Ingresa al menos un monto de apuesta' });
          return false;
        }

        const totalStake = validEntries.reduce((sum, e) => sum + e.stake, 0);
        if (totalStake > balance) {
          addToast({
            type: 'error',
            title: `Saldo insuficiente (${formatCurrency(balance)})`,
            message: 'Deposita con Mercado Pago o SPEI para confirmar tu apuesta.',
          });
          openWalletModal('deposit');
          return false;
        }

        const newBets: PlacedBet[] = validEntries.map(({ sel, stake }) => ({
          id: generateId('bet'),
          type: 'single',
          selections: [sel],
          stake,
          totalOdds: sel.odds,
          potentialPayout: Number((stake * sel.odds).toFixed(2)),
          cashOutValue: Number((stake * 0.95).toFixed(2)),
          status: 'open',
          placedAt: `Hoy · ${nowStr}`,
        }));

        setBets((prev) => [...newBets, ...prev]);
        addTransactionAndAdjustBalance({
          id: generateId('tx'),
          type: 'bet',
          description:
            validEntries.length === 1
              ? `Apuesta Sencilla · ${validEntries[0].sel.selectionLabel}`
              : `${validEntries.length} Apuestas Sencillas`,
          amount: -totalStake,
          status: 'Completado',
          reference: `BET-${Math.floor(100000 + Math.random() * 899999)}`,
          createdAt: `Hoy · ${nowStr}`,
        });

        setBetSlip([]);
        setMobileSlipOpen(false);
        addToast({
          type: 'success',
          title:
            validEntries.length === 1
              ? '¡Apuesta confirmada!'
              : `¡${validEntries.length} apuestas confirmadas!`,
          message: `Total apostado: ${formatCurrency(totalStake)}`,
        });
        return true;
      }
    },
    [betSlip, balance, addToast, openWalletModal, addTransactionAndAdjustBalance]
  );

  const cashOutBet = useCallback(
    (betId: string) => {
      const target = bets.find((b) => b.id === betId && b.status === 'open');
      if (!target || !target.cashOutValue) return;

      const payout = target.cashOutValue;
      const nowStr = new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
      });

      setBets((prev) =>
        prev.map((b) =>
          b.id === betId
            ? {
                ...b,
                status: 'cashed_out',
                settledAt: `Hoy · ${nowStr}`,
                settledPayout: payout,
              }
            : b
        )
      );

      addTransactionAndAdjustBalance({
        id: generateId('tx'),
        type: 'cashout',
        description: `Cash Out Instantáneo · ${
          target.type === 'parlay'
            ? `Parlay (${target.selections.length} sel.)`
            : target.selections[0]?.selectionLabel
        }`,
        amount: payout,
        status: 'Completado',
        reference: `CSH-${Math.floor(100000 + Math.random() * 899999)}`,
        createdAt: `Hoy · ${nowStr}`,
      });

      addToast({
        type: 'success',
        title: 'Cash Out ejecutado',
        message: `Se acreditaron ${formatCurrency(payout)} a tu cartera.`,
      });
    },
    [bets, addTransactionAndAdjustBalance, addToast]
  );

  const openCasinoGame = useCallback((game: CasinoGame, mode: 'real' | 'demo' = 'demo') => {
    setActiveCasinoGame(game);
    setActiveCasinoMode(mode);
  }, []);

  const closeCasinoGame = useCallback(() => {
    setActiveCasinoGame(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      activeSection,
      setActiveSection,
      selectedSport,
      setSelectedSport,
      selectedEventId,
      setSelectedEventId,
      sidebarCollapsed,
      setSidebarCollapsed,
      events,
      races,
      oddsFormat,
      setOddsFormat,
      apiStatus,
      apiModalOpen,
      setApiModalOpen,
      syncAllApis,
      saveTheOddsApiKey,
      balance,
      bonusBalance,
      hideBalance,
      setHideBalance,
      walletModalOpen,
      walletModalTab,
      openWalletModal,
      closeWalletModal,
      addTransactionAndAdjustBalance,
      adjustWalletForCasino,
      betSlip,
      mobileSlipOpen,
      setMobileSlipOpen,
      toggleSelection,
      removeSelection,
      clearBetSlip,
      isSelected,
      placeBet,
      bets,
      cashOutBet,
      transactions,
      activeCasinoGame,
      activeCasinoMode,
      openCasinoGame,
      closeCasinoGame,
      setActiveCasinoMode,
      toasts,
      addToast,
      dismissToast,
      currentUser,
      authModalOpen,
      setAuthModalOpen,
      loginUser,
      registerUser,
      logoutUser,
      refreshUserSession,
    }),
    [
      activeSection,
      selectedSport,
      selectedEventId,
      sidebarCollapsed,
      events,
      races,
      oddsFormat,
      apiStatus,
      apiModalOpen,
      syncAllApis,
      saveTheOddsApiKey,
      balance,
      bonusBalance,
      hideBalance,
      walletModalOpen,
      walletModalTab,
      openWalletModal,
      closeWalletModal,
      addTransactionAndAdjustBalance,
      adjustWalletForCasino,
      betSlip,
      mobileSlipOpen,
      toggleSelection,
      removeSelection,
      clearBetSlip,
      isSelected,
      placeBet,
      bets,
      cashOutBet,
      transactions,
      activeCasinoGame,
      activeCasinoMode,
      openCasinoGame,
      closeCasinoGame,
      toasts,
      addToast,
      dismissToast,
      currentUser,
      authModalOpen,
      loginUser,
      registerUser,
      logoutUser,
      refreshUserSession,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
