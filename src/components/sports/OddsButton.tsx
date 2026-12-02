import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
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
      const timer = window.setTimeout(() => setFlash(null), 1300);
      return () => window.clearTimeout(timer);
    }
  }, [lastUpdated, movement]);

  if (suspended) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-[#242933] bg-[#14171C] px-3 py-2 text-[#565E70]">
        <Lock className="h-3.5 w-3.5" />
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        'relative flex items-center justify-between gap-2 rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden select-none',
        compact ? 'px-2.5 py-2 flex-col sm:flex-row' : 'px-3.5 py-2.5',
        selected
          ? 'border-[#00E676] bg-[#00E676] text-[#08120C] shadow-[0_0_18px_rgba(0,230,118,0.28)]'
          : 'border-[#272D38] bg-[#14171D] text-white hover:border-[#3A4354] hover:bg-[#1C212A]',
        !selected && flash === 'up' && 'animate-odds-up',
        !selected && flash === 'down' && 'animate-odds-down'
      )}
    >
      {/* Top-right micro movement indicator */}
      {flash === 'up' && (
        <span
          className={cn(
            'absolute top-1 right-1.5 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[5px]',
            selected ? 'border-b-[#08120C]' : 'border-b-[#00E676]'
          )}
        />
      )}
      {flash === 'down' && (
        <span
          className={cn(
            'absolute bottom-1 right-1.5 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px]',
            selected ? 'border-t-[#08120C]' : 'border-t-[#FF4D5E]'
          )}
        />
      )}

      <span
        className={cn(
          'text-[11px] font-medium truncate',
          selected ? 'text-[#08120C]/80 font-bold' : 'text-[#8C95A6]'
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-xs sm:text-[13px] font-bold tabular-nums transition-colors',
          selected
            ? 'text-[#08120C]'
            : flash === 'up'
            ? 'text-[#00E676]'
            : flash === 'down'
            ? 'text-[#FF4D5E]'
            : 'text-[#00E676]'
        )}
      >
        {formatOdds(odds, oddsFormat)}
      </span>
    </motion.button>
  );
};
