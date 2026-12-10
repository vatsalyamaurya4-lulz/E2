import type {
  LocationId,
  LocomotiveDefinition,
  LocomotiveId,
  MapLocationDefinition,
  RiverCrossingDefinition,
  TrainUpgradeDefinition,
  TrainUpgradeId,
  WarehouseStatus,
  WeaponDefinition,
  WeaponId,
} from './types';

export const WEAPON_ORDER: WeaponId[] = [
  'pistol',
  'shotgun',
  'smg',
  'rifle',
  'launcher',
];

export const MAX_WEAPON_LEVEL = 25;
export const BASE_MAX_TRAIN_UPGRADE_LEVEL = 25;

export const WEAPONS: Record<WeaponId, WeaponDefinition> = {
  pistol: {
    id: 'pistol',
    name: 'Service Pistol',
    shortName: 'Pistol',
    hotkey: '1',
    description:
      'Reliable .45 railway sidearm that evolves into a high-velocity piercing hand-cannon by Lv 25.',
    unlockCost: 0,
    baseUpgradeCost: 45,
    upgradeCostGrowth: 1.24,
    baseDamage: 24,
    damagePerLevel: 14,
    fireIntervalMs: 260,
    fireIntervalStepMs: 8,
    minFireIntervalMs: 72,
    magSize: 12,
    magPerLevel: 2,
    reloadMs: 950,
    pellets: 1,
    spreadRad: 0.028,
    projectileSpeed: 1020,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 115,
    color: '#F7C95C',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Trench Shotgun',
    shortName: 'Shotgun',
    hotkey: '2',
    description:
      '12-gauge scattergun that scales up to a 16-pellet wall-of-lead shredder at high levels.',
    unlockCost: 75,
    baseUpgradeCost: 85,
    upgradeCostGrowth: 1.245,
    baseDamage: 18,
    damagePerLevel: 9,
    fireIntervalMs: 640,
    fireIntervalStepMs: 20,
    minFireIntervalMs: 175,
    magSize: 6,
    magPerLevel: 1,
    reloadMs: 1350,
    pellets: 6,
    spreadRad: 0.34,
    projectileSpeed: 880,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 225,
    color: '#FF9E40',
  },
  smg: {
    id: 'smg',
    name: 'Scrap SMG',
    shortName: 'SMG',
    hotkey: '3',
    description:
      'Rapid-fire workshop submachine gun that escalates into a hyper-RPM bullet hose with drum mags.',
    unlockCost: 140,
    baseUpgradeCost: 115,
    upgradeCostGrowth: 1.25,
    baseDamage: 16,
    damagePerLevel: 8,
    fireIntervalMs: 108,
    fireIntervalStepMs: 3.2,
    minFireIntervalMs: 36,
    magSize: 32,
    magPerLevel: 6,
    reloadMs: 1250,
    pellets: 1,
    spreadRad: 0.1,
    projectileSpeed: 980,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 68,
    color: '#FFE07D',
  },
  rifle: {
    id: 'rifle',
    name: 'Rail Marksman',
    shortName: 'Rifle',
    hotkey: '4',
    description:
      'High-velocity heavy carbine that pierces straight through entire columns of brutes and bosses.',
    unlockCost: 240,
    baseUpgradeCost: 155,
    upgradeCostGrowth: 1.255,
    baseDamage: 68,
    damagePerLevel: 34,
    fireIntervalMs: 510,
    fireIntervalStepMs: 16,
    minFireIntervalMs: 135,
    magSize: 8,
    magPerLevel: 2,
    reloadMs: 1400,
    pellets: 1,
    spreadRad: 0.01,
    projectileSpeed: 1440,
    pierce: 4,
    explosiveRadius: 0,
    knockback: 270,
    color: '#9BE5FF',
  },
  launcher: {
    id: 'launcher',
    name: 'Coal Mortar Launcher',
    shortName: 'Launcher',
    hotkey: '5',
    description:
      'Pressurized incendiary mortar that scales into a multi-shell siege obliterator with massive shockwaves.',
    unlockCost: 380,
    baseUpgradeCost: 220,
    upgradeCostGrowth: 1.26,
    baseDamage: 95,
    damagePerLevel: 48,
    fireIntervalMs: 860,
    fireIntervalStepMs: 25,
    minFireIntervalMs: 240,
    magSize: 4,
    magPerLevel: 1,
    reloadMs: 1750,
    pellets: 1,
    spreadRad: 0.04,
    projectileSpeed: 710,
    pierce: 1,
    explosiveRadius: 118,
    knockback: 380,
    color: '#FF6B35',
  },
};

export function getWeaponUpgradeCost(id: WeaponId, currentLevel: number): number {
  if (currentLevel >= MAX_WEAPON_LEVEL) return 0;
  const def = WEAPONS[id];
  const step = Math.max(0, currentLevel - 1);
  const raw = def.baseUpgradeCost * Math.pow(def.upgradeCostGrowth, step) + step * 55;
  return Math.round(raw / 5) * 5;
}

export function getUpgradeTierBadge(level: number, maxLevel: number): string {
  if (level <= 0) return 'Not Installed';
  if (level >= maxLevel) return 'Apex Monster';
  if (level >= 20) return 'Titan Dreadnought';
  if (level >= 15) return 'Dreadnought';
  if (level >= 10) return 'Overcharged';
  if (level >= 5) return 'Heavy Reinforced';
  return 'Standard';
}

export const LOCOMOTIVE_ORDER: LocomotiveId[] = [
  'e2',
  'e1',
  'caledonian_812',
  'pannier_tank',
  'black_v',
];

export const LOCOMOTIVES: Record<LocomotiveId, LocomotiveDefinition> = {
  e2: {
    id: 'e2',
    name: 'LB&SCR E2 Class',
    shortName: 'E2',
    classCode: '0-6-0T',
    cost: 0,
    liveryLabel: 'Brighton Teal',
    primaryColor: '#356E76',
    secondaryColor: '#254F56',
    trimColor: '#C89947',
    extraUpgradeLevels: 0,
    maxSpeedKmhOverride: null,
    bonusSpeedKmh: 0,
    cargoCapacity: 2,
    bonusHullHp: 0,
    extraArmament: false,
    hasTender: false,
    summary:
      'Standard Brighton 0-6-0T extended side-tank engine. Balanced baseline supporting all 15 train upgrades up to Lv 25.',
    buffs: [
      'Standard Lv 25 max on all 15 train upgrades',
      '2 base coupled cargo car limit (expandable with Freight Coupling)',
      'Balanced handling and reliability',
    ],
  },
  e1: {
    id: 'e1',
    name: 'LB&SCR E1 Class',
    shortName: 'E1',
    classCode: '0-6-0T',
    cost: 2000,
    liveryLabel: 'Industrial Iron Gray',
    primaryColor: '#6E747B',
    secondaryColor: '#4B5056',
    trimColor: '#D6D9DD',
    extraUpgradeLevels: 1,
    maxSpeedKmhOverride: null,
    bonusSpeedKmh: 0,
    cargoCapacity: 2,
    bonusHullHp: 60,
    extraArmament: false,
    hasTender: false,
    summary:
      'Heavy steel-framed gray Brighton E1 shunter built to accept an extra Apex tier on every dreadnought system.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 26)',
      'Industrial gray reinforced chassis (+60 Base Hull HP)',
    ],
  },
  caledonian_812: {
    id: 'caledonian_812',
    name: 'Caledonian 812 Class',
    shortName: '812 Class',
    classCode: '0-6-0 Tender',
    cost: 5000,
    liveryLabel: 'Caledonian Royal Blue',
    primaryColor: '#2C5C96',
    secondaryColor: '#1D3E69',
    trimColor: '#E8C468',
    extraUpgradeLevels: 1,
    maxSpeedKmhOverride: 230,
    bonusSpeedKmh: 0,
    cargoCapacity: 2,
    bonusHullHp: 110,
    extraArmament: false,
    hasTender: true,
    summary:
      'High-pressure Scottish express freight tender locomotive capable of blistering 230+ km/h runs across the green valleys.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 26)',
      '230+ km/h Express Max Speed & rapid acceleration',
      'Coupled 6-wheel coal tender (+110 Base Hull HP)',
    ],
  },
  pannier_tank: {
    id: 'pannier_tank',
    name: 'GWR Pannier Tank',
    shortName: 'Pannier',
    classCode: '0-6-0PT',
    cost: 5000,
    liveryLabel: 'Great Western Green',
    primaryColor: '#2F5E3F',
    secondaryColor: '#1E3F2A',
    trimColor: '#D9A74E',
    extraUpgradeLevels: 1,
    maxSpeedKmhOverride: null,
    bonusSpeedKmh: 0,
    cargoCapacity: 4,
    bonusHullHp: 180,
    extraArmament: true,
    hasTender: false,
    summary:
      'Armored Great Western 5700-class heavy hauler bristling with extra twin nose cannons and double base freight hauling capacity.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 26)',
      'Extra Armament: Built-in twin forward cannons & +25% turret damage',
      '4 base coupled cargo car limit (up to 7 cars with Freight Coupling!)',
      '+180 Base Hull HP heavy pannier framing',
    ],
  },
  black_v: {
    id: 'black_v',
    name: 'Black V',
    shortName: 'Black V',
    classCode: '4-6-0 Tender',
    cost: 10000,
    liveryLabel: 'LMS Gloss Black & Crimson',
    primaryColor: '#1E2024',
    secondaryColor: '#111215',
    trimColor: '#C9382E',
    extraUpgradeLevels: 1,
    maxSpeedKmhOverride: null,
    bonusSpeedKmh: 220,
    cargoCapacity: 3,
    bonusHullHp: 220,
    extraArmament: false,
    hasTender: true,
    summary:
      'Legendary Stanier Class 5MT mixed-traffic express titan engineered with a flat +220 km/h speed surge, gloss-black armor, and blistering acceleration across both valley rails and the northern ocean viaduct.',
    buffs: [
      '+220 km/h flat speed bonus on top of all Steam Boiler upgrades',
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 26)',
      'Blistering express acceleration & 6-wheel gloss-black coal tender',
      '3 base coupled cargo car limit & +220 Base Hull HP',
    ],
  },
};

export const TRAIN_UPGRADE_ORDER: TrainUpgradeId[] = [
  'ramPlow',
  'boilerArmor',
  'tankTurrets',
  'cabFlak',
  'steamBoiler',
  'flameSponsons',
  'teslaCoil',
  'reactiveSpikes',
  'siegeMortar',
  'gatlingBunker',
  'railgunCannon',
  'rocketBattery',
  'repairDrone',
  'shockBumper',
  'freightBooster',
];

export const TRAIN_UPGRADES: Record<TrainUpgradeId, TrainUpgradeDefinition> = {
  ramPlow: {
    id: 'ramPlow',
    name: 'Spiked Ram Plow',
    category: 'armor',
    description:
      'Bolts a colossal reinforced wedge cowcatcher onto the front buffers. Pulverizes zombies and barricades at speed.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 65,
    costGrowth: 1.24,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmored buffers (low ram damage)'
        : `Lv ${lvl}: ${45 + lvl * 42} ram dmg, -${Math.min(96, 15 + lvl * 3.5).toFixed(0)}% front impact`,
  },
  boilerArmor: {
    id: 'boilerArmor',
    name: 'Riveted Dreadnought Armor',
    category: 'armor',
    description:
      'Welds multi-layer dreadnought steel skirts and sloped bunker plating across the locomotive for monstrous hull durability.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 75,
    costGrowth: 1.245,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard iron casing (+0 Hull HP)'
        : `Lv ${lvl}: +${(lvl * 75).toLocaleString()} Max Hull HP, -${Math.min(75, Math.round(lvl * 3.2))}% claw dmg`,
  },
  tankTurrets: {
    id: 'tankTurrets',
    name: 'Side-Tank Auto-Turrets',
    category: 'weapons',
    description:
      'Automated swivel guns atop both side tanks scaling from single mount up to hyper-velocity quad-piercing turrets.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 95,
    costGrowth: 1.25,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No side turrets mounted'
        : `Lv ${lvl}: ${lvl === 1 ? 'Port gun' : 'Twin mounts'} · ${Math.round(14 + lvl * 8.5)} dmg, pierce ${1 + Math.floor(lvl / 4)}`,
  },
  cabFlak: {
    id: 'cabFlak',
    name: 'Cab Roof Autocannon',
    category: 'weapons',
    description:
      '360-degree explosive flak battery on the rear deck firing rapid blast shells at Brutes, Spitters, and Bosses.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 145,
    costGrowth: 1.25,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmed rear roof'
        : `Lv ${lvl}: ${48 + lvl * 30} blast dmg · ${lvl >= 12 ? 'Twin-salvo' : 'Auto'} flak (${90 + lvl * 6}px AoE)`,
  },
  steamBoiler: {
    id: 'steamBoiler',
    name: 'Overclocked Steam Boiler',
    category: 'utility',
    description:
      'Superheats boiler pressure for blistering top speeds, brisk acceleration, and colossal scalding Steam Blasts.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 85,
    costGrowth: 1.235,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard boiler pressure'
        : `Lv ${lvl}: +${lvl * 10} km/h speed, ${44 + lvl * 28} Steam Blast dmg (${185 + lvl * 16}px radius)`,
  },
  flameSponsons: {
    id: 'flameSponsons',
    name: 'Flamethrower Sponsons',
    category: 'weapons',
    description:
      'Twin coal-oil inferno projectors along both flanks incinerating swarming packs in scorching firestorms.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 155,
    costGrowth: 1.25,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No flank flamethrowers installed'
        : `Lv ${lvl}: ${20 + lvl * 14} burn dmg/tick, ${175 + lvl * 11}px wall of fire`,
  },
  teslaCoil: {
    id: 'teslaCoil',
    name: 'Boiler Arc Tesla Spire',
    category: 'heavy',
    description:
      'High-voltage copper dynamo spire atop the boiler chaining blinding arcs of lightning through hordes.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 210,
    costGrowth: 1.255,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No electrical defense spire'
        : `Lv ${lvl}: Chains to ${Math.min(18, 2 + Math.floor(lvl * 0.7))} zombies (${36 + lvl * 24} arc dmg + stun)`,
  },
  reactiveSpikes: {
    id: 'reactiveSpikes',
    name: 'Saw-Skirt & Iron Cage',
    category: 'armor',
    description:
      'Barbed steel girders and spinning saw-fenders wrapping the running boards to shred any zombie touching the train.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 130,
    costGrowth: 1.24,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Exposed running boards'
        : `Lv ${lvl}: ${26 + lvl * 24} contact thorns dmg, -${Math.min(80, Math.round(lvl * 3.2))}% acid dmg`,
  },
  siegeMortar: {
    id: 'siegeMortar',
    name: 'Foredeck Siege Howitzer',
    category: 'heavy',
    description:
      'Heavy bunker-buster artillery mounted on the forward deck lobbing earth-shaking explosive shells.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 260,
    costGrowth: 1.26,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No siege artillery mounted'
        : `Lv ${lvl}: ${110 + lvl * 54} AoE dmg (${125 + lvl * 7}px blast every ${Math.max(0.65, 3.4 - lvl * 0.12).toFixed(2)}s)`,
  },
  gatlingBunker: {
    id: 'gatlingBunker',
    name: 'Twin Roof Rotary Gatlings',
    category: 'weapons',
    description:
      'Dual brass rotary miniguns mounted aft of the funnel pouring relentless streams of high-RPM tracer fire.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 340,
    costGrowth: 1.255,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No rotary gatling pods mounted'
        : `Lv ${lvl}: Twin miniguns · ${Math.round(16 + lvl * 9)} dmg/round at ${Math.min(22, 6 + lvl * 0.65).toFixed(1)} rps`,
  },
  railgunCannon: {
    id: 'railgunCannon',
    name: 'Overdrive Spinal Railgun',
    category: 'heavy',
    description:
      'Electromagnetic railgun spine running down the boiler that fires piercing hyper-velocity beams through entire swarms.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 520,
    costGrowth: 1.265,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No electromagnetic railgun installed'
        : `Lv ${lvl}: ${165 + lvl * 78} rail dmg · Pierces ${6 + Math.floor(lvl * 0.6)} targets`,
  },
  rocketBattery: {
    id: 'rocketBattery',
    name: 'Salvo Rocket Pods',
    category: 'heavy',
    description:
      'Side-mounted dreadnought missile racks launching multi-rocket explosive salvos at zombie clusters.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 440,
    costGrowth: 1.26,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No salvo rocket racks mounted'
        : `Lv ${lvl}: Fires ${2 + Math.floor(lvl / 4)} rockets (${72 + lvl * 34} blast dmg each)`,
  },
  repairDrone: {
    id: 'repairDrone',
    name: 'Auto-Weld Hull Regenerator',
    category: 'utility',
    description:
      'Pressurized steam-weld manifold that continuously seals hull breaches and regenerates locomotive HP automatically.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 290,
    costGrowth: 1.245,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Manual repairs only (unless Dr. Lind is aboard)'
        : `Lv ${lvl}: Auto-repairs +${(2.2 + lvl * 2.1).toFixed(1)} Hull HP every second`,
  },
  shockBumper: {
    id: 'shockBumper',
    name: 'Voltaic Shockwave Buffers',
    category: 'armor',
    description:
      'Electrified front impact capacitors that unleash kinetic shockwaves whenever you plow through zombies.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 310,
    costGrowth: 1.25,
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard steel front buffers'
        : `Lv ${lvl}: Ramming triggers ${120 + lvl * 10}px shockwave (${55 + lvl * 30} AoE dmg)`,
  },
  freightBooster: {
    id: 'freightBooster',
    name: 'Heavy Coupling & Coin Magnet',
    category: 'utility',
    description:
      'Reinforces drawbars to haul extra cargo cars (+1 at Lv 5, +2 at Lv 12, +3 at Lv 20) and multiplies coin pickups.',
    baseMaxLevel: BASE_MAX_TRAIN_UPGRADE_LEVEL,
    baseCost: 240,
    costGrowth: 1.24,
    effectSummary: (lvl) => {
      if (lvl === 0) return 'Standard drawbar & coin pickup range';
      const extraCars = (lvl >= 5 ? 1 : 0) + (lvl >= 12 ? 1 : 0) + (lvl >= 20 ? 1 : 0);
      return `Lv ${lvl}: +${extraCars} Max Cargo Cars, +${lvl * 6}% coin yield, ${Math.round(180 + lvl * 18)}px magnet`;
    },
  },
};

export function getTrainUpgradeCost(
  id: TrainUpgradeId,
  currentLevel: number,
  locomotiveId: LocomotiveId
): number {
  const maxLvl = getMaxTrainUpgradeLevel(id, locomotiveId);
  if (currentLevel >= maxLvl) return 0;
  const def = TRAIN_UPGRADES[id];
  const raw =
    def.baseCost * Math.pow(def.costGrowth, currentLevel) + currentLevel * 70;
  return Math.round(raw / 5) * 5;
}

export function getFreightBonusCars(freightBoosterLevel: number): number {
  return (
    (freightBoosterLevel >= 5 ? 1 : 0) +
    (freightBoosterLevel >= 12 ? 1 : 0) +
    (freightBoosterLevel >= 20 ? 1 : 0)
  );
}

export const WAVE_COOLDOWN_SECONDS = 60;
export const DAY_DURATION_SECONDS = 120;
export const PIXELS_PER_METER = 16;
// Expanded 14,400 m continuous loop — twice the open grassy countryside between towns & stops!
export const LOOP_CIRCUMFERENCE_METERS = 14400;
export const LOOP_CIRCUMFERENCE_PX =
  LOOP_CIRCUMFERENCE_METERS * PIXELS_PER_METER;
export const STATION_INTERACT_RADIUS = 360;
export const CAMERA_ZOOM = 0.72; // Larger tactical view (~1.39x wider & taller)
export const HOPETOWN_DEFENSE_COSTS = [280, 520, 820];
export const RAID_TARGET_ZOMBIES = 30;

export const COMPLETE_PAPER_MESSAGE =
  'in the forests of milbrook may lie an axe? need wood';

export function wrapMeters(meters: number): number {
  const m = meters % LOOP_CIRCUMFERENCE_METERS;
  return m < 0 ? m + LOOP_CIRCUMFERENCE_METERS : m;
}

export function wrapPx(px: number): number {
  const w = px % LOOP_CIRCUMFERENCE_PX;
  return w < 0 ? w + LOOP_CIRCUMFERENCE_PX : w;
}

/**
 * Shortest signed distance in pixels from `fromPx` to `targetModPx` around the continuous loop.
 * Positive = Forward (drive D), Negative = Reverse (drive A).
 */
export function signedRingDeltaPx(fromPx: number, targetModPx: number): number {
  const fromMod = wrapPx(fromPx);
  let delta = targetModPx - fromMod;
  const half = LOOP_CIRCUMFERENCE_PX * 0.5;
  if (delta > half) delta -= LOOP_CIRCUMFERENCE_PX;
  if (delta < -half) delta += LOOP_CIRCUMFERENCE_PX;
  return delta;
}

/**
 * Shortest signed distance in meters from `fromMeters` to `targetMeters` around the 14,400m continuous loop.
 */
export function signedRingDeltaMeters(
  fromMeters: number,
  targetMeters: number
): number {
  const a = wrapMeters(fromMeters);
  const b = wrapMeters(targetMeters);
  let delta = b - a;
  const half = LOOP_CIRCUMFERENCE_METERS * 0.5;
  if (delta > half) delta -= LOOP_CIRCUMFERENCE_METERS;
  if (delta < -half) delta += LOOP_CIRCUMFERENCE_METERS;
  return Math.round(delta);
}

// =========================================================================
// ORGANIC CONTINUOUS CLOSED-LOOP COUNTRYSIDE RAILWAY SPLINE (NOT A CIRCLE)
// Winding valley trunk line with green ridges, meadows & river bridges
// ViewBox coordinates roughly spanning X: 0..160, Y: 0..108
// =========================================================================
const LOOP_CONTROL_POINTS: Array<[number, number]> = [
  [36, 17],  // 0m North Railhead
  [64, 13],  // Northern meadow bend
  [98, 22],  // Millbrook valley dip
  [129, 17], // Ironworks bluff
  [146, 35], // East Rustbelt sweeping bend
  [136, 56], // Redwater gorge crossing
  [148, 78], // Southeast Coalridge headland
  [124, 92], // Foundry southern approach
  [90, 86],  // HopeTown valley sanctuary
  [62, 95],  // Bramblewood southern loop
  [31, 88],  // Cinder Ridge bend
  [15, 73],  // Grand Trainyard / Ordnance western turn
  [26, 54],  // Saltflats inland curve
  [13, 36],  // Blackwater rapids highland
  [21, 21],  // Pinecrest / St. Jude return
];

interface SplineSample {
  x: number;
  y: number;
  s: number; // cumulative arc length
  tx: number; // unit tangent X
  ty: number; // unit tangent Y
  nx: number; // outward normal X
  ny: number; // outward normal Y
}

function catmullRom(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): [number, number] {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

const LOOP_SAMPLES: SplineSample[] = (() => {
  const n = LOOP_CONTROL_POINTS.length;
  const stepsPerSeg = 24;
  const rawPts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const p0 = LOOP_CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = LOOP_CONTROL_POINTS[i];
    const p2 = LOOP_CONTROL_POINTS[(i + 1) % n];
    const p3 = LOOP_CONTROL_POINTS[(i + 2) % n];
    for (let st = 0; st < stepsPerSeg; st++) {
      rawPts.push(catmullRom(p0, p1, p2, p3, st / stepsPerSeg));
    }
  }

  const samples: SplineSample[] = [];
  let accum = 0;
  for (let i = 0; i < rawPts.length; i++) {
    const cur = rawPts[i];
    const prev = rawPts[(i - 1 + rawPts.length) % rawPts.length];
    const next = rawPts[(i + 1) % rawPts.length];
    if (i > 0) {
      accum += Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    }
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    samples.push({
      x: cur[0],
      y: cur[1],
      s: accum,
      tx,
      ty,
      nx: ty,
      ny: -tx,
    });
  }
  const last = rawPts[rawPts.length - 1];
  const first = rawPts[0];
  const totalLen = accum + Math.hypot(first[0] - last[0], first[1] - last[1]);
  for (const smp of samples) {
    smp.s /= totalLen;
  }
  return samples;
})();

export const ORGANIC_LOOP_SVG_PATH: string = (() => {
  if (LOOP_SAMPLES.length === 0) return '';
  let d = `M ${LOOP_SAMPLES[0].x.toFixed(2)} ${LOOP_SAMPLES[0].y.toFixed(2)}`;
  for (let i = 1; i < LOOP_SAMPLES.length; i += 2) {
    d += ` L ${LOOP_SAMPLES[i].x.toFixed(2)} ${LOOP_SAMPLES[i].y.toFixed(2)}`;
  }
  d += ' Z';
  return d;
})();

/**
 * Projects any meter position along the 14,400 m continuous winding railway onto the SVG map.
 */
export function getRingChartCoords(
  meters: number,
  normalOffset = 0
): { x: number; y: number; nx: number; ny: number; tx: number; ty: number } {
  const frac = wrapMeters(meters) / LOOP_CIRCUMFERENCE_METERS;
  let lo = 0;
  let hi = LOOP_SAMPLES.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (LOOP_SAMPLES[mid].s <= frac) lo = mid;
    else hi = mid - 1;
  }
  const a = LOOP_SAMPLES[lo];
  const b = LOOP_SAMPLES[(lo + 1) % LOOP_SAMPLES.length];
  const sEnd = lo === LOOP_SAMPLES.length - 1 ? 1 : b.s;
  const span = Math.max(1e-6, sEnd - a.s);
  const t = Math.max(0, Math.min(1, (frac - a.s) / span));

  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const nx = a.nx + (b.nx - a.nx) * t;
  const ny = a.ny + (b.ny - a.ny) * t;
  const nLen = Math.hypot(nx, ny) || 1;
  const ux = nx / nLen;
  const uy = ny / nLen;

  return {
    x: x + ux * normalOffset,
    y: y + uy * normalOffset,
    nx: ux,
    ny: uy,
    tx: a.tx,
    ty: a.ty,
  };
}

export function getWaveZombieCount(wave: number): number {
  return 10 + Math.max(0, wave - 1) * 4;
}

// 5 Bright Sparkling Countryside Rivers & Railway Bridges placed cleanly between stations
export const RIVER_CROSSINGS: RiverCrossingDefinition[] = [
  {
    id: 'millbrook_canal',
    name: 'Millbrook Stream',
    distanceMeters: 1150,
    worldX: 1150 * PIXELS_PER_METER,
    widthPx: 270,
    bridgeStyle: 'stone',
    waterColor: '#2E84B2',
    shallowColor: '#56AED4',
    angleOffset: 0.12,
  },
  {
    id: 'redwater_gorge',
    name: 'Redwater River',
    distanceMeters: 3580,
    worldX: 3580 * PIXELS_PER_METER,
    widthPx: 340,
    bridgeStyle: 'truss',
    waterColor: '#2A7A9E',
    shallowColor: '#4BA4C4',
    angleOffset: -0.15,
  },
  {
    id: 'coal_creek',
    name: 'Meadow Creek',
    distanceMeters: 5360,
    worldX: 5360 * PIXELS_PER_METER,
    widthPx: 250,
    bridgeStyle: 'trestle',
    waterColor: '#328DB8',
    shallowColor: '#5CB8DC',
    angleOffset: 0.1,
  },
  {
    id: 'hope_river',
    name: 'Hope Valley River',
    distanceMeters: 8000,
    worldX: 8000 * PIXELS_PER_METER,
    widthPx: 360,
    bridgeStyle: 'steel',
    waterColor: '#2B83AE',
    shallowColor: '#51AFD6',
    angleOffset: -0.09,
  },
  {
    id: 'blackwater_rapids',
    name: 'Silver Rapids',
    distanceMeters: 11660,
    worldX: 11660 * PIXELS_PER_METER,
    widthPx: 310,
    bridgeStyle: 'truss',
    waterColor: '#2779A5',
    shallowColor: '#4BA6CC',
    angleOffset: 0.14,
  },
];

export const LOCATION_ORDER: LocationId[] = [
  'ashford_siding',
  'millbrook_town',
  'ironworks_warehouse',
  'rustbelt_switchyard',
  'redwater_town',
  'signalman_outpost',
  'coalridge_town',
  'foundry_warehouse',
  'hopetown',
  'bramblewood_town',
  'cinder_warehouse',
  'grand_trainyard',
  'ordnance_outpost',
  'saltflats_town',
  'blackwater_warehouse',
  'pinecrest_town',
  'clinic_outpost',
];

export const TRADING_TOWN_IDS: LocationId[] = [
  'millbrook_town',
  'redwater_town',
  'coalridge_town',
  'bramblewood_town',
  'saltflats_town',
  'pinecrest_town',
];

function makeLocation(
  def: Omit<MapLocationDefinition, 'worldX' | 'mapX' | 'mapY'>
): MapLocationDefinition {
  const pt = getRingChartCoords(def.distanceMeters);
  return {
    ...def,
    worldX: def.distanceMeters * PIXELS_PER_METER,
    mapX: pt.x,
    mapY: pt.y,
  };
}

export const LOCATIONS: Record<LocationId, MapLocationDefinition> = {
  ashford_siding: makeLocation({
    id: 'ashford_siding',
    name: 'Ashford Signal Box',
    subtitle: '720 m · Rail Outpost',
    kind: 'outpost',
    distanceMeters: 720,
    groundTint: '#5E8F49',
    dustTint: '#72A658',
    description:
      'A sunlit red-brick signal box nestled among grassy hills. A stranded route surveyor waves from the timber siding.',
    npcId: 'survivor',
    npcName: 'Eli Vance',
    npcRole: 'Survivor · Route Navigator',
  }),
  millbrook_town: makeLocation({
    id: 'millbrook_town',
    name: 'Millbrook Crossing',
    subtitle: '1,560 m · Trading Town',
    kind: 'town',
    distanceMeters: 1560,
    groundTint: '#5B9248',
    dustTint: '#71AB59',
    description:
      'A bustling timber-mill village bordered by lush pine forests past Millbrook Stream. Walk the town square, trade goods for 800–1,000 coins, and search for torn notes.',
    npcId: 'merchant',
    npcName: 'Clara Finch',
    npcRole: 'Stationmaster · Freight Broker',
    townSpecialtyGoods: ['Milled Timber Beams', 'Sealed Grain Sacks'],
    paperFragment: 'in the',
  }),
  ironworks_warehouse: makeLocation({
    id: 'ironworks_warehouse',
    name: 'Ironworks Freight Depot',
    subtitle: '2,360 m · Tier 1 Warehouse',
    kind: 'warehouse',
    distanceMeters: 2360,
    groundTint: '#648F4C',
    dustTint: '#78A45D',
    description:
      'Overrun timber-and-steel freight bays filled with brass fittings and company strongboxes. Team up with Krag on foot to clear 30 infected and claim the haul.',
    warehouseTier: 1,
    warehouseLootMin: 220,
    warehouseLootMax: 290,
    warehouseRestockWaves: 2,
  }),
  rustbelt_switchyard: makeLocation({
    id: 'rustbelt_switchyard',
    name: 'Rustbelt Switchyard',
    subtitle: '3,080 m · Raider Outpost',
    kind: 'outpost',
    distanceMeters: 3080,
    groundTint: '#67934A',
    dustTint: '#7CA85D',
    description:
      'A sunny eastern siding of parked boxcars above Redwater River. A fearless lockbreaker and gunfighter camps by a timber shed.',
    npcId: 'pillager',
    npcName: 'Krag Rusk',
    npcRole: 'Pillager · Raid Fighter Ally',
  }),
  redwater_town: makeLocation({
    id: 'redwater_town',
    name: 'Redwater Junction',
    subtitle: '4,080 m · Trading Town',
    kind: 'town',
    distanceMeters: 4080,
    groundTint: '#68914B',
    dustTint: '#7DA85E',
    description:
      'A riverside waterworks market town with red-tile roofs, stone plazas, and garden lanes. Explore its streets, chat with townsfolk, and haul freight.',
    npcId: 'merchant',
    npcName: 'Tomas Hale',
    npcRole: 'Dispatcher · Waterworks Guild',
    townSpecialtyGoods: ['Copper Pump Tubing', 'Brass Boiler Valves'],
    paperFragment: 'forests of',
  }),
  signalman_outpost: makeLocation({
    id: 'signalman_outpost',
    name: "Signalman's Shed",
    subtitle: '4,920 m · Repair Outpost',
    kind: 'outpost',
    distanceMeters: 4920,
    groundTint: '#598D49',
    dustTint: '#6EA45B',
    description:
      'A stone locomotive workshop before Meadow Creek trestle with an overhead gantry manned by a veteran railway mechanic.',
    npcId: 'mechanic',
    npcName: 'Hilda Greaves',
    npcRole: 'Mechanic · Field Repairs',
  }),
  coalridge_town: makeLocation({
    id: 'coalridge_town',
    name: 'Coalridge Township',
    subtitle: '5,840 m · Trading Town',
    kind: 'town',
    distanceMeters: 5840,
    groundTint: '#5F8C4C',
    dustTint: '#75A35F',
    description:
      'A lively hillside mining town surrounded by clover pastures and stone cottages. Walk the main street to meet miners, load coal contracts, and check the notice boards.',
    npcId: 'merchant',
    npcName: 'Gideon Moss',
    npcRole: 'Foreman · Mining Syndicate',
    townSpecialtyGoods: ['Anthracite Coal Crates', 'Smelted Iron Ingots'],
    paperFragment: 'milbrook',
  }),
  foundry_warehouse: makeLocation({
    id: 'foundry_warehouse',
    name: 'Old Foundry Storage',
    subtitle: '6,720 m · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 6720,
    groundTint: '#628E4A',
    dustTint: '#78A55E',
    description:
      'Brick foundry storage yards overrun with roaming infected. Fight alongside Krag across the yard and eliminate 30 zombies to secure the bullion crates.',
    warehouseTier: 2,
    warehouseLootMin: 320,
    warehouseLootMax: 410,
    warehouseRestockWaves: 2,
  }),
  hopetown: makeLocation({
    id: 'hopetown',
    name: 'HopeTown',
    subtitle: '7,480 m · Sheltered Sanctuary',
    kind: 'hopetown',
    distanceMeters: 7480,
    groundTint: '#5A8E4D',
    dustTint: '#70A660',
    description:
      'A green-valley civilian refuge overlooking Hope Valley River. Its outer fences and sandbag walls were shattered by recent zombie attacks, so families shelter inside concrete halls while sharing daily coins and goods.',
    npcId: 'warden',
    npcName: 'Mayor Evelyn Brooks',
    npcRole: 'HopeTown Warden · Daily Supplies',
  }),
  bramblewood_town: makeLocation({
    id: 'bramblewood_town',
    name: 'Bramblewood Halt',
    subtitle: '8,520 m · Trading Town',
    kind: 'town',
    distanceMeters: 8520,
    groundTint: '#54914A',
    dustTint: '#6AA95D',
    description:
      'A sunlit botanical garden village full of glasshouses, flowerbeds, and apothecary stalls across the Hope Valley bridge.',
    npcId: 'merchant',
    npcName: 'Nadia Okafor',
    npcRole: 'Merchant · Apothecary Yard',
    townSpecialtyGoods: ['Medicinal Herb Chests', 'Filtered Water Casks'],
    paperFragment: 'may lie',
  }),
  cinder_warehouse: makeLocation({
    id: 'cinder_warehouse',
    name: 'Hillcrest Freight Yard',
    subtitle: '9,240 m · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 9240,
    groundTint: '#63924B',
    dustTint: '#78A95E',
    description:
      'High-meadow freight warehouses stocked with brass valves and sealed supply wagons. Enter on foot with Krag and defeat 30 zombies to win the raid.',
    warehouseTier: 2,
    warehouseLootMin: 370,
    warehouseLootMax: 465,
    warehouseRestockWaves: 2,
  }),
  grand_trainyard: makeLocation({
    id: 'grand_trainyard',
    name: 'Grand Iron Trainyard',
    subtitle: '9,920 m · Heavy Locomotive Depot',
    kind: 'trainyard',
    distanceMeters: 9920,
    groundTint: '#5D8A4E',
    dustTint: '#71A160',
    description:
      'A grand country railway roundhouse with an active iron turntable and gantry cranes. Purchase the E1 (Gray), Caledonian 812 Class, and GWR Pannier Tank.',
    npcId: 'trainmaster',
    npcName: 'Master Owen Bell',
    npcRole: 'Chief Wright · Locomotive Dealer',
  }),
  ordnance_outpost: makeLocation({
    id: 'ordnance_outpost',
    name: 'Ordnance Watchpost',
    subtitle: '10,580 m · Guard Outpost',
    kind: 'outpost',
    distanceMeters: 10580,
    groundTint: '#5C8D4A',
    dustTint: '#70A35D',
    description:
      'A stone militia guardhouse on the western highland meadows. A seasoned armorer maintains spare magazines and rapid-load racks.',
    npcId: 'ordnance',
    npcName: 'Sgt. Victor Korr',
    npcRole: 'Armorer · Reload & Damage Crew',
  }),
  saltflats_town: makeLocation({
    id: 'saltflats_town',
    name: 'Sunmeadow Market',
    subtitle: '11,200 m · Trading Town',
    kind: 'town',
    distanceMeters: 11200,
    groundTint: '#6D994B',
    dustTint: '#82B05E',
    description:
      'A bright open-air country bazaar bordered by golden wheat fields before Silver Rapids. Stroll past market stalls, speak with vendors, and couple freight cars.',
    npcId: 'merchant',
    npcName: 'Marek Novak',
    npcRole: 'Broker · Sunmeadow Exchange',
    townSpecialtyGoods: ['Cured Ration Tins', 'Artisan Salt Sacks'],
    paperFragment: 'an axe?',
  }),
  blackwater_warehouse: makeLocation({
    id: 'blackwater_warehouse',
    name: 'Silver Rapids Vault',
    subtitle: '12,120 m · Tier 3 Warehouse',
    kind: 'warehouse',
    distanceMeters: 12120,
    groundTint: '#578B4B',
    dustTint: '#6CA25F',
    description:
      'A heavily stocked stone munitions depot past Silver Rapids bridge. Clear 30 infected alongside Krag for the richest raid payday on the line.',
    warehouseTier: 3,
    warehouseLootMin: 480,
    warehouseLootMax: 600,
    warehouseRestockWaves: 3,
  }),
  pinecrest_town: makeLocation({
    id: 'pinecrest_town',
    name: 'Pinecrest Depot',
    subtitle: '12,880 m · Trading Town',
    kind: 'town',
    distanceMeters: 12880,
    groundTint: '#53894A',
    dustTint: '#689F5C',
    description:
      'A vibrant highland logging and toolmaking village perched among tall evergreens. Explore the timber square, meet craftsmen, and search for the final note.',
    npcId: 'merchant',
    npcName: 'Eleanor Ward',
    npcRole: 'Factor · Ridge Machine Works',
    townSpecialtyGoods: ['Refined Lubricant Oil', 'Precision Brass Tools'],
    paperFragment: 'need wood',
  }),
  clinic_outpost: makeLocation({
    id: 'clinic_outpost',
    name: 'St. Jude Field Clinic',
    subtitle: '13,640 m · Medical Outpost',
    kind: 'outpost',
    distanceMeters: 13640,
    groundTint: '#5D914E',
    dustTint: '#72A761',
    description:
      'A bright whitewashed countryside clinic carriage tucked among wildflowers just west of the northern railhead.',
    npcId: 'medic',
    npcName: 'Dr. Mara Lind',
    npcRole: 'Field Medic · Auto-Repair Crew',
  }),
};

export function isWarehouseStocked(
  locId: LocationId,
  warehouses: Record<LocationId, WarehouseStatus>,
  currentWave: number
): boolean {
  const def = LOCATIONS[locId];
  if (def.kind !== 'warehouse') return false;
  const status = warehouses[locId];
  if (!status || status.raidedAtWave === null) return true;
  const restockAfter = def.warehouseRestockWaves ?? 2;
  return currentWave - status.raidedAtWave >= restockAfter;
}

export function getWarehouseRestockRemaining(
  locId: LocationId,
  warehouses: Record<LocationId, WarehouseStatus>,
  currentWave: number
): number {
  const def = LOCATIONS[locId];
  if (def.kind !== 'warehouse') return 0;
  const status = warehouses[locId];
  if (!status || status.raidedAtWave === null) return 0;
  const restockAfter = def.warehouseRestockWaves ?? 2;
  return Math.max(0, restockAfter - (currentWave - status.raidedAtWave));
}

export function calculateCargoPayout(
  originId: LocationId,
  destinationId: LocationId
): number {
  const a = LOCATIONS[originId].distanceMeters;
  const b = LOCATIONS[destinationId].distanceMeters;
  const dist = Math.abs(signedRingDeltaMeters(a, b));
  // Shortest distance on a 14,400m continuous loop maps cleanly to 800..1000 Coins
  const ratio = Math.max(0, Math.min(1, (dist - 1600) / 5600));
  return Math.round((800 + ratio * 200) / 10) * 10;
}

export function getWeaponStats(
  id: WeaponId,
  level: number,
  ordnanceAboard = false,
  forgedBarrels = 0,
  overclockCores = 0
) {
  const def = WEAPONS[id];
  const lvlIndex = Math.max(0, level - 1);
  // Exponential late-game kick above Lv 10 so Lv 25 guns truly feel monstrous!
  const tierBonus = 1 + Math.max(0, lvlIndex - 8) * 0.045;
  const dmgBoost = (ordnanceAboard ? 1.15 : 1) * (1 + forgedBarrels * 0.12);
  const rateScale = 1 / (1 + overclockCores * 0.18);
  const reloadScale = (ordnanceAboard ? 0.75 : 1) * Math.max(0.55, 1 - overclockCores * 0.08);

  const extraPellets =
    id === 'shotgun'
      ? Math.min(10, Math.floor(lvlIndex / 2))
      : id === 'launcher'
        ? Math.floor(lvlIndex / 8) // Lv 9 = twin shells, Lv 17 = triple, Lv 25 = quad!
        : id === 'pistol' && level >= 15
          ? 1 // Dual-shot heavy sidearm at Lv 15+
          : 0;

  const extraPierce =
    id === 'rifle'
      ? Math.floor(lvlIndex / 2)
      : id === 'pistol'
        ? Math.floor(lvlIndex / 6)
        : id === 'smg'
          ? Math.floor(lvlIndex / 8)
          : id === 'shotgun' && level >= 12
            ? 1
            : 0;

  return {
    damage: Math.round(
      (def.baseDamage + def.damagePerLevel * lvlIndex) * tierBonus * dmgBoost
    ),
    fireIntervalMs: Math.max(
      Math.round(def.minFireIntervalMs * 0.7),
      Math.round(
        Math.max(def.minFireIntervalMs, def.fireIntervalMs - def.fireIntervalStepMs * lvlIndex) *
          rateScale
      )
    ),
    magSize: def.magSize + def.magPerLevel * lvlIndex,
    reloadMs: Math.max(
      260,
      Math.round(Math.max(420, def.reloadMs - lvlIndex * 28) * reloadScale)
    ),
    pellets: def.pellets + extraPellets,
    pierce: def.pierce + extraPierce,
    explosiveRadius:
      def.explosiveRadius > 0
        ? Math.min(265, def.explosiveRadius + lvlIndex * 7)
        : 0,
    spreadRad:
      id === 'launcher' && extraPellets > 0 ? 0.14 : def.spreadRad,
    projectileSpeed: def.projectileSpeed + lvlIndex * 14,
    knockback: def.knockback + lvlIndex * 12,
    color: level >= 20 ? '#FF8D47' : level >= 12 ? '#A6ECFF' : def.color,
  };
}

export function getMaxTrainUpgradeLevel(
  id: TrainUpgradeId,
  locomotiveId: LocomotiveId
): number {
  return (
    TRAIN_UPGRADES[id].baseMaxLevel +
    LOCOMOTIVES[locomotiveId].extraUpgradeLevels
  );
}

export function getMaxHullHp(
  boilerArmorLevel: number,
  locomotiveId: LocomotiveId = 'e2',
  armorPlates = 0,
  overclockCores = 0
): number {
  return (
    140 +
    LOCOMOTIVES[locomotiveId].bonusHullHp +
    boilerArmorLevel * 75 +
    armorPlates * 120 +
    overclockCores * 250
  );
}

export function getLocomotiveMaxSpeedKmh(
  locomotiveId: LocomotiveId,
  steamBoilerLevel: number
): number {
  const loco = LOCOMOTIVES[locomotiveId];
  if (loco.maxSpeedKmhOverride !== null) {
    return (
      loco.maxSpeedKmhOverride +
      loco.bonusSpeedKmh +
      Math.min(110, steamBoilerLevel * 5)
    );
  }
  return 78 + steamBoilerLevel * 10 + loco.bonusSpeedKmh;
}

export function getLocomotiveMaxForwardPxPerSec(
  locomotiveId: LocomotiveId,
  steamBoilerLevel: number
): number {
  const loco = LOCOMOTIVES[locomotiveId];
  if (loco.bonusSpeedKmh > 0) {
    return Math.min(
      1560,
      330 + steamBoilerLevel * 26 + Math.round(loco.bonusSpeedKmh * 2.7)
    );
  }
  if (loco.maxSpeedKmhOverride !== null) {
    return Math.min(1120, 760 + steamBoilerLevel * 14);
  }
  return Math.min(980, 330 + steamBoilerLevel * 26);
}
