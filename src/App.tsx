import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flag,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LevelSelectorModal } from './components/LevelSelectorModal';
import { Minimap } from './components/Minimap';
import { Speedometer } from './components/Speedometer';
import { loadAllLevelRecords, RacingEngine } from './game/engine';
import { getLevel, LEVELS } from './game/levels';
import {
  CameraMode,
  CAR_LIVERIES,
  ControlInputState,
  LevelRecord,
  MinimapPoint,
  RaceTelemetry,
} from './game/types';

function formatLapTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '--:--.--';
  const clamped = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(clamped / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const hundredths = Math.floor((clamped % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function ordinal(pos: number): string {
  if (pos === 1) return '1st';
  if (pos === 2) return '2nd';
  if (pos === 3) return '3rd';
  return `${pos}th`;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  chase: 'Chase',
  far: 'Wide',
  hood: 'Hood',
};

const INITIAL_TELEMETRY: RaceTelemetry = {
  levelNumber: 1,
  phase: 'menu',
  countdownValue: 3,
  speedKmh: 0,
  rpmRatio: 0,
  gear: 1,
  nitro: 100,
  isBoosting: false,
  isDrifting: false,
  offTrack: false,
  wrongWay: false,
  lap: 1,
  totalLaps: 2,
  position: 4,
  totalRacers: 4,
  raceTimeMs: 0,
  currentLapMs: 0,
  bestLapMs: null,
  lastLapMs: null,
  standings: [],
  minimapRacers: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RacingEngine | null>(null);

  const [telemetry, setTelemetry] = useState<RaceTelemetry>(INITIAL_TELEMETRY);
  const [levelNumber, setLevelNumber] = useState<number>(1);
  const [records, setRecords] = useState<Record<number, LevelRecord>>(() => loadAllLevelRecords());
  const [liveryIndex, setLiveryIndex] = useState<number>(0);
  const [minimapPoints, setMinimapPoints] = useState<MinimapPoint[]>([]);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [levelModalOpen, setLevelModalOpen] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  useEffect(() => {
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(touch);
  }, []);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    try {
      const engine = new RacingEngine(mountEl, {
        onTelemetry: (next) => setTelemetry(next),
        onTrackLoaded: (pts, lvl) => {
          setMinimapPoints(pts);
          setLevelNumber(lvl);
        },
        onRecordsUpdated: (updated) => setRecords(updated),
        onContextLost: (lost) => setContextLost(lost),
      });
      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError(true);
      return undefined;
    }
  }, []);

  useEffect(() => {
    const mapKey = (code: string, pressed: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;

      const patch: Partial<ControlInputState> = {};
      if (code === 'KeyW' || code === 'ArrowUp') patch.throttle = pressed;
      if (code === 'KeyS' || code === 'ArrowDown') patch.brake = pressed;
      if (code === 'KeyA' || code === 'ArrowLeft') patch.left = pressed;
      if (code === 'KeyD' || code === 'ArrowRight') patch.right = pressed;
      if (code === 'Space') patch.drift = pressed;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyN') patch.boost = pressed;

      if (Object.keys(patch).length > 0) {
        engine.setControls(patch);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (e.code === 'Escape' && levelModalOpen) {
        setLevelModalOpen(false);
        return;
      }
      if (e.code === 'KeyC') {
        const next = engineRef.current?.cycleCameraMode();
        if (next) setCameraMode(next);
        return;
      }
      if (e.code === 'KeyR') {
        engineRef.current?.resetPlayerToTrack();
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        engineRef.current?.togglePause();
        return;
      }
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
        return;
      }
      if (e.code === 'KeyM') {
        const isMuted = engineRef.current?.toggleMute();
        if (isMuted !== undefined) setMuted(isMuted);
        return;
      }

      mapKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      mapKey(e.code, false);
    };

    const onBlur = () => {
      engineRef.current?.setControls({
        throttle: false,
        brake: false,
        left: false,
        right: false,
        drift: false,
        boost: false,
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [levelModalOpen]);

  const handleSelectLevel = useCallback((lvl: number) => {
    const clamped = Math.max(1, Math.min(LEVELS.length, lvl));
    setLevelNumber(clamped);
    engineRef.current?.loadLevel(clamped, false);
  }, []);

  const handleNextLevelAndStart = useCallback(() => {
    const next = levelNumber < LEVELS.length ? levelNumber + 1 : 1;
    setLevelNumber(next);
    engineRef.current?.loadLevel(next, true);
  }, [levelNumber]);

  const handleStepLevel = useCallback(
    (delta: number) => {
      const next = ((levelNumber - 1 + delta + LEVELS.length) % LEVELS.length) + 1;
      setLevelNumber(next);
      engineRef.current?.loadLevel(next, false);
    },
    [levelNumber],
  );

  const handleSelectLivery = useCallback((idx: number) => {
    setLiveryIndex(idx);
    engineRef.current?.setPlayerLivery(idx);
  }, []);

  const handleStartRace = useCallback(() => {
    engineRef.current?.startRace();
  }, []);

  const handleCycleCamera = useCallback(() => {
    const next = engineRef.current?.cycleCameraMode();
    if (next) setCameraMode(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = engineRef.current?.toggleMute();
    if (next !== undefined) setMuted(next);
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleResetCar = useCallback(() => {
    engineRef.current?.resetPlayerToTrack();
  }, []);

  const handleReturnMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
  }, []);

  const setTouchControl = useCallback((key: keyof ControlInputState, active: boolean) => {
    engineRef.current?.setControls({ [key]: active });
  }, []);

  const activeLevel = getLevel(levelNumber);
  const completedCount = Object.values(records).filter((r) => r.completed).length;
  const isDrivingHudVisible =
    telemetry.phase === 'countdown' || telemetry.phase === 'racing' || telemetry.phase === 'paused';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080b12]">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" />

      {/* WebGL Unavailable or Context Lost Fallback */}
      {(webglError || contextLost) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080b12]/95 p-6">
          <div className="max-w-md w-full bg-[#0f1522] border border-white/12 rounded-2xl p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              {webglError ? '3D Graphics Unavailable' : 'Restoring 3D Viewport'}
            </h1>
            <p className="text-sm text-slate-400 mb-5">
              {webglError
                ? 'Your browser could not initialize a WebGL2 context required for Apex GT.'
                : 'The graphics context was interrupted. Waiting for GPU recovery.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Reload Session
            </button>
          </div>
        </div>
      )}

      {/* PRE-RACE LAUNCH MENU OVERLAY (Live 3D Car & Active Level Environment Centered Above) */}
      {telemetry.phase === 'menu' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-5 sm:p-7">
          {/* Top-Left Brand + Current Level Info & Top-Right Audio + Progress */}
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto bg-[#0a0e16]/88 border border-white/12 rounded-xl px-4 py-3">
              <div className="flex items-baseline gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-none">
                  APEX GT
                </h1>
                <span className="font-display text-xs font-semibold text-amber-400 tabular-nums">
                  Level {String(activeLevel.levelNumber).padStart(2, '0')} / 50
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {activeLevel.name} · {activeLevel.environmentLabel} · {activeLevel.location}
              </p>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLevelModalOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0a0e16]/88 border border-white/12 text-xs font-semibold text-white hover:bg-[#141b29] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <LayoutGrid className="w-4 h-4 text-amber-400" />
                <span>All 50 Levels ({completedCount}/50)</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0a0e16]/88 border border-white/12 text-xs font-medium text-slate-200 hover:bg-[#141b29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
                <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio On'}</span>
              </button>
            </div>
          </div>

          {/* Bottom-Center Unified Launch Dock */}
          <div className="w-full max-w-[960px] mx-auto pointer-events-auto bg-[#0a0e16]/90 border border-white/12 rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr_auto] gap-4 items-center">
              {/* Quick Level Stepper + Environment Summary */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="font-medium text-slate-300">
                    {activeLevel.tierName} · {activeLevel.laps} Laps · {(activeLevel.lengthMeters / 1000).toFixed(2)} km
                  </span>
                  <span className="tabular-nums">
                    Best: <strong className="text-slate-100 font-display">{formatLapTime(telemetry.bestLapMs)}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepLevel(-1)}
                    className="w-11 h-11 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    aria-label="Previous level"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setLevelModalOpen(true)}
                    className="flex-1 h-11 px-3.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 flex items-center justify-between gap-3 transition-colors min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                        style={{
                          background: `linear-gradient(180deg, ${activeLevel.skyTop} 0%, ${activeLevel.skyHorizon} 100%)`,
                        }}
                      />
                      <div className="text-left min-w-0">
                        <div className="font-display font-bold text-sm text-white leading-tight truncate tabular-nums">
                          {String(activeLevel.levelNumber).padStart(2, '0')}. {activeLevel.name}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-tight truncate">
                          {activeLevel.environmentLabel}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-amber-400 whitespace-nowrap shrink-0">
                      Change
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepLevel(1)}
                    className="w-11 h-11 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    aria-label="Next level"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Car Paint Livery Swatches */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span className="font-medium text-slate-300">Car Livery</span>
                  <span className="text-slate-200">{CAR_LIVERIES[liveryIndex].name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {CAR_LIVERIES.map((liv, idx) => {
                    const active = idx === liveryIndex;
                    return (
                      <button
                        key={liv.id}
                        type="button"
                        onClick={() => handleSelectLivery(idx)}
                        className={`flex-1 h-11 rounded-xl border transition-transform cursor-pointer flex items-center justify-center ${
                          active ? 'border-white scale-[1.03]' : 'border-white/15 opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: liv.swatch }}
                        title={liv.name}
                        aria-label={`Select ${liv.name} livery`}
                      >
                        <span
                          className="w-2.5 h-6 rounded-xs border border-black/20"
                          style={{ backgroundColor: liv.accentSwatch }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Start CTA */}
              <div className="flex flex-col items-stretch md:items-end justify-center">
                <button
                  type="button"
                  onClick={handleStartRace}
                  className="px-7 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white font-display font-bold text-base tracking-wide transition-all flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>Start Level {activeLevel.levelNumber}</span>
                </button>
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-400">
              <span>W / A / S / D or Arrows to Drive</span>
              <span>Space to Drift · Shift for Nitro · C Camera · R Reset · P Pause</span>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE RACING HUD (Zero Center Occlusion) */}
      {isDrivingHudVisible && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
          {/* Top Strip */}
          <div className="flex items-start justify-between gap-4">
            <div className="bg-[#0a0e16]/85 border border-white/12 rounded-xl px-4 py-3 flex items-center gap-5">
              <div>
                <div className="text-[10px] font-medium text-amber-400 leading-none mb-1 tabular-nums">
                  Lvl {String(activeLevel.levelNumber).padStart(2, '0')}/50
                </div>
                <div className="font-display text-2xl font-bold text-white leading-none tabular-nums">
                  {ordinal(telemetry.position)}
                  <span className="text-sm font-medium text-slate-400"> / {telemetry.totalRacers}</span>
                </div>
              </div>

              <div className="w-px h-8 bg-white/10" aria-hidden="true" />

              <div>
                <div className="text-[10px] font-medium text-slate-400 leading-none mb-1">Lap</div>
                <div className="font-display text-2xl font-bold text-white leading-none tabular-nums">
                  {telemetry.lap}
                  <span className="text-sm font-medium text-slate-400"> / {telemetry.totalLaps}</span>
                </div>
              </div>

              <div className="hidden sm:block w-px h-8 bg-white/10" aria-hidden="true" />

              <div className="hidden sm:flex items-center gap-4 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400 leading-none mb-1">Current</div>
                  <div className="font-display font-semibold text-slate-100 tabular-nums">
                    {formatLapTime(telemetry.currentLapMs)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 leading-none mb-1">Best</div>
                  <div className="font-display font-semibold text-amber-400 tabular-nums">
                    {formatLapTime(telemetry.bestLapMs)}
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden sm:block">
              <Minimap
                points={minimapPoints}
                racers={telemetry.minimapRacers}
                circuitName={`${String(activeLevel.levelNumber).padStart(2, '0')} · ${activeLevel.name}`}
              />
            </div>
          </div>

          {/* Center Warnings */}
          <div className="flex flex-col items-center justify-center">
            {telemetry.phase === 'countdown' && (
              <div className="bg-[#0a0e16]/88 border border-white/15 rounded-2xl px-8 py-5 text-center">
                <div className="text-[11px] font-medium text-slate-300 mb-2">
                  Level {activeLevel.levelNumber} · {activeLevel.name} · {activeLevel.environmentLabel}
                </div>
                <div className="flex items-center justify-center gap-3 mb-2">
                  {[1, 2, 3].map((idx) => {
                    const isGo = telemetry.countdownValue === 0;
                    const litRed = !isGo && idx <= 4 - telemetry.countdownValue;
                    const colorClass = isGo
                      ? 'bg-emerald-500 border-emerald-300'
                      : litRed
                        ? 'bg-red-500 border-red-300'
                        : 'bg-slate-800 border-slate-700';
                    return <div key={idx} className={`w-5 h-5 rounded-full border ${colorClass}`} />;
                  })}
                </div>
                <div
                  className={`font-display text-5xl font-extrabold tracking-tight tabular-nums ${
                    telemetry.countdownValue === 0 ? 'text-emerald-400' : 'text-white'
                  }`}
                >
                  {telemetry.countdownValue === 0 ? 'GO!' : telemetry.countdownValue}
                </div>
              </div>
            )}

            {telemetry.phase === 'racing' && telemetry.wrongWay && (
              <div className="bg-red-600/95 border border-red-300/40 rounded-xl px-5 py-2.5 text-center">
                <div className="font-display text-lg font-bold text-white tracking-wide">Wrong Way</div>
                <div className="text-xs text-red-100">Turn around or press R to reset</div>
              </div>
            )}
          </div>

          {/* Bottom HUD Row */}
          <div className="flex items-end justify-between gap-4">
            {isTouchDevice ? (
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={() => setTouchControl('left', true)}
                  onPointerUp={() => setTouchControl('left', false)}
                  onPointerLeave={() => setTouchControl('left', false)}
                  onPointerCancel={() => setTouchControl('left', false)}
                  className="w-14 h-14 rounded-xl bg-[#0a0e16]/85 border border-white/15 text-white font-display font-bold text-lg active:bg-white/20"
                  aria-label="Steer Left"
                >
                  L
                </button>
                <button
                  type="button"
                  onPointerDown={() => setTouchControl('right', true)}
                  onPointerUp={() => setTouchControl('right', false)}
                  onPointerLeave={() => setTouchControl('right', false)}
                  onPointerCancel={() => setTouchControl('right', false)}
                  className="w-14 h-14 rounded-xl bg-[#0a0e16]/85 border border-white/15 text-white font-display font-bold text-lg active:bg-white/20"
                  aria-label="Steer Right"
                >
                  R
                </button>
              </div>
            ) : (
              <div className="hidden lg:block w-[224px]" />
            )}

            {/* Collapsible Bottom-Center Control Dock */}
            <div className="pointer-events-auto flex flex-col items-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#0a0e16]/85 border border-b-0 border-white/12 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
              </button>

              {!dockCollapsed && (
                <div className="bg-[#0a0e16]/88 border border-white/12 rounded-xl px-2.5 py-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCycleCamera}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-slate-300" />
                    <span>Camera: {CAMERA_LABELS[cameraMode]}</span>
                  </button>

                  <div className="w-px h-5 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={handleResetCar}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>{muted ? 'Muted' : 'Sound'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {telemetry.phase === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{telemetry.phase === 'paused' ? 'Resume' : 'Pause'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-end gap-3">
              {isTouchDevice && (
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => setTouchControl('brake', true)}
                    onPointerUp={() => setTouchControl('brake', false)}
                    onPointerLeave={() => setTouchControl('brake', false)}
                    onPointerCancel={() => setTouchControl('brake', false)}
                    className="w-13 h-14 rounded-xl bg-[#0a0e16]/85 border border-white/15 text-red-400 font-display font-bold text-xs active:bg-red-500/20"
                  >
                    BRK
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setTouchControl('boost', true)}
                    onPointerUp={() => setTouchControl('boost', false)}
                    onPointerLeave={() => setTouchControl('boost', false)}
                    onPointerCancel={() => setTouchControl('boost', false)}
                    className="w-13 h-14 rounded-xl bg-[#0a0e16]/85 border border-sky-400/35 text-sky-400 flex items-center justify-center active:bg-sky-500/20"
                    aria-label="Nitro Boost"
                  >
                    <Zap className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setTouchControl('throttle', true)}
                    onPointerUp={() => setTouchControl('throttle', false)}
                    onPointerLeave={() => setTouchControl('throttle', false)}
                    onPointerCancel={() => setTouchControl('throttle', false)}
                    className="w-14 h-14 rounded-xl bg-red-600/90 border border-red-400/40 text-white font-display font-bold text-xs active:bg-red-500"
                  >
                    GAS
                  </button>
                </div>
              )}

              <div className="hidden sm:block">
                <Speedometer
                  speedKmh={telemetry.speedKmh}
                  rpmRatio={telemetry.rpmRatio}
                  gear={telemetry.gear}
                  nitro={telemetry.nitro}
                  isBoosting={telemetry.isBoosting}
                  isDrifting={telemetry.isDrifting}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {telemetry.phase === 'paused' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#060910]/70 p-4">
          <div className="w-full max-w-sm bg-[#0c111d] border border-white/15 rounded-2xl p-6">
            <h2 className="font-display text-2xl font-bold text-white mb-1">Race Paused</h2>
            <p className="text-xs text-slate-400 mb-5">
              Level {activeLevel.levelNumber}: {activeLevel.name} · Lap {telemetry.lap} of {telemetry.totalLaps}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Resume Race
              </button>
              <button
                type="button"
                onClick={handleStartRace}
                className="w-full py-3 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
              >
                Restart Level
              </button>
              <button
                type="button"
                onClick={() => {
                  handleReturnMenu();
                  setLevelModalOpen(true);
                }}
                className="w-full py-3 rounded-xl bg-transparent border border-white/12 hover:bg-white/8 text-slate-300 font-medium text-sm transition-colors cursor-pointer"
              >
                Browse All 50 Levels
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RACE FINISHED PODIUM OVERLAY */}
      {telemetry.phase === 'finished' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#060910]/65 p-4">
          <div className="w-full max-w-md bg-[#0c111d]/95 border border-white/15 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs font-medium text-amber-400 mb-1">
                  Level {activeLevel.levelNumber} Complete · {activeLevel.name}
                </div>
                <h2 className="font-display text-3xl font-extrabold text-white leading-none">
                  Finished {ordinal(telemetry.position)}
                </h2>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-amber-400" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3.5 border-y border-white/10 mb-4">
              <div>
                <div className="text-[11px] text-slate-400">Total Race Time</div>
                <div className="font-display text-xl font-bold text-white tabular-nums mt-0.5">
                  {formatLapTime(telemetry.raceTimeMs)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Best Lap</div>
                <div className="font-display text-xl font-bold text-amber-400 tabular-nums mt-0.5">
                  {formatLapTime(telemetry.bestLapMs)}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 mb-5">
              {telemetry.standings.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                    s.isPlayer ? 'bg-white/10 text-white font-semibold' : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold w-6 text-slate-400 tabular-nums">{s.position}.</span>
                    <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: s.color }} />
                    <span>{s.name}</span>
                  </div>
                  <span className="font-display text-xs tabular-nums text-slate-400">
                    {s.finishTimeMs !== null ? formatLapTime(s.finishTimeMs) : 'Racing'}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleNextLevelAndStart}
                className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display font-bold text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {levelNumber < LEVELS.length
                    ? `Next Level: ${String(levelNumber + 1).padStart(2, '0')}. ${getLevel(levelNumber + 1).name}`
                    : 'Play Again from Level 01'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStartRace}
                  className="py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
                >
                  Replay Level
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleReturnMenu();
                    setLevelModalOpen(true);
                  }}
                  className="py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
                >
                  All 50 Levels
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 50-LEVEL CHAMPIONSHIP SELECTOR MODAL */}
      {levelModalOpen && (
        <LevelSelectorModal
          currentLevel={levelNumber}
          records={records}
          onSelectLevel={handleSelectLevel}
          onClose={() => setLevelModalOpen(false)}
        />
      )}
    </div>
  );
}
