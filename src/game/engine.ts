import { soundEngine } from './audio';
import {
  calculateCargoPayout,
  CAMERA_ZOOM,
  DAY_DURATION_SECONDS,
  getLocomotiveMaxForwardPxPerSec,
  getLocomotiveMaxSpeedKmh,
  getMaxHullHp,
  getMaxTrainUpgradeLevel,
  getWaveZombieCount,
  getWeaponStats,
  HOPETOWN_DEFENSE_COSTS,
  isWarehouseStocked,
  LOCATION_ORDER,
  LOCATIONS,
  LOCOMOTIVES,
  LOOP_CIRCUMFERENCE_METERS,
  PIXELS_PER_METER,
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
  CargoContract,
  CrewState,
  GameState,
  HudSnapshot,
  LocationId,
  LocomotiveId,
  MapLocationDefinition,
  PlayerWeaponState,
  SaveGameData,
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

const HIGH_SCORE_KEY = 'iron_line_e2_highscore_v1';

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
  private dayElapsed = 0;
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
  private portCooldown = 0;
  private starboardCooldown = 0;
  private nosePortCooldown = 0;
  private noseStarboardCooldown = 0;
  private flakCooldown = 0;
  private siegeCooldown = 0;
  private flameCooldown = 0;
  private flameActiveTimer = 0;
  private teslaCooldown = 0;
  private portFlash = 0;
  private starboardFlash = 0;
  private nosePortFlash = 0;
  private noseStarboardFlash = 0;
  private flakFlash = 0;
  private siegeFlash = 0;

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
    };

    this.maxHp = getMaxHullHp(0, this.locomotiveId);
    this.hp = this.maxHp;
    this.hitFlash = 0;
    this.coins = 0;
    this.score = 0;
    this.kills = 0;
    this.totalDistancePx = 0;

    this.day = 1;
    this.dayElapsed = 0;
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
    this.portCooldown = 0;
    this.starboardCooldown = 0;
    this.nosePortCooldown = 0;
    this.noseStarboardCooldown = 0;
    this.flakCooldown = 0;
    this.siegeCooldown = 0;
    this.flameCooldown = 0;
    this.flameActiveTimer = 0;
    this.teslaCooldown = 0;
    this.portFlash = 0;
    this.starboardFlash = 0;
    this.nosePortFlash = 0;
    this.noseStarboardFlash = 0;
    this.flakFlash = 0;
    this.siegeFlash = 0;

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
    this.keys.clear();
    this.mouseDown = false;

    this.showBanner(
      `Day 1 · North Railhead · Wave 1 (${this.waveTotalZombies} Zombies) · Drive Forward (D) along the continuous loop`,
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
      trainX: this.trainX,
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
    };

    this.trainX = Number.isFinite(data.trainX) ? data.trainX : 0;
    this.trainVx = 0;
    this.cameraX = this.trainX + 100;
    this.nextObstacleX = this.trainX + 920;
    this.nextCrateX = this.trainX + 640;

    this.maxHp = getMaxHullHp(this.upgrades.boilerArmor, this.locomotiveId);
    this.hp = Math.max(1, Math.min(this.maxHp, data.hp ?? this.maxHp));
    this.coins = Math.max(0, data.coins ?? 0);
    this.score = Math.max(0, data.score ?? 0);
    this.kills = Math.max(0, data.kills ?? 0);
    this.totalDistancePx = Math.max(0, data.totalDistancePx ?? 0);

    this.day = Math.max(1, data.day ?? 1);
    this.dayElapsed = Math.max(0, data.dayElapsed ?? 0);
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
            level: Math.max(1, Math.min(4, data.weapons[id].level || 1)),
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
    return LOCOMOTIVES[this.locomotiveId].cargoCapacity;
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
    const nearby = this.getNearbyLocation();
    if (nearby) return nearby.name;
    const m = wrapMeters(this.trainX / PIXELS_PER_METER);
    if (m < 220 || m >= 7000) return 'North Railhead';
    if (m < 1000) return 'Millbrook Canal Valley';
    if (m < 1900) return 'Redwater Gorge Line';
    if (m < 2750) return 'Coal Creek Highlands';
    if (m < 3550) return 'Foundry Industrial Belt';
    if (m < 4100) return 'Hope Valley Basin';
    if (m < 4800) return 'Cinder Ridge Curve';
    if (m < 5450) return 'Ironworks Yard Approach';
    if (m < 6200) return 'Blackwater Rapids Line';
    return 'Pinecrest Highland Ridge';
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
    if (this.gameState === 'MAP') {
      this.setGameState('PLAYING');
      return;
    }
    if (!this.crew.survivorAboard) {
      this.showBanner(
        'Map Locked — Drive Forward (D) to Ashford Signal Box (360m) & rescue Eli during intermission',
        3.6
      );
      soundEngine.playReload();
      this.emitHud();
      return;
    }
    if (
      this.gameState === 'PLAYING' ||
      this.gameState === 'WORKSHOP' ||
      this.gameState === 'INTERACT'
    ) {
      this.setGameState('MAP');
    }
  }

  public openInteract() {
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
      this.gameState === 'MAP'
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

    // Clamp any Lv5 upgrades if switching back to default E2 (preserves balance cleanly)
    const maxCap = 4 + def.extraUpgradeLevels;
    for (const k of Object.keys(this.upgrades) as TrainUpgradeId[]) {
      if (this.upgrades[k] > maxCap) {
        this.upgrades[k] = maxCap;
      }
    }

    // Trim active cargo only if exceeding new locomotive's cargo capacity
    if (this.activeCargo.length > def.cargoCapacity) {
      this.activeCargo = this.activeCargo.slice(0, def.cargoCapacity);
    }

    this.maxHp = getMaxHullHp(this.upgrades.boilerArmor, this.locomotiveId);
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
    const loc = this.getNearbyLocation();
    if (
      this.wavePhase !== 'COOLDOWN' ||
      !this.crew.pillagerAboard ||
      !loc ||
      loc.kind !== 'warehouse'
    ) {
      return false;
    }
    if (!isWarehouseStocked(loc.id, this.warehouses, this.wave)) return false;

    const minLoot = loc.warehouseLootMin ?? 170;
    const maxLoot = loc.warehouseLootMax ?? 230;
    const waveScaleBonus = Math.max(0, this.wave - 1) * 20;
    const haul =
      Math.round(minLoot + Math.random() * (maxLoot - minLoot)) + waveScaleBonus;

    this.coins += haul;
    this.score += haul * 4;
    this.saveHighScore();

    const status = this.warehouses[loc.id];
    status.raidedAtWave = this.wave;
    status.raidsCompleted += 1;

    const ammoRefilled = true;
    if (loc.warehouseTier === 3) {
      for (const id of WEAPON_ORDER) {
        if (this.weapons[id].unlocked) {
          this.weapons[id].ammo = getWeaponStats(
            id,
            this.weapons[id].level,
            this.crew.ordnanceAboard
          ).magSize;
        }
      }
    } else {
      const active = this.weapons[this.activeWeapon];
      active.ammo = getWeaponStats(
        this.activeWeapon,
        active.level,
        this.crew.ordnanceAboard
      ).magSize;
    }
    this.reloading = false;

    this.lastRaidSummary = {
      locationName: loc.name,
      coins: haul,
      ammoRefilled,
    };

    soundEngine.playExplosion();
    soundEngine.playCoinPickup();
    this.shakeMag = Math.max(this.shakeMag, 6);
    this.spawnFloatingText(this.trainX, -96, `+${haul} COINS RAIDED!`, '#F5BE49', 1.3);
    this.showBanner(`Raided ${loc.name} — Stashed +${haul} Coins!`, 3.4);
    this.autosave(`Autosave · Raided ${loc.name}`);
    this.emitHud();
    return true;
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
    if (this.gameState === 'TITLE_MENU' || this.gameState === 'GAME_OVER') {
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (
        this.gameState === 'WORKSHOP' ||
        this.gameState === 'MAP' ||
        this.gameState === 'INTERACT'
      ) {
        this.setGameState('PLAYING');
      } else {
        this.togglePause();
      }
      return;
    }
    if (code === 'KeyB' || code === 'Tab') {
      if (
        this.gameState === 'PLAYING' ||
        this.gameState === 'WORKSHOP' ||
        this.gameState === 'MAP' ||
        this.gameState === 'INTERACT'
      ) {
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
    } else if (code === 'Space') {
      this.triggerSteamBlast();
    } else if (code === 'Digit1') {
      this.selectWeapon('pistol');
    } else if (code === 'Digit2') {
      this.selectWeapon('shotgun');
    } else if (code === 'Digit3') {
      this.selectWeapon('smg');
    } else if (code === 'Digit4') {
      this.selectWeapon('rifle');
    } else if (code === 'Digit5') {
      this.selectWeapon('launcher');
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
    if (this.activeWeapon === id) return;
    this.activeWeapon = id;
    this.reloading = false;
    this.reloadElapsed = 0;
    this.fireCooldown = 0.08;
    soundEngine.playReload();
    this.emitHud();
  }

  public buyOrUpgradeWeapon(id: WeaponId): boolean {
    const def = WEAPONS[id];
    const wState = this.weapons[id];
    if (!wState.unlocked) {
      if (this.coins < def.unlockCost) return false;
      this.coins -= def.unlockCost;
      wState.unlocked = true;
      wState.level = 1;
      wState.ammo = getWeaponStats(id, 1, this.crew.ordnanceAboard).magSize;
      this.activeWeapon = id;
      this.reloading = false;
      soundEngine.playUpgrade();
      this.showBanner(`Unlocked ${def.name}`, 2.2);
      this.emitHud();
      return true;
    }

    if (wState.level >= 4) return false;
    const cost = def.upgradeCosts[wState.level - 1];
    if (this.coins < cost) return false;

    this.coins -= cost;
    wState.level += 1;
    wState.ammo = getWeaponStats(id, wState.level, this.crew.ordnanceAboard).magSize;
    this.activeWeapon = id;
    this.reloading = false;
    soundEngine.playUpgrade();
    this.emitHud();
    return true;
  }

  public buyTrainUpgrade(id: TrainUpgradeId): boolean {
    const def = TRAIN_UPGRADES[id];
    const maxLvl = getMaxTrainUpgradeLevel(id, this.locomotiveId);
    const current = this.upgrades[id];
    if (current >= maxLvl) return false;
    const cost = def.costs[current];
    if (this.coins < cost) return false;

    this.coins -= cost;
    this.upgrades[id] = current + 1;

    if (id === 'boilerArmor') {
      const oldMax = this.maxHp;
      this.maxHp = getMaxHullHp(this.upgrades.boilerArmor, this.locomotiveId);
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
      this.updateSimulation(dt);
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

    const cargoCars = this.activeCargo.map((c) => ({
      id: c.id,
      goodsName: c.goodsName,
      destinationName: LOCATIONS[c.destinationId]?.name ?? 'Town',
      fromHopeTown: c.fromHopeTown,
    }));

    const renderState: RenderState = {
      width: this.viewportW,
      height: this.viewportH,
      zoom: CAMERA_ZOOM,
      cameraX: this.cameraX,
      cameraY: 0,
      shakeX,
      shakeY,
      groundTint: closestLoc.groundTint,
      dustTint: closestLoc.dustTint,
      loopCircumferenceMeters: LOOP_CIRCUMFERENCE_METERS,
      landmarks,
      rivers,
      lightningArcs: this.lightningArcs,
      time: this.time,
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
        portFlash: this.portFlash,
        starboardFlash: this.starboardFlash,
        flakFlash: this.flakFlash,
        nosePortFlash: this.nosePortFlash,
        noseStarboardFlash: this.noseStarboardFlash,
        siegeFlash: this.siegeFlash,
        flameActiveTimer: this.flameActiveTimer,
        steamBlastTimer: this.steamBlastTimer,
        steamBlastRadius: this.steamBlastRadius,
      },
      zombies: this.zombies,
      projectiles: this.projectiles,
      coins: this.coinsList,
      obstacles: this.obstacles,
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
    this.flameActiveTimer = Math.max(0, this.flameActiveTimer - dt);
    this.steamBlastTimer = Math.max(0, this.steamBlastTimer - dt);

    // Decay crackling tesla lightning arcs
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life -= dt;
      arc.alpha = Math.max(0, arc.life / arc.maxLife);
      if (arc.life <= 0) this.lightningArcs.splice(i, 1);
    }

    const steamRate = 9.5 + this.upgrades.steamBoiler * 2.8;
    this.steamCharge = Math.min(100, this.steamCharge + steamRate * dt);

    this.dayElapsed += dt;
    if (this.dayElapsed >= DAY_DURATION_SECONDS) {
      this.advanceDay(false);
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

    this.updateTrainMovement(dt);
    this.updateChimneySmoke(dt);
    this.updatePlayerWeapon(dt);
    this.updateAutoTurrets(dt);
    this.updateDreadnoughtSystems(dt);
    this.updateSpawning(dt);
    this.updateObstacles();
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
    const expressBoost = this.locomotiveId === 'caledonian_812' ? 1.85 : 1;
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
    const stats = getWeaponStats(
      this.activeWeapon,
      wState.level,
      this.crew.ordnanceAboard
    );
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
      return;
    }

    if (this.mouseDown && this.fireCooldown <= 0) {
      this.fireActiveWeapon();
    }
  }

  private fireActiveWeapon() {
    const id = this.activeWeapon;
    const wState = this.weapons[id];
    const stats = getWeaponStats(id, wState.level, this.crew.ordnanceAboard);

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
      const range = 740 + siegeLvl * 55;
      const target = this.findPriorityFlakTarget(sx, sy, range);
      if (target) {
        const desired = Math.atan2(target.y - sy, target.x - sx);
        this.siegeAngle = lerpAngle(this.siegeAngle, desired, dt * 6);
        if (this.siegeCooldown <= 0 && Math.abs(angleDiff(this.siegeAngle, desired)) < 0.35) {
          this.siegeCooldown = Math.max(1.35, 3.6 - siegeLvl * 0.44);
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
            explosiveRadius: 125 + siegeLvl * 18,
            knockback: 360,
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
          ? 'Drive Forward (D) to Ashford Signal Box (360m) for Eli'
          : `Day ${this.day} dawned · Haul cargo between towns (800–1,000 Coins) or visit Grand Trainyard`;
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

          if (z.attackCooldown <= 0) {
            z.attackCooldown = 0.65;
            const reduction = hittingFront
              ? Math.min(0.9, this.upgrades.ramPlow * 0.18)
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
      this.waveKills += 1;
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
    for (let i = this.coinsList.length - 1; i >= 0; i--) {
      const c = this.coinsList[i];
      c.age += dt;
      const dx = this.trainX - c.x;
      const dy = -c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 300 || c.age > 0.6) {
        const pull = 360 + c.age * 460;
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        c.x += nx * pull * dt;
        c.y += ny * pull * dt;
      }

      if (dist < 48) {
        this.coins += c.value;
        this.coinsList.splice(i, 1);
        soundEngine.playCoinPickup();
        this.spawnFloatingText(
          this.trainX + (Math.random() - 0.5) * 40,
          -34,
          `+${c.value}`,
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
      return hasDropoff ? 'Deliver Freight (E)' : 'Town Freight Exchange (E)';
    }
    if (loc.kind === 'warehouse') {
      const stocked = isWarehouseStocked(loc.id, this.warehouses, this.wave);
      if (!stocked) return 'Warehouse Raided (E)';
      if (!this.crew.pillagerAboard) return 'Inspect Warehouse (E)';
      return 'Raid Warehouse (E)';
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
    const stats = getWeaponStats(
      this.activeWeapon,
      activeWState.level,
      this.crew.ordnanceAboard
    );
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

    return {
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      coins: this.coins,
      score: this.score,
      kills: this.kills,
      day: this.day,
      dayProgress: Math.min(1, this.dayElapsed / DAY_DURATION_SECONDS),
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
      maxTrainUpgradeLevel: 4 + LOCOMOTIVES[this.locomotiveId].extraUpgradeLevels,
      maxCargoCapacity: LOCOMOTIVES[this.locomotiveId].cargoCapacity,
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
