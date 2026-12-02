import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Radio, Tv } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { SportEvent } from '../../types';
import { cn, formatClock } from '../../utils/formatters';
import { OddsButton } from './OddsButton';
import { TeamBadge } from './TeamBadge';

interface MatchCardProps {
  event: SportEvent;
  onOpenDetail: (eventId: string) => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({ event, onOpenDetail }) => {
  const { toggleSelection } = useApp();

  const mainMarket = event.markets[0];
  const eventName = `${event.home.name} vs ${event.away.name}`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      onClick={() => onOpenDetail(event.id)}
      className="group rounded-2xl border border-[#242934] bg-[#181B20] p-3.5 sm:p-4 hover:border-[#353D4D] hover:bg-[#1B1F26] transition-all cursor-pointer"
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {event.matchState === 'live' ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF4D5E]/15 px-2 py-0.5 text-[11px] font-bold text-[#FF4D5E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot" />
              EN VIVO
            </span>
          ) : event.matchState === 'finished' ? (
            <span className="inline-flex items-center rounded-lg bg-[#2A2F3A] px-2 py-0.5 text-[11px] font-bold text-[#CBD3E1]">
              FINAL
            </span>
          ) : (
            <span className="inline-flex items-center rounded-lg bg-[#00E676]/12 border border-[#00E676]/25 px-2 py-0.5 text-[11px] font-mono font-bold text-[#00E676]">
              {event.startTime}
            </span>
          )}
          <span className="text-xs font-semibold text-[#9BA3B4] truncate">{event.league}</span>
          {event.source === 'espn_api' && (
            <span className="hidden xs:inline-flex items-center rounded bg-sky-500/15 border border-sky-400/30 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-sky-300 shrink-0">
              ESPN
            </span>
          )}
          {event.source === 'the_odds_api' && (
            <span className="hidden xs:inline-flex items-center rounded bg-[#FFB300]/15 border border-[#FFB300]/30 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FFB300] shrink-0">
              ODDS API
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {event.matchState === 'live' && (
            <span className="font-mono text-xs font-bold text-[#00E676] tabular-nums">
              {event.period} · {formatClock(event.minute, event.second, event.sportId)}
            </span>
          )}
          {event.hasStream && event.matchState !== 'finished' && (
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[#00E676]/10 border border-[#00E676]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#00E676]"
              title="Transmisión en vivo y Cancha 2D disponibles"
            >
              <Tv className="h-3 w-3" />
              TV
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#7D8597] group-hover:text-white transition-colors">
            +{event.marketsCount}
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      {/* Main Content: Teams + Scores + Quick Odds */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
        {/* Teams & Scores */}
        <div className="md:col-span-6 flex flex-col gap-2">
          {/* Home Team */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.home} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate group-hover:text-[#00E676] transition-colors">
                  {event.home.name}
                </p>
                {event.home.subScore && (
                  <p className="text-[10px] font-mono text-[#7D8597] truncate">{event.home.subScore}</p>
                )}
              </div>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-lg font-extrabold text-white tabular-nums px-2 py-0.5 rounded-lg bg-[#111419] border border-[#252B36] min-w-[36px] text-center">
                {event.home.score}
              </span>
            )}
          </div>

          {/* Away Team */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.away} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{event.away.name}</p>
                {event.away.subScore && (
                  <p className="text-[10px] font-mono text-[#7D8597] truncate">{event.away.subScore}</p>
                )}
              </div>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-lg font-extrabold text-white tabular-nums px-2 py-0.5 rounded-lg bg-[#111419] border border-[#252B36] min-w-[36px] text-center">
                {event.away.score}
              </span>
            )}
          </div>
        </div>

        {/* Main Market Quick Odds */}
        <div className="md:col-span-6 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#6E7687] px-0.5">
            <span>{mainMarket?.name}</span>
            {event.isLive && (
              <span className="inline-flex items-center gap-1 text-[#9BA3B4] truncate max-w-[180px]">
                <Radio className="h-3 w-3 text-[#00E676] shrink-0" />
                <span className="truncate">{event.tracker.eventText.split('·')[0]}</span>
              </span>
            )}
          </div>
          <div
            className={cn(
              'grid gap-2',
              mainMarket?.selections.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
            )}
          >
            {mainMarket?.selections.map((sel) => (
              <OddsButton
                key={sel.id}
                selectionId={sel.id}
                label={sel.shortLabel || sel.label}
                odds={sel.odds}
                movement={sel.movement}
                lastUpdated={sel.lastUpdated}
                suspended={sel.suspended}
                compact
                onClick={() =>
                  toggleSelection({
                    id: sel.id,
                    eventId: event.id,
                    sportId: event.sportId,
                    eventName,
                    league: event.league,
                    marketName: mainMarket.name,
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
      </div>
    </motion.div>
  );
};
