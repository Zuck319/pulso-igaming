import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Flame,
  PlayCircle,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { SPORT_CATEGORIES } from '../../data/sportsData';
import { useApp } from '../../context/AppContext';
import { cn, formatClock } from '../../utils/formatters';
import { EventDetailView } from './EventDetailView';
import { HorseRacingSection } from './HorseRacingSection';
import { LiveStandingsView } from './LiveStandingsView';
import { MatchCard } from './MatchCard';
import { OddsButton } from './OddsButton';
import { TeamBadge } from './TeamBadge';

type FeedTab = 'all' | 'live' | 'upcoming' | 'finished' | 'standings';

export const SportsHub: React.FC = () => {
  const {
    events,
    selectedSport,
    setSelectedSport,
    selectedEventId,
    setSelectedEventId,
    toggleSelection,
    apiStatus,
    syncAllApis,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [feedTab, setFeedTab] = useState<FeedTab>('all');
  const [selectedLeague, setSelectedLeague] = useState<string>('all');

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  // Filter by selected sport first to compute available leagues
  const bySport = useMemo(() => {
    if (selectedSport === 'horses') return [];
    return events.filter((ev) => selectedSport === 'all' || ev.sportId === selectedSport);
  }, [events, selectedSport]);

  const availableLeagues = useMemo(() => {
    const map = new Map<string, number>();
    bySport
      .filter((e) => e.matchState === 'live' || e.matchState === 'upcoming')
      .forEach((ev) => {
        map.set(ev.league, (map.get(ev.league) || 0) + 1);
      });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [bySport]);

  // Reset league filter when changing sport if no longer present
  const effectiveLeague =
    selectedLeague === 'all' || availableLeagues.some(([name]) => name === selectedLeague)
      ? selectedLeague
      : 'all';

  // Filter by selected league & search query
  const sportFiltered = useMemo(() => {
    return bySport.filter((ev) => {
      if (effectiveLeague !== 'all' && ev.league !== effectiveLeague) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          ev.home.name.toLowerCase().includes(q) ||
          ev.away.name.toLowerCase().includes(q) ||
          ev.league.toLowerCase().includes(q) ||
          ev.country.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bySport, effectiveLeague, searchQuery]);

  const liveEvents = useMemo(
    () => sportFiltered.filter((e) => e.matchState === 'live'),
    [sportFiltered]
  );
  const upcomingEvents = useMemo(
    () => sportFiltered.filter((e) => e.matchState === 'upcoming'),
    [sportFiltered]
  );
  const finishedEvents = useMemo(
    () => sportFiltered.filter((e) => e.matchState === 'finished'),
    [sportFiltered]
  );

  // Spotlight: prefer a genuinely LIVE event; otherwise highlight the soonest real UPCOMING event
  const spotlightEvent = useMemo(
    () => liveEvents[0] || upcomingEvents[0] || null,
    [liveEvents, upcomingEvents]
  );

  if (activeEvent) {
    return (
      <EventDetailView
        event={activeEvent}
        onBack={() => setSelectedEventId(null)}
      />
    );
  }

  const currentSportLabel =
    effectiveLeague !== 'all'
      ? effectiveLeague
      : SPORT_CATEGORIES.find((s) => s.id === selectedSport)?.label || 'Todos los Deportes';

  return (
    <div className="space-y-4">
      {/* Horizontal Sport Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SPORT_CATEGORIES.map((sport) => {
          const active = selectedSport === sport.id;
          return (
            <button
              key={sport.id}
              type="button"
              onClick={() => {
                setSelectedSport(sport.id);
                setSelectedLeague('all');
              }}
              className={cn(
                'shrink-0 flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all cursor-pointer',
                active
                  ? 'bg-[#00E676] text-[#08120C] border-[#00E676] shadow-[0_0_16px_rgba(0,230,118,0.25)]'
                  : 'bg-[#181B20] text-[#9BA3B4] border-[#252A35] hover:text-white hover:border-[#363E4F]'
              )}
            >
              <span>{sport.emoji}</span>
              <span>{sport.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Leagues & Cups Filter Bar (DFB-Pokal, Saudi Pro League, Copa del Rey, Liga MX, etc.) */}
      {selectedSport !== 'horses' && availableLeagues.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedLeague('all')}
            className={cn(
              'shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer',
              effectiveLeague === 'all'
                ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300]'
                : 'border-[#232833] bg-[#14171D] text-[#8C95A6] hover:text-white'
            )}
          >
            Todas las Ligas ({availableLeagues.reduce((acc, [, c]) => acc + c, 0)})
          </button>
          {availableLeagues.map(([leagueName, count]) => {
            const active = effectiveLeague === leagueName;
            return (
              <button
                key={leagueName}
                type="button"
                onClick={() => setSelectedLeague(leagueName)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                  active
                    ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                    : 'border-[#232833] bg-[#14171D] text-[#9BA3B4] hover:text-white hover:border-[#343C4C]'
                )}
              >
                <span>{leagueName}</span>
                <span className="rounded bg-black/30 px-1 py-0.2 font-mono text-[10px]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Spotlight Hero Banner (Real Live or Soonest Real Upcoming Match) */}
      {spotlightEvent && selectedSport !== 'horses' && !searchQuery && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-[#263230] bg-gradient-to-br from-[#13261E] via-[#171B21] to-[#13161C] p-5 sm:p-6"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#00E676]/15 blur-3xl" />

          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {spotlightEvent.isLive ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D5E]/20 border border-[#FF4D5E]/35 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FF4D5E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot" />
                    EN VIVO AHORA MISMO
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00E676]/15 border border-[#00E676]/35 px-2.5 py-0.5 text-[11px] font-extrabold text-[#00E676]">
                    <CalendarClock className="h-3 w-3" />
                    PRÓXIMO PARTIDO DESTACADO
                  </span>
                )}
                <span className="text-xs font-semibold text-[#9BA3B4]">{spotlightEvent.league}</span>
                <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
                  {spotlightEvent.isLive
                    ? `${spotlightEvent.period} · ${formatClock(
                        spotlightEvent.minute,
                        spotlightEvent.second,
                        spotlightEvent.sportId
                      )}`
                    : spotlightEvent.startTime}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={spotlightEvent.home} size="md" />
                  <span className="font-display text-base sm:text-2xl font-extrabold text-white">
                    {spotlightEvent.home.name}
                  </span>
                </div>

                {spotlightEvent.isLive ? (
                  <div className="rounded-xl bg-[#0F1115]/90 border border-[#28313D] px-3.5 py-1.5 font-mono text-xl sm:text-2xl font-black text-white tabular-nums">
                    {spotlightEvent.home.score} - {spotlightEvent.away.score}
                  </div>
                ) : (
                  <span className="rounded-xl bg-[#0F1115]/80 border border-[#28313D] px-3 py-1 font-mono text-xs font-extrabold text-[#9BA3B4]">
                    VS
                  </span>
                )}

                <div className="flex items-center gap-2.5">
                  <TeamBadge team={spotlightEvent.away} size="md" />
                  <span className="font-display text-base sm:text-2xl font-extrabold text-white">
                    {spotlightEvent.away.name}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedEventId(spotlightEvent.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00E676] px-4 py-2 text-xs font-extrabold text-[#08120C] shadow-[0_0_20px_rgba(0,230,118,0.3)] hover:bg-[#22F08B] transition-colors cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4" />
                  {spotlightEvent.isLive ? 'Ver En Vivo & Cancha 2D' : 'Ver Todos los Mercados'}
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#9BA3B4]">
                  <Sparkles className="h-3.5 w-3.5 text-[#FFB300]" />
                  Datos Oficiales ESPN · +{spotlightEvent.marketsCount} mercados
                </span>
              </div>
            </div>

            {/* Instant Main Market Quick Bet Panel */}
            <div className="xl:w-[320px] shrink-0 rounded-2xl border border-[#27313E] bg-[#0F1115]/80 backdrop-blur-md p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#9BA3B4] mb-2">
                <span>{spotlightEvent.markets[0]?.name}</span>
                <span className="text-[#00E676] flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" /> Cuotas Abiertas
                </span>
              </div>
              <div
                className={cn(
                  'grid gap-2',
                  spotlightEvent.markets[0]?.selections.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                )}
              >
                {spotlightEvent.markets[0]?.selections.map((sel) => (
                  <OddsButton
                    key={sel.id}
                    selectionId={sel.id}
                    label={sel.shortLabel || sel.label}
                    odds={sel.odds}
                    movement={sel.movement}
                    lastUpdated={sel.lastUpdated}
                    compact
                    onClick={() =>
                      toggleSelection({
                        id: sel.id,
                        eventId: spotlightEvent.id,
                        sportId: spotlightEvent.sportId,
                        eventName: `${spotlightEvent.home.name} vs ${spotlightEvent.away.name}`,
                        league: spotlightEvent.league,
                        marketName: spotlightEvent.markets[0].name,
                        selectionLabel: sel.label,
                        odds: sel.odds,
                        initialOdds: sel.odds,
                        isLive: spotlightEvent.isLive,
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Horse Racing Dedicated View */}
      {selectedSport === 'horses' ? (
        <HorseRacingSection />
      ) : (
        <>
          {/* Filter Tabs (Todos / En Vivo / Próximos / Finalizados) + Search + Manual Sync */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
              <button
                type="button"
                onClick={() => setFeedTab('all')}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
                  feedTab === 'all'
                    ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                    : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
                )}
              >
                <Flame className="h-3.5 w-3.5" />
                En Vivo y Próximos ({liveEvents.length + upcomingEvents.length})
              </button>

              <button
                type="button"
                onClick={() => setFeedTab('live')}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
                  feedTab === 'live'
                    ? 'border-[#FF4D5E] bg-[#FF4D5E]/15 text-[#FF4D5E]'
                    : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot" />
                En Vivo ({liveEvents.length})
              </button>

              <button
                type="button"
                onClick={() => setFeedTab('upcoming')}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
                  feedTab === 'upcoming'
                    ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                    : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
                )}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Próximos ({upcomingEvents.length})
              </button>

              <button
                type="button"
                onClick={() => setFeedTab('finished')}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
                  feedTab === 'finished'
                    ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300]'
                    : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finalizados ({finishedEvents.length})
              </button>

              <button
                type="button"
                onClick={() => setFeedTab('standings')}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
                  feedTab === 'standings'
                    ? 'border-[#00E676] bg-[#00E676] text-[#08120C]'
                    : 'border-[#252A35] bg-[#181B20] text-[#00E676] hover:border-[#00E676]/50'
                )}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Tablas En Vivo
              </button>
            </div>

            <div className="flex items-center gap-2">
              {feedTab !== 'standings' && (
                <div className="relative flex-1 sm:w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6E7687]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar equipo o liga..."
                    className="w-full rounded-xl border border-[#252A35] bg-[#181B20] pl-8 pr-3 py-2 text-xs text-white placeholder-[#6E7687] focus:border-[#00E676] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={apiStatus.isSyncing}
                onClick={() => void syncAllApis()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-[#00E676] hover:border-[#00E676]/40 transition-colors cursor-pointer"
                title="Actualizar marcadores reales ESPN"
              >
                <RefreshCw className={cn('h-4 w-4', apiStatus.isSyncing && 'animate-spin text-[#00E676]')} />
              </button>
            </div>
          </div>

          {feedTab === 'standings' ? (
            <LiveStandingsView
              defaultEspnPath={
                selectedSport === 'basketball'
                  ? 'basketball/nba'
                  : selectedSport === 'nfl'
                  ? 'football/nfl'
                  : selectedSport === 'baseball'
                  ? 'baseball/mlb'
                  : spotlightEvent?.espnPath || 'soccer/mex.1'
              }
            />
          ) : apiStatus.isSyncing && events.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl border border-[#242934] bg-[#181B20] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {/* SECTION 1: GENUINELY LIVE RIGHT NOW */}
              {(feedTab === 'all' || feedTab === 'live') && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF4D5E] live-dot" />
                      En Vivo Ahora Mismo
                      <span className="rounded-lg bg-[#FF4D5E]/15 border border-[#FF4D5E]/30 px-2 py-0.5 font-mono text-xs font-bold text-[#FF4D5E]">
                        {liveEvents.length}
                      </span>
                    </h2>
                    <span className="text-[11px] text-[#7D8597] hidden sm:inline">
                      Actualización automática cada 30s · ESPN Oficial
                    </span>
                  </div>

                  {liveEvents.length === 0 ? (
                    <div className="rounded-2xl border border-[#242934] bg-[#15181F] px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E232D] text-[#7D8597]">
                          <Radio className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-white">
                            No hay partidos jugándose en este instante en {currentSportLabel}
                          </p>
                          <p className="text-[11px] text-[#8C95A6]">
                            Solo mostramos eventos 100% reales en curso. En cuanto inicie un partido aparecerá aquí automáticamente.
                          </p>
                        </div>
                      </div>
                      {upcomingEvents.length > 0 && feedTab === 'live' && (
                        <button
                          type="button"
                          onClick={() => setFeedTab('upcoming')}
                          className="shrink-0 rounded-xl bg-[#00E676] px-3.5 py-2 text-xs font-extrabold text-[#08120C] cursor-pointer"
                        >
                          Ver {upcomingEvents.length} Próximos
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {liveEvents.map((event) => (
                        <MatchCard
                          key={event.id}
                          event={event}
                          onOpenDetail={(id) => setSelectedEventId(id)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* SECTION 2: REAL UPCOMING SCHEDULED MATCHES */}
              {(feedTab === 'all' || feedTab === 'upcoming') && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                      <CalendarClock className="h-5 w-5 text-[#00E676]" />
                      Próximos Partidos · {currentSportLabel}
                      <span className="rounded-lg bg-[#181B20] border border-[#252A35] px-2 py-0.5 font-mono text-xs font-bold text-[#00E676]">
                        {upcomingEvents.length}
                      </span>
                    </h2>
                    <span className="text-[11px] text-[#7D8597] hidden sm:inline">
                      Ordenados por horario local (MX)
                    </span>
                  </div>

                  {upcomingEvents.length === 0 ? (
                    <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-8 text-center">
                      <p className="text-sm font-bold text-white">
                        Sin próximos partidos programados en esta categoría
                      </p>
                      <p className="mt-1 text-xs text-[#7D8597]">
                        Prueba seleccionando &quot;Todos&quot; para ver toda la cartelera oficial de Liga MX, Europa, NBA, NFL y MLB.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {upcomingEvents.map((event) => (
                        <MatchCard
                          key={event.id}
                          event={event}
                          onOpenDetail={(id) => setSelectedEventId(id)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* SECTION 3: RECENT FINISHED MATCHES */}
              {feedTab === 'finished' && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-[#FFB300]" />
                      Resultados Finalizados Recientes
                      <span className="rounded-lg bg-[#181B20] border border-[#252A35] px-2 py-0.5 font-mono text-xs font-bold text-[#FFB300]">
                        {finishedEvents.length}
                      </span>
                    </h2>
                  </div>

                  {finishedEvents.length === 0 ? (
                    <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-8 text-center text-xs text-[#8C95A6]">
                      No hay resultados finalizados recientes en esta categoría.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {finishedEvents.map((event) => (
                        <MatchCard
                          key={event.id}
                          event={event}
                          onOpenDetail={(id) => setSelectedEventId(id)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
