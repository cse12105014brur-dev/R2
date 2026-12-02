import { useMemo, useState } from 'react';
import { Check, Trophy, X } from 'lucide-react';
import { LEVELS, TIERS } from '../game/levels';
import { LevelRecord } from '../game/types';

interface LevelSelectorModalProps {
  currentLevel: number;
  records: Record<number, LevelRecord>;
  onSelectLevel: (levelNumber: number) => void;
  onClose: () => void;
}

function formatShortTime(ms: number | null | undefined): string {
  if (!ms || !Number.isFinite(ms)) return '--:--';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export function LevelSelectorModal({
  currentLevel,
  records,
  onSelectLevel,
  onClose,
}: LevelSelectorModalProps) {
  const initialTier = Math.ceil(currentLevel / 10);
  const [selectedTier, setSelectedTier] = useState<number>(initialTier);

  const completedCount = useMemo(
    () => Object.values(records).filter((r) => r.completed).length,
    [records],
  );

  const tierLevels = useMemo(
    () => LEVELS.filter((l) => l.tier === selectedTier),
    [selectedTier],
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060910]/80 p-4 sm:p-6">
      <div className="w-full max-w-[980px] max-h-[88vh] flex flex-col bg-[#0c111d] border border-white/15 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              50 Championship Circuits
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              50 unique environments · {completedCount} / 50 completed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close level selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Tier Filter Tabs */}
        <div className="px-5 py-3 border-b border-white/10 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {TIERS.map((t) => {
              const active = t.tier === selectedTier;
              return (
                <button
                  key={t.tier}
                  type="button"
                  onClick={() => setSelectedTier(t.tier)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-950 font-semibold'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>{t.name}</span>
                  <span className={`ml-1.5 tabular-nums ${active ? 'text-slate-600' : 'text-slate-500'}`}>
                    {t.rangeLabel.replace('Levels ', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 10 Levels Grid for Active Tier */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tierLevels.map((lvl) => {
            const rec = records[lvl.levelNumber];
            const isSelected = lvl.levelNumber === currentLevel;
            const groundCss = hexToCss(lvl.groundColor);

            return (
              <button
                key={lvl.levelNumber}
                type="button"
                onClick={() => {
                  onSelectLevel(lvl.levelNumber);
                  onClose();
                }}
                className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer flex items-center gap-3.5 ${
                  isSelected
                    ? 'bg-white/12 border-white/50'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08] hover:border-white/25'
                }`}
              >
                {/* Environment Sky + Terrain Swatch Preview */}
                <div
                  className="w-14 h-14 rounded-lg shrink-0 border border-white/15 overflow-hidden flex flex-col justify-between"
                  style={{
                    background: `linear-gradient(180deg, ${lvl.skyTop} 0%, ${lvl.skyMid} 48%, ${lvl.skyHorizon} 66%, ${groundCss} 68%, ${groundCss} 100%)`,
                  }}
                >
                  <div className="px-1.5 pt-1 text-[10px] font-display font-bold text-white drop-shadow">
                    {String(lvl.levelNumber).padStart(2, '0')}
                  </div>
                  <div className="h-1.5 w-full flex">
                    <span className="flex-1" style={{ backgroundColor: lvl.kerbPrimary }} />
                    <span className="flex-1" style={{ backgroundColor: lvl.kerbSecondary }} />
                    <span className="flex-1" style={{ backgroundColor: lvl.kerbPrimary }} />
                  </div>
                </div>

                {/* Circuit Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-white truncate">
                      {lvl.name}
                    </span>
                    {rec?.completed && (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-amber-400 shrink-0 tabular-nums">
                        {rec.bestPosition === 1 ? (
                          <Trophy className="w-3.5 h-3.5" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        <span>P{rec.bestPosition ?? 1}</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-300 truncate mt-0.5">{lvl.environmentLabel}</div>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2 tabular-nums">
                    <span className="truncate">{lvl.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lvl.laps} Laps</span>
                    <span aria-hidden="true">·</span>
                    <span>{(lvl.lengthMeters / 1000).toFixed(2)} km</span>
                    {rec?.bestLapMs && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">{formatShortTime(rec.bestLapMs)}</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
