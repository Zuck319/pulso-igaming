import React from 'react';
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
    <div
      onClick={() => onOpenDetail(event.id)}
      className="group rounded-xl border border-white/[0.06] bg-[#11141A] px-4 sm:px-5 py-4 hover:border-white/[0.13] hover:bg-[#141820] transition-colors cursor-pointer"
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {event.matchState === 'live' ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#EF4444]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] live-dot" />
              En vivo · {formatClock(event.minute, event.second, event.sportId)}
            </span>
          ) : event.matchState === 'finished' ? (
            <span className="text-[11px] font-medium text-[#6B7280]">Finalizado</span>
          ) : (
            <span className="font-mono text-[11px] text-[#9CA3AF]">{event.startTime}</span>
          )}
          <span className="text-[#374151]">·</span>
          <span className="text-xs text-[#6B7280] truncate">{event.league}</span>
        </div>

        <span className="inline-flex items-center gap-0.5 text-[11px] text-[#6B7280] group-hover:text-white transition-colors shrink-0">
          +{event.marketsCount}
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Main Content: Teams + Quick Odds */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-6 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.home} size="sm" />
              <p className="text-[13px] sm:text-sm font-medium text-[#F3F4F6] truncate group-hover:text-white">
                {event.home.name}
              </p>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-sm font-semibold text-white tabular-nums min-w-[24px] text-right">
                {event.home.score}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamBadge team={event.away} size="sm" />
              <p className="text-[13px] sm:text-sm font-medium text-[#F3F4F6] truncate">
                {event.away.name}
              </p>
            </div>
            {(event.matchState === 'live' || event.matchState === 'finished') && (
              <span className="font-mono text-sm font-semibold text-white tabular-nums min-w-[24px] text-right">
                {event.away.score}
              </span>
            )}
          </div>
        </div>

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
    </div>
  );
};
