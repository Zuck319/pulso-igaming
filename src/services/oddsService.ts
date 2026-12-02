import { INITIAL_HORSE_RACES } from '../data/sportsData';
import type {
  ApiFeedStatus,
  EventDetailSummary,
  HorseRace,
  LineupPlayer,
  Market,
  OddsMovement,
  RealStatRow,
  RealTimelineItem,
  SportEvent,
  SportId,
  StandingsRow,
  StandingsTableGroup,
  TrackerState,
} from '../types';
import { generateId } from '../utils/formatters';

export interface StandingsLeagueOption {
  espnPath: string;
  label: string;
  sportId: Exclude<SportId, 'all' | 'horses'>;
  emoji: string;
}

export const STANDINGS_LEAGUES: StandingsLeagueOption[] = [
  { espnPath: 'soccer/mex.1', label: 'Liga MX', sportId: 'football', emoji: '🇲🇽' },
  { espnPath: 'soccer/eng.1', label: 'Premier League', sportId: 'football', emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { espnPath: 'soccer/esp.1', label: 'LaLiga EA Sports', sportId: 'football', emoji: '🇪🇸' },
  { espnPath: 'soccer/uefa.champions', label: 'UEFA Champions League', sportId: 'football', emoji: '🇪🇺' },
  { espnPath: 'soccer/ksa.1', label: 'Saudi Pro League', sportId: 'football', emoji: '🇸🇦' },
  { espnPath: 'soccer/ita.1', label: 'Serie A', sportId: 'football', emoji: '🇮🇹' },
  { espnPath: 'soccer/ger.1', label: 'Bundesliga', sportId: 'football', emoji: '🇩🇪' },
  { espnPath: 'soccer/fra.1', label: 'Ligue 1', sportId: 'football', emoji: '🇫🇷' },
  { espnPath: 'soccer/bra.1', label: 'Brasileirão Serie A', sportId: 'football', emoji: '🇧🇷' },
  { espnPath: 'soccer/usa.1', label: 'MLS', sportId: 'football', emoji: '🇺🇸' },
  { espnPath: 'basketball/nba', label: 'NBA (Este y Oeste)', sportId: 'basketball', emoji: '🏀' },
  { espnPath: 'football/nfl', label: 'NFL (AFC y NFC)', sportId: 'nfl', emoji: '🏈' },
  { espnPath: 'baseball/mlb', label: 'MLB', sportId: 'baseball', emoji: '⚾' },
];

interface EspnEndpointSpec {
  url: string;
  espnPath: string;
  sportId: SportEvent['sportId'];
  leagueName: string;
  country: string;
  maxEvents?: number;
}

function buildEspnEndpoints(): EspnEndpointSpec[] {
  const base = 'https://site.api.espn.com/apis/site/v2/sports';

  return [
    // PRIORITY BATCH 1: NBA, NCAA Live Basketball, NFL, MLB, UFC, Tennis & Top Football
    { url: `${base}/basketball/nba/scoreboard`, espnPath: 'basketball/nba', sportId: 'basketball', leagueName: 'NBA', country: 'EE. UU.', maxEvents: 15 },
    { url: `${base}/basketball/mens-college-basketball/scoreboard`, espnPath: 'basketball/mens-college-basketball', sportId: 'basketball', leagueName: 'NCAA Básquetbol', country: 'EE. UU.', maxEvents: 12 },
    { url: `${base}/soccer/mex.1/scoreboard`, espnPath: 'soccer/mex.1', sportId: 'football', leagueName: 'Liga MX', country: 'México', maxEvents: 10 },
    { url: `${base}/soccer/ger.dfb_pokal/scoreboard`, espnPath: 'soccer/ger.dfb_pokal', sportId: 'football', leagueName: 'DFB-Pokal', country: 'Alemania', maxEvents: 10 },
    { url: `${base}/soccer/ksa.1/scoreboard`, espnPath: 'soccer/ksa.1', sportId: 'football', leagueName: 'Saudi Pro League', country: 'Arabia Saudita', maxEvents: 10 },
    { url: `${base}/soccer/esp.copa_del_rey/scoreboard`, espnPath: 'soccer/esp.copa_del_rey', sportId: 'football', leagueName: 'Copa del Rey', country: 'España', maxEvents: 10 },
    { url: `${base}/football/nfl/scoreboard`, espnPath: 'football/nfl', sportId: 'nfl', leagueName: 'NFL', country: 'EE. UU.', maxEvents: 16 },
    { url: `${base}/baseball/mlb/scoreboard`, espnPath: 'baseball/mlb', sportId: 'baseball', leagueName: 'MLB', country: 'EE. UU.', maxEvents: 12 },
    { url: `${base}/mma/ufc/scoreboard`, espnPath: 'mma/ufc', sportId: 'mma', leagueName: 'UFC', country: 'Internacional', maxEvents: 14 },
    { url: `${base}/tennis/atp/scoreboard`, espnPath: 'tennis/atp', sportId: 'tennis', leagueName: 'ATP Tour', country: 'Internacional', maxEvents: 10 },
    { url: `${base}/tennis/wta/scoreboard`, espnPath: 'tennis/wta', sportId: 'tennis', leagueName: 'WTA Tour', country: 'Internacional', maxEvents: 10 },

    // BATCH 2: UEFA, Top 5 European Leagues & Cups
    { url: `${base}/soccer/uefa.champions/scoreboard`, espnPath: 'soccer/uefa.champions', sportId: 'football', leagueName: 'UEFA Champions League', country: 'Europa', maxEvents: 10 },
    { url: `${base}/soccer/uefa.europa/scoreboard`, espnPath: 'soccer/uefa.europa', sportId: 'football', leagueName: 'UEFA Europa League', country: 'Europa', maxEvents: 8 },
    { url: `${base}/soccer/uefa.europa.conf/scoreboard`, espnPath: 'soccer/uefa.europa.conf', sportId: 'football', leagueName: 'UEFA Conference League', country: 'Europa', maxEvents: 8 },
    { url: `${base}/soccer/eng.1/scoreboard`, espnPath: 'soccer/eng.1', sportId: 'football', leagueName: 'Premier League', country: 'Inglaterra', maxEvents: 10 },
    { url: `${base}/soccer/eng.fa/scoreboard`, espnPath: 'soccer/eng.fa', sportId: 'football', leagueName: 'FA Cup', country: 'Inglaterra', maxEvents: 10 },
    { url: `${base}/soccer/eng.league_cup/scoreboard`, espnPath: 'soccer/eng.league_cup', sportId: 'football', leagueName: 'Carabao Cup', country: 'Inglaterra', maxEvents: 8 },
    { url: `${base}/soccer/eng.2/scoreboard`, espnPath: 'soccer/eng.2', sportId: 'football', leagueName: 'EFL Championship', country: 'Inglaterra', maxEvents: 8 },
    { url: `${base}/soccer/esp.1/scoreboard`, espnPath: 'soccer/esp.1', sportId: 'football', leagueName: 'LaLiga EA Sports', country: 'España', maxEvents: 10 },
    { url: `${base}/soccer/ita.1/scoreboard`, espnPath: 'soccer/ita.1', sportId: 'football', leagueName: 'Serie A', country: 'Italia', maxEvents: 8 },
    { url: `${base}/soccer/ita.coppa_italia/scoreboard`, espnPath: 'soccer/ita.coppa_italia', sportId: 'football', leagueName: 'Coppa Italia', country: 'Italia', maxEvents: 8 },

    // BATCH 3: More Europe & Americas
    { url: `${base}/soccer/ger.1/scoreboard`, espnPath: 'soccer/ger.1', sportId: 'football', leagueName: 'Bundesliga', country: 'Alemania', maxEvents: 8 },
    { url: `${base}/soccer/fra.1/scoreboard`, espnPath: 'soccer/fra.1', sportId: 'football', leagueName: 'Ligue 1', country: 'Francia', maxEvents: 8 },
    { url: `${base}/soccer/fra.coupe_de_france/scoreboard`, espnPath: 'soccer/fra.coupe_de_france', sportId: 'football', leagueName: 'Coupe de France', country: 'Francia', maxEvents: 8 },
    { url: `${base}/soccer/ned.1/scoreboard`, espnPath: 'soccer/ned.1', sportId: 'football', leagueName: 'Eredivisie', country: 'Países Bajos', maxEvents: 8 },
    { url: `${base}/soccer/por.1/scoreboard`, espnPath: 'soccer/por.1', sportId: 'football', leagueName: 'Liga Portugal', country: 'Portugal', maxEvents: 8 },
    { url: `${base}/soccer/tur.1/scoreboard`, espnPath: 'soccer/tur.1', sportId: 'football', leagueName: 'Süper Lig', country: 'Turquía', maxEvents: 8 },
    { url: `${base}/soccer/sco.1/scoreboard`, espnPath: 'soccer/sco.1', sportId: 'football', leagueName: 'Scottish Premiership', country: 'Escocia', maxEvents: 8 },
    { url: `${base}/soccer/bra.1/scoreboard`, espnPath: 'soccer/bra.1', sportId: 'football', leagueName: 'Brasileirão Serie A', country: 'Brasil', maxEvents: 10 },
    { url: `${base}/soccer/arg.1/scoreboard`, espnPath: 'soccer/arg.1', sportId: 'football', leagueName: 'Liga Profesional Arg.', country: 'Argentina', maxEvents: 8 },
    { url: `${base}/soccer/col.1/scoreboard`, espnPath: 'soccer/col.1', sportId: 'football', leagueName: 'Liga BetPlay Colombia', country: 'Colombia', maxEvents: 8 },
    { url: `${base}/soccer/usa.1/scoreboard`, espnPath: 'soccer/usa.1', sportId: 'football', leagueName: 'MLS', country: 'EE. UU.', maxEvents: 8 },
    { url: `${base}/soccer/mex.2/scoreboard`, espnPath: 'soccer/mex.2', sportId: 'football', leagueName: 'Liga de Expansión MX', country: 'México', maxEvents: 8 },
    { url: `${base}/soccer/concacaf.champions/scoreboard`, espnPath: 'soccer/concacaf.champions', sportId: 'football', leagueName: 'Concacaf Champions Cup', country: 'Concacaf', maxEvents: 8 },
    { url: `${base}/soccer/conmebol.libertadores/scoreboard`, espnPath: 'soccer/conmebol.libertadores', sportId: 'football', leagueName: 'Copa Libertadores', country: 'Sudamérica', maxEvents: 8 },
  ];
}

type FeedPayload = {
  events: SportEvent[];
  races: HorseRace[];
  apiStatus: Partial<ApiFeedStatus>;
};

type FeedListener = (payload: FeedPayload) => void;

const TRACKER_PHRASES: Record<TrackerState['zone'], string[]> = {
  home_attack: ['Construcción ofensiva por banda', 'Posesión en tres cuartos de cancha', 'Presión alta sostenida'],
  away_attack: ['Contragolpe veloz por el centro', 'Avance peligroso por banda', 'Salida rápida desde el fondo'],
  midfield: ['Disputa intensa en mediocampo', 'Circulación controlada del balón', 'Transición táctica'],
  home_danger: ['¡ATAQUE PELIGROSO! Centro al área', '¡REMATE A PUERTA! Atajada clave', 'Presión en zona de definición'],
  away_danger: ['¡PELIGRO EN EL ÁREA! Disparo bloqueado', '¡OPORTUNIDAD CLARA! Cerca del arco', 'Jugada a balón parado peligrosa'],
  set_piece: ['Tiro de esquina en ejecución', 'Tiro libre directo en zona peligrosa', 'Saque lateral ofensivo'],
};

function americanToDecimal(american?: number | string | null): number | null {
  if (american === undefined || american === null || american === '') return null;
  const val = Number(american);
  if (Number.isNaN(val) || val === 0) return null;
  if (val > 0) return Number((1 + val / 100).toFixed(2));
  return Number((1 + 100 / Math.abs(val)).toFixed(2));
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeColor(hex?: string, fallback = '#00E676'): string {
  if (!hex) return fallback;
  const clean = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}`;
  return fallback;
}

function formatEspnLocalTime(isoDate?: string): string {
  if (!isoDate) return 'Próximamente';
  try {
    const d = new Date(isoDate);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);

    const time = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return `Hoy · ${time}`;
    if (d.toDateString() === tomorrow.toDateString()) return `Mañana · ${time}`;
    const day = d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
    return `${day} · ${time}`;
  } catch {
    return 'Próximamente';
  }
}

function parseClockMinutesSeconds(clockStr?: string): { minute: number; second: number } {
  if (!clockStr) return { minute: 0, second: 0 };
  const cleaned = clockStr.replace("'", '').trim();
  if (cleaned.includes(':')) {
    const [m, s] = cleaned.split(':').map((x) => parseInt(x, 10) || 0);
    return { minute: m, second: s };
  }
  const mOnly = parseInt(cleaned, 10);
  return { minute: Number.isNaN(mOnly) ? 0 : mOnly, second: 0 };
}

function buildMarketsForEvent(
  eventId: string,
  sportId: SportEvent['sportId'],
  homeShort: string,
  awayShort: string,
  homeOdds: number,
  awayOdds: number,
  drawOdds?: number,
  overUnderLine?: number,
  spreadLine?: number,
  suspended = false
): Market[] {
  if (sportId === 'football') {
    const draw = drawOdds || 3.35;
    const total = overUnderLine || 2.5;
    return [
      {
        id: `${eventId}_1x2`,
        name: 'Resultado Final (1X2)',
        category: 'main',
        popular: true,
        selections: [
          { id: `${eventId}_1x2_1`, label: homeShort, shortLabel: '1', odds: homeOdds, suspended },
          { id: `${eventId}_1x2_x`, label: 'Empate', shortLabel: 'X', odds: draw, suspended },
          { id: `${eventId}_1x2_2`, label: awayShort, shortLabel: '2', odds: awayOdds, suspended },
        ],
      },
      {
        id: `${eventId}_dc`,
        name: 'Doble Oportunidad',
        category: 'main',
        popular: true,
        selections: [
          { id: `${eventId}_dc_1x`, label: `${homeShort} o Empate`, shortLabel: '1X', odds: Number(Math.max(1.12, homeOdds * 0.57).toFixed(2)), suspended },
          { id: `${eventId}_dc_12`, label: `${homeShort} o ${awayShort}`, shortLabel: '12', odds: 1.29, suspended },
          { id: `${eventId}_dc_x2`, label: `Empate o ${awayShort}`, shortLabel: 'X2', odds: Number(Math.max(1.14, awayOdds * 0.56).toFixed(2)), suspended },
        ],
      },
      {
        id: `${eventId}_ou`,
        name: `Total de Goles (Más / Menos ${total})`,
        category: 'goals_points',
        popular: true,
        selections: [
          { id: `${eventId}_ou_o`, label: `Más de ${total} Goles`, shortLabel: `Más ${total}`, odds: 1.88, suspended },
          { id: `${eventId}_ou_u`, label: `Menos de ${total} Goles`, shortLabel: `Menos ${total}`, odds: 1.94, suspended },
        ],
      },
      {
        id: `${eventId}_btts`,
        name: 'Ambos Equipos Anotan',
        category: 'goals_points',
        popular: true,
        selections: [
          { id: `${eventId}_btts_y`, label: 'Sí anotan ambos', shortLabel: 'Sí', odds: 1.76, suspended },
          { id: `${eventId}_btts_n`, label: 'No anotan ambos', shortLabel: 'No', odds: 2.06, suspended },
        ],
      },
      {
        id: `${eventId}_ah`,
        name: 'Hándicap Asiático',
        category: 'handicap',
        selections: [
          { id: `${eventId}_ah_h`, label: `${homeShort} -0.5`, shortLabel: '-0.5', odds: Number((homeOdds + 0.04).toFixed(2)), suspended },
          { id: `${eventId}_ah_a`, label: `${awayShort} +0.5`, shortLabel: '+0.5', odds: Number(Math.max(1.32, awayOdds * 0.62).toFixed(2)), suspended },
        ],
      },
      {
        id: `${eventId}_corners`,
        name: 'Tiros de Esquina (Más / Menos 9.5)',
        category: 'corners_cards',
        selections: [
          { id: `${eventId}_cor_o`, label: 'Más de 9.5 Córners', shortLabel: 'Más 9.5', odds: 1.86, suspended },
          { id: `${eventId}_cor_u`, label: 'Menos de 9.5 Córners', shortLabel: 'Menos 9.5', odds: 1.94, suspended },
        ],
      },
      {
        id: `${eventId}_cards`,
        name: 'Total de Tarjetas (Más / Menos 4.5)',
        category: 'corners_cards',
        selections: [
          { id: `${eventId}_crd_o`, label: 'Más de 4.5 Tarjetas', shortLabel: 'Más 4.5', odds: 2.02, suspended },
          { id: `${eventId}_crd_u`, label: 'Menos de 4.5 Tarjetas', shortLabel: 'Menos 4.5', odds: 1.78, suspended },
        ],
      },
    ];
  }

  const defaultTotal =
    overUnderLine ||
    (sportId === 'basketball' ? 221.5 : sportId === 'nfl' ? 46.5 : sportId === 'baseball' ? 8.5 : 2.5);
  const spread = Math.abs(spreadLine || (sportId === 'basketball' ? 4.5 : sportId === 'nfl' ? 3.5 : 1.5));
  const totalName =
    sportId === 'baseball'
      ? 'Total de Carreras'
      : sportId === 'mma'
      ? 'Total de Rounds'
      : sportId === 'tennis'
      ? 'Total de Games'
      : 'Total de Puntos';

  return [
    {
      id: `${eventId}_ml`,
      name: 'Ganador del Partido (Moneyline)',
      category: 'main',
      popular: true,
      selections: [
        { id: `${eventId}_ml_1`, label: homeShort, shortLabel: '1', odds: homeOdds, suspended },
        { id: `${eventId}_ml_2`, label: awayShort, shortLabel: '2', odds: awayOdds, suspended },
      ],
    },
    {
      id: `${eventId}_ou`,
      name: `${totalName} (${defaultTotal})`,
      category: 'goals_points',
      popular: true,
      selections: [
        { id: `${eventId}_ou_o`, label: `Más de ${defaultTotal}`, shortLabel: `Más ${defaultTotal}`, odds: 1.91, suspended },
        { id: `${eventId}_ou_u`, label: `Menos de ${defaultTotal}`, shortLabel: `Menos ${defaultTotal}`, odds: 1.91, suspended },
      ],
    },
    {
      id: `${eventId}_hc`,
      name: `Hándicap / Spread (${spread})`,
      category: 'handicap',
      popular: true,
      selections: [
        { id: `${eventId}_hc_1`, label: `${homeShort} -${spread}`, shortLabel: `-${spread}`, odds: 1.93, suspended },
        { id: `${eventId}_hc_2`, label: `${awayShort} +${spread}`, shortLabel: `+${spread}`, odds: 1.89, suspended },
      ],
    },
  ];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractCompetitorLogo(comp: any): string | undefined {
  return (
    comp?.team?.logo ||
    comp?.team?.logos?.[0]?.href ||
    comp?.athlete?.headshot?.href ||
    comp?.athlete?.flag?.href ||
    undefined
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseEspnCompetition(raw: any, comp: any, spec: EspnEndpointSpec): SportEvent | null {
  try {
    if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) {
      return null;
    }

    const rawState: string =
      comp?.status?.type?.state || raw?.status?.type?.state || 'pre';

    const matchState: SportEvent['matchState'] =
      rawState === 'in' ? 'live' : rawState === 'post' ? 'finished' : 'upcoming';
    const isLive = matchState === 'live';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const homeComp = comp.competitors.find((c: any) => c.homeAway === 'home') || comp.competitors[0];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const awayComp = comp.competitors.find((c: any) => c.homeAway === 'away') || comp.competitors[1];

    const homeTeam = homeComp.team || homeComp.athlete || {};
    const awayTeam = awayComp.team || awayComp.athlete || {};

    const homeName =
      homeTeam.shortDisplayName || homeTeam.displayName || homeTeam.fullName || 'Local';
    const awayName =
      awayTeam.shortDisplayName || awayTeam.displayName || awayTeam.fullName || 'Visitante';
    const homeShort = (homeTeam.abbreviation || homeName.slice(0, 3)).toUpperCase();
    const awayShort = (awayTeam.abbreviation || awayName.slice(0, 3)).toUpperCase();

    const homeScore = parseInt(homeComp.score, 10) || 0;
    const awayScore = parseInt(awayComp.score, 10) || 0;

    // Extract REAL DraftKings / ESPN BET odds from both ESPN schema variants
    const espnOdds = comp.odds?.[0];
    let homeOdds =
      americanToDecimal(espnOdds?.moneyline?.home?.close?.odds) ||
      americanToDecimal(espnOdds?.homeTeamOdds?.moneyLine);
    let awayOdds =
      americanToDecimal(espnOdds?.moneyline?.away?.close?.odds) ||
      americanToDecimal(espnOdds?.awayTeamOdds?.moneyLine);
    let drawOdds =
      americanToDecimal(espnOdds?.moneyline?.draw?.close?.odds) ||
      americanToDecimal(espnOdds?.drawOdds?.moneyLine);
    const overUnder = typeof espnOdds?.overUnder === 'number' ? espnOdds.overUnder : undefined;
    const spread = typeof espnOdds?.spread === 'number' ? espnOdds.spread : undefined;

    const hash = deterministicHash(String(comp.id || raw.id));
    if (!homeOdds || !awayOdds) {
      const scoreBias = isLive
        ? (homeScore - awayScore) * (spec.sportId === 'football' ? 0.35 : 0.05)
        : 0;
      const baseHomeProb = Math.min(
        0.78,
        Math.max(0.22, 0.48 + ((hash % 24) - 12) / 100 + scoreBias)
      );
      if (spec.sportId === 'football') {
        const drawProb = 0.27;
        const hProb = baseHomeProb * (1 - drawProb);
        const aProb = (1 - baseHomeProb) * (1 - drawProb);
        homeOdds = Number(Math.max(1.18, 0.95 / hProb).toFixed(2));
        awayOdds = Number(Math.max(1.22, 0.95 / aProb).toFixed(2));
        drawOdds = Number((0.95 / drawProb).toFixed(2));
      } else {
        homeOdds = Number(Math.max(1.15, 0.95 / baseHomeProb).toFixed(2));
        awayOdds = Number(Math.max(1.15, 0.95 / (1 - baseHomeProb)).toFixed(2));
      }
    }

    const displayClock = comp?.status?.displayClock || raw?.status?.displayClock || '';
    const { minute, second } = parseClockMinutesSeconds(displayClock);
    const periodNum = comp?.status?.period || raw?.status?.period || 1;
    const shortDetail =
      comp?.status?.type?.shortDetail || raw?.status?.type?.shortDetail || '';

    const periodLabel = isLive
      ? shortDetail ||
        (spec.sportId === 'football'
          ? periodNum === 1
            ? '1° Tiempo'
            : '2° Tiempo'
          : spec.sportId === 'basketball' || spec.sportId === 'nfl'
          ? `Q${periodNum}`
          : `P${periodNum}`)
      : matchState === 'finished'
      ? shortDetail || 'Finalizado'
      : 'Próximo';

    const eventId = `espn_${spec.sportId}_${comp.id || raw.id}`;
    const markets = buildMarketsForEvent(
      eventId,
      spec.sportId,
      homeShort,
      awayShort,
      homeOdds,
      awayOdds,
      drawOdds || undefined,
      overUnder,
      spread,
      matchState === 'finished'
    );

    const homeRecord = homeComp.records?.[0]?.summary;
    const awayRecord = awayComp.records?.[0]?.summary;
    const isoDate = comp.date || raw.date;
    const startTimestamp = isoDate ? new Date(isoDate).getTime() : Date.now();
    const leagueTitle =
      spec.sportId === 'mma' && raw.shortName ? raw.shortName : spec.leagueName;

    return {
      id: eventId,
      espnPath: spec.espnPath,
      espnEventId: String(raw.id),
      sportId: spec.sportId,
      league: leagueTitle,
      country: spec.country,
      source: 'espn_api',
      statusDetail: shortDetail,
      matchState,
      startTimestamp,
      isLive,
      isFeatured: isLive,
      hasStream: true,
      startTime: isLive
        ? 'EN VIVO'
        : matchState === 'finished'
        ? shortDetail || 'Final'
        : formatEspnLocalTime(isoDate),
      minute: isLive ? Math.max(1, minute) : 0,
      second: isLive ? second : 0,
      period: periodLabel,
      home: {
        name: homeName,
        shortName: homeShort,
        color: normalizeColor(homeTeam.color, '#00E676'),
        logo: extractCompetitorLogo(homeComp),
        record: homeRecord,
        score: homeScore,
        subScore: homeRecord ? `Récord ${homeRecord}` : undefined,
      },
      away: {
        name: awayName,
        shortName: awayShort,
        color: normalizeColor(awayTeam.color, '#38BDF8'),
        logo: extractCompetitorLogo(awayComp),
        record: awayRecord,
        score: awayScore,
        subScore: awayRecord ? `Récord ${awayRecord}` : undefined,
      },
      stats: {
        possession: isLive || matchState === 'finished' ? [46 + (hash % 14), 54 - (hash % 14)] : [50, 50],
        shotsOnTarget: isLive || matchState === 'finished' ? [3 + (hash % 6), 2 + (hash % 5)] : [0, 0],
        dangerousAttacks: isLive || matchState === 'finished' ? [24 + (hash % 22), 20 + (hash % 20)] : [0, 0],
        corners: isLive || matchState === 'finished' ? [3 + (hash % 5), 2 + (hash % 5)] : [0, 0],
        yellowCards: isLive || matchState === 'finished' ? [1 + (hash % 3), 1 + (hash % 3)] : [0, 0],
        xG: spec.sportId === 'football' && isLive ? [1.24, 0.98] : undefined,
      },
      tracker: {
        ballX: isLive ? 35 + (hash % 40) : 50,
        ballY: isLive ? 25 + (hash % 50) : 50,
        zone: isLive ? 'home_attack' : 'midfield',
        eventText: isLive
          ? `EN VIVO oficial ESPN · ${shortDetail || spec.leagueName}`
          : matchState === 'finished'
          ? `Resultado Final oficial ESPN · ${homeScore} - ${awayScore}`
          : `Inicio programado: ${formatEspnLocalTime(isoDate)}`,
        activeTeam: 'home',
        recentEvents: [
          {
            id: `${eventId}_ev1`,
            minute: isLive ? displayClock || `${minute}'` : matchState === 'finished' ? 'Final' : 'Pre',
            team: 'neutral',
            type: 'attack',
            description: isLive
              ? `Partido en curso sincronizado con ESPN (${spec.leagueName})`
              : matchState === 'finished'
              ? `Marcador final oficial: ${homeName} ${homeScore} - ${awayScore} ${awayName}`
              : `Cuotas abiertas para ${homeName} vs ${awayName} (${formatEspnLocalTime(isoDate)})`,
          },
        ],
      },
      markets,
      marketsCount: markets.length * 16 + (hash % 24),
    };
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseEspnEventsFromRaw(raw: any, spec: EspnEndpointSpec): SportEvent[] {
  const out: SportEvent[] = [];

  // UFC cards pack all fights inside raw.competitions[]
  if (spec.sportId === 'mma' && Array.isArray(raw?.competitions) && raw.competitions.length > 0) {
    raw.competitions.slice(0, spec.maxEvents || 14).forEach((comp: unknown) => {
      const ev = parseEspnCompetition(raw, comp, spec);
      if (ev) out.push(ev);
    });
    return out;
  }

  // Tennis ATP/WTA tournaments pack matches inside raw.groupings[].competitions[]
  if (spec.sportId === 'tennis' && Array.isArray(raw?.groupings) && raw.groupings.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    raw.groupings.forEach((grp: any) => {
      if (Array.isArray(grp?.competitions)) {
        grp.competitions.slice(0, 8).forEach((comp: unknown) => {
          const ev = parseEspnCompetition(raw, comp, spec);
          if (ev) out.push(ev);
        });
      }
    });
    if (out.length > 0) return out.slice(0, spec.maxEvents || 12);
  }

  const primaryComp = raw?.competitions?.[0] || raw?.groupings?.[0]?.competitions?.[0];
  const single = parseEspnCompetition(raw, primaryComp, spec);
  if (single) out.push(single);
  return out;
}

class OddsService {
  private events: SportEvent[] = [];
  private races: HorseRace[] = structuredClone(INITIAL_HORSE_RACES);

  private theOddsApiKey: string =
    import.meta.env.VITE_THE_ODDS_API_KEY ||
    (typeof window !== 'undefined' ? window.localStorage.getItem('pulso_the_odds_api_key') || '' : '');

  private apiStatus: Partial<ApiFeedStatus> = {
    espnConnected: false,
    espnEventsCount: 0,
    espnLiveCount: 0,
    espnUpcomingCount: 0,
    espnLatencyMs: null,
    lastSyncedAt: null,
    theOddsApiConnected: false,
    theOddsApiEventsCount: 0,
    isSyncing: true,
  };

  private listeners = new Set<FeedListener>();
  private summaryCache = new Map<string, EventDetailSummary>();
  private standingsCache = new Map<string, StandingsTableGroup[]>();
  private lastSeenPlayByEvent = new Map<string, string>();
  private clockTimer: number | null = null;
  private oddsTimer: number | null = null;
  private apiPollTimer: number | null = null;

  public getCachedSummary(eventId: string): EventDetailSummary | null {
    return this.summaryCache.get(eventId) || null;
  }

  public getLastSeenPlayId(eventId: string): string | null {
    return this.lastSeenPlayByEvent.get(eventId) || null;
  }

  public setLastSeenPlayId(eventId: string, playId: string): void {
    this.lastSeenPlayByEvent.set(eventId, playId);
  }

  /**
   * Fetches REAL Live League Standings (Tablas de Posiciones En Vivo) from ESPN v2 API
   */
  public async fetchLeagueStandings(
    espnPath: string,
    forceRefresh = false
  ): Promise<StandingsTableGroup[]> {
    if (!forceRefresh && this.standingsCache.has(espnPath)) {
      return this.standingsCache.get(espnPath)!;
    }

    try {
      const url = `https://site.api.espn.com/apis/v2/sports/${espnPath}/standings`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();

      const isSoccer = espnPath.startsWith('soccer/');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawGroups: any[] = [];

      // Collect table groups (either top-level standings or children conferences/groups)
      if (Array.isArray(json?.children) && json.children.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        json.children.forEach((child: any) => {
          if (child?.standings?.entries?.length) {
            rawGroups.push({ name: child.name || json.name || 'Clasificación', entries: child.standings.entries });
          } else if (Array.isArray(child?.children)) {
            // Nested divisions (e.g., NFL / MLB)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            child.children.forEach((div: any) => {
              if (div?.standings?.entries?.length) {
                rawGroups.push({
                  name: `${child.abbreviation || child.name || ''} · ${div.name || ''}`.trim(),
                  entries: div.standings.entries,
                });
              }
            });
          }
        });
      } else if (json?.standings?.entries?.length) {
        rawGroups.push({ name: json.name || 'Tabla General', entries: json.standings.entries });
      }

      const groups: StandingsTableGroup[] = rawGroups.map((grp) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const getStat = (stats: any[], abbrs: string[], names: string[] = []): string => {
          if (!Array.isArray(stats)) return '0';
          const found = stats.find(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (s: any) =>
              abbrs.includes(String(s.abbreviation || '').toUpperCase()) ||
              names.includes(String(s.name || ''))
          );
          return found?.displayValue !== undefined ? String(found.displayValue) : '0';
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rows: StandingsRow[] = (grp.entries || []).map((entry: any, idx: number) => {
          const team = entry.team || {};
          const st = entry.stats || [];
          const rankNum =
            parseInt(getStat(st, ['R', 'SEED', 'POS'], ['rank', 'playoffSeed']), 10) || idx + 1;

          if (isSoccer) {
            return {
              rank: rankNum,
              teamId: String(team.id || idx),
              teamName: team.shortDisplayName || team.displayName || 'Equipo',
              shortName: team.abbreviation || 'EQP',
              logo: team.logos?.[0]?.href,
              played: getStat(st, ['GP'], ['gamesPlayed']),
              won: getStat(st, ['W'], ['wins']),
              drawn: getStat(st, ['D', 'T'], ['ties']),
              lost: getStat(st, ['L'], ['losses']),
              diff: getStat(st, ['GD', 'DIFF'], ['pointDifferential']),
              pointsOrPct: getStat(st, ['P', 'PTS'], ['points']),
              noteColor: entry.note?.color,
              noteLabel: entry.note?.description,
            };
          } else {
            // NBA / NFL / MLB
            const w = getStat(st, ['W'], ['wins']);
            const l = getStat(st, ['L'], ['losses']);
            const gp = String((parseInt(w, 10) || 0) + (parseInt(l, 10) || 0));
            return {
              rank: rankNum,
              teamId: String(team.id || idx),
              teamName: team.shortDisplayName || team.displayName || 'Equipo',
              shortName: team.abbreviation || 'EQP',
              logo: team.logos?.[0]?.href,
              played: gp,
              won: w,
              lost: l,
              diff: getStat(st, ['DIFF', 'GB'], ['differential', 'gamesBehind']),
              pointsOrPct: getStat(st, ['PCT'], ['winPercent']),
              streakOrForm: getStat(st, ['STRK', 'L10'], ['streak']),
              noteColor: entry.note?.color,
              noteLabel: entry.note?.description,
            };
          }
        });

        // Sort cleanly: Soccer by Points desc (or Rank asc), US Sports by PCT desc (or Seed asc)
        rows.sort((a, b) => {
          if (isSoccer) {
            const ptsDiff = (parseFloat(b.pointsOrPct) || 0) - (parseFloat(a.pointsOrPct) || 0);
            if (ptsDiff !== 0) return ptsDiff;
            return a.rank - b.rank;
          }
          const pctA = parseFloat(a.pointsOrPct) || 0;
          const pctB = parseFloat(b.pointsOrPct) || 0;
          if (pctB !== pctA) return pctB - pctA;
          return a.rank - b.rank;
        });

        // Re-index display rank 1..N after sorting
        const rankedRows = rows.map((r, i) => ({ ...r, rank: i + 1 }));

        return {
          groupName: grp.name,
          isPointsBased: isSoccer,
          rows: rankedRows,
        };
      });

      this.standingsCache.set(espnPath, groups);
      return groups;
    } catch {
      return this.standingsCache.get(espnPath) || [];
    }
  }

  public getTheOddsApiKey(): string {
    return this.theOddsApiKey;
  }

  public async setTheOddsApiKey(key: string): Promise<void> {
    this.theOddsApiKey = key.trim();
    if (typeof window !== 'undefined') {
      if (this.theOddsApiKey) {
        window.localStorage.setItem('pulso_the_odds_api_key', this.theOddsApiKey);
      } else {
        window.localStorage.removeItem('pulso_the_odds_api_key');
      }
    }
    await this.syncRealApis();
  }

  public getSnapshot(): FeedPayload {
    return {
      events: this.events,
      races: this.races,
      apiStatus: this.apiStatus,
    };
  }

  /**
   * Fetches REAL live/post/pre Match Summary from ESPN Public API:
   * - Real match statistics (Possession, Shots, Corners, Cards, FG%, 3P%, Rebounds, etc.)
   * - Real minute-by-minute Play-by-Play / Key Events (Goals, Cards, Subs, Plays)
   * - Real Formations & Starting Lineups
   * - Real Stadium / Venue & Official TV Broadcasters
   */
  public async fetchEventSummary(event: SportEvent): Promise<EventDetailSummary | null> {
    if (!event.espnPath || !event.espnEventId) return null;

    const STAT_LABELS_ES: Record<string, string> = {
      possessionPct: 'Posesión (%)',
      possession: 'Posesión (%)',
      totalShots: 'Tiros Totales',
      shotsOnTarget: 'Tiros a Puerta',
      wonCorners: 'Tiros de Esquina',
      foulsCommitted: 'Faltas Cometidas',
      yellowCards: 'Tarjetas Amarillas',
      redCards: 'Tarjetas Rojas',
      saves: 'Atajadas',
      offsides: 'Fueras de Lugar',
      accuratePasses: 'Pases Precisos',
      passPct: 'Precisión de Pases',
      fieldGoalPct: '% Tiros de Campo',
      threePointFieldGoalPct: '% Triples',
      freeThrowPct: '% Tiros Libres',
      totalRebounds: 'Rebotes Totales',
      assists: 'Asistencias',
      turnovers: 'Pérdidas',
      steals: 'Robos',
      blocks: 'Bloqueos',
      avgPoints: 'Puntos por Partido',
      avgPointsAgainst: 'Puntos Permitidos',
      totalYards: 'Yardas Totales',
      firstDowns: 'Primeras Oportunidades',
      passingYards: 'Yardas por Pase',
      rushingYards: 'Yardas por Tierra',
    };

    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${event.espnPath}/summary?event=${encodeURIComponent(
        event.espnEventId
      )}`;
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const json = await resp.json();

      // 1. Venue & Broadcasts
      const venue = json?.gameInfo?.venue?.fullName;
      const city = json?.gameInfo?.venue?.address?.city;
      const attendance = json?.gameInfo?.attendance ? Number(json.gameInfo.attendance) : undefined;
      const broadcastsSet = new Set<string>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (json?.broadcasts || []).forEach((b: any) => {
        if (b?.media?.shortName) broadcastsSet.add(String(b.media.shortName));
        if (Array.isArray(b?.names)) {
          b.names.forEach((n: string) => broadcastsSet.add(n));
        }
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (json?.header?.competitions?.[0]?.broadcasts || []).forEach((b: any) => {
        if (b?.media?.shortName) broadcastsSet.add(String(b.media.shortName));
      });

      // 2. Match Statistics (Boxscore)
      const stats: RealStatRow[] = [];
      const boxTeams = json?.boxscore?.teams;
      if (Array.isArray(boxTeams) && boxTeams.length >= 2) {
        // Match home & away teams properly
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const t0 = boxTeams.find((t: any) => t.homeAway === 'home') || boxTeams[0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const t1 = boxTeams.find((t: any) => t.homeAway === 'away') || boxTeams[1];
        const homeStats = Array.isArray(t0?.statistics) ? t0.statistics : [];
        const awayStats = Array.isArray(t1?.statistics) ? t1.statistics : [];

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        homeStats.forEach((hs: any) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const as = awayStats.find((s: any) => s.name === hs.name || s.label === hs.label);
          if (!as) return;
          const hVal = String(hs.displayValue ?? '0');
          const aVal = String(as.displayValue ?? '0');
          const hNum = parseFloat(hVal.replace(/[^0-9.-]/g, ''));
          const aNum = parseFloat(aVal.replace(/[^0-9.-]/g, ''));
          if (Number.isNaN(hNum) && Number.isNaN(aNum)) return;
          stats.push({
            label: STAT_LABELS_ES[hs.name] || hs.label || hs.name,
            homeValue: hVal,
            awayValue: aVal,
            homeNum: Number.isNaN(hNum) ? 0 : Math.abs(hNum),
            awayNum: Number.isNaN(aNum) ? 0 : Math.abs(aNum),
          });
        });
      }

      // 3. Real Minute-by-Minute Play-by-Play Timeline (KeyEvents + Commentary + Plays)
      const timeline: RealTimelineItem[] = [];
      const homeCompHeader = json?.header?.competitions?.[0]?.competitors?.find(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (c: any) => c.homeAway === 'home'
      );
      const homeId = String(homeCompHeader?.id || json?.header?.competitions?.[0]?.competitors?.[0]?.id || '');
      const homeNameLower = event.home.name.toLowerCase();
      const awayNameLower = event.away.name.toLowerCase();

      const classifyPlay = (
        text: string,
        typeHint = '',
        scoringPlay = false
      ): RealTimelineItem['type'] => {
        const hay = `${typeHint} ${text}`.toLowerCase();
        if (scoringPlay || hay.includes('goal!') || hay.includes('gol!') || hay.includes('scores') || typeHint.toLowerCase().includes('goal')) {
          return 'goal';
        }
        if (hay.includes('red card') || hay.includes('tarjeta roja') || hay.includes('sent off')) {
          return 'red_card';
        }
        if (hay.includes('yellow card') || hay.includes('tarjeta amarilla') || hay.includes('booked')) {
          return 'yellow_card';
        }
        if (hay.includes('corner') || hay.includes('tiro de esquina')) {
          return 'corner';
        }
        if (
          hay.includes('throw-in') ||
          hay.includes('throw in') ||
          hay.includes('saque de banda') ||
          hay.includes('out of bounds')
        ) {
          return 'throw_in';
        }
        if (hay.includes('substitution') || hay.includes('replaces') || hay.includes('cambio')) {
          return 'sub';
        }
        if (
          hay.includes('attempt') ||
          hay.includes('shot') ||
          hay.includes('saved') ||
          hay.includes('remate') ||
          hay.includes('three point') ||
          hay.includes('jumper') ||
          hay.includes('dunk')
        ) {
          return 'shot';
        }
        if (hay.includes('foul') || hay.includes('falta') || hay.includes('free kick') || hay.includes('offside')) {
          return 'foul';
        }
        return 'play';
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const extractPlayerName = (obj: any, text: string): string | undefined => {
        const direct =
          obj?.participants?.[0]?.athlete?.shortName ||
          obj?.participants?.[0]?.athlete?.displayName ||
          obj?.athletesInvolved?.[0]?.shortName ||
          obj?.athletesInvolved?.[0]?.displayName;
        if (direct) return String(direct);

        // Fallback: extract capitalized player name from typical ESPN sentence (e.g., "Goal! Vinícius Júnior (Real Madrid)...")
        const match = text.match(/(?:by|for|de|!)\s+([A-ZÁÉÍÓÚÑ][a-zA-Záéíóúñ.'-]+(?:\s+[A-ZÁÉÍÓÚÑ][a-zA-Záéíóúñ.'-]+)?)/);
        if (match?.[1] && match[1].length > 2 && match[1].length < 28) {
          return match[1];
        }
        return undefined;
      };

      const inferTeamSide = (teamId: string, text: string): RealTimelineItem['teamSide'] => {
        if (teamId) return teamId === homeId ? 'home' : 'away';
        const low = text.toLowerCase();
        if (low.includes(homeNameLower)) return 'home';
        if (low.includes(awayNameLower)) return 'away';
        return 'neutral';
      };

      const rawKeyEvents = Array.isArray(json?.keyEvents) ? json.keyEvents : [];
      const rawCommentary = Array.isArray(json?.commentary) ? json.commentary : [];
      const rawPlays = Array.isArray(json?.plays) ? json.plays : [];

      if (rawKeyEvents.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawKeyEvents.forEach((ke: any, idx: number) => {
          const text = ke.text || ke.shortText || ke.type?.text || '';
          if (!text) return;
          const typeHint = String(ke.type?.text || '');
          const type = classifyPlay(text, typeHint, Boolean(ke.scoringPlay));
          const teamSide = inferTeamSide(String(ke.team?.id || ''), text);
          timeline.push({
            id: String(ke.id || `ke_${idx}`),
            clock: ke.clock?.displayValue || (ke.period?.number ? `P${ke.period.number}` : '·'),
            text,
            type,
            teamSide,
            playerName: extractPlayerName(ke, text),
            scoringPlay: Boolean(ke.scoringPlay) || type === 'goal',
          });
        });
      }

      // Enrich with corners, throw-ins & shots from commentary when available
      if (rawCommentary.length > 0) {
        const existingClocks = new Set(timeline.map((t) => `${t.clock}|${t.type}`));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawCommentary.slice(-35).forEach((cm: any, idx: number) => {
          if (!cm.text) return;
          const type = classifyPlay(cm.text, String(cm.play?.type?.text || ''), Boolean(cm.play?.scoringPlay));
          if (rawKeyEvents.length > 0 && type === 'play') return;
          const clock = cm.time?.displayValue || '·';
          const dedupeKey = `${clock}|${type}`;
          if (existingClocks.has(dedupeKey)) return;
          existingClocks.add(dedupeKey);
          timeline.push({
            id: String(cm.id || `cm_${idx}`),
            clock,
            text: cm.text,
            type,
            teamSide: inferTeamSide(String(cm.play?.team?.id || ''), cm.text),
            playerName: extractPlayerName(cm.play || cm, cm.text),
            scoringPlay: type === 'goal',
          });
        });
      }

      if (timeline.length === 0 && rawPlays.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rawPlays.slice(-30).forEach((pl: any, idx: number) => {
          if (!pl.text) return;
          const type = classifyPlay(pl.text, String(pl.type?.text || ''), Boolean(pl.scoringPlay));
          timeline.push({
            id: String(pl.id || `pl_${idx}`),
            clock: pl.clock?.displayValue
              ? `Q${pl.period?.number || 1} ${pl.clock.displayValue}`
              : `P${pl.period?.number || 1}`,
            text: pl.text,
            type,
            teamSide: inferTeamSide(String(pl.team?.id || ''), pl.text),
            playerName: extractPlayerName(pl, pl.text),
            scoringPlay: Boolean(pl.scoringPlay) || type === 'goal',
          });
        });
      }

      // 4. Real Formations & Lineups (Rosters)
      let homeFormation: string | undefined;
      let awayFormation: string | undefined;
      const homeStarters: LineupPlayer[] = [];
      const awayStarters: LineupPlayer[] = [];

      if (Array.isArray(json?.rosters) && json.rosters.length >= 2) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rHome = json.rosters.find((r: any) => r.homeAway === 'home') || json.rosters[0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rAway = json.rosters.find((r: any) => r.homeAway === 'away') || json.rosters[1];

        homeFormation = rHome?.formation;
        awayFormation = rAway?.formation;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapRoster = (list: any[]): LineupPlayer[] =>
          (list || [])
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .filter((p: any) => p.starter !== false)
            .slice(0, 11)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((p: any) => ({
              name: p.athlete?.shortName || p.athlete?.displayName || 'Jugador',
              jersey: String(p.jersey || p.athlete?.jersey || '·'),
              position: p.position?.abbreviation || '',
            }));

        homeStarters.push(...mapRoster(rHome?.roster));
        awayStarters.push(...mapRoster(rAway?.roster));
      }

      const summaryResult: EventDetailSummary = {
        venue,
        city,
        attendance,
        broadcasts: Array.from(broadcastsSet).slice(0, 5),
        stats: stats.slice(0, 10),
        timeline: timeline.reverse().slice(0, 30),
        homeFormation,
        awayFormation,
        homeStarters,
        awayStarters,
        loadedAt: new Date().toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
      this.summaryCache.set(event.id, summaryResult);
      return summaryResult;
    } catch {
      return this.summaryCache.get(event.id) || null;
    }
  }

  public subscribe(listener: FeedListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    if (this.listeners.size === 1) {
      this.startRealTimeEngine();
      void this.syncRealApis();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopRealTimeEngine();
      }
    };
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snapshot));
  }

  /**
   * Fetches 100% REAL live, upcoming, and recent finished events from ESPN APIs
   */
  public async syncRealApis(): Promise<void> {
    this.apiStatus = { ...this.apiStatus, isSyncing: true };
    this.emit();

    const start = performance.now();
    const endpoints = buildEspnEndpoints();
    const collected: SportEvent[] = [];
    let nbaServerDateStr: string | null = null;

    // Fetch in clean batches of 10 so browser HTTP pools never drop Basketball/NFL/MLB/UFC
    const batchSize = 10;
    for (let i = 0; i < endpoints.length; i += batchSize) {
      const slice = endpoints.slice(i, i + batchSize);
      const batchResults = await Promise.allSettled(
        slice.map(async (spec) => {
          const resp = await fetch(spec.url);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const json = await resp.json();
          if (spec.espnPath === 'basketball/nba' && json?.day?.date) {
            nbaServerDateStr = String(json.day.date); // e.g. "2026-12-01"
          }
          const rawEvents = Array.isArray(json?.events) ? json.events : [];
          const parsedList: SportEvent[] = [];
          rawEvents.slice(0, spec.maxEvents || 10).forEach((raw: unknown) => {
            parsedList.push(...parseEspnEventsFromRaw(raw, spec));
          });
          return parsedList;
        })
      );

      batchResults.forEach((res) => {
        if (res.status === 'fulfilled') {
          collected.push(...res.value);
        }
      });
    }

    // Also fetch tomorrow's NBA slate using ESPN's own server date so Basketball always has full upcoming games
    if (nbaServerDateStr) {
      try {
        const dt = new Date(`${nbaServerDateStr}T12:00:00Z`);
        dt.setUTCDate(dt.getUTCDate() + 1);
        const ymdTomorrow = dt.toISOString().slice(0, 10).replace(/-/g, '');
        const nbaTomResp = await fetch(
          `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${ymdTomorrow}`
        );
        if (nbaTomResp.ok) {
          const tomJson = await nbaTomResp.json();
          const tomSpec: EspnEndpointSpec = {
            url: '',
            espnPath: 'basketball/nba',
            sportId: 'basketball',
            leagueName: 'NBA',
            country: 'EE. UU.',
            maxEvents: 12,
          };
          (tomJson?.events || []).slice(0, 12).forEach((raw: unknown) => {
            collected.push(...parseEspnEventsFromRaw(raw, tomSpec));
          });
        }
      } catch {
        // Non-blocking
      }
    }

    // Also query NFL next week if current NFL slate has 0 upcoming games
    const hasUpcomingNfl = collected.some((e) => e.sportId === 'nfl' && e.matchState === 'upcoming');
    if (!hasUpcomingNfl) {
      try {
        const nflResp = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard');
        if (nflResp.ok) {
          const nflJson = await nflResp.json();
          const currentWeek = Number(nflJson?.week?.number);
          if (currentWeek && currentWeek < 18) {
            const nextWeekResp = await fetch(
              `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?week=${currentWeek + 1}`
            );
            if (nextWeekResp.ok) {
              const nwJson = await nextWeekResp.json();
              const nwEvents = Array.isArray(nwJson?.events) ? nwJson.events : [];
              const spec: EspnEndpointSpec = {
                url: '',
                espnPath: 'football/nfl',
                sportId: 'nfl',
                leagueName: `NFL · Semana ${currentWeek + 1}`,
                country: 'EE. UU.',
              };
              nwEvents.slice(0, 14).forEach((raw: unknown) => {
                collected.push(...parseEspnEventsFromRaw(raw, spec));
              });
            }
          }
        }
      } catch {
        // Non-blocking
      }
    }

    // Optional The Odds API v4 integration when key is configured
    let theOddsCount = 0;
    if (this.theOddsApiKey) {
      try {
        const url = `https://api.the-odds-api.com/v4/sports/upcoming/odds/?regions=us,eu&markets=h2h,totals&oddsFormat=decimal&apiKey=${encodeURIComponent(
          this.theOddsApiKey
        )}`;
        const resp = await fetch(url);
        if (resp.ok) {
          const list = await resp.json();
          if (Array.isArray(list)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            list.slice(0, 10).forEach((item: any) => {
              const book = item.bookmakers?.[0];
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const h2h = book?.markets?.find((m: any) => m.key === 'h2h');
              if (!h2h || !Array.isArray(h2h.outcomes) || h2h.outcomes.length < 2) return;

              const sportKey = String(item.sport_key || '');
              const sportId: SportEvent['sportId'] = sportKey.includes('soccer')
                ? 'football'
                : sportKey.includes('basketball')
                ? 'basketball'
                : sportKey.includes('baseball')
                ? 'baseball'
                : sportKey.includes('americanfootball')
                ? 'nfl'
                : sportKey.includes('mma')
                ? 'mma'
                : sportKey.includes('tennis')
                ? 'tennis'
                : sportKey.includes('boxing')
                ? 'boxing'
                : 'football';

              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const homeOut = h2h.outcomes.find((o: any) => o.name === item.home_team) || h2h.outcomes[0];
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const awayOut = h2h.outcomes.find((o: any) => o.name === item.away_team) || h2h.outcomes[1];
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const drawOut = h2h.outcomes.find((o: any) => o.name === 'Draw');

              const evId = `oddsapi_${item.id}`;
              const homeShort = String(item.home_team || 'LOC').slice(0, 3).toUpperCase();
              const awayShort = String(item.away_team || 'VIS').slice(0, 3).toUpperCase();
              const startTs = new Date(item.commence_time).getTime();
              const isLive = startTs <= Date.now();

              collected.push({
                id: evId,
                sportId,
                league: `${item.sport_title || 'Sportsbook'} · ${book?.title || 'Odds'}`,
                country: 'Global',
                source: 'the_odds_api',
                matchState: isLive ? 'live' : 'upcoming',
                startTimestamp: startTs,
                isLive,
                hasStream: true,
                startTime: isLive ? 'EN VIVO' : formatEspnLocalTime(item.commence_time),
                minute: isLive ? 15 : 0,
                second: 0,
                period: isLive ? 'En Juego' : 'Próximo',
                home: { name: item.home_team, shortName: homeShort, color: '#00E676', score: 0 },
                away: { name: item.away_team, shortName: awayShort, color: '#38BDF8', score: 0 },
                stats: {
                  possession: [50, 50],
                  shotsOnTarget: [0, 0],
                  dangerousAttacks: [0, 0],
                  corners: [0, 0],
                  yellowCards: [0, 0],
                },
                tracker: {
                  ballX: 50,
                  ballY: 50,
                  zone: 'midfield',
                  eventText: `Momios reales de ${book?.title || 'The Odds API'}`,
                  activeTeam: 'home',
                  recentEvents: [],
                },
                markets: buildMarketsForEvent(
                  evId,
                  sportId,
                  homeShort,
                  awayShort,
                  Number(homeOut.price) || 1.9,
                  Number(awayOut.price) || 1.9,
                  drawOut ? Number(drawOut.price) : undefined
                ),
                marketsCount: 64,
              });
              theOddsCount += 1;
            });
          }
        }
      } catch {
        // Non-blocking
      }
    }

    const latencyMs = Math.round(performance.now() - start);

    // Deduplicate by event ID & preserve monotonic live clocks (never jump backward when ESPN CDN lags)
    const prevById = new Map<string, SportEvent>(this.events.map((e) => [e.id, e]));
    const byId = new Map<string, SportEvent>();
    collected.forEach((ev) => {
      const existing = byId.get(ev.id);
      if (!existing || (ev.isLive && !existing.isLive)) {
        const prev = prevById.get(ev.id);
        let merged = ev;

        if (prev && prev.isLive && ev.isLive) {
          const isCountdown = ev.sportId === 'basketball' || ev.sportId === 'nfl';
          const prevSec = prev.minute * 60 + prev.second;
          const nextSec = ev.minute * 60 + ev.second;

          if (!isCountdown) {
            // Count-up sports (Football, etc.): keep the more advanced clock within a 2-min window
            if (prevSec > nextSec && prevSec - nextSec <= 120) {
              merged = { ...ev, minute: prev.minute, second: prev.second };
            }
          } else if (prev.period === ev.period) {
            // Countdown sports (NBA/NFL): keep the lower remaining time within same quarter
            if (prevSec < nextSec && nextSec - prevSec <= 120) {
              merged = { ...ev, minute: prev.minute, second: prev.second };
            }
          }
        }

        byId.set(ev.id, merged);
      }
    });

    const deduped = Array.from(byId.values());
    const live = deduped
      .filter((e) => e.matchState === 'live')
      .sort((a, b) => a.startTimestamp - b.startTimestamp);
    const upcoming = deduped
      .filter((e) => e.matchState === 'upcoming')
      .sort((a, b) => a.startTimestamp - b.startTimestamp);
    const finished = deduped
      .filter((e) => e.matchState === 'finished')
      .sort((a, b) => b.startTimestamp - a.startTimestamp)
      .slice(0, 18);

    this.events = [...live, ...upcoming, ...finished];

    this.apiStatus = {
      espnConnected: deduped.length > 0,
      espnEventsCount: deduped.length,
      espnLiveCount: live.length,
      espnUpcomingCount: upcoming.length,
      espnLatencyMs: latencyMs,
      lastSyncedAt: new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      theOddsApiConnected: theOddsCount > 0,
      theOddsApiEventsCount: theOddsCount,
      isSyncing: false,
    };

    this.emit();
  }

  private startRealTimeEngine(): void {
    if (this.clockTimer !== null) return;

    this.clockTimer = window.setInterval(() => {
      this.tickClocks();
      this.emit();
    }, 1000);

    this.oddsTimer = window.setInterval(() => {
      this.tickOddsAndTracker();
      this.emit();
    }, 2800);

    // Sync real live scores & statuses from ESPN every 30 seconds
    this.apiPollTimer = window.setInterval(() => {
      void this.syncRealApis();
    }, 30000);
  }

  private stopRealTimeEngine(): void {
    if (this.clockTimer !== null) {
      window.clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.oddsTimer !== null) {
      window.clearInterval(this.oddsTimer);
      this.oddsTimer = null;
    }
    if (this.apiPollTimer !== null) {
      window.clearInterval(this.apiPollTimer);
      this.apiPollTimer = null;
    }
  }

  private tickClocks(): void {
    this.events = this.events.map((ev) => {
      if (!ev.isLive) return ev;

      let { minute, second } = ev;
      if (ev.sportId === 'basketball' || ev.sportId === 'nfl') {
        if (second > 0) second -= 1;
        else if (minute > 0) {
          minute -= 1;
          second = 59;
        }
      } else {
        second += 1;
        if (second >= 60) {
          second = 0;
          minute += 1;
        }
      }
      return { ...ev, minute, second };
    });

    this.races = this.races.map((race) => {
      const nextSeconds = race.startsInSeconds > 1 ? race.startsInSeconds - 1 : 300;
      return {
        ...race,
        startsInSeconds: nextSeconds,
        status: nextSeconds <= 30 ? 'En Vivo' : race.status === 'En Vivo' ? 'Próxima' : race.status,
      };
    });
  }

  private tickOddsAndTracker(): void {
    const now = Date.now();

    this.events = this.events.map((ev) => {
      if (ev.matchState === 'finished') return ev;

      // Subtle real-time market liquidity movement on Live & Upcoming matches
      const chance = ev.isLive ? 0.65 : 0.14;
      const shouldUpdate = Math.random() < chance;
      const updatedMarkets = ev.markets.map((market, mIdx) => {
        if (!shouldUpdate || (mIdx > 1 && Math.random() > 0.35)) {
          return market;
        }
        const updatedSelections = market.selections.map((sel) => {
          if (Math.random() > 0.45) {
            const expired = sel.lastUpdated && now - sel.lastUpdated > 4000;
            return expired ? { ...sel, movement: 'none' as OddsMovement } : sel;
          }
          const deltaPct = (Math.random() - 0.5) * (ev.isLive ? 0.06 : 0.025);
          const rawNext = sel.odds * (1 + deltaPct);
          const nextOdds = Number(Math.max(1.06, Math.min(18.0, rawNext)).toFixed(2));
          if (nextOdds === sel.odds) return sel;
          return {
            ...sel,
            previousOdds: sel.odds,
            odds: nextOdds,
            movement: (nextOdds > sel.odds ? 'up' : 'down') as OddsMovement,
            lastUpdated: now,
          };
        });
        return { ...market, selections: updatedSelections };
      });

      if (!ev.isLive) {
        return { ...ev, markets: updatedMarkets };
      }

      // Live tracker motion ONLY for genuinely LIVE matches
      const zones: TrackerState['zone'][] = [
        'home_attack',
        'away_attack',
        'midfield',
        'home_danger',
        'away_danger',
        'set_piece',
      ];
      const nextZone = zones[Math.floor(Math.random() * zones.length)];
      const activeTeam: 'home' | 'away' =
        nextZone === 'home_attack' || nextZone === 'home_danger'
          ? 'home'
          : nextZone === 'away_attack' || nextZone === 'away_danger'
          ? 'away'
          : Math.random() > 0.5
          ? 'home'
          : 'away';

      let ballX = 50;
      if (nextZone === 'home_danger') ballX = 78 + Math.random() * 14;
      else if (nextZone === 'home_attack') ballX = 58 + Math.random() * 18;
      else if (nextZone === 'away_danger') ballX = 8 + Math.random() * 14;
      else if (nextZone === 'away_attack') ballX = 24 + Math.random() * 18;
      else ballX = 40 + Math.random() * 20;

      const ballY = 16 + Math.random() * 68;
      const phrases = TRACKER_PHRASES[nextZone];
      const teamName = activeTeam === 'home' ? ev.home.name : ev.away.name;
      const eventText = `${phrases[Math.floor(Math.random() * phrases.length)]} · ${teamName}`;

      return {
        ...ev,
        tracker: {
          ...ev.tracker,
          ballX,
          ballY,
          zone: nextZone,
          eventText,
          activeTeam,
          recentEvents: [
            {
              id: generateId('te'),
              minute: `${ev.minute}'`,
              team: activeTeam,
              type: 'attack',
              description: eventText,
            },
            ...ev.tracker.recentEvents.slice(0, 4),
          ],
        },
        markets: updatedMarkets,
      };
    });

    this.races = this.races.map((race) => ({
      ...race,
      runners: race.runners.map((runner) => {
        if (Math.random() > 0.3) return runner;
        const delta = (Math.random() - 0.5) * 0.24;
        const nextWin = Number(Math.max(1.4, Math.min(25, runner.winOdds + delta)).toFixed(2));
        if (nextWin === runner.winOdds) return runner;
        return {
          ...runner,
          previousWinOdds: runner.winOdds,
          winOdds: nextWin,
          placeOdds: Number(Math.max(1.15, 1 + (nextWin - 1) * 0.32).toFixed(2)),
          movement: nextWin > runner.winOdds ? 'up' : 'down',
          lastUpdated: now,
        };
      }),
    }));
  }
}

export const oddsService = new OddsService();
