import React, { useState } from 'react';
import type { TeamInfo } from '../../types';
import { cn } from '../../utils/formatters';

interface TeamBadgeProps {
  team: TeamInfo;
  size?: 'sm' | 'md' | 'lg';
}

export const TeamBadge: React.FC<TeamBadgeProps> = ({ team, size = 'sm' }) => {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl text-sm p-1.5'
      : size === 'md'
      ? 'h-11 w-11 rounded-xl text-xs p-1.5'
      : 'h-8 w-8 rounded-xl text-[10px] p-1';

  if (team.logo && !imgError) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center bg-white/95 border border-white/20 overflow-hidden shadow-md',
          dims
        )}
      >
        <img
          src={team.logo}
          alt={`Escudo ${team.name}`}
          onError={() => setImgError(true)}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center font-display font-black text-[#08120C] shadow-sm',
        dims
      )}
      style={{ backgroundColor: team.color }}
    >
      {team.shortName}
    </div>
  );
};
