export type SportId =
  | 'all'
  | 'football'
  | 'basketball'
  | 'baseball'
  | 'mma'
  | 'tennis'
  | 'nfl'
  | 'boxing'
  | 'esports'
  | 'horses';

export type OddsFormat = 'decimal' | 'american';

export type OddsMovement = 'up' | 'down' | 'none';

export type MarketCategory =
  | 'all'
  | 'main'
  | 'goals_points'
  | 'handicap'
  | 'corners_cards'
  | 'player_props';

export interface Selection {
  id: string;
  label: string;
  shortLabel?: string;
  odds: number; // Decimal odds (e.g. 2.15)
  previousOdds?: number;
  movement?: OddsMovement;
  lastUpdated?: number;
  suspended?: boolean;
}

export interface Market {
  id: string;
  name: string;
  category: Exclude<MarketCategory, 'all'>;
  popular?: boolean;
  selections: Selection[];
}

export interface TeamInfo {
  name: string;
  shortName: string;
  color: string;
  secondaryColor?: string;
  logo?: string;
  record?: string;
  score: number;
  subScore?: string;
  redCards?: number;
}

export interface MatchStats {
  possession: [number, number];
  shotsOnTarget: [number, number];
  dangerousAttacks: [number, number];
  corners: [number, number];
  yellowCards: [number, number];
  xG?: [number, number];
}

export interface TrackerEvent {
  id: string;
  minute: string;
  team: 'home' | 'away' | 'neutral';
  type: 'goal' | 'shot' | 'corner' | 'card' | 'attack' | 'point';
  description: string;
}

export interface TrackerState {
  ballX: number; // 0-100
  ballY: number; // 0-100
  zone: 'home_attack' | 'away_attack' | 'midfield' | 'home_danger' | 'away_danger' | 'set_piece';
  eventText: string;
  activeTeam: 'home' | 'away';
  recentEvents: TrackerEvent[];
}

export interface SportEvent {
  id: string;
  espnPath?: string;
  espnEventId?: string;
  sportId: Exclude<SportId, 'all' | 'horses'>;
  league: string;
  country: string;
  source?: 'espn_api' | 'the_odds_api' | 'pulso_live';
  statusDetail?: string;
  matchState: 'live' | 'upcoming' | 'finished';
  startTimestamp: number;
  isLive: boolean;
  isFeatured?: boolean;
  hasStream?: boolean;
  streamUrl?: string;
  startTime: string;
  minute: number;
  second: number;
  period: string;
  home: TeamInfo;
  away: TeamInfo;
  stats: MatchStats;
  tracker: TrackerState;
  markets: Market[];
  marketsCount: number;
}

export interface RealStatRow {
  label: string;
  homeValue: string;
  awayValue: string;
  homeNum: number;
  awayNum: number;
}

export interface RealTimelineItem {
  id: string;
  clock: string;
  text: string;
  type:
    | 'goal'
    | 'yellow_card'
    | 'red_card'
    | 'corner'
    | 'throw_in'
    | 'sub'
    | 'shot'
    | 'foul'
    | 'play'
    | 'info';
  teamSide: 'home' | 'away' | 'neutral';
  playerName?: string;
  scoringPlay?: boolean;
}

export interface LineupPlayer {
  name: string;
  jersey: string;
  position: string;
}

export interface EventDetailSummary {
  venue?: string;
  city?: string;
  attendance?: number;
  broadcasts: string[];
  stats: RealStatRow[];
  timeline: RealTimelineItem[];
  homeFormation?: string;
  awayFormation?: string;
  homeStarters: LineupPlayer[];
  awayStarters: LineupPlayer[];
  loadedAt: string;
}

export interface ApiFeedStatus {
  espnConnected: boolean;
  espnEventsCount: number;
  espnLiveCount: number;
  espnUpcomingCount: number;
  espnLatencyMs: number | null;
  lastSyncedAt: string | null;
  theOddsApiConnected: boolean;
  theOddsApiEventsCount: number;
  coingeckoConnected: boolean;
  usdtMxnRate: number;
  btcMxnRate: number;
  isSyncing: boolean;
}

export interface HorseRunner {
  id: string;
  number: number;
  name: string;
  jockey: string;
  trainer: string;
  age: number;
  weight: string;
  form: string;
  silkColor: string;
  silkAccent: string;
  winOdds: number;
  placeOdds: number;
  previousWinOdds?: number;
  movement?: OddsMovement;
  lastUpdated?: number;
  isFavorite?: boolean;
}

export interface HorseRace {
  id: string;
  track: string;
  country: string;
  raceNumber: number;
  name: string;
  distance: string;
  surface: 'Césped' | 'Arena' | 'Sintética';
  purse: string;
  status: 'En Vivo' | 'Próxima' | 'Abierta';
  startsInSeconds: number;
  runners: HorseRunner[];
}

export interface BetSlipSelection {
  id: string;
  eventId: string;
  sportId: Exclude<SportId, 'all'>;
  eventName: string;
  league: string;
  marketName: string;
  selectionLabel: string;
  odds: number;
  initialOdds: number;
  isLive: boolean;
}

export type BetStatus = 'open' | 'won' | 'lost' | 'cashed_out';

export interface PlacedBet {
  id: string;
  type: 'single' | 'parlay';
  selections: BetSlipSelection[];
  stake: number;
  totalOdds: number;
  potentialPayout: number;
  cashOutValue?: number;
  status: BetStatus;
  placedAt: string;
  settledAt?: string;
  settledPayout?: number;
}

export type SlotProvider = 'Todos' | 'PULSO Originals';

export type SlotCategory =
  | 'Todos'
  | 'Populares'
  | 'Cartas y Mesa'
  | 'Instantáneos'
  | 'Slots Propios';

export type CasinoEngineType =
  | 'blackjack'
  | 'crash'
  | 'mines'
  | 'roulette'
  | 'dice'
  | 'slots'
  | 'poker'
  | 'chicken'
  | 'baccarat'
  | 'balloon'
  | 'plinko';

export interface CasinoGame {
  id: string;
  title: string;
  engineType: CasinoEngineType;
  provider: Exclude<SlotProvider, 'Todos'>;
  categories: Exclude<SlotCategory, 'Todos'>[];
  rtp: number;
  volatility: 'Baja' | 'Media' | 'Alta' | 'Extrema';
  maxWin: string;
  minBet: number;
  maxBet: number;
  playersOnline: number;
  isHot?: boolean;
  isNew?: boolean;
  gradient: [string, string, string];
  accentColor: string;
  symbols: string[];
  themeTag: string;
  description: string;
}

export interface StandingsRow {
  rank: number;
  teamId: string;
  teamName: string;
  shortName: string;
  logo?: string;
  played: string;
  won: string;
  drawn?: string;
  lost: string;
  diff: string;
  pointsOrPct: string;
  streakOrForm?: string;
  noteColor?: string;
  noteLabel?: string;
}

export interface StandingsTableGroup {
  groupName: string;
  isPointsBased: boolean; // true = Soccer (PJ, G, E, P, DG, PTS), false = US Sports (G, P, PCT, GB, DIF, RACHA)
  rows: StandingsRow[];
}

export type PaymentMethod = 'mercadopago' | 'spei' | 'card' | 'oxxo' | 'crypto';

export type TransactionType = 'deposit' | 'withdrawal' | 'bet' | 'win' | 'cashout' | 'casino';

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  method?: PaymentMethod;
  description: string;
  amount: number;
  status: 'Completado' | 'Pendiente' | 'Procesando';
  reference: string;
  createdAt: string;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message?: string;
}

export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  balance: number;
  totalDeposited?: number;
  createdAt?: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  beneficiaryName: string;
  clabe: string;
  amount: number;
  status: 'pendiente' | 'pagado' | 'rechazado';
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminOverview {
  summary: {
    totalUsers: number;
    pendingCount: number;
    pendingAmountMxn: number;
    paidCount: number;
    paidAmountMxn: number;
    verifiedDepositsCount: number;
  };
  withdrawals: WithdrawalRequest[];
  users: AuthUser[];
}
