import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, Trophy } from 'lucide-react';
import { SPORT_CATEGORIES } from '../../data/sportsData';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/formatters';
import { EventDetailView } from './EventDetailView';
import { HorseRacingSection } from './HorseRacingSection';
import { LiveStandingsView } from './LiveStandingsView';
import { MatchCard } from './MatchCard';

type FeedTab = 'all' | 'live' | 'upcoming' | 'finished' | 'standings';

export const SportsHub: React.FC = () => {
  const {
    events,
    selectedSport,
    setSelectedSport,
    selectedEventId,
    setSelectedEventId,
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

  const effectiveLeague =
    selectedLeague === 'all' || availableLeagues.some(([name]) => name === selectedLeague)
      ? selectedLeague
      : 'all';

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

  const feedTabs: { id: FeedTab; label: string; count?: number }[] = [
    { id: 'all', label: 'Todos', count: liveEvents.length + upcomingEvents.length },
    { id: 'live', label: 'En Vivo', count: liveEvents.length },
    { id: 'upcoming', label: 'Próximos', count: upcomingEvents.length },
    { id: 'finished', label: 'Resultados', count: finishedEvents.length },
    { id: 'standings', label: 'Tablas' },
  ];

  return (
    <div className="space-y-6">
      {/* Stadium Sportsbook Header */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-400/25 bg-gradient-to-br from-[#0C1838] via-[#170D2E] to-[#280A18] p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.5)]">
        <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 border-t-2 border-l-2 border-blue-400/50 rounded-tl-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 h-4 w-4 border-t-2 border-r-2 border-rose-400/50 rounded-tr-sm" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.26)_0%,rgba(225,29,72,0.16)_55%,transparent_75%)] blur-2xl"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#34D399] mb-2">
              <Trophy className="h-3 w-3" />
              PULSO ARENA EN VIVO
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {currentSportLabel}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#9CA3AF]">
              <span className="text-[#10B981] font-semibold">{liveEvents.length} en vivo</span> · {upcomingEvents.length} próximos
            </p>
          </div>

          <div className="flex items-center gap-2">
            {feedTab !== 'standings' && selectedSport !== 'horses' && (
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar equipo o liga..."
                  className="w-full rounded-xl border border-white/[0.09] bg-[#0B0D13]/90 pl-9 pr-3.5 py-2.5 text-xs text-white placeholder-[#6B7280] focus:border-[#10B981]/50 focus:outline-none transition-colors"
                />
              </div>
            )}

            <button
              type="button"
              disabled={apiStatus.isSyncing}
              onClick={() => void syncAllApis()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-[#0B0D13]/90 text-[#9CA3AF] hover:text-white hover:border-[#10B981]/40 transition-colors cursor-pointer"
              title="Actualizar marcadores"
            >
              <RefreshCw className={cn('h-4 w-4', apiStatus.isSyncing && 'animate-spin text-[#10B981]')} />
            </button>
          </div>
        </div>
      </div>

      {/* Minimalist Sport Selector (Text-only, clean) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.06] pb-3">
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
                'shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-white text-[#0A0C10] font-semibold'
                  : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04]'
              )}
            >
              {sport.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Subtle League Filter (only when multiple leagues exist) */}
      {selectedSport !== 'horses' && availableLeagues.length > 1 && feedTab !== 'standings' && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedLeague('all')}
            className={cn(
              'shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
              effectiveLeague === 'all'
                ? 'border-white/[0.2] bg-white/[0.08] text-white'
                : 'border-white/[0.05] text-[#6B7280] hover:text-white'
            )}
          >
            Todas las ligas
          </button>
          {availableLeagues.slice(0, 14).map(([leagueName, count]) => {
            const active = effectiveLeague === leagueName;
            return (
              <button
                key={leagueName}
                type="button"
                onClick={() => setSelectedLeague(leagueName)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-white/[0.2] bg-white/[0.08] text-white'
                    : 'border-white/[0.05] text-[#6B7280] hover:text-white'
                )}
              >
                <span>{leagueName}</span>
                <span className="font-mono text-[10px] opacity-60">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Horse Racing or Standard Feed */}
      {selectedSport === 'horses' ? (
        <HorseRacingSection />
      ) : (
        <>
          {/* Calm Segmented Feed Tabs */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.06] bg-[#11141A] p-1 overflow-x-auto max-w-full no-scrollbar">
            {feedTabs.map((t) => {
              const active = feedTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedTab(t.id)}
                  className={cn(
                    'shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-white/[0.09] text-white font-semibold'
                      : 'text-[#6B7280] hover:text-white'
                  )}
                >
                  {t.id === 'live' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] live-dot" />
                  )}
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span className="font-mono text-[10px] opacity-65">{t.count}</span>
                  )}
                </button>
              );
            })}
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
                  className="h-24 rounded-xl border border-white/[0.05] bg-[#11141A] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-8">
              {/* LIVE MATCHES */}
              {(feedTab === 'all' || feedTab === 'live') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] live-dot" />
                      En Vivo ({liveEvents.length})
                    </h2>
                  </div>

                  {liveEvents.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.05] bg-[#11141A] px-5 py-6 text-center">
                      <p className="text-sm font-medium text-[#D1D5DB]">
                        No hay partidos en curso en {currentSportLabel}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        Los partidos aparecen aquí automáticamente al comenzar.
                      </p>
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

              {/* UPCOMING MATCHES */}
              {(feedTab === 'all' || feedTab === 'upcoming') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
                      Próximos ({upcomingEvents.length})
                    </h2>
                    <span className="text-[11px] text-[#6B7280]">Hora local</span>
                  </div>

                  {upcomingEvents.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.05] bg-[#11141A] px-5 py-8 text-center">
                      <p className="text-sm font-medium text-[#D1D5DB]">
                        Sin partidos programados en esta selección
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

              {/* FINISHED MATCHES */}
              {feedTab === 'finished' && (
                <section className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
                    Resultados Recientes ({finishedEvents.length})
                  </h2>

                  {finishedEvents.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.05] bg-[#11141A] px-5 py-8 text-center text-xs text-[#6B7280]">
                      Sin resultados recientes en esta categoría.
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
