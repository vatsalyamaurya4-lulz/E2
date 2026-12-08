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
        ? 'Standard E2 pressure (64 km/h max)'
        : `Lv ${lvl}: ${64 + lvl * 14} km/h max, +${lvl * 30}% Steam Blast power`,
  },
};

export const WAVE_COOLDOWN_SECONDS = 60;
export const PIXELS_PER_METER = 16;
export const TRACK_MIN_METERS = 0;
export const TRACK_MAX_METERS = 2450;
export const TRACK_MIN_X = -240;
export const TRACK_MAX_X = TRACK_MAX_METERS * PIXELS_PER_METER;
export const STATION_INTERACT_RADIUS = 255;

export function getWaveZombieCount(wave: number): number {
  return 10 + Math.max(0, wave - 1) * 4;
}

export const LOCATION_ORDER: LocationId[] = [
  'ashford_siding',
  'ironworks_warehouse',
  'rustbelt_switchyard',
  'signalman_outpost',
  'foundry_warehouse',
  'cinder_warehouse',
  'blackwater_warehouse',
];

export const LOCATIONS: Record<LocationId, MapLocationDefinition> = {
  ashford_siding: {
    id: 'ashford_siding',
    name: 'Ashford Signal Box',
    subtitle: '320 m East · Outpost',
    kind: 'outpost',
    distanceMeters: 320,
    worldX: 320 * PIXELS_PER_METER,
    mapX: 19,
    mapY: 66,
    groundTint: '#2E2B27',
    dustTint: '#3A3530',
    description:
      'A weathered brick signal box three hundred meters down the line from spawn. A stranded rail surveyor signals from the timber platform.',
    npcId: 'survivor',
    npcName: 'Eli Vance',
    npcRole: 'Survivor · Rail Navigator',
  },
  ironworks_warehouse: {
    id: 'ironworks_warehouse',
    name: 'Ironworks Freight Depot',
    subtitle: '680 m East · Tier 1 Warehouse',
    kind: 'warehouse',
    distanceMeters: 680,
    worldX: 680 * PIXELS_PER_METER,
    mapX: 32,
    mapY: 36,
    groundTint: '#2A2C2A',
    dustTint: '#363A36',
    description:
      'Padlocked corrugated freight bays stacked with pre-collapse brass fittings, copper wire, and company payroll strongboxes.',
    warehouseTier: 1,
    warehouseLootMin: 155,
    warehouseLootMax: 210,
    warehouseRestockWaves: 2,
  },
  rustbelt_switchyard: {
    id: 'rustbelt_switchyard',
    name: 'Rustbelt Switchyard',
    subtitle: '980 m East · Outpost',
    kind: 'outpost',
    distanceMeters: 980,
    worldX: 980 * PIXELS_PER_METER,
    mapX: 46,
    mapY: 22,
    groundTint: '#312A24',
    dustTint: '#41352C',
    description:
      'A sprawling junction of derailed boxcars nearly a kilometer out. A seasoned lockbreaker camps beside an oil-drum fire.',
    npcId: 'pillager',
    npcName: 'Krag Rusk',
    npcRole: 'Pillager · Warehouse Raider',
  },
  signalman_outpost: {
    id: 'signalman_outpost',
    name: "Signalman's Shed",
    subtitle: '1,320 m East · Repair Outpost',
    kind: 'outpost',
    distanceMeters: 1320,
    worldX: 1320 * PIXELS_PER_METER,
    mapX: 58,
    mapY: 54,
    groundTint: '#292B28',
    dustTint: '#353933',
    description:
      'A mid-line stone locomotive shed with an overhead hoist and pressurized boiler valves manned by a veteran railway mechanic.',
    npcId: 'mechanic',
    npcName: 'Hilda Greaves',
    npcRole: 'Mechanic · Field Repairs',
  },
  foundry_warehouse: {
    id: 'foundry_warehouse',
    name: 'Old Foundry Cold-Storage',
    subtitle: '1,640 m East · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 1640,
    worldX: 1640 * PIXELS_PER_METER,
    mapX: 72,
    mapY: 74,
    groundTint: '#2F2724',
    dustTint: '#3F332E',
    description:
      'Reinforced foundry storage vaults along the eastern industrial belt. Heavy shutter gates guard valuable bullion and rail parts.',
    warehouseTier: 2,
    warehouseLootMin: 250,
    warehouseLootMax: 330,
    warehouseRestockWaves: 2,
  },
  cinder_warehouse: {
    id: 'cinder_warehouse',
    name: 'Cinder Ridge Freight Yard',
    subtitle: '1,980 m East · Tier 2 Warehouse',
    kind: 'warehouse',
    distanceMeters: 1980,
    worldX: 1980 * PIXELS_PER_METER,
    mapX: 84,
    mapY: 46,
    groundTint: '#2D2826',
    dustTint: '#3D3532',
    description:
      'High-ground freight sidings overlooking ash ravines. Sealed supply wagons hold salvageable brass, shells, and boiler valves.',
    warehouseTier: 2,
    warehouseLootMin: 300,
    warehouseLootMax: 385,
    warehouseRestockWaves: 2,
  },
  blackwater_warehouse: {
    id: 'blackwater_warehouse',
    name: 'Blackwater Munitions Vault',
    subtitle: '2,350 m East · Tier 3 Warehouse',
    kind: 'warehouse',
    distanceMeters: 2350,
    worldX: 2350 * PIXELS_PER_METER,
    mapX: 92,
    mapY: 22,
    groundTint: '#25292E',
    dustTint: '#323840',
    description:
      'The armored military railhead bunker at the far eastern terminus. Stores the largest war-chest coin haul and full ordnance restocks.',
    warehouseTier: 3,
    warehouseLootMin: 420,
    warehouseLootMax: 520,
    warehouseRestockWaves: 3,
  },
};

// Ordered route anchors along the 0..2450m railway for plotting the live E2 marker on the SVG map
export const ROUTE_CHART_POINTS: Array<{ meters: number; x: number; y: number }> = [
  { meters: 0, x: 7, y: 78 },
  ...LOCATION_ORDER.map((id) => ({
    meters: LOCATIONS[id].distanceMeters,
    x: LOCATIONS[id].mapX,
    y: LOCATIONS[id].mapY,
  })),
  { meters: TRACK_MAX_METERS, x: 95, y: 15 },
];

export function getChartCoordsAtMeters(meters: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(TRACK_MAX_METERS, meters));
  for (let i = 0; i < ROUTE_CHART_POINTS.length - 1; i++) {
    const a = ROUTE_CHART_POINTS[i];
    const b = ROUTE_CHART_POINTS[i + 1];
    if (clamped >= a.meters && clamped <= b.meters) {
      const span = Math.max(1, b.meters - a.meters);
      const t = (clamped - a.meters) / span;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
  }
  const last = ROUTE_CHART_POINTS[ROUTE_CHART_POINTS.length - 1];
  return { x: last.x, y: last.y };
}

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

export function getWeaponStats(id: WeaponId, level: number) {
  const def = WEAPONS[id];
  const lvlIndex = Math.max(0, level - 1);
  return {
    damage: def.baseDamage + def.damagePerLevel * lvlIndex,
    fireIntervalMs: Math.max(
      55,
      def.fireIntervalMs - def.fireIntervalStepMs * lvlIndex
    ),
    magSize: def.magSize + def.magPerLevel * lvlIndex,
    reloadMs: Math.max(550, def.reloadMs - lvlIndex * 85),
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
