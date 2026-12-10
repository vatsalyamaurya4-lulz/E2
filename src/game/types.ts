export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WORKSHOP'
  | 'MAP'
  | 'INTERACT'
  | 'NOTES'
  | 'FOUNDRY'
  | 'VICTORY'
  | 'GAME_OVER';

export type PlayMode =
  | 'TRAIN'
  | 'TOWN_EXPLORE'
  | 'RAID_EXPLORE'
  | 'FOREST_EXPLORE'
  | 'HOPETOWN_FOUNDRY'
  | 'OCEAN_LINE';

export type WeaponId = 'pistol' | 'shotgun' | 'smg' | 'rifle' | 'launcher';

export type LocomotiveId =
  | 'e2'
  | 'e1'
  | 'caledonian_812'
  | 'pannier_tank'
  | 'black_v';

export type TrainUpgradeId =
  | 'ramPlow'
  | 'boilerArmor'
  | 'tankTurrets'
  | 'cabFlak'
  | 'steamBoiler'
  | 'flameSponsons'
  | 'teslaCoil'
  | 'reactiveSpikes'
  | 'siegeMortar'
  | 'gatlingBunker'
  | 'railgunCannon'
  | 'rocketBattery'
  | 'repairDrone'
  | 'shockBumper'
  | 'freightBooster';

export type ResourceId =
  | 'wood'
  | 'stone'
  | 'ironOre'
  | 'goldOre'
  | 'ironIngot'
  | 'steelPlate'
  | 'goldAlloy'
  | 'dreadCore';

export type ResourcesState = Record<ResourceId, number>;

export interface ToolState {
  axeLevel: number; // 0 = not found yet, 1..5
  pickaxeLevel: number; // 0 = not crafted yet, 1..5
}

export type ExploreToolMode = 'weapon' | 'axe' | 'pickaxe';

export type FoundryRecipeId =
  | 'iron_ingot'
  | 'steel_plate'
  | 'gold_alloy'
  | 'dread_core';

export type MoldProductId =
  | 'armor_plate'
  | 'forged_barrel'
  | 'bullion_bar'
  | 'overclock_core';

export interface FoundryUnitState {
  padIndex: number; // 0..3
  built: boolean;
  tier: number; // 0 = empty pad, 1 = Stone Foundry, 2 = Blast Furnace, 3 = Dreadnought Crucible
  activeRecipe: FoundryRecipeId | null;
  progress: number; // elapsed seconds
  duration: number; // total seconds
  readyOutput: FoundryRecipeId | null;
  readyCount: number;
}

export interface ForgedBuffsState {
  armorPlates: number; // +120 Max Hull HP per plate
  forgedBarrels: number; // +12% weapon & turret damage per stack (max 10)
  overclockCores: number; // +18% fire rate & +250 Hull HP per stack (max 5)
}

export interface OceanQuestState {
  trackBuiltMeters: number; // 0 to 30000
  cureClaimed: boolean;
  returnLoopBuilt: number; // 0 to 6 turnaround viaduct sections at 30,000m Cure Island
  cureDelivered: boolean;
  gameWon: boolean;
}

export interface ActiveObjective {
  stage:
    | 'collect_notes'
    | 'find_axe'
    | 'chop_wood'
    | 'craft_pickaxe'
    | 'mine_stone_ore'
    | 'build_foundry'
    | 'smelt_and_mold'
    | 'build_ocean_railway'
    | 'claim_cure'
    | 'build_return_loop'
    | 'deliver_cure'
    | 'victory_sandbox';
  title: string;
  detail: string;
  targetLocationId: LocationId | null;
  progressText: string;
}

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
  extraUpgradeLevels: number; // 0 for E2 (Lv 25), +1 for E1 / Caledonian 812 / Pannier Tank / Black V (Lv 26)
  maxSpeedKmhOverride: number | null; // 230 for Caledonian 812
  bonusSpeedKmh: number; // +220 km/h flat speed bonus for Black V
  cargoCapacity: number; // 2 default, 3 for Black V, 4 for Pannier Tank
  bonusHullHp: number;
  extraArmament: boolean; // Pannier Tank extra nose twin-turrets & +25% turret firepower
  hasTender: boolean; // Coupled 6-wheel coal tender (Caledonian 812 & Black V)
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
  baseUpgradeCost: number;
  upgradeCostGrowth: number;
  baseDamage: number;
  damagePerLevel: number;
  fireIntervalMs: number;
  fireIntervalStepMs: number;
  minFireIntervalMs: number;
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
  category: 'armor' | 'weapons' | 'heavy' | 'utility';
  description: string;
  baseMaxLevel: number; // 25 base, 26 with E1 / Caledonian 812 / Pannier Tank
  baseCost: number;
  costGrowth: number;
  effectSummary: (level: number) => string;
}

export interface PlayerWeaponState {
  unlocked: boolean;
  level: number; // 1 to 25
  ammo: number;
}

export interface TrainUpgradesState {
  ramPlow: number; // 0 to 25 (or 26)
  boilerArmor: number;
  tankTurrets: number;
  cabFlak: number;
  steamBoiler: number;
  flameSponsons: number;
  teslaCoil: number;
  reactiveSpikes: number;
  siegeMortar: number;
  gatlingBunker: number;
  railgunCannon: number;
  rocketBattery: number;
  repairDrone: number;
  shockBumper: number;
  freightBooster: number;
}

export type WavePhase = 'COMBAT' | 'COOLDOWN';

export type DayPhase = 'DAWN' | 'DAY' | 'GOLDEN' | 'DUSK' | 'NIGHT';

export interface ActiveDialogue {
  npcName: string;
  npcRole: string;
  text: string;
  actionKind?:
    | 'open_freight'
    | 'heal_player'
    | 'open_foundry'
    | 'open_workshop'
    | 'none';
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
  upgrades: Partial<TrainUpgradesState>;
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
  trainLightsOn?: boolean;
  trainLightsManual?: boolean;
  resources?: Partial<ResourcesState>;
  tools?: ToolState;
  foundries?: FoundryUnitState[];
  forgedBuffs?: Partial<ForgedBuffsState>;
  totalSmeltedCount?: number;
  totalMoldedCount?: number;
  oceanQuest?: Partial<OceanQuestState>;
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
  exploreToolMode: ExploreToolMode;
  activeDialogue: ActiveDialogue | null;
  playerHp: number;
  playerMaxHp: number;
  raidKills: number;
  raidTargetKills: number;
  raidOutcome: 'ACTIVE' | 'VICTORY' | 'DEFEAT' | null;
  raidCoinsReward: number;
  forestAlliesNames: string[];
  forestKills: number;
  forestAxeFound: boolean;
  collectedPaperTowns: LocationId[];
  paperComplete: boolean;
  resources: ResourcesState;
  tools: ToolState;
  foundries: FoundryUnitState[];
  forgedBuffs: ForgedBuffsState;
  totalSmeltedCount: number;
  totalMoldedCount: number;
  oceanQuest: OceanQuestState;
  oceanTrainMeters: number;
  oceanTotalMeters: number;
  oceanReturnLoopTarget: number;
  oceanPrompt: string | null;
  canLayOceanTrack: boolean;
  canClaimOceanCure: boolean;
  canBuildReturnLoop: boolean;
  oceanNextSegmentCostText: string;
  oceanLoopSectionCostText: string;
  activeObjective: ActiveObjective;
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  day: number;
  dayProgress: number; // 0..1 progress through 24h day-night cycle
  dayPhase: DayPhase;
  timeOfDayLabel: string;
  clockText: string;
  trainLightsOn: boolean;
  trainLightsManual: boolean;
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
  maxTrainUpgradeLevel: number; // 25 on E2, 26 on E1 / 812 / Pannier
  maxCargoCapacity: number; // 2 default + freightBooster bonus, 4 base on Pannier Tank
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
