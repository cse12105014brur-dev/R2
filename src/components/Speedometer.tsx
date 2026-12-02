interface SpeedometerProps {
  speedKmh: number;
  rpmRatio: number;
  gear: number;
  nitro: number;
  isBoosting: boolean;
  isDrifting: boolean;
}

export function Speedometer({
  speedKmh,
  rpmRatio,
  gear,
  nitro,
  isBoosting,
  isDrifting,
}: SpeedometerProps) {
  const clampedRpm = Math.max(0, Math.min(1, rpmRatio));
  const totalSegments = 20;
  const activeSegments = Math.round(clampedRpm * totalSegments);
  const gearLabel = gear === 0 ? 'R' : String(gear);

  return (
    <div className="bg-[#0a0e16]/85 border border-white/12 rounded-xl px-4 py-3.5 w-[224px] select-none pointer-events-none">
      {/* Segmented horizontal RPM bar */}
      <div className="flex items-center gap-[3px] h-2.5 mb-3" aria-hidden="true">
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const lit = idx < activeSegments;
          const isRedline = idx >= 16;
          const isHigh = idx >= 12 && idx < 16;
          let bg = 'bg-white/10';
          if (lit) {
            bg = isRedline ? 'bg-red-500' : isHigh ? 'bg-amber-400' : 'bg-slate-100';
          }
          return <div key={idx} className={`flex-1 h-full rounded-[2px] ${bg}`} />;
        })}
      </div>

      {/* Primary digital speed + gear readout */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-4xl font-bold tracking-tight text-white tabular-nums leading-none">
            {String(speedKmh).padStart(3, '0')}
          </span>
          <span className="text-[11px] font-semibold text-slate-400 tracking-wide">KM/H</span>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] font-medium text-slate-400 leading-none mb-1">Gear</span>
          <span
            className={`font-display text-2xl font-bold leading-none tabular-nums ${
              gear === 0 ? 'text-amber-400' : isBoosting ? 'text-sky-400' : 'text-red-500'
            }`}
          >
            {gearLabel}
          </span>
        </div>
      </div>

      {/* Nitro Boost Gauge */}
      <div className="mt-3 pt-2.5 border-t border-white/10">
        <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
          <span className={isBoosting ? 'text-sky-400 font-semibold' : 'text-slate-300'}>
            {isBoosting ? 'Nitro Active' : isDrifting ? 'Drift Charge' : 'Nitro'}
          </span>
          <span className="font-display tabular-nums text-slate-300">{nitro}%</span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-75 ${
              isBoosting ? 'bg-sky-400' : nitro >= 25 ? 'bg-amber-400' : 'bg-slate-500'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, nitro))}%` }}
          />
        </div>
      </div>
    </div>
  );
}
