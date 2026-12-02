import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, RefreshCw, Trophy } from 'lucide-react';
import { oddsService, STANDINGS_LEAGUES } from '../../services/oddsService';
import type { StandingsTableGroup } from '../../types';
import { cn } from '../../utils/formatters';

interface LiveStandingsViewProps {
  defaultEspnPath?: string;
  highlightTeamNames?: string[];
  compact?: boolean;
}

export const LiveStandingsView: React.FC<LiveStandingsViewProps> = ({
  defaultEspnPath = 'soccer/mex.1',
  highlightTeamNames = [],
  compact = false,
}) => {
  const initialValid = STANDINGS_LEAGUES.some((l) => l.espnPath === defaultEspnPath)
    ? defaultEspnPath
    : defaultEspnPath || 'soccer/mex.1';

  const [selectedPath, setSelectedPath] = useState<string>(initialValid);
  const [groups, setGroups] = useState<StandingsTableGroup[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (defaultEspnPath) {
      setSelectedPath(defaultEspnPath);
    }
  }, [defaultEspnPath]);

  const loadStandings = async (path: string, force = false) => {
    setLoading(true);
    const data = await oddsService.fetchLeagueStandings(path, force);
    setGroups(data);
    setLoading(false);
  };

  useEffect(() => {
    void loadStandings(selectedPath, false);
  }, [selectedPath]);

  const isTeamHighlighted = (teamName: string, shortName: string): boolean => {
    if (highlightTeamNames.length === 0) return false;
    const lowerName = teamName.toLowerCase();
    const lowerShort = shortName.toLowerCase();
    return highlightTeamNames.some((target) => {
      const t = target.toLowerCase();
      return t === lowerName || t === lowerShort || lowerName.includes(t) || t.includes(lowerName);
    });
  };

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-[#00E676]" />
              Tablas de Posiciones En Vivo
            </h1>
            <p className="text-xs sm:text-sm text-[#8C95A6]">
              Clasificación oficial actualizada en tiempo real desde ESPN (Fútbol, NBA, NFL y MLB).
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadStandings(selectedPath, true)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-[#272E3B] bg-[#181B20] px-3.5 py-2 text-xs font-bold text-[#CBD3E1] hover:text-[#00E676] hover:border-[#00E676]/40 transition-colors cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin text-[#00E676]')} />
            Actualizar Tabla
          </button>
        </div>
      )}

      {/* League Selector Strip (shown in full view or when switching leagues) */}
      {!compact && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STANDINGS_LEAGUES.map((lg) => {
            const active = selectedPath === lg.espnPath;
            return (
              <button
                key={lg.espnPath}
                type="button"
                onClick={() => setSelectedPath(lg.espnPath)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer',
                  active
                    ? 'border-[#00E676] bg-[#00E676] text-[#08120C] shadow-[0_0_16px_rgba(0,230,118,0.25)]'
                    : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white hover:border-[#363E4F]'
                )}
              >
                <span>{lg.emoji}</span>
                <span>{lg.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Loading State */}
      {loading && groups.length === 0 ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl border border-[#242934] bg-[#181B20] animate-pulse"
            />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-[#242934] bg-[#181B20] p-10 text-center">
          <Trophy className="h-9 w-9 text-[#565E70] mx-auto mb-2.5" />
          <p className="text-sm font-bold text-white">
            Este torneo es de eliminación directa (Copa) y no maneja tabla general por puntos.
          </p>
          <p className="mt-1 text-xs text-[#7D8597]">
            Selecciona una liga como Liga MX, Premier League, LaLiga, NBA o NFL para ver su tabla en vivo.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((grp) => (
            <motion.div
              key={grp.groupName}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-[#242934] bg-[#181B20] overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#242934] bg-[#14171D] px-4 py-3">
                <span className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#FFB300]" />
                  {grp.groupName}
                </span>
                <span className="text-[10px] font-mono font-bold text-[#00E676]">
                  ESPN EN VIVO
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#20252F] text-[10px] font-bold uppercase tracking-wider text-[#6E7687]">
                      <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                      <th className="py-2.5 px-2">Equipo</th>
                      <th className="py-2.5 px-2 text-center">PJ</th>
                      <th className="py-2.5 px-2 text-center">G</th>
                      {grp.isPointsBased && <th className="py-2.5 px-2 text-center">E</th>}
                      <th className="py-2.5 px-2 text-center">P</th>
                      <th className="py-2.5 px-2 text-center">{grp.isPointsBased ? 'DG' : 'DIF'}</th>
                      {!grp.isPointsBased && (
                        <th className="py-2.5 px-2 text-center hidden sm:table-cell">RACHA</th>
                      )}
                      <th className="py-2.5 pl-2 pr-4 text-right">
                        {grp.isPointsBased ? 'PTS' : 'PCT'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F242E] text-xs">
                    {grp.rows.map((row) => {
                      const highlighted = isTeamHighlighted(row.teamName, row.shortName);
                      const isTopZone = row.rank <= 4;
                      return (
                        <tr
                          key={`${grp.groupName}_${row.teamId}`}
                          className={cn(
                            'transition-colors',
                            highlighted
                              ? 'bg-[#00E676]/12 hover:bg-[#00E676]/18'
                              : 'hover:bg-[#1D222B]'
                          )}
                        >
                          <td className="py-2.5 pl-4 pr-2 font-mono font-extrabold tabular-nums">
                            <span
                              className={cn(
                                'inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px]',
                                highlighted
                                  ? 'bg-[#00E676] text-[#08120C]'
                                  : isTopZone
                                  ? 'bg-[#00E676]/15 text-[#00E676]'
                                  : 'text-[#8C95A6]'
                              )}
                            >
                              {row.rank}
                            </span>
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="flex items-center gap-2.5 min-w-[140px]">
                              {row.logo ? (
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/95 p-0.5">
                                  <img
                                    src={row.logo}
                                    alt={row.teamName}
                                    className="h-full w-full object-contain"
                                    loading="lazy"
                                  />
                                </div>
                              ) : (
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#252B36] text-[9px] font-black text-white">
                                  {row.shortName}
                                </div>
                              )}
                              <div className="min-w-0">
                                <span
                                  className={cn(
                                    'font-bold truncate block',
                                    highlighted ? 'text-[#00E676]' : 'text-white'
                                  )}
                                >
                                  {row.teamName}
                                </span>
                                {row.noteLabel && !compact && (
                                  <span className="text-[9px] text-[#7D8597] truncate block">
                                    {row.noteLabel}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono text-[#9BA3B4] tabular-nums">
                            {row.played}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono text-[#CBD3E1] tabular-nums">
                            {row.won}
                          </td>
                          {grp.isPointsBased && (
                            <td className="py-2.5 px-2 text-center font-mono text-[#9BA3B4] tabular-nums">
                              {row.drawn}
                            </td>
                          )}
                          <td className="py-2.5 px-2 text-center font-mono text-[#9BA3B4] tabular-nums">
                            {row.lost}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono text-[#9BA3B4] tabular-nums">
                            {row.diff}
                          </td>
                          {!grp.isPointsBased && (
                            <td className="py-2.5 px-2 text-center font-mono text-[11px] text-[#9BA3B4] hidden sm:table-cell">
                              {row.streakOrForm || '—'}
                            </td>
                          )}
                          <td className="py-2.5 pl-2 pr-4 text-right font-mono font-black text-[#00E676] tabular-nums">
                            {row.pointsOrPct}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
