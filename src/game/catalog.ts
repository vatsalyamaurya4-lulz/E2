import type {
  TrainUpgradeDefinition,
  TrainUpgradeId,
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

export const SECTORS = [
  { name: 'Ashen Yard', groundTint: '#2E2B27', dustTint: '#3A3530' },
  { name: 'Rust Crossing', groundTint: '#312A25', dustTint: '#41352C' },
  { name: 'Dead Pine Gorge', groundTint: '#262B27', dustTint: '#313832' },
  { name: 'Blight Viaduct', groundTint: '#2B282C', dustTint: '#383339' },
  { name: 'Iron Terminus', groundTint: '#2D2523', dustTint: '#3F312D' },
];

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
