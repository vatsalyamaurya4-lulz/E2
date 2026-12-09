export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WORKSHOP'
  | 'MAP'
  | 'INTERACT'
  | 'NOTES'
  | 'GAME_OVER';

export type PlayMode = 'TRAIN' | 'TOWN_EXPLORE' | 'RAID_EXPLORE';

export type WeaponId = 'pistol' | 'shotgun' | 'smg' | 'rifle' | 'launcher';

export type LocomotiveId = 'e2' | 'e1' | 'caledonian_812' | 'pannier_tank';

export type TrainUpgradeId =
  | 'ramPlow'
  | 'boilerArmor'
  | 'tankTurrets'
  | 'cabFlak'
  | 'steamBoiler'
  | 'flameSponsons'
  | 'teslaCoil'
  | 'reactiveSpikes'
  | 'siegeMortar';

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
  | 'grand_trainyard'
  | 'ordnance_outpost'
  | 'saltflats_town'
  | 'blackwater_warehouse'
  | 'pinecrest_town'
  | 'clinic_outpost';

export type LocationKind =
  | 'outpost'
  | 'warehouse'
  | 'town'
  | 'hopetown'
  | 'trainyard';

export type NpcId =
  | 'survivor'
  | 'pillager'
  | 'mechanic'
  | 'ordnance'
  | 'medic'
  | 'warden'
  | 'merchant'
  | 'trainmaster';

export interface LocomotiveDefinition {
  id: LocomotiveId;
  name: string;
  shortName: string;
  classCode: string;
  cost: number;
  liveryLabel: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  extraUpgradeLevels: number; // 0 for E2, +1 for E1 / Caledonian 812 / Pannier Tank
  maxSpeedKmhOverride: number | null; // 230 for Caledonian 812
  cargoCapacity: number; // 2 default, 4 for Pannier Tank
  bonusHullHp: number;
  extraArmament: boolean; // Pannier Tank extra nose twin-turrets & +25% turret firepower
  hasTender: boolean; // Caledonian 812 0-6-0 coal tender
  summary: string;
  buffs: string[];
}

export interface RiverCrossingDefinition {
  id: string;
  name: string;
  distanceMeters: number;
  worldX: number;
  widthPx: number;
  bridgeStyle: 'stone' | 'truss' | 'trestle' | 'steel';
  waterColor: string;
  shallowColor: string;
  angleOffset: number; // subtle river flow slant in radians
}

export interface MapLocationDefinition {
  id: LocationId;
  name: string;
  subtitle: string;
  kind: LocationKind;
  distanceMeters: number; // position along 0..14400m continuous closed loop
  worldX: number; // distanceMeters * PIXELS_PER_METER
  mapX: number; // SVG chart X coordinate along organic continuous loop
  mapY: number; // SVG chart Y coordinate along organic continuous loop
  groundTint: string;
  dustTint: string;
  description: string;
  npcId?: NpcId;
  npcName?: string;
  npcRole?: string;
  townSpecialtyGoods?: [string, string];
  paperFragment?: string; // 1 piece of paper per trading town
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
  baseMaxLevel: number; // 4 base, 5 with E1 / Caledonian 812 / Pannier Tank
  costs: [number, number, number, number, number]; // Lv1..Lv5
  effectSummary: (level: number) => string;
}

export interface PlayerWeaponState {
  unlocked: boolean;
  level: number; // 1 to 4
  ammo: number;
}

export interface TrainUpgradesState {
  ramPlow: number; // 0 to 4 (or 5)
  boilerArmor: number;
  tankTurrets: number;
  cabFlak: number;
  steamBoiler: number;
  flameSponsons: number;
  teslaCoil: number;
  reactiveSpikes: number;
  siegeMortar: number;
}

export type WavePhase = 'COMBAT' | 'COOLDOWN';

export interface ActiveDialogue {
  npcName: string;
  npcRole: string;
  text: string;
  actionKind?: 'open_freight' | 'heal_player' | 'none';
  actionLabel?: string;
}

export interface SaveGameData {
  version: number;
  savedAt: string;
  slotLabel: string;
  trainX: number;
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  totalDistancePx: number;
  day: number;
  dayElapsed: number;
  wave: number;
  wavePhase: WavePhase;
  waveTotalZombies: number;
  waveZombiesSpawned: number;
  waveKills: number;
  waveCooldownTimer: number;
  locomotiveId: LocomotiveId;
  ownedLocomotives: LocomotiveId[];
  upgrades: TrainUpgradesState;
  weapons: Record<WeaponId, PlayerWeaponState>;
  activeWeapon: WeaponId;
  crew: CrewState;
  warehouses: Record<LocationId, WarehouseStatus>;
  discoveredLocations: LocationId[];
  waypointLocationId: LocationId | null;
  mechanicTuneUsedWave: number;
  ordnanceResupplyUsedWave: number;
  medicPatchUsedDay: number;
  hopeTownLastClaimedDay: number;
  hopeTownDefenseLevel: number;
  activeCargo: CargoContract[];
  townContracts: Partial<Record<LocationId, CargoContract[]>>;
  nextContractSeq: number;
  deliveriesCompleted: number;
  steamCharge: number;
  collectedPaperTowns?: LocationId[];
}

export interface SaveSlotSummary {
  slotId: string;
  label: string;
  savedAt: string;
  day: number;
  wave: number;
  coins: number;
  score: number;
  locomotiveId: LocomotiveId;
  deliveriesCompleted: number;
  data: SaveGameData;
}

export interface HudSnapshot {
  playMode: PlayMode;
  exploreLocationId: LocationId | null;
  exploreLocationName: string | null;
  explorePrompt: string | null;
  activeDialogue: ActiveDialogue | null;
  playerHp: number;
  playerMaxHp: number;
  raidKills: number;
  raidTargetKills: number;
  raidOutcome: 'ACTIVE' | 'VICTORY' | 'DEFEAT' | null;
  raidCoinsReward: number;
  collectedPaperTowns: LocationId[];
  paperComplete: boolean;
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  day: number;
  dayProgress: number; // 0..1 progress to next dawn
  distanceMeters: number; // total odometer distance driven
  trainPositionMeters: number; // live continuous loop position 0..14399m
  wave: number;
  wavePhase: WavePhase;
  waveTotalZombies: number;
  waveZombiesRemaining: number;
  waveCooldownSeconds: number;
  nearbyLocationId: LocationId | null;
  nearbyLocationName: string | null;
  waypointLocationId: LocationId | null;
  regionLabel: string;
  locomotiveId: LocomotiveId;
  ownedLocomotives: LocomotiveId[];
  maxTrainUpgradeLevel: number; // 4 on E2, 5 on E1 / 812 / Pannier
  maxCargoCapacity: number; // 2 default, 4 on Pannier Tank
  maxSpeedKmh: number;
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
