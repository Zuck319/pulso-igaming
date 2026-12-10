import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { OddsMovement } from '../../types';
import { cn, formatOdds } from '../../utils/formatters';

interface OddsButtonProps {
  selectionId: string;
  label: string;
  odds: number;
  movement?: OddsMovement;
  lastUpdated?: number;
  suspended?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export const OddsButton: React.FC<OddsButtonProps> = ({
  selectionId,
  label,
  odds,
  movement = 'none',
  lastUpdated,
  suspended = false,
  compact = false,
  onClick,
}) => {
  const { isSelected, oddsFormat } = useApp();
  const selected = isSelected(selectionId);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prevUpdateRef = useRef<number | undefined>(lastUpdated);

  useEffect(() => {
    if (lastUpdated && lastUpdated !== prevUpdateRef.current && movement !== 'none') {
      prevUpdateRef.current = lastUpdated;
      setFlash(movement);
      const timer = window.setTimeout(() => setFlash(null), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [lastUpdated, movement]);

  if (suspended) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-white/[0.05] bg-[#14171E] px-3 py-2 text-[#4B5563]">
        <Lock className="h-3.5 w-3.5" />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        'flex items-center justify-between gap-2 rounded-lg border transition-colors duration-150 cursor-pointer select-none',
        compact ? 'px-3 py-2 flex-col sm:flex-row' : 'px-3.5 py-2.5',
        selected
          ? 'border-[#10B981] bg-[#10B981] text-[#06130E]'
          : 'border-white/[0.06] bg-[#161A22] text-white hover:border-white/[0.14] hover:bg-[#1B202A]',
        !selected && flash === 'up' && 'animate-odds-up',
        !selected && flash === 'down' && 'animate-odds-down'
      )}
    >
      <span
        className={cn(
          'text-[11px] truncate',
          selected ? 'text-[#06130E]/80 font-semibold' : 'text-[#9CA3AF] font-normal'
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-xs font-semibold tabular-nums',
          selected ? 'text-[#06130E]' : 'text-[#F3F4F6]'
        )}
      >
        {formatOdds(odds, oddsFormat)}
      </span>
    </button>
  );
};
