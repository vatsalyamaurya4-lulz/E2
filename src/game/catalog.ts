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

export function getWaveZombieCount(wave: number): number {
  return 10 + Math.max(0, wave - 1) * 4;
}

export const LOCATION_ORDER: LocationId[] = [
  'ashford_siding',
  'rustbelt_switchyard',
  'ironworks_warehouse',
  'foundry_warehouse',
  'blackwater_warehouse',
  'signalman_outpost',
];

export const LOCATIONS: Record<LocationId, MapLocationDefinition> = {
  ashford_siding: {
    id: 'ashford_siding',
    name: 'Ashford Siding',
    subtitle: 'Starting Railhead',
    kind: 'outpost',
    mapX: 15,
    mapY: 56,
    connections: ['rustbelt_switchyard', 'signalman_outpost'],
    groundTint: '#2E2B27',
    dustTint: '#3A3530',
    description:
      'A weathered brick signal siding at the edge of the ash plains. A stranded rail surveyor signals from the timber platform.',
    npcId: 'survivor',
    npcName: 'Eli Vance',
    npcRole: 'Survivor · Rail Navigator',
  },
  rustbelt_switchyard: {
    id: 'rustbelt_switchyard',
    name: 'Rustbelt Switchyard',
    subtitle: 'Scavenger Junction',
    kind: 'outpost',
    mapX: 38,
    mapY: 25,
    connections: ['ashford_siding', 'ironworks_warehouse', 'signalman_outpost'],
    groundTint: '#312A24',
    dustTint: '#41352C',
    description:
      'A maze of derailed boxcars and junction levers. A seasoned lockbreaker camps by an oil-drum fire watching the freight lines.',
    npcId: 'pillager',
    npcName: 'Krag Rusk',
    npcRole: 'Pillager · Warehouse Raider',
  },
  ironworks_warehouse: {
    id: 'ironworks_warehouse',
    name: 'Ironworks Freight Depot',
    subtitle: 'Tier 1 Warehouse',
    kind: 'warehouse',
    mapX: 65,
    mapY: 20,
    connections: ['rustbelt_switchyard', 'foundry_warehouse'],
    groundTint: '#2A2C2A',
    dustTint: '#363A36',
    description:
      'Padlocked corrugated freight bays stacked with pre-collapse brass fittings, copper wire, and company payroll strongboxes.',
    warehouseTier: 1,
    warehouseLootMin: 150,
    warehouseLootMax: 200,
    warehouseRestockWaves: 2,
  },
  foundry_warehouse: {
    id: 'foundry_warehouse',
    name: 'Old Foundry Cold-Storage',
    subtitle: 'Tier 2 Warehouse',
    kind: 'warehouse',
    mapX: 84,
    mapY: 46,
    connections: ['ironworks_warehouse', 'blackwater_warehouse', 'signalman_outpost'],
    groundTint: '#2F2724',
    dustTint: '#3F332E',
    description:
      'Reinforced foundry storage vaults along the eastern spur. Heavy shutter gates guard valuable industrial bullion and rail parts.',
    warehouseTier: 2,
    warehouseLootMin: 245,
    warehouseLootMax: 320,
    warehouseRestockWaves: 2,
  },
  blackwater_warehouse: {
    id: 'blackwater_warehouse',
    name: 'Blackwater Munitions Vault',
    subtitle: 'Tier 3 Warehouse',
    kind: 'warehouse',
    mapX: 73,
    mapY: 79,
    connections: ['foundry_warehouse', 'signalman_outpost'],
    groundTint: '#26292D',
    dustTint: '#33383E',
    description:
      'An armored military railhead bunker built to store war-chest reserves and ordnance crates. Highest coin haul on the line.',
    warehouseTier: 3,
    warehouseLootMin: 380,
    warehouseLootMax: 475,
    warehouseRestockWaves: 3,
  },
  signalman_outpost: {
    id: 'signalman_outpost',
    name: "Signalman's Shed",
    subtitle: 'Field Repair Depot',
    kind: 'outpost',
    mapX: 41,
    mapY: 76,
    connections: [
      'ashford_siding',
      'rustbelt_switchyard',
      'foundry_warehouse',
      'blackwater_warehouse',
    ],
    groundTint: '#292B28',
    dustTint: '#353933',
    description:
      'A stone locomotive shed with an overhead hoist and pressurized boiler valves. A veteran railway mechanic maintains the line.',
    npcId: 'mechanic',
    npcName: 'Hilda Greaves',
    npcRole: 'Mechanic · Field Repairs',
  },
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
