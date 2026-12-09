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

export const WEAPONS: Record<WeaponId, WeaponDefinition> = {
  pistol: {
    id: 'pistol',
    name: 'Service Pistol',
    shortName: 'Pistol',
    hotkey: '1',
    description:
      'Reliable .45 railway sidearm. Crisp accuracy, fast reload, steady stopping power.',
    unlockCost: 0,
    upgradeCosts: [45, 95, 175],
    baseDamage: 24,
    damagePerLevel: 11,
    fireIntervalMs: 260,
    fireIntervalStepMs: 24,
    magSize: 12,
    magPerLevel: 3,
    reloadMs: 950,
    pellets: 1,
    spreadRad: 0.03,
    projectileSpeed: 980,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 110,
    color: '#F7C95C',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Trench Shotgun',
    shortName: 'Shotgun',
    hotkey: '2',
    description:
      '12-gauge pump scattergun. Blasts wide arcs of buckshot with heavy crowd knockback.',
    unlockCost: 75,
    upgradeCosts: [90, 170, 290],
    baseDamage: 18,
    damagePerLevel: 7,
    fireIntervalMs: 650,
    fireIntervalStepMs: 55,
    magSize: 6,
    magPerLevel: 2,
    reloadMs: 1350,
    pellets: 6,
    spreadRad: 0.34,
    projectileSpeed: 860,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 220,
    color: '#FF9E40',
  },
  smg: {
    id: 'smg',
    name: 'Scrap SMG',
    shortName: 'SMG',
    hotkey: '3',
    description:
      'Rapid-fire workshop submachine gun. Tears through sprinting runners and flanks.',
    unlockCost: 140,
    upgradeCosts: [120, 220, 360],
    baseDamage: 16,
    damagePerLevel: 6,
    fireIntervalMs: 105,
    fireIntervalStepMs: 10,
    magSize: 32,
    magPerLevel: 8,
    reloadMs: 1250,
    pellets: 1,
    spreadRad: 0.11,
    projectileSpeed: 960,
    pierce: 1,
    explosiveRadius: 0,
    knockback: 65,
    color: '#FFE07D',
  },
  rifle: {
    id: 'rifle',
    name: 'Rail Marksman',
    shortName: 'Rifle',
    hotkey: '4',
    description:
      'High-velocity heavy carbine. Pierces straight through lined-up zombies and brute armor.',
    unlockCost: 240,
    upgradeCosts: [165, 290, 460],
    baseDamage: 68,
    damagePerLevel: 28,
    fireIntervalMs: 520,
    fireIntervalStepMs: 45,
    magSize: 8,
    magPerLevel: 2,
    reloadMs: 1400,
    pellets: 1,
    spreadRad: 0.012,
    projectileSpeed: 1380,
    pierce: 4,
    explosiveRadius: 0,
    knockback: 260,
    color: '#9BE5FF',
  },
  launcher: {
    id: 'launcher',
    name: 'Coal Mortar Launcher',
    shortName: 'Launcher',
    hotkey: '5',
    description:
      'Fires pressurized incendiary shells that detonate in wide shockwaves across swarms.',
    unlockCost: 380,
    upgradeCosts: [240, 410, 650],
    baseDamage: 95,
    damagePerLevel: 38,
    fireIntervalMs: 880,
    fireIntervalStepMs: 75,
    magSize: 4,
    magPerLevel: 1,
    reloadMs: 1750,
    pellets: 1,
    spreadRad: 0.04,
    projectileSpeed: 680,
    pierce: 1,
    explosiveRadius: 115,
    knockback: 360,
    color: '#FF6B35',
  },
};

export const LOCOMOTIVE_ORDER: LocomotiveId[] = [
  'e2',
  'e1',
  'caledonian_812',
  'pannier_tank',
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
    cargoCapacity: 2,
    bonusHullHp: 0,
    extraArmament: false,
    hasTender: false,
    summary:
      'Standard Brighton 0-6-0T extended side-tank engine. Balanced baseline with no buffs or penalties.',
    buffs: [
      'Standard Lv 4 max on all train upgrades',
      '2 coupled cargo car limit',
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
    cargoCapacity: 2,
    bonusHullHp: 25,
    extraArmament: false,
    hasTender: false,
    summary:
      'Heavy steel-framed gray Brighton E1 shunter built to accept an extra tier of dreadnought weaponry.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 5)',
      'Industrial gray reinforced chassis (+25 Base Hull HP)',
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
    cargoCapacity: 2,
    bonusHullHp: 45,
    extraArmament: false,
    hasTender: true,
    summary:
      'High-pressure Scottish express freight tender locomotive capable of blistering 230 km/h runs across the green valleys.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 5)',
      '230 km/h Max Speed & rapid express acceleration',
      'Coupled 6-wheel coal tender (+45 Base Hull HP)',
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
    cargoCapacity: 4,
    bonusHullHp: 85,
    extraArmament: true,
    hasTender: false,
    summary:
      'Armored Great Western 5700-class heavy hauler bristling with extra twin nose cannons and double freight hauling capacity.',
    buffs: [
      '+1 extra upgrade level on EVERY train upgrade (Max Lv 5)',
      'Extra Armament: Built-in twin forward cannons & +25% turret damage',
      '4 coupled cargo car limit (double hauling profits!)',
      '+85 Base Hull HP heavy pannier framing',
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
];

export const TRAIN_UPGRADES: Record<TrainUpgradeId, TrainUpgradeDefinition> = {
  ramPlow: {
    id: 'ramPlow',
    name: 'Spiked Ram Plow',
    description:
      'Bolts a massive wedge cowcatcher onto the front buffer beam. Crushes zombies and track barricades at speed.',
    baseMaxLevel: 4,
    costs: [65, 135, 240, 390, 620],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmored buffers (low ram damage)'
        : `Lv ${lvl}: ${45 + lvl * 48} ram damage, -${Math.min(90, lvl * 18)}% front impact`,
  },
  boilerArmor: {
    id: 'boilerArmor',
    name: 'Riveted Dreadnought Armor',
    description:
      'Welds layered scrap steel skirts and sloped cab plating over the locomotive, massively raising hull durability.',
    baseMaxLevel: 4,
    costs: [70, 145, 260, 420, 680],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard iron casing (+0 Hull HP)'
        : `Lv ${lvl}: +${lvl * 65} Max Hull HP, -${Math.min(45, lvl * 9)}% claw damage`,
  },
  tankTurrets: {
    id: 'tankTurrets',
    name: 'Side-Tank Auto-Turrets',
    description:
      'Mounts automated swivel guns atop the water tanks to track and mow down flanking zombies continuously.',
    baseMaxLevel: 4,
    costs: [95, 185, 320, 500, 780],
    effectSummary: (lvl) => {
      if (lvl === 0) return 'No side turrets mounted';
      if (lvl === 1) return 'Lv 1: Port tank auto-gun';
      if (lvl === 2) return 'Lv 2: Port & Starboard twin mounts';
      if (lvl === 3) return 'Lv 3: Rapid dual-feed side turrets';
      if (lvl === 4) return 'Lv 4: Heavy armor-piercing twin turrets';
      return 'Lv 5: Overcharged quad-feed piercing rail-turrets';
    },
  },
  cabFlak: {
    id: 'cabFlak',
    name: 'Cab Roof Autocannon',
    description:
      'Installs a 360-degree explosive flak cannon on the rear deck prioritizing Brutes, Spitters, and Bosses.',
    baseMaxLevel: 4,
    costs: [150, 270, 440, 680, 980],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmed rear roof'
        : `Lv ${lvl}: Auto explosive shells (${45 + lvl * 32} blast dmg)`,
  },
  steamBoiler: {
    id: 'steamBoiler',
    name: 'Overclocked Steam Boiler',
    description:
      'Upgrades coal firebox pressure for higher top speed, brisk acceleration, and a wider scalding Steam Blast.',
    baseMaxLevel: 4,
    costs: [80, 160, 280, 440, 680],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard boiler pressure'
        : `Lv ${lvl}: +${lvl * 18} km/h boost, +${lvl * 32}% Steam Blast power`,
  },
  flameSponsons: {
    id: 'flameSponsons',
    name: 'Flamethrower Sponsons',
    description:
      'Bolts pressurized coal-oil flame projectors along both flanks to incinerate swarming zombies in scorching arcs.',
    baseMaxLevel: 4,
    costs: [160, 290, 470, 720, 1040],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No flank flamethrowers installed'
        : `Lv ${lvl}: Auto twin flame jets (${18 + lvl * 13} burn dmg, ${175 + lvl * 28}px reach)`,
  },
  teslaCoil: {
    id: 'teslaCoil',
    name: 'Boiler Arc Tesla Spire',
    description:
      'Mounts a crackling copper dynamo spire atop the boiler that chains high-voltage lightning between nearby infected.',
    baseMaxLevel: 4,
    costs: [210, 360, 560, 840, 1180],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No electrical defense spire'
        : `Lv ${lvl}: Chains to ${1 + lvl} zombies (${34 + lvl * 22} arc dmg + brief stun)`,
  },
  reactiveSpikes: {
    id: 'reactiveSpikes',
    name: 'Saw-Skirt & Iron Cage',
    description:
      'Wraps the lower footplate in barbed steel girders and spinning saw-fenders that shred zombies touching the hull.',
    baseMaxLevel: 4,
    costs: [130, 240, 390, 600, 880],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Exposed running boards'
        : `Lv ${lvl}: ${24 + lvl * 22} thorns dmg on contact, -${lvl * 8}% acid damage`,
  },
  siegeMortar: {
    id: 'siegeMortar',
    name: 'Foredeck Siege Howitzer',
    description:
      'Installs a heavy iron bunker-buster mortar on the forward deck that lobs high-explosive shells into thick packs.',
    baseMaxLevel: 4,
    costs: [260, 440, 680, 980, 1360],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'No siege artillery mounted'
        : `Lv ${lvl}: Long-range barrage (${105 + lvl * 48} AoE dmg every ${Math.max(1.4, 3.6 - lvl * 0.44).toFixed(1)}s)`,
  },
};

export const WAVE_COOLDOWN_SECONDS = 60;
export const DAY_DURATION_SECONDS = 90;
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
  ordnanceAboard = false
) {
  const def = WEAPONS[id];
  const lvlIndex = Math.max(0, level - 1);
  const dmgBoost = ordnanceAboard ? 1.15 : 1;
  const reloadScale = ordnanceAboard ? 0.75 : 1;
  return {
    damage: Math.round(
      (def.baseDamage + def.damagePerLevel * lvlIndex) * dmgBoost
    ),
    fireIntervalMs: Math.max(
      55,
      def.fireIntervalMs - def.fireIntervalStepMs * lvlIndex
    ),
    magSize: def.magSize + def.magPerLevel * lvlIndex,
    reloadMs: Math.max(
      420,
      Math.round((def.reloadMs - lvlIndex * 85) * reloadScale)
    ),
    pellets: def.pellets + (id === 'shotgun' && level >= 3 ? level - 2 : 0),
    pierce: def.pierce + (id === 'rifle' && level >= 3 ? level - 2 : 0),
    explosiveRadius:
      def.explosiveRadius > 0 ? def.explosiveRadius + lvlIndex * 18 : 0,
    spreadRad: def.spreadRad,
    projectileSpeed: def.projectileSpeed,
    knockback: def.knockback + lvlIndex * 20,
    color: def.color,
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
  locomotiveId: LocomotiveId = 'e2'
): number {
  return 140 + LOCOMOTIVES[locomotiveId].bonusHullHp + boilerArmorLevel * 65;
}

export function getLocomotiveMaxSpeedKmh(
  locomotiveId: LocomotiveId,
  steamBoilerLevel: number
): number {
  const loco = LOCOMOTIVES[locomotiveId];
  if (loco.maxSpeedKmhOverride !== null) {
    return loco.maxSpeedKmhOverride;
  }
  return 78 + steamBoilerLevel * 18;
}

export function getLocomotiveMaxForwardPxPerSec(
  locomotiveId: LocomotiveId,
  steamBoilerLevel: number
): number {
  if (LOCOMOTIVES[locomotiveId].maxSpeedKmhOverride !== null) {
    return 760 + steamBoilerLevel * 24;
  }
  return 330 + steamBoilerLevel * 72;
}
