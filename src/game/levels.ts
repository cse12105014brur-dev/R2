import { BiomeStyle, LevelDefinition, LiquidType } from './types';

export interface TierMeta {
  tier: number;
  name: string;
  rangeLabel: string;
}

export const TIERS: TierMeta[] = [
  { tier: 1, name: 'World Tour', rangeLabel: 'Levels 1–10' },
  { tier: 2, name: 'Horizon Series', rangeLabel: 'Levels 11–20' },
  { tier: 3, name: 'Elemental Cup', rangeLabel: 'Levels 21–30' },
  { tier: 4, name: 'Midnight GT', rangeLabel: 'Levels 31–40' },
  { tier: 5, name: 'Apex Championship', rangeLabel: 'Levels 41–50' },
];

interface LevelSeedSpec {
  name: string;
  location: string;
  env: string;
  biome: BiomeStyle;
  isNight: boolean;
  hasStars: boolean;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogHex: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ground: number;
  groundAccent: number;
  asphalt: string;
  lane: string;
  kerbA: string;
  kerbB: string;
  propA: number;
  propB: number;
  rock: number;
  liquid: LiquidType;
  waterLevel: number | null;
  terrain: LevelDefinition['terrainStyle'];
  elevScale: number;
}

// 50 completely distinct handcrafted racing environments across 10 biomes, multiple times of day, weather moods, and color worlds
const LEVEL_SPECS: LevelSeedSpec[] = [
  // TIER 1: WORLD TOUR (1–10)
  {
    name: 'Alpine Pass', location: 'Swiss Highlands', env: 'Crisp Alpine Daylight', biome: 'pine',
    isNight: false, hasStars: false, skyTop: '#1d4f91', skyMid: '#68a4d9', skyHorizon: '#cfe4f5',
    fogHex: 0xc5dcf0, fogDensity: 0.0018, sunColor: 0xfff3d6, sunIntensity: 2.35, sunPos: [140, 180, 90],
    hemiSky: 0x8cc2f0, hemiGround: 0x3b593f, hemiIntensity: 0.95, ground: 0x3b6941, groundAccent: 0x2a4f30,
    asphalt: '#252930', lane: 'rgba(248,250,252,0.48)', kerbA: '#dc2626', kerbB: '#f1f5f9',
    propA: 0x4a3525, propB: 0x245233, rock: 0x646e78, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 6.0,
  },
  {
    name: 'Amalfi Corniche', location: 'Italian Coast', env: 'Mediterranean Sunset', biome: 'palm',
    isNight: false, hasStars: false, skyTop: '#1c2541', skyMid: '#7c4d6b', skyHorizon: '#f4a261',
    fogHex: 0xd99066, fogDensity: 0.002, sunColor: 0xffb36b, sunIntensity: 2.5, sunPos: [-180, 80, 120],
    hemiSky: 0xe69f73, hemiGround: 0x2c3e4c, hemiIntensity: 0.9, ground: 0x5c6f48, groundAccent: 0x7d6b48,
    asphalt: '#282a32', lane: 'rgba(254,243,199,0.52)', kerbA: '#ea580c', kerbB: '#fef3c7',
    propA: 0x6b4f35, propB: 0x3b6e3c, rock: 0x7d7468, liquid: 'ocean', waterLevel: -2.4, terrain: 'coastal', elevScale: 4.5,
  },
  {
    name: 'Red Rock Loop', location: 'Utah Canyonlands', env: 'Sunlit Sandstone Canyon', biome: 'mesa',
    isNight: false, hasStars: false, skyTop: '#1f4b78', skyMid: '#73a5c6', skyHorizon: '#e9c89f',
    fogHex: 0xe2c39a, fogDensity: 0.0018, sunColor: 0xffe4b5, sunIntensity: 2.55, sunPos: [160, 145, -110],
    hemiSky: 0x99c2e0, hemiGround: 0x8f5b3c, hemiIntensity: 0.92, ground: 0xb97b4c, groundAccent: 0x915431,
    asphalt: '#2f2927', lane: 'rgba(251,191,36,0.58)', kerbA: '#c2410c', kerbB: '#fde68a',
    propA: 0x8c4a2b, propB: 0x5d7a3c, rock: 0x9b5a36, liquid: 'none', waterLevel: null, terrain: 'canyon', elevScale: 6.5,
  },
  {
    name: 'Kyoto Blossom', location: 'Arashiyama Ridge', env: 'Spring Sakura Morning', biome: 'sakura',
    isNight: false, hasStars: false, skyTop: '#3b6ea5', skyMid: '#9bc4e2', skyHorizon: '#f8dce4',
    fogHex: 0xeed8e0, fogDensity: 0.0019, sunColor: 0xfff0f5, sunIntensity: 2.25, sunPos: [120, 140, 140],
    hemiSky: 0xf4c6d7, hemiGround: 0x456347, hemiIntensity: 0.95, ground: 0x4d7448, groundAccent: 0x6f8c56,
    asphalt: '#262932', lane: 'rgba(255,255,255,0.5)', kerbA: '#ec4899', kerbB: '#fff1f2',
    propA: 0x4b362b, propB: 0xf4a5c1, rock: 0x6b7280, liquid: 'lagoon', waterLevel: -2.8, terrain: 'hills', elevScale: 5.0,
  },
  {
    name: 'Nordkapp Drift', location: 'Arctic Norway', env: 'Glacial Snowfield', biome: 'snow',
    isNight: false, hasStars: false, skyTop: '#243b55', skyMid: '#6b8eae', skyHorizon: '#dbeafe',
    fogHex: 0xcfe0f2, fogDensity: 0.0022, sunColor: 0xe6f2ff, sunIntensity: 2.2, sunPos: [-120, 110, 150],
    hemiSky: 0xb8d8f8, hemiGround: 0x6e8499, hemiIntensity: 1.0, ground: 0xd8e4f0, groundAccent: 0xb2c7dc,
    asphalt: '#323a46', lane: 'rgba(125,211,252,0.55)', kerbA: '#0284c7', kerbB: '#f8fafc',
    propA: 0x3b3634, propB: 0xdcebf7, rock: 0x64748b, liquid: 'ice', waterLevel: -2.2, terrain: 'hills', elevScale: 5.5,
  },
  {
    name: 'Vermont Gold', location: 'New England Forest', env: 'Crisp Autumn Foliage', biome: 'autumn',
    isNight: false, hasStars: false, skyTop: '#2c537a', skyMid: '#7fa4c2', skyHorizon: '#f2d3a8',
    fogHex: 0xe5c79e, fogDensity: 0.0019, sunColor: 0xffe0a3, sunIntensity: 2.4, sunPos: [170, 115, 80],
    hemiSky: 0xd6b88d, hemiGround: 0x5c4228, hemiIntensity: 0.92, ground: 0x6c5a32, groundAccent: 0x8f5b28,
    asphalt: '#26272b', lane: 'rgba(253,224,71,0.55)', kerbA: '#b91c1c', kerbB: '#fde047',
    propA: 0x4e3629, propB: 0xd96b27, rock: 0x6d6861, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 5.8,
  },
  {
    name: 'Serengeti Sprint', location: 'East African Plains', env: 'Golden Savanna Noon', biome: 'savanna',
    isNight: false, hasStars: false, skyTop: '#2563a6', skyMid: '#77b3d9', skyHorizon: '#f3dfb8',
    fogHex: 0xe6d2ab, fogDensity: 0.0017, sunColor: 0xfff0c2, sunIntensity: 2.6, sunPos: [90, 210, -70],
    hemiSky: 0xf0d8a8, hemiGround: 0x7c6438, hemiIntensity: 0.95, ground: 0xb39452, groundAccent: 0x8d7236,
    asphalt: '#2c2925', lane: 'rgba(254,240,138,0.5)', kerbA: '#d97706', kerbB: '#fef9c3',
    propA: 0x59422b, propB: 0x5c7333, rock: 0x7a6c5a, liquid: 'none', waterLevel: null, terrain: 'flat', elevScale: 2.8,
  },
  {
    name: 'Neo-Shinjuku Loop', location: 'Tokyo Bay District', env: 'Neon Metropolis Night', biome: 'cybercity',
    isNight: true, hasStars: true, skyTop: '#050814', skyMid: '#0f172a', skyHorizon: '#1e2948',
    fogHex: 0x11192e, fogDensity: 0.0024, sunColor: 0x60a5fa, sunIntensity: 1.35, sunPos: [-120, 140, 100],
    hemiSky: 0x38bdf8, hemiGround: 0x1e1b4b, hemiIntensity: 0.85, ground: 0x111520, groundAccent: 0x1e2538,
    asphalt: '#161a24', lane: 'rgba(56,189,248,0.68)', kerbA: '#06b6d4', kerbB: '#f43f5e',
    propA: 0x1e293b, propB: 0x38bdf8, rock: 0x334155, liquid: 'ocean', waterLevel: -2.6, terrain: 'flat', elevScale: 2.5,
  },
  {
    name: 'Caldera Rim', location: 'Icelandic Highlands', env: 'Volcanic Basalt Dusk', biome: 'volcanic',
    isNight: true, hasStars: false, skyTop: '#160d14', skyMid: '#4a1d1f', skyHorizon: '#b84323',
    fogHex: 0x6e2819, fogDensity: 0.0025, sunColor: 0xff6b35, sunIntensity: 2.1, sunPos: [150, 75, -130],
    hemiSky: 0xd95b38, hemiGround: 0x261515, hemiIntensity: 0.85, ground: 0x2a2426, groundAccent: 0x45241e,
    asphalt: '#1e1c20', lane: 'rgba(251,146,60,0.65)', kerbA: '#f97316', kerbB: '#18181b',
    propA: 0x272329, propB: 0xff5722, rock: 0x383238, liquid: 'lava', waterLevel: -2.2, terrain: 'crater', elevScale: 6.2,
  },
  {
    name: 'Aether Basin', location: 'Prism Valley', env: 'Twilight Crystal Spire', biome: 'crystals',
    isNight: true, hasStars: true, skyTop: '#0d0c24', skyMid: '#27245c', skyHorizon: '#564385',
    fogHex: 0x32285c, fogDensity: 0.0022, sunColor: 0xc4b5fd, sunIntensity: 1.65, sunPos: [-130, 130, -90],
    hemiSky: 0x818cf8, hemiGround: 0x1f1b38, hemiIntensity: 0.9, ground: 0x23203d, groundAccent: 0x352e59,
    asphalt: '#1a1b2e', lane: 'rgba(167,139,250,0.68)', kerbA: '#8b5cf6', kerbB: '#e0e7ff',
    propA: 0x4c1d95, propB: 0x38bdf8, rock: 0x3b3461, liquid: 'lagoon', waterLevel: -2.6, terrain: 'canyon', elevScale: 5.4,
  },

  // TIER 2: HORIZON SERIES (11–20)
  {
    name: 'Emerald Fjord', location: 'Scottish Lochs', env: 'Misty Highland Overcast', biome: 'pine',
    isNight: false, hasStars: false, skyTop: '#3e5163', skyMid: '#7d92a3', skyHorizon: '#bccbd6',
    fogHex: 0xb0c2cf, fogDensity: 0.0028, sunColor: 0xeef6ff, sunIntensity: 1.85, sunPos: [90, 140, 150],
    hemiSky: 0xaabccc, hemiGround: 0x2f4738, hemiIntensity: 1.05, ground: 0x2f543e, groundAccent: 0x446348,
    asphalt: '#22272e', lane: 'rgba(226,232,240,0.52)', kerbA: '#10b981', kerbB: '#f8fafc',
    propA: 0x3d2f24, propB: 0x1e4735, rock: 0x525e66, liquid: 'ocean', waterLevel: -2.2, terrain: 'coastal', elevScale: 5.5,
  },
  {
    name: 'Bora Lagoon', location: 'South Pacific Atoll', env: 'Turquoise Tropical Noon', biome: 'palm',
    isNight: false, hasStars: false, skyTop: '#0369a1', skyMid: '#38bdf8', skyHorizon: '#bae6fd',
    fogHex: 0xa5dff9, fogDensity: 0.0016, sunColor: 0xfffbeb, sunIntensity: 2.65, sunPos: [60, 220, 80],
    hemiSky: 0x7dd3fc, hemiGround: 0xc9b484, hemiIntensity: 1.0, ground: 0xd9c79e, groundAccent: 0x628c4a,
    asphalt: '#2c3138', lane: 'rgba(255,255,255,0.58)', kerbA: '#0ea5e9', kerbB: '#fef9c3',
    propA: 0x75593c, propB: 0x2c7a3b, rock: 0x9ca3af, liquid: 'lagoon', waterLevel: -2.0, terrain: 'coastal', elevScale: 3.2,
  },
  {
    name: 'Sahara Erg', location: 'Moroccan Dunes', env: 'Ochre Sandstorm Haze', biome: 'mesa',
    isNight: false, hasStars: false, skyTop: '#9a5b25', skyMid: '#d49a59', skyHorizon: '#f2d399',
    fogHex: 0xe3be82, fogDensity: 0.0029, sunColor: 0xffd996, sunIntensity: 2.4, sunPos: [-160, 120, -80],
    hemiSky: 0xf2c98a, hemiGround: 0x9e6a38, hemiIntensity: 0.95, ground: 0xd6a463, groundAccent: 0xbd8642,
    asphalt: '#332c26', lane: 'rgba(255,237,213,0.52)', kerbA: '#d97706', kerbB: '#fffbeb',
    propA: 0xa86f38, propB: 0x806233, rock: 0xa67341, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 5.0,
  },
  {
    name: 'Hokkaido Frost', location: 'Sapporo Mountain', env: 'Rose-Pink Winter Dawn', biome: 'snow',
    isNight: false, hasStars: false, skyTop: '#323f63', skyMid: '#8a7ca8', skyHorizon: '#f5c7b8',
    fogHex: 0xe3bec0, fogDensity: 0.0022, sunColor: 0xffcbb8, sunIntensity: 2.15, sunPos: [180, 65, 90],
    hemiSky: 0xe5b8c9, hemiGround: 0x73839c, hemiIntensity: 0.95, ground: 0xe3e8f2, groundAccent: 0xc2cde0,
    asphalt: '#2f3442', lane: 'rgba(244,114,182,0.55)', kerbA: '#db2777', kerbB: '#f8fafc',
    propA: 0x42383a, propB: 0xf2e4ed, rock: 0x757b8c, liquid: 'ice', waterLevel: -2.4, terrain: 'hills', elevScale: 6.4,
  },
  {
    name: 'Yoshino Twilight', location: 'Nara Hills', env: 'Blossom Dusk Glow', biome: 'sakura',
    isNight: true, hasStars: true, skyTop: '#16112e', skyMid: '#4c2659', skyHorizon: '#c95f7a',
    fogHex: 0x6e3154, fogDensity: 0.0023, sunColor: 0xff8fab, sunIntensity: 1.75, sunPos: [-160, 60, -110],
    hemiSky: 0xd97598, hemiGround: 0x261d33, hemiIntensity: 0.85, ground: 0x2f283d, groundAccent: 0x4a334d,
    asphalt: '#1c1926', lane: 'rgba(249,168,212,0.65)', kerbA: '#f472b6', kerbB: '#1f2937',
    propA: 0x3b2530, propB: 0xf9a8d4, rock: 0x474159, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 5.8,
  },
  {
    name: 'Bavarian Maple', location: 'Black Forest', env: 'Amber Sunset Woods', biome: 'autumn',
    isNight: false, hasStars: false, skyTop: '#2a223b', skyMid: '#8a4648', skyHorizon: '#f29f58',
    fogHex: 0xd48350, fogDensity: 0.0021, sunColor: 0xff9a44, sunIntensity: 2.35, sunPos: [-180, 65, 100],
    hemiSky: 0xe6955a, hemiGround: 0x452d1d, hemiIntensity: 0.88, ground: 0x5c3e26, groundAccent: 0x7d3a24,
    asphalt: '#242126', lane: 'rgba(251,191,36,0.58)', kerbA: '#dc2626', kerbB: '#fcd34d',
    propA: 0x3d281c, propB: 0xc2410c, rock: 0x59524c, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 6.2,
  },
  {
    name: 'Kilimanjaro Dawn', location: 'Tanzanian Steppe', env: 'Peach Savanna Sunrise', biome: 'savanna',
    isNight: false, hasStars: false, skyTop: '#293e66', skyMid: '#8c7284', skyHorizon: '#f7c188',
    fogHex: 0xe8b587, fogDensity: 0.002, sunColor: 0xffba75, sunIntensity: 2.4, sunPos: [190, 58, 70],
    hemiSky: 0xebb588, hemiGround: 0x59452c, hemiIntensity: 0.9, ground: 0x997947, groundAccent: 0x755930,
    asphalt: '#2b2724', lane: 'rgba(253,186,116,0.55)', kerbA: '#ea580c', kerbB: '#ffedd5',
    propA: 0x4f3822, propB: 0x6b7c32, rock: 0x735c49, liquid: 'none', waterLevel: null, terrain: 'flat', elevScale: 3.4,
  },
  {
    name: 'Marina Skyline', location: 'Singapore Harbor', env: 'Emerald Cyber Harbor', biome: 'cybercity',
    isNight: true, hasStars: true, skyTop: '#041217', skyMid: '#0b2c36', skyHorizon: '#164e63',
    fogHex: 0x0e3340, fogDensity: 0.0023, sunColor: 0x34d399, sunIntensity: 1.4, sunPos: [110, 150, -100],
    hemiSky: 0x2dd4bf, hemiGround: 0x0f1f24, hemiIntensity: 0.88, ground: 0x0d1b20, groundAccent: 0x162d36,
    asphalt: '#141d21', lane: 'rgba(52,211,153,0.7)', kerbA: '#10b981', kerbB: '#e2e8f0',
    propA: 0x172a33, propB: 0x10b981, rock: 0x1e3a42, liquid: 'ocean', waterLevel: -2.4, terrain: 'coastal', elevScale: 2.8,
  },
  {
    name: 'Etna Obsidian', location: 'Sicilian Volcano', env: 'Smoldering Ash Noon', biome: 'volcanic',
    isNight: false, hasStars: false, skyTop: '#2b292e', skyMid: '#595052', skyHorizon: '#9e6b59',
    fogHex: 0x875f54, fogDensity: 0.0025, sunColor: 0xffaa7a, sunIntensity: 2.1, sunPos: [140, 130, 110],
    hemiSky: 0xb08274, hemiGround: 0x2e2321, hemiIntensity: 0.85, ground: 0x383233, groundAccent: 0x573b32,
    asphalt: '#222024', lane: 'rgba(251,146,60,0.6)', kerbA: '#ef4444', kerbB: '#f59e0b',
    propA: 0x2e2829, propB: 0xea580c, rock: 0x453d3d, liquid: 'lava', waterLevel: -2.5, terrain: 'crater', elevScale: 6.8,
  },
  {
    name: 'Emerald Cavern', location: 'Jade Rift', env: 'Bioluminescent Jade Mist', biome: 'crystals',
    isNight: true, hasStars: true, skyTop: '#061a14', skyMid: '#123d32', skyHorizon: '#236e5b',
    fogHex: 0x184f41, fogDensity: 0.0024, sunColor: 0x6ee7b7, sunIntensity: 1.65, sunPos: [-110, 145, 110],
    hemiSky: 0x34d399, hemiGround: 0x0d2620, hemiIntensity: 0.92, ground: 0x14332a, groundAccent: 0x1e4d3f,
    asphalt: '#162420', lane: 'rgba(110,231,183,0.68)', kerbA: '#10b981', kerbB: '#064e3b',
    propA: 0x065f46, propB: 0x34d399, rock: 0x1d4037, liquid: 'lagoon', waterLevel: -2.5, terrain: 'canyon', elevScale: 5.6,
  },

  // TIER 3: ELEMENTAL CUP (21–30)
  {
    name: 'Banff Glacier', location: 'Canadian Rockies', env: 'Turquoise Alpine Lake', biome: 'pine',
    isNight: false, hasStars: false, skyTop: '#164e63', skyMid: '#38a3c7', skyHorizon: '#cffafe',
    fogHex: 0xbdebf5, fogDensity: 0.0017, sunColor: 0xffffff, sunIntensity: 2.45, sunPos: [130, 190, -80],
    hemiSky: 0x9ee6f5, hemiGround: 0x2d4f41, hemiIntensity: 0.98, ground: 0x35614d, groundAccent: 0x4c785c,
    asphalt: '#242930', lane: 'rgba(255,255,255,0.55)', kerbA: '#0891b2', kerbB: '#f8fafc',
    propA: 0x423326, propB: 0x1a4a3a, rock: 0x6b7b85, liquid: 'lagoon', waterLevel: -2.3, terrain: 'coastal', elevScale: 6.4,
  },
  {
    name: 'Miami Causeway', location: 'Biscayne Bay', env: 'Pastel Sunset Palms', biome: 'palm',
    isNight: false, hasStars: false, skyTop: '#312e81', skyMid: '#a855f7', skyHorizon: '#fb7185',
    fogHex: 0xd96b96, fogDensity: 0.002, sunColor: 0xff9eb5, sunIntensity: 2.35, sunPos: [-170, 75, -90],
    hemiSky: 0xf472b6, hemiGround: 0x2e2a4a, hemiIntensity: 0.9, ground: 0x73635c, groundAccent: 0x5c7356,
    asphalt: '#242230', lane: 'rgba(253,164,175,0.62)', kerbA: '#ec4899', kerbB: '#38bdf8',
    propA: 0x5c4338, propB: 0x2f6e49, rock: 0x6e6573, liquid: 'ocean', waterLevel: -2.1, terrain: 'coastal', elevScale: 2.6,
  },
  {
    name: 'Atacama Salt', location: 'Chilean Altiplano', env: 'High-Altitude White Flats', biome: 'mesa',
    isNight: false, hasStars: false, skyTop: '#172554', skyMid: '#2563eb', skyHorizon: '#bfdbfe',
    fogHex: 0xc2d8f2, fogDensity: 0.0015, sunColor: 0xfffdf5, sunIntensity: 2.7, sunPos: [70, 230, 60],
    hemiSky: 0x93c5fd, hemiGround: 0xa89f91, hemiIntensity: 1.0, ground: 0xd9d2c5, groundAccent: 0xbda88e,
    asphalt: '#2e2d2b', lane: 'rgba(255,255,255,0.6)', kerbA: '#2563eb', kerbB: '#f8fafc',
    propA: 0x9e6340, propB: 0x6c7540, rock: 0x8f745c, liquid: 'ice', waterLevel: -2.6, terrain: 'flat', elevScale: 3.0,
  },
  {
    name: 'Lapland Aurora', location: 'Finnish Arctic', env: 'Northern Lights Snow Night', biome: 'snow',
    isNight: true, hasStars: true, skyTop: '#030d14', skyMid: '#0c3b3d', skyHorizon: '#2dd4bf',
    fogHex: 0x134247, fogDensity: 0.0022, sunColor: 0x5eead4, sunIntensity: 1.55, sunPos: [-140, 120, 90],
    hemiSky: 0x2dd4bf, hemiGround: 0x1d3542, hemiIntensity: 0.9, ground: 0x8fb0bf, groundAccent: 0x5e8296,
    asphalt: '#1e2b33', lane: 'rgba(94,234,212,0.7)', kerbA: '#14b8a6', kerbB: '#e2e8f0',
    propA: 0x283238, propB: 0xa7d8de, rock: 0x475e6b, liquid: 'ice', waterLevel: -2.3, terrain: 'hills', elevScale: 5.2,
  },
  {
    name: 'Fuji Mist', location: 'Hakone Turnpike', env: 'Foggy Cherry Highlands', biome: 'sakura',
    isNight: false, hasStars: false, skyTop: '#475569', skyMid: '#94a3b8', skyHorizon: '#e2d4dc',
    fogHex: 0xd9ccd4, fogDensity: 0.0027, sunColor: 0xfff1f2, sunIntensity: 1.95, sunPos: [150, 110, -100],
    hemiSky: 0xd6c7d1, hemiGround: 0x415244, hemiIntensity: 0.98, ground: 0x4b634b, groundAccent: 0x6e7d63,
    asphalt: '#24272e', lane: 'rgba(255,228,230,0.55)', kerbA: '#f43f5e', kerbB: '#f1f5f9',
    propA: 0x3d2e28, propB: 0xfbcfe8, rock: 0x64748b, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 7.0,
  },
  {
    name: 'Nikko Crimson', location: 'Tochigi Pass', env: 'Deep Red Maple Forest', biome: 'autumn',
    isNight: false, hasStars: false, skyTop: '#1e3a5f', skyMid: '#6488a8', skyHorizon: '#f5ccb0',
    fogHex: 0xe3bfa8, fogDensity: 0.002, sunColor: 0xffd5b0, sunIntensity: 2.3, sunPos: [140, 125, -120],
    hemiSky: 0xd9b5a0, hemiGround: 0x4d2a1f, hemiIntensity: 0.9, ground: 0x5c3728, groundAccent: 0x7d3222,
    asphalt: '#232329', lane: 'rgba(254,215,170,0.55)', kerbA: '#991b1b', kerbB: '#fef3c7',
    propA: 0x3d231c, propB: 0xb91c1c, rock: 0x57534e, liquid: 'lagoon', waterLevel: -2.8, terrain: 'hills', elevScale: 6.8,
  },
  {
    name: 'Outback Red', location: 'Uluru Track', env: 'Scorching Ochre Outback', biome: 'savanna',
    isNight: false, hasStars: false, skyTop: '#1d4ed8', skyMid: '#60a5fa', skyHorizon: '#fed7aa',
    fogHex: 0xeec49b, fogDensity: 0.0017, sunColor: 0xffe8c2, sunIntensity: 2.65, sunPos: [-120, 195, -90],
    hemiSky: 0x93c5fd, hemiGround: 0x9a4a2a, hemiIntensity: 0.94, ground: 0xb85832, groundAccent: 0x8f3e20,
    asphalt: '#2e2624', lane: 'rgba(254,240,138,0.58)', kerbA: '#ea580c', kerbB: '#ffffff',
    propA: 0x593420, propB: 0x657a34, rock: 0x8c3b20, liquid: 'none', waterLevel: null, terrain: 'flat', elevScale: 3.5,
  },
  {
    name: 'Seoul Hypergrid', location: 'Gangnam Ring', env: 'Magenta Cyber Midnight', biome: 'cybercity',
    isNight: true, hasStars: true, skyTop: '#0d0417', skyMid: '#260b3d', skyHorizon: '#581c87',
    fogHex: 0x2e0f4a, fogDensity: 0.0024, sunColor: 0xe879f9, sunIntensity: 1.4, sunPos: [-110, 140, -110],
    hemiSky: 0xc084fc, hemiGround: 0x1c0b2e, hemiIntensity: 0.88, ground: 0x140d21, groundAccent: 0x231538,
    asphalt: '#161324', lane: 'rgba(232,121,249,0.72)', kerbA: '#d946ef', kerbB: '#22d3ee',
    propA: 0x1f1636, propB: 0xe879f9, rock: 0x2e224d, liquid: 'none', waterLevel: null, terrain: 'flat', elevScale: 2.6,
  },
  {
    name: 'Kilauea Rift', location: 'Big Island Flow', env: 'Molten Magma Night', biome: 'volcanic',
    isNight: true, hasStars: true, skyTop: '#0f0507', skyMid: '#3b0d11', skyHorizon: '#991b1b',
    fogHex: 0x4f1111, fogDensity: 0.0026, sunColor: 0xff4500, sunIntensity: 2.0, sunPos: [140, 80, 120],
    hemiSky: 0xef4444, hemiGround: 0x1c0b0b, hemiIntensity: 0.85, ground: 0x1f191a, groundAccent: 0x3b1815,
    asphalt: '#1a1719', lane: 'rgba(248,113,113,0.7)', kerbA: '#ef4444', kerbB: '#fbbf24',
    propA: 0x241d1f, propB: 0xff3d00, rock: 0x302729, liquid: 'lava', waterLevel: -2.0, terrain: 'crater', elevScale: 6.4,
  },
  {
    name: 'Sapphire Spire', location: 'Azure Chasm', env: 'Deep Cobalt Crystal Dusk', biome: 'crystals',
    isNight: true, hasStars: true, skyTop: '#050c24', skyMid: '#12295c', skyHorizon: '#2563eb',
    fogHex: 0x17326e, fogDensity: 0.0022, sunColor: 0x60a5fa, sunIntensity: 1.75, sunPos: [130, 130, -110],
    hemiSky: 0x3b82f6, hemiGround: 0x0f1a38, hemiIntensity: 0.92, ground: 0x152242, groundAccent: 0x1e3563,
    asphalt: '#141c30', lane: 'rgba(96,165,250,0.72)', kerbA: '#3b82f6', kerbB: '#e0f2fe',
    propA: 0x1e3a8a, propB: 0x60a5fa, rock: 0x1e2c52, liquid: 'ocean', waterLevel: -2.5, terrain: 'canyon', elevScale: 6.0,
  },

  // TIER 4: MIDNIGHT GT (31–40)
  {
    name: 'Dolomites Dusk', location: 'Northern Italy', env: 'Alpine Alpenglow Dusk', biome: 'pine',
    isNight: false, hasStars: true, skyTop: '#172038', skyMid: '#594263', skyHorizon: '#e08963',
    fogHex: 0xba7563, fogDensity: 0.0021, sunColor: 0xff9466, sunIntensity: 2.2, sunPos: [-190, 52, 80],
    hemiSky: 0xd98a73, hemiGround: 0x26332c, hemiIntensity: 0.85, ground: 0x334736, groundAccent: 0x4c4a3c,
    asphalt: '#22242b', lane: 'rgba(253,186,116,0.58)', kerbA: '#dc2626', kerbB: '#fde68a',
    propA: 0x382820, propB: 0x1e3b29, rock: 0x6e6261, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 7.4,
  },
  {
    name: 'Oahu Moonlight', location: 'Pacific Coastline', env: 'Moonlit Palm Bay', biome: 'palm',
    isNight: true, hasStars: true, skyTop: '#040a17', skyMid: '#0e2240', skyHorizon: '#1d4673',
    fogHex: 0x133052, fogDensity: 0.0023, sunColor: 0xbae6fd, sunIntensity: 1.45, sunPos: [140, 130, 120],
    hemiSky: 0x60a5fa, hemiGround: 0x122624, hemiIntensity: 0.84, ground: 0x22382c, groundAccent: 0x334036,
    asphalt: '#181e29', lane: 'rgba(186,230,253,0.65)', kerbA: '#38bdf8', kerbB: '#f8fafc',
    propA: 0x3d3026, propB: 0x1b4730, rock: 0x3e4b59, liquid: 'ocean', waterLevel: -2.2, terrain: 'coastal', elevScale: 4.2,
  },
  {
    name: 'Mojave Starlight', location: 'Nevada Basin', env: 'Starry Desert Midnight', biome: 'mesa',
    isNight: true, hasStars: true, skyTop: '#080717', skyMid: '#1f183d', skyHorizon: '#4c2c52',
    fogHex: 0x2e1e3d, fogDensity: 0.0023, sunColor: 0xfde68a, sunIntensity: 1.45, sunPos: [-150, 120, -100],
    hemiSky: 0x9d7ec7, hemiGround: 0x2e1f1c, hemiIntensity: 0.82, ground: 0x452c24, groundAccent: 0x331f1a,
    asphalt: '#1c1921', lane: 'rgba(253,224,71,0.68)', kerbA: '#f59e0b', kerbB: '#e2e8f0',
    propA: 0x4a291f, propB: 0x37472a, rock: 0x52342b, liquid: 'none', waterLevel: null, terrain: 'canyon', elevScale: 6.2,
  },
  {
    name: 'Svalbard Blizzard', location: 'Arctic Archipelago', env: 'Whiteout Polar Storm', biome: 'snow',
    isNight: false, hasStars: false, skyTop: '#64748b', skyMid: '#94a3b8', skyHorizon: '#e2e8f0',
    fogHex: 0xd5dee8, fogDensity: 0.0031, sunColor: 0xf1f5f9, sunIntensity: 1.9, sunPos: [100, 110, 140],
    hemiSky: 0xcbd5e1, hemiGround: 0x8599ad, hemiIntensity: 1.05, ground: 0xe6edf5, groundAccent: 0xc5d3e3,
    asphalt: '#343e4d', lane: 'rgba(56,189,248,0.65)', kerbA: '#0284c7', kerbB: '#ef4444',
    propA: 0x3b424d, propB: 0xeaf2fa, rock: 0x738599, liquid: 'ice', waterLevel: -2.1, terrain: 'hills', elevScale: 5.8,
  },
  {
    name: 'Ueno Lanterns', location: 'Tokyo Parkland', env: 'Midnight Sakura Lanterns', biome: 'sakura',
    isNight: true, hasStars: true, skyTop: '#0a0814', skyMid: '#241533', skyHorizon: '#63294d',
    fogHex: 0x3b1a36, fogDensity: 0.0024, sunColor: 0xfda4af, sunIntensity: 1.55, sunPos: [130, 110, -120],
    hemiSky: 0xf472b6, hemiGround: 0x1e1829, hemiIntensity: 0.85, ground: 0x241d2e, groundAccent: 0x3b263d,
    asphalt: '#181621', lane: 'rgba(251,113,133,0.7)', kerbA: '#fb7185', kerbB: '#fef08a',
    propA: 0x2e1f24, propB: 0xfda4af, rock: 0x453b4f, liquid: 'lagoon', waterLevel: -2.6, terrain: 'hills', elevScale: 5.2,
  },
  {
    name: 'Laurentian Fog', location: 'Quebec Mountains', env: 'Misty Gold Autumn Dawn', biome: 'autumn',
    isNight: false, hasStars: false, skyTop: '#47545c', skyMid: '#969c99', skyHorizon: '#e8d8b7',
    fogHex: 0xd9cbb0, fogDensity: 0.0028, sunColor: 0xffe4b5, sunIntensity: 2.0, sunPos: [170, 90, 90],
    hemiSky: 0xd9cdb8, hemiGround: 0x4f3f26, hemiIntensity: 0.96, ground: 0x6b532c, groundAccent: 0x8c6326,
    asphalt: '#252629', lane: 'rgba(250,204,21,0.58)', kerbA: '#ca8a04', kerbB: '#f8fafc',
    propA: 0x473322, propB: 0xeab308, rock: 0x66615b, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 6.4,
  },
  {
    name: 'Namib Dusk', location: 'Skeleton Coast', env: 'Crimson Savanna Twilight', biome: 'savanna',
    isNight: true, hasStars: true, skyTop: '#140c1f', skyMid: '#5c2138', skyHorizon: '#d95d39',
    fogHex: 0x8c3730, fogDensity: 0.0022, sunColor: 0xff7043, sunIntensity: 1.95, sunPos: [-190, 50, -70],
    hemiSky: 0xe06a4a, hemiGround: 0x331c16, hemiIntensity: 0.84, ground: 0x613524, groundAccent: 0x4a2619,
    asphalt: '#211c1e', lane: 'rgba(251,146,60,0.65)', kerbA: '#ea580c', kerbB: '#fde047',
    propA: 0x3b2217, propB: 0x4d5928, rock: 0x5c3224, liquid: 'ocean', waterLevel: -2.4, terrain: 'coastal', elevScale: 3.6,
  },
  {
    name: 'Dubai Goldline', location: 'Downtown Marina', env: 'Gold & Obsidian Skyline', biome: 'cybercity',
    isNight: true, hasStars: true, skyTop: '#09090d', skyMid: '#241c12', skyHorizon: '#6b4a1b',
    fogHex: 0x362612, fogDensity: 0.0023, sunColor: 0xfbbf24, sunIntensity: 1.55, sunPos: [140, 120, 100],
    hemiSky: 0xf59e0b, hemiGround: 0x1c1710, hemiIntensity: 0.86, ground: 0x1a1714, groundAccent: 0x2b241c,
    asphalt: '#171614', lane: 'rgba(251,191,36,0.75)', kerbA: '#f59e0b', kerbB: '#f8fafc',
    propA: 0x24201c, propB: 0xfbbf24, rock: 0x38322b, liquid: 'ocean', waterLevel: -2.5, terrain: 'flat', elevScale: 2.8,
  },
  {
    name: 'Mordor Forge', location: 'Obsidian Abyss', env: 'Sulfur Storm Volcano', biome: 'volcanic',
    isNight: true, hasStars: false, skyTop: '#141206', skyMid: '#3d330c', skyHorizon: '#a16207',
    fogHex: 0x5c430e, fogDensity: 0.0027, sunColor: 0xfacc15, sunIntensity: 1.85, sunPos: [-130, 95, 130],
    hemiSky: 0xeab308, hemiGround: 0x1c170b, hemiIntensity: 0.85, ground: 0x29241b, groundAccent: 0x45351a,
    asphalt: '#1c1b17', lane: 'rgba(250,204,21,0.72)', kerbA: '#eab308', kerbB: '#18181b',
    propA: 0x26231c, propB: 0xfacc15, rock: 0x3b3529, liquid: 'lava', waterLevel: -2.2, terrain: 'crater', elevScale: 7.0,
  },
  {
    name: 'Ruby Sanctum', location: 'Crimson Quartz Rift', env: 'Scarlet Crystal Cavern', biome: 'crystals',
    isNight: true, hasStars: true, skyTop: '#1a050c', skyMid: '#4c0d24', skyHorizon: '#9f1239',
    fogHex: 0x590f28, fogDensity: 0.0024, sunColor: 0xfb7185, sunIntensity: 1.65, sunPos: [120, 130, 120],
    hemiSky: 0xf43f5e, hemiGround: 0x240b14, hemiIntensity: 0.88, ground: 0x2b121b, groundAccent: 0x471b2b,
    asphalt: '#1f1318', lane: 'rgba(251,113,133,0.72)', kerbA: '#f43f5e', kerbB: '#ffe4e6',
    propA: 0x881337, propB: 0xfb7185, rock: 0x421c2a, liquid: 'lava', waterLevel: -2.7, terrain: 'canyon', elevScale: 6.4,
  },

  // TIER 5: APEX CHAMPIONSHIP (41–50)
  {
    name: 'Patagonia Gale', location: 'Andes Summit', env: 'Cobalt Mountain Wind', biome: 'pine',
    isNight: false, hasStars: false, skyTop: '#0f294a', skyMid: '#3b6ea5', skyHorizon: '#a8cbe8',
    fogHex: 0x9ec0de, fogDensity: 0.0019, sunColor: 0xfff8eb, sunIntensity: 2.45, sunPos: [-150, 165, 110],
    hemiSky: 0x7cb3e0, hemiGround: 0x304538, hemiIntensity: 0.94, ground: 0x3b5743, groundAccent: 0x52614a,
    asphalt: '#22262e', lane: 'rgba(255,255,255,0.58)', kerbA: '#2563eb', kerbB: '#facc15',
    propA: 0x3d2e24, propB: 0x1e4730, rock: 0x5c6873, liquid: 'ice', waterLevel: -2.4, terrain: 'hills', elevScale: 7.8,
  },
  {
    name: 'Maldives Atoll', location: 'Indian Ocean', env: 'Golden Dawn Reef', biome: 'palm',
    isNight: false, hasStars: false, skyTop: '#164e63', skyMid: '#0d9488', skyHorizon: '#fde68a',
    fogHex: 0xc2dec2, fogDensity: 0.0018, sunColor: 0xffe8a3, sunIntensity: 2.5, sunPos: [185, 85, -90],
    hemiSky: 0x5eead4, hemiGround: 0x9e8f6b, hemiIntensity: 0.98, ground: 0xcfb986, groundAccent: 0x5d8a4b,
    asphalt: '#262d33', lane: 'rgba(254,240,138,0.6)', kerbA: '#14b8a6', kerbB: '#fef9c3',
    propA: 0x6b5035, propB: 0x2c7840, rock: 0x8b948e, liquid: 'lagoon', waterLevel: -1.9, terrain: 'coastal', elevScale: 3.4,
  },
  {
    name: 'Wadi Rum Mars', location: 'Jordanian Desert', env: 'Martian Rust Atmosphere', biome: 'mesa',
    isNight: false, hasStars: false, skyTop: '#5c1f16', skyMid: '#b54d32', skyHorizon: '#f2a472',
    fogHex: 0xd98057, fogDensity: 0.0024, sunColor: 0xffb380, sunIntensity: 2.4, sunPos: [-150, 125, -120],
    hemiSky: 0xed9466, hemiGround: 0x6b2c1a, hemiIntensity: 0.9, ground: 0xa64429, groundAccent: 0x7a2f1a,
    asphalt: '#2b201e', lane: 'rgba(253,186,116,0.65)', kerbA: '#f97316', kerbB: '#fef3c7',
    propA: 0x7d301c, propB: 0x8c4d2b, rock: 0x8f3822, liquid: 'none', waterLevel: null, terrain: 'canyon', elevScale: 7.2,
  },
  {
    name: 'Antarctic Sun', location: 'Ross Ice Shelf', env: 'Midnight Sun Glacier', biome: 'snow',
    isNight: false, hasStars: false, skyTop: '#1e3a8a', skyMid: '#60a5fa', skyHorizon: '#fef08a',
    fogHex: 0xd9e6d8, fogDensity: 0.0019, sunColor: 0xfff5c2, sunIntensity: 2.35, sunPos: [180, 62, -110],
    hemiSky: 0x93c5fd, hemiGround: 0x94a3b8, hemiIntensity: 1.0, ground: 0xeaf2fa, groundAccent: 0xbad3eb,
    asphalt: '#2b3442', lane: 'rgba(250,204,21,0.62)', kerbA: '#0ea5e9', kerbB: '#facc15',
    propA: 0x3b4859, propB: 0xdbeafe, rock: 0x64748b, liquid: 'ice', waterLevel: -2.0, terrain: 'coastal', elevScale: 6.0,
  },
  {
    name: 'Sakura Eclipse', location: 'Imperial Circuit', env: 'Solar Eclipse Blossom', biome: 'sakura',
    isNight: true, hasStars: true, skyTop: '#05050a', skyMid: '#1c1429', skyHorizon: '#be185d',
    fogHex: 0x45122d, fogDensity: 0.0024, sunColor: 0xf472b6, sunIntensity: 1.7, sunPos: [-140, 100, 120],
    hemiSky: 0xec4899, hemiGround: 0x1a1321, hemiIntensity: 0.88, ground: 0x261a29, groundAccent: 0x402138,
    asphalt: '#17141f', lane: 'rgba(244,114,182,0.75)', kerbA: '#ec4899', kerbB: '#f8fafc',
    propA: 0x2b1b24, propB: 0xf472b6, rock: 0x3f2e45, liquid: 'lagoon', waterLevel: -2.5, terrain: 'hills', elevScale: 6.4,
  },
  {
    name: 'Transylvania Pass', location: 'Carpathian Crest', env: 'Moonlit Scarlet Woods', biome: 'autumn',
    isNight: true, hasStars: true, skyTop: '#080c17', skyMid: '#1f293d', skyHorizon: '#593b3b',
    fogHex: 0x332933, fogDensity: 0.0026, sunColor: 0xcbd5e1, sunIntensity: 1.5, sunPos: [130, 135, 110],
    hemiSky: 0x94a3b8, hemiGround: 0x2e1f1c, hemiIntensity: 0.84, ground: 0x332724, groundAccent: 0x4f2c22,
    asphalt: '#1b1b21', lane: 'rgba(248,113,113,0.68)', kerbA: '#dc2626', kerbB: '#cbd5e1',
    propA: 0x291d19, propB: 0x991b1b, rock: 0x47454a, liquid: 'none', waterLevel: null, terrain: 'hills', elevScale: 7.4,
  },
  {
    name: 'Zanzibar Mirage', location: 'Spice Coast Plains', env: 'Violet Equatorial Dusk', biome: 'savanna',
    isNight: false, hasStars: true, skyTop: '#1e1b4b', skyMid: '#6d28d9', skyHorizon: '#fb923c',
    fogHex: 0xb8665e, fogDensity: 0.002, sunColor: 0xfb923c, sunIntensity: 2.3, sunPos: [-185, 62, 95],
    hemiSky: 0xc084fc, hemiGround: 0x573b24, hemiIntensity: 0.88, ground: 0x805e38, groundAccent: 0x634525,
    asphalt: '#242029', lane: 'rgba(251,191,36,0.65)', kerbA: '#f59e0b', kerbB: '#a855f7',
    propA: 0x452d1d, propB: 0x52692c, rock: 0x6b5145, liquid: 'ocean', waterLevel: -2.4, terrain: 'coastal', elevScale: 4.0,
  },
  {
    name: 'Cyberpunk Zenith', location: 'Neo-Kowloon Elevated', env: 'Electric Cyan & Red City', biome: 'cybercity',
    isNight: true, hasStars: true, skyTop: '#030712', skyMid: '#111827', skyHorizon: '#7f1d1d',
    fogHex: 0x26121b, fogDensity: 0.0024, sunColor: 0x22d3ee, sunIntensity: 1.55, sunPos: [120, 145, -120],
    hemiSky: 0x22d3ee, hemiGround: 0x3b0f17, hemiIntensity: 0.9, ground: 0x11131a, groundAccent: 0x1e1824,
    asphalt: '#141720', lane: 'rgba(34,211,238,0.78)', kerbA: '#ef4444', kerbB: '#22d3ee',
    propA: 0x182030, propB: 0xef4444, rock: 0x2a2f3d, liquid: 'ocean', waterLevel: -2.6, terrain: 'flat', elevScale: 3.2,
  },
  {
    name: 'Inferno Core', location: 'Magma Caldera', env: 'Superheated Magma Rift', biome: 'volcanic',
    isNight: true, hasStars: false, skyTop: '#1c0404', skyMid: '#6b120c', skyHorizon: '#f97316',
    fogHex: 0x8c270f, fogDensity: 0.0025, sunColor: 0xff8c00, sunIntensity: 2.3, sunPos: [160, 75, -100],
    hemiSky: 0xf97316, hemiGround: 0x2b0c08, hemiIntensity: 0.9, ground: 0x241715, groundAccent: 0x4d1d12,
    asphalt: '#1c1617', lane: 'rgba(253,186,116,0.78)', kerbA: '#f97316', kerbB: '#fef08a',
    propA: 0x241717, propB: 0xff6d00, rock: 0x36201d, liquid: 'lava', waterLevel: -1.9, terrain: 'crater', elevScale: 7.5,
  },
  {
    name: 'Apex Zenith Finale', location: 'Celestial Observatory', env: 'Prismatic Starlight Finale', biome: 'crystals',
    isNight: true, hasStars: true, skyTop: '#03071e', skyMid: '#1e1b4b', skyHorizon: '#06b6d4',
    fogHex: 0x123254, fogDensity: 0.002, sunColor: 0xfde047, sunIntensity: 1.9, sunPos: [-130, 150, 120],
    hemiSky: 0x38bdf8, hemiGround: 0x2e1065, hemiIntensity: 0.95, ground: 0x161b33, groundAccent: 0x232d54,
    asphalt: '#121726', lane: 'rgba(250,204,21,0.8)', kerbA: '#f59e0b', kerbB: '#22d3ee',
    propA: 0x312e81, propB: 0xfbbf24, rock: 0x263159, liquid: 'lagoon', waterLevel: -2.4, terrain: 'canyon', elevScale: 7.2,
  },
];

// Deterministic non-self-intersecting closed-loop circuit generator for each level (1..50).
// Polar harmonic radii r(theta) > 95m guarantee zero self-intersections, and a local smooth envelope around theta = 0
// ensures a crisp, level starting grid straight under the Start/Finish gantry!
function generateCircuitControlPoints(levelNumber: number, elevScale: number): {
  points: [number, number, number][];
  lengthMeters: number;
} {
  let seed = levelNumber * 2654435761 >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Larger, slightly more technical tracks as levels progress
  const tierProgress = (levelNumber - 1) / 49;
  const baseRadius = 178 + tierProgress * 56 + (rand() - 0.5) * 20;

  // 4 harmonic frequencies for varied corners, chicanes, hairpins, and sweeping curves
  const a2 = (0.14 + rand() * 0.14) * baseRadius;
  const p2 = rand() * Math.PI * 2;
  const a3 = (0.09 + rand() * 0.13) * baseRadius;
  const p3 = rand() * Math.PI * 2;
  const a4 = (0.04 + rand() * 0.09 + tierProgress * 0.04) * baseRadius;
  const p4 = rand() * Math.PI * 2;
  const a5 = (0.02 + rand() * 0.05 + tierProgress * 0.03) * baseRadius;
  const p5 = rand() * Math.PI * 2;

  const yPhase1 = rand() * Math.PI * 2;
  const yPhase2 = rand() * Math.PI * 2;

  const count = 16;
  const raw: [number, number, number][] = [];

  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    // Distance from theta = 0 (wrapped) so the start straight around i=0 is calm and flat
    const d0 = Math.min(theta, Math.PI * 2 - theta);
    const straightEnvelope = Math.min(1, Math.max(0, (d0 - 0.25) / 0.55));
    const smoothEnv = straightEnvelope * straightEnvelope * (3 - 2 * straightEnvelope);

    const radialDelta =
      (a2 * Math.cos(2 * theta + p2) +
        a3 * Math.cos(3 * theta + p3) +
        a4 * Math.cos(4 * theta + p4) +
        a5 * Math.cos(5 * theta + p5)) *
      smoothEnv;

    const r = Math.max(96, baseRadius + radialDelta);
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const rawY =
      (Math.sin(theta * 2 + yPhase1) * 0.65 + Math.cos(theta * 3 + yPhase2) * 0.35 + 0.55) *
      elevScale *
      smoothEnv;
    const y = Math.max(0, rawY);

    raw.push([Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))]);
  }

  // Approximate loop length in meters
  let lengthMeters = 0;
  for (let i = 0; i < count; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % count];
    lengthMeters += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }

  return { points: raw, lengthMeters: Math.round(lengthMeters) };
}

export const LEVELS: LevelDefinition[] = LEVEL_SPECS.map((spec, idx) => {
  const levelNumber = idx + 1;
  const tier = Math.floor(idx / 10) + 1;
  const tierMeta = TIERS[tier - 1];
  const { points, lengthMeters } = generateCircuitControlPoints(levelNumber, spec.elevScale);

  // Progressive laps (2 laps for Levels 1–20, 3 laps for Levels 21–50) and progressive road width & AI difficulty
  const laps = levelNumber <= 20 ? 2 : 3;
  const roadWidth = Number((17.5 - ((levelNumber - 1) / 49) * 2.1).toFixed(1));
  const aiDifficulty = Number((0.84 + ((levelNumber - 1) / 49) * 0.21).toFixed(3));

  return {
    levelNumber,
    tier,
    tierName: tierMeta.name,
    name: spec.name,
    location: spec.location,
    environmentLabel: spec.env,
    biome: spec.biome,
    isNight: spec.isNight,
    hasStars: spec.hasStars,
    laps,
    roadWidth,
    aiDifficulty,
    skyTop: spec.skyTop,
    skyMid: spec.skyMid,
    skyHorizon: spec.skyHorizon,
    fogColor: spec.fogHex,
    fogDensity: spec.fogDensity,
    sunColor: spec.sunColor,
    sunIntensity: spec.sunIntensity,
    sunPosition: spec.sunPos,
    hemiSky: spec.hemiSky,
    hemiGround: spec.hemiGround,
    hemiIntensity: spec.hemiIntensity,
    groundColor: spec.ground,
    groundAccent: spec.groundAccent,
    asphaltColor: spec.asphalt,
    laneLineColor: spec.lane,
    kerbPrimary: spec.kerbA,
    kerbSecondary: spec.kerbB,
    propPrimaryHex: spec.propA,
    propSecondaryHex: spec.propB,
    rockHex: spec.rock,
    liquidType: spec.liquid,
    waterLevel: spec.waterLevel,
    terrainStyle: spec.terrain,
    controlPoints: points,
    lengthMeters,
  };
});

export function getLevel(levelNumber: number): LevelDefinition {
  const clamped = Math.max(1, Math.min(LEVELS.length, Math.floor(levelNumber)));
  return LEVELS[clamped - 1];
}
