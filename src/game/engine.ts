import { soundEngine } from './audio';
import {
  BASE_MAX_TRAIN_UPGRADE_LEVEL,
  calculateCargoPayout,
  CAMERA_ZOOM,
  COMPLETE_PAPER_MESSAGE,
  DAY_DURATION_SECONDS,
  getFreightBonusCars,
  getLocomotiveMaxForwardPxPerSec,
  getLocomotiveMaxSpeedKmh,
  getMaxHullHp,
  getMaxTrainUpgradeLevel,
  getTrainUpgradeCost,
  getWaveZombieCount,
  getWeaponStats,
  getWeaponUpgradeCost,
  HOPETOWN_DEFENSE_COSTS,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  LOCOMOTIVES,
  LOOP_CIRCUMFERENCE_METERS,
  MAX_WEAPON_LEVEL,
  PIXELS_PER_METER,
  RAID_TARGET_ZOMBIES,
  RIVER_CROSSINGS,
  signedRingDeltaPx,
  STATION_INTERACT_RADIUS,
  TRADING_TOWN_IDS,
  TRAIN_UPGRADES,
  WAVE_COOLDOWN_SECONDS,
  WEAPON_ORDER,
  WEAPONS,
  wrapMeters,
} from './catalog';
import {
  AXE_TIERS,
  computeActiveObjective,
  createEmptyForgedBuffs,
  createEmptyResources,
  createInitialFoundries,
  createInitialOceanQuest,
  formatResourceCost,
  FOUNDRY_BUILD_TIERS,
  FOUNDRY_RECIPES,
  getOceanSegmentCost,
  hasResources,
  MOLD_PRODUCTS,
  OCEAN_RETURN_LOOP_SECTION_COST,
  OCEAN_RETURN_LOOP_SECTIONS,
  OCEAN_SEGMENT_METERS,
  OCEAN_START_PIER_METERS,
  OCEAN_TOTAL_METERS,
  PICKAXE_TIERS,
  spendResources,
} from './crafting';
import {
  buildHopeTownFoundryLayout,
  buildMillbrookForestLayout,
  buildRaidLayout,
  buildTownLayout,
  pointHitsBulletObstacle,
  resolveCircleWorldCollision,
  type ForestLayout,
  type ForestResourceNode,
  type HopeTownFoundryLayout,
  type RaidLayout,
  type TownLayout,
} from './exploration';
import {
  renderExplorationScene,
  type RenderCrewAlly,
} from './explorationRenderer';
import { evaluateDayCycle } from './lighting';
import {
  type RenderCoin,
  type RenderDecal,
  type RenderFloatingText,
  type RenderLightningArc,
  type RenderObstacle,
  type RenderParticle,
  type RenderProjectile,
  type RenderState,
  type RenderZombie,
  renderGameScene,
} from './renderer';
import { writeSaveSlot } from './saves';
import type {
  ActiveDialogue,
  CargoContract,
  CrewState,
  ExploreToolMode,
  ForgedBuffsState,
  FoundryRecipeId,
  FoundryUnitState,
  GameState,
  HudSnapshot,
  LocationId,
  LocomotiveId,
  MapLocationDefinition,
  MoldProductId,
  NpcId,
  OceanQuestState,
  PlayerWeaponState,
  PlayMode,
  ResourcesState,
  SaveGameData,
  ToolState,
  TrainUpgradeId,
  TrainUpgradesState,
  WarehouseStatus,
  WavePhase,
  WeaponId,
  ZombieKind,
} from './types';

interface ZombieEntity extends RenderZombie {
  vx: number;
  vy: number;
  speed: number;
  damage: number;
  coinValue: number;
  attackCooldown: number;
  spitCooldown: number;
  knockVx: number;
  knockVy: number;
}

interface ProjectileEntity extends RenderProjectile {
  damage: number;
  pierceLeft: number;
  hitIds: Set<number>;
  explosiveRadius: number;
  knockback: number;
}

interface ObstacleEntity extends RenderObstacle {
  coinBonus: number;
}

interface LightningEntity extends RenderLightningArc {
  life: number;
  maxLife: number;
}

interface CrewAllyEntity extends RenderCrewAlly {
  fireCooldown: number;
  healCooldown: number;
  weaponKind: 'carbine' | 'scatter' | 'heavy' | 'sidearm';
  slotIndex: number;
}

const HIGH_SCORE_KEY = 'iron_line_e2_highscore_v1';
const OCEAN_PIXELS_PER_METER = 2.5;

export class IronLineEngine {
  public gameState: GameState = 'TITLE_MENU';

  private trainX = 0;
  private trainVx = 0;
  private throttle = 0; // -1 to 1
  private wheelPhase = 0;
  private chugAccum = 0;

  private locomotiveId: LocomotiveId = 'e2';
  private ownedLocomotives: LocomotiveId[] = ['e2'];

  private hp = 140;
  private maxHp = 140;
  private hitFlash = 0;
  private coins = 0;
  private score = 0;
  private kills = 0;
  private totalDistancePx = 0;
  private highScore = 0;

  private day = 1;
  private dayElapsed = DAY_DURATION_SECONDS * 0.16;
  private trainLightsOn = false;
  private trainLightsManual = false;
  private lastNightLightsAuto = false;
  private medicHealTimer = 0;

  private wave = 1;
  private wavePhase: WavePhase = 'COMBAT';
  private waveTotalZombies = getWaveZombieCount(1);
  private waveZombiesSpawned = 0;
  private waveKills = 0;
  private waveCooldownTimer = 0;
  private spawnTimer = 1.6;
  private bossSpawnedForWave = 0;
  private nextObstacleX = 860;
  private nextCrateX = 520;

  private crew: CrewState = {
    survivorAboard: false,
    pillagerAboard: false,
    ordnanceAboard: false,
    medicAboard: false,
  };
  private warehouses!: Record<LocationId, WarehouseStatus>;
  private discoveredLocations: LocationId[] = [];
  private waypointLocationId: LocationId | null = null;
  private mechanicTuneUsedWave = 0;
  private ordnanceResupplyUsedWave = 0;
  private medicPatchUsedDay = 0;
  private hopeTownLastClaimedDay = 0;
  private hopeTownDefenseLevel = 0;
  private activeCargo: CargoContract[] = [];
  private townContracts: Partial<Record<LocationId, CargoContract[]>> = {};
  private nextContractSeq = 1;
  private deliveriesCompleted = 0;

  private lastRaidSummary: {
    locationName: string;
    coins: number;
    ammoRefilled: boolean;
  } | null = null;
  private lastDeliverySummary: {
    goodsName: string;
    destinationName: string;
    coins: number;
  } | null = null;
  private lastHopeTownSummary: {
    kind: 'coins' | 'goods';
    coins: number;
    goodsName?: string;
    destinationName?: string;
  } | null = null;

  private activeWeapon: WeaponId = 'pistol';
  private weapons!: Record<WeaponId, PlayerWeaponState>;
  private upgrades!: TrainUpgradesState;

  private fireCooldown = 0;
  private reloading = false;
  private reloadElapsed = 0;
  private reloadTotal = 950;
  private recoil = 0;
  private muzzleFlash = 0;

  private steamCharge = 100;
  private steamBlastTimer = 0;
  private steamBlastRadius = 180;

  private portTurretAngle = -Math.PI / 2;
  private starboardTurretAngle = Math.PI / 2;
  private nosePortAngle = -0.35;
  private noseStarboardAngle = 0.35;
  private flakAngle = 0;
  private siegeAngle = 0;
  private gatlingAngle = 0;
  private railgunAngle = 0;
  private portCooldown = 0;
  private starboardCooldown = 0;
  private nosePortCooldown = 0;
  private noseStarboardCooldown = 0;
  private flakCooldown = 0;
  private siegeCooldown = 0;
  private gatlingCooldown = 0;
  private railgunCooldown = 0;
  private rocketCooldown = 0;
  private flameCooldown = 0;
  private flameActiveTimer = 0;
  private teslaCooldown = 0;
  private shockwaveTimer = 0;
  private shockwaveCooldown = 0;
  private railgunBeam: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    alpha: number;
  } | null = null;
  private portFlash = 0;
  private starboardFlash = 0;
  private nosePortFlash = 0;
  private noseStarboardFlash = 0;
  private flakFlash = 0;
  private siegeFlash = 0;
  private gatlingFlash = 0;
  private railgunFlash = 0;
  private rocketFlash = 0;

  private cameraX = 100;
  private shakeMag = 0;
  private time = 0;
  private smokeTimer = 0;

  private bannerMessage: string | null = null;
  private bannerTimer = 0;

  private nextEntityId = 1;
  private zombies: ZombieEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private coinsList: RenderCoin[] = [];
  private obstacles: ObstacleEntity[] = [];
  private particles: RenderParticle[] = [];
  private decals: RenderDecal[] = [];
  private floatingTexts: RenderFloatingText[] = [];
  private lightningArcs: LightningEntity[] = [];

  // Resources, Tools, Foundries & Forged Dreadnought Upgrades
  private resources: ResourcesState = createEmptyResources();
  private tools: ToolState = { axeLevel: 0, pickaxeLevel: 0 };
  private foundries: FoundryUnitState[] = createInitialFoundries();
  private forgedBuffs: ForgedBuffsState = createEmptyForgedBuffs();
  private totalSmeltedCount = 0;
  private totalMoldedCount = 0;

  // 30,000m Northern Ocean Railroad, Cure Island & Return Loop Endgame
  private oceanQuest: OceanQuestState = createInitialOceanQuest();
  private savedValleyTrainX = 0;
  private oceanZombieSpawnTimer = 2.6;
  private oceanPrompt: string | null = null;

  // On-foot Town Exploration, Warehouse Raid, Millbrook Forest & HopeTown Foundry Yard
  private playMode: PlayMode = 'TRAIN';
  private exploreLocationId: LocationId | null = null;
  private townLayout: TownLayout | null = null;
  private raidLayout: RaidLayout | null = null;
  private forestLayout: ForestLayout | null = null;
  private foundryLayout: HopeTownFoundryLayout | null = null;
  private activeDialogue: ActiveDialogue | null = null;
  private explorePrompt: string | null = null;
  private collectedPaperTowns: LocationId[] = [];
  private exploreToolMode: ExploreToolMode = 'weapon';
  private toolSwingTimer = 0;
  private toolSwingCooldown = 0;

  private playerHp = 100;
  private playerMaxHp = 100;
  private playerX = 780;
  private playerY = 955;
  private playerAngle = -Math.PI / 2;
  private playerWalkPhase = 0;
  private playerHitFlash = 0;
  private playerInvuln = 0;
  private exploreCamX = 780;
  private exploreCamY = 820;

  // Krag AI Bot Fighter (Invincible Ally in Warehouse Raids)
  private kragX = 660;
  private kragY = 815;
  private kragAngle = -Math.PI / 2;
  private kragWalkPhase = 0;
  private kragFireCooldown = 0;
  private kragMuzzleFlash = 0;

  // Full Invincible Recruited Train Crew Squad (Millbrook Forest)
  private crewAllies: CrewAllyEntity[] = [];
  private forestKills = 0;
  private forestSpawnTimer = 1.6;

  // Warehouse Raid & Forest combat entities
  private raidKills = 0;
  private raidSpawned = 0;
  private raidSpawnTimer = 0;
  private raidOutcome: 'ACTIVE' | 'VICTORY' | 'DEFEAT' | null = null;
  private raidCoinsReward = 0;
  private raidZombies: ZombieEntity[] = [];
  private raidProjectiles: ProjectileEntity[] = [];
  private raidMedkits: Array<{ id: number; x: number; y: number; bob: number }> = [];
  private raidCoins: RenderCoin[] = [];
  private raidParticles: RenderParticle[] = [];
  private raidDecals: RenderDecal[] = [];
  private raidFloatingTexts: RenderFloatingText[] = [];

  private keys = new Set<string>();
  private mouseDown = false;
  private mouseScreenX = 640;
  private mouseScreenY = 360;
  private viewportW = 1280;
  private viewportH = 720;

  private onStateChange?: (state: GameState) => void;
  private onHudSync?: (snapshot: HudSnapshot) => void;
  private hudSyncTimer = 0;

  constructor(callbacks?: {
    onStateChange?: (state: GameState) => void;
    onHudSync?: (snapshot: HudSnapshot) => void;
  }) {
    this.onStateChange = callbacks?.onStateChange;
    this.onHudSync = callbacks?.onHudSync;
    this.loadHighScore();
    this.resetWorld();
  }

  private loadHighScore() {
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      // ignore storage failure
    }
  }

  private saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
      } catch {
        // ignore storage failure
      }
    }
  }

  public resetWorld() {
    this.trainX = 0;
    this.trainVx = 65;
    this.throttle = 0.22;
    this.wheelPhase = 0;
    this.chugAccum = 0;

    this.locomotiveId = 'e2';
    this.ownedLocomotives = ['e2'];

    this.upgrades = {
      ramPlow: 0,
      boilerArmor: 0,
      tankTurrets: 0,
      cabFlak: 0,
      steamBoiler: 0,
      flameSponsons: 0,
      teslaCoil: 0,
      reactiveSpikes: 0,
      siegeMortar: 0,
      gatlingBunker: 0,
      railgunCannon: 0,
      rocketBattery: 0,
      repairDrone: 0,
      shockBumper: 0,
      freightBooster: 0,
    };

    this.resources = createEmptyResources();
    this.tools = { axeLevel: 0, pickaxeLevel: 0 };
    this.foundries = createInitialFoundries();
    this.forgedBuffs = createEmptyForgedBuffs();
    this.totalSmeltedCount = 0;
    this.totalMoldedCount = 0;

    this.maxHp = getMaxHullHp(0, this.locomotiveId, 0, 0);
    this.hp = this.maxHp;
    this.hitFlash = 0;
    this.coins = 0;
    this.score = 0;
    this.kills = 0;
    this.totalDistancePx = 0;

    this.day = 1;
    this.dayElapsed = DAY_DURATION_SECONDS * 0.16;
    this.trainLightsOn = false;
    this.trainLightsManual = false;
    this.lastNightLightsAuto = false;
    this.medicHealTimer = 0;

    this.wave = 1;
    this.wavePhase = 'COMBAT';
    this.waveTotalZombies = getWaveZombieCount(1);
    this.waveZombiesSpawned = 0;
    this.waveKills = 0;
    this.waveCooldownTimer = 0;
    this.spawnTimer = 1.6;
    this.bossSpawnedForWave = 0;
    this.nextObstacleX = 880;
    this.nextCrateX = 520;

    this.crew = {
      survivorAboard: false,
      pillagerAboard: false,
      ordnanceAboard: false,
      medicAboard: false,
    };
    this.warehouses = {} as Record<LocationId, WarehouseStatus>;
    for (const id of LOCATION_ORDER) {
      this.warehouses[id] = { raidedAtWave: null, raidsCompleted: 0 };
    }
    this.discoveredLocations = [];
    this.waypointLocationId = null;
    this.mechanicTuneUsedWave = 0;
    this.ordnanceResupplyUsedWave = 0;
    this.medicPatchUsedDay = 0;
    this.hopeTownLastClaimedDay = 0;
    this.hopeTownDefenseLevel = 0;
    this.activeCargo = [];
    this.townContracts = {};
    this.nextContractSeq = 1;
    this.deliveriesCompleted = 0;
    this.refreshAllTownContracts();

    this.lastRaidSummary = null;
    this.lastDeliverySummary = null;
    this.lastHopeTownSummary = null;

    this.activeWeapon = 'pistol';
    this.weapons = {
      pistol: { unlocked: true, level: 1, ammo: WEAPONS.pistol.magSize },
      shotgun: { unlocked: false, level: 1, ammo: WEAPONS.shotgun.magSize },
      smg: { unlocked: false, level: 1, ammo: WEAPONS.smg.magSize },
      rifle: { unlocked: false, level: 1, ammo: WEAPONS.rifle.magSize },
      launcher: { unlocked: false, level: 1, ammo: WEAPONS.launcher.magSize },
    };

    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadElapsed = 0;
    this.recoil = 0;
    this.muzzleFlash = 0;

    this.steamCharge = 100;
    this.steamBlastTimer = 0;

    this.portTurretAngle = -Math.PI / 2;
    this.starboardTurretAngle = Math.PI / 2;
    this.nosePortAngle = -0.35;
    this.noseStarboardAngle = 0.35;
    this.flakAngle = 0;
    this.siegeAngle = 0;
    this.gatlingAngle = 0;
    this.railgunAngle = 0;
    this.portCooldown = 0;
    this.starboardCooldown = 0;
    this.nosePortCooldown = 0;
    this.noseStarboardCooldown = 0;
    this.flakCooldown = 0;
    this.siegeCooldown = 0;
    this.gatlingCooldown = 0;
    this.railgunCooldown = 0;
    this.rocketCooldown = 0;
    this.flameCooldown = 0;
    this.flameActiveTimer = 0;
    this.teslaCooldown = 0;
    this.shockwaveTimer = 0;
    this.shockwaveCooldown = 0;
    this.railgunBeam = null;
    this.portFlash = 0;
    this.starboardFlash = 0;
    this.nosePortFlash = 0;
    this.noseStarboardFlash = 0;
    this.flakFlash = 0;
    this.siegeFlash = 0;
    this.gatlingFlash = 0;
    this.railgunFlash = 0;
    this.rocketFlash = 0;

    this.cameraX = 110;
    this.shakeMag = 0;
    this.smokeTimer = 0;
    this.zombies = [];
    this.projectiles = [];
    this.coinsList = [];
    this.obstacles = [];
    this.particles = [];
    this.decals = [];
    this.floatingTexts = [];
    this.lightningArcs = [];
    this.playMode = 'TRAIN';
    this.oceanQuest = createInitialOceanQuest();
    this.savedValleyTrainX = 0;
    this.oceanZombieSpawnTimer = 2.6;
    this.oceanPrompt = null;
    this.exploreLocationId = null;
    this.townLayout = null;
    this.raidLayout = null;
    this.forestLayout = null;
    this.foundryLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;
    this.collectedPaperTowns = [];
    this.exploreToolMode = 'weapon';
    this.toolSwingTimer = 0;
    this.toolSwingCooldown = 0;
    this.crewAllies = [];
    this.forestKills = 0;
    this.forestSpawnTimer = 1.6;
    this.playerHp = 100;
    this.playerMaxHp = 100;
    this.playerHitFlash = 0;
    this.playerInvuln = 0;
    this.raidKills = 0;
    this.raidSpawned = 0;
    this.raidOutcome = null;
    this.raidCoinsReward = 0;
    this.raidZombies = [];
    this.raidProjectiles = [];
    this.raidMedkits = [];
    this.raidCoins = [];
    this.raidParticles = [];
    this.raidDecals = [];
    this.raidFloatingTexts = [];
    this.keys.clear();
    this.mouseDown = false;

    this.showBanner(
      `Day 1 · North Railhead · Wave 1 (${this.waveTotalZombies} Zombies) · Drive Forward (D) through the green countryside loop`,
      4.0
    );
    this.emitHud();
  }

  public exportSaveData(slotLabel = 'Manual Save'): SaveGameData {
    const clonedWeapons = {} as Record<WeaponId, PlayerWeaponState>;
    for (const id of WEAPON_ORDER) {
      clonedWeapons[id] = { ...this.weapons[id] };
    }
    const clonedWarehouses = {} as Record<LocationId, WarehouseStatus>;
    for (const id of LOCATION_ORDER) {
      clonedWarehouses[id] = {
        ...(this.warehouses[id] ?? { raidedAtWave: null, raidsCompleted: 0 }),
      };
    }
    const clonedContracts: Partial<Record<LocationId, CargoContract[]>> = {};
    for (const id of TRADING_TOWN_IDS) {
      clonedContracts[id] = (this.townContracts[id] ?? []).map((c) => ({ ...c }));
    }

    return {
      version: 2,
      savedAt: new Date().toISOString(),
      slotLabel,
      trainX: this.playMode === 'OCEAN_LINE' ? this.savedValleyTrainX : this.trainX,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      coins: this.coins,
      score: this.score,
      kills: this.kills,
      totalDistancePx: this.totalDistancePx,
      day: this.day,
      dayElapsed: this.dayElapsed,
      wave: this.wave,
      wavePhase: this.wavePhase,
      waveTotalZombies: this.waveTotalZombies,
      waveZombiesSpawned: this.waveZombiesSpawned,
      waveKills: this.waveKills,
      waveCooldownTimer: this.waveCooldownTimer,
      locomotiveId: this.locomotiveId,
      ownedLocomotives: [...this.ownedLocomotives],
      upgrades: { ...this.upgrades },
      weapons: clonedWeapons,
      activeWeapon: this.activeWeapon,
      crew: { ...this.crew },
      warehouses: clonedWarehouses,
      discoveredLocations: [...this.discoveredLocations],
      waypointLocationId: this.waypointLocationId,
      mechanicTuneUsedWave: this.mechanicTuneUsedWave,
      ordnanceResupplyUsedWave: this.ordnanceResupplyUsedWave,
      medicPatchUsedDay: this.medicPatchUsedDay,
      hopeTownLastClaimedDay: this.hopeTownLastClaimedDay,
      hopeTownDefenseLevel: this.hopeTownDefenseLevel,
      activeCargo: this.activeCargo.map((c) => ({ ...c })),
      townContracts: clonedContracts,
      nextContractSeq: this.nextContractSeq,
      deliveriesCompleted: this.deliveriesCompleted,
      steamCharge: this.steamCharge,
      collectedPaperTowns: [...this.collectedPaperTowns],
      trainLightsOn: this.trainLightsOn,
      trainLightsManual: this.trainLightsManual,
      resources: { ...this.resources },
      tools: { ...this.tools },
      foundries: this.foundries.map((f) => ({ ...f })),
      forgedBuffs: { ...this.forgedBuffs },
      totalSmeltedCount: this.totalSmeltedCount,
      totalMoldedCount: this.totalMoldedCount,
      oceanQuest: { ...this.oceanQuest },
    };
  }

  public loadFromSave(data: SaveGameData): boolean {
    if (!data || typeof data.wave !== 'number') return false;
    soundEngine.unlock();
    this.resetWorld();

    this.locomotiveId = LOCOMOTIVES[data.locomotiveId] ? data.locomotiveId : 'e2';
    this.ownedLocomotives = Array.isArray(data.ownedLocomotives) && data.ownedLocomotives.length > 0
      ? data.ownedLocomotives.filter((id): id is LocomotiveId => Boolean(LOCOMOTIVES[id]))
      : ['e2'];
    if (!this.ownedLocomotives.includes(this.locomotiveId)) {
      this.ownedLocomotives.push(this.locomotiveId);
    }

    this.upgrades = {
      ramPlow: data.upgrades?.ramPlow ?? 0,
      boilerArmor: data.upgrades?.boilerArmor ?? 0,
      tankTurrets: data.upgrades?.tankTurrets ?? 0,
      cabFlak: data.upgrades?.cabFlak ?? 0,
      steamBoiler: data.upgrades?.steamBoiler ?? 0,
      flameSponsons: data.upgrades?.flameSponsons ?? 0,
      teslaCoil: data.upgrades?.teslaCoil ?? 0,
      reactiveSpikes: data.upgrades?.reactiveSpikes ?? 0,
      siegeMortar: data.upgrades?.siegeMortar ?? 0,
      gatlingBunker: data.upgrades?.gatlingBunker ?? 0,
      railgunCannon: data.upgrades?.railgunCannon ?? 0,
      rocketBattery: data.upgrades?.rocketBattery ?? 0,
      repairDrone: data.upgrades?.repairDrone ?? 0,
      shockBumper: data.upgrades?.shockBumper ?? 0,
      freightBooster: data.upgrades?.freightBooster ?? 0,
    };

    this.resources = {
      ...createEmptyResources(),
      ...(data.resources ?? {}),
    };
    this.tools = {
      axeLevel: Math.max(0, Math.min(AXE_TIERS.length, data.tools?.axeLevel ?? 0)),
      pickaxeLevel: Math.max(
        0,
        Math.min(PICKAXE_TIERS.length, data.tools?.pickaxeLevel ?? 0)
      ),
    };
    if (Array.isArray(data.foundries) && data.foundries.length === 4) {
      this.foundries = data.foundries.map((f, idx) => {
        const tier = Math.max(0, Math.min(3, f.tier ?? 0));
        return {
          padIndex: idx,
          built: Boolean(f.built || tier > 0),
          tier,
          activeRecipe: f.activeRecipe ?? null,
          progress: Math.max(0, f.progress ?? 0),
          duration: Math.max(0, f.duration ?? 0),
          readyOutput: f.readyOutput ?? null,
          readyCount: Math.max(0, f.readyCount ?? 0),
        };
      });
    } else {
      this.foundries = createInitialFoundries();
    }
    this.forgedBuffs = {
      armorPlates: Math.max(0, data.forgedBuffs?.armorPlates ?? 0),
      forgedBarrels: Math.max(0, data.forgedBuffs?.forgedBarrels ?? 0),
      overclockCores: Math.max(0, data.forgedBuffs?.overclockCores ?? 0),
    };
    this.totalSmeltedCount = Math.max(0, data.totalSmeltedCount ?? 0);
    this.totalMoldedCount = Math.max(0, data.totalMoldedCount ?? 0);
    this.oceanQuest = {
      trackBuiltMeters: Math.max(
        OCEAN_START_PIER_METERS,
        Math.min(
          OCEAN_TOTAL_METERS,
          data.oceanQuest?.trackBuiltMeters ?? OCEAN_START_PIER_METERS
        )
      ),
      cureClaimed: Boolean(data.oceanQuest?.cureClaimed),
      returnLoopBuilt: Math.max(
        0,
        Math.min(
          OCEAN_RETURN_LOOP_SECTIONS,
          data.oceanQuest?.returnLoopBuilt ?? 0
        )
      ),
      cureDelivered: Boolean(data.oceanQuest?.cureDelivered),
      gameWon: Boolean(data.oceanQuest?.gameWon),
    };

    this.trainX = Number.isFinite(data.trainX) ? data.trainX : 0;
    this.trainVx = 0;
    this.cameraX = this.trainX + 100;
    this.nextObstacleX = this.trainX + 920;
    this.nextCrateX = this.trainX + 640;

    this.maxHp = getMaxHullHp(
      this.upgrades.boilerArmor,
      this.locomotiveId,
      this.forgedBuffs.armorPlates,
      this.forgedBuffs.overclockCores
    );
    this.hp = Math.max(1, Math.min(this.maxHp, data.hp ?? this.maxHp));
    this.coins = Math.max(0, data.coins ?? 0);
    this.score = Math.max(0, data.score ?? 0);
    this.kills = Math.max(0, data.kills ?? 0);
    this.totalDistancePx = Math.max(0, data.totalDistancePx ?? 0);

    this.day = Math.max(1, data.day ?? 1);
    this.dayElapsed = Math.max(0, data.dayElapsed ?? DAY_DURATION_SECONDS * 0.16);
    const loadedCycle = evaluateDayCycle(this.dayElapsed / DAY_DURATION_SECONDS);
    this.trainLightsManual = Boolean(data.trainLightsManual);
    this.trainLightsOn =
      typeof data.trainLightsOn === 'boolean'
        ? data.trainLightsOn
        : loadedCycle.nightFactor > 0.14;
    this.lastNightLightsAuto = loadedCycle.nightFactor > 0.14;
    this.wave = Math.max(1, data.wave ?? 1);
    this.wavePhase = data.wavePhase === 'COOLDOWN' ? 'COOLDOWN' : 'COMBAT';
    this.waveTotalZombies = data.waveTotalZombies ?? getWaveZombieCount(this.wave);
    this.waveKills = Math.min(this.waveTotalZombies, data.waveKills ?? 0);
    // Reset spawned count to waveKills when loading mid-combat so remaining zombies spawn cleanly
    this.waveZombiesSpawned =
      this.wavePhase === 'COOLDOWN' ? this.waveTotalZombies : this.waveKills;
    this.waveCooldownTimer =
      this.wavePhase === 'COOLDOWN'
        ? Math.max(5, data.waveCooldownTimer ?? WAVE_COOLDOWN_SECONDS)
        : 0;
    this.bossSpawnedForWave = 0;

    if (data.weapons) {
      for (const id of WEAPON_ORDER) {
        if (data.weapons[id]) {
          this.weapons[id] = {
            unlocked: Boolean(data.weapons[id].unlocked),
            level: Math.max(1, Math.min(MAX_WEAPON_LEVEL, data.weapons[id].level || 1)),
            ammo: Math.max(0, data.weapons[id].ammo ?? WEAPONS[id].magSize),
          };
        }
      }
    }
    this.activeWeapon =
      data.activeWeapon && this.weapons[data.activeWeapon]?.unlocked
        ? data.activeWeapon
        : 'pistol';

    this.crew = {
      survivorAboard: Boolean(data.crew?.survivorAboard),
      pillagerAboard: Boolean(data.crew?.pillagerAboard),
      ordnanceAboard: Boolean(data.crew?.ordnanceAboard),
      medicAboard: Boolean(data.crew?.medicAboard),
    };

    for (const id of LOCATION_ORDER) {
      if (data.warehouses?.[id]) {
        this.warehouses[id] = { ...data.warehouses[id] };
      }
    }
    this.discoveredLocations = Array.isArray(data.discoveredLocations)
      ? data.discoveredLocations.filter((id): id is LocationId => Boolean(LOCATIONS[id]))
      : [];
    this.waypointLocationId =
      data.waypointLocationId && LOCATIONS[data.waypointLocationId]
        ? data.waypointLocationId
        : null;

    this.mechanicTuneUsedWave = data.mechanicTuneUsedWave ?? 0;
    this.ordnanceResupplyUsedWave = data.ordnanceResupplyUsedWave ?? 0;
    this.medicPatchUsedDay = data.medicPatchUsedDay ?? 0;
    this.hopeTownLastClaimedDay = data.hopeTownLastClaimedDay ?? 0;
    this.hopeTownDefenseLevel = Math.max(0, Math.min(3, data.hopeTownDefenseLevel ?? 0));

    this.activeCargo = Array.isArray(data.activeCargo)
      ? data.activeCargo
          .filter((c) => LOCATIONS[c.destinationId] && LOCATIONS[c.originId])
          .map((c) => ({ ...c }))
      : [];

    this.refreshAllTownContracts();
    if (data.townContracts) {
      for (const id of TRADING_TOWN_IDS) {
        const list = data.townContracts[id];
        if (Array.isArray(list) && list.length > 0) {
          this.townContracts[id] = list.map((c) => ({ ...c }));
        }
      }
    }
    this.nextContractSeq = Math.max(10, data.nextContractSeq ?? 10);
    this.deliveriesCompleted = Math.max(0, data.deliveriesCompleted ?? 0);
    this.steamCharge = Math.max(0, Math.min(100, data.steamCharge ?? 100));
    this.collectedPaperTowns = Array.isArray(data.collectedPaperTowns)
      ? data.collectedPaperTowns.filter((id): id is LocationId =>
          TRADING_TOWN_IDS.includes(id)
        )
      : [];

    this.setGameState('PLAYING');
    this.showBanner(
      `Loaded Save · ${LOCOMOTIVES[this.locomotiveId].name} · Day ${this.day} · Wave ${this.wave}`,
      3.4
    );
    soundEngine.playSteamWhistleBlast();
    this.emitHud();
    return true;
  }

  public autosave(label = 'Autosave') {
    if (this.gameState === 'TITLE_MENU' || this.gameState === 'GAME_OVER') return;
    writeSaveSlot('autosave', label, this.exportSaveData(label));
  }

  public saveToSlot(slotId: string, label: string) {
    writeSaveSlot(slotId, label, this.exportSaveData(label));
    this.showBanner(`Game Saved to ${label}`, 2.4);
    this.emitHud();
  }

  private getCargoCapacity(): number {
    return (
      LOCOMOTIVES[this.locomotiveId].cargoCapacity +
      getFreightBonusCars(this.upgrades.freightBooster)
    );
  }

  private getEffectiveWeaponStats(id: WeaponId) {
    return getWeaponStats(
      id,
      this.weapons[id].level,
      this.crew.ordnanceAboard,
      this.forgedBuffs.forgedBarrels,
      this.forgedBuffs.overclockCores
    );
  }

  private refreshTownContracts(townId: LocationId) {
    const origin = LOCATIONS[townId];
    if (!origin || origin.kind !== 'town') return;
    const goods = origin.townSpecialtyGoods ?? ['Freight Crates', 'Trade Goods'];
    const others = TRADING_TOWN_IDS.filter((id) => id !== townId);
    const shuffled = [...others].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, 3);
    this.townContracts[townId] = chosen.map((destId, idx) => ({
      id: `ct_${this.nextContractSeq++}`,
      goodsName: goods[idx % goods.length],
      originId: townId,
      destinationId: destId,
      payout: calculateCargoPayout(townId, destId),
    }));
  }

  private refreshAllTownContracts() {
    for (const townId of TRADING_TOWN_IDS) {
      this.refreshTownContracts(townId);
    }
  }

  private advanceDay(silent = false) {
    this.day += 1;
    this.dayElapsed = 0;
    this.refreshAllTownContracts();
    if (!silent) {
      this.showBanner(
        `Dawn of Day ${this.day} · HopeTown daily supplies & fresh town contracts ready`,
        3.6
      );
    }
  }

  public toggleTrainLights() {
    this.trainLightsManual = true;
    this.trainLightsOn = !this.trainLightsOn;
    soundEngine.playReload();
    const label =
      this.playMode === 'TRAIN' || this.playMode === 'OCEAN_LINE'
        ? this.trainLightsOn
          ? 'Locomotive Headlamps ON'
          : 'Locomotive Headlamps OFF'
        : this.playMode === 'RAID_EXPLORE'
          ? this.trainLightsOn
            ? 'Tactical Flashlight ON'
            : 'Tactical Flashlight OFF'
          : this.trainLightsOn
            ? 'Railway Lantern ON'
            : 'Railway Lantern OFF';
    this.showBanner(label, 1.8);
    this.emitHud();
  }

  private updateDayNightCycle(dt: number, rateScale = 1) {
    this.dayElapsed += dt * rateScale;
    if (this.dayElapsed >= DAY_DURATION_SECONDS) {
      this.advanceDay(false);
    }
    const cycle = evaluateDayCycle(this.dayElapsed / DAY_DURATION_SECONDS);
    const shouldAutoLight = cycle.nightFactor > 0.14;
    if (shouldAutoLight !== this.lastNightLightsAuto) {
      this.lastNightLightsAuto = shouldAutoLight;
      // On natural dusk/dawn transitions, gently resume smart automatic headlamps
      this.trainLightsManual = false;
      if (this.trainLightsOn !== shouldAutoLight) {
        this.trainLightsOn = shouldAutoLight;
        if (
          shouldAutoLight &&
          (this.playMode === 'TRAIN' || this.playMode === 'OCEAN_LINE')
        ) {
          this.showBanner(
            'Nightfall · Locomotive headlamps switched ON (Press L to toggle)',
            2.8
          );
        }
      }
    } else if (!this.trainLightsManual) {
      this.trainLightsOn = shouldAutoLight;
    }
  }

  private getNearbyLocation(): MapLocationDefinition | null {
    for (const id of LOCATION_ORDER) {
      const loc = LOCATIONS[id];
      if (
        Math.abs(signedRingDeltaPx(this.trainX, loc.worldX)) <=
        STATION_INTERACT_RADIUS
      ) {
        return loc;
      }
    }
    return null;
  }

  private getClosestLocation(): MapLocationDefinition {
    let best = LOCATIONS[LOCATION_ORDER[0]];
    let bestDist = Infinity;
    for (const id of LOCATION_ORDER) {
      const loc = LOCATIONS[id];
      const d = Math.abs(signedRingDeltaPx(this.trainX, loc.worldX));
      if (d < bestDist) {
        bestDist = d;
        best = loc;
      }
    }
    return best;
  }

  private getRegionLabel(): string {
    if (this.playMode === 'TOWN_EXPLORE' && this.townLayout) {
      return `${this.townLayout.name} · On Foot`;
    }
    if (this.playMode === 'RAID_EXPLORE' && this.raidLayout) {
      return `${this.raidLayout.name} · Warehouse Raid`;
    }
    if (this.playMode === 'FOREST_EXPLORE') {
      return 'Millbrook Forest · Resource Expedition';
    }
    if (this.playMode === 'HOPETOWN_FOUNDRY') {
      return 'HopeTown · Back Foundry District';
    }
    const nearby = this.getNearbyLocation();
    if (nearby) return nearby.name;
    const m = wrapMeters(this.trainX / PIXELS_PER_METER);
    if (m < 440 || m >= 14000) return 'North Railhead Meadows';
    if (m < 2000) return 'Millbrook Green Valley';
    if (m < 3800) return 'Redwater River Crossing';
    if (m < 5500) return 'Meadow Creek Highlands';
    if (m < 7100) return 'Foundry Green Belt';
    if (m < 8200) return 'Hope Valley Basin';
    if (m < 9600) return 'Hillcrest Clover Ridge';
    if (m < 10900) return 'Grand Trainyard Meadows';
    if (m < 12400) return 'Silver Rapids Valley';
    return 'Pinecrest Highland Woods';
  }

  private startWave(nextWave: number) {
    this.wave = nextWave;
    this.wavePhase = 'COMBAT';
    this.waveTotalZombies = getWaveZombieCount(nextWave);
    this.waveZombiesSpawned = 0;
    this.waveKills = 0;
    this.waveCooldownTimer = 0;
    this.spawnTimer = 1.6;
    this.lastRaidSummary = null;
    this.lastDeliverySummary = null;
    this.lastHopeTownSummary = null;
    this.showBanner(
      `${this.getRegionLabel()} · Wave ${this.wave} — ${this.waveTotalZombies} Zombies Incoming`,
      2.8
    );
    soundEngine.playSteamWhistleBlast();
    this.emitHud();
  }

  public skipWaveCooldown() {
    if (this.gameState !== 'PLAYING' || this.wavePhase !== 'COOLDOWN') return;
    this.startWave(this.wave + 1);
  }

  public setWaypoint(targetId: LocationId | null) {
    if (!this.crew.survivorAboard) return;
    this.waypointLocationId =
      this.waypointLocationId === targetId ? null : targetId;
    soundEngine.playReload();
    this.emitHud();
  }

  public openMap() {
    if (this.playMode !== 'TRAIN' && this.playMode !== 'OCEAN_LINE') return;
    if (this.gameState === 'MAP') {
      this.setGameState('PLAYING');
      return;
    }
    if (!this.crew.survivorAboard) {
      this.showBanner(
        'Map Locked — Drive Forward (D) to Ashford Signal Box (720m) & rescue Eli during intermission',
        3.6
      );
      soundEngine.playReload();
      this.emitHud();
      return;
    }
    if (
      this.gameState === 'PLAYING' ||
      this.gameState === 'WORKSHOP' ||
      this.gameState === 'INTERACT' ||
      this.gameState === 'NOTES'
    ) {
      this.setGameState('MAP');
    }
  }

  public openNotes() {
    if (this.gameState === 'TITLE_MENU' || this.gameState === 'GAME_OVER') return;
    if (this.gameState === 'NOTES') {
      this.setGameState('PLAYING');
      return;
    }
    this.activeDialogue = null;
    this.setGameState('NOTES');
  }

  public closeNotes() {
    if (this.gameState === 'NOTES') {
      this.setGameState('PLAYING');
    }
  }

  public enterTownExploration(locId?: LocationId): boolean {
    const target = locId ? LOCATIONS[locId] : this.getNearbyLocation();
    if (!target || target.kind !== 'town') return false;
    if (this.wavePhase !== 'COOLDOWN') {
      this.showBanner('Clear the wave before stepping off the train into town', 2.6);
      this.emitHud();
      return false;
    }

    const layout = buildTownLayout(target.id);
    this.playMode = 'TOWN_EXPLORE';
    this.exploreLocationId = target.id;
    this.townLayout = layout;
    this.raidLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;
    this.playerX = layout.spawnX;
    this.playerY = layout.spawnY;
    this.playerAngle = -Math.PI / 2;
    this.playerWalkPhase = 0;
    this.exploreCamX = this.playerX;
    this.exploreCamY = this.playerY - 60;
    this.trainVx = 0;
    this.keys.clear();
    this.mouseDown = false;
    this.setGameState('PLAYING');

    const hasPaper = this.collectedPaperTowns.includes(target.id);
    this.showBanner(
      hasPaper
        ? `Exploring ${target.name} · WASD to Walk · E to talk to townsfolk`
        : `Exploring ${target.name} · Meet NPCs & search town for 1 Torn Paper Scrap!`,
      4.2
    );
    soundEngine.playReload();
    this.emitHud();
    return true;
  }

  public startWarehouseRaidExploration(locId?: LocationId): boolean {
    const target = locId ? LOCATIONS[locId] : this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !this.crew.pillagerAboard ||
      !target ||
      target.kind !== 'warehouse'
    ) {
      return false;
    }
    if (!isWarehouseStocked(target.id, this.warehouses, this.wave)) {
      return false;
    }

    const layout = buildRaidLayout(target.id);
    this.playMode = 'RAID_EXPLORE';
    this.exploreLocationId = target.id;
    this.raidLayout = layout;
    this.townLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;

    this.playerX = layout.spawnX;
    this.playerY = layout.spawnY;
    this.playerAngle = -Math.PI / 2;
    this.playerWalkPhase = 0;
    this.playerHp = this.playerMaxHp;
    this.playerHitFlash = 0;
    this.playerInvuln = 0.6;
    this.exploreCamX = this.playerX;
    this.exploreCamY = this.playerY - 80;

    // Spawn Krag as an autonomous invincible ally fighter right beside the player
    this.kragX = layout.kragSpawnX;
    this.kragY = layout.kragSpawnY;
    this.kragAngle = -Math.PI / 2;
    this.kragWalkPhase = 0;
    this.kragFireCooldown = 0.4;
    this.kragMuzzleFlash = 0;

    this.raidKills = 0;
    this.raidSpawned = 0;
    this.raidSpawnTimer = 0.65;
    this.raidOutcome = 'ACTIVE';
    this.raidCoinsReward = 0;
    this.raidZombies = [];
    this.raidProjectiles = [];
    this.raidCoins = [];
    this.raidParticles = [];
    this.raidDecals = [];
    this.raidFloatingTexts = [];
    // Two tactical starter medkits tucked inside the warehouse
    this.raidMedkits = [
      { id: this.nextEntityId++, x: 350, y: 500, bob: 0.4 },
      { id: this.nextEntityId++, x: 1130, y: 500, bob: 2.1 },
    ];

    this.trainVx = 0;
    this.keys.clear();
    this.mouseDown = false;
    this.reloading = false;
    this.setGameState('PLAYING');

    soundEngine.playSteamWhistleBlast();
    this.showBanner(
      `RAID: ${target.name} · Fight alongside invincible Krag — Kill ${RAID_TARGET_ZOMBIES} zombies to win!`,
      4.5
    );
    this.emitHud();
    return true;
  }

  public enterMillbrookForest(): boolean {
    if (this.wavePhase !== 'COOLDOWN') {
      this.showBanner('Clear the wave before entering Millbrook Forest', 2.6);
      this.emitHud();
      return false;
    }
    const allPapers = TRADING_TOWN_IDS.every((id) =>
      this.collectedPaperTowns.includes(id)
    );
    if (!allPapers) {
      this.showBanner(
        `Assemble all 6 Torn Town Notes (${this.collectedPaperTowns.length}/6) to uncover the Millbrook Forest trail!`,
        3.6
      );
      this.emitHud();
      return false;
    }

    const layout = buildMillbrookForestLayout();
    this.playMode = 'FOREST_EXPLORE';
    this.exploreLocationId = 'millbrook_town';
    this.forestLayout = layout;
    this.townLayout = null;
    this.raidLayout = null;
    this.foundryLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;

    this.playerX = layout.spawnX;
    this.playerY = layout.spawnY;
    this.playerAngle = -Math.PI / 2;
    this.playerWalkPhase = 0;
    this.playerHp = this.playerMaxHp;
    this.playerHitFlash = 0;
    this.playerInvuln = 0.8;
    this.exploreCamX = this.playerX;
    this.exploreCamY = this.playerY - 80;
    this.exploreToolMode = this.tools.axeLevel > 0 ? 'axe' : 'weapon';
    this.toolSwingTimer = 0;
    this.toolSwingCooldown = 0;

    // Spawn EVERY recruited NPC currently aboard the train as an invincible fighter!
    this.crewAllies = [];
    const roster: Array<{
      present: boolean;
      id: NpcId;
      name: string;
      role: string;
      coatColor: string;
      hatColor: string;
      weaponKind: CrewAllyEntity['weaponKind'];
    }> = [
      {
        present: this.crew.survivorAboard,
        id: 'survivor',
        name: 'Eli Vance',
        role: 'Scout',
        coatColor: '#3D6B4A',
        hatColor: '#6E5338',
        weaponKind: 'carbine',
      },
      {
        present: this.crew.pillagerAboard,
        id: 'pillager',
        name: 'Krag Rusk',
        role: 'Raider',
        coatColor: '#7D3025',
        hatColor: '#B84A34',
        weaponKind: 'scatter',
      },
      {
        present: this.crew.ordnanceAboard,
        id: 'ordnance',
        name: 'Sgt. Korr',
        role: 'Armorer',
        coatColor: '#4E5840',
        hatColor: '#D99426',
        weaponKind: 'heavy',
      },
      {
        present: this.crew.medicAboard,
        id: 'medic',
        name: 'Dr. Lind',
        role: 'Field Medic',
        coatColor: '#DCE2E0',
        hatColor: '#3C9A6E',
        weaponKind: 'sidearm',
      },
    ];

    let idx = 0;
    for (const member of roster) {
      if (!member.present) continue;
      const offsetX = (idx - 1.5) * 62;
      this.crewAllies.push({
        id: member.id,
        name: member.name,
        role: member.role,
        x: layout.spawnX + offsetX,
        y: layout.spawnY - 46,
        angle: -Math.PI / 2,
        walkPhase: idx * 1.1,
        muzzleFlash: 0,
        coatColor: member.coatColor,
        hatColor: member.hatColor,
        healPulseTimer: 0,
        fireCooldown: 0.35 + idx * 0.12,
        healCooldown: 4.5,
        weaponKind: member.weaponKind,
        slotIndex: idx,
      });
      idx += 1;
    }

    this.forestKills = 0;
    this.forestSpawnTimer = 1.4;
    this.raidZombies = [];
    this.raidProjectiles = [];
    this.raidCoins = [];
    this.raidParticles = [];
    this.raidDecals = [];
    this.raidFloatingTexts = [];
    this.raidMedkits = [
      { id: this.nextEntityId++, x: 760, y: 740, bob: 0.3 },
      { id: this.nextEntityId++, x: 1160, y: 740, bob: 1.9 },
    ];
    this.raidOutcome = null;

    this.trainVx = 0;
    this.keys.clear();
    this.mouseDown = false;
    this.reloading = false;
    this.setGameState('PLAYING');

    soundEngine.playSteamWhistleBlast();
    const crewText =
      this.crewAllies.length > 0
        ? `${this.crewAllies.length} invincible crew member${this.crewAllies.length > 1 ? 's' : ''} deployed with you!`
        : 'Recruit crew along the loop to bring invincible allies into the forest!';
    this.showBanner(
      this.tools.axeLevel === 0
        ? `Millbrook Forest · Find the Woodsman's Axe in the central clearing · ${crewText}`
        : `Millbrook Forest · Press 6 Axe / 7 Pickaxe / 1-5 Guns (or E near trees & rocks) · ${crewText}`,
      5.0
    );
    this.emitHud();
    return true;
  }

  public enterHopeTownFoundry(): boolean {
    if (this.wavePhase !== 'COOLDOWN') {
      this.showBanner('Clear the wave before walking to HopeTown Back Foundry', 2.6);
      this.emitHud();
      return false;
    }
    const layout = buildHopeTownFoundryLayout();
    this.playMode = 'HOPETOWN_FOUNDRY';
    this.exploreLocationId = 'hopetown';
    this.foundryLayout = layout;
    this.townLayout = null;
    this.raidLayout = null;
    this.forestLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;
    this.playerX = layout.spawnX;
    this.playerY = layout.spawnY;
    this.playerAngle = -Math.PI / 2;
    this.playerWalkPhase = 0;
    this.exploreCamX = this.playerX;
    this.exploreCamY = this.playerY - 80;
    this.trainVx = 0;
    this.keys.clear();
    this.mouseDown = false;
    this.setGameState('PLAYING');

    soundEngine.playReload();
    this.showBanner(
      'HopeTown Back Foundry District · Walk to any Foundry Pad or the Molding Anvil & press E to build, melt ores, and mold upgrades!',
      4.5
    );
    this.emitHud();
    return true;
  }

  public openFoundryModal() {
    if (this.gameState === 'TITLE_MENU' || this.gameState === 'GAME_OVER') return;
    if (this.gameState === 'FOUNDRY') {
      this.setGameState('PLAYING');
      return;
    }
    this.activeDialogue = null;
    this.setGameState('FOUNDRY');
  }

  public closeFoundryModal() {
    if (this.gameState === 'FOUNDRY') {
      this.setGameState('PLAYING');
    }
  }

  public selectExploreToolMode(mode: ExploreToolMode) {
    if (mode === 'axe' && this.tools.axeLevel <= 0) {
      this.showBanner(
        "No Axe yet — Find the Woodsman's Axe in the center of Millbrook Forest!",
        2.6
      );
      this.emitHud();
      return;
    }
    if (mode === 'pickaxe' && this.tools.pickaxeLevel <= 0) {
      this.showBanner(
        'No Pickaxe yet — Press B (Workshop -> Tools) or visit HopeTown Foundry to craft a Pickaxe!',
        2.8
      );
      this.emitHud();
      return;
    }
    this.exploreToolMode = mode;
    soundEngine.playReload();
    this.emitHud();
  }

  public craftOrUpgradeTool(tool: 'axe' | 'pickaxe'): boolean {
    const tiers = tool === 'axe' ? AXE_TIERS : PICKAXE_TIERS;
    const currentLvl = tool === 'axe' ? this.tools.axeLevel : this.tools.pickaxeLevel;
    if (tool === 'axe' && currentLvl === 0) {
      this.showBanner(
        "Find the Woodsman's Axe in Millbrook Forest first before forging upgrades!",
        3.0
      );
      this.emitHud();
      return false;
    }
    if (currentLvl >= tiers.length) return false;
    const nextTier = tiers[currentLvl];
    if (!nextTier) return false;
    if (this.coins < nextTier.coinCost || !hasResources(this.resources, nextTier.cost)) {
      return false;
    }
    this.coins -= nextTier.coinCost;
    spendResources(this.resources, nextTier.cost);
    if (tool === 'axe') {
      this.tools.axeLevel = nextTier.level;
    } else {
      this.tools.pickaxeLevel = nextTier.level;
    }
    soundEngine.playUpgrade();
    this.showBanner(`Forged ${nextTier.name} (Lv ${nextTier.level})!`, 3.2);
    this.autosave(`Autosave · ${nextTier.name}`);
    this.emitHud();
    return true;
  }

  public buildOrUpgradeFoundry(padIndex: number): boolean {
    const unit = this.foundries[padIndex];
    if (!unit || unit.tier >= FOUNDRY_BUILD_TIERS.length) return false;
    const nextTier = FOUNDRY_BUILD_TIERS[unit.tier];
    if (!nextTier) return false;
    if (this.coins < nextTier.coinCost || !hasResources(this.resources, nextTier.cost)) {
      return false;
    }
    this.coins -= nextTier.coinCost;
    spendResources(this.resources, nextTier.cost);
    unit.built = true;
    unit.tier = nextTier.tier;
    soundEngine.playUpgrade();
    soundEngine.playSteamWhistleBlast();
    this.showBanner(
      `Foundry Pad #${padIndex + 1} upgraded to ${nextTier.name} (Tier ${unit.tier})!`,
      3.4
    );
    this.autosave(`Autosave · Foundry T${unit.tier}`);
    this.emitHud();
    return true;
  }

  public startFoundrySmelt(padIndex: number, recipeId: FoundryRecipeId): boolean {
    const unit = this.foundries[padIndex];
    const recipe = FOUNDRY_RECIPES.find((r) => r.id === recipeId);
    if (!unit || !recipe || !unit.built || unit.tier < recipe.minFoundryTier) return false;
    if (unit.activeRecipe || unit.readyOutput) return false;
    if (!hasResources(this.resources, recipe.inputs)) return false;

    spendResources(this.resources, recipe.inputs);
    const tierDef = FOUNDRY_BUILD_TIERS[Math.max(0, unit.tier - 1)];
    const duration = Math.max(2, recipe.durationSec / (tierDef?.speedMult ?? 1));
    unit.activeRecipe = recipeId;
    unit.progress = 0;
    unit.duration = duration;
    unit.readyOutput = null;
    unit.readyCount = 0;
    soundEngine.playReload();
    this.showBanner(
      `Foundry #${padIndex + 1}: Melting ${recipe.name} (${Math.ceil(duration)}s)`,
      2.6
    );
    this.emitHud();
    return true;
  }

  public collectFoundryOutput(padIndex: number): boolean {
    const unit = this.foundries[padIndex];
    if (!unit || !unit.readyOutput) return false;
    const recipe = FOUNDRY_RECIPES.find((r) => r.id === unit.readyOutput);
    if (!recipe) return false;
    const totalOut = Math.max(recipe.outputAmount, unit.readyCount);
    this.resources[recipe.outputResource] += totalOut;
    this.totalSmeltedCount += totalOut;
    unit.activeRecipe = null;
    unit.progress = 0;
    unit.duration = 0;
    unit.readyOutput = null;
    unit.readyCount = 0;

    soundEngine.playCoinPickup();
    soundEngine.playUpgrade();
    this.showBanner(
      `Collected +${totalOut} ${recipe.name} from Foundry #${padIndex + 1}!`,
      2.8
    );
    this.emitHud();
    return true;
  }

  public moldFoundryProduct(productId: MoldProductId): boolean {
    const prod = MOLD_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return false;
    if (this.coins < prod.coinCost || !hasResources(this.resources, prod.inputs)) {
      return false;
    }
    this.coins -= prod.coinCost;
    spendResources(this.resources, prod.inputs);
    this.totalMoldedCount += 1;

    if (productId === 'armor_plate') {
      this.forgedBuffs.armorPlates += 1;
      const oldMax = this.maxHp;
      this.maxHp = getMaxHullHp(
        this.upgrades.boilerArmor,
        this.locomotiveId,
        this.forgedBuffs.armorPlates,
        this.forgedBuffs.overclockCores
      );
      this.hp = Math.min(this.maxHp, this.hp + Math.max(120, this.maxHp - oldMax));
      this.showBanner('Molded Dreadnought Armor Plate (+120 Max Hull & +120 HP)!', 3.4);
    } else if (productId === 'forged_barrel') {
      this.forgedBuffs.forgedBarrels += 1;
      this.showBanner(
        `Molded Tempered Gun Barrel (+${this.forgedBuffs.forgedBarrels * 12}% Total Weapon Damage)!`,
        3.4
      );
    } else if (productId === 'bullion_bar') {
      this.coins += 3000;
      this.score += 6000;
      this.saveHighScore();
      soundEngine.playCoinPickup();
      this.showBanner('Cast Royal Gold Bullion Bars (+3,000 Coins)!', 3.4);
    } else if (productId === 'overclock_core') {
      this.forgedBuffs.overclockCores += 1;
      const oldMax = this.maxHp;
      this.maxHp = getMaxHullHp(
        this.upgrades.boilerArmor,
        this.locomotiveId,
        this.forgedBuffs.armorPlates,
        this.forgedBuffs.overclockCores
      );
      this.hp = Math.min(this.maxHp, this.hp + Math.max(250, this.maxHp - oldMax));
      this.showBanner(
        `Molded Dreadnought Overclock Core #${this.forgedBuffs.overclockCores} (+18% Fire Rate & +250 Max Hull)!`,
        3.6
      );
    }
    soundEngine.playUpgrade();
    this.autosave(`Autosave · Molded ${prod.name}`);
    this.emitHud();
    return true;
  }

  private updateFoundries(dt: number) {
    let anyFinished = false;
    for (const unit of this.foundries) {
      if (unit.built && unit.activeRecipe && !unit.readyOutput) {
        unit.progress = Math.min(unit.duration, unit.progress + dt);
        if (unit.progress >= unit.duration) {
          const recipe = FOUNDRY_RECIPES.find((r) => r.id === unit.activeRecipe);
          const tierDef = FOUNDRY_BUILD_TIERS[Math.max(0, unit.tier - 1)];
          const bonus =
            tierDef && Math.random() < tierDef.bonusOutputChance ? 1 : 0;
          unit.readyOutput = unit.activeRecipe;
          unit.readyCount = (recipe?.outputAmount ?? 1) + bonus;
          unit.activeRecipe = null;
          unit.progress = 0;
          unit.duration = 0;
          anyFinished = true;
          this.showBanner(
            `HopeTown Foundry #${unit.padIndex + 1} finished melting ${recipe?.name ?? 'Ore'}!`,
            3.2
          );
        }
      }
    }
    if (anyFinished) {
      soundEngine.playCoinPickup();
    }
  }

  public exitExploration() {
    if (this.playMode === 'TRAIN') return;
    const prevMode = this.playMode;
    this.playMode = 'TRAIN';
    this.exploreLocationId = null;
    this.townLayout = null;
    this.raidLayout = null;
    this.forestLayout = null;
    this.foundryLayout = null;
    this.crewAllies = [];
    this.activeDialogue = null;
    this.explorePrompt = null;
    this.raidOutcome = null;
    this.raidZombies = [];
    this.raidProjectiles = [];
    this.raidMedkits = [];
    this.raidCoins = [];
    this.raidParticles = [];
    this.raidDecals = [];
    this.raidFloatingTexts = [];
    this.keys.clear();
    this.mouseDown = false;
    if (this.playerHp <= 0) {
      this.playerHp = this.playerMaxHp;
    }
    this.setGameState('PLAYING');
    soundEngine.playReload();
    this.showBanner(
      prevMode === 'RAID_EXPLORE'
        ? 'Back aboard your locomotive · Wave intermission resumed'
        : prevMode === 'FOREST_EXPLORE'
          ? 'Returned from Millbrook Forest with your crew & harvested resources'
          : prevMode === 'HOPETOWN_FOUNDRY'
            ? 'Boarded your locomotive at HopeTown platform'
            : 'Boarded your locomotive at the station platform',
      2.8
    );
    this.emitHud();
  }

  public enterOceanLine(): boolean {
    if (this.playMode === 'OCEAN_LINE') return true;
    const nearby = this.getNearbyLocation();
    if (this.playMode === 'TRAIN' && (!nearby || nearby.id !== 'pinecrest_town')) {
      this.showBanner(
        'Drive to Pinecrest Depot (12,880 m) to launch onto the Northern Ocean Railroad',
        3.0
      );
      this.emitHud();
      return false;
    }

    this.savedValleyTrainX = LOCATIONS.pinecrest_town.worldX;
    this.playMode = 'OCEAN_LINE';
    this.exploreLocationId = null;
    this.townLayout = null;
    this.raidLayout = null;
    this.forestLayout = null;
    this.foundryLayout = null;
    this.activeDialogue = null;
    this.explorePrompt = null;

    // Position locomotive near the active railhead so resupply runs feel snappy
    const builtPx = this.oceanQuest.trackBuiltMeters * OCEAN_PIXELS_PER_METER;
    this.trainX =
      this.oceanQuest.trackBuiltMeters <= OCEAN_START_PIER_METERS
        ? 220
        : Math.max(
            220,
            Math.min(builtPx - 210, OCEAN_TOTAL_METERS * OCEAN_PIXELS_PER_METER - 120)
          );
    this.trainVx = 0;
    this.cameraX = this.trainX + 115;
    this.zombies = [];
    this.projectiles = [];
    this.obstacles = [];
    this.coinsList = [];
    this.decals = [];
    this.oceanZombieSpawnTimer = 3.0;
    this.oceanPrompt = null;
    this.keys.clear();
    this.mouseDown = false;

    this.setGameState('PLAYING');
    soundEngine.playSteamWhistleBlast();
    const msg =
      this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS
        ? 'Northern Ocean Causeway · Full 30,000 m line open to Horizon Bio-Sanctuary Island!'
        : `Northern Ocean Causeway · ${this.oceanQuest.trackBuiltMeters.toLocaleString()} / ${OCEAN_TOTAL_METERS.toLocaleString()} m built · Drive to Railhead & press E to lay track`;
    this.showBanner(msg, 4.2);
    this.emitHud();
    return true;
  }

  public returnToPinecrestFromOcean() {
    if (this.playMode !== 'OCEAN_LINE') return;
    this.playMode = 'TRAIN';
    this.trainX = this.savedValleyTrainX || LOCATIONS.pinecrest_town.worldX;
    this.trainVx = 0;
    this.cameraX = this.trainX + 100;
    this.zombies = [];
    this.projectiles = [];
    this.coinsList = [];
    this.decals = [];
    this.oceanPrompt = null;
    this.keys.clear();
    this.mouseDown = false;
    if (this.wavePhase === 'COOLDOWN') {
      this.waveCooldownTimer = Math.max(this.waveCooldownTimer, 45);
    }

    if (
      this.oceanQuest.cureClaimed &&
      this.oceanQuest.returnLoopBuilt >= OCEAN_RETURN_LOOP_SECTIONS &&
      !this.oceanQuest.cureDelivered
    ) {
      this.waypointLocationId = 'hopetown';
      this.showBanner(
        'Looped back to Pinecrest Depot with the Zombie Virus Cure! Drive to HopeTown (7,480 m) to deliver it!',
        4.6
      );
    } else {
      this.showBanner(
        'Returned to Pinecrest Depot · Resupply timber, stone & ingots anytime (ocean tracks saved)',
        3.2
      );
    }
    soundEngine.playSteamWhistleBlast();
    this.setGameState('PLAYING');
    this.autosave('Ocean Line · Pinecrest');
    this.emitHud();
  }

  public layOceanTrack(count = 1): boolean {
    if (this.playMode !== 'OCEAN_LINE') return false;
    if (this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS) {
      this.showBanner(
        'All 30,000 m of Ocean Track are built! Drive onto Cure Sanctuary Island!',
        2.6
      );
      this.emitHud();
      return false;
    }

    const trainMeters = Math.max(0, this.trainX / OCEAN_PIXELS_PER_METER);
    if (this.oceanQuest.trackBuiltMeters - trainMeters > 950) {
      this.showBanner(
        `Drive north to the Railhead (${this.oceanQuest.trackBuiltMeters.toLocaleString()} m) to lay more track`,
        2.6
      );
      this.emitHud();
      return false;
    }

    let segmentsLaid = 0;
    for (let i = 0; i < count; i++) {
      if (this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS) break;
      const segCost = getOceanSegmentCost(this.oceanQuest.trackBuiltMeters);
      if (
        !hasResources(this.resources, segCost.resources) ||
        this.coins < segCost.coinCost
      ) {
        break;
      }
      spendResources(this.resources, segCost.resources);
      this.coins -= segCost.coinCost;
      this.oceanQuest.trackBuiltMeters = Math.min(
        OCEAN_TOTAL_METERS,
        this.oceanQuest.trackBuiltMeters + OCEAN_SEGMENT_METERS
      );
      this.score += 350;
      segmentsLaid += 1;
    }

    if (segmentsLaid === 0) {
      const nextCost = getOceanSegmentCost(this.oceanQuest.trackBuiltMeters);
      this.showBanner(
        `Need ${formatResourceCost(nextCost.resources, nextCost.coinCost)} for next 1,000 m (${nextCost.zoneName})`,
        3.2
      );
      this.emitHud();
      return false;
    }

    const builtPx = this.oceanQuest.trackBuiltMeters * OCEAN_PIXELS_PER_METER;
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 190;
      this.particles.push({
        x: Math.min(builtPx, this.trainX + 180),
        y: (Math.random() - 0.5) * 60,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5,
        endSize: 1.2,
        color: k % 3 === 0 ? '#9BE5FF' : '#F5BE49',
        alpha: 0.95,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        kind: 'spark',
        rot: 0,
        vrot: 0,
      });
    }
    this.spawnFloatingText(
      this.trainX + 110,
      -68,
      `+${(segmentsLaid * OCEAN_SEGMENT_METERS).toLocaleString()} m TRACK LAID`,
      '#6BE694',
      1.25
    );
    this.saveHighScore();

    if (this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS) {
      soundEngine.playSteamWhistleBlast();
      soundEngine.playUpgrade();
      this.showBanner(
        '30,000 m Ocean Railroad COMPLETE! Drive onto Horizon Bio-Sanctuary Island and claim the Cure!',
        4.8
      );
    } else {
      soundEngine.playUpgrade();
      this.showBanner(
        `Laid +${(segmentsLaid * OCEAN_SEGMENT_METERS).toLocaleString()} m of ocean viaduct (${this.oceanQuest.trackBuiltMeters.toLocaleString()} / 30,000 m)`,
        2.6
      );
    }

    this.autosave(`Ocean Track ${this.oceanQuest.trackBuiltMeters}m`);
    this.emitHud();
    return true;
  }

  public claimOceanCure(): boolean {
    if (this.playMode !== 'OCEAN_LINE') return false;
    if (this.oceanQuest.trackBuiltMeters < OCEAN_TOTAL_METERS) return false;
    if (this.oceanQuest.cureClaimed) return false;
    const trainMeters = this.trainX / OCEAN_PIXELS_PER_METER;
    if (trainMeters < OCEAN_TOTAL_METERS - 950) {
      this.showBanner(
        'Drive all the way to Horizon Bio-Sanctuary Island (30,000 m) to claim the Cure',
        2.8
      );
      this.emitHud();
      return false;
    }

    this.oceanQuest.cureClaimed = true;
    this.score += 2500;
    this.saveHighScore();
    soundEngine.playSteamWhistleBlast();
    soundEngine.playUpgrade();

    for (let k = 0; k < 36; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      this.particles.push({
        x: this.trainX - 80,
        y: 0,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 6,
        endSize: 1.5,
        color: k % 2 === 0 ? '#6BE694' : '#D2FFE2',
        alpha: 0.95,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        kind: 'spark',
        rot: 0,
        vrot: 0,
      });
    }
    this.spawnFloatingText(
      this.trainX,
      -76,
      'ZOMBIE VIRUS CURE SECURED!',
      '#6BE694',
      1.35
    );
    this.showBanner(
      'Zombie Virus Cure coupled to your train! Build all 6 Return Loop sections around Sanctuary Island to loop back to Pinecrest!',
      5.0
    );
    this.autosave('Cure Secured · 30,000m');
    this.emitHud();
    return true;
  }

  public buildOceanReturnLoopSection(count = 1): boolean {
    if (this.playMode !== 'OCEAN_LINE') return false;
    if (!this.oceanQuest.cureClaimed) {
      this.showBanner('Claim the Zombie Virus Cure first before building the Return Loop', 2.6);
      this.emitHud();
      return false;
    }
    if (this.oceanQuest.returnLoopBuilt >= OCEAN_RETURN_LOOP_SECTIONS) {
      return false;
    }
    const trainMeters = this.trainX / OCEAN_PIXELS_PER_METER;
    if (trainMeters < OCEAN_TOTAL_METERS - 950) {
      this.showBanner(
        'Drive to Sanctuary Island (30,000 m) to construct the Return Loop viaduct',
        2.8
      );
      this.emitHud();
      return false;
    }

    let built = 0;
    for (let i = 0; i < count; i++) {
      if (this.oceanQuest.returnLoopBuilt >= OCEAN_RETURN_LOOP_SECTIONS) break;
      if (!hasResources(this.resources, OCEAN_RETURN_LOOP_SECTION_COST)) break;
      spendResources(this.resources, OCEAN_RETURN_LOOP_SECTION_COST);
      this.oceanQuest.returnLoopBuilt += 1;
      this.score += 500;
      built += 1;
    }

    if (built === 0) {
      this.showBanner(
        `Need ${formatResourceCost(OCEAN_RETURN_LOOP_SECTION_COST)} per Return Loop section`,
        3.2
      );
      this.emitHud();
      return false;
    }

    this.saveHighScore();
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 195;
      this.particles.push({
        x: OCEAN_TOTAL_METERS * OCEAN_PIXELS_PER_METER + 160,
        y: 72,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5.5,
        endSize: 1.4,
        color: k % 2 === 0 ? '#6BE694' : '#F5BE49',
        alpha: 0.95,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        kind: 'spark',
        rot: 0,
        vrot: 0,
      });
    }
    this.spawnFloatingText(
      this.trainX + 60,
      -68,
      `RETURN LOOP ${this.oceanQuest.returnLoopBuilt}/${OCEAN_RETURN_LOOP_SECTIONS}`,
      '#9BE5FF',
      1.25
    );

    if (this.oceanQuest.returnLoopBuilt >= OCEAN_RETURN_LOOP_SECTIONS) {
      soundEngine.playSteamWhistleBlast();
      soundEngine.playUpgrade();
      this.showBanner(
        'Return Loop COMPLETE! Press [E] or click "Take Return Loop to Pinecrest" to carry the Cure back to HopeTown!',
        5.0
      );
    } else {
      soundEngine.playUpgrade();
      this.showBanner(
        `Built Return Loop section (${this.oceanQuest.returnLoopBuilt}/${OCEAN_RETURN_LOOP_SECTIONS})`,
        2.5
      );
    }

    this.autosave(
      `Return Loop ${this.oceanQuest.returnLoopBuilt}/${OCEAN_RETURN_LOOP_SECTIONS}`
    );
    this.emitHud();
    return true;
  }

  public deliverCureToHopeTown(): boolean {
    if (
      !this.oceanQuest.cureClaimed ||
      this.oceanQuest.returnLoopBuilt < OCEAN_RETURN_LOOP_SECTIONS ||
      this.oceanQuest.cureDelivered
    ) {
      return false;
    }

    this.oceanQuest.cureDelivered = true;
    this.oceanQuest.gameWon = true;
    this.hopeTownDefenseLevel = 3;
    this.hp = this.maxHp;
    this.coins += 5000;
    this.score += 15000;
    this.waypointLocationId = null;
    this.saveHighScore();
    this.autosave('Victory · HopeTown Cured');
    soundEngine.playSteamWhistleBlast();
    soundEngine.playUpgrade();
    this.setGameState('VICTORY');
    return true;
  }

  public continueAfterVictory() {
    if (this.gameState !== 'VICTORY') return;
    this.setGameState('PLAYING');
    this.showBanner(
      'HopeTown Cured! Freeplay Sandbox unlocked — continue exploring, upgrading & running the Northern Ocean Line!',
      4.5
    );
    this.emitHud();
  }

  private interactInOceanLine() {
    if (this.gameState !== 'PLAYING') return;
    const trainMeters = Math.max(0, this.trainX / OCEAN_PIXELS_PER_METER);
    if (trainMeters >= OCEAN_TOTAL_METERS - 950 && this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS) {
      if (!this.oceanQuest.cureClaimed) {
        this.claimOceanCure();
        return;
      }
      if (this.oceanQuest.returnLoopBuilt < OCEAN_RETURN_LOOP_SECTIONS) {
        this.buildOceanReturnLoopSection(1);
        return;
      }
      this.returnToPinecrestFromOcean();
      return;
    }
    if (trainMeters <= 320) {
      this.returnToPinecrestFromOcean();
      return;
    }
    if (
      this.oceanQuest.trackBuiltMeters < OCEAN_TOTAL_METERS &&
      this.oceanQuest.trackBuiltMeters - trainMeters <= 950
    ) {
      this.layOceanTrack(1);
      return;
    }
    this.showBanner(
      this.oceanQuest.trackBuiltMeters < OCEAN_TOTAL_METERS
        ? `Drive north to the Railhead (${this.oceanQuest.trackBuiltMeters.toLocaleString()} m) to lay track, or return to Pinecrest Pier (0 m)`
        : 'Drive north to Horizon Bio-Sanctuary Island (30,000 m) or return south to Pinecrest Pier (0 m)',
      2.8
    );
    this.emitHud();
  }

  public closeDialogue() {
    this.activeDialogue = null;
    this.emitHud();
  }

  public triggerDialogueAction() {
    const dlg = this.activeDialogue;
    if (!dlg) return;
    this.activeDialogue = null;
    if (dlg.actionKind === 'open_freight') {
      this.setGameState('INTERACT');
      return;
    }
    if (dlg.actionKind === 'open_foundry') {
      this.setGameState('FOUNDRY');
      return;
    }
    if (dlg.actionKind === 'heal_player') {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 50);
      soundEngine.playUpgrade();
      this.raidFloatingTexts.push({
        x: this.playerX,
        y: this.playerY - 34,
        text: '+50 PERSONAL HP',
        color: '#6BE694',
        life: 1.2,
        maxLife: 1.2,
        scale: 1.15,
      });
      this.showBanner(
        `Rested with ${dlg.npcName} · Personal Health restored to ${Math.ceil(this.playerHp)}/${this.playerMaxHp}`,
        3.0
      );
    }
    this.emitHud();
  }

  private collectTownPaper(townId: LocationId) {
    if (this.collectedPaperTowns.includes(townId)) return;
    const loc = LOCATIONS[townId];
    this.collectedPaperTowns.push(townId);
    const count = this.collectedPaperTowns.length;
    const allFound = TRADING_TOWN_IDS.every((id) =>
      this.collectedPaperTowns.includes(id)
    );

    soundEngine.playCoinPickup();
    soundEngine.playUpgrade();
    this.score += 250;
    this.saveHighScore();

    this.raidFloatingTexts.push({
      x: this.playerX,
      y: this.playerY - 40,
      text: `PAPER ${count}/6: "${loc.paperFragment ?? ''}"`,
      color: '#FFE48F',
      life: 2.1,
      maxLife: 2.1,
      scale: 1.25,
    });

    if (allFound) {
      this.waypointLocationId = 'millbrook_town';
      this.showBanner(
        `ALL 6 PAPERS ASSEMBLED: "${COMPLETE_PAPER_MESSAGE}" — New Objective: Go to Millbrook Crossing & enter Millbrook Forest!`,
        7.0
      );
      this.autosave('Autosave · Complete Paper Assembled');
      this.setGameState('NOTES');
    } else {
      this.showBanner(
        `Found Torn Paper (${count}/6) in ${loc.name}: "${loc.paperFragment}" · Press N to inspect Notes`,
        4.6
      );
      this.autosave(`Autosave · Paper ${count}/6`);
      this.emitHud();
    }
  }

  private claimForestAxe() {
    if (this.tools.axeLevel > 0) return;
    this.tools.axeLevel = 1;
    this.exploreToolMode = 'axe';
    soundEngine.playUpgrade();
    soundEngine.playCoinPickup();
    this.raidFloatingTexts.push({
      x: this.playerX,
      y: this.playerY - 42,
      text: "FOUND WOODSMAN'S AXE!",
      color: '#FFE48F',
      life: 2.0,
      maxLife: 2.0,
      scale: 1.3,
    });
    this.showBanner(
      "Claimed Woodsman's Axe! Press 6 / Click or E near trees to chop Wood · Craft a Pickaxe in Workshop (B) to mine Stone & Ores!",
      5.2
    );
    this.autosave("Autosave · Found Woodsman's Axe");
    this.emitHud();
  }

  private swingForestTool(autoTarget?: ForestResourceNode): boolean {
    if (!this.forestLayout || this.toolSwingCooldown > 0) return false;

    // Pick closest harvestable node in front or within reach
    let target: ForestResourceNode | null = autoTarget ?? null;
    if (!target) {
      let bestDist = 96;
      for (const n of this.forestLayout.nodes) {
        if (n.depleted) continue;
        const d = Math.hypot(n.x - this.playerX, n.y - this.playerY) - n.radius;
        if (d < bestDist) {
          bestDist = d;
          target = n;
        }
      }
    }

    if (!target) {
      this.toolSwingTimer = 0.24;
      this.toolSwingCooldown = 0.28;
      soundEngine.playReload();
      return false;
    }

    const isTree = target.kind === 'pine' || target.kind === 'oak';
    if (isTree) {
      if (this.tools.axeLevel <= 0) {
        this.showBanner("Find the Woodsman's Axe in the center clearing first!", 2.5);
        return false;
      }
      this.exploreToolMode = 'axe';
      const tier = AXE_TIERS[Math.min(AXE_TIERS.length - 1, this.tools.axeLevel - 1)];
      this.playerAngle = Math.atan2(target.y - this.playerY, target.x - this.playerX);
      this.toolSwingTimer = 0.26;
      this.toolSwingCooldown = Math.max(0.18, 0.42 - tier.level * 0.045);
      target.hp -= tier.chopPower;
      target.hitFlash = 1;
      soundEngine.playRamCrush();

      for (let k = 0; k < 5; k++) {
        const a = Math.random() * Math.PI * 2;
        this.raidParticles.push({
          x: target.x,
          y: target.y,
          vx: Math.cos(a) * (45 + Math.random() * 85),
          vy: Math.sin(a) * (45 + Math.random() * 85),
          size: 4,
          endSize: 1.5,
          color: k % 2 === 0 ? '#A87642' : '#58A856',
          alpha: 0.9,
          life: 0.3,
          maxLife: 0.3,
          kind: 'debris',
          rot: 0,
          vrot: 0,
        });
      }

      if (target.hp <= 0) {
        target.depleted = true;
        target.respawnTimer = 28;
        const yieldAmt = tier.woodYield + (target.kind === 'oak' ? 2 : 0);
        this.resources.wood += yieldAmt;
        this.score += yieldAmt * 15;
        soundEngine.playCoinPickup();
        this.raidFloatingTexts.push({
          x: target.x,
          y: target.y - 26,
          text: `+${yieldAmt} WOOD`,
          color: '#E5B576',
          life: 1.3,
          maxLife: 1.3,
          scale: 1.15,
        });
      }
      this.emitHud();
      return true;
    } else {
      // Mineral node: stone / iron_vein / gold_vein
      if (this.tools.pickaxeLevel <= 0) {
        this.showBanner(
          'Craft a Wooden Pickaxe first (Press B -> Tools tab, 12 Wood) to mine Stone!',
          3.2
        );
        return false;
      }
      const tier =
        PICKAXE_TIERS[Math.min(PICKAXE_TIERS.length - 1, this.tools.pickaxeLevel - 1)];
      const reqLevel = target.kind === 'gold_vein' ? 3 : 1;
      if (tier.level < reqLevel) {
        const needed = PICKAXE_TIERS[reqLevel - 1]?.name ?? 'Forged Iron Pickaxe';
        this.showBanner(`Requires ${needed} (Lv ${reqLevel}) to mine Gold Ore!`, 3.0);
        soundEngine.playReload();
        return false;
      }
      this.exploreToolMode = 'pickaxe';
      this.playerAngle = Math.atan2(target.y - this.playerY, target.x - this.playerX);
      this.toolSwingTimer = 0.26;
      this.toolSwingCooldown = Math.max(0.18, 0.44 - tier.level * 0.045);
      target.hp -= tier.chopPower;
      target.hitFlash = 1;
      soundEngine.playHullHit();

      const sparkCol =
        target.kind === 'gold_vein'
          ? '#F5C445'
          : target.kind === 'iron_vein'
            ? '#E0884E'
            : '#C9C4B8';
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * Math.PI * 2;
        this.raidParticles.push({
          x: target.x,
          y: target.y,
          vx: Math.cos(a) * (55 + Math.random() * 95),
          vy: Math.sin(a) * (55 + Math.random() * 95),
          size: 3.5,
          endSize: 1,
          color: sparkCol,
          alpha: 0.95,
          life: 0.28,
          maxLife: 0.28,
          kind: 'spark',
          rot: 0,
          vrot: 0,
        });
      }

      if (target.hp <= 0) {
        target.depleted = true;
        target.respawnTimer = 32;
        const yieldAmt =
          target.kind === 'stone'
            ? tier.stoneYield
            : target.kind === 'iron_vein'
              ? tier.ironOreYield
              : Math.max(3, tier.goldOreYield);
        if (target.kind === 'stone') {
          this.resources.stone += yieldAmt;
          this.raidFloatingTexts.push({
            x: target.x,
            y: target.y - 26,
            text: `+${yieldAmt} STONE`,
            color: '#D6D2C7',
            life: 1.3,
            maxLife: 1.3,
            scale: 1.15,
          });
        } else if (target.kind === 'iron_vein') {
          this.resources.ironOre += yieldAmt;
          this.raidFloatingTexts.push({
            x: target.x,
            y: target.y - 26,
            text: `+${yieldAmt} IRON ORE`,
            color: '#F2A36B',
            life: 1.3,
            maxLife: 1.3,
            scale: 1.2,
          });
        } else {
          this.resources.goldOre += yieldAmt;
          this.raidFloatingTexts.push({
            x: target.x,
            y: target.y - 26,
            text: `+${yieldAmt} GOLD ORE`,
            color: '#FFE066',
            life: 1.4,
            maxLife: 1.4,
            scale: 1.25,
          });
        }
        this.score += yieldAmt * 25;
        soundEngine.playCoinPickup();
      }
      this.emitHud();
      return true;
    }
  }

  private interactInExploration() {
    if (this.playMode === 'TOWN_EXPLORE' && this.townLayout) {
      if (this.activeDialogue) {
        this.activeDialogue = null;
        this.emitHud();
        return;
      }

      // 1. Torn paper scrap pickup
      const paper = this.townLayout.paperItem;
      if (
        !this.collectedPaperTowns.includes(paper.townId) &&
        Math.hypot(this.playerX - paper.x, this.playerY - paper.y) <= 78
      ) {
        this.collectTownPaper(paper.townId);
        return;
      }

      // 2. Nearby town NPC conversation
      let closestNpc = null;
      let closestDist = 92;
      for (const npc of this.townLayout.npcs) {
        const d = Math.hypot(this.playerX - npc.x, this.playerY - npc.y);
        if (d < closestDist) {
          closestDist = d;
          closestNpc = npc;
        }
      }
      if (closestNpc) {
        this.activeDialogue = {
          npcName: closestNpc.name,
          npcRole: closestNpc.role,
          text: closestNpc.dialogue,
          actionKind: closestNpc.actionKind,
          actionLabel: closestNpc.actionLabel,
        };
        soundEngine.playReload();
        this.emitHud();
        return;
      }

      // 3. Boarding gate back to locomotive
      const ex = this.townLayout.exitRect;
      if (
        this.playerX >= ex.x - 24 &&
        this.playerX <= ex.x + ex.w + 24 &&
        this.playerY >= ex.y - 24 &&
        this.playerY <= ex.y + ex.h + 24
      ) {
        this.exitExploration();
        return;
      }
    } else if (this.playMode === 'RAID_EXPLORE' && this.raidLayout) {
      if (this.raidOutcome === 'VICTORY' || this.raidOutcome === 'DEFEAT') {
        this.exitExploration();
        return;
      }
      const ex = this.raidLayout.exitRect;
      if (
        this.playerX >= ex.x - 20 &&
        this.playerX <= ex.x + ex.w + 20 &&
        this.playerY >= ex.y - 20 &&
        this.playerY <= ex.y + ex.h + 20
      ) {
        this.exitExploration();
      }
    } else if (this.playMode === 'FOREST_EXPLORE' && this.forestLayout) {
      // 1. Woodsman's Axe in central mossy stump
      const stump = this.forestLayout.axeStump;
      if (
        this.tools.axeLevel === 0 &&
        Math.hypot(this.playerX - stump.x, this.playerY - stump.y) <= 84
      ) {
        this.claimForestAxe();
        return;
      }

      // 2. Return to train gate
      const ex = this.forestLayout.exitRect;
      if (
        this.playerX >= ex.x - 24 &&
        this.playerX <= ex.x + ex.w + 24 &&
        this.playerY >= ex.y - 24 &&
        this.playerY <= ex.y + ex.h + 24
      ) {
        this.exitExploration();
        return;
      }

      // 3. Auto-chop / auto-mine nearest tree or ore vein with E!
      this.swingForestTool();
    } else if (this.playMode === 'HOPETOWN_FOUNDRY' && this.foundryLayout) {
      if (this.activeDialogue) {
        this.activeDialogue = null;
        this.emitHud();
        return;
      }
      // 1. Check nearby Foundry Pad (collect immediately if ready, else open Foundry Console)
      for (const pad of this.foundryLayout.pads) {
        if (Math.hypot(this.playerX - pad.x, this.playerY - pad.y) <= 105) {
          const unit = this.foundries[pad.padIndex];
          if (unit?.readyOutput) {
            this.collectFoundryOutput(pad.padIndex);
          } else {
            this.openFoundryModal();
          }
          return;
        }
      }
      // 2. Check Molding Anvil
      const anvil = this.foundryLayout.anvilSpot;
      if (Math.hypot(this.playerX - anvil.x, this.playerY - anvil.y) <= 96) {
        this.openFoundryModal();
        return;
      }
      // 3. Check Foundry NPCs
      for (const npc of this.foundryLayout.npcs) {
        if (Math.hypot(this.playerX - npc.x, this.playerY - npc.y) <= 94) {
          this.activeDialogue = {
            npcName: npc.name,
            npcRole: npc.role,
            text: npc.dialogue,
            actionKind: npc.actionKind,
            actionLabel: npc.actionLabel,
          };
          soundEngine.playReload();
          this.emitHud();
          return;
        }
      }
      // 4. Return to train gate
      const ex = this.foundryLayout.exitRect;
      if (
        this.playerX >= ex.x - 24 &&
        this.playerX <= ex.x + ex.w + 24 &&
        this.playerY >= ex.y - 24 &&
        this.playerY <= ex.y + ex.h + 24
      ) {
        this.exitExploration();
      }
    }
  }

  public openInteract() {
    if (this.playMode === 'OCEAN_LINE') {
      this.interactInOceanLine();
      return;
    }
    if (this.playMode !== 'TRAIN') {
      this.interactInExploration();
      return;
    }
    if (this.gameState === 'INTERACT') {
      this.setGameState('PLAYING');
      return;
    }
    if (this.wavePhase !== 'COOLDOWN') {
      this.showBanner(
        'Clear all zombies in the wave to interact during intermission',
        2.6
      );
      this.emitHud();
      return;
    }
    const nearby = this.getNearbyLocation();
    if (!nearby) {
      this.showBanner(
        'Drive alongside a town, HopeTown, Trainyard, outpost, or warehouse platform to interact',
        2.8
      );
      this.emitHud();
      return;
    }
    if (
      this.gameState === 'PLAYING' ||
      this.gameState === 'WORKSHOP' ||
      this.gameState === 'MAP' ||
      this.gameState === 'NOTES'
    ) {
      this.lastRaidSummary = null;
      this.lastDeliverySummary = null;
      this.lastHopeTownSummary = null;
      this.setGameState('INTERACT');
    }
  }

  public buyOrSelectLocomotive(targetId: LocomotiveId): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.kind !== 'trainyard'
    ) {
      return false;
    }
    const def = LOCOMOTIVES[targetId];
    if (!def) return false;

    const alreadyOwned = this.ownedLocomotives.includes(targetId);
    if (!alreadyOwned) {
      if (this.coins < def.cost) return false;
      this.coins -= def.cost;
      this.ownedLocomotives.push(targetId);
    }

    if (this.locomotiveId === targetId && alreadyOwned) return false;

    const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    this.locomotiveId = targetId;

    // Clamp any Lv26 upgrades if switching back to default E2
    const maxCap = BASE_MAX_TRAIN_UPGRADE_LEVEL + def.extraUpgradeLevels;
    for (const k of Object.keys(this.upgrades) as TrainUpgradeId[]) {
      if (this.upgrades[k] > maxCap) {
        this.upgrades[k] = maxCap;
      }
    }

    // Trim active cargo only if exceeding new locomotive's cargo capacity
    const newCap = this.getCargoCapacity();
    if (this.activeCargo.length > newCap) {
      this.activeCargo = this.activeCargo.slice(0, newCap);
    }

    this.maxHp = getMaxHullHp(
      this.upgrades.boilerArmor,
      this.locomotiveId,
      this.forgedBuffs.armorPlates,
      this.forgedBuffs.overclockCores
    );
    this.hp = alreadyOwned
      ? Math.min(this.maxHp, Math.max(Math.round(this.maxHp * hpRatio), 40))
      : this.maxHp;

    soundEngine.playUpgrade();
    soundEngine.playSteamWhistleBlast();
    this.spawnFloatingText(
      this.trainX,
      -62,
      alreadyOwned ? `SWITCHED TO ${def.shortName.toUpperCase()}` : `ACQUIRED ${def.name.toUpperCase()}!`,
      '#9BE5FF',
      1.3
    );
    this.showBanner(
      alreadyOwned
        ? `Coupled onto ${def.name} (${def.liveryLabel}) at Grand Iron Trainyard`
        : `Purchased ${def.name}! ${def.buffs[0]}`,
      4.2
    );
    this.autosave(`Autosave · ${def.shortName}`);
    this.emitHud();
    return true;
  }

  public recruitSurvivor(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.crew.survivorAboard ||
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'survivor'
    ) {
      return false;
    }
    this.crew.survivorAboard = true;
    this.waypointLocationId = 'millbrook_town';
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -48, 'ROUTE MAP UNLOCKED!', '#6BE694', 1.2);
    this.showBanner(
      'Eli Vance boarded your cab! Press M for the Railway Loop Map · Waypoint set to Millbrook Crossing',
      4.4
    );
    this.autosave('Autosave · Eli Recruited');
    this.emitHud();
    return true;
  }

  public recruitPillager(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.crew.pillagerAboard ||
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'pillager'
    ) {
      return false;
    }
    this.crew.pillagerAboard = true;
    if (this.waypointLocationId === 'rustbelt_switchyard') {
      this.waypointLocationId = 'ironworks_warehouse';
    }
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -48, 'WAREHOUSE RAIDS UNLOCKED!', '#F5BE49', 1.2);
    this.showBanner(
      'Krag Rusk joined your crew! Drive to any Warehouse along the loop to raid for coins',
      4.2
    );
    this.autosave('Autosave · Krag Recruited');
    this.emitHud();
    return true;
  }

  public recruitOrdnance(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.crew.ordnanceAboard ||
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'ordnance'
    ) {
      return false;
    }
    this.crew.ordnanceAboard = true;
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -48, '+15% DMG · +25% RELOAD!', '#FF9E40', 1.2);
    this.showBanner(
      'Sgt. Victor Korr boarded the cab! Permanent +15% weapon damage & 25% faster reloads',
      4.2
    );
    this.autosave('Autosave · Sgt. Korr Recruited');
    this.emitHud();
    return true;
  }

  public useOrdnanceResupply(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'ordnance' ||
      this.ordnanceResupplyUsedWave === this.wave
    ) {
      return false;
    }
    this.ordnanceResupplyUsedWave = this.wave;
    for (const id of WEAPON_ORDER) {
      if (this.weapons[id].unlocked) {
        this.weapons[id].ammo = getWeaponStats(
          id,
          this.weapons[id].level,
          this.crew.ordnanceAboard
        ).magSize;
      }
    }
    this.reloading = false;
    this.steamCharge = Math.min(100, this.steamCharge + 35);
    soundEngine.playReload();
    this.spawnFloatingText(this.trainX, -44, 'ALL AMMO REFILLED', '#FF9E40', 1.15);
    this.showBanner('Sgt. Korr topped off every unlocked magazine (+35% Steam)', 2.8);
    this.emitHud();
    return true;
  }

  public recruitMedic(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.crew.medicAboard ||
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'medic'
    ) {
      return false;
    }
    this.crew.medicAboard = true;
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -48, 'AUTO HULL REPAIR ACTIVE!', '#6BE694', 1.2);
    this.showBanner(
      'Dr. Mara Lind joined your cab! Hull now slowly repairs itself (+4 HP every 4s)',
      4.2
    );
    this.autosave('Autosave · Dr. Lind Recruited');
    this.emitHud();
    return true;
  }

  public useMedicEmergencyPatch(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'medic' ||
      this.medicPatchUsedDay === this.day
    ) {
      return false;
    }
    this.medicPatchUsedDay = this.day;
    this.hp = Math.min(this.maxHp, this.hp + 60);
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -44, '+60 HULL PATCHED', '#6BE694', 1.15);
    this.showBanner('Dr. Lind patched the locomotive (+60 Hull HP)', 2.8);
    this.emitHud();
    return true;
  }

  public claimHopeTownDaily(choice: 'coins' | 'goods'): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.id !== 'hopetown' ||
      this.day <= this.hopeTownLastClaimedDay
    ) {
      return false;
    }

    const cap = this.getCargoCapacity();
    if (choice === 'goods') {
      if (this.activeCargo.length >= cap) {
        this.showBanner(
          `Cargo train full (${cap}/${cap} cars) — Deliver a car first or claim Daily Coins`,
          3.0
        );
        this.emitHud();
        return false;
      }
      const destId =
        TRADING_TOWN_IDS[Math.floor(Math.random() * TRADING_TOWN_IDS.length)];
      const dest = LOCATIONS[destId];
      const payout = 880 + Math.floor(Math.random() * 13) * 10;
      const goodsPool = [
        'HopeTown Relief Crates',
        'Sanctuary Medical Supplies',
        'Sheltered Artisan Goods',
      ];
      const goodsName = goodsPool[this.day % goodsPool.length];
      this.activeCargo.push({
        id: `ht_${this.nextContractSeq++}`,
        goodsName,
        originId: 'hopetown',
        destinationId: destId,
        payout,
        fromHopeTown: true,
      });
      if (!this.waypointLocationId) {
        this.waypointLocationId = destId;
      }
      const stipend = 140 + this.hopeTownDefenseLevel * 40;
      this.coins += stipend;
      const activeW = this.weapons[this.activeWeapon];
      activeW.ammo = getWeaponStats(
        this.activeWeapon,
        activeW.level,
        this.crew.ordnanceAboard
      ).magSize;
      this.reloading = false;
      this.hopeTownLastClaimedDay = this.day;
      this.lastHopeTownSummary = {
        kind: 'goods',
        coins: stipend,
        goodsName,
        destinationName: dest.name,
      };
      soundEngine.playUpgrade();
      this.spawnFloatingText(
        this.trainX,
        -52,
        `COUPLED RELIEF CAR -> ${dest.name.toUpperCase()}`,
        '#6BE694',
        1.15
      );
      this.showBanner(
        `Coupled HopeTown Relief Car (+${stipend} Coins) · Haul to ${dest.name} for +${payout} Coins!`,
        4.2
      );
      this.emitHud();
      return true;
    }

    const coinDrop =
      300 +
      this.hopeTownDefenseLevel * 90 +
      Math.floor(Math.random() * 9) * 10;
    this.coins += coinDrop;
    this.hp = Math.min(this.maxHp, this.hp + 30);
    this.score += coinDrop * 3;
    this.saveHighScore();
    this.hopeTownLastClaimedDay = this.day;
    this.lastHopeTownSummary = {
      kind: 'coins',
      coins: coinDrop,
    };
    soundEngine.playCoinPickup();
    this.spawnFloatingText(
      this.trainX,
      -52,
      `+${coinDrop} DAILY COINS · +30 HP`,
      '#F5BE49',
      1.2
    );
    this.showBanner(
      `HopeTown citizens shared +${coinDrop} Coins & patched +30 Hull HP (Day ${this.day})`,
      3.8
    );
    this.emitHud();
    return true;
  }

  public fortifyHopeTown(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.id !== 'hopetown' ||
      this.hopeTownDefenseLevel >= HOPETOWN_DEFENSE_COSTS.length
    ) {
      return false;
    }
    const cost = HOPETOWN_DEFENSE_COSTS[this.hopeTownDefenseLevel];
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.hopeTownDefenseLevel += 1;
    this.score += 500;
    this.saveHighScore();
    soundEngine.playUpgrade();
    this.spawnFloatingText(
      this.trainX,
      -54,
      `HOPETOWN WALLS LV ${this.hopeTownDefenseLevel}!`,
      '#6BE694',
      1.2
    );
    this.showBanner(
      `Rebuilt HopeTown Outer Defenses (Tier ${this.hopeTownDefenseLevel}/3) — Daily stipends increased!`,
      3.6
    );
    this.emitHud();
    return true;
  }

  public acceptCargoContract(contractId: string): boolean {
    const nearby = this.getNearbyLocation();
    const cap = this.getCargoCapacity();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.kind !== 'town' ||
      this.activeCargo.length >= cap
    ) {
      return false;
    }
    const board = this.townContracts[nearby.id] ?? [];
    const idx = board.findIndex((c) => c.id === contractId);
    if (idx === -1) return false;
    const [contract] = board.splice(idx, 1);
    this.activeCargo.push(contract);
    if (!this.waypointLocationId) {
      this.waypointLocationId = contract.destinationId;
    }
    soundEngine.playReload();
    const dest = LOCATIONS[contract.destinationId];
    this.spawnFloatingText(
      this.trainX,
      -46,
      `COUPLED CAR: ${contract.goodsName.toUpperCase()}`,
      '#F5BE49',
      1.05
    );
    this.showBanner(
      `Coupled Freight Car (${contract.goodsName}) — Haul to ${dest.name} for +${contract.payout} Coins`,
      3.8
    );
    this.emitHud();
    return true;
  }

  public deliverCargoAtNearbyTown(): boolean {
    const nearby = this.getNearbyLocation();
    if (this.wavePhase !== 'COOLDOWN' || !nearby || nearby.kind !== 'town') {
      return false;
    }
    const matching = this.activeCargo.filter((c) => c.destinationId === nearby.id);
    if (matching.length === 0) return false;

    this.activeCargo = this.activeCargo.filter(
      (c) => c.destinationId !== nearby.id
    );
    let totalCoins = 0;
    for (const c of matching) {
      totalCoins += c.payout;
      this.deliveriesCompleted += 1;
    }
    this.coins += totalCoins;
    this.score += totalCoins * 4;
    this.saveHighScore();

    this.lastDeliverySummary = {
      goodsName: matching.map((c) => c.goodsName).join(' + '),
      destinationName: nearby.name,
      coins: totalCoins,
    };

    this.refreshTownContracts(nearby.id);

    if (this.waypointLocationId === nearby.id) {
      this.waypointLocationId = this.activeCargo[0]?.destinationId ?? null;
    }

    soundEngine.playUpgrade();
    soundEngine.playCoinPickup();
    this.spawnFloatingText(
      this.trainX,
      -58,
      `+${totalCoins} COINS DELIVERED!`,
      '#6BE694',
      1.35
    );
    this.showBanner(
      `Uncoupled Freight at ${nearby.name} — Earned +${totalCoins.toLocaleString()} Coins!`,
      4.0
    );
    this.autosave(`Autosave · Delivery #${this.deliveriesCompleted}`);
    this.emitHud();
    return true;
  }

  public abandonCargo(contractId: string): boolean {
    const idx = this.activeCargo.findIndex((c) => c.id === contractId);
    if (idx === -1) return false;
    this.activeCargo.splice(idx, 1);
    soundEngine.playReload();
    this.emitHud();
    return true;
  }

  public raidCurrentWarehouse(): boolean {
    // Launch interactive Warehouse Raid Exploration alongside invincible Krag
    return this.startWarehouseRaidExploration();
  }

  public useMechanicDiscountRepair(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'mechanic'
    ) {
      return false;
    }
    const baseCost = this.getRepairCost();
    if (baseCost <= 0) return false;
    const discounted = Math.max(6, Math.ceil(baseCost * 0.5));
    if (this.coins < discounted) return false;
    this.coins -= discounted;
    this.hp = this.maxHp;
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -44, 'FIELD REPAIR COMPLETE', '#6BE694', 1.15);
    this.emitHud();
    return true;
  }

  public useMechanicSteamTune(): boolean {
    const nearby = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !nearby ||
      nearby.npcId !== 'mechanic'
    ) {
      return false;
    }
    if (this.mechanicTuneUsedWave === this.wave) return false;
    this.mechanicTuneUsedWave = this.wave;
    this.steamCharge = 100;
    this.hp = Math.min(this.maxHp, this.hp + 25);
    soundEngine.playSteamWhistleBlast();
    this.spawnFloatingText(this.trainX, -44, 'STEAM 100% · +25 HULL', '#9BE5FF', 1.15);
    this.showBanner('Hilda tuned the boiler (+100% Steam, +25 Hull)', 2.8);
    this.emitHud();
    return true;
  }

  public startNewGame() {
    soundEngine.unlock();
    this.resetWorld();
    this.setGameState('PLAYING');
    soundEngine.playSteamWhistleBlast();
  }

  public returnToTitleMenu() {
    this.autosave(`Autosave · Wave ${this.wave}`);
    this.setGameState('TITLE_MENU');
  }

  public setGameState(next: GameState) {
    this.gameState = next;
    if (next !== 'PLAYING') {
      this.mouseDown = false;
      this.keys.clear();
    }
    this.onStateChange?.(next);
    this.emitHud();
  }

  public togglePause() {
    if (this.gameState === 'PLAYING') {
      this.setGameState('PAUSED');
    } else if (this.gameState === 'PAUSED') {
      this.setGameState('PLAYING');
    }
  }

  public toggleWorkshop() {
    if (this.gameState === 'PLAYING') {
      this.setGameState('WORKSHOP');
    } else if (this.gameState === 'WORKSHOP') {
      this.setGameState('PLAYING');
    }
  }

  public setViewport(w: number, h: number) {
    this.viewportW = Math.max(320, w);
    this.viewportH = Math.max(240, h);
  }

  public handleKeyDown(code: string) {
    if (
      this.gameState === 'TITLE_MENU' ||
      this.gameState === 'GAME_OVER' ||
      this.gameState === 'VICTORY'
    ) {
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.activeDialogue) {
        this.activeDialogue = null;
        this.emitHud();
        return;
      }
      if (
        this.gameState === 'WORKSHOP' ||
        this.gameState === 'MAP' ||
        this.gameState === 'INTERACT' ||
        this.gameState === 'NOTES' ||
        this.gameState === 'FOUNDRY'
      ) {
        this.setGameState('PLAYING');
      } else {
        this.togglePause();
      }
      return;
    }
    if (code === 'KeyN') {
      this.openNotes();
      return;
    }
    if (code === 'KeyB' || code === 'Tab') {
      if (this.playMode === 'RAID_EXPLORE') return;
      if (
        this.gameState === 'PLAYING' ||
        this.gameState === 'WORKSHOP' ||
        this.gameState === 'MAP' ||
        this.gameState === 'INTERACT' ||
        this.gameState === 'NOTES' ||
        this.gameState === 'FOUNDRY'
      ) {
        this.activeDialogue = null;
        this.setGameState(this.gameState === 'WORKSHOP' ? 'PLAYING' : 'WORKSHOP');
      }
      return;
    }
    if (code === 'KeyM') {
      this.openMap();
      return;
    }
    if (code === 'KeyE') {
      this.openInteract();
      return;
    }
    if (this.gameState !== 'PLAYING') return;

    this.keys.add(code);

    if (code === 'KeyR') {
      this.startReload();
    } else if (code === 'KeyL') {
      this.toggleTrainLights();
    } else if (
      code === 'Space' &&
      (this.playMode === 'TRAIN' || this.playMode === 'OCEAN_LINE')
    ) {
      this.triggerSteamBlast();
    } else if (code === 'Digit1') {
      this.exploreToolMode = 'weapon';
      this.selectWeapon('pistol');
    } else if (code === 'Digit2') {
      this.exploreToolMode = 'weapon';
      this.selectWeapon('shotgun');
    } else if (code === 'Digit3') {
      this.exploreToolMode = 'weapon';
      this.selectWeapon('smg');
    } else if (code === 'Digit4') {
      this.exploreToolMode = 'weapon';
      this.selectWeapon('rifle');
    } else if (code === 'Digit5') {
      this.exploreToolMode = 'weapon';
      this.selectWeapon('launcher');
    } else if (code === 'Digit6' && this.playMode === 'FOREST_EXPLORE') {
      this.selectExploreToolMode('axe');
    } else if (code === 'Digit7' && this.playMode === 'FOREST_EXPLORE') {
      this.selectExploreToolMode('pickaxe');
    }
  }

  public handleKeyUp(code: string) {
    this.keys.delete(code);
  }

  public handlePointerMove(screenX: number, screenY: number) {
    this.mouseScreenX = screenX;
    this.mouseScreenY = screenY;
  }

  public handlePointerDown(button: number) {
    if (button !== 0) return;
    soundEngine.unlock();
    if (this.gameState === 'PLAYING') {
      this.mouseDown = true;
    }
  }

  public handlePointerUp(button: number) {
    if (button === 0) {
      this.mouseDown = false;
    }
  }

  public selectWeapon(id: WeaponId) {
    const wState = this.weapons[id];
    if (!wState || !wState.unlocked) return;
    if (this.activeWeapon === id && this.exploreToolMode === 'weapon') return;
    this.activeWeapon = id;
    this.exploreToolMode = 'weapon';
    this.reloading = false;
    this.reloadElapsed = 0;
    this.fireCooldown = 0.08;
    soundEngine.playReload();
    this.emitHud();
  }

  public buyOrUpgradeWeapon(id: WeaponId, count = 1): boolean {
    const def = WEAPONS[id];
    const wState = this.weapons[id];
    if (!wState.unlocked) {
      if (this.coins < def.unlockCost) return false;
      this.coins -= def.unlockCost;
      wState.unlocked = true;
      wState.level = 1;
      wState.ammo = this.getEffectiveWeaponStats(id).magSize;
      this.activeWeapon = id;
      this.reloading = false;
      soundEngine.playUpgrade();
      this.showBanner(`Unlocked ${def.name}`, 2.2);
      this.emitHud();
      return true;
    }

    let bought = 0;
    for (let i = 0; i < count; i++) {
      if (wState.level >= MAX_WEAPON_LEVEL) break;
      const cost = getWeaponUpgradeCost(id, wState.level);
      if (this.coins < cost) break;
      this.coins -= cost;
      wState.level += 1;
      bought += 1;
    }
    if (bought === 0) return false;

    wState.ammo = this.getEffectiveWeaponStats(id).magSize;
    this.activeWeapon = id;
    this.reloading = false;
    soundEngine.playUpgrade();
    this.showBanner(`${def.name} upgraded to Lv ${wState.level}`, 2.2);
    this.emitHud();
    return true;
  }

  public buyTrainUpgrade(id: TrainUpgradeId, count = 1): boolean {
    const def = TRAIN_UPGRADES[id];
    const maxLvl = getMaxTrainUpgradeLevel(id, this.locomotiveId);
    let bought = 0;
    for (let i = 0; i < count; i++) {
      const current = this.upgrades[id];
      if (current >= maxLvl) break;
      const cost = getTrainUpgradeCost(id, current, this.locomotiveId);
      if (this.coins < cost) break;
      this.coins -= cost;
      this.upgrades[id] = current + 1;
      bought += 1;
    }
    if (bought === 0) return false;

    if (id === 'boilerArmor') {
      const oldMax = this.maxHp;
      this.maxHp = getMaxHullHp(
        this.upgrades.boilerArmor,
        this.locomotiveId,
        this.forgedBuffs.armorPlates,
        this.forgedBuffs.overclockCores
      );
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - oldMax));
    }

    soundEngine.playUpgrade();
    this.showBanner(`${def.name} Lv ${this.upgrades[id]} Installed`, 2.2);
    this.emitHud();
    return true;
  }

  public getRepairCost(): number {
    const missing = Math.max(0, this.maxHp - this.hp);
    if (missing <= 0) return 0;
    return Math.max(12, Math.ceil(missing * 0.42));
  }

  public repairTrain(): boolean {
    const cost = this.getRepairCost();
    if (cost <= 0 || this.coins < cost) return false;
    this.coins -= cost;
    this.hp = this.maxHp;
    soundEngine.playUpgrade();
    this.spawnFloatingText(this.trainX, -42, 'HULL REPAIRED', '#6BE694', 1.15);
    this.emitHud();
    return true;
  }

  public triggerSteamBlast() {
    if (this.gameState !== 'PLAYING') return;
    if (this.steamCharge < 100) return;

    this.steamCharge = 0;
    this.steamBlastTimer = 0.55;
    const boilerLvl = this.upgrades.steamBoiler;
    this.steamBlastRadius = 185 + boilerLvl * 42;
    const blastDamage = 44 + boilerLvl * 28;
    const blastPush = 540 + boilerLvl * 115;

    soundEngine.playSteamWhistleBlast();
    this.shakeMag = Math.max(this.shakeMag, 9);

    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 140 + Math.random() * 260;
      this.particles.push({
        x: this.trainX + (Math.random() - 0.5) * 70,
        y: (Math.random() - 0.5) * 32,
        vx: Math.cos(a) * spd + this.trainVx * 0.25,
        vy: Math.sin(a) * spd,
        size: 10 + Math.random() * 10,
        endSize: 32 + Math.random() * 20,
        color: '#E5EAE8',
        alpha: 0.72,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        kind: 'steam',
        rot: 0,
        vrot: 0,
      });
    }

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - this.trainX;
      const dy = z.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= this.steamBlastRadius + z.radius) {
        const ang = Math.atan2(dy, dx || 1);
        const factor = z.kind === 'boss' ? 0.35 : 1;
        z.knockVx += Math.cos(ang) * blastPush * factor;
        z.knockVy += Math.sin(ang) * blastPush * factor;
        this.damageZombie(z, blastDamage, '#E6F5F0');
      }
    }

    this.projectiles = this.projectiles.filter((p) => {
      if (!p.fromEnemy) return true;
      return Math.hypot(p.x - this.trainX, p.y) > this.steamBlastRadius;
    });

    this.emitHud();
  }

  public stepAndRender(ctx: CanvasRenderingContext2D, rawDt: number) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.gameState === 'PLAYING') {
      if (this.playMode === 'TRAIN' || this.playMode === 'OCEAN_LINE') {
        this.updateSimulation(dt);
      } else {
        this.updateExplorationSimulation(dt);
      }
    } else if (this.gameState === 'TITLE_MENU') {
      this.time += dt;
      this.trainX += 46 * dt;
      this.wheelPhase += 46 * dt * 0.05;
      this.cameraX = this.trainX + 100;
      this.updateChimneySmoke(dt);
      this.updateParticles(dt);
    }

    const shakeX =
      this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY =
      this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    if (this.playMode !== 'TRAIN' && this.playMode !== 'OCEAN_LINE') {
      const exploreZoom = 0.92;
      renderExplorationScene(ctx, {
        mode: this.playMode,
        width: this.viewportW,
        height: this.viewportH,
        zoom: exploreZoom,
        cameraX: this.exploreCamX,
        cameraY: this.exploreCamY,
        shakeX,
        shakeY,
        time: this.time,
        dayProgress: this.dayElapsed / DAY_DURATION_SECONDS,
        lightsOn: this.trainLightsOn,
        townLayout: this.townLayout,
        raidLayout: this.raidLayout,
        forestLayout: this.forestLayout,
        foundryLayout: this.foundryLayout,
        foundries: this.foundries,
        axeFound: this.tools.axeLevel > 0,
        paperCollected: Boolean(
          this.townLayout &&
            this.collectedPaperTowns.includes(this.townLayout.locationId)
        ),
        player: {
          x: this.playerX,
          y: this.playerY,
          angle: this.playerAngle,
          walkPhase: this.playerWalkPhase,
          weapon: this.activeWeapon,
          toolMode: this.exploreToolMode,
          axeLevel: this.tools.axeLevel,
          pickaxeLevel: this.tools.pickaxeLevel,
          toolSwing:
            this.toolSwingTimer > 0 ? Math.min(1, this.toolSwingTimer / 0.26) : 0,
          recoil: this.recoil,
          muzzleFlash: this.muzzleFlash,
          hitFlash: this.playerHitFlash,
          hp: this.playerHp,
          maxHp: this.playerMaxHp,
        },
        krag: {
          active: this.playMode === 'RAID_EXPLORE',
          x: this.kragX,
          y: this.kragY,
          angle: this.kragAngle,
          walkPhase: this.kragWalkPhase,
          muzzleFlash: this.kragMuzzleFlash,
        },
        crewAllies: this.crewAllies,
        medkits: this.raidMedkits,
        zombies: this.raidZombies,
        projectiles: this.raidProjectiles,
        coins: this.raidCoins,
        particles: this.raidParticles,
        decals: this.raidDecals,
        floatingTexts: this.raidFloatingTexts,
        mouseScreenX: this.mouseScreenX,
        mouseScreenY: this.mouseScreenY,
        reloading: this.reloading,
        reloadProgress: this.reloading
          ? Math.min(1, this.reloadElapsed / this.reloadTotal)
          : 0,
        showReticle:
          this.gameState === 'PLAYING' &&
          ((this.playMode === 'RAID_EXPLORE' && this.raidOutcome === 'ACTIVE') ||
            this.playMode === 'FOREST_EXPLORE'),
        nearbyPrompt: this.activeDialogue ? null : this.explorePrompt,
      });
      return;
    }

    const aimAngle = this.getAimAngle();
    const closestLoc = this.getClosestLocation();

    const landmarks =
      this.gameState === 'TITLE_MENU'
        ? []
        : LOCATION_ORDER.map((id) => {
            const loc = LOCATIONS[id];
            const deltaPx = signedRingDeltaPx(this.trainX, loc.worldX);
            const renderX = this.trainX + deltaPx;
            const inRange = Math.abs(deltaPx) <= STATION_INTERACT_RADIUS;
            const npcPresent =
              this.wavePhase === 'COOLDOWN' &&
              ((loc.npcId === 'survivor' && !this.crew.survivorAboard) ||
                (loc.npcId === 'pillager' && !this.crew.pillagerAboard) ||
                loc.npcId === 'mechanic' ||
                loc.npcId === 'ordnance' ||
                loc.npcId === 'medic' ||
                loc.npcId === 'warden' ||
                loc.npcId === 'merchant' ||
                loc.npcId === 'trainmaster');
            const warehouseStocked = isWarehouseStocked(
              id,
              this.warehouses,
              this.wave
            );
            const hasDeliverableCargo = this.activeCargo.some(
              (c) => c.destinationId === id
            );
            return {
              x: renderX,
              locationId: id,
              locationName: loc.name,
              distanceMeters: loc.distanceMeters,
              kind: loc.kind,
              npcId: loc.npcId,
              npcPresent,
              warehouseStocked,
              pillagerAboard: this.crew.pillagerAboard,
              intermissionActive: this.wavePhase === 'COOLDOWN',
              inRange,
              promptText:
                this.wavePhase === 'COOLDOWN' && inRange
                  ? this.getInteractPromptFor(loc)
                  : null,
              hopeTownDefenseLevel:
                id === 'hopetown' ? this.hopeTownDefenseLevel : undefined,
              hopeTownDailyReady:
                id === 'hopetown'
                  ? this.day > this.hopeTownLastClaimedDay
                  : undefined,
              hopeTownFoundriesBuilt:
                id === 'hopetown'
                  ? this.foundries.filter((f) => f.built).length
                  : undefined,
              hasDeliverableCargo,
            };
          });

    const rivers = RIVER_CROSSINGS.map((rv) => ({
      id: rv.id,
      name: rv.name,
      x: this.trainX + signedRingDeltaPx(this.trainX, rv.worldX),
      widthPx: rv.widthPx,
      bridgeStyle: rv.bridgeStyle,
      waterColor: rv.waterColor,
      shallowColor: rv.shallowColor,
      angleOffset: rv.angleOffset,
    }));

    const isOceanLine = this.playMode === 'OCEAN_LINE';
    const cargoCars = this.activeCargo.map((c) => ({
      id: c.id,
      goodsName: c.goodsName,
      destinationName: LOCATIONS[c.destinationId]?.name ?? 'Town',
      fromHopeTown: c.fromHopeTown,
      isCureCar: false,
    }));
    if (this.oceanQuest.cureClaimed && !this.oceanQuest.cureDelivered) {
      cargoCars.unshift({
        id: 'zombie_cure_car',
        goodsName: 'Zombie Virus Cure',
        destinationName: 'HopeTown',
        fromHopeTown: false,
        isCureCar: true,
      });
    }

    const renderState: RenderState = {
      width: this.viewportW,
      height: this.viewportH,
      zoom: CAMERA_ZOOM,
      cameraX: this.cameraX,
      cameraY: 0,
      shakeX,
      shakeY,
      groundTint: isOceanLine ? '#14537A' : closestLoc.groundTint,
      dustTint: isOceanLine ? '#104468' : closestLoc.dustTint,
      loopCircumferenceMeters: LOOP_CIRCUMFERENCE_METERS,
      landmarks: isOceanLine ? [] : landmarks,
      rivers: isOceanLine ? [] : rivers,
      lightningArcs: this.lightningArcs,
      time: this.time,
      dayProgress: this.dayElapsed / DAY_DURATION_SECONDS,
      train: {
        x: this.trainX,
        y: 0,
        vx: this.trainVx,
        maxSpeed: this.getMaxForwardSpeed(),
        wheelPhase: this.wheelPhase,
        aimAngle,
        recoil: this.recoil,
        muzzleFlash: this.muzzleFlash,
        activeWeapon: this.activeWeapon,
        locomotiveId: this.locomotiveId,
        upgrades: this.upgrades,
        cargoCars,
        hitFlash: this.hitFlash,
        portTurretAngle: this.portTurretAngle,
        starboardTurretAngle: this.starboardTurretAngle,
        flakAngle: this.flakAngle,
        nosePortAngle: this.nosePortAngle,
        noseStarboardAngle: this.noseStarboardAngle,
        siegeAngle: this.siegeAngle,
        gatlingAngle: this.gatlingAngle,
        railgunAngle: this.railgunAngle,
        portFlash: this.portFlash,
        starboardFlash: this.starboardFlash,
        flakFlash: this.flakFlash,
        nosePortFlash: this.nosePortFlash,
        noseStarboardFlash: this.noseStarboardFlash,
        siegeFlash: this.siegeFlash,
        gatlingFlash: this.gatlingFlash,
        railgunFlash: this.railgunFlash,
        rocketFlash: this.rocketFlash,
        flameActiveTimer: this.flameActiveTimer,
        steamBlastTimer: this.steamBlastTimer,
        steamBlastRadius: this.steamBlastRadius,
        shockwaveTimer: this.shockwaveTimer,
        railgunBeam: this.railgunBeam,
        lightsOn: this.trainLightsOn,
      },
      zombies: this.zombies,
      projectiles: this.projectiles,
      coins: this.coinsList,
      obstacles: isOceanLine ? [] : this.obstacles,
      particles: this.particles,
      decals: this.decals,
      floatingTexts: this.floatingTexts,
      mouseScreenX: this.mouseScreenX,
      mouseScreenY: this.mouseScreenY,
      reloading: this.reloading,
      reloadProgress: this.reloading
        ? Math.min(1, this.reloadElapsed / this.reloadTotal)
        : 0,
      showReticle: this.gameState === 'PLAYING',
      oceanMode: isOceanLine
        ? {
            totalMeters: OCEAN_TOTAL_METERS,
            builtMeters: this.oceanQuest.trackBuiltMeters,
            pixelsPerMeter: OCEAN_PIXELS_PER_METER,
            cureClaimed: this.oceanQuest.cureClaimed,
            returnLoopBuilt: this.oceanQuest.returnLoopBuilt,
            returnLoopTarget: OCEAN_RETURN_LOOP_SECTIONS,
          }
        : undefined,
    };

    renderGameScene(ctx, renderState);
  }

  private getMaxForwardSpeed(): number {
    return getLocomotiveMaxForwardPxPerSec(
      this.locomotiveId,
      this.upgrades.steamBoiler
    );
  }

  private getMaxReverseSpeed(): number {
    const fwd = this.getMaxForwardSpeed();
    return Math.round(fwd * 0.62);
  }

  private getAimAngle(): number {
    const gunnerWorldX = this.trainX - 35;
    const gunnerWorldY = 0;
    const mouseWorldX =
      (this.mouseScreenX - this.viewportW * 0.5) / CAMERA_ZOOM + this.cameraX;
    const mouseWorldY = (this.mouseScreenY - this.viewportH * 0.5) / CAMERA_ZOOM;
    return Math.atan2(mouseWorldY - gunnerWorldY, mouseWorldX - gunnerWorldX);
  }

  private updateSimulation(dt: number) {
    this.time += dt;
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    this.recoil = Math.max(0, this.recoil - dt * 8);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 16);
    this.portFlash = Math.max(0, this.portFlash - dt * 16);
    this.starboardFlash = Math.max(0, this.starboardFlash - dt * 16);
    this.nosePortFlash = Math.max(0, this.nosePortFlash - dt * 16);
    this.noseStarboardFlash = Math.max(0, this.noseStarboardFlash - dt * 16);
    this.flakFlash = Math.max(0, this.flakFlash - dt * 14);
    this.siegeFlash = Math.max(0, this.siegeFlash - dt * 12);
    this.gatlingFlash = Math.max(0, this.gatlingFlash - dt * 18);
    this.railgunFlash = Math.max(0, this.railgunFlash - dt * 10);
    this.rocketFlash = Math.max(0, this.rocketFlash - dt * 12);
    this.flameActiveTimer = Math.max(0, this.flameActiveTimer - dt);
    this.steamBlastTimer = Math.max(0, this.steamBlastTimer - dt);
    this.shockwaveTimer = Math.max(0, this.shockwaveTimer - dt);
    this.shockwaveCooldown = Math.max(0, this.shockwaveCooldown - dt);
    if (this.railgunBeam) {
      this.railgunBeam.alpha = Math.max(0, this.railgunBeam.alpha - dt * 3.8);
      if (this.railgunBeam.alpha <= 0.01) this.railgunBeam = null;
    }

    // Decay crackling tesla lightning arcs
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life -= dt;
      arc.alpha = Math.max(0, arc.life / arc.maxLife);
      if (arc.life <= 0) this.lightningArcs.splice(i, 1);
    }

    const steamRate = 9.5 + this.upgrades.steamBoiler * 2.8;
    this.steamCharge = Math.min(100, this.steamCharge + steamRate * dt);

    this.updateDayNightCycle(dt, 1);
    this.updateFoundries(dt);

    // Passive Auto-Weld Hull Regenerator Drone + Medic repair
    if (this.upgrades.repairDrone > 0 && this.hp > 0 && this.hp < this.maxHp) {
      const regenRate = 1.2 + this.upgrades.repairDrone * 1.1;
      this.hp = Math.min(this.maxHp, this.hp + regenRate * dt);
    }
    if (this.crew.medicAboard && this.hp > 0 && this.hp < this.maxHp) {
      this.medicHealTimer += dt;
      if (this.medicHealTimer >= 4.0) {
        this.medicHealTimer -= 4.0;
        this.hp = Math.min(this.maxHp, this.hp + 4);
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
      }
    }

    if (this.playMode === 'OCEAN_LINE') {
      this.updateOceanMovement(dt);
    } else {
      this.updateTrainMovement(dt);
    }
    this.updateChimneySmoke(dt);
    this.updatePlayerWeapon(dt);
    this.updateAutoTurrets(dt);
    this.updateDreadnoughtSystems(dt);
    if (this.playMode === 'OCEAN_LINE') {
      this.updateOceanSpawning(dt);
    } else {
      this.updateSpawning(dt);
      this.updateObstacles();
    }
    this.updateProjectiles(dt);
    this.updateZombies(dt);
    this.updateCoins(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.055) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateExplorationSimulation(dt: number) {
    this.time += dt;
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    this.recoil = Math.max(0, this.recoil - dt * 8);
    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 16);
    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt * 5);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    this.kragMuzzleFlash = Math.max(0, this.kragMuzzleFlash - dt * 16);
    this.toolSwingTimer = Math.max(0, this.toolSwingTimer - dt);
    this.toolSwingCooldown = Math.max(0, this.toolSwingCooldown - dt);
    this.updateDayNightCycle(dt, 0.45);
    this.updateFoundries(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
      }
    }

    // Update exploration particles & floating texts
    for (let i = this.raidParticles.length - 1; i >= 0; i--) {
      const p = this.raidParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.raidParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
    }
    for (let i = this.raidFloatingTexts.length - 1; i >= 0; i--) {
      const ft = this.raidFloatingTexts[i];
      ft.life -= dt;
      ft.y -= 30 * dt;
      if (ft.life <= 0) this.raidFloatingTexts.splice(i, 1);
    }

    const exploreZoom = 0.92;
    const mouseWorldX =
      (this.mouseScreenX - this.viewportW * 0.5) / exploreZoom + this.exploreCamX;
    const mouseWorldY =
      (this.mouseScreenY - this.viewportH * 0.5) / exploreZoom + this.exploreCamY;

    // 2D WASD/Arrow player walking
    let mx = 0;
    let my = 0;
    if (!this.activeDialogue && this.raidOutcome !== 'DEFEAT') {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    }
    const moving = mx !== 0 || my !== 0;
    if (moving) {
      const len = Math.hypot(mx, my);
      const speed = this.playMode === 'TOWN_EXPLORE' ? 245 : 235;
      this.playerX += (mx / len) * speed * dt;
      this.playerY += (my / len) * speed * dt;
      this.playerWalkPhase += dt * 11;
    }

    if (this.playMode === 'TOWN_EXPLORE' && this.townLayout) {
      if (moving) {
        this.playerAngle = Math.atan2(my, mx);
      }
      const pPos = { x: this.playerX, y: this.playerY };
      resolveCircleWorldCollision(
        pPos,
        15,
        this.townLayout.obstacles,
        66,
        this.townLayout.width - 66,
        72,
        this.townLayout.height - 40
      );
      this.playerX = pPos.x;
      this.playerY = pPos.y;

      // Smooth 2D camera clamped cleanly inside town bounds
      const halfViewW = (this.viewportW * 0.5) / exploreZoom;
      const halfViewH = (this.viewportH * 0.5) / exploreZoom;
      const clampedCamX =
        this.townLayout.width <= halfViewW * 2
          ? this.townLayout.width * 0.5
          : Math.max(
              halfViewW,
              Math.min(this.townLayout.width - halfViewW, this.playerX)
            );
      const clampedCamY =
        this.townLayout.height <= halfViewH * 2
          ? this.townLayout.height * 0.5
          : Math.max(
              halfViewH,
              Math.min(this.townLayout.height - halfViewH, this.playerY)
            );
      this.exploreCamX += (clampedCamX - this.exploreCamX) * Math.min(1, dt * 7);
      this.exploreCamY += (clampedCamY - this.exploreCamY) * Math.min(1, dt * 7);

      // Auto-collect torn paper when walking directly over it, or show prompt
      const paper = this.townLayout.paperItem;
      const paperUncollected = !this.collectedPaperTowns.includes(paper.townId);
      const paperDist = Math.hypot(this.playerX - paper.x, this.playerY - paper.y);
      if (paperUncollected && paperDist < 34) {
        this.collectTownPaper(paper.townId);
      }

      // Compute floating interaction prompt
      let prompt: string | null = null;
      if (paperUncollected && paperDist < 78) {
        prompt = '[E] Pick Up Torn Paper Scrap';
      } else {
        for (const npc of this.townLayout.npcs) {
          if (Math.hypot(this.playerX - npc.x, this.playerY - npc.y) < 90) {
            prompt = `[E] Talk to ${npc.name}`;
            break;
          }
        }
        if (!prompt) {
          const ex = this.townLayout.exitRect;
          if (
            this.playerX >= ex.x - 16 &&
            this.playerX <= ex.x + ex.w + 16 &&
            this.playerY >= ex.y - 16 &&
            this.playerY <= ex.y + ex.h + 16
          ) {
            prompt = '[E] Board Your Train';
          }
        }
      }
      this.explorePrompt = prompt;
    } else if (this.playMode === 'RAID_EXPLORE' && this.raidLayout) {
      this.playerAngle = Math.atan2(
        mouseWorldY - this.playerY,
        mouseWorldX - this.playerX
      );
      const fl = this.raidLayout.floorRect;
      const pPos = { x: this.playerX, y: this.playerY };
      resolveCircleWorldCollision(
        pPos,
        15,
        this.raidLayout.obstacles,
        fl.x + 12,
        fl.x + fl.w - 12,
        fl.y + 12,
        fl.y + fl.h + 72
      );
      this.playerX = pPos.x;
      this.playerY = pPos.y;

      const halfViewW = (this.viewportW * 0.5) / exploreZoom;
      const halfViewH = (this.viewportH * 0.5) / exploreZoom;
      const clampedCamX =
        this.raidLayout.width <= halfViewW * 2
          ? this.raidLayout.width * 0.5
          : Math.max(
              halfViewW,
              Math.min(this.raidLayout.width - halfViewW, this.playerX)
            );
      const clampedCamY =
        this.raidLayout.height <= halfViewH * 2
          ? this.raidLayout.height * 0.5
          : Math.max(
              halfViewH,
              Math.min(this.raidLayout.height - halfViewH, this.playerY)
            );
      this.exploreCamX += (clampedCamX - this.exploreCamX) * Math.min(1, dt * 7);
      this.exploreCamY += (clampedCamY - this.exploreCamY) * Math.min(1, dt * 7);

      if (this.raidOutcome === 'ACTIVE') {
        this.updateRaidCombat(dt, this.raidLayout);
      }

      const ex = this.raidLayout.exitRect;
      const onGate =
        this.playerX >= ex.x - 12 &&
        this.playerX <= ex.x + ex.w + 12 &&
        this.playerY >= ex.y - 12 &&
        this.playerY <= ex.y + ex.h + 12;
      this.explorePrompt =
        this.raidOutcome === 'VICTORY'
          ? '[E] Return to Train with Loot'
          : onGate
            ? '[E] Retreat to Train'
            : null;
    } else if (this.playMode === 'FOREST_EXPLORE' && this.forestLayout) {
      this.playerAngle = Math.atan2(
        mouseWorldY - this.playerY,
        mouseWorldX - this.playerX
      );
      const forest = this.forestLayout;
      const pPos = { x: this.playerX, y: this.playerY };
      resolveCircleWorldCollision(
        pPos,
        15,
        forest.obstacles,
        62,
        forest.width - 62,
        68,
        forest.height - 42
      );
      // Soft collision with intact trees/rocks so player walks around them smoothly
      for (const n of forest.nodes) {
        if (n.depleted) continue;
        const dx = pPos.x - n.x;
        const dy = pPos.y - n.y;
        const minD = 15 + n.radius * 0.65;
        const d = Math.hypot(dx, dy);
        if (d > 0.001 && d < minD) {
          pPos.x = n.x + (dx / d) * minD;
          pPos.y = n.y + (dy / d) * minD;
        }
      }
      this.playerX = pPos.x;
      this.playerY = pPos.y;

      const halfViewW = (this.viewportW * 0.5) / exploreZoom;
      const halfViewH = (this.viewportH * 0.5) / exploreZoom;
      const clampedCamX =
        forest.width <= halfViewW * 2
          ? forest.width * 0.5
          : Math.max(halfViewW, Math.min(forest.width - halfViewW, this.playerX));
      const clampedCamY =
        forest.height <= halfViewH * 2
          ? forest.height * 0.5
          : Math.max(halfViewH, Math.min(forest.height - halfViewH, this.playerY));
      this.exploreCamX += (clampedCamX - this.exploreCamX) * Math.min(1, dt * 7);
      this.exploreCamY += (clampedCamY - this.exploreCamY) * Math.min(1, dt * 7);

      this.updateForestExpedition(dt, forest);
    } else if (this.playMode === 'HOPETOWN_FOUNDRY' && this.foundryLayout) {
      if (moving) {
        this.playerAngle = Math.atan2(my, mx);
      }
      const fy = this.foundryLayout;
      const pPos = { x: this.playerX, y: this.playerY };
      resolveCircleWorldCollision(
        pPos,
        15,
        fy.obstacles,
        74,
        fy.width - 74,
        82,
        fy.height - 42
      );
      this.playerX = pPos.x;
      this.playerY = pPos.y;

      const halfViewW = (this.viewportW * 0.5) / exploreZoom;
      const halfViewH = (this.viewportH * 0.5) / exploreZoom;
      const clampedCamX =
        fy.width <= halfViewW * 2
          ? fy.width * 0.5
          : Math.max(halfViewW, Math.min(fy.width - halfViewW, this.playerX));
      const clampedCamY =
        fy.height <= halfViewH * 2
          ? fy.height * 0.5
          : Math.max(halfViewH, Math.min(fy.height - halfViewH, this.playerY));
      this.exploreCamX += (clampedCamX - this.exploreCamX) * Math.min(1, dt * 7);
      this.exploreCamY += (clampedCamY - this.exploreCamY) * Math.min(1, dt * 7);

      // Context prompt in HopeTown Back Foundry Yard
      let prompt: string | null = null;
      for (const pad of fy.pads) {
        if (Math.hypot(this.playerX - pad.x, this.playerY - pad.y) <= 105) {
          const unit = this.foundries[pad.padIndex];
          prompt = unit?.readyOutput
            ? `[E] Collect Melted Ingots (Foundry #${pad.padIndex + 1})`
            : unit && unit.built
              ? `[E] Manage Foundry #${pad.padIndex + 1} (T${unit.tier})`
              : `[E] Build Foundry on ${pad.label}`;
          break;
        }
      }
      if (!prompt && Math.hypot(this.playerX - fy.anvilSpot.x, this.playerY - fy.anvilSpot.y) <= 96) {
        prompt = '[E] Open Molding Anvil & Tool Forge';
      }
      if (!prompt) {
        for (const npc of fy.npcs) {
          if (Math.hypot(this.playerX - npc.x, this.playerY - npc.y) <= 94) {
            prompt = `[E] Talk to ${npc.name}`;
            break;
          }
        }
      }
      if (!prompt) {
        const ex = fy.exitRect;
        if (
          this.playerX >= ex.x - 16 &&
          this.playerX <= ex.x + ex.w + 16 &&
          this.playerY >= ex.y - 16 &&
          this.playerY <= ex.y + ex.h + 16
        ) {
          prompt = '[E] Board Your Train';
        }
      }
      this.explorePrompt = prompt;
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.055) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateForestExpedition(dt: number, forest: ForestLayout) {
    // 1. Auto-pickup Woodsman's Axe if stepping right onto the central stump
    const stumpDist = Math.hypot(
      this.playerX - forest.axeStump.x,
      this.playerY - forest.axeStump.y
    );
    if (this.tools.axeLevel === 0 && stumpDist <= 42) {
      this.claimForestAxe();
    }

    // 2. Resource node hitFlash decay & regrowth timers
    for (const n of forest.nodes) {
      n.hitFlash = Math.max(0, n.hitFlash - dt * 5);
      if (n.depleted) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.depleted = false;
          n.hp = n.maxHp;
        }
      }
    }

    // 3. Player weapon reload OR weapon fire / axe-pickaxe swing on Left-Click
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloading) {
      this.reloadElapsed += dt;
      if (this.reloadElapsed >= this.reloadTotal) {
        const wState = this.weapons[this.activeWeapon];
        wState.ammo = this.getEffectiveWeaponStats(this.activeWeapon).magSize;
        this.reloading = false;
        this.reloadElapsed = 0;
        soundEngine.playReload();
        this.emitHud();
      }
    } else if (this.mouseDown) {
      if (this.exploreToolMode === 'weapon') {
        if (this.fireCooldown <= 0) this.fireRaidPlayerWeapon();
      } else if (this.toolSwingCooldown <= 0) {
        this.swingForestTool();
      }
    }

    // 4. Spawn forest zombies steadily from woodland edges
    this.forestSpawnTimer -= dt;
    if (this.forestSpawnTimer <= 0 && this.raidZombies.length < 9) {
      this.forestSpawnTimer = 2.0 + Math.random() * 1.1;
      const pt =
        forest.spawnEdges[Math.floor(Math.random() * forest.spawnEdges.length)];
      const r = Math.random();
      const kind: ZombieKind =
        r < 0.12 ? 'brute' : r < 0.25 ? 'spitter' : r < 0.55 ? 'runner' : 'shambler';
      const waveScale = 1 + Math.max(0, this.wave - 1) * 0.1;
      const radius = kind === 'brute' ? 21 : kind === 'spitter' ? 15 : kind === 'runner' ? 12 : 14;
      const hp = Math.round(
        (kind === 'brute' ? 140 : kind === 'spitter' ? 46 : kind === 'runner' ? 30 : 42) *
          waveScale
      );
      const speed = kind === 'runner' ? 124 : kind === 'brute' ? 56 : 78;
      this.raidZombies.push({
        id: this.nextEntityId++,
        kind,
        x: pt.x + (Math.random() - 0.5) * 30,
        y: pt.y + (Math.random() - 0.5) * 30,
        radius,
        angle: Math.atan2(this.playerY - pt.y, this.playerX - pt.x),
        hp,
        maxHp: hp,
        walkPhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        attackSwing: 0,
        vx: 0,
        vy: 0,
        speed,
        damage: kind === 'brute' ? 16 : 9,
        coinValue: kind === 'brute' ? 15 : 5,
        attackCooldown: 0.45,
        spitCooldown: 2.0,
        knockVx: 0,
        knockVy: 0,
      });
    }

    // 5. Update EVERY Recruited Invincible Train Crew Ally!
    this.updateForestCrewAllies(dt, forest);

    // 6. Update forest projectiles
    for (let i = this.raidProjectiles.length - 1; i >= 0; i--) {
      const p = this.raidProjectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      const out =
        p.x < 44 || p.x > forest.width - 44 || p.y < 44 || p.y > forest.height - 44;
      const hitCover = pointHitsBulletObstacle(p.x, p.y, forest.obstacles);
      if (p.life <= 0 || out || hitCover) {
        if (p.isExplosive && !p.fromEnemy) {
          this.detonateRaidExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
        }
        this.raidProjectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        // Enemy projectiles only hurt the player (crew allies are invincible!)
        if (Math.hypot(p.x - this.playerX, p.y - this.playerY) <= 18 + p.radius) {
          this.damagePlayerInForest(p.damage);
          this.raidProjectiles.splice(i, 1);
        }
        continue;
      }

      let consumed = false;
      for (let zi = this.raidZombies.length - 1; zi >= 0; zi--) {
        const z = this.raidZombies[zi];
        if (p.hitIds.has(z.id)) continue;
        if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + p.radius + 3) {
          p.hitIds.add(z.id);
          if (p.isExplosive) {
            this.detonateRaidExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
            consumed = true;
            break;
          } else {
            const ang = Math.atan2(p.vy, p.vx);
            z.knockVx += Math.cos(ang) * p.knockback * (z.kind === 'brute' ? 0.4 : 1);
            z.knockVy += Math.sin(ang) * p.knockback * (z.kind === 'brute' ? 0.4 : 1);
            this.damageRaidZombie(z, p.damage, p.color);
            if (z.hp <= 0) this.forestKills += 1;
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              consumed = true;
              break;
            }
          }
        }
      }
      if (consumed) this.raidProjectiles.splice(i, 1);
    }

    // 7. Update forest zombies
    for (let i = this.raidZombies.length - 1; i >= 0; i--) {
      const z = this.raidZombies[i];
      z.hitFlash = Math.max(0, z.hitFlash - dt * 6);
      z.attackSwing = Math.max(0, z.attackSwing - dt * 4);
      z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      z.spitCooldown = Math.max(0, z.spitCooldown - dt);

      const distPlayer = Math.hypot(this.playerX - z.x, this.playerY - z.y);
      let targetX = this.playerX;
      let targetY = this.playerY;
      let chasingAlly: CrewAllyEntity | null = null;
      for (const ally of this.crewAllies) {
        const dA = Math.hypot(ally.x - z.x, ally.y - z.y);
        if (dA < 135 && dA < distPlayer * 0.85) {
          targetX = ally.x;
          targetY = ally.y;
          chasingAlly = ally;
        }
      }

      const dx = targetX - z.x;
      const dy = targetY - z.y;
      const dist = Math.hypot(dx, dy) || 1;
      z.angle = Math.atan2(dy, dx);

      if (z.kind === 'spitter' && !chasingAlly && distPlayer < 330 && distPlayer > 140) {
        z.vx *= 0.85;
        z.vy *= 0.85;
        if (z.spitCooldown <= 0) {
          z.spitCooldown = 2.8;
          const a = Math.atan2(this.playerY - z.y, this.playerX - z.x);
          this.raidProjectiles.push({
            x: z.x + Math.cos(a) * z.radius,
            y: z.y + Math.sin(a) * z.radius,
            vx: Math.cos(a) * 300,
            vy: Math.sin(a) * 300,
            fromEnemy: true,
            color: '#A8F244',
            radius: 5.5,
            isExplosive: false,
            isPiercing: false,
            isFlak: false,
            life: 1.4,
            damage: z.damage,
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 0,
            knockback: 0,
          });
        }
      } else {
        z.vx = (dx / dist) * z.speed;
        z.vy = (dy / dist) * z.speed;
        z.walkPhase += dt * (z.kind === 'runner' ? 13 : 8);
      }

      z.x += (z.vx + z.knockVx) * dt;
      z.y += (z.vy + z.knockVy) * dt;
      z.knockVx *= Math.pow(0.06, dt);
      z.knockVy *= Math.pow(0.06, dt);

      resolveCircleWorldCollision(
        z,
        z.radius,
        forest.obstacles,
        50,
        forest.width - 50,
        50,
        forest.height - 96
      );

      if (distPlayer <= z.radius + 17 && z.attackCooldown <= 0) {
        z.attackCooldown = 0.95;
        z.attackSwing = 1;
        this.damagePlayerInForest(z.damage);
      } else if (chasingAlly) {
        const dA = Math.hypot(chasingAlly.x - z.x, chasingAlly.y - z.y);
        if (dA <= z.radius + 18 && z.attackCooldown <= 0) {
          // Invincible crew shrugs off zombie swipes and pushes them back!
          z.attackCooldown = 1.0;
          z.attackSwing = 1;
          z.knockVx -= (dx / dist) * 155;
          z.knockVy -= (dy / dist) * 155;
        }
      }
    }

    // 8. Pick up dropped Medkits & Coins
    for (let i = this.raidMedkits.length - 1; i >= 0; i--) {
      const mk = this.raidMedkits[i];
      if (
        this.playerHp < this.playerMaxHp &&
        Math.hypot(this.playerX - mk.x, this.playerY - mk.y) < 34
      ) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 35);
        this.raidMedkits.splice(i, 1);
        soundEngine.playUpgrade();
        this.raidFloatingTexts.push({
          x: this.playerX,
          y: this.playerY - 28,
          text: '+35 HP MEDKIT',
          color: '#6BE694',
          life: 1.1,
          maxLife: 1.1,
          scale: 1.05,
        });
      }
    }
    for (let i = this.raidCoins.length - 1; i >= 0; i--) {
      const c = this.raidCoins[i];
      const d = Math.hypot(this.playerX - c.x, this.playerY - c.y);
      if (d < 165) {
        c.x += ((this.playerX - c.x) / (d || 1)) * 290 * dt;
        c.y += ((this.playerY - c.y) / (d || 1)) * 290 * dt;
      }
      if (d < 24) {
        this.coins += c.value;
        this.score += c.value * 5;
        soundEngine.playCoinPickup();
        this.raidCoins.splice(i, 1);
      }
    }

    // 9. Context Prompt for Millbrook Forest
    let prompt: string | null = null;
    if (this.tools.axeLevel === 0 && stumpDist <= 84) {
      prompt = "[E] Claim Woodsman's Axe";
    } else {
      const ex = forest.exitRect;
      if (
        this.playerX >= ex.x - 16 &&
        this.playerX <= ex.x + ex.w + 16 &&
        this.playerY >= ex.y - 16 &&
        this.playerY <= ex.y + ex.h + 16
      ) {
        prompt = '[E] Return to Train with Resources';
      } else {
        let closestNode: ForestResourceNode | null = null;
        let closestD = 88;
        for (const n of forest.nodes) {
          if (n.depleted) continue;
          const d = Math.hypot(n.x - this.playerX, n.y - this.playerY) - n.radius;
          if (d < closestD) {
            closestD = d;
            closestNode = n;
          }
        }
        if (closestNode) {
          if (closestNode.kind === 'pine' || closestNode.kind === 'oak') {
            prompt =
              this.tools.axeLevel > 0
                ? '[E] Chop Tree for Wood'
                : "Find Woodsman's Axe in Clearing";
          } else {
            const label =
              closestNode.kind === 'gold_vein'
                ? 'Gold Ore Vein'
                : closestNode.kind === 'iron_vein'
                  ? 'Iron Ore Vein'
                  : 'Stone Boulder';
            const reqPick = closestNode.kind === 'gold_vein' ? 3 : 1;
            prompt =
              this.tools.pickaxeLevel >= reqPick
                ? `[E] Mine ${label}`
                : `Need Lv ${reqPick} Pickaxe (${label})`;
          }
        }
      }
    }
    this.explorePrompt = prompt;
  }

  private updateForestCrewAllies(dt: number, forest: ForestLayout) {
    const count = Math.max(1, this.crewAllies.length);
    for (const ally of this.crewAllies) {
      ally.muzzleFlash = Math.max(0, ally.muzzleFlash - dt * 16);
      ally.healPulseTimer = Math.max(0, ally.healPulseTimer - dt);
      ally.fireCooldown = Math.max(0, ally.fireCooldown - dt);

      // Dr. Lind heals player periodically during forest combat!
      if (ally.id === 'medic') {
        ally.healCooldown -= dt;
        if (ally.healCooldown <= 0 && this.playerHp < this.playerMaxHp) {
          ally.healCooldown = 5.5;
          ally.healPulseTimer = 0.8;
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 12);
          this.raidFloatingTexts.push({
            x: this.playerX,
            y: this.playerY - 32,
            text: '+12 HP (DR. LIND)',
            color: '#82F0B0',
            life: 1.1,
            maxLife: 1.1,
            scale: 1.0,
          });
        }
      }

      // Desired guard formation point circling the player
      const formAngle = (ally.slotIndex / count) * Math.PI * 2 + this.time * 0.22;
      const desiredX = this.playerX + Math.cos(formAngle) * 102;
      const desiredY = this.playerY + Math.sin(formAngle) * 102;

      // Nearest zombie threatening the team
      let target: ZombieEntity | null = null;
      let bestScore = Infinity;
      for (const z of this.raidZombies) {
        const dAlly = Math.hypot(z.x - ally.x, z.y - ally.y);
        const dPlayer = Math.hypot(z.x - this.playerX, z.y - this.playerY);
        const score = dAlly * 0.5 + dPlayer * 0.5;
        if (dAlly <= 540 && score < bestScore) {
          bestScore = score;
          target = z;
        }
      }

      const toFormX = desiredX - ally.x;
      const toFormY = desiredY - ally.y;
      const dForm = Math.hypot(toFormX, toFormY) || 1;
      let moveX = 0;
      let moveY = 0;
      if (dForm > 40) {
        moveX = toFormX / dForm;
        moveY = toFormY / dForm;
      }

      if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
        const spd = 215;
        ally.x += moveX * spd * dt;
        ally.y += moveY * spd * dt;
        ally.walkPhase += dt * 10;
      }

      resolveCircleWorldCollision(
        ally,
        15,
        forest.obstacles,
        58,
        forest.width - 58,
        64,
        forest.height - 96
      );

      if (target) {
        const aim = Math.atan2(target.y - ally.y, target.x - ally.x);
        ally.angle = lerpAngle(ally.angle, aim, dt * 12);
        if (ally.fireCooldown <= 0 && Math.abs(angleDiff(ally.angle, aim)) < 0.35) {
          ally.muzzleFlash = 1;
          const sx = ally.x + Math.cos(ally.angle) * 22;
          const sy = ally.y + Math.sin(ally.angle) * 22;
          if (ally.weaponKind === 'scatter') {
            ally.fireCooldown = 0.85;
            for (let p = 0; p < 4; p++) {
              const a = ally.angle + (Math.random() - 0.5) * 0.22;
              this.raidProjectiles.push({
                x: sx,
                y: sy,
                vx: Math.cos(a) * 820,
                vy: Math.sin(a) * 820,
                fromEnemy: false,
                color: '#F5BE49',
                radius: 2.8,
                isExplosive: false,
                isPiercing: false,
                isFlak: false,
                life: 0.55,
                damage: 24,
                pierceLeft: 1,
                hitIds: new Set<number>(),
                explosiveRadius: 0,
                knockback: 145,
              });
            }
          } else if (ally.weaponKind === 'heavy') {
            ally.fireCooldown = 0.24;
            const a = ally.angle + (Math.random() - 0.5) * 0.08;
            this.raidProjectiles.push({
              x: sx,
              y: sy,
              vx: Math.cos(a) * 960,
              vy: Math.sin(a) * 960,
              fromEnemy: false,
              color: '#FF9E40',
              radius: 3.1,
              isExplosive: false,
              isPiercing: true,
              isFlak: false,
              life: 0.72,
              damage: 28,
              pierceLeft: 2,
              hitIds: new Set<number>(),
              explosiveRadius: 0,
              knockback: 90,
            });
          } else {
            ally.fireCooldown = ally.weaponKind === 'carbine' ? 0.42 : 0.62;
            const a = ally.angle + (Math.random() - 0.5) * 0.06;
            this.raidProjectiles.push({
              x: sx,
              y: sy,
              vx: Math.cos(a) * 900,
              vy: Math.sin(a) * 900,
              fromEnemy: false,
              color: ally.id === 'medic' ? '#82F0B0' : '#9BE5FF',
              radius: 2.8,
              isExplosive: false,
              isPiercing: false,
              isFlak: false,
              life: 0.7,
              damage: ally.weaponKind === 'carbine' ? 32 : 20,
              pierceLeft: 1,
              hitIds: new Set<number>(),
              explosiveRadius: 0,
              knockback: 85,
            });
          }
          soundEngine.playTurretShot(false);
        }
      } else if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
        ally.angle = lerpAngle(ally.angle, Math.atan2(moveY, moveX), dt * 8);
      }
    }
  }

  private damagePlayerInForest(amount: number) {
    if (this.playerInvuln > 0) return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.playerHitFlash = 1;
    this.playerInvuln = 0.5;
    this.shakeMag = Math.max(this.shakeMag, 5);
    soundEngine.playHullHit();
    if (this.playerHp <= 0) {
      this.playerHp = this.playerMaxHp;
      this.exitExploration();
      this.showBanner(
        'Your invincible crew pulled you safely back to the train! All harvested resources were kept.',
        4.6
      );
    }
  }

  private updateRaidCombat(dt: number, raid: RaidLayout) {
    // 1. Player weapon reload & fire in raid arena
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloading) {
      this.reloadElapsed += dt;
      if (this.reloadElapsed >= this.reloadTotal) {
        const wState = this.weapons[this.activeWeapon];
        wState.ammo = getWeaponStats(
          this.activeWeapon,
          wState.level,
          this.crew.ordnanceAboard
        ).magSize;
        this.reloading = false;
        this.reloadElapsed = 0;
        soundEngine.playReload();
        this.emitHud();
      }
    } else if (this.mouseDown && this.fireCooldown <= 0) {
      this.fireRaidPlayerWeapon();
    }

    // 2. Spawn raid zombies up to RAID_TARGET_ZOMBIES (30)
    const maxConcurrent = 10;
    if (this.raidSpawned < RAID_TARGET_ZOMBIES) {
      this.raidSpawnTimer -= dt;
      if (this.raidSpawnTimer <= 0 && this.raidZombies.length < maxConcurrent) {
        this.raidSpawnTimer = 0.72 + Math.random() * 0.48;
        this.spawnRaidZombie(raid);
        this.raidSpawned += 1;
      }
    }

    // 3. Krag Autonomous Invincible AI Bot Fighter (never takes damage!)
    this.updateKragBot(dt, raid);

    // 4. Update raid projectiles (hit walls, zombies, or player)
    const fl = raid.floorRect;
    for (let i = this.raidProjectiles.length - 1; i >= 0; i--) {
      const p = this.raidProjectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      const outOfBounds =
        p.x < fl.x ||
        p.x > fl.x + fl.w ||
        p.y < fl.y ||
        p.y > fl.y + fl.h + 80;
      const hitCover = pointHitsBulletObstacle(p.x, p.y, raid.obstacles);

      if (p.life <= 0 || outOfBounds || hitCover) {
        if (p.isExplosive && !p.fromEnemy) {
          this.detonateRaidExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
        }
        this.raidProjectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        // Enemy acid spit hurts ONLY the player (Krag is invincible!)
        if (Math.hypot(p.x - this.playerX, p.y - this.playerY) <= 18 + p.radius) {
          this.damagePlayerInRaid(p.damage);
          this.raidProjectiles.splice(i, 1);
        }
        continue;
      }

      let consumed = false;
      for (let zi = this.raidZombies.length - 1; zi >= 0; zi--) {
        const z = this.raidZombies[zi];
        if (p.hitIds.has(z.id)) continue;
        const hitR = z.radius + p.radius + 3;
        if (Math.hypot(p.x - z.x, p.y - z.y) <= hitR) {
          p.hitIds.add(z.id);
          if (p.isExplosive) {
            this.detonateRaidExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
            consumed = true;
            break;
          } else {
            const ang = Math.atan2(p.vy, p.vx);
            z.knockVx += Math.cos(ang) * p.knockback * (z.kind === 'brute' ? 0.4 : 1);
            z.knockVy += Math.sin(ang) * p.knockback * (z.kind === 'brute' ? 0.4 : 1);
            this.damageRaidZombie(z, p.damage, p.color);
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              consumed = true;
              break;
            }
          }
        }
      }
      if (consumed) {
        this.raidProjectiles.splice(i, 1);
      }
    }

    // 5. Update raid zombies (chase player / occasionally lunge near Krag harmlessly)
    for (let i = this.raidZombies.length - 1; i >= 0; i--) {
      const z = this.raidZombies[i];
      z.hitFlash = Math.max(0, z.hitFlash - dt * 6);
      z.attackSwing = Math.max(0, z.attackSwing - dt * 4);
      z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      z.spitCooldown = Math.max(0, z.spitCooldown - dt);

      const distPlayer = Math.hypot(this.playerX - z.x, this.playerY - z.y);
      const distKrag = Math.hypot(this.kragX - z.x, this.kragY - z.y);
      // 70% focus on player so player must protect themselves; Krag draws aggro when very close
      const chaseKrag = distKrag < 110 && distKrag < distPlayer * 0.7;
      const tx = chaseKrag ? this.kragX : this.playerX;
      const ty = chaseKrag ? this.kragY : this.playerY;
      const dx = tx - z.x;
      const dy = ty - z.y;
      const dist = Math.hypot(dx, dy) || 1;
      z.angle = Math.atan2(dy, dx);

      if (z.kind === 'spitter' && !chaseKrag && distPlayer < 320 && distPlayer > 140) {
        z.vx *= 0.85;
        z.vy *= 0.85;
        if (z.spitCooldown <= 0) {
          z.spitCooldown = 2.6;
          const a = Math.atan2(this.playerY - z.y, this.playerX - z.x);
          this.raidProjectiles.push({
            x: z.x + Math.cos(a) * z.radius,
            y: z.y + Math.sin(a) * z.radius,
            vx: Math.cos(a) * 310,
            vy: Math.sin(a) * 310,
            fromEnemy: true,
            color: '#A8F244',
            radius: 5.5,
            isExplosive: false,
            isPiercing: false,
            isFlak: false,
            life: 1.4,
            damage: z.damage,
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 0,
            knockback: 0,
          });
        }
      } else {
        z.vx = (dx / dist) * z.speed;
        z.vy = (dy / dist) * z.speed;
        z.walkPhase += dt * (z.kind === 'runner' ? 13 : 8);
      }

      z.x += (z.vx + z.knockVx) * dt;
      z.y += (z.vy + z.knockVy) * dt;
      z.knockVx *= Math.pow(0.06, dt);
      z.knockVy *= Math.pow(0.06, dt);

      // Keep zombies separated slightly
      for (let j = i - 1; j >= 0 && j > i - 8; j--) {
        const o = this.raidZombies[j];
        const sx = z.x - o.x;
        const sy = z.y - o.y;
        const minD = z.radius + o.radius;
        const dSq = sx * sx + sy * sy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.35;
          z.x += (sx / d) * push;
          z.y += (sy / d) * push;
          o.x -= (sx / d) * push;
          o.y -= (sy / d) * push;
        }
      }

      resolveCircleWorldCollision(
        z,
        z.radius,
        raid.obstacles,
        fl.x + 8,
        fl.x + fl.w - 8,
        fl.y + 8,
        fl.y + fl.h - 8
      );

      // Melee hit against Player (Krag is invincible, so swipes at Krag do 0 damage)
      if (distPlayer <= z.radius + 17 && z.attackCooldown <= 0) {
        z.attackCooldown = 0.95;
        z.attackSwing = 1;
        this.damagePlayerInRaid(z.damage);
      } else if (distKrag <= z.radius + 18 && z.attackCooldown <= 0) {
        z.attackCooldown = 1.05;
        z.attackSwing = 1;
        // Krag shrugs off hits cleanly with a spark & pushback
        z.knockVx -= (dx / dist) * 140;
        z.knockVy -= (dy / dist) * 140;
      }
    }

    // 6. Pick up dropped Medkits & Coins
    for (let i = this.raidMedkits.length - 1; i >= 0; i--) {
      const mk = this.raidMedkits[i];
      if (
        this.playerHp < this.playerMaxHp &&
        Math.hypot(this.playerX - mk.x, this.playerY - mk.y) < 32
      ) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 32);
        this.raidMedkits.splice(i, 1);
        soundEngine.playUpgrade();
        this.raidFloatingTexts.push({
          x: this.playerX,
          y: this.playerY - 28,
          text: '+32 HP MEDKIT',
          color: '#6BE694',
          life: 1.1,
          maxLife: 1.1,
          scale: 1.05,
        });
      }
    }
    for (let i = this.raidCoins.length - 1; i >= 0; i--) {
      const c = this.raidCoins[i];
      const d = Math.hypot(this.playerX - c.x, this.playerY - c.y);
      if (d < 150) {
        c.x += ((this.playerX - c.x) / (d || 1)) * 280 * dt;
        c.y += ((this.playerY - c.y) / (d || 1)) * 280 * dt;
      }
      if (d < 24) {
        this.coins += c.value;
        this.score += c.value * 5;
        soundEngine.playCoinPickup();
        this.raidCoins.splice(i, 1);
      }
    }

    // 7. Victory check: 30 zombies eliminated!
    if (this.raidKills >= RAID_TARGET_ZOMBIES && this.raidOutcome === 'ACTIVE') {
      this.completeWarehouseRaidVictory(raid);
    }
  }

  private fireRaidPlayerWeapon() {
    const id = this.activeWeapon;
    const wState = this.weapons[id];
    const stats = this.getEffectiveWeaponStats(id);
    if (wState.ammo <= 0) {
      this.startReload();
      return;
    }

    wState.ammo -= 1;
    this.fireCooldown = stats.fireIntervalMs / 1000;
    this.recoil = Math.min(1.2, this.recoil + (id === 'shotgun' || id === 'launcher' ? 0.9 : 0.42));
    this.muzzleFlash = 1;

    const aim = this.playerAngle;
    const startX = this.playerX + Math.cos(aim) * 24;
    const startY = this.playerY + Math.sin(aim) * 24;

    for (let i = 0; i < stats.pellets; i++) {
      const a = aim + (Math.random() - 0.5) * stats.spreadRad;
      this.raidProjectiles.push({
        x: startX,
        y: startY,
        vx: Math.cos(a) * stats.projectileSpeed,
        vy: Math.sin(a) * stats.projectileSpeed,
        fromEnemy: false,
        color: stats.color,
        radius: id === 'launcher' ? 6 : id === 'shotgun' ? 2.6 : 3.2,
        isExplosive: stats.explosiveRadius > 0,
        isPiercing: stats.pierce > 1,
        isFlak: false,
        life: id === 'shotgun' ? 0.55 : 1.1,
        damage: stats.damage,
        pierceLeft: stats.pierce,
        hitIds: new Set<number>(),
        explosiveRadius: stats.explosiveRadius,
        knockback: stats.knockback,
      });
    }

    soundEngine.playWeaponFire(id);
    if (id === 'shotgun' || id === 'launcher' || id === 'rifle') {
      this.shakeMag = Math.max(this.shakeMag, id === 'launcher' ? 5 : 2.6);
    }
    if (wState.ammo <= 0) {
      this.startReload();
    }
  }

  private updateKragBot(dt: number, raid: RaidLayout) {
    this.kragFireCooldown = Math.max(0, this.kragFireCooldown - dt);

    // Find closest zombie to Krag (prioritizing zombies threatening the player!)
    let target: ZombieEntity | null = null;
    let bestScore = Infinity;
    for (const z of this.raidZombies) {
      const dKrag = Math.hypot(z.x - this.kragX, z.y - this.kragY);
      const dPlayer = Math.hypot(z.x - this.playerX, z.y - this.playerY);
      const score = dKrag * 0.55 + dPlayer * 0.45;
      if (dKrag <= 520 && score < bestScore) {
        bestScore = score;
        target = z;
      }
    }

    // Krag movement AI: guard player at comfortable flank distance & maneuver around cover
    const toPlayerX = this.playerX - this.kragX;
    const toPlayerY = this.playerY - this.kragY;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerY) || 1;
    let moveX = 0;
    let moveY = 0;

    if (distToPlayer > 155) {
      moveX = toPlayerX / distToPlayer;
      moveY = toPlayerY / distToPlayer;
    } else if (distToPlayer < 68) {
      moveX = -toPlayerX / distToPlayer;
      moveY = -toPlayerY / distToPlayer;
    } else if (target) {
      const toZX = target.x - this.kragX;
      const toZY = target.y - this.kragY;
      const dZ = Math.hypot(toZX, toZY) || 1;
      if (dZ > 185) {
        moveX = toZX / dZ;
        moveY = toZY / dZ;
      } else {
        // Tactical sideways strafe
        moveX = -toZY / dZ;
        moveY = toZX / dZ;
      }
    }

    const kragSpeed = 205;
    if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
      const mLen = Math.hypot(moveX, moveY) || 1;
      this.kragX += (moveX / mLen) * kragSpeed * dt;
      this.kragY += (moveY / mLen) * kragSpeed * dt;
      this.kragWalkPhase += dt * 10;
    }

    const fl = raid.floorRect;
    const kPos = { x: this.kragX, y: this.kragY };
    resolveCircleWorldCollision(
      kPos,
      16,
      raid.obstacles,
      fl.x + 14,
      fl.x + fl.w - 14,
      fl.y + 14,
      fl.y + fl.h - 14
    );
    this.kragX = kPos.x;
    this.kragY = kPos.y;

    // Krag shoots his heavy 4-pellet trench scattergun automatically!
    if (target) {
      const desired = Math.atan2(target.y - this.kragY, target.x - this.kragX);
      this.kragAngle = lerpAngle(this.kragAngle, desired, dt * 11);
      if (this.kragFireCooldown <= 0 && Math.abs(angleDiff(this.kragAngle, desired)) < 0.35) {
        this.kragFireCooldown = 0.85;
        this.kragMuzzleFlash = 1;
        const startX = this.kragX + Math.cos(this.kragAngle) * 24;
        const startY = this.kragY + Math.sin(this.kragAngle) * 24;
        for (let p = 0; p < 4; p++) {
          const a = this.kragAngle + (Math.random() - 0.5) * 0.22;
          this.raidProjectiles.push({
            x: startX,
            y: startY,
            vx: Math.cos(a) * 820,
            vy: Math.sin(a) * 820,
            fromEnemy: false,
            color: '#F5BE49',
            radius: 2.8,
            isExplosive: false,
            isPiercing: false,
            isFlak: false,
            life: 0.52,
            damage: 24,
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 0,
            knockback: 145,
          });
        }
        soundEngine.playTurretShot(false);
      }
    } else if (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05) {
      this.kragAngle = lerpAngle(this.kragAngle, Math.atan2(moveY, moveX), dt * 8);
    }
  }

  private spawnRaidZombie(raid: RaidLayout) {
    const door =
      raid.spawnDoors[Math.floor(Math.random() * raid.spawnDoors.length)];
    const r = Math.random();
    let kind: ZombieKind = 'shambler';
    if (raid.tier >= 2 && r < 0.14) kind = 'brute';
    else if (raid.tier >= 2 && r < 0.26) kind = 'spitter';
    else if (r < 0.52) kind = 'runner';

    const tierScale = 1 + (raid.tier - 1) * 0.22;
    let radius = 14;
    let hp = Math.round(42 * tierScale);
    let speed = 82 + Math.random() * 18;
    let damage = 11 + raid.tier * 2;
    let coinValue = 4;

    if (kind === 'runner') {
      radius = 12;
      hp = Math.round(30 * tierScale);
      speed = 132 + Math.random() * 20;
      damage = 9 + raid.tier * 2;
      coinValue = 5;
    } else if (kind === 'spitter') {
      radius = 15;
      hp = Math.round(46 * tierScale);
      speed = 76;
      damage = 12 + raid.tier * 2;
      coinValue = 7;
    } else if (kind === 'brute') {
      radius = 21;
      hp = Math.round(145 * tierScale);
      speed = 58;
      damage = 18 + raid.tier * 3;
      coinValue = 14;
    }

    this.raidZombies.push({
      id: this.nextEntityId++,
      kind,
      x: door.x + (Math.random() - 0.5) * 18,
      y: door.y + (Math.random() - 0.5) * 18,
      radius,
      angle: Math.atan2(this.playerY - door.y, this.playerX - door.x),
      hp,
      maxHp: hp,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      attackSwing: 0,
      vx: 0,
      vy: 0,
      speed,
      damage,
      coinValue,
      attackCooldown: 0.4,
      spitCooldown: 1.8,
      knockVx: 0,
      knockVy: 0,
    });
  }

  private damageRaidZombie(z: ZombieEntity, amount: number, hitColor: string) {
    z.hp -= amount;
    z.hitFlash = 1;
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * Math.PI * 2;
      this.raidParticles.push({
        x: z.x,
        y: z.y,
        vx: Math.cos(a) * (40 + Math.random() * 80),
        vy: Math.sin(a) * (40 + Math.random() * 80),
        size: 3.2,
        endSize: 0.8,
        color: k === 0 ? hitColor : '#5D8C46',
        alpha: 0.9,
        life: 0.25,
        maxLife: 0.25,
        kind: 'blood',
        rot: 0,
        vrot: 0,
      });
    }

    if (z.hp <= 0) {
      const idx = this.raidZombies.indexOf(z);
      if (idx !== -1) this.raidZombies.splice(idx, 1);
      this.raidKills += 1;
      this.kills += 1;
      this.score += 35;

      this.raidDecals.push({
        x: z.x,
        y: z.y,
        radius: z.radius * 0.9,
        kind: 'ichor',
        alpha: 0.55,
        seed: Math.random(),
      });
      if (this.raidDecals.length > 48) this.raidDecals.shift();

      this.raidCoins.push({
        x: z.x,
        y: z.y,
        value: z.coinValue,
        bobPhase: Math.random() * Math.PI * 2,
        age: 0,
      });

      // 18% chance to drop a personal Medkit during raid combat
      if (Math.random() < 0.18 && this.raidMedkits.length < 4) {
        this.raidMedkits.push({
          id: this.nextEntityId++,
          x: z.x + (Math.random() - 0.5) * 16,
          y: z.y + (Math.random() - 0.5) * 16,
          bob: Math.random() * Math.PI * 2,
        });
      }
      if (z.kind === 'brute') {
        soundEngine.playRamCrush();
      }
    }
  }

  private detonateRaidExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    knockback: number
  ) {
    soundEngine.playExplosion();
    this.shakeMag = Math.max(this.shakeMag, 7);
    this.raidParticles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 12,
      endSize: radius,
      color: '#FF9A3C',
      alpha: 0.9,
      life: 0.32,
      maxLife: 0.32,
      kind: 'ring',
      rot: 0,
      vrot: 0,
    });
    for (let zi = this.raidZombies.length - 1; zi >= 0; zi--) {
      const z = this.raidZombies[zi];
      const d = Math.hypot(z.x - x, z.y - y);
      if (d <= radius + z.radius) {
        const ang = Math.atan2(z.y - y, z.x - x);
        z.knockVx += Math.cos(ang) * knockback;
        z.knockVy += Math.sin(ang) * knockback;
        this.damageRaidZombie(z, damage, '#FF9A3C');
      }
    }
  }

  private damagePlayerInRaid(amount: number) {
    if (this.playerInvuln > 0 || this.raidOutcome !== 'ACTIVE') return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.playerHitFlash = 1;
    this.playerInvuln = 0.45;
    this.shakeMag = Math.max(this.shakeMag, 6);
    soundEngine.playHullHit();

    if (this.playerHp <= 0) {
      this.raidOutcome = 'DEFEAT';
      this.mouseDown = false;
      this.showBanner(
        'You were overwhelmed! Krag cleared an escape route back to your train.',
        4.5
      );
      this.emitHud();
    }
  }

  private completeWarehouseRaidVictory(raid: RaidLayout) {
    const loc = LOCATIONS[raid.locationId];
    const minLoot = loc.warehouseLootMin ?? 220;
    const maxLoot = loc.warehouseLootMax ?? 290;
    const waveScaleBonus = Math.max(0, this.wave - 1) * 24;
    const haul =
      Math.round(minLoot + Math.random() * (maxLoot - minLoot)) +
      waveScaleBonus +
      60;

    this.raidOutcome = 'VICTORY';
    this.raidCoinsReward = haul;
    this.raidZombies = [];
    this.raidProjectiles = [];
    this.coins += haul;
    this.score += haul * 5;
    this.saveHighScore();

    const status = this.warehouses[loc.id];
    status.raidedAtWave = this.wave;
    status.raidsCompleted += 1;

    for (const id of WEAPON_ORDER) {
      if (this.weapons[id].unlocked) {
        this.weapons[id].ammo = getWeaponStats(
          id,
          this.weapons[id].level,
          this.crew.ordnanceAboard
        ).magSize;
      }
    }
    this.reloading = false;

    this.lastRaidSummary = {
      locationName: loc.name,
      coins: haul,
      ammoRefilled: true,
    };

    soundEngine.playUpgrade();
    soundEngine.playCoinPickup();
    this.showBanner(
      `RAID VICTORY! Cleared ${RAID_TARGET_ZOMBIES} Zombies with Krag — Stashed +${haul} Coins!`,
      5.2
    );
    this.autosave(`Autosave · Raided ${loc.name}`);
    this.emitHud();
  }

  private updateTrainMovement(dt: number) {
    const forward =
      this.keys.has('KeyD') ||
      this.keys.has('ArrowRight') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp');
    const reverse =
      this.keys.has('KeyA') ||
      this.keys.has('ArrowLeft') ||
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown');

    const maxFwd = this.getMaxForwardSpeed();
    const maxRev = this.getMaxReverseSpeed();
    const expressBoost =
      this.locomotiveId === 'black_v'
        ? 2.4
        : this.locomotiveId === 'caledonian_812'
          ? 1.85
          : 1;
    const accel = (340 + this.upgrades.steamBoiler * 72) * expressBoost;
    const brakeForce = (490 + this.upgrades.steamBoiler * 60) * expressBoost;

    if (forward && !reverse) {
      this.trainVx = Math.min(maxFwd, this.trainVx + accel * dt);
    } else if (reverse && !forward) {
      if (this.trainVx > 12) {
        this.trainVx = Math.max(0, this.trainVx - brakeForce * dt);
      } else {
        this.trainVx = Math.max(-maxRev, this.trainVx - accel * 0.85 * dt);
      }
    } else {
      const drag = 86;
      if (Math.abs(this.trainVx) < drag * dt) {
        this.trainVx = 0;
      } else {
        this.trainVx -= Math.sign(this.trainVx) * drag * dt;
      }
    }

    this.throttle =
      this.trainVx >= 0 ? this.trainVx / maxFwd : this.trainVx / maxRev;

    const stepX = this.trainVx * dt;
    this.trainX += stepX;
    this.totalDistancePx += Math.abs(stepX);

    for (const id of LOCATION_ORDER) {
      const loc = LOCATIONS[id];
      const ringDist = Math.abs(signedRingDeltaPx(this.trainX, loc.worldX));
      if (!this.discoveredLocations.includes(id) && ringDist <= 620) {
        this.discoveredLocations.push(id);
        this.showBanner(`Discovered ${loc.name} (${loc.distanceMeters} m)`, 2.6);
      }
      if (
        this.waypointLocationId === id &&
        ringDist <= STATION_INTERACT_RADIUS
      ) {
        this.waypointLocationId = null;
      }
    }

    const deltaDist = Math.abs(stepX);
    this.wheelPhase += stepX * 0.055;
    if (Math.abs(this.trainVx) > 22) {
      this.chugAccum += deltaDist;
      if (this.chugAccum >= 68) {
        this.chugAccum -= 68;
        soundEngine.playChug(Math.min(1, Math.abs(this.trainVx) / maxFwd));
      }
    }

    // Frame locomotive + coupled cars nicely inside the larger tactical view
    const carTailOffset = Math.min(110, this.activeCargo.length * 26);
    const leadOffset = Math.max(
      -120,
      Math.min(240, 125 - carTailOffset + (this.trainVx / maxFwd) * 105)
    );
    const targetCamX = this.trainX + leadOffset;
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 4.5);
  }

  private updateOceanMovement(dt: number) {
    const forward =
      this.keys.has('KeyD') ||
      this.keys.has('ArrowRight') ||
      this.keys.has('KeyW') ||
      this.keys.has('ArrowUp');
    const reverse =
      this.keys.has('KeyA') ||
      this.keys.has('ArrowLeft') ||
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown');

    // Open-ocean express cruise multiplier so covering 30,000 m feels brisk and thrilling
    const oceanSpeedMult = 1.85;
    const maxFwd = this.getMaxForwardSpeed() * oceanSpeedMult;
    const maxRev = this.getMaxReverseSpeed() * oceanSpeedMult;
    const oceanExpressBoost =
      this.locomotiveId === 'black_v'
        ? 1.85
        : this.locomotiveId === 'caledonian_812'
          ? 1.5
          : 1;
    const accel = (620 + this.upgrades.steamBoiler * 115) * oceanExpressBoost;
    const brakeForce = 920 + this.upgrades.steamBoiler * 110;

    if (forward && !reverse) {
      this.trainVx = Math.min(maxFwd, this.trainVx + accel * dt);
    } else if (reverse && !forward) {
      if (this.trainVx > 16) {
        this.trainVx = Math.max(0, this.trainVx - brakeForce * dt);
      } else {
        this.trainVx = Math.max(-maxRev, this.trainVx - accel * 0.9 * dt);
      }
    } else {
      const drag = 135;
      if (Math.abs(this.trainVx) < drag * dt) {
        this.trainVx = 0;
      } else {
        this.trainVx -= Math.sign(this.trainVx) * drag * dt;
      }
    }

    this.throttle =
      this.trainVx >= 0 ? this.trainVx / maxFwd : this.trainVx / maxRev;

    const minX = 110;
    const builtPx = this.oceanQuest.trackBuiltMeters * OCEAN_PIXELS_PER_METER;
    const maxX =
      this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS
        ? OCEAN_TOTAL_METERS * OCEAN_PIXELS_PER_METER + 125
        : Math.max(minX, builtPx - 58);

    const prevX = this.trainX;
    this.trainX = Math.max(minX, Math.min(maxX, this.trainX + this.trainVx * dt));
    if ((this.trainX <= minX && this.trainVx < 0) || (this.trainX >= maxX && this.trainVx > 0)) {
      this.trainVx = 0;
    }

    const stepX = this.trainX - prevX;
    this.totalDistancePx += Math.abs(stepX);
    this.wheelPhase += stepX * 0.045;
    if (Math.abs(this.trainVx) > 30) {
      this.chugAccum += Math.abs(stepX);
      if (this.chugAccum >= 84) {
        this.chugAccum -= 84;
        soundEngine.playChug(Math.min(1, Math.abs(this.trainVx) / maxFwd));
      }
    }

    const leadOffset = Math.max(
      -90,
      Math.min(250, 120 + (this.trainVx / maxFwd) * 115)
    );
    const targetCamX = this.trainX + leadOffset;
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 5.2);

    // Update live contextual prompt for HUD
    const trainMeters = Math.max(0, this.trainX / OCEAN_PIXELS_PER_METER);
    if (
      this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS &&
      trainMeters >= OCEAN_TOTAL_METERS - 950
    ) {
      if (!this.oceanQuest.cureClaimed) {
        this.oceanPrompt = 'Press E · Claim Zombie Virus Cure at Horizon Bio-Sanctuary';
      } else if (this.oceanQuest.returnLoopBuilt < OCEAN_RETURN_LOOP_SECTIONS) {
        this.oceanPrompt = `Press E · Build Return Loop Section (${this.oceanQuest.returnLoopBuilt}/${OCEAN_RETURN_LOOP_SECTIONS})`;
      } else {
        this.oceanPrompt = 'Press E · Take Completed Return Loop Back to Pinecrest Depot';
      }
    } else if (trainMeters <= 320) {
      this.oceanPrompt = 'Press E · Return to Pinecrest Depot';
    } else if (
      this.oceanQuest.trackBuiltMeters < OCEAN_TOTAL_METERS &&
      this.oceanQuest.trackBuiltMeters - trainMeters <= 950
    ) {
      const seg = getOceanSegmentCost(this.oceanQuest.trackBuiltMeters);
      this.oceanPrompt = `Press E · Lay +1,000 m Ocean Track (${formatResourceCost(seg.resources, seg.coinCost)})`;
    } else {
      this.oceanPrompt = null;
    }
  }

  private updateOceanSpawning(dt: number) {
    // Keep ocean combat exciting without overwhelming construction
    if (this.zombies.length >= 14) return;
    this.oceanZombieSpawnTimer -= dt;
    if (this.oceanZombieSpawnTimer > 0) return;

    const trainMeters = Math.max(0, this.trainX / OCEAN_PIXELS_PER_METER);
    const zoneFactor = trainMeters > 20000 ? 0.8 : trainMeters > 10000 ? 0.95 : 1.15;
    this.oceanZombieSpawnTimer = (2.2 + Math.random() * 1.4) * zoneFactor;

    const kind = this.pickZombieKind();
    this.spawnZombie(kind);
    // Reposition newly spawned sea-climber just off the flanks of the ocean viaduct
    const z = this.zombies[this.zombies.length - 1];
    if (z) {
      const side = Math.random() < 0.5 ? -1 : 1;
      z.x = Math.max(
        180,
        Math.min(
          this.oceanQuest.trackBuiltMeters * OCEAN_PIXELS_PER_METER,
          this.trainX + (Math.random() - 0.3) * 580
        )
      );
      z.y = side * (115 + Math.random() * 145);
      // Water splash ring where zombie climbs onto the bridge
      this.particles.push({
        x: z.x,
        y: z.y,
        vx: 0,
        vy: 0,
        size: 10,
        endSize: 34,
        color: '#BCEFFF',
        alpha: 0.72,
        life: 0.45,
        maxLife: 0.45,
        kind: 'ring',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private updateChimneySmoke(dt: number) {
    const speedRatio = Math.min(1, Math.abs(this.trainVx) / 280);
    const rate = 0.09 - speedRatio * 0.055;
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0) {
      this.smokeTimer = Math.max(0.03, rate);
      const chimneyX = this.trainX + 58;
      this.particles.push({
        x: chimneyX + (Math.random() - 0.5) * 4,
        y: (Math.random() - 0.5) * 4,
        vx: -30 - speedRatio * 65 + (Math.random() - 0.5) * 18,
        vy: -18 - Math.random() * 24,
        size: 7 + speedRatio * 4,
        endSize: 28 + speedRatio * 18,
        color: Math.random() < 0.25 ? '#484542' : '#252321',
        alpha: 0.62,
        life: 0.95 + Math.random() * 0.45,
        maxLife: 1.4,
        kind: 'smoke',
        rot: 0,
        vrot: 0,
      });

      if (Math.random() < 0.32 + this.upgrades.steamBoiler * 0.08) {
        this.particles.push({
          x: chimneyX,
          y: 0,
          vx: -45 - speedRatio * 75 + (Math.random() - 0.5) * 30,
          vy: (Math.random() - 0.5) * 45,
          size: 2.4,
          endSize: 0.6,
          color: '#FF9E30',
          alpha: 0.95,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          kind: 'spark',
          rot: 0,
          vrot: 0,
        });
      }
    }
  }

  private startReload() {
    const wState = this.weapons[this.activeWeapon];
    const stats = this.getEffectiveWeaponStats(this.activeWeapon);
    if (this.reloading || wState.ammo >= stats.magSize) return;
    this.reloading = true;
    this.reloadElapsed = 0;
    this.reloadTotal = stats.reloadMs / 1000;
    soundEngine.playReload();
  }

  private updatePlayerWeapon(dt: number) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    if (this.reloading) {
      this.reloadElapsed += dt;
      if (this.reloadElapsed >= this.reloadTotal) {
        const wState = this.weapons[this.activeWeapon];
        wState.ammo = this.getEffectiveWeaponStats(this.activeWeapon).magSize;
        this.reloading = false;
        this.reloadElapsed = 0;
        soundEngine.playReload();
        this.emitHud();
      }
      return;
    }

    if (this.mouseDown && this.fireCooldown <= 0) {
      this.fireActiveWeapon();
    }
  }

  private fireActiveWeapon() {
    const id = this.activeWeapon;
    const wState = this.weapons[id];
    const stats = this.getEffectiveWeaponStats(id);

    if (wState.ammo <= 0) {
      this.startReload();
      return;
    }

    wState.ammo -= 1;
    this.fireCooldown = stats.fireIntervalMs / 1000;
    this.recoil = Math.min(1.2, this.recoil + (id === 'shotgun' || id === 'launcher' ? 0.95 : 0.45));
    this.muzzleFlash = 1;

    const aim = this.getAimAngle();
    const muzzleDist = id === 'rifle' ? 32 : 24;
    const startX = this.trainX - 35 + Math.cos(aim) * muzzleDist;
    const startY = Math.sin(aim) * muzzleDist;

    for (let i = 0; i < stats.pellets; i++) {
      const spread = (Math.random() - 0.5) * stats.spreadRad;
      const a = aim + spread;
      this.projectiles.push({
        x: startX,
        y: startY,
        vx: Math.cos(a) * stats.projectileSpeed + this.trainVx * 0.12,
        vy: Math.sin(a) * stats.projectileSpeed,
        fromEnemy: false,
        color: stats.color,
        radius: id === 'launcher' ? 6 : id === 'shotgun' ? 2.6 : 3.2,
        isExplosive: stats.explosiveRadius > 0,
        isPiercing: stats.pierce > 1,
        isFlak: false,
        life: id === 'shotgun' ? 0.58 : 1.3,
        damage: stats.damage,
        pierceLeft: stats.pierce,
        hitIds: new Set<number>(),
        explosiveRadius: stats.explosiveRadius,
        knockback: stats.knockback,
      });
    }

    const ejectAngle = aim + Math.PI * 0.55 + (Math.random() - 0.5) * 0.4;
    this.particles.push({
      x: this.trainX - 35,
      y: 0,
      vx: Math.cos(ejectAngle) * (55 + Math.random() * 45),
      vy: Math.sin(ejectAngle) * (55 + Math.random() * 45),
      size: 4,
      endSize: 4,
      color: '#E6B84C',
      alpha: 0.95,
      life: 0.55,
      maxLife: 0.55,
      kind: 'shell',
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 18,
    });

    soundEngine.playWeaponFire(id);
    if (id === 'shotgun' || id === 'launcher' || id === 'rifle') {
      this.shakeMag = Math.max(this.shakeMag, id === 'launcher' ? 5.5 : 3.2);
    }

    if (wState.ammo <= 0) {
      this.startReload();
    }
  }

  private updateAutoTurrets(dt: number) {
    const loco = LOCOMOTIVES[this.locomotiveId];
    const turretDmgMult = loco.extraArmament ? 1.25 : 1.0;

    // 1. Standard Side-Tank Auto-Turrets (scales up to Lv 5!)
    const tankLvl = this.upgrades.tankTurrets;
    if (tankLvl >= 1) {
      this.portCooldown = Math.max(0, this.portCooldown - dt);
      const portX = this.trainX + 10;
      const portY = -24;
      const range = 390 + tankLvl * 45;
      const target = this.findNearestZombie(portX, portY, range, 'top');
      if (target) {
        const desired = Math.atan2(target.y - portY, target.x - portX);
        this.portTurretAngle = lerpAngle(this.portTurretAngle, desired, dt * 11);
        if (this.portCooldown <= 0 && Math.abs(angleDiff(this.portTurretAngle, desired)) < 0.35) {
          this.fireSideTurret(portX, portY, this.portTurretAngle, tankLvl, 'port', turretDmgMult);
          this.portCooldown = Math.max(0.085, 0.34 - tankLvl * 0.052);
        }
      }
    }

    if (tankLvl >= 2) {
      this.starboardCooldown = Math.max(0, this.starboardCooldown - dt);
      const sbX = this.trainX + 10;
      const sbY = 24;
      const range = 390 + tankLvl * 45;
      const target = this.findNearestZombie(sbX, sbY, range, 'bottom');
      if (target) {
        const desired = Math.atan2(target.y - sbY, target.x - sbX);
        this.starboardTurretAngle = lerpAngle(this.starboardTurretAngle, desired, dt * 11);
        if (
          this.starboardCooldown <= 0 &&
          Math.abs(angleDiff(this.starboardTurretAngle, desired)) < 0.35
        ) {
          this.fireSideTurret(sbX, sbY, this.starboardTurretAngle, tankLvl, 'starboard', turretDmgMult);
          this.starboardCooldown = Math.max(0.085, 0.34 - tankLvl * 0.052);
        }
      }
    }

    // 2. GWR Pannier Tank Built-In Extra Twin Forward Nose Cannons!
    if (loco.extraArmament) {
      const noseLvl = Math.max(3, tankLvl);
      this.nosePortCooldown = Math.max(0, this.nosePortCooldown - dt);
      const npx = this.trainX + 48;
      const npy = -24;
      const npTarget = this.findNearestZombie(npx, npy, 520, 'top');
      if (npTarget) {
        const desired = Math.atan2(npTarget.y - npy, npTarget.x - npx);
        this.nosePortAngle = lerpAngle(this.nosePortAngle, desired, dt * 12);
        if (this.nosePortCooldown <= 0 && Math.abs(angleDiff(this.nosePortAngle, desired)) < 0.38) {
          this.fireSideTurret(npx, npy, this.nosePortAngle, noseLvl, 'nosePort', turretDmgMult);
          this.nosePortCooldown = 0.2;
        }
      }

      this.noseStarboardCooldown = Math.max(0, this.noseStarboardCooldown - dt);
      const nsx = this.trainX + 48;
      const nsy = 24;
      const nsTarget = this.findNearestZombie(nsx, nsy, 520, 'bottom');
      if (nsTarget) {
        const desired = Math.atan2(nsTarget.y - nsy, nsTarget.x - nsx);
        this.noseStarboardAngle = lerpAngle(this.noseStarboardAngle, desired, dt * 12);
        if (this.noseStarboardCooldown <= 0 && Math.abs(angleDiff(this.noseStarboardAngle, desired)) < 0.38) {
          this.fireSideTurret(nsx, nsy, this.noseStarboardAngle, noseLvl, 'noseStarboard', turretDmgMult);
          this.noseStarboardCooldown = 0.2;
        }
      }
    }

    // 3. Rear Cab Roof Explosive Flak Autocannon
    const flakLvl = this.upgrades.cabFlak;
    if (flakLvl >= 1) {
      this.flakCooldown = Math.max(0, this.flakCooldown - dt);
      const fx = this.trainX - 63;
      const fy = 0;
      const range = 540 + flakLvl * 52;
      const target = this.findPriorityFlakTarget(fx, fy, range);
      if (target) {
        const desired = Math.atan2(target.y - fy, target.x - fx);
        this.flakAngle = lerpAngle(this.flakAngle, desired, dt * 7.5);
        if (this.flakCooldown <= 0 && Math.abs(angleDiff(this.flakAngle, desired)) < 0.28) {
          this.flakCooldown = Math.max(0.52, 1.5 - flakLvl * 0.2);
          this.flakFlash = 1;
          this.projectiles.push({
            x: fx + Math.cos(this.flakAngle) * 24,
            y: fy + Math.sin(this.flakAngle) * 24,
            vx: Math.cos(this.flakAngle) * 740,
            vy: Math.sin(this.flakAngle) * 740,
            fromEnemy: false,
            color: '#FF8C3B',
            radius: 5.5,
            isExplosive: true,
            isPiercing: false,
            isFlak: true,
            life: 1.2,
            damage: Math.round((45 + flakLvl * 32) * turretDmgMult),
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 88 + flakLvl * 15,
            knockback: 250,
          });
          soundEngine.playTurretShot(true);
        }
      }
    }
  }

  private updateDreadnoughtSystems(dt: number) {
    const loco = LOCOMOTIVES[this.locomotiveId];
    const dmgMult = loco.extraArmament ? 1.25 : 1.0;

    // 1. Flamethrower Sponsons (burns flanking hordes!)
    const flameLvl = this.upgrades.flameSponsons;
    if (flameLvl > 0) {
      this.flameCooldown = Math.max(0, this.flameCooldown - dt);
      const reach = 175 + flameLvl * 28;
      const nearbyFlank = this.zombies.some(
        (z) => Math.abs(z.x - this.trainX) <= 105 && Math.abs(z.y) <= reach
      );
      if (nearbyFlank && this.flameCooldown <= 0) {
        this.flameCooldown = 0.26;
        this.flameActiveTimer = 0.34;
        const dmg = Math.round((18 + flameLvl * 13) * dmgMult);
        for (let i = this.zombies.length - 1; i >= 0; i--) {
          const z = this.zombies[i];
          if (Math.abs(z.x - this.trainX) <= 108 && Math.abs(z.y) <= reach) {
            z.knockVy += Math.sign(z.y || 1) * 95;
            this.damageZombie(z, dmg, '#FF9E30');
          }
        }
        // Embers spraying from twin side flame projectors
        for (let k = 0; k < 6; k++) {
          const side = k % 2 === 0 ? -1 : 1;
          this.particles.push({
            x: this.trainX - 6 + (Math.random() - 0.5) * 28,
            y: side * (42 + Math.random() * 25),
            vx: this.trainVx * 0.35 + (Math.random() - 0.5) * 110,
            vy: side * (160 + Math.random() * 140),
            size: 6,
            endSize: 1.5,
            color: k % 3 === 0 ? '#FFE894' : '#FF7224',
            alpha: 0.9,
            life: 0.28 + Math.random() * 0.16,
            maxLife: 0.44,
            kind: 'spark',
            rot: 0,
            vrot: 0,
          });
        }
      }
    }

    // 2. Boiler Arc Tesla Spire (chains lightning between nearby zombies!)
    const teslaLvl = this.upgrades.teslaCoil;
    if (teslaLvl > 0) {
      this.teslaCooldown = Math.max(0, this.teslaCooldown - dt);
      if (this.teslaCooldown <= 0 && this.zombies.length > 0) {
        const range = 340 + teslaLvl * 42;
        const spireX = this.trainX + 24;
        const spireY = 0;
        const candidates = this.zombies
          .map((z) => ({ z, d: Math.hypot(z.x - spireX, z.y - spireY) }))
          .filter((item) => item.d <= range)
          .sort((a, b) => a.d - b.d);

        if (candidates.length > 0) {
          this.teslaCooldown = Math.max(0.68, 1.8 - teslaLvl * 0.22);
          const chainCount = 1 + teslaLvl;
          const arcDmg = Math.round((34 + teslaLvl * 22) * dmgMult);
          const hitChain = candidates.slice(0, chainCount).map((c) => c.z);

          let prevX = spireX;
          let prevY = spireY;
          for (const target of hitChain) {
            const pts: Array<{ x: number; y: number }> = [{ x: prevX, y: prevY }];
            const segs = 4;
            for (let s = 1; s < segs; s++) {
              const t = s / segs;
              pts.push({
                x: prevX + (target.x - prevX) * t + (Math.random() - 0.5) * 24,
                y: prevY + (target.y - prevY) * t + (Math.random() - 0.5) * 24,
              });
            }
            pts.push({ x: target.x, y: target.y });
            this.lightningArcs.push({
              points: pts,
              alpha: 1,
              life: 0.22,
              maxLife: 0.22,
            });
            prevX = target.x;
            prevY = target.y;
            target.vx *= 0.25;
            target.vy *= 0.25;
            this.damageZombie(target, arcDmg, '#9BE8FF');
          }
          soundEngine.playTurretShot(false);
        }
      }
    }

    // 3. Foredeck Siege Howitzer (long-range heavy artillery barrage!)
    const siegeLvl = this.upgrades.siegeMortar;
    if (siegeLvl > 0) {
      this.siegeCooldown = Math.max(0, this.siegeCooldown - dt);
      const sx = this.trainX + 48;
      const sy = 0;
      const range = 740 + siegeLvl * 28;
      const target = this.findPriorityFlakTarget(sx, sy, range);
      if (target) {
        const desired = Math.atan2(target.y - sy, target.x - sx);
        this.siegeAngle = lerpAngle(this.siegeAngle, desired, dt * 6);
        if (this.siegeCooldown <= 0 && Math.abs(angleDiff(this.siegeAngle, desired)) < 0.35) {
          this.siegeCooldown = Math.max(0.62, 3.3 - siegeLvl * 0.12);
          this.siegeFlash = 1;
          this.shakeMag = Math.max(this.shakeMag, 4.5);
          this.projectiles.push({
            x: sx + Math.cos(this.siegeAngle) * 28,
            y: sy + Math.sin(this.siegeAngle) * 28,
            vx: Math.cos(this.siegeAngle) * 640,
            vy: Math.sin(this.siegeAngle) * 640,
            fromEnemy: false,
            color: '#FF6B35',
            radius: 7.2,
            isExplosive: true,
            isPiercing: false,
            isFlak: true,
            life: 1.45,
            damage: Math.round((105 + siegeLvl * 48) * dmgMult),
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 125 + siegeLvl * 8,
            knockback: 360,
          });
          soundEngine.playWeaponFire('launcher');
        }
      }
    }

    // 4. Twin Roof Rotary Gatling Bunkers (high-RPM shredded lead storm!)
    const gatLvl = this.upgrades.gatlingBunker;
    if (gatLvl > 0) {
      this.gatlingCooldown = Math.max(0, this.gatlingCooldown - dt);
      const gx = this.trainX - 22;
      const target = this.findNearestZombie(gx, 0, 560 + gatLvl * 16, 'top');
      if (target) {
        const desired = Math.atan2(target.y, target.x - gx);
        this.gatlingAngle = lerpAngle(this.gatlingAngle, desired, dt * 15);
        if (this.gatlingCooldown <= 0 && Math.abs(angleDiff(this.gatlingAngle, desired)) < 0.4) {
          this.gatlingCooldown = Math.max(0.055, 0.22 - gatLvl * 0.007);
          this.gatlingFlash = 1;
          const coreMult = 1 + this.forgedBuffs.overclockCores * 0.08;
          for (const gy of [-17, 17]) {
            const a = this.gatlingAngle + (Math.random() - 0.5) * 0.1;
            this.projectiles.push({
              x: gx + Math.cos(a) * 18,
              y: gy + Math.sin(a) * 18,
              vx: Math.cos(a) * 1080,
              vy: Math.sin(a) * 1080,
              fromEnemy: false,
              color: '#FFE084',
              radius: 2.4,
              isExplosive: false,
              isPiercing: gatLvl >= 8,
              isFlak: false,
              life: 0.72,
              damage: Math.round((14 + gatLvl * 7.5) * dmgMult * coreMult),
              pierceLeft: gatLvl >= 16 ? 3 : gatLvl >= 8 ? 2 : 1,
              hitIds: new Set<number>(),
              explosiveRadius: 0,
              knockback: 45,
            });
          }
          soundEngine.playTurretShot(false);
        }
      }
    }

    // 5. Spinal Magnetic Railgun Cannon (instant hyper-velocity piercing beam!)
    const railLvl = this.upgrades.railgunCannon;
    if (railLvl > 0) {
      this.railgunCooldown = Math.max(0, this.railgunCooldown - dt);
      const rx = this.trainX + 6;
      const ry = 0;
      const range = 920 + railLvl * 26;
      const target = this.findPriorityFlakTarget(rx, ry, range);
      if (target) {
        const desired = Math.atan2(target.y - ry, target.x - rx);
        this.railgunAngle = lerpAngle(this.railgunAngle, desired, dt * 8);
        if (this.railgunCooldown <= 0 && Math.abs(angleDiff(this.railgunAngle, desired)) < 0.22) {
          this.railgunCooldown = Math.max(1.1, 3.6 - railLvl * 0.1);
          this.railgunFlash = 1;
          this.shakeMag = Math.max(this.shakeMag, 6.5);
          const beamLen = range;
          const x1 = rx + Math.cos(this.railgunAngle) * 28;
          const y1 = ry + Math.sin(this.railgunAngle) * 28;
          const x2 = x1 + Math.cos(this.railgunAngle) * beamLen;
          const y2 = y1 + Math.sin(this.railgunAngle) * beamLen;
          this.railgunBeam = { x1, y1, x2, y2, alpha: 1 };

          const dxB = x2 - x1;
          const dyB = y2 - y1;
          const lenSq = dxB * dxB + dyB * dyB || 1;
          const coreMult = 1 + this.forgedBuffs.overclockCores * 0.08;
          const railDmg = Math.round((180 + railLvl * 62) * dmgMult * coreMult);
          for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
            const z = this.zombies[zi];
            const t = Math.max(
              0,
              Math.min(1, ((z.x - x1) * dxB + (z.y - y1) * dyB) / lenSq)
            );
            const px = x1 + t * dxB;
            const py = y1 + t * dyB;
            if (Math.hypot(z.x - px, z.y - py) <= z.radius + 20) {
              this.damageZombie(z, railDmg, '#78E8FF', 'RAIL!');
            }
          }
          soundEngine.playWeaponFire('rifle');
        }
      }
    }

    // 6. Side Salvo Rocket Pods (multi-rocket explosive barrages!)
    const rocketLvl = this.upgrades.rocketBattery;
    if (rocketLvl > 0) {
      this.rocketCooldown = Math.max(0, this.rocketCooldown - dt);
      if (this.rocketCooldown <= 0 && this.zombies.length > 0) {
        const range = 760 + rocketLvl * 24;
        const targets = this.zombies
          .filter((z) => Math.hypot(z.x - this.trainX, z.y) <= range)
          .slice(0, Math.min(7, 2 + Math.floor(rocketLvl / 4)));
        if (targets.length > 0) {
          this.rocketCooldown = Math.max(1.25, 4.2 - rocketLvl * 0.12);
          this.rocketFlash = 1;
          const coreMult = 1 + this.forgedBuffs.overclockCores * 0.08;
          const rocketDmg = Math.round((68 + rocketLvl * 30) * dmgMult * coreMult);
          targets.forEach((t, idx) => {
            const podY = idx % 2 === 0 ? -34 : 34;
            const sx = this.trainX - 40;
            const a = Math.atan2(t.y - podY, t.x - sx);
            this.projectiles.push({
              x: sx,
              y: podY,
              vx: Math.cos(a) * 680,
              vy: Math.sin(a) * 680,
              fromEnemy: false,
              color: '#FF7A38',
              radius: 5.2,
              isExplosive: true,
              isPiercing: false,
              isFlak: false,
              life: 1.5,
              damage: rocketDmg,
              pierceLeft: 1,
              hitIds: new Set<number>(),
              explosiveRadius: 85 + rocketLvl * 4,
              knockback: 260,
            });
          });
          soundEngine.playWeaponFire('launcher');
        }
      }
    }
  }

  private fireSideTurret(
    x: number,
    y: number,
    angle: number,
    level: number,
    slot: 'port' | 'starboard' | 'nosePort' | 'noseStarboard',
    dmgMult: number
  ) {
    if (slot === 'port') this.portFlash = 1;
    else if (slot === 'starboard') this.starboardFlash = 1;
    else if (slot === 'nosePort') this.nosePortFlash = 1;
    else this.noseStarboardFlash = 1;

    const spread = (Math.random() - 0.5) * 0.08;
    const a = angle + spread;
    this.projectiles.push({
      x: x + Math.cos(a) * 16,
      y: y + Math.sin(a) * 16,
      vx: Math.cos(a) * 960,
      vy: Math.sin(a) * 960,
      fromEnemy: false,
      color: level >= 4 ? '#9BE5FF' : '#F7C95C',
      radius: 2.6,
      isExplosive: false,
      isPiercing: level >= 4,
      isFlak: false,
      life: 0.78,
      damage: Math.round((14 + level * 6.5) * dmgMult),
      pierceLeft: level >= 5 ? 3 : level >= 4 ? 2 : 1,
      hitIds: new Set<number>(),
      explosiveRadius: 0,
      knockback: 58,
    });
    soundEngine.playTurretShot(false);
  }

  private findNearestZombie(
    x: number,
    y: number,
    range: number,
    preferSide: 'top' | 'bottom'
  ): ZombieEntity | null {
    let best: ZombieEntity | null = null;
    let bestScore = Infinity;
    for (const z of this.zombies) {
      const d = Math.hypot(z.x - x, z.y - y);
      if (d > range) continue;
      const sidePenalty =
        (preferSide === 'top' && z.y > 40) ||
        (preferSide === 'bottom' && z.y < -40)
          ? 120
          : 0;
      const score = d + sidePenalty;
      if (score < bestScore) {
        bestScore = score;
        best = z;
      }
    }
    return best;
  }

  private findPriorityFlakTarget(
    x: number,
    y: number,
    range: number
  ): ZombieEntity | null {
    let best: ZombieEntity | null = null;
    let bestPriority = -Infinity;
    for (const z of this.zombies) {
      const d = Math.hypot(z.x - x, z.y - y);
      if (d > range) continue;
      const weight =
        z.kind === 'boss'
          ? 1000
          : z.kind === 'brute'
            ? 500
            : z.kind === 'spitter'
              ? 350
              : 100;
      const p = weight - d * 0.35;
      if (p > bestPriority) {
        bestPriority = p;
        best = z;
      }
    }
    return best;
  }

  private updateSpawning(dt: number) {
    const viewWorldHalfW = (this.viewportW * 0.65) / CAMERA_ZOOM;

    if (this.trainX + viewWorldHalfW > this.nextObstacleX) {
      let spawnX = Math.max(this.nextObstacleX, this.trainX + viewWorldHalfW);
      for (const id of LOCATION_ORDER) {
        const delta = signedRingDeltaPx(spawnX, LOCATIONS[id].worldX);
        if (Math.abs(delta) < 340) spawnX += 360;
      }
      for (const rv of RIVER_CROSSINGS) {
        const delta = signedRingDeltaPx(spawnX, rv.worldX);
        if (Math.abs(delta) < rv.widthPx + 120) spawnX += rv.widthPx + 140;
      }
      const hp = 85 + this.wave * 26;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'barricade',
        x: spawnX,
        y: 0,
        width: 28,
        height: 82,
        hp,
        maxHp: hp,
        hitFlash: 0,
        coinBonus: 14 + this.wave * 3,
      });
      this.nextObstacleX = spawnX + 980 + Math.random() * 520;
    }

    if (this.trainX + viewWorldHalfW > this.nextCrateX) {
      let crateX = Math.max(this.nextCrateX, this.trainX + viewWorldHalfW);
      for (const id of LOCATION_ORDER) {
        const delta = signedRingDeltaPx(crateX, LOCATIONS[id].worldX);
        if (Math.abs(delta) < 310) crateX += 330;
      }
      for (const rv of RIVER_CROSSINGS) {
        const delta = signedRingDeltaPx(crateX, rv.worldX);
        if (Math.abs(delta) < rv.widthPx + 100) crateX += rv.widthPx + 120;
      }
      const side = Math.random() < 0.5 ? -1 : 1;
      const hp = 40 + this.wave * 8;
      this.obstacles.push({
        id: this.nextEntityId++,
        kind: 'crate',
        x: crateX,
        y: side * (80 + Math.random() * 65),
        width: 30,
        height: 30,
        hp,
        maxHp: hp,
        hitFlash: 0,
        coinBonus: 18 + this.wave * 4,
      });
      this.nextCrateX = crateX + 660 + Math.random() * 380;
    }

    if (this.wavePhase === 'COOLDOWN') {
      this.waveCooldownTimer = Math.max(0, this.waveCooldownTimer - dt);
      if (this.waveCooldownTimer <= 0) {
        this.startWave(this.wave + 1);
      }
      return;
    }

    if (
      this.waveZombiesSpawned >= this.waveTotalZombies &&
      this.zombies.length === 0
    ) {
      this.wavePhase = 'COOLDOWN';
      this.waveCooldownTimer = WAVE_COOLDOWN_SECONDS;
      const bonus = 20 + this.wave * 6;
      this.coins += bonus;
      this.score += bonus * 5;
      this.saveHighScore();

      this.advanceDay(true);
      this.autosave(`Autosave · Wave ${this.wave} Cleared`);

      soundEngine.playUpgrade();
      const nearby = this.getNearbyLocation();
      const hint = nearby
        ? `Press E at ${nearby.name}`
        : !this.crew.survivorAboard
          ? 'Drive Forward (D) to Ashford Signal Box (720m) for Eli'
          : `Day ${this.day} dawned · Explore towns for Notes, haul cargo (800–1,000 Coins), or raid with Krag`;
      this.showBanner(`Wave ${this.wave} Cleared! +${bonus} Coins · ${hint}`, 4.8);
      this.emitHud();
      return;
    }

    if (this.waveZombiesSpawned < this.waveTotalZombies) {
      const maxActive = Math.min(22, 6 + this.wave * 2);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.zombies.length < maxActive) {
        const baseInterval = Math.max(0.9, 2.35 - (this.wave - 1) * 0.14);
        this.spawnTimer = baseInterval * (0.85 + Math.random() * 0.35);

        const isBossWave = this.wave % 3 === 0;
        const bossThreshold = Math.floor(this.waveTotalZombies * 0.5);
        if (
          isBossWave &&
          this.bossSpawnedForWave !== this.wave &&
          this.waveZombiesSpawned >= bossThreshold
        ) {
          this.bossSpawnedForWave = this.wave;
          this.spawnZombie('boss');
          this.waveZombiesSpawned += 1;
          this.showBanner('Warning: Rail Goliath Ahead on the Track', 3.4);
        } else {
          this.spawnZombie(this.pickZombieKind());
          this.waveZombiesSpawned += 1;
        }
      }
    }
  }

  private pickZombieKind(): ZombieKind {
    const r = Math.random();
    if (this.wave >= 4 && r < 0.13) return 'brute';
    if (this.wave >= 3 && r < 0.28) return 'spitter';
    if (this.wave >= 2 && r < 0.52) return 'runner';
    return 'shambler';
  }

  private spawnZombie(kind: ZombieKind) {
    const halfW = (this.viewportW * 0.56) / CAMERA_ZOOM;
    const halfH = (this.viewportH * 0.56) / CAMERA_ZOOM;
    let x = this.cameraX;
    let y = 0;

    if (kind === 'boss') {
      x = this.cameraX + halfW + 70;
      y = (Math.random() - 0.5) * 40;
    } else {
      const edge = Math.random();
      if (edge < 0.45) {
        x = this.cameraX + halfW + 30 + Math.random() * 90;
        y = (Math.random() - 0.5) * halfH * 1.65;
      } else if (edge < 0.72) {
        x = this.cameraX + (Math.random() - 0.35) * halfW * 1.8;
        y = -halfH - 28;
      } else if (edge < 0.94) {
        x = this.cameraX + (Math.random() - 0.35) * halfW * 1.8;
        y = halfH + 28;
      } else {
        x = this.cameraX - halfW - 30;
        y = (Math.random() - 0.5) * halfH * 1.4;
      }
    }

    const waveScale = 1 + (this.wave - 1) * 0.14;
    let radius = 14;
    let hp = Math.round(38 * waveScale);
    let speed = 58 + Math.random() * 14 + this.wave * 1.2;
    let damage = 8 + Math.floor(this.wave * 1.1);
    let coinValue = 3;

    if (kind === 'runner') {
      radius = 12;
      hp = Math.round(28 * waveScale);
      speed = 114 + Math.random() * 20 + this.wave * 1.8;
      damage = 7 + Math.floor(this.wave * 1.0);
      coinValue = 5;
    } else if (kind === 'spitter') {
      radius = 15;
      hp = Math.round(46 * waveScale);
      speed = 62 + this.wave * 1.1;
      damage = 11 + Math.floor(this.wave * 1.4);
      coinValue = 8;
    } else if (kind === 'brute') {
      radius = 22;
      hp = Math.round(165 * waveScale);
      speed = 44 + this.wave * 1.0;
      damage = 20 + Math.floor(this.wave * 2.2);
      coinValue = 16;
    } else if (kind === 'boss') {
      radius = 34;
      hp = Math.round(780 * waveScale);
      speed = 52 + this.wave * 1.2;
      damage = 30 + Math.floor(this.wave * 2.8);
      coinValue = 65;
    }

    this.zombies.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      radius,
      angle: Math.atan2(-y, this.trainX - x),
      hp,
      maxHp: hp,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      attackSwing: 0,
      vx: 0,
      vy: 0,
      speed,
      damage,
      coinValue,
      attackCooldown: 0.4,
      spitCooldown: 1.5 + Math.random() * 1.5,
      knockVx: 0,
      knockVy: 0,
    });
  }

  private updateObstacles() {
    const plowReach = this.upgrades.ramPlow > 0 ? 105 + this.upgrades.ramPlow * 7 : 84;
    const cullLeft = this.cameraX - (this.viewportW * 1.4) / CAMERA_ZOOM;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.hitFlash = Math.max(0, obs.hitFlash - 0.14);

      if (obs.x < cullLeft) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (obs.kind === 'barricade') {
        const frontX = this.trainX + plowReach;
        if (
          frontX >= obs.x - obs.width / 2 &&
          this.trainX - 80 <= obs.x + obs.width / 2
        ) {
          const speed = Math.abs(this.trainVx);
          if (this.trainVx > 20) {
            const ramDmg =
              (38 + this.upgrades.ramPlow * 60) * Math.max(0.5, speed / 150);
            obs.hp -= ramDmg;
            obs.hitFlash = 1;
            soundEngine.playRamCrush();
            this.shakeMag = Math.max(this.shakeMag, 8);

            const selfDmg = Math.max(
              2,
              Math.round(16 * (1 - Math.min(0.9, this.upgrades.ramPlow * 0.18)))
            );
            this.damageTrain(selfDmg);

            if (obs.hp <= 0) {
              this.destroyObstacle(i);
              this.trainVx *= Math.min(0.95, 0.65 + this.upgrades.ramPlow * 0.06);
            } else {
              this.trainX = obs.x - obs.width / 2 - plowReach - 2;
              this.trainVx = -45;
            }
          }
        }
      }
    }
  }

  private destroyObstacle(index: number) {
    const obs = this.obstacles[index];
    this.obstacles.splice(index, 1);

    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 170;
      this.particles.push({
        x: obs.x + (Math.random() - 0.5) * 20,
        y: obs.y + (Math.random() - 0.5) * 30,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 6,
        endSize: 2,
        color: obs.kind === 'crate' ? '#E89020' : '#6A513D',
        alpha: 0.95,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        kind: 'debris',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 12,
      });
    }

    this.dropCoins(obs.x, obs.y, obs.coinBonus);
    if (obs.kind === 'crate') {
      const heal = 18;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.spawnFloatingText(obs.x, obs.y - 18, `+${heal} HULL`, '#6BE694', 1);
    }
    this.score += obs.coinBonus * 4;
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.isExplosive && Math.random() < 0.6) {
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          size: 4,
          endSize: 12,
          color: '#524D48',
          alpha: 0.45,
          life: 0.25,
          maxLife: 0.25,
          kind: 'smoke',
          rot: 0,
          vrot: 0,
        });
      }

      if (p.life <= 0) {
        if (p.isExplosive && !p.fromEnemy) {
          this.detonateExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromEnemy) {
        if (
          p.x >= this.trainX - 80 &&
          p.x <= this.trainX + 82 &&
          Math.abs(p.y) <= 36
        ) {
          const acidReduction = Math.min(0.45, this.upgrades.reactiveSpikes * 0.08);
          this.damageTrain(Math.max(2, Math.round(p.damage * (1 - acidReduction))));
          for (let s = 0; s < 8; s++) {
            const a = Math.random() * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 90,
              vy: Math.sin(a) * 90,
              size: 4,
              endSize: 1,
              color: '#A8F244',
              alpha: 0.9,
              life: 0.3,
              maxLife: 0.3,
              kind: 'blood',
              rot: 0,
              vrot: 0,
            });
          }
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let consumed = false;
      for (let oi = this.obstacles.length - 1; oi >= 0; oi--) {
        const obs = this.obstacles[oi];
        if (
          Math.abs(p.x - obs.x) <= obs.width / 2 + p.radius &&
          Math.abs(p.y - obs.y) <= obs.height / 2 + p.radius
        ) {
          if (p.isExplosive) {
            this.detonateExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
          } else {
            obs.hp -= p.damage;
            obs.hitFlash = 1;
            if (obs.hp <= 0) this.destroyObstacle(oi);
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        this.projectiles.splice(i, 1);
        continue;
      }

      for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
        const z = this.zombies[zi];
        if (p.hitIds.has(z.id)) continue;
        const dx = p.x - z.x;
        const dy = p.y - z.y;
        const hitR = z.radius + p.radius + 2;
        if (dx * dx + dy * dy <= hitR * hitR) {
          p.hitIds.add(z.id);

          if (p.isExplosive) {
            this.detonateExplosion(p.x, p.y, p.explosiveRadius, p.damage, p.knockback);
            consumed = true;
            break;
          } else {
            const ang = Math.atan2(p.vy, p.vx);
            const kbScale = z.kind === 'boss' ? 0.15 : z.kind === 'brute' ? 0.45 : 1;
            z.knockVx += Math.cos(ang) * p.knockback * kbScale;
            z.knockVy += Math.sin(ang) * p.knockback * kbScale;
            this.damageZombie(z, p.damage, p.color);
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              consumed = true;
              break;
            }
          }
        }
      }

      if (consumed) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    knockback: number
  ) {
    soundEngine.playExplosion();
    this.shakeMag = Math.max(this.shakeMag, 8.5);
    this.addDecal(x, y, radius * 0.48, 'scorch');

    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 12,
      endSize: radius,
      color: '#FF9A3C',
      alpha: 0.9,
      life: 0.34,
      maxLife: 0.34,
      kind: 'ring',
      rot: 0,
      vrot: 0,
    });

    for (let k = 0; k < 22; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 8 + Math.random() * 10,
        endSize: 2,
        color: k % 3 === 0 ? '#FFF0B8' : k % 2 === 0 ? '#FF7526' : '#332E2A',
        alpha: 0.92,
        life: 0.28 + Math.random() * 0.35,
        maxLife: 0.63,
        kind: 'spark',
        rot: 0,
        vrot: 0,
      });
    }

    for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
      const z = this.zombies[zi];
      const dx = z.x - x;
      const dy = z.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + z.radius) {
        const falloff = Math.max(0.45, 1 - dist / (radius + z.radius + 20));
        const ang = Math.atan2(dy, dx || 1);
        const kbScale = z.kind === 'boss' ? 0.2 : 1;
        z.knockVx += Math.cos(ang) * knockback * falloff * kbScale;
        z.knockVy += Math.sin(ang) * knockback * falloff * kbScale;
        this.damageZombie(z, Math.round(damage * falloff), '#FF9A3C');
      }
    }

    for (let oi = this.obstacles.length - 1; oi >= 0; oi--) {
      const obs = this.obstacles[oi];
      if (Math.hypot(obs.x - x, obs.y - y) <= radius + 34) {
        obs.hp -= damage;
        obs.hitFlash = 1;
        if (obs.hp <= 0) this.destroyObstacle(oi);
      }
    }
  }

  private updateZombies(dt: number) {
    const trainMinX = this.trainX - 82;
    const trainMaxX =
      this.trainX + (this.upgrades.ramPlow > 0 ? 104 + this.upgrades.ramPlow * 6 : 83);
    const trainHalfH = this.upgrades.reactiveSpikes > 0 ? 41 : 35;
    const maxRelocateDist = (this.viewportW * 1.2) / CAMERA_ZOOM;

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      z.hitFlash = Math.max(0, z.hitFlash - dt * 6);
      z.attackSwing = Math.max(0, z.attackSwing - dt * 4);
      z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      z.spitCooldown = Math.max(0, z.spitCooldown - dt);

      const distFromCam = Math.hypot(z.x - this.cameraX, z.y);
      if (distFromCam > maxRelocateDist) {
        const aheadSign = this.trainVx < -20 ? -1 : 1;
        const halfW = (this.viewportW * 0.56) / CAMERA_ZOOM;
        const halfH = (this.viewportH * 0.56) / CAMERA_ZOOM;
        z.x = this.cameraX + aheadSign * (halfW + 30 + Math.random() * 60);
        z.y =
          z.kind === 'boss'
            ? (Math.random() - 0.5) * 40
            : (Math.random() - 0.5) * halfH * 1.5;
      }

      const targetX = Math.max(trainMinX + 10, Math.min(trainMaxX - 10, z.x));
      const targetY = Math.max(-trainHalfH + 6, Math.min(trainHalfH - 6, z.y));
      const dx = targetX - z.x;
      const dy = targetY - z.y;
      const dist = Math.hypot(dx, dy);
      z.angle = Math.atan2(dy, dx);

      if (z.kind === 'spitter' && dist < 330 && dist > 130) {
        z.vx *= 0.85;
        z.vy *= 0.85;
        if (z.spitCooldown <= 0) {
          z.spitCooldown = 2.4;
          const aimX = this.trainX + this.trainVx * 0.22 - z.x;
          const aimY = -z.y;
          const a = Math.atan2(aimY, aimX);
          this.projectiles.push({
            x: z.x + Math.cos(a) * z.radius,
            y: z.y + Math.sin(a) * z.radius,
            vx: Math.cos(a) * 340,
            vy: Math.sin(a) * 340,
            fromEnemy: true,
            color: '#A8F244',
            radius: 6,
            isExplosive: false,
            isPiercing: false,
            isFlak: false,
            life: 1.5,
            damage: z.damage,
            pierceLeft: 1,
            hitIds: new Set<number>(),
            explosiveRadius: 0,
            knockback: 0,
          });
        }
      } else if (dist > 1) {
        z.vx = (dx / dist) * z.speed;
        z.vy = (dy / dist) * z.speed;
        z.walkPhase += dt * (z.kind === 'runner' ? 14 : 7.5);
      }

      z.x += (z.vx + z.knockVx) * dt;
      z.y += (z.vy + z.knockVy) * dt;
      z.knockVx *= Math.pow(0.06, dt);
      z.knockVy *= Math.pow(0.06, dt);

      for (let j = i - 1; j >= 0 && j > i - 10; j--) {
        const other = this.zombies[j];
        const sx = z.x - other.x;
        const sy = z.y - other.y;
        const minD = z.radius + other.radius;
        const dSq = sx * sx + sy * sy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.35;
          const nx = sx / d;
          const ny = sy / d;
          z.x += nx * push;
          z.y += ny * push;
          other.x -= nx * push;
          other.y -= ny * push;
        }
      }

      const clampedX = Math.max(trainMinX, Math.min(trainMaxX, z.x));
      const clampedY = Math.max(-trainHalfH, Math.min(trainHalfH, z.y));
      const cdx = z.x - clampedX;
      const cdy = z.y - clampedY;
      const cDist = Math.hypot(cdx, cdy);

      if (cDist < z.radius) {
        const nx = cDist > 0.001 ? cdx / cDist : z.x >= this.trainX ? 1 : -1;
        const ny = cDist > 0.001 ? cdy / cDist : z.y >= 0 ? 1 : -1;
        z.x = clampedX + nx * (z.radius + 1);
        z.y = clampedY + ny * (z.radius + 1);

        const hittingFront = z.x > this.trainX + 62 && this.trainVx > 75;
        const hittingRear = z.x < this.trainX - 66 && this.trainVx < -65;

        if (hittingFront || hittingRear) {
          const speedFactor = Math.abs(this.trainVx) / 150;
          const ramBase = hittingFront
            ? 30 + this.upgrades.ramPlow * 50
            : 22;
          const ramDamage = Math.round(ramBase * speedFactor);
          z.knockVx += Math.sign(this.trainVx) * (320 + this.upgrades.ramPlow * 85);
          z.knockVy += (z.y >= 0 ? 1 : -1) * (150 + Math.random() * 90);
          soundEngine.playRamCrush();
          this.shakeMag = Math.max(this.shakeMag, 4.5);
          this.damageZombie(
            z,
            ramDamage,
            '#FFAE42',
            hittingFront && this.upgrades.ramPlow > 0 ? 'RAM!' : undefined
          );

          // Voltaic Shockwave Bumper triggers kinetic electric AoE burst on front ram!
          if (
            hittingFront &&
            this.upgrades.shockBumper > 0 &&
            this.shockwaveCooldown <= 0
          ) {
            const shockLvl = this.upgrades.shockBumper;
            this.shockwaveCooldown = Math.max(0.55, 1.8 - shockLvl * 0.05);
            this.shockwaveTimer = 0.45;
            const shockR = 135 + shockLvl * 9;
            const shockDmg = 60 + shockLvl * 30;
            const bx = this.trainX + 86;
            for (let sz = this.zombies.length - 1; sz >= 0; sz--) {
              const oz = this.zombies[sz];
              const dS = Math.hypot(oz.x - bx, oz.y);
              if (dS <= shockR + oz.radius) {
                const aS = Math.atan2(oz.y, oz.x - bx || 1);
                oz.knockVx += Math.cos(aS) * (340 + shockLvl * 20);
                oz.knockVy += Math.sin(aS) * (240 + shockLvl * 14);
                this.damageZombie(oz, shockDmg, '#78E8FF', 'SHOCK!');
              }
            }
          }

          if (z.attackCooldown <= 0) {
            z.attackCooldown = 0.65;
            const reduction = hittingFront
              ? Math.min(0.92, this.upgrades.ramPlow * 0.14)
              : 0;
            const selfDmg = Math.max(1, Math.round(z.damage * 0.45 * (1 - reduction)));
            this.damageTrain(selfDmg);
          }
        } else if (z.attackCooldown <= 0) {
          z.attackCooldown = 0.95;
          z.attackSwing = 1;
          const armorReduction = Math.min(0.45, this.upgrades.boilerArmor * 0.09);
          const dmg = Math.max(2, Math.round(z.damage * (1 - armorReduction)));
          this.damageTrain(dmg);

          // Saw-Skirt & Iron Cage Thorns Counter-Damage!
          if (this.upgrades.reactiveSpikes > 0) {
            const thornsDmg = 24 + this.upgrades.reactiveSpikes * 22;
            z.knockVy += Math.sign(z.y || 1) * 180;
            this.damageZombie(z, thornsDmg, '#E89020', 'SAW!');
          }
        }
      }
    }
  }

  private damageZombie(
    z: ZombieEntity,
    amount: number,
    sparkColor: string,
    labelOverride?: string
  ) {
    z.hp -= amount;
    z.hitFlash = 1;

    for (let k = 0; k < 5; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x: z.x,
        y: z.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.2,
        endSize: 0.8,
        color: k === 0 ? sparkColor : '#4F633F',
        alpha: 0.9,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        kind: 'blood',
        rot: 0,
        vrot: 0,
      });
    }

    if (labelOverride) {
      this.spawnFloatingText(z.x, z.y - z.radius - 10, labelOverride, '#FFBE55', 1.05);
    }

    if (z.hp <= 0) {
      const idx = this.zombies.indexOf(z);
      if (idx !== -1) {
        this.zombies.splice(idx, 1);
      }
      this.kills += 1;
      if (this.playMode === 'TRAIN') {
        this.waveKills += 1;
      }
      this.score += z.coinValue * 10;
      this.saveHighScore();
      this.addDecal(z.x, z.y, z.radius * 1.15, 'ichor');
      this.dropCoins(z.x, z.y, z.coinValue);

      for (let k = 0; k < (z.kind === 'boss' ? 32 : 10); k++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * (z.kind === 'boss' ? 240 : 140);
        this.particles.push({
          x: z.x,
          y: z.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: z.kind === 'boss' ? 7 : 4,
          endSize: 1.5,
          color: k % 2 === 0 ? '#4D633E' : '#2D3A24',
          alpha: 0.85,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          kind: 'blood',
          rot: 0,
          vrot: 0,
        });
      }

      if (z.kind === 'boss') {
        soundEngine.playExplosion();
        this.shakeMag = 14;
        this.showBanner(`Rail Goliath Defeated! +${z.coinValue} Coins`, 3.2);
      }
    }
  }

  private damageTrain(amount: number) {
    if (this.gameState !== 'PLAYING') return;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 1;
    this.shakeMag = Math.max(this.shakeMag, 4.5);
    soundEngine.playHullHit();

    if (this.hp <= 0) {
      this.saveHighScore();
      soundEngine.playExplosion();
      this.setGameState('GAME_OVER');
    }
  }

  private dropCoins(x: number, y: number, totalValue: number) {
    const pieces = totalValue >= 80 ? 8 : totalValue >= 25 ? 3 : totalValue >= 12 ? 2 : 1;
    const each = Math.ceil(totalValue / pieces);
    for (let i = 0; i < pieces; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = pieces > 1 ? 8 + Math.random() * 18 : 0;
      this.coinsList.push({
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        value: each,
        bobPhase: Math.random() * Math.PI * 2,
        age: 0,
      });
    }
  }

  private updateCoins(dt: number) {
    const magnetRange = 300 + this.upgrades.freightBooster * 24;
    const coinMult = 1 + this.upgrades.freightBooster * 0.06;
    for (let i = this.coinsList.length - 1; i >= 0; i--) {
      const c = this.coinsList[i];
      c.age += dt;
      const dx = this.trainX - c.x;
      const dy = -c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRange || c.age > 0.6) {
        const pull = 360 + c.age * 460 + this.upgrades.freightBooster * 18;
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        c.x += nx * pull * dt;
        c.y += ny * pull * dt;
      }

      if (dist < 48) {
        const gained = Math.max(1, Math.round(c.value * coinMult));
        this.coins += gained;
        this.coinsList.splice(i, 1);
        soundEngine.playCoinPickup();
        this.spawnFloatingText(
          this.trainX + (Math.random() - 0.5) * 40,
          -34,
          `+${gained}`,
          '#F7C95C',
          0.95
        );
      }
    }
  }

  private addDecal(
    x: number,
    y: number,
    radius: number,
    kind: 'ichor' | 'scorch'
  ) {
    this.decals.push({
      x,
      y,
      radius,
      kind,
      alpha: kind === 'scorch' ? 0.55 : 0.45,
      seed: Math.random(),
    });
    if (this.decals.length > 75) {
      this.decals.shift();
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1
  ) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
  }

  private showBanner(msg: string, duration = 2.6) {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.kind !== 'smoke' && p.kind !== 'steam') {
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
      }
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 32 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private getInteractPromptFor(loc: MapLocationDefinition): string {
    if (loc.kind === 'trainyard') {
      return 'Open Trainyard Dealership (E)';
    }
    if (loc.kind === 'hopetown') {
      return this.day > this.hopeTownLastClaimedDay
        ? 'HopeTown Daily Supply (E)'
        : 'Visit HopeTown (E)';
    }
    if (loc.kind === 'town') {
      const hasDropoff = this.activeCargo.some(
        (c) => c.destinationId === loc.id
      );
      return hasDropoff ? 'Deliver Freight / Explore Town (E)' : 'Explore Town & Freight (E)';
    }
    if (loc.kind === 'warehouse') {
      const stocked = isWarehouseStocked(loc.id, this.warehouses, this.wave);
      if (!stocked) return 'Warehouse Raided (E)';
      if (!this.crew.pillagerAboard) return 'Inspect Warehouse (E)';
      return 'Raid Warehouse with Krag (E)';
    }
    if (loc.npcId === 'survivor') {
      return this.crew.survivorAboard ? 'Talk to Survivor (E)' : 'Meet Survivor (E)';
    }
    if (loc.npcId === 'pillager') {
      return this.crew.pillagerAboard ? 'Talk to Pillager (E)' : 'Meet Pillager (E)';
    }
    if (loc.npcId === 'ordnance') {
      return this.crew.ordnanceAboard ? 'Ordnance Resupply (E)' : 'Meet Armorer (E)';
    }
    if (loc.npcId === 'medic') {
      return this.crew.medicAboard ? 'Field Clinic Patch (E)' : 'Meet Field Medic (E)';
    }
    if (loc.npcId === 'mechanic') {
      return 'Talk to Mechanic (E)';
    }
    return 'Interact (E)';
  }

  public getHudSnapshot(): HudSnapshot {
    const activeWState = this.weapons[this.activeWeapon];
    const stats = this.getEffectiveWeaponStats(this.activeWeapon);
    const boss = this.zombies.find((z) => z.kind === 'boss');
    const nearby = this.getNearbyLocation();
    const waveZombiesRemaining =
      this.wavePhase === 'COOLDOWN'
        ? 0
        : Math.max(0, this.waveTotalZombies - this.waveKills);

    const clonedWeapons = {} as Record<WeaponId, PlayerWeaponState>;
    for (const id of WEAPON_ORDER) {
      clonedWeapons[id] = { ...this.weapons[id] };
    }

    const clonedWarehouses = {} as Record<LocationId, WarehouseStatus>;
    for (const id of LOCATION_ORDER) {
      clonedWarehouses[id] = { ...this.warehouses[id] };
    }

    const availableContractsAtNearby =
      nearby && nearby.kind === 'town'
        ? (this.townContracts[nearby.id] ?? []).map((c) => ({ ...c }))
        : [];

    const maxKmh = getLocomotiveMaxSpeedKmh(
      this.locomotiveId,
      this.upgrades.steamBoiler
    );
    const maxPx = this.getMaxForwardSpeed();
    const speedKmh = Math.round((this.trainVx / maxPx) * maxKmh);

    const dayProgress = Math.min(1, this.dayElapsed / DAY_DURATION_SECONDS);
    const dayCycle = evaluateDayCycle(dayProgress);
    const paperComplete = TRADING_TOWN_IDS.every((id) =>
      this.collectedPaperTowns.includes(id)
    );
    const activeObjective = computeActiveObjective({
      collectedPaperCount: this.collectedPaperTowns.length,
      totalPaperCount: TRADING_TOWN_IDS.length,
      tools: this.tools,
      resources: this.resources,
      foundries: this.foundries,
      totalSmeltedCount: this.totalSmeltedCount,
      totalMoldedCount: this.totalMoldedCount,
      oceanQuest: this.oceanQuest,
    });

    const oceanTrainMeters =
      this.playMode === 'OCEAN_LINE'
        ? Math.max(
            0,
            Math.min(
              OCEAN_TOTAL_METERS,
              Math.round(this.trainX / OCEAN_PIXELS_PER_METER)
            )
          )
        : 0;
    const nextOceanSeg = getOceanSegmentCost(this.oceanQuest.trackBuiltMeters);
    const canLayOceanTrack =
      this.playMode === 'OCEAN_LINE' &&
      this.oceanQuest.trackBuiltMeters < OCEAN_TOTAL_METERS &&
      this.oceanQuest.trackBuiltMeters - oceanTrainMeters <= 950 &&
      hasResources(this.resources, nextOceanSeg.resources) &&
      this.coins >= nextOceanSeg.coinCost;
    const canClaimOceanCure =
      this.playMode === 'OCEAN_LINE' &&
      this.oceanQuest.trackBuiltMeters >= OCEAN_TOTAL_METERS &&
      !this.oceanQuest.cureClaimed &&
      oceanTrainMeters >= OCEAN_TOTAL_METERS - 950;
    const canBuildReturnLoop =
      this.playMode === 'OCEAN_LINE' &&
      this.oceanQuest.cureClaimed &&
      this.oceanQuest.returnLoopBuilt < OCEAN_RETURN_LOOP_SECTIONS &&
      oceanTrainMeters >= OCEAN_TOTAL_METERS - 950 &&
      hasResources(this.resources, OCEAN_RETURN_LOOP_SECTION_COST);

    return {
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      coins: this.coins,
      score: this.score,
      kills: this.kills,
      day: this.day,
      dayProgress,
      dayPhase: dayCycle.phase,
      timeOfDayLabel: dayCycle.phaseLabel,
      clockText: dayCycle.clockText,
      trainLightsOn: this.trainLightsOn,
      trainLightsManual: this.trainLightsManual,
      distanceMeters: Math.floor(this.totalDistancePx / PIXELS_PER_METER),
      trainPositionMeters: Math.floor(wrapMeters(this.trainX / PIXELS_PER_METER)),
      wave: this.wave,
      wavePhase: this.wavePhase,
      waveTotalZombies: this.waveTotalZombies,
      waveZombiesRemaining,
      waveCooldownSeconds: Math.ceil(this.waveCooldownTimer),
      nearbyLocationId: nearby ? nearby.id : null,
      nearbyLocationName: nearby ? nearby.name : null,
      waypointLocationId: this.waypointLocationId,
      regionLabel: this.getRegionLabel(),
      locomotiveId: this.locomotiveId,
      ownedLocomotives: [...this.ownedLocomotives],
      maxTrainUpgradeLevel:
        BASE_MAX_TRAIN_UPGRADE_LEVEL + LOCOMOTIVES[this.locomotiveId].extraUpgradeLevels,
      maxCargoCapacity: this.getCargoCapacity(),
      maxSpeedKmh: maxKmh,
      crew: { ...this.crew },
      warehouses: clonedWarehouses,
      discoveredLocations: [...this.discoveredLocations],
      canInteractNow: this.wavePhase === 'COOLDOWN' && Boolean(nearby),
      interactPromptLabel: nearby ? this.getInteractPromptFor(nearby) : null,
      mechanicTuneUsedWave: this.mechanicTuneUsedWave,
      ordnanceResupplyUsedWave: this.ordnanceResupplyUsedWave,
      medicPatchUsedDay: this.medicPatchUsedDay,
      hopeTownLastClaimedDay: this.hopeTownLastClaimedDay,
      hopeTownDefenseLevel: this.hopeTownDefenseLevel,
      activeCargo: this.activeCargo.map((c) => ({ ...c })),
      availableContractsAtNearby,
      deliveriesCompleted: this.deliveriesCompleted,
      lastRaidSummary: this.lastRaidSummary ? { ...this.lastRaidSummary } : null,
      lastDeliverySummary: this.lastDeliverySummary
        ? { ...this.lastDeliverySummary }
        : null,
      lastHopeTownSummary: this.lastHopeTownSummary
        ? { ...this.lastHopeTownSummary }
        : null,
      speedKmh,
      throttle: this.throttle,
      steamCharge: Math.floor(this.steamCharge),
      activeWeapon: this.activeWeapon,
      ammo: activeWState.ammo,
      maxAmmo: stats.magSize,
      reloading: this.reloading,
      reloadProgress: this.reloading
        ? Math.min(1, this.reloadElapsed / this.reloadTotal)
        : 0,
      weapons: clonedWeapons,
      upgrades: { ...this.upgrades },
      bossActive: Boolean(boss),
      bossName: 'Rail Goliath',
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      repairCost: this.getRepairCost(),
      bannerMessage: this.bannerMessage,
      highScore: this.highScore,
      playMode: this.playMode,
      exploreLocationId: this.exploreLocationId,
      exploreLocationName: this.exploreLocationId
        ? LOCATIONS[this.exploreLocationId].name
        : null,
      explorePrompt: this.explorePrompt,
      activeDialogue: this.activeDialogue ? { ...this.activeDialogue } : null,
      playerHp: Math.ceil(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      raidKills: this.raidKills,
      raidTargetKills: RAID_TARGET_ZOMBIES,
      raidOutcome: this.raidOutcome,
      raidCoinsReward: this.raidCoinsReward,
      collectedPaperTowns: [...this.collectedPaperTowns],
      paperComplete,
      resources: { ...this.resources },
      tools: { ...this.tools },
      foundries: this.foundries.map((f) => ({ ...f })),
      forgedBuffs: { ...this.forgedBuffs },
      totalSmeltedCount: this.totalSmeltedCount,
      totalMoldedCount: this.totalMoldedCount,
      exploreToolMode: this.exploreToolMode,
      forestAlliesNames: this.crewAllies.map((a) => a.name),
      forestKills: this.forestKills,
      forestAxeFound: this.tools.axeLevel > 0,
      activeObjective,
      oceanQuest: { ...this.oceanQuest },
      oceanTrainMeters,
      oceanTotalMeters: OCEAN_TOTAL_METERS,
      oceanReturnLoopTarget: OCEAN_RETURN_LOOP_SECTIONS,
      oceanPrompt: this.oceanPrompt,
      canLayOceanTrack,
      canClaimOceanCure,
      canBuildReturnLoop,
      oceanNextSegmentCostText: formatResourceCost(
        nextOceanSeg.resources,
        nextOceanSeg.coinCost
      ),
      oceanLoopSectionCostText: formatResourceCost(OCEAN_RETURN_LOOP_SECTION_COST),
    };
  }

  private emitHud() {
    this.onHudSync?.(this.getHudSnapshot());
  }
}

function angleDiff(from: number, to: number): number {
  let d = (to - from + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function lerpAngle(from: number, to: number, t: number): number {
  return from + angleDiff(from, to) * Math.min(1, t);
}
