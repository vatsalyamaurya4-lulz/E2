export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WORKSHOP'
  | 'MAP'
  | 'INTERACT'
  | 'GAME_OVER';

export type WeaponId = 'pistol' | 'shotgun' | 'smg' | 'rifle' | 'launcher';

export type TrainUpgradeId =
  | 'ramPlow'
  | 'boilerArmor'
  | 'tankTurrets'
  | 'cabFlak'
  | 'steamBoiler';

export type ZombieKind = 'shambler' | 'runner' | 'spitter' | 'brute' | 'boss';

export type LocationId =
  | 'ashford_siding'
  | 'ironworks_warehouse'
  | 'rustbelt_switchyard'
  | 'signalman_outpost'
  | 'foundry_warehouse'
  | 'cinder_warehouse'
  | 'blackwater_warehouse';

export type LocationKind = 'outpost' | 'warehouse';

export type NpcId = 'survivor' | 'pillager' | 'mechanic';

export interface MapLocationDefinition {
  id: LocationId;
  name: string;
  subtitle: string;
  kind: LocationKind;
  distanceMeters: number; // physical position along the 0..2400m railway
  worldX: number; // physical canvas X coordinate (distanceMeters * 16)
  mapX: number; // 0..100 SVG chart coordinate
  mapY: number; // 0..100 SVG chart coordinate
  groundTint: string;
  dustTint: string;
  description: string;
  npcId?: NpcId;
  npcName?: string;
  npcRole?: string;
  warehouseTier?: 1 | 2 | 3;
  warehouseLootMin?: number;
  warehouseLootMax?: number;
  warehouseRestockWaves?: number;
}

export interface CrewState {
  survivorAboard: boolean;
  pillagerAboard: boolean;
}

export interface WarehouseStatus {
  raidedAtWave: number | null;
  raidsCompleted: number;
}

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

export type WavePhase = 'COMBAT' | 'COOLDOWN';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  distanceMeters: number; // furthest distance reached
  trainPositionMeters: number; // live physical position along railway (0..2450m)
  wave: number;
  wavePhase: WavePhase;
  waveTotalZombies: number;
  waveZombiesRemaining: number;
  waveCooldownSeconds: number;
  nearbyLocationId: LocationId | null;
  nearbyLocationName: string | null;
  waypointLocationId: LocationId | null;
  regionLabel: string;
  crew: CrewState;
  warehouses: Record<LocationId, WarehouseStatus>;
  discoveredLocations: LocationId[];
  canInteractNow: boolean;
  interactPromptLabel: string | null;
  mechanicTuneUsedWave: number;
  lastRaidSummary: { locationName: string; coins: number; ammoRefilled: boolean } | null;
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
