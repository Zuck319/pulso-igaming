import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      onClick={() => onOpenDetail(event.id)}
      className="group rounded-2xl border border-white/[0.06] bg-[#14171D] p-4 hover:border-white/[0.14] hover:bg-[#171B22] transition-all cursor-pointer"
    >
      {/* Calm Minimal Top Row */}
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          {event.matchState === 'live' ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FF4D5E]/15 px-2 py-0.5 text-[10px] font-bold text-[#FF4D5E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D5E] live-dot" />
              EN VIVO · {formatClock(event.minute, event.second, event.sportId)}
            </span>
          ) : event.matchState === 'finished' ? (
            <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#9BA3B4]">
              FINAL
            </span>
          ) : (
            <span className="font-mono text-[11px] font-semibold text-[#8C95A6]">
              {event.startTime}
            </span>
          )}
          <span className="text-xs font-medium text-[#7D8597] truncate">{event.league}</span>
        </div>

        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#6E7687] group-hover:text-white transition-colors shrink-0">
          +{event.marketsCount}
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Main Content: Teams + Scores + Quick Odds */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Teams & Scores */}
        <div className="md:col-span-6 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.home} size="sm" />
              <p className="text-sm font-bold text-white truncate group-hover:text-[#00E676] transition-colors">
                {event.home.name}
              </p>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-base font-extrabold text-white tabular-nums min-w-[28px] text-right">
                {event.home.score}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.away} size="sm" />
              <p className="text-sm font-bold text-white truncate">{event.away.name}</p>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-base font-extrabold text-white tabular-nums min-w-[28px] text-right">
                {event.away.score}
              </span>
            )}
          </div>
        </div>

        {/* Main Market Quick Odds */}
        <div className="md:col-span-6">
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
