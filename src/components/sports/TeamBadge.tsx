import React from 'react';
import type { TeamInfo } from '../../types';
import { cn } from '../../utils/formatters';

interface TeamBadgeProps {
  team: TeamInfo;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Minimalist, copyright-safe geometric monogram badge
 */
export const TeamBadge: React.FC<TeamBadgeProps> = ({ team, size = 'sm' }) => {
  const dims =
    size === 'lg'
      ? 'h-11 w-11 rounded-xl text-xs'
      : size === 'md'
      ? 'h-9 w-9 rounded-lg text-[11px]'
      : 'h-7 w-7 rounded-lg text-[9px]';

  const initials = (team.shortName || team.name.slice(0, 3)).slice(0, 3).toUpperCase();

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center bg-[#181C24] border border-white/[0.08] font-mono font-bold tracking-tight text-[#E5E7EB] select-none',
        dims
      )}
      title={team.name}
    >
      <span
        className="absolute bottom-0 inset-x-1.5 h-[2px] rounded-full opacity-75"
        style={{ backgroundColor: team.color || '#10B981' }}
      />
      <span>{initials}</span>
    </div>
  );
};
