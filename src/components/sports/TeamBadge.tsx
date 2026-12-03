import React from 'react';
import type { TeamInfo } from '../../types';
import { cn } from '../../utils/formatters';

interface TeamBadgeProps {
  team: TeamInfo;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * 100% Copyright-Safe Geometric Team Crest
 * Uses team color + 3-letter monogram (zero third-party trademarked club/league logos)
 */
export const TeamBadge: React.FC<TeamBadgeProps> = ({ team, size = 'sm' }) => {
  const dims =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl text-sm'
      : size === 'md'
      ? 'h-10 w-10 rounded-xl text-xs'
      : 'h-8 w-8 rounded-lg text-[10px]';

  const initials = (team.shortName || team.name.slice(0, 3)).slice(0, 3).toUpperCase();

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center font-display font-black tracking-tight text-white border border-white/15 overflow-hidden select-none',
        dims
      )}
      style={{
        background: `linear-gradient(135deg, ${team.color} 0%, #141821 125%)`,
      }}
      title={team.name}
    >
      <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">{initials}</span>
    </div>
  );
};
