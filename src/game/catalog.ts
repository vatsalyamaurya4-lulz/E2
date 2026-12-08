import type {
  LocationId,
  MapLocationDefinition,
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

export const TRAIN_UPGRADE_ORDER: TrainUpgradeId[] = [
  'ramPlow',
  'boilerArmor',
  'tankTurrets',
  'cabFlak',
  'steamBoiler',
];

export const TRAIN_UPGRADES: Record<TrainUpgradeId, TrainUpgradeDefinition> = {
  ramPlow: {
    id: 'ramPlow',
    name: 'Spiked Ram Plow',
    description:
      'Bolts a heavy welded steel cowcatcher onto the E2 buffer beam. Crushes zombies and barricades at speed.',
    maxLevel: 4,
    costs: [65, 135, 240, 390],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmored buffers (low ram damage)'
        : `Lv ${lvl}: ${45 + lvl * 42} ram damage, -${lvl * 18}% front impact`,
  },
  boilerArmor: {
    id: 'boilerArmor',
    name: 'Riveted Boiler Armor',
    description:
      'Welds reinforced scrap steel plating over the E2 side tanks and cab, raising max hull durability.',
    maxLevel: 4,
    costs: [70, 145, 260, 420],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard iron casing (140 HP)'
        : `Lv ${lvl}: ${140 + lvl * 55} Max Hull HP, -${lvl * 8}% claw damage`,
  },
  tankTurrets: {
    id: 'tankTurrets',
    name: 'Side-Tank Auto-Turrets',
    description:
      'Mounts automated swivel guns atop the iconic E2 water tanks to track and mow down flanking zombies.',
    maxLevel: 4,
    costs: [95, 185, 320, 500],
    effectSummary: (lvl) => {
      if (lvl === 0) return 'No side turrets mounted';
      if (lvl === 1) return 'Lv 1: Port water-tank auto-gun';
      if (lvl === 2) return 'Lv 2: Port & Starboard twin mounts';
      if (lvl === 3) return 'Lv 3: Rapid dual-feed side turrets';
      return 'Lv 4: Heavy armor-piercing twin turrets';
    },
  },
  cabFlak: {
    id: 'cabFlak',
    name: 'Cab Roof Autocannon',
    description:
      'Installs a 360-degree explosive flak cannon on the E2 cab roof prioritizing Brutes, Spitters, and Bosses.',
    maxLevel: 4,
    costs: [150, 270, 440, 680],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Unarmed cab roof'
        : `Lv ${lvl}: Auto explosive shells (${45 + lvl * 28} blast dmg)`,
  },
  steamBoiler: {
    id: 'steamBoiler',
    name: 'Overclocked Steam Boiler',
    description:
      'Upgrades coal firebox pressure for higher top speed, faster acceleration, and a wider scalding Steam Blast.',
    maxLevel: 4,
    costs: [80, 160, 280, 440],
    effectSummary: (lvl) =>
      lvl === 0
        ? 'Standard E2 pressure (72 km/h max)'
        : `Lv ${lvl}: ${72 + lvl * 15} km/h max, +${lvl * 30}% Steam Blast power`,
  },
};

export const WAVE_COOLDOWN_SECONDS = 60;
export const DAY_DURATION_SECONDS = 90;
export const PIXELS_PER_METER = 16;
export const LOOP_CIRCUMFERENCE_METERS = 7200;
export const LOOP_CIRCUMFERENCE_PX =
  LOOP_CIRCUMFERENCE_METERS * PIXELS_PER_METER;
export const STATION_INTERACT_RADIUS = 265;
export const MAX_ACTIVE_CARGO = 2;
export const HOPETOWN_DEFENSE_COSTS = [280, 520, 820];

// Circular SVG chart geometry (viewBox 0 0 100 100)
export const RING_CHART_CX = 50;
export const RING_CHART_CY = 50;
export const RING_CHART_R = 37;

export function wrapMeters(meters: number): number {
  const m = meters % LOOP_CIRCUMFERENCE_METERS;
  return m < 0 ? m + LOOP_CIRCUMFERENCE_METERS : m;
}

export function wrapPx(px: number): number {
  const w = px % LOOP_CIRCUMFERENCE_PX;
  return w < 0 ? w + LOOP_CIRCUMFERENCE_PX : w;
}

/**
 * Shortest signed distance in pixels from `fromPx` to `targetModPx` around the circular loop.
 * Positive = Clockwise (drive D), Negative = Counter-Clockwise (reverse A).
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
 * Shortest signed distance in meters from `fromMeters` to `targetMeters` around the 7,200m ring.
 * Positive = Clockwise (drive D), Negative = Counter-Clockwise (reverse A).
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

/**
 * Projects a meter position along the 7,200m ring onto the circular SVG map.
 * 0m (Ashlands Railhead Spawn) sits at 12 o'clock (-PI/2) and proceeds clockwise.
 */
export function getRingChartCoords(
  meters: number,
  radiusOffset = 0
): { x: number; y: number; angleRad: number } {
  const wrapped = wrapMeters(meters);
  const angleRad =
    -Math.PI / 2 + (wrapped / LOOP_CIRCUMFERENCE_METERS) * Math.PI * 2;
  const r = RING_CHART_R + radiusOffset;
  return {
    x: RING_CHART_CX + Math.cos(angleRad) * r,
    y: RING_CHART_CY + Math.sin(angleRad) * r,
    angleRad,
  };
}

export function getWaveZombieCount(wave: number): number {
  return 10 + Math.max(0, wave - 1) * 4;
}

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
    subtitle: '360 m · Rail Outpost',
    kind: 'outpost',
    distanceMeters: 360,
    groundTint: '#2E2B27',
    dustTint: '#3A3530',
    description:
      'A weathered brick signal box along the northern curve of the ring. A stranded rail surveyor signals from the timber platform.',
    npcId: 'survivor',
    npcName: 'Eli Vance',
    npcRole: 'Survivor · Ring Navigator',
  }),
  millbrook_town: makeLocation({
    id: 'millbrook_town',
    name: 'Millbrook Crossing',
    subtitle: '780 m · Trading Town',
    kind: 'town',
    distanceMeters: 780,
    groundTint: '#2C2D27',
    dustTint: '#393B32',
    description:
      'A fortified timber-mill settlement built beside the old canal trestle. Merchants pay top brass to haul milled planks and grain around the ring.',
    npcId: 'merchant',
    npcName: 'Clara Finch',
    npcRole: 'Stationmaster · Freight Broker',
    townSpecialtyGoods: ['Milled Timber Beams', 'Sealed Grain Sacks'],
  }),
  ironworks_warehouse: makeLocation({
    id: 'ironworks_warehouse',
    name: 'Ironworks Freight Depot',
    subtitle: '1,180 m · Tier 1 Warehouse',
    kind: 'warehouse',
    distanceMeters: 1180,
    groundTint: '#2A2C2A',
    dustTint: '#363A36',
    description:
      'Padlocked corrugated freight bays stacked with pre-collapse brass fittings, copper wire, and company payroll strongboxes.',
    warehouseTier: 1,
    warehouseLootMin: 170,
    warehouseLootMax: 230,
    warehouseRestockWaves: 2,
  }),
  rustbelt_switchyard: makeLocation({
    id: 'rustbelt_switchyard',
    name: 'Rustbelt Switchyard',
    subtitle: '1,560 m · Raider Outpost',
    kind: 'outpost',
    distanceMeters: 1560,
    groundTint: '#312A24',
    dustTint: '#41352C',
    description:
      'A sprawling eastern junction of derailed boxcars. A seasoned lockbreaker camps beside an oil-drum fire.',
    npcId: 'pillager',
    npcName: 'Krag Rusk',
    npcRole: 'Pillager · Warehouse Raider',
  }),
  redwater_town: makeLocation({
    id: 'redwater_town',
    name: 'Redwater Junction',
    subtitle: '2,020 m · Trading Town',
    kind: 'town',
    distanceMeters: 2020,
    groundTint: '#312926',
    dustTint: '#423632',
    description:
      'An iron-oxide pump town perched over deep artesian wells. Trades heavy copper piping and pressure valves with every town on the circuit.',
    npcId: 'merchant',
    npcName: 'Tomas Hale',
    npcRole: 'Dispatcher · Waterworks Guild',
    townSpecialtyGoods: ['Copper Pump Tubing', 'Brass Boiler Valves'],
  }),
  signalman_outpost: makeLocation({
    id: 'signalman_outpost',
    name: "Signalman's Shed",
    subtitle: '2,460 m · Repair Outpost',
    kind: 'outpost',
    distanceMeters: 2460,
    groundTint: '#292B28',
    dustTint: '#353933',
    description:
      'A stone locomotive shed on the southeast arc with an overhead hoist and pressurized boiler valves manned by a veteran railway mechanic.',
    npcId: 'mechanic',
    npcName: 'Hilda Greaves',
    npcRole: 'Mechanic · Field Repairs',
  }),
  coalridge_town: makeLocation({
    id: 'coalridge_town',
    name: 'Coalridge Township',
    subtitle: '2,900 m · Trading Town',
    kind: 'town',
    distanceMeters: 2900,
    groundTint: '#262524',
    dustTint: '#353230',
    description:
      'A soot-stained mining town cut into black shale hills. Pays 800–1,000 coins to locomotive crews willing to haul anthracite coal and iron ingots.',
    npcId: 'merchant',
    npcName: 'Gideon Moss',
    npcRole: 'Foreman · Mining Syndicate',
    townSpecialtyGoods: ['Anthracite Coal Crates', 'Smelted Iron Ingots'],
  }),
  foundry_warehouse: makeLocation({
    id: 'foundry_warehouse',
    name: 'Old Foundry Cold-Storage',
    subtitle: '3,360 m · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 3360,
    groundTint: '#2F2724',
    dustTint: '#3F332E',
    description:
      'Reinforced foundry storage vaults along the southern industrial belt. Heavy shutter gates guard valuable bullion and rail parts.',
    warehouseTier: 2,
    warehouseLootMin: 260,
    warehouseLootMax: 345,
    warehouseRestockWaves: 2,
  }),
  hopetown: makeLocation({
    id: 'hopetown',
    name: 'HopeTown',
    subtitle: '3,760 m · Sheltered Sanctuary',
    kind: 'hopetown',
    distanceMeters: 3760,
    groundTint: '#2A2C2E',
    dustTint: '#393C3F',
    description:
      'A scarred civilian refuge at the southern crown of the ring. Its outer blast walls and sandbag lines lie shattered from past sieges, and townspeople shelter inside concrete bunkers—yet every day they pool brass coins and relief goods for any friendly locomotive that passes.',
    npcId: 'warden',
    npcName: 'Mayor Evelyn Brooks',
    npcRole: 'HopeTown Warden · Daily Supplies',
  }),
  bramblewood_town: makeLocation({
    id: 'bramblewood_town',
    name: 'Bramblewood Halt',
    subtitle: '4,240 m · Trading Town',
    kind: 'town',
    distanceMeters: 4240,
    groundTint: '#272C26',
    dustTint: '#343D33',
    description:
      'A terraced greenhouse village wrapped in thorn hedges southwest of HopeTown. Exports filtered water barrels and medicinal herb chests.',
    npcId: 'merchant',
    npcName: 'Nadia Okafor',
    npcRole: 'Merchant · Apothecary Yard',
    townSpecialtyGoods: ['Medicinal Herb Chests', 'Filtered Water Casks'],
  }),
  cinder_warehouse: makeLocation({
    id: 'cinder_warehouse',
    name: 'Cinder Ridge Freight Yard',
    subtitle: '4,680 m · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 4680,
    groundTint: '#2D2826',
    dustTint: '#3D3532',
    description:
      'High-ground freight sidings overlooking ash ravines. Sealed supply wagons hold salvageable brass, shells, and boiler valves.',
    warehouseTier: 2,
    warehouseLootMin: 320,
    warehouseLootMax: 410,
    warehouseRestockWaves: 2,
  }),
  ordnance_outpost: makeLocation({
    id: 'ordnance_outpost',
    name: 'Ordnance Bunker',
    subtitle: '5,100 m · Military Outpost',
    kind: 'outpost',
    distanceMeters: 5100,
    groundTint: '#27282A',
    dustTint: '#35373B',
    description:
      'A reinforced artillery casemate guarding the western rail curve. A former railway armorer maintains spare magazines and rapid-load racks.',
    npcId: 'ordnance',
    npcName: 'Sgt. Victor Korr',
    npcRole: 'Armorer · Reload & Damage Crew',
  }),
  saltflats_town: makeLocation({
    id: 'saltflats_town',
    name: 'Saltflats Market',
    subtitle: '5,520 m · Trading Town',
    kind: 'town',
    distanceMeters: 5520,
    groundTint: '#302E29',
    dustTint: '#423E36',
    description:
      'A windswept alkali rail bazaar where dry-cured rations and industrial salt sacks are loaded onto armored freight tenders.',
    npcId: 'merchant',
    npcName: 'Marek Novak',
    npcRole: 'Broker · Saltflats Exchange',
    townSpecialtyGoods: ['Cured Ration Tins', 'Industrial Salt Sacks'],
  }),
  blackwater_warehouse: makeLocation({
    id: 'blackwater_warehouse',
    name: 'Blackwater Munitions Vault',
    subtitle: '5,960 m · Tier 3 Warehouse',
    kind: 'warehouse',
    distanceMeters: 5960,
    groundTint: '#25292E',
    dustTint: '#323840',
    description:
      'An armored military railhead bunker along the northwest curve. Stores the largest war-chest coin haul and full ordnance restocks.',
    warehouseTier: 3,
    warehouseLootMin: 440,
    warehouseLootMax: 550,
    warehouseRestockWaves: 3,
  }),
  pinecrest_town: makeLocation({
    id: 'pinecrest_town',
    name: 'Pinecrest Depot',
    subtitle: '6,380 m · Trading Town',
    kind: 'town',
    distanceMeters: 6380,
    groundTint: '#272B29',
    dustTint: '#353B38',
    description:
      'A highland logging and machine-tool town perched on the northwest ridge. Contracts high-paying deliveries of refined oil and precision gauges.',
    npcId: 'merchant',
    npcName: 'Eleanor Ward',
    npcRole: 'Factor · Ridge Machine Works',
    townSpecialtyGoods: ['Refined Lubricant Oil', 'Precision Brass Tools'],
  }),
  clinic_outpost: makeLocation({
    id: 'clinic_outpost',
    name: 'St. Jude Field Clinic',
    subtitle: '6,800 m · Medical Outpost',
    kind: 'outpost',
    distanceMeters: 6800,
    groundTint: '#282C2D',
    dustTint: '#363C3E',
    description:
      'A converted whitewashed hospital carriage tucked just west of the northern railhead. A wasteland medic patches hulls and crews alike.',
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
  // Shortest distance on a 7200m ring ranges roughly 800m..3600m -> maps cleanly to 800..1000 Coins
  const ratio = Math.max(0, Math.min(1, (dist - 800) / 2800));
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
    damage: Math.round((def.baseDamage + def.damagePerLevel * lvlIndex) * dmgBoost),
    fireIntervalMs: Math.max(
      55,
      def.fireIntervalMs - def.fireIntervalStepMs * lvlIndex
    ),
    magSize: def.magSize + def.magPerLevel * lvlIndex,
    reloadMs: Math.max(420, Math.round((def.reloadMs - lvlIndex * 85) * reloadScale)),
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

export function getMaxHullHp(boilerArmorLevel: number): number {
  return 140 + boilerArmorLevel * 55;
}
