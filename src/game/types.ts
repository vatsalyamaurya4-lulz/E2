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
  | 'millbrook_town'
  | 'ironworks_warehouse'
  | 'rustbelt_switchyard'
  | 'redwater_town'
  | 'signalman_outpost'
  | 'coalridge_town'
  | 'foundry_warehouse'
  | 'hopetown'
  | 'bramblewood_town'
  | 'cinder_warehouse'
  | 'ordnance_outpost'
  | 'saltflats_town'
  | 'blackwater_warehouse'
  | 'pinecrest_town'
  | 'clinic_outpost';

export type LocationKind = 'outpost' | 'warehouse' | 'town' | 'hopetown';

export type NpcId =
  | 'survivor'
  | 'pillager'
  | 'mechanic'
  | 'ordnance'
  | 'medic'
  | 'warden'
  | 'merchant';

export interface MapLocationDefinition {
  id: LocationId;
  name: string;
  subtitle: string;
  kind: LocationKind;
  distanceMeters: number; // position along 0..7200m circular ring (0m = 12 o'clock Spawn)
  worldX: number; // distanceMeters * PIXELS_PER_METER
  mapX: number; // 0..100 SVG chart coordinate on circular ring
  mapY: number; // 0..100 SVG chart coordinate on circular ring
  groundTint: string;
  dustTint: string;
  description: string;
  npcId?: NpcId;
  npcName?: string;
  npcRole?: string;
  townSpecialtyGoods?: [string, string];
  warehouseTier?: 1 | 2 | 3;
  warehouseLootMin?: number;
  warehouseLootMax?: number;
  warehouseRestockWaves?: number;
}

export interface CrewState {
  survivorAboard: boolean;
  pillagerAboard: boolean;
  ordnanceAboard: boolean;
  medicAboard: boolean;
}

export interface CargoContract {
  id: string;
  goodsName: string;
  originId: LocationId;
  destinationId: LocationId;
  payout: number; // 800..1000 coins
  fromHopeTown?: boolean;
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
  tankTurrets: number; // 0 to 4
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
  day: number;
  dayProgress: number; // 0..1 progress to next dawn
  distanceMeters: number; // total odometer distance driven
  trainPositionMeters: number; // live circular ring position 0..7199m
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
  ordnanceResupplyUsedWave: number;
  medicPatchUsedDay: number;
  hopeTownLastClaimedDay: number;
  hopeTownDefenseLevel: number; // 0..3 (starts shattered at 0)
  activeCargo: CargoContract[];
  availableContractsAtNearby: CargoContract[];
  deliveriesCompleted: number;
  lastRaidSummary: { locationName: string; coins: number; ammoRefilled: boolean } | null;
  lastDeliverySummary: { goodsName: string; destinationName: string; coins: number } | null;
  lastHopeTownSummary: { kind: 'coins' | 'goods'; coins: number; goodsName?: string; destinationName?: string } | null;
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
