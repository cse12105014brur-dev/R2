export type BiomeStyle =
  | 'pine'
  | 'palm'
  | 'mesa'
  | 'snow'
  | 'sakura'
  | 'autumn'
  | 'volcanic'
  | 'cybercity'
  | 'savanna'
  | 'crystals';

export type LiquidType = 'none' | 'ocean' | 'lava' | 'ice' | 'lagoon';

export type CameraMode = 'chase' | 'hood' | 'far';

export type RacePhase = 'menu' | 'countdown' | 'racing' | 'paused' | 'finished';

export interface CarLivery {
  id: string;
  name: string;
  primaryHex: number;
  accentHex: number;
  swatch: string;
  accentSwatch: string;
}

export interface LevelDefinition {
  levelNumber: number; // 1..50
  tier: number; // 1..5
  tierName: string;
  name: string;
  location: string;
  environmentLabel: string;
  biome: BiomeStyle;
  isNight: boolean;
  hasStars: boolean;
  laps: number;
  roadWidth: number;
  aiDifficulty: number; // ~0.84..1.05
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  groundColor: number;
  groundAccent: number;
  asphaltColor: string;
  laneLineColor: string;
  kerbPrimary: string;
  kerbSecondary: string;
  propPrimaryHex: number;
  propSecondaryHex: number;
  rockHex: number;
  liquidType: LiquidType;
  waterLevel: number | null;
  terrainStyle: 'hills' | 'coastal' | 'canyon' | 'crater' | 'flat';
  controlPoints: [number, number, number][];
  lengthMeters: number;
}

export interface LevelRecord {
  completed: boolean;
  bestPosition: number | null;
  bestLapMs: number | null;
}

export interface MinimapPoint {
  x: number;
  z: number;
}

export interface RacerMinimapPos {
  id: string;
  x: number;
  z: number;
  heading: number;
  color: string;
  isPlayer: boolean;
}

export interface RaceStanding {
  id: string;
  name: string;
  color: string;
  isPlayer: boolean;
  position: number;
  totalProgress: number;
  finished: boolean;
  finishTimeMs: number | null;
}

export interface RaceTelemetry {
  levelNumber: number;
  phase: RacePhase;
  countdownValue: number;
  speedKmh: number;
  rpmRatio: number;
  gear: number;
  nitro: number;
  isBoosting: boolean;
  isDrifting: boolean;
  offTrack: boolean;
  wrongWay: boolean;
  lap: number;
  totalLaps: number;
  position: number;
  totalRacers: number;
  raceTimeMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  lastLapMs: number | null;
  standings: RaceStanding[];
  minimapRacers: RacerMinimapPos[];
}

export interface ControlInputState {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  boost: boolean;
}

export const CAR_LIVERIES: CarLivery[] = [
  {
    id: 'rosso',
    name: 'Rosso Corsa',
    primaryHex: 0xd92626,
    accentHex: 0xf8fafc,
    swatch: '#D92626',
    accentSwatch: '#F8FAFC',
  },
  {
    id: 'cobalt',
    name: 'Apex Cobalt',
    primaryHex: 0x1d63dc,
    accentHex: 0xf59e0b,
    swatch: '#1D63DC',
    accentSwatch: '#F59E0B',
  },
  {
    id: 'solar',
    name: 'Solar Amber',
    primaryHex: 0xea8c12,
    accentHex: 0x111827,
    swatch: '#EA8C12',
    accentSwatch: '#111827',
  },
  {
    id: 'emerald',
    name: 'British GT',
    primaryHex: 0x0f7653,
    accentHex: 0xfbbf24,
    swatch: '#0F7653',
    accentSwatch: '#FBBF24',
  },
];

export const RIVAL_CONFIGS = [
  { id: 'ai-1', name: 'M. Sato', primaryHex: 0x2563eb, accentHex: 0x38bdf8, swatch: '#2563EB', baseSkill: 0.96 },
  { id: 'ai-2', name: 'L. Moreau', primaryHex: 0xf59e0b, accentHex: 0x18181b, swatch: '#F59E0B', baseSkill: 0.92 },
  { id: 'ai-3', name: 'E. Conti', primaryHex: 0xe2e8f0, accentHex: 0xdc2626, swatch: '#E2E8F0', baseSkill: 0.88 },
];
