import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Flag, MapPin, Star, Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn, formatCountdown } from '../../utils/formatters';
import { OddsButton } from './OddsButton';

export const HorseRacingSection: React.FC = () => {
  const { races, toggleSelection } = useApp();
  const [activeRaceId, setActiveRaceId] = useState<string>(races[0]?.id || '');

  const currentRace = races.find((r) => r.id === activeRaceId) || races[0];
  if (!currentRace) return null;

  return (
    <section className="space-y-4">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#FFB300]/25 bg-gradient-to-r from-[#221B10] via-[#181B20] to-[#161920] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB300]/15 border border-[#FFB300]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#FFB300] mb-2">
              <span>🏇</span> HIPÓDROMOS EN VIVO · MÉXICO & INTERNACIONAL
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              Carreras de Caballos
            </h2>
            <p className="text-xs sm:text-sm text-[#9BA3B4] mt-1">
              Momios en vivo, información de pista, jockey, forma reciente y favoritos del día.
            </p>
          </div>

          {/* Track Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {races.map((race) => {
              const active = race.id === currentRace.id;
              return (
                <button
                  key={race.id}
                  type="button"
                  onClick={() => setActiveRaceId(race.id)}
                  className={cn(
                    'flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all cursor-pointer',
                    active
                      ? 'border-[#FFB300] bg-[#FFB300]/15 text-white'
                      : 'border-[#272D38] bg-[#14171D] text-[#9BA3B4] hover:border-[#3A4252]'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold">{race.track}</span>
                    <span className="rounded bg-[#0F1115] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#FFB300]">
                      C{race.raceNumber}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[#00E676] mt-0.5">
                    Salida: {formatCountdown(race.startsInSeconds)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Race Info Strip */}
      <div className="rounded-2xl border border-[#242934] bg-[#181B20] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242934] bg-[#14171D] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB300] px-2.5 py-1 text-xs font-extrabold text-[#08120C]">
              Carrera {currentRace.raceNumber}
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">{currentRace.name}</h3>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8C95A6] mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#FFB300]" />
                  {currentRace.track} ({currentRace.country})
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-3 w-3 text-[#00E676]" />
                  {currentRace.distance} · {currentRace.surface}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-[#FFB300]" />
                  Bolsa: {currentRace.purse}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#282F3C] bg-[#181B20] px-3 py-1.5">
            <Clock className="h-4 w-4 text-[#00E676]" />
            <div className="leading-none">
              <span className="block text-[9px] uppercase tracking-wider text-[#7D8597]">Post Time</span>
              <span className="font-mono text-sm font-extrabold text-[#00E676] tabular-nums">
                {formatCountdown(currentRace.startsInSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Runners Table Header */}
        <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#6E7687] border-b border-[#20242E]">
          <div className="col-span-5">Ejemplar / Jockey / Entrenador</div>
          <div className="col-span-2 text-center">Forma Reciente</div>
          <div className="col-span-1 text-center">Peso</div>
          <div className="col-span-2 text-center">Ganador (Win)</div>
          <div className="col-span-2 text-center">Colocado (Place)</div>
        </div>

        {/* Runners List */}
        <div className="divide-y divide-[#20252F]">
          {currentRace.runners.map((runner) => {
            const winId = `${currentRace.id}_${runner.id}_win`;
            const placeId = `${currentRace.id}_${runner.id}_place`;
            return (
              <motion.div
                key={runner.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center px-4 py-3 hover:bg-[#1C2028] transition-colors"
              >
                {/* Runner Identity + Silk */}
                <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
                  <div
                    className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold shadow-inner border border-white/10"
                    style={{
                      background: `linear-gradient(135deg, ${runner.silkColor} 55%, ${runner.silkAccent} 55%)`,
                      color: '#08120C',
                    }}
                  >
                    <span className="rounded-md bg-[#0F1115]/80 px-1.5 py-0.5 text-xs text-white">
                      #{runner.number}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">{runner.name}</span>
                      {runner.isFavorite && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FFB300]/15 border border-[#FFB300]/30 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FFB300] shrink-0">
                          <Star className="h-2.5 w-2.5 fill-[#FFB300]" /> FAV
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8C95A6] truncate">
                      Jockey: <span className="text-[#CBD3E1] font-medium">{runner.jockey}</span> · Ent:{' '}
                      {runner.trainer}
                    </p>
                  </div>
                </div>

                {/* Form */}
                <div className="sm:col-span-2 flex sm:justify-center items-center gap-1">
                  <span className="sm:hidden text-[10px] text-[#6E7687] mr-1">Forma:</span>
                  {runner.form.split('-').map((pos, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded text-[10px] font-mono font-bold',
                        pos === '1'
                          ? 'bg-[#00E676]/20 text-[#00E676]'
                          : pos === '2' || pos === '3'
                          ? 'bg-[#FFB300]/15 text-[#FFB300]'
                          : 'bg-[#232833] text-[#8C95A6]'
                      )}
                    >
                      {pos}
                    </span>
                  ))}
                </div>

                {/* Weight */}
                <div className="hidden sm:block sm:col-span-1 text-center font-mono text-xs text-[#9BA3B4]">
                  {runner.weight}
                </div>

                {/* Win & Place Odds */}
                <div className="sm:col-span-4 grid grid-cols-2 gap-2">
                  <OddsButton
                    selectionId={winId}
                    label="Ganador"
                    odds={runner.winOdds}
                    movement={runner.movement}
                    lastUpdated={runner.lastUpdated}
                    compact
                    onClick={() =>
                      toggleSelection({
                        id: winId,
                        eventId: currentRace.id,
                        sportId: 'horses',
                        eventName: `${currentRace.track} · C${currentRace.raceNumber}`,
                        league: currentRace.name,
                        marketName: 'Ganador (Win)',
                        selectionLabel: `#${runner.number} ${runner.name}`,
                        odds: runner.winOdds,
                        initialOdds: runner.winOdds,
                        isLive: currentRace.status === 'En Vivo',
                      })
                    }
                  />
                  <OddsButton
                    selectionId={placeId}
                    label="Colocado"
                    odds={runner.placeOdds}
                    compact
                    onClick={() =>
                      toggleSelection({
                        id: placeId,
                        eventId: currentRace.id,
                        sportId: 'horses',
                        eventName: `${currentRace.track} · C${currentRace.raceNumber}`,
                        league: currentRace.name,
                        marketName: 'Colocado (Top 3)',
                        selectionLabel: `#${runner.number} ${runner.name} (Place)`,
                        odds: runner.placeOdds,
                        initialOdds: runner.placeOdds,
                        isLive: currentRace.status === 'En Vivo',
                      })
                    }
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
