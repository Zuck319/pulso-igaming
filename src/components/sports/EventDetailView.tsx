import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  ChevronDown,
  ListOrdered,
  MapPin,
  Radar,
  RefreshCw,
  Search,
  Sparkles,
  Tv,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { oddsService } from '../../services/oddsService';
import type { EventDetailSummary, MarketCategory, SportEvent } from '../../types';
import { cn, formatClock } from '../../utils/formatters';
import { LiveStandingsView } from './LiveStandingsView';
import { LiveStreamPlayer } from './LiveStreamPlayer';
import { MatchTracker2D } from './MatchTracker2D';
import { OddsButton } from './OddsButton';
import { TeamBadge } from './TeamBadge';

interface EventDetailViewProps {
  event: SportEvent;
  onBack: () => void;
}

const MARKET_TABS: { id: MarketCategory; label: string }[] = [
  { id: 'all', label: 'Todos los Mercados' },
  { id: 'main', label: 'Principales' },
  { id: 'goals_points', label: 'Más/Menos y Anotan' },
  { id: 'handicap', label: 'Hándicap Asiático' },
  { id: 'corners_cards', label: 'Córners y Tarjetas' },
  { id: 'player_props', label: 'Propuestas de Jugadores' },
];

export const EventDetailView: React.FC<EventDetailViewProps> = ({ event, onBack }) => {
  const { toggleSelection } = useApp();
  const [visorTab, setVisorTab] = useState<'tracker' | 'timeline' | 'standings' | 'stream'>('tracker');
  const [marketCategory, setMarketCategory] = useState<MarketCategory>('all');
  const [marketSearch, setMarketSearch] = useState('');
  const [collapsedMarkets, setCollapsedMarkets] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<EventDetailSummary | null>(() =>
    oddsService.getCachedSummary(event.id)
  );
  const [loadingSummary, setLoadingSummary] = useState(false);

  const eventName = `${event.home.name} vs ${event.away.name}`;

  // Fetch REAL ESPN Match Summary (Stats, Minute-by-Minute Play-by-Play, Lineups, Venue, TV)
  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      setLoadingSummary(true);
      const data = await oddsService.fetchEventSummary(event);
      if (active) {
        setSummary(data);
        setLoadingSummary(false);
      }
    };
    void loadSummary();

    if (event.isLive) {
      const interval = window.setInterval(() => {
        void loadSummary();
      }, 10000);
      return () => {
        active = false;
        window.clearInterval(interval);
      };
    }
    return () => {
      active = false;
    };
  }, [event.id, event.espnPath, event.espnEventId, event.isLive]);

  const filteredMarkets = useMemo(() => {
    return event.markets.filter((m) => {
      if (marketCategory !== 'all' && m.category !== marketCategory) return false;
      if (marketSearch.trim()) {
        const q = marketSearch.toLowerCase();
        const inName = m.name.toLowerCase().includes(q);
        const inSel = m.selections.some((s) => s.label.toLowerCase().includes(q));
        return inName || inSel;
      }
      return true;
    });
  }, [event.markets, marketCategory, marketSearch]);

  const toggleCollapse = (id: string) => {
    setCollapsedMarkets((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Top Bar: Back + Scoreboard Summary */}
      <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-[#282E3A] bg-[#13161C] px-3 py-1.5 text-xs font-bold text-[#CBD3E1] hover:text-white hover:border-[#3A4354] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Eventos
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#9BA3B4]">{event.league}</span>
            {summary?.venue && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#13161C] border border-[#252B36] px-2 py-0.5 text-[11px] text-[#9BA3B4]">
                <MapPin className="h-3 w-3 text-[#00E676]" />
                {summary.venue}
                {summary.city ? `, ${summary.city}` : ''}
              </span>
            )}
            {summary && summary.broadcasts.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                <Tv className="h-3 w-3" />
                TV: {summary.broadcasts.join(' / ')}
              </span>
            )}
            {event.isLive && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF4D5E]/15 px-2.5 py-1 text-xs font-mono font-bold text-[#FF4D5E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot" />
                {event.period} · {formatClock(event.minute, event.second, event.sportId)}
              </span>
            )}
          </div>
        </div>

        {/* Big Scoreboard */}
        <div className="grid grid-cols-3 items-center gap-2 py-2">
          <div className="flex flex-col sm:flex-row items-center sm:justify-end gap-2.5 text-center sm:text-right">
            <div>
              <h2 className="font-display text-base sm:text-xl font-extrabold text-white">
                {event.home.name}
              </h2>
              {event.home.subScore && (
                <p className="text-[11px] font-mono text-[#7D8597]">{event.home.subScore}</p>
              )}
            </div>
            <TeamBadge team={event.home} size="lg" />
          </div>

          <div className="flex flex-col items-center justify-center">
            {event.matchState === 'upcoming' ? (
              <div className="rounded-2xl border border-[#2A303E] bg-[#0F1115] px-4 sm:px-6 py-2.5 text-center">
                <span className="font-mono text-sm sm:text-base font-black text-[#00E676]">
                  {event.startTime}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3 rounded-2xl border border-[#2A303E] bg-[#0F1115] px-4 sm:px-6 py-2">
                <span className="font-mono text-2xl sm:text-4xl font-black text-white tabular-nums">
                  {event.home.score}
                </span>
                <span className="text-lg font-bold text-[#565E70]">:</span>
                <span className="font-mono text-2xl sm:text-4xl font-black text-white tabular-nums">
                  {event.away.score}
                </span>
              </div>
            )}
            <span className="mt-1.5 text-[10px] font-bold uppercase tracking-widest text-[#00E676]">
              {event.isLive
                ? 'Cuotas En Vivo Activas'
                : event.matchState === 'finished'
                ? 'Marcador Final Oficial'
                : 'Cuotas Pre-Partido Abiertas'}
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center sm:justify-start gap-2.5 text-center sm:text-left">
            <TeamBadge team={event.away} size="lg" />
            <div>
              <h2 className="font-display text-base sm:text-xl font-extrabold text-white">
                {event.away.name}
              </h2>
              {event.away.subScore && (
                <p className="text-[11px] font-mono text-[#7D8597]">{event.away.subScore}</p>
              )}
            </div>
          </div>
        </div>

        {/* Visor Tabs: Cancha Virtual 2D | Minuto a Minuto & Alineaciones | Transmisión HLS */}
        <div className="mt-4 border-t border-[#242934] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div className="inline-flex flex-wrap rounded-xl bg-[#111419] p-1 border border-[#242934] gap-1">
              <button
                type="button"
                onClick={() => setVisorTab('tracker')}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  visorTab === 'tracker' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
                )}
              >
                {visorTab === 'tracker' && (
                  <motion.span
                    layoutId="visorTabIndicator"
                    className="absolute inset-0 rounded-lg bg-[#00E676]"
                  />
                )}
                <Radar className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Cancha 2D & Stats</span>
              </button>

              <button
                type="button"
                onClick={() => setVisorTab('timeline')}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  visorTab === 'timeline' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
                )}
              >
                {visorTab === 'timeline' && (
                  <motion.span
                    layoutId="visorTabIndicator"
                    className="absolute inset-0 rounded-lg bg-[#00E676]"
                  />
                )}
                <ListOrdered className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">
                  Minuto a Minuto {summary?.timeline.length ? `(${summary.timeline.length})` : ''}
                </span>
              </button>

              {event.espnPath && (
                <button
                  type="button"
                  onClick={() => setVisorTab('standings')}
                  className={cn(
                    'relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                    visorTab === 'standings' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
                  )}
                >
                  {visorTab === 'standings' && (
                    <motion.span
                      layoutId="visorTabIndicator"
                      className="absolute inset-0 rounded-lg bg-[#00E676]"
                    />
                  )}
                  <BarChart3 className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">Tabla En Vivo</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setVisorTab('stream')}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                  visorTab === 'stream' ? 'text-[#08120C]' : 'text-[#9BA3B4] hover:text-white'
                )}
              >
                {visorTab === 'stream' && (
                  <motion.span
                    layoutId="visorTabIndicator"
                    className="absolute inset-0 rounded-lg bg-[#00E676]"
                  />
                )}
                <Tv className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Reproductor HLS</span>
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                setLoadingSummary(true);
                const data = await oddsService.fetchEventSummary(event);
                setSummary(data);
                setLoadingSummary(false);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9BA3B4] hover:text-[#00E676] transition-colors cursor-pointer"
            >
              <RefreshCw className={cn('h-3 w-3', loadingSummary && 'animate-spin text-[#00E676]')} />
              {loadingSummary
                ? 'Cargando datos ESPN...'
                : summary
                ? `ESPN Oficial · ${summary.loadedAt}`
                : 'Actualizar resumen'}
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={visorTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {visorTab === 'tracker' && <MatchTracker2D event={event} summary={summary} />}

              {visorTab === 'standings' && event.espnPath && (
                <div className="max-h-[380px] overflow-y-auto pr-1">
                  <LiveStandingsView
                    defaultEspnPath={event.espnPath}
                    highlightTeamNames={[event.home.name, event.away.name, event.home.shortName, event.away.shortName]}
                    compact
                  />
                </div>
              )}

              {visorTab === 'timeline' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Real Play-by-Play Timeline */}
                  <div className="lg:col-span-7 rounded-2xl border border-[#262C38] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                        <ListOrdered className="h-4 w-4 text-[#00E676]" />
                        Minuto a Minuto Oficial (ESPN)
                      </h3>
                      <span className="text-[10px] font-mono text-[#7D8597]">
                        {summary?.timeline.length || 0} eventos registrados
                      </span>
                    </div>

                    {!summary || summary.timeline.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#8C95A6]">
                        {event.matchState === 'upcoming'
                          ? 'El minuto a minuto oficial comenzará automáticamente en cuanto ruede el balón.'
                          : 'No hay jugadas detalladas publicadas para este evento.'}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                        {summary.timeline.map((item) => (
                          <div
                            key={item.id}
                            className={cn(
                              'flex items-start gap-3 rounded-xl border p-2.5 text-xs',
                              item.scoringPlay || item.type === 'goal'
                                ? 'border-[#00E676]/40 bg-[#00E676]/10'
                                : item.type === 'red_card'
                                ? 'border-[#FF4D5E]/40 bg-[#FF4D5E]/10'
                                : item.type === 'yellow_card'
                                ? 'border-[#FFB300]/30 bg-[#FFB300]/8'
                                : item.type === 'throw_in'
                                ? 'border-teal-400/30 bg-teal-400/8'
                                : item.type === 'corner'
                                ? 'border-sky-400/30 bg-sky-400/8'
                                : item.type === 'sub'
                                ? 'border-purple-400/30 bg-purple-400/8'
                                : 'border-[#232833] bg-[#181B20]'
                            )}
                          >
                            <span className="font-mono text-[11px] font-extrabold text-[#00E676] shrink-0 min-w-[46px]">
                              {item.clock}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'leading-snug',
                                  item.scoringPlay || item.type === 'goal'
                                    ? 'font-bold text-white'
                                    : 'text-[#CBD3E1]'
                                )}
                              >
                                {(item.scoringPlay || item.type === 'goal') && '⚽ '}
                                {item.type === 'yellow_card' && '🟨 '}
                                {item.type === 'red_card' && '🟥 '}
                                {item.type === 'throw_in' && '🙌 '}
                                {item.type === 'corner' && '🚩 '}
                                {item.type === 'sub' && '🔄 '}
                                {item.type === 'shot' && '🎯 '}
                                {item.text}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Real Formations & Starting Lineups */}
                  <div className="lg:col-span-5 rounded-2xl border border-[#262C38] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-[#FFB300]" />
                        Alineaciones Oficiales
                      </h3>
                      {(summary?.homeFormation || summary?.awayFormation) && (
                        <span className="font-mono text-[10px] font-bold text-[#FFB300]">
                          {summary.homeFormation || '—'} vs {summary.awayFormation || '—'}
                        </span>
                      )}
                    </div>

                    {!summary ||
                    (summary.homeStarters.length === 0 && summary.awayStarters.length === 0) ? (
                      <div className="py-10 text-center text-xs text-[#8C95A6]">
                        Las alineaciones oficiales se publican ~45 minutos antes del inicio del partido.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                        <div>
                          <p className="text-[11px] font-extrabold text-white mb-2 truncate">
                            {event.home.shortName}{' '}
                            {summary.homeFormation ? `(${summary.homeFormation})` : ''}
                          </p>
                          <div className="space-y-1">
                            {summary.homeStarters.map((p, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-1.5 rounded-lg bg-[#181B20] px-2 py-1 text-[11px]"
                              >
                                <span className="font-mono font-bold text-[#00E676] w-5 shrink-0">
                                  {p.jersey}
                                </span>
                                <span className="text-[#CBD3E1] truncate">{p.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-extrabold text-white mb-2 truncate">
                            {event.away.shortName}{' '}
                            {summary.awayFormation ? `(${summary.awayFormation})` : ''}
                          </p>
                          <div className="space-y-1">
                            {summary.awayStarters.map((p, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-1.5 rounded-lg bg-[#181B20] px-2 py-1 text-[11px]"
                              >
                                <span className="font-mono font-bold text-[#38BDF8] w-5 shrink-0">
                                  {p.jersey}
                                </span>
                                <span className="text-[#CBD3E1] truncate">{p.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {visorTab === 'stream' && <LiveStreamPlayer event={event} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Markets Filter Bar & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {MARKET_TABS.map((tab) => {
            const active = marketCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMarketCategory(tab.id)}
                className={cn(
                  'shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer border',
                  active
                    ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                    : 'bg-[#181B20] border-[#252A35] text-[#9BA3B4] hover:text-white hover:border-[#343C4C]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-56 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6E7687]" />
          <input
            type="text"
            value={marketSearch}
            onChange={(e) => setMarketSearch(e.target.value)}
            placeholder="Buscar mercado o jugador..."
            className="w-full rounded-xl border border-[#252A35] bg-[#181B20] pl-8 pr-3 py-2 text-xs text-white placeholder-[#6E7687] focus:border-[#00E676] focus:outline-none"
          />
        </div>
      </div>

      {/* Markets Accordions */}
      <div className="space-y-3">
        {filteredMarkets.length === 0 ? (
          <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-8 text-center">
            <p className="text-sm font-semibold text-[#9BA3B4]">
              No hay mercados que coincidan con este filtro.
            </p>
          </div>
        ) : (
          filteredMarkets.map((market) => {
            const collapsed = !!collapsedMarkets[market.id];
            return (
              <div
                key={market.id}
                className="rounded-2xl border border-[#242934] bg-[#181B20] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCollapse(market.id)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[#1D2129] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{market.name}</span>
                    {market.popular && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FFB300]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#FFB300]">
                        <Sparkles className="h-2.5 w-2.5" /> Popular
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-[#7D8597] transition-transform duration-200',
                      collapsed && '-rotate-90'
                    )}
                  />
                </button>

                {!collapsed && (
                  <div className="px-4 pb-4 pt-1">
                    <div
                      className={cn(
                        'grid gap-2.5',
                        market.selections.length === 3
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-1 sm:grid-cols-2'
                      )}
                    >
                      {market.selections.map((sel) => (
                        <OddsButton
                          key={sel.id}
                          selectionId={sel.id}
                          label={sel.label}
                          odds={sel.odds}
                          movement={sel.movement}
                          lastUpdated={sel.lastUpdated}
                          suspended={sel.suspended}
                          onClick={() =>
                            toggleSelection({
                              id: sel.id,
                              eventId: event.id,
                              sportId: event.sportId,
                              eventName,
                              league: event.league,
                              marketName: market.name,
                              selectionLabel: sel.label,
                              odds: sel.odds,
                              initialOdds: sel.odds,
                              isLive: event.isLive,
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
