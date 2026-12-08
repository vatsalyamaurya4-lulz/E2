export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WORKSHOP'
  | 'GAME_OVER';

export type WeaponId = 'pistol' | 'shotgun' | 'smg' | 'rifle' | 'launcher';

export type TrainUpgradeId =
  | 'ramPlow'
  | 'boilerArmor'
  | 'tankTurrets'
  | 'cabFlak'
  | 'steamBoiler';

export type ZombieKind = 'shambler' | 'runner' | 'spitter' | 'brute' | 'boss';

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  shortName: string;
  hotkey: string;
  description: string;
  unlockCost: number;
  upgradeCosts: [number, number, number]; // Lv1->2, Lv2->3, Lv3->4
  baseDamage: number;
  damagePerLevel: number;
  fireIntervalMs: number;
  fireIntervalStepMs: number;
  magSize: number;
  magPerLevel: number;
  reloadMs: number;
  pellets: number;
  spreadRad: number;
  projectileSpeed: number;
  pierce: number;
  explosiveRadius: number;
  knockback: number;
  color: string;
}

export interface TrainUpgradeDefinition {
  id: TrainUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  effectSummary: (level: number) => string;
}

export interface PlayerWeaponState {
  unlocked: boolean;
  level: number; // 1 to 4
  ammo: number;
}

export interface TrainUpgradesState {
  ramPlow: number; // 0 to 4
  boilerArmor: number; // 0 to 4
  tankTurrets: number; // 0 to 4 (Lv1 port, Lv2 port+starboard, Lv3 dual barrel, Lv4 heavy AP)
  cabFlak: number; // 0 to 4
  steamBoiler: number; // 0 to 4
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  distanceMeters: number;
  sectorIndex: number;
  sectorName: string;
  wave: number;
  speedKmh: number;
  throttle: number; // -1 to 1
  steamCharge: number; // 0 to 100
  activeWeapon: WeaponId;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  reloadProgress: number; // 0 to 1
  weapons: Record<WeaponId, PlayerWeaponState>;
  upgrades: TrainUpgradesState;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  repairCost: number;
  bannerMessage: string | null;
  highScore: number;
}
