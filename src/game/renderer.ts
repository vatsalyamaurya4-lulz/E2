import { LOCOMOTIVES } from './catalog';
import { evaluateDayCycle } from './lighting';
import type {
  LocationId,
  LocationKind,
  LocomotiveId,
  NpcId,
  TrainUpgradesState,
  WeaponId,
  ZombieKind,
} from './types';

export interface RenderLandmark {
  x: number;
  locationId: LocationId;
  locationName: string;
  distanceMeters: number;
  kind: LocationKind;
  npcId?: NpcId;
  npcPresent: boolean;
  warehouseStocked: boolean;
  pillagerAboard: boolean;
  intermissionActive: boolean;
  inRange: boolean;
  promptText: string | null;
  hopeTownDefenseLevel?: number;
  hopeTownDailyReady?: boolean;
  hopeTownFoundriesBuilt?: number;
  hasDeliverableCargo?: boolean;
}

export interface RenderRiver {
  id: string;
  name: string;
  x: number;
  widthPx: number;
  bridgeStyle: 'stone' | 'truss' | 'trestle' | 'steel';
  waterColor: string;
  shallowColor: string;
  angleOffset: number;
}

export interface RenderCargoCar {
  id: string;
  goodsName: string;
  destinationName: string;
  fromHopeTown?: boolean;
  isCureCar?: boolean;
}

export interface RenderLightningArc {
  points: Array<{ x: number; y: number }>;
  alpha: number;
}

export interface RenderTrain {
  x: number;
  y: number;
  vx: number;
  maxSpeed: number;
  wheelPhase: number;
  aimAngle: number;
  recoil: number;
  muzzleFlash: number;
  activeWeapon: WeaponId;
  locomotiveId: LocomotiveId;
  upgrades: TrainUpgradesState;
  cargoCars: RenderCargoCar[];
  hitFlash: number;
  portTurretAngle: number;
  starboardTurretAngle: number;
  flakAngle: number;
  nosePortAngle: number;
  noseStarboardAngle: number;
  siegeAngle: number;
  gatlingAngle: number;
  railgunAngle: number;
  portFlash: number;
  starboardFlash: number;
  flakFlash: number;
  nosePortFlash: number;
  noseStarboardFlash: number;
  siegeFlash: number;
  gatlingFlash: number;
  railgunFlash: number;
  rocketFlash: number;
  flameActiveTimer: number;
  steamBlastTimer: number;
  steamBlastRadius: number;
  shockwaveTimer: number;
  railgunBeam: { x1: number; y1: number; x2: number; y2: number; alpha: number } | null;
  lightsOn: boolean;
}

export interface RenderZombie {
  id: number;
  kind: ZombieKind;
  x: number;
  y: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  walkPhase: number;
  hitFlash: number;
  attackSwing: number;
}

export interface RenderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy: boolean;
  color: string;
  radius: number;
  isExplosive: boolean;
  isPiercing: boolean;
  isFlak: boolean;
  life: number;
}

export interface RenderCoin {
  x: number;
  y: number;
  value: number;
  bobPhase: number;
  age: number;
}

export interface RenderObstacle {
  id: number;
  kind: 'barricade' | 'crate';
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'smoke' | 'spark' | 'blood' | 'debris' | 'ring' | 'shell' | 'steam';
  rot: number;
  vrot: number;
}

export interface RenderFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RenderDecal {
  x: number;
  y: number;
  radius: number;
  kind: 'ichor' | 'scorch';
  alpha: number;
  seed: number;
}

export interface RenderOceanMode {
  totalMeters: number;
  builtMeters: number;
  pixelsPerMeter: number;
  cureClaimed: boolean;
  returnLoopBuilt: number;
  returnLoopTarget: number;
}

export interface RenderState {
  width: number;
  height: number;
  zoom: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  groundTint: string;
  dustTint: string;
  loopCircumferenceMeters: number;
  landmarks: RenderLandmark[];
  rivers: RenderRiver[];
  lightningArcs: RenderLightningArc[];
  time: number;
  dayProgress: number;
  train: RenderTrain;
  zombies: RenderZombie[];
  projectiles: RenderProjectile[];
  coins: RenderCoin[];
  obstacles: RenderObstacle[];
  particles: RenderParticle[];
  decals: RenderDecal[];
  floatingTexts: RenderFloatingText[];
  mouseScreenX: number;
  mouseScreenY: number;
  reloading: boolean;
  reloadProgress: number;
  showReticle: boolean;
  oceanMode?: RenderOceanMode;
}

// Deterministic pseudo-random helper for persistent wasteland props
function hash2d(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function renderGameScene(
  ctx: CanvasRenderingContext2D,
  state: RenderState
) {
  const { width, height, zoom } = state;

  ctx.save();
  // Base wasteland earth (tinted by current region)
  ctx.fillStyle = state.groundTint;
  ctx.fillRect(0, 0, width, height);

  // Apply larger tactical zoom centered on viewport
  ctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cameraX, -state.cameraY);

  const halfWorldW = (width * 0.65) / zoom;
  const halfWorldH = (height * 0.65) / zoom;
  const viewLeft = state.cameraX - halfWorldW;
  const viewRight = state.cameraX + halfWorldW;
  const viewTop = state.cameraY - halfWorldH;
  const viewBottom = state.cameraY + halfWorldH;

  if (state.oceanMode) {
    drawOceanWorld(
      ctx,
      state.oceanMode,
      viewLeft,
      viewRight,
      viewTop,
      viewBottom,
      state.time
    );
    drawDecals(ctx, state.decals, viewLeft, viewRight);
  } else {
    drawWastelandGround(ctx, viewLeft, viewRight, viewTop, viewBottom, state.dustTint);
    drawLevelCrossings(ctx, viewLeft, viewRight, viewTop, viewBottom, state.landmarks, state.rivers);
    drawRivers(ctx, state.rivers, viewLeft, viewRight, viewTop, viewBottom, state.time);
    drawRailwayTrack(ctx, viewLeft, viewRight);
    drawRailwayBridges(ctx, state.rivers, viewLeft, viewRight);
    drawMileposts(ctx, viewLeft, viewRight, state.loopCircumferenceMeters, state.rivers);
    drawDecals(ctx, state.decals, viewLeft, viewRight);
    drawTelegraphLine(ctx, viewLeft, viewRight, state.rivers);
    drawWastelandProps(ctx, viewLeft, viewRight, state.landmarks, state.rivers);
    for (const lm of state.landmarks) {
      drawLocationLandmark(ctx, lm, state.time, viewLeft, viewRight);
    }
  }
  drawObstacles(ctx, state.obstacles);
  drawCoins(ctx, state.coins, state.time);
  drawZombies(ctx, state.zombies);
  drawTrainConsist(ctx, state.train, state.time);
  drawLightningArcs(ctx, state.lightningArcs);
  if (state.train.railgunBeam && state.train.railgunBeam.alpha > 0.02) {
    const rb = state.train.railgunBeam;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(98, 224, 255, ${(rb.alpha * 0.55).toFixed(3)})`;
    ctx.lineWidth = 14 * rb.alpha + 4;
    ctx.beginPath();
    ctx.moveTo(rb.x1, rb.y1);
    ctx.lineTo(rb.x2, rb.y2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(240, 252, 255, ${rb.alpha.toFixed(3)})`;
    ctx.lineWidth = 4.5 * rb.alpha + 1.5;
    ctx.stroke();
    ctx.restore();
  }
  drawProjectiles(ctx, state.projectiles);
  drawParticles(ctx, state.particles);
  drawFloatingTexts(ctx, state.floatingTexts);

  ctx.restore();

  // Dynamic Day-Night Cycle: atmospheric darkness, carved train headlights,
  // roof searchlight, firebox/cab glow, rear tail lamps, town lanterns & golden-hour warmth
  drawDayNightAtmosphereAndLights(ctx, state, viewLeft, viewRight, viewTop, viewBottom);

  if (state.showReticle) {
    drawCrosshair(
      ctx,
      state.mouseScreenX,
      state.mouseScreenY,
      state.reloading,
      state.reloadProgress,
      state.train.recoil
    );
  }
}

function drawWastelandGround(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number,
  dustTint: string
) {
  const tile = 220;
  const startCol = Math.floor(viewLeft / tile) - 1;
  const endCol = Math.ceil(viewRight / tile) + 1;
  const startRow = Math.floor(viewTop / tile) - 1;
  const endRow = Math.ceil(viewBottom / tile) + 1;

  for (let col = startCol; col <= endCol; col++) {
    for (let row = startRow; row <= endRow; row++) {
      const seed = col * 73 + row * 197;
      const r1 = hash2d(seed);
      const r2 = hash2d(seed + 19);
      const px = col * tile + r1 * tile;
      const py = row * tile + r2 * tile;

      // Sunlit clover & lush meadow grass patches
      ctx.fillStyle = r1 > 0.62 ? '#78B35B' : dustTint;
      ctx.globalAlpha = 0.28 + hash2d(seed + 5) * 0.18;
      ctx.beginPath();
      ctx.ellipse(
        px,
        py,
        46 + r1 * 68,
        30 + r2 * 44,
        r1 * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Grass blades & tiny sunlit wildflowers (daisies, buttercups, clover blossoms)
      const flowerColors = ['#FFF8DC', '#FFE169', '#FFB5C2', '#A8E0FF'];
      for (let p = 0; p < 4; p++) {
        const rx = px + (hash2d(seed + p * 11) - 0.5) * 160;
        const ry = py + (hash2d(seed + p * 23) - 0.5) * 160;
        if (p < 2) {
          ctx.fillStyle = '#3E7535';
          ctx.globalAlpha = 0.38;
          ctx.fillRect(rx, ry, 4, 2);
          ctx.fillRect(rx + 3, ry - 2, 2, 4);
        } else {
          ctx.fillStyle = flowerColors[(Math.abs(col + row + p)) % flowerColors.length];
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawLevelCrossings(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number,
  landmarks: RenderLandmark[],
  rivers: RenderRiver[]
) {
  const step = 2240;
  const first = Math.floor(viewLeft / step) * step;
  for (let rx = first; rx <= viewRight + step; rx += step) {
    const roadX = rx + 920;
    if (roadX < viewLeft - 140 || roadX > viewRight + 140) continue;
    if (landmarks.some((lm) => Math.abs(roadX - lm.x) < 460)) continue;
    if (rivers.some((rv) => Math.abs(roadX - rv.x) < rv.widthPx + 140)) continue;

    ctx.save();
    // Sunlit country gravel wagon lane crossing north-to-south
    ctx.fillStyle = '#C4B18D';
    ctx.beginPath();
    ctx.moveTo(roadX - 28, viewTop - 60);
    ctx.lineTo(roadX + 28, viewTop - 60);
    ctx.lineTo(roadX + 54, viewBottom + 60);
    ctx.lineTo(roadX - 2, viewBottom + 60);
    ctx.closePath();
    ctx.fill();

    // Soft wheel tracks
    ctx.strokeStyle = 'rgba(132, 108, 76, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(roadX - 10, viewTop - 60);
    ctx.lineTo(roadX + 16, viewBottom + 60);
    ctx.moveTo(roadX + 10, viewTop - 60);
    ctx.lineTo(roadX + 36, viewBottom + 60);
    ctx.stroke();

    // Warm timber grade-crossing planks over track zone
    ctx.fillStyle = '#7A5B3C';
    ctx.fillRect(roadX - 24, -44, 52, 88);
    ctx.strokeStyle = '#4B3623';
    ctx.lineWidth = 1.5;
    for (let py = -40; py <= 40; py += 10) {
      ctx.beginPath();
      ctx.moveTo(roadX - 24, py);
      ctx.lineTo(roadX + 28, py);
      ctx.stroke();
    }

    // Crisp white crossbuck warning posts
    for (const [cx, cy] of [
      [roadX - 36, -84],
      [roadX + 42, 84],
    ]) {
      ctx.fillStyle = '#3B3228';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
      ctx.strokeStyle = '#FFF9EC';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 8, cy + 8);
      ctx.moveTo(cx + 8, cy - 8);
      ctx.lineTo(cx - 8, cy + 8);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawRivers(
  ctx: CanvasRenderingContext2D,
  rivers: RenderRiver[],
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number,
  time: number
) {
  for (const rv of rivers) {
    if (rv.x + rv.widthPx + 240 < viewLeft || rv.x - rv.widthPx - 240 > viewRight) {
      continue;
    }

    ctx.save();
    const halfW = rv.widthPx * 0.5;
    const steps = 16;
    const spanY = viewBottom - viewTop + 220;
    const yStart = viewTop - 110;

    const getCenterX = (y: number) =>
      rv.x + Math.sin(y * 0.0055 + rv.widthPx) * 44 + y * rv.angleOffset;

    const traceRiverBand = (extraHalf: number) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const y = yStart + (i / steps) * spanY;
        const cx = getCenterX(y) - halfW - extraHalf;
        if (i === 0) ctx.moveTo(cx, y);
        else ctx.lineTo(cx, y);
      }
      for (let i = steps; i >= 0; i--) {
        const y = yStart + (i / steps) * spanY;
        const cx = getCenterX(y) + halfW + extraHalf;
        ctx.lineTo(cx, y);
      }
      ctx.closePath();
    };

    // Lush grassy river embankment
    traceRiverBand(32);
    ctx.fillStyle = '#497B3A';
    ctx.fill();

    // Sunlit sandy pebble shoals
    traceRiverBand(14);
    ctx.fillStyle = '#BEB08C';
    ctx.fill();

    // Shallow sunlit water border
    traceRiverBand(0);
    ctx.fillStyle = rv.shallowColor;
    ctx.fill();

    // Deep bright blue river current
    traceRiverBand(-24);
    ctx.fillStyle = rv.waterColor;
    ctx.fill();

    // Sparkling animated current streaks
    ctx.strokeStyle = 'rgba(236, 250, 255, 0.44)';
    ctx.lineWidth = 2.2;
    const flowOffset = (time * 58) % 90;
    for (let lane = -3; lane <= 3; lane++) {
      const laneOffset = lane * (halfW * 0.24);
      for (let y = yStart + flowOffset; y < viewBottom + 90; y += 90) {
        const cx = getCenterX(y) + laneOffset;
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.lineTo(cx + rv.angleOffset * 34, y + 34);
        ctx.stroke();
      }
    }

    // Sunlit limestone boulders & lush reeds outside the bridge corridor
    for (let y = yStart + 40; y < viewBottom + 60; y += 110) {
      if (Math.abs(y) < 110) continue;
      const cx = getCenterX(y);
      const side = hash2d(y + rv.widthPx) > 0.5 ? 1 : -1;
      const bx = cx + side * (halfW + 14);
      ctx.fillStyle = '#9C968A';
      ctx.beginPath();
      ctx.ellipse(bx, y, 12, 8, side * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Vibrant green river reeds
      ctx.fillStyle = '#3C823E';
      ctx.beginPath();
      ctx.arc(cx - side * (halfW + 8), y + 18, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawRailwayTrack(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number
) {
  const clampedLeft = viewLeft - 40;
  const clampedRight = viewRight + 40;
  const span = clampedRight - clampedLeft;

  // Sunlit crushed limestone ballast embankment
  ctx.fillStyle = '#7D776C';
  ctx.fillRect(clampedLeft, -66, span, 132);

  // Inner bright gravel ballast bed
  ctx.fillStyle = '#968F82';
  ctx.fillRect(clampedLeft, -54, span, 108);

  // Subtle sunlit shoulder highlights
  ctx.fillStyle = 'rgba(255, 250, 232, 0.14)';
  ctx.fillRect(clampedLeft, -54, span, 3);
  ctx.fillRect(clampedLeft, 51, span, 3);

  // Ballast gravel speckles
  const gravelStep = 40;
  const gStart = Math.floor(clampedLeft / gravelStep) * gravelStep;
  ctx.fillStyle = 'rgba(82, 76, 66, 0.34)';
  for (let gx = gStart; gx < clampedRight; gx += gravelStep) {
    const h = hash2d(gx * 0.13);
    ctx.fillRect(gx + h * 18, -48 + h * 92, 5, 3);
    ctx.fillRect(gx + (1 - h) * 24, -44 + hash2d(gx * 0.29) * 86, 4, 2);
  }

  // Warm sun-baked oak railway sleepers (ties)
  const tieSpacing = 28;
  const firstTie = Math.floor(clampedLeft / tieSpacing) * tieSpacing;
  for (let x = firstTie; x < clampedRight; x += tieSpacing) {
    const jitter = (hash2d(x * 0.07) - 0.5) * 2.2;
    ctx.fillStyle = '#473424';
    ctx.fillRect(x - 4, -43 + jitter, 11, 86);
    ctx.fillStyle = '#6B4F37';
    ctx.fillRect(x - 3, -42 + jitter, 9, 84);
    // Iron chair plates holding rails
    ctx.fillStyle = '#3B3936';
    ctx.fillRect(x - 4, -33, 11, 9);
    ctx.fillRect(x - 4, 24, 11, 9);
  }

  // Twin gleaming heavy steel rails (top & bottom)
  const railYs = [-29, 29];
  for (const ry of railYs) {
    ctx.fillStyle = 'rgba(26, 22, 18, 0.38)';
    ctx.fillRect(clampedLeft, ry + 2, span, 5);
    ctx.fillStyle = '#756657';
    ctx.fillRect(clampedLeft, ry - 3, span, 6);
    ctx.fillStyle = '#C4CCD2';
    ctx.fillRect(clampedLeft, ry - 1.5, span, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(clampedLeft, ry - 1.5, span, 1);
  }
}

function drawRailwayBridges(
  ctx: CanvasRenderingContext2D,
  rivers: RenderRiver[],
  viewLeft: number,
  viewRight: number
) {
  for (const rv of rivers) {
    const bridgeHalf = rv.widthPx * 0.5 + 48;
    if (rv.x + bridgeHalf + 60 < viewLeft || rv.x - bridgeHalf - 60 > viewRight) {
      continue;
    }

    ctx.save();
    ctx.translate(rv.x, 0);
    const w = bridgeHalf * 2;

    // Deep bridge shadow cast over flowing river water
    ctx.fillStyle = 'rgba(8, 12, 16, 0.48)';
    ctx.fillRect(-bridgeHalf + 12, -56, w, 144);

    // Bridge deck surface (replaces gravel ballast across the river span)
    ctx.fillStyle =
      rv.bridgeStyle === 'stone'
        ? '#4B4742'
        : rv.bridgeStyle === 'trestle'
          ? '#3E2E21'
          : '#2B3035';
    ctx.fillRect(-bridgeHalf, -58, w, 116);

    // Timber bridge sleepers / cross-ties on deck
    const tieStep = 22;
    for (let x = -bridgeHalf + 14; x <= bridgeHalf - 14; x += tieStep) {
      ctx.fillStyle = '#231C16';
      ctx.fillRect(x - 4, -44, 9, 88);
      ctx.fillStyle = '#4B3A2C';
      ctx.fillRect(x - 3, -43, 7, 86);
    }

    // Inner steel guard rails (classic railway bridge safety check rails)
    ctx.fillStyle = '#6D7378';
    ctx.fillRect(-bridgeHalf, -22, w, 2.5);
    ctx.fillRect(-bridgeHalf, 19.5, w, 2.5);

    // Main running rails cleanly drawn on top of bridge deck
    for (const ry of [-29, 29]) {
      ctx.fillStyle = '#5C4A3D';
      ctx.fillRect(-bridgeHalf, ry - 3, w, 6);
      ctx.fillStyle = '#ABB2B8';
      ctx.fillRect(-bridgeHalf, ry - 1.5, w, 3);
    }

    // Stone abutments at both ends of the bridge
    ctx.fillStyle = '#5E5952';
    ctx.strokeStyle = '#2A2724';
    ctx.lineWidth = 2;
    for (const endX of [-bridgeHalf - 16, bridgeHalf - 10]) {
      ctx.fillRect(endX, -76, 26, 24);
      ctx.strokeRect(endX, -76, 26, 24);
      ctx.fillRect(endX, 52, 26, 24);
      ctx.strokeRect(endX, 52, 26, 24);
    }

    // Bridge parapets / iron truss girders along north & south edges
    if (rv.bridgeStyle === 'stone') {
      ctx.fillStyle = '#6B655D';
      ctx.fillRect(-bridgeHalf, -68, w, 12);
      ctx.fillRect(-bridgeHalf, 56, w, 12);
      ctx.strokeStyle = '#332F2B';
      ctx.lineWidth = 2;
      for (let sx = -bridgeHalf; sx <= bridgeHalf; sx += 36) {
        ctx.strokeRect(sx, -68, 36, 12);
        ctx.strokeRect(sx, 56, 36, 12);
      }
    } else if (rv.bridgeStyle === 'trestle') {
      ctx.fillStyle = '#5A412D';
      ctx.fillRect(-bridgeHalf, -64, w, 9);
      ctx.fillRect(-bridgeHalf, 55, w, 9);
      ctx.fillStyle = '#38271B';
      for (let px = -bridgeHalf + 20; px <= bridgeHalf - 20; px += 46) {
        ctx.fillRect(px - 6, -74, 12, 16);
        ctx.fillRect(px - 6, 58, 12, 16);
      }
    } else {
      // Riveted iron truss / steel plate girder bridge
      ctx.fillStyle = rv.bridgeStyle === 'truss' ? '#4F575E' : '#3E464D';
      ctx.fillRect(-bridgeHalf, -68, w, 13);
      ctx.fillRect(-bridgeHalf, 55, w, 13);
      ctx.strokeStyle = '#212529';
      ctx.lineWidth = 2;
      ctx.strokeRect(-bridgeHalf, -68, w, 13);
      ctx.strokeRect(-bridgeHalf, 55, w, 13);

      // Diagonal truss gusset plates & rivets
      ctx.fillStyle = '#737D85';
      for (let gx = -bridgeHalf + 24; gx <= bridgeHalf - 24; gx += 48) {
        ctx.fillRect(gx - 5, -72, 10, 20);
        ctx.fillRect(gx - 5, 52, 10, 20);
      }
    }

    // Subtle river bridge nameplate sign
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const label = `${rv.name.toUpperCase()} BRIDGE`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(18, 17, 16, 0.82)';
    roundRect(ctx, -tw * 0.5 - 10, 78, tw + 20, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#A8D8E6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 88.5);

    ctx.restore();
  }
}

function drawTelegraphLine(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number,
  rivers: RenderRiver[]
) {
  const step = 280;
  const first = Math.floor(viewLeft / step) * step;
  const poleY = 92;

  ctx.save();
  // Thin sagging telegraph wires running parallel to the railway
  ctx.strokeStyle = 'rgba(20, 18, 16, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = first; x <= viewRight + step; x += step) {
    ctx.moveTo(x, poleY - 8);
    ctx.quadraticCurveTo(x + step * 0.5, poleY + 4, x + step, poleY - 8);
    ctx.moveTo(x, poleY + 8);
    ctx.quadraticCurveTo(x + step * 0.5, poleY + 18, x + step, poleY + 8);
  }
  ctx.stroke();

  // Wooden telegraph poles + crossarms (skip over open river water)
  for (let x = first; x <= viewRight + step; x += step) {
    if (rivers.some((rv) => Math.abs(x - rv.x) < rv.widthPx * 0.5 + 32)) {
      continue;
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(x + 2, poleY - 2, 18, 5);
    ctx.fillStyle = '#4A3A2B';
    ctx.fillRect(x - 2, poleY - 12, 4, 24);
    ctx.fillStyle = '#2B221A';
    ctx.beginPath();
    ctx.arc(x, poleY, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMileposts(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number,
  loopCircumferenceMeters: number,
  rivers: RenderRiver[]
) {
  const stepPx = 100 * 16; // every 100 meters
  const firstPost = Math.floor(viewLeft / stepPx) * stepPx;
  const lastPost = Math.ceil(viewRight / stepPx) * stepPx;

  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let px = firstPost; px <= lastPost; px += stepPx) {
    if (rivers.some((rv) => Math.abs(px - rv.x) < rv.widthPx * 0.5 + 65)) {
      continue;
    }
    const rawMeters = Math.round(px / 16);
    const wrapped =
      ((rawMeters % loopCircumferenceMeters) + loopCircumferenceMeters) %
      loopCircumferenceMeters;
    const isOrigin = wrapped === 0;
    const label = isOrigin ? '0m · LOOP' : `${wrapped}m`;
    const w = isOrigin ? 68 : 48;

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(px - w / 2 + 1, 62, w, 18);
    ctx.fillStyle = isOrigin ? '#2E261B' : '#24211E';
    ctx.fillRect(px - w / 2, 60, w, 18);
    ctx.strokeStyle = isOrigin
      ? 'rgba(232, 144, 32, 0.55)'
      : 'rgba(242, 237, 228, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px - w / 2, 60, w, 18);
    ctx.fillStyle = isOrigin ? '#F5BE49' : '#C9BFA9';
    ctx.fillText(label, px, 69.5);
  }
  ctx.restore();
}

function drawWastelandProps(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewRight: number,
  landmarks: RenderLandmark[],
  rivers: RenderRiver[]
) {
  const chunkSize = 260;
  const startChunk = Math.floor(viewLeft / chunkSize) - 1;
  const endChunk = Math.ceil(viewRight / chunkSize) + 1;

  for (let c = startChunk; c <= endChunk; c++) {
    for (const side of [-1, 1]) {
      // Near band + Far band scenery to fill the larger zoomed-out view richly
      for (const band of [0, 1]) {
        const seed = c * 131 + side * 41 + band * 719;
        const rType = hash2d(seed);
        const px = c * chunkSize + hash2d(seed + 7) * (chunkSize - 50) + 25;
        const py =
          band === 0
            ? side * (128 + hash2d(seed + 13) * 165)
            : side * (310 + hash2d(seed + 17) * 230);

        // Keep station platforms & expanded towns clear of scattered countryside props
        if (
          side === -1 &&
          landmarks.some((lm) => {
            const clearanceX =
              lm.kind === 'town'
                ? 440
                : lm.kind === 'hopetown' || lm.kind === 'trainyard'
                  ? 360
                  : 290;
            const clearanceY = lm.kind === 'town' ? -470 : -320;
            return py > clearanceY && Math.abs(px - lm.x) < clearanceX;
          })
        ) {
          continue;
        }
        // Keep river channels clear
        if (
          rivers.some(
            (rv) => Math.abs(px - (rv.x + py * rv.angleOffset)) < rv.widthPx * 0.5 + 75
          )
        ) {
          continue;
        }

        if (rType < 0.34) {
          drawPineCluster(ctx, px, py, seed);
        } else if (rType < 0.52) {
          drawOakGrove(ctx, px, py, seed);
        } else if (rType < 0.66) {
          drawWildflowerPatch(ctx, px, py, seed);
        } else if (rType < 0.77) {
          drawHayBales(ctx, px, py, seed);
        } else if (rType < 0.87) {
          drawRockOutcrop(ctx, px, py, seed);
        } else if (rType < 0.93 && band === 0) {
          drawPastureFence(ctx, px, py, seed);
        } else if (band === 0) {
          drawSignalPost(ctx, px, side * 84, side);
        } else {
          drawCountryBarn(ctx, px, py, seed);
        }
      }
    }
  }
}

function drawPineCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  const count = 2 + Math.floor(hash2d(seed + 3) * 3);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < count; i++) {
    const ox = (hash2d(seed + i * 19) - 0.5) * 48;
    const oy = (hash2d(seed + i * 31) - 0.5) * 38;
    const r = 17 + hash2d(seed + i * 7) * 14;
    ctx.fillStyle = 'rgba(20, 42, 16, 0.28)';
    ctx.beginPath();
    ctx.arc(ox + 5, oy + 6, r, 0, Math.PI * 2);
    ctx.fill();

    // Lush sunlit evergreen foliage rings
    ctx.fillStyle = '#2B6632';
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3E8442';
    ctx.beginPath();
    ctx.arc(ox - 2, oy - 2, r * 0.74, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5CA656';
    ctx.beginPath();
    ctx.arc(ox - 3.5, oy - 3.5, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOakGrove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  const count = 2 + Math.floor(hash2d(seed + 9) * 2);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < count; i++) {
    const ox = (hash2d(seed + i * 23) - 0.5) * 44;
    const oy = (hash2d(seed + i * 37) - 0.5) * 36;
    const r = 18 + hash2d(seed + i * 11) * 14;
    ctx.fillStyle = 'rgba(24, 46, 18, 0.25)';
    ctx.beginPath();
    ctx.arc(ox + 6, oy + 7, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3D7D38';
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#58A148';
    ctx.beginPath();
    ctx.arc(ox - 3, oy - 3, r * 0.74, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7AC25B';
    ctx.beginPath();
    ctx.arc(ox - 5, oy - 5, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWildflowerPatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(130, 188, 92, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 22, hash2d(seed) * Math.PI, 0, Math.PI * 2);
  ctx.fill();

  const palette = ['#FFF7D6', '#FFE15D', '#FF9EB5', '#9BE0FF'];
  for (let i = 0; i < 9; i++) {
    const fx = (hash2d(seed + i * 13) - 0.5) * 52;
    const fy = (hash2d(seed + i * 29) - 0.5) * 32;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 3 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHayBales(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((hash2d(seed + 11) - 0.5) * 0.45);
  const count = 2 + Math.floor(hash2d(seed + 3) * 2);
  for (let i = 0; i < count; i++) {
    const bx = i * 26 - 18;
    const by = (i % 2) * 14 - 7;
    ctx.fillStyle = 'rgba(24, 38, 16, 0.28)';
    ctx.beginPath();
    ctx.arc(bx + 3, by + 4, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D9B14C';
    ctx.beginPath();
    ctx.arc(bx, by, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#A67F2C';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#F2D67B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPastureFence(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  const len = 76 + hash2d(seed + 5) * 44;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(24, 38, 16, 0.25)';
  ctx.fillRect(-len * 0.5 + 3, 2, len, 6);
  ctx.fillStyle = '#8F6A43';
  ctx.fillRect(-len * 0.5, -2, len, 5);
  ctx.fillStyle = '#6B4D2E';
  for (let px = -len * 0.5; px <= len * 0.5; px += 24) {
    ctx.fillRect(px - 3, -4, 6, 9);
  }
  ctx.restore();
}

function drawRockOutcrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  const rx = 20 + hash2d(seed + 5) * 20;
  const ry = 14 + hash2d(seed + 11) * 14;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((hash2d(seed + 21) - 0.5) * 1.4);

  ctx.fillStyle = 'rgba(22, 38, 18, 0.26)';
  ctx.beginPath();
  ctx.ellipse(4, 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8C8980';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ABA79C';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.18, rx * 0.65, ry * 0.6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Touch of green moss
  ctx.fillStyle = '#538C45';
  ctx.beginPath();
  ctx.arc(rx * 0.35, -ry * 0.2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCountryBarn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number
) {
  const w = 68 + hash2d(seed + 3) * 26;
  const h = 44 + hash2d(seed + 9) * 18;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((hash2d(seed + 17) - 0.5) * 0.12);

  // Shadow
  ctx.fillStyle = 'rgba(20, 34, 16, 0.3)';
  ctx.fillRect(-w * 0.5 + 6, -h * 0.5 + 6, w, h);

  // Bright country red barn roof + sunlit ridge
  ctx.fillStyle = '#A83F32';
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h * 0.5);
  ctx.fillStyle = '#8C3227';
  ctx.fillRect(-w * 0.5, 0, w, h * 0.5);
  ctx.fillStyle = '#F2E7D3';
  ctx.fillRect(-w * 0.5, -1.5, w, 3);
  ctx.strokeStyle = '#542019';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);

  // Silo beside barn
  ctx.fillStyle = '#C9C3B4';
  ctx.beginPath();
  ctx.arc(w * 0.5 + 16, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#757065';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8A949C';
  ctx.beginPath();
  ctx.arc(w * 0.5 + 16, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSignalPost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(-3, -3, 18, 8);
  ctx.fillStyle = '#4B4845';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = '#8F3A32';
  ctx.fillRect(-2, side > 0 ? -18 : 2, 4, 16);
  ctx.fillStyle = '#D98626';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDecals(
  ctx: CanvasRenderingContext2D,
  decals: RenderDecal[],
  viewLeft: number,
  viewRight: number
) {
  for (const d of decals) {
    if (d.x < viewLeft - 60 || d.x > viewRight + 60) continue;
    ctx.save();
    ctx.globalAlpha = d.alpha;
    if (d.kind === 'ichor') {
      ctx.fillStyle = '#323E29';
      ctx.beginPath();
      ctx.ellipse(
        d.x,
        d.y,
        d.radius,
        d.radius * 0.72,
        d.seed * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#12100E';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawObstacles(
  ctx: CanvasRenderingContext2D,
  obstacles: RenderObstacle[]
) {
  for (const obs of obstacles) {
    ctx.save();
    ctx.translate(obs.x, obs.y);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-obs.width / 2 + 4, -obs.height / 2 + 5, obs.width, obs.height);

    if (obs.kind === 'barricade') {
      ctx.fillStyle = obs.hitFlash > 0 ? '#D99E66' : '#4E3A2B';
      ctx.fillRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height);

      ctx.strokeStyle = '#7C583C';
      ctx.lineWidth = 4;
      ctx.strokeRect(-obs.width / 2 + 2, -obs.height / 2 + 2, obs.width - 4, obs.height - 4);

      ctx.strokeStyle = '#B87C2E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-obs.width / 2 + 4, -obs.height / 2 + 6);
      ctx.lineTo(obs.width / 2 - 4, obs.height / 2 - 6);
      ctx.moveTo(obs.width / 2 - 4, -obs.height / 2 + 6);
      ctx.lineTo(-obs.width / 2 + 4, obs.height / 2 - 6);
      ctx.stroke();

      ctx.fillStyle = '#8F969C';
      for (let sy = -obs.height / 2 + 8; sy <= obs.height / 2 - 8; sy += 14) {
        ctx.beginPath();
        ctx.moveTo(-obs.width / 2, sy - 4);
        ctx.lineTo(-obs.width / 2 - 9, sy);
        ctx.lineTo(-obs.width / 2, sy + 4);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = obs.hitFlash > 0 ? '#FFE29E' : '#73532B';
      ctx.fillRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height);
      ctx.strokeStyle = '#E89020';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-obs.width / 2 + 1, -obs.height / 2 + 1, obs.width - 2, obs.height - 2);

      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillRect(-2, -6, 4, 12);
    }

    if (obs.hp < obs.maxHp) {
      const ratio = Math.max(0, obs.hp / obs.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-22, -obs.height / 2 - 11, 44, 5);
      ctx.fillStyle = obs.kind === 'crate' ? '#F2C14E' : '#E05A3A';
      ctx.fillRect(-21, -obs.height / 2 - 10, 42 * ratio, 3);
    }

    ctx.restore();
  }
}

function drawCoins(
  ctx: CanvasRenderingContext2D,
  coins: RenderCoin[],
  time: number
) {
  for (const c of coins) {
    const pulse = 1 + Math.sin(time * 8 + c.bobPhase) * 0.12;
    const r = (c.value >= 15 ? 7.5 : 5.8) * pulse;
    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.fillStyle = 'rgba(242, 184, 48, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D6891B';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F7C95C';
    ctx.beginPath();
    ctx.arc(-0.7, -0.7, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF3C4';
    ctx.fillRect(-1.2, -r * 0.45, 2.4, r * 0.9);
    ctx.restore();
  }
}

function drawZombies(ctx: CanvasRenderingContext2D, zombies: RenderZombie[]) {
  for (const z of zombies) {
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.angle);

    const wobble = Math.sin(z.walkPhase) * 2.5;
    const armReach =
      z.radius * 0.85 + Math.sin(z.walkPhase * 1.2) * 3 + z.attackSwing * 7;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, z.radius * 1.05, z.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    let skinColor = '#6E825E';
    let clothColor = '#3E3935';
    let eyeColor = '#E64B3C';

    if (z.kind === 'runner') {
      skinColor = '#8A6F68';
      clothColor = '#4D2B28';
      eyeColor = '#FF5533';
    } else if (z.kind === 'spitter') {
      skinColor = '#669454';
      clothColor = '#2E402B';
      eyeColor = '#B5FF4D';
    } else if (z.kind === 'brute') {
      skinColor = '#5E6E58';
      clothColor = '#343638';
      eyeColor = '#FF8C24';
    } else if (z.kind === 'boss') {
      skinColor = '#53624D';
      clothColor = '#2C2624';
      eyeColor = '#FF3824';
    }

    if (z.hitFlash > 0) {
      skinColor = '#F3EAD8';
      clothColor = '#D9CBB4';
    }

    ctx.strokeStyle = skinColor;
    ctx.lineWidth = z.kind === 'boss' ? 9 : z.kind === 'brute' ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -z.radius * 0.65);
    ctx.lineTo(armReach, -z.radius * 0.42 + wobble * 0.5);
    ctx.moveTo(2, z.radius * 0.65);
    ctx.lineTo(armReach, z.radius * 0.42 - wobble * 0.5);
    ctx.stroke();

    ctx.fillStyle = clothColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius * 0.72, z.radius * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    if (z.kind === 'brute' || z.kind === 'boss') {
      ctx.fillStyle = z.hitFlash > 0 ? '#E8D9C0' : '#575B5E';
      ctx.strokeStyle = '#232527';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-1, -z.radius * 0.68, z.radius * 0.42, z.radius * 0.34, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-1, z.radius * 0.68, z.radius * 0.42, z.radius * 0.34, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (z.kind === 'spitter') {
      ctx.fillStyle = '#9BE83B';
      ctx.beginPath();
      ctx.arc(-z.radius * 0.32, -5, 5, 0, Math.PI * 2);
      ctx.arc(-z.radius * 0.32, 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(z.radius * 0.24, wobble * 0.25, z.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eyeColor;
    const eyeX = z.radius * 0.55;
    const eyeSpread = z.radius * 0.22;
    ctx.beginPath();
    ctx.arc(eyeX, -eyeSpread, z.kind === 'boss' ? 3.2 : 1.7, 0, Math.PI * 2);
    ctx.arc(eyeX, eyeSpread, z.kind === 'boss' ? 3.2 : 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (z.hp < z.maxHp) {
      const barW = Math.max(24, z.radius * 2.1);
      const ratio = Math.max(0, z.hp / z.maxHp);
      ctx.fillStyle = 'rgba(12, 10, 9, 0.78)';
      ctx.fillRect(z.x - barW / 2, z.y - z.radius - 11, barW, 4.5);
      ctx.fillStyle = z.kind === 'boss' ? '#F25238' : '#D94B38';
      ctx.fillRect(z.x - barW / 2 + 1, z.y - z.radius - 10, (barW - 2) * ratio, 2.5);
    }
  }
}

/**
 * Draws the entire train consist: coupled cargo wagons (behind), optional Caledonian 812 coal tender,
 * and the active armored locomotive (E2, E1 gray, Caledonian 812, or GWR Pannier Tank).
 */
function drawTrainConsist(
  ctx: CanvasRenderingContext2D,
  train: RenderTrain,
  time: number
) {
  const loco = LOCOMOTIVES[train.locomotiveId];
  let tailAttachX = train.x - 86;

  // 1. Optional coupled 6-wheel Coal Tender (Caledonian 812 & Black V)
  if (loco.hasTender) {
    const tenderCenterX = tailAttachX - 48;
    drawCaledonianTender(
      ctx,
      tenderCenterX,
      train.y,
      train.wheelPhase,
      train.hitFlash,
      loco.primaryColor,
      loco.trimColor
    );
    tailAttachX = tenderCenterX - 46;
  }

  // 2. Dynamic Coupled Freight Cars (1 car per active cargo contract!)
  const carLength = 104;
  const carGap = 16;
  for (let i = 0; i < train.cargoCars.length; i++) {
    const car = train.cargoCars[i];
    const swayY =
      Math.abs(train.vx) > 12
        ? Math.sin(train.wheelPhase * 0.7 - i * 1.3) * 1.15
        : 0;
    const carCenterX = tailAttachX - carGap * 0.5 - carLength * 0.5;
    // Draw steel coupling drawbar & chains linking to car/locomotive ahead
    drawCouplerLink(ctx, tailAttachX + 4, carCenterX + carLength * 0.5 - 2, swayY * 0.5);
    drawCargoCar(ctx, carCenterX, train.y + swayY, car, train.upgrades.boilerArmor, i);
    tailAttachX = carCenterX - carLength * 0.5 - carGap * 0.5;
  }

  // 3. Lead Locomotive with all 9 armored upgrades
  drawLeadLocomotive(ctx, train, time);

  // 4. Rear Crimson Tail-Lantern housing on the back of the last car (or locomotive)
  const tailX =
    train.cargoCars.length > 0 || loco.hasTender ? tailAttachX + 5 : train.x - 84;
  ctx.save();
  ctx.translate(tailX, train.y);
  ctx.fillStyle = '#252629';
  ctx.fillRect(-4, -5, 5, 10);
  ctx.fillStyle = train.lightsOn ? '#FF4D4D' : '#6A2525';
  ctx.beginPath();
  ctx.arc(-3.5, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCouplerLink(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  rearX: number,
  midY: number
) {
  ctx.save();
  ctx.strokeStyle = '#1E2023';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(frontX, 0);
  ctx.lineTo(rearX, midY);
  ctx.stroke();

  ctx.strokeStyle = '#757C82';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(frontX, 0);
  ctx.lineTo(rearX, midY);
  ctx.stroke();
  ctx.restore();
}

function drawCaledonianTender(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wheelPhase: number,
  hitFlash: number,
  primaryColor: string,
  trimColor: string
) {
  ctx.save();
  ctx.translate(x, y);

  // Coupler bar to tender engine cab
  drawCouplerLink(ctx, 48, 36, 0);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  roundRect(ctx, -44, -31, 90, 68, 5);
  ctx.fill();

  // Rear crimson buffer beam + buffers
  ctx.fillStyle = '#9B2E29';
  ctx.fillRect(-45, -30, 7, 60);
  drawBuffer(ctx, -47, -20, -1);
  drawBuffer(ctx, -47, 20, -1);

  // Steel running frame
  ctx.fillStyle = '#202326';
  roundRect(ctx, -40, -30, 82, 60, 3);
  ctx.fill();

  // Subtle axle wheel caps peeking out
  const wJitter = Math.sin(wheelPhase) * 1.2;
  ctx.fillStyle = '#6B7278';
  for (const wx of [-24, 0, 24]) {
    ctx.fillRect(wx - 4, -32 + wJitter * 0.2, 8, 3);
    ctx.fillRect(wx - 4, 29 - wJitter * 0.2, 8, 3);
  }

  // Livery-matched tender tank walls
  ctx.fillStyle = hitFlash > 0 ? '#7CA6DB' : primaryColor;
  roundRect(ctx, -38, -28, 76, 56, 3);
  ctx.fill();
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-35, -25, 70, 50);

  // Deep coal trough piled high with anthracite coal
  ctx.fillStyle = '#151618';
  ctx.fillRect(-30, -20, 60, 40);
  const lumps = [
    [-20, -11], [-8, -14], [6, -12], [19, -9],
    [-22, 2], [-10, 0], [3, -2], [17, 4],
    [-16, 12], [-2, 13], [12, 11], [22, 13],
  ];
  for (const [cx, cy] of lumps) {
    ctx.fillStyle = '#2D3034';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCargoCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  car: RenderCargoCar,
  armorLevel: number,
  index: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  roundRect(ctx, -50, -29, 104, 64, 5);
  ctx.fill();

  // Front & rear buffers
  ctx.fillStyle = '#52342C';
  ctx.fillRect(-53, -28, 6, 56);
  ctx.fillRect(47, -28, 6, 56);
  drawBuffer(ctx, -55, -19, -1);
  drawBuffer(ctx, -55, 19, -1);
  drawBuffer(ctx, 55, -19, 1);
  drawBuffer(ctx, 55, 19, 1);

  // Heavy wooden flatbed wagon frame
  ctx.fillStyle = '#33281E';
  roundRect(ctx, -49, -28, 98, 56, 3);
  ctx.fill();
  ctx.strokeStyle = '#1C1611';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Planked timber deck
  ctx.strokeStyle = 'rgba(20, 15, 11, 0.5)';
  ctx.lineWidth = 1;
  for (let px = -42; px <= 42; px += 12) {
    ctx.beginPath();
    ctx.moveTo(px, -26);
    ctx.lineTo(px, 26);
    ctx.stroke();
  }

  // Optional side steel armor rails when boilerArmor >= 2
  if (armorLevel >= 2) {
    ctx.fillStyle = '#4B5056';
    ctx.fillRect(-46, -30, 92, 4);
    ctx.fillRect(-46, 26, 92, 4);
  }

  const nameLower = car.goodsName.toLowerCase();
  if (car.isCureCar) {
    // Glowing Emerald Cryo-Cure Containment Tank Car
    ctx.fillStyle = '#1E2D2A';
    roundRect(ctx, -44, -23, 88, 46, 6);
    ctx.fill();
    ctx.strokeStyle = '#6BE694';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Pressurized glass cryo cylinder with luminous emerald vaccine serum
    const serumGrad = ctx.createLinearGradient(0, -17, 0, 17);
    serumGrad.addColorStop(0, '#A8FFD0');
    serumGrad.addColorStop(0.45, '#3BE68A');
    serumGrad.addColorStop(1, '#148554');
    ctx.fillStyle = serumGrad;
    roundRect(ctx, -34, -15, 68, 30, 12);
    ctx.fill();

    // Specular glass highlight + brass containment ribs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    roundRect(ctx, -28, -11, 56, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#D4A84F';
    for (const rx of [-22, 0, 22]) {
      ctx.fillRect(rx - 2.5, -18, 5, 36);
    }

    // Center white medical cross emblem
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -2.5, 14, 5);
    ctx.fillRect(-2.5, -7, 5, 14);
  } else if (car.fromHopeTown || nameLower.includes('relief') || nameLower.includes('medical') || nameLower.includes('herb')) {
    // HopeTown / Medical Relief Wagon — white/teal strapped relief crates with green cross
    for (const cx of [-26, 6]) {
      ctx.fillStyle = '#D2D6D0';
      ctx.fillRect(cx - 14, -20, 28, 40);
      ctx.strokeStyle = '#3B6E6A';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 14, -20, 28, 40);
      ctx.fillStyle = '#3C9A6E';
      ctx.fillRect(cx - 6, -2.5, 12, 5);
      ctx.fillRect(cx - 2.5, -6, 5, 12);
    }
  } else if (nameLower.includes('timber')) {
    // Milled timber logs strapped down with iron chains
    for (let ly = -18; ly <= 14; ly += 8) {
      ctx.fillStyle = ly % 16 === 0 ? '#8C6239' : '#734E2B';
      ctx.fillRect(-42, ly, 84, 6.5);
    }
    ctx.fillStyle = '#26292C';
    ctx.fillRect(-24, -21, 4, 42);
    ctx.fillRect(20, -21, 4, 42);
  } else if (nameLower.includes('coal') || nameLower.includes('ingot')) {
    // Coal / Iron Ingot Hopper Car
    ctx.fillStyle = '#252629';
    ctx.fillRect(-42, -22, 84, 44);
    ctx.fillStyle = nameLower.includes('ingot') ? '#7B848C' : '#18191B';
    ctx.fillRect(-38, -18, 76, 36);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = nameLower.includes('ingot') ? '#9EA7AF' : '#323438';
      ctx.fillRect(-34 + (i % 4) * 18, i < 4 ? -14 : 3, 14, 11);
    }
  } else if (nameLower.includes('water') || nameLower.includes('oil') || nameLower.includes('cask')) {
    // Barrel / Tanker Cask Flatbed
    const barrelColor = nameLower.includes('oil') ? '#383A3E' : '#3C6478';
    for (const bx of [-30, -10, 10, 30]) {
      for (const by of [-11, 11]) {
        ctx.fillStyle = barrelColor;
        ctx.beginPath();
        ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C89947';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  } else {
    // Canvas-tarped Freight Crates & Brass Cargo Boxes
    ctx.fillStyle = index % 2 === 0 ? '#6E5A3E' : '#5E4B3B';
    roundRect(ctx, -40, -21, 80, 42, 4);
    ctx.fill();
    ctx.strokeStyle = '#33281E';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Rope lashings across tarp
    ctx.strokeStyle = '#D9B872';
    ctx.lineWidth = 1.4;
    for (const rx of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.moveTo(rx, -21);
      ctx.lineTo(rx, 21);
      ctx.stroke();
    }
  }

  // Compact destination stenciled tag on car side
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(20, 18, 16, 0.78)';
  const tag = car.destinationName.split(' ')[0].toUpperCase();
  const tw = ctx.measureText(tag).width + 10;
  ctx.fillRect(-tw * 0.5, -39, tw, 13);
  ctx.fillStyle = car.fromHopeTown ? '#82ECE4' : '#F5BE49';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, 0, -32.2);

  ctx.restore();
}

/**
 * Draws the player's active locomotive (E2, E1 Gray, Caledonian 812, or GWR Pannier Tank)
 * plus all 9 armored dreadnought visual upgrades!
 */
function drawLeadLocomotive(
  ctx: CanvasRenderingContext2D,
  train: RenderTrain,
  time: number
) {
  const loco = LOCOMOTIVES[train.locomotiveId];
  const isE1 = train.locomotiveId === 'e1';
  const is812 = train.locomotiveId === 'caledonian_812';
  const isPannier = train.locomotiveId === 'pannier_tank';
  const isBlackV = train.locomotiveId === 'black_v';
  const isTender = is812 || isBlackV;

  ctx.save();
  ctx.translate(train.x, train.y);

  // Expanding pressurized Steam Blast shockwave if active
  if (train.steamBlastTimer > 0) {
    const p = 1 - train.steamBlastTimer / 0.55;
    const r = 40 + p * train.steamBlastRadius;
    ctx.save();
    ctx.strokeStyle = `rgba(235, 240, 238, ${(1 - p) * 0.75})`;
    ctx.lineWidth = 14 * (1 - p) + 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(232, 186, 120, ${(1 - p) * 0.14})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle daytime headlamp spill (full high-beam volumetric cut-out runs in lighting pass)
  if (train.lightsOn) {
    ctx.save();
    const beamLen = 360 + train.upgrades.steamBoiler * 30;
    const beamGrad = ctx.createLinearGradient(76, 0, 76 + beamLen, 0);
    beamGrad.addColorStop(0, 'rgba(255, 232, 168, 0.30)');
    beamGrad.addColorStop(0.55, 'rgba(255, 208, 122, 0.10)');
    beamGrad.addColorStop(1, 'rgba(255, 190, 96, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(76, -15);
    ctx.lineTo(76 + beamLen, -130);
    ctx.lineTo(76 + beamLen, 130);
    ctx.lineTo(76, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Active Flamethrower Sponson Cones (under/beside hull)
  if (train.upgrades.flameSponsons > 0 && train.flameActiveTimer > 0) {
    drawFlameCones(ctx, train.upgrades.flameSponsons, time);
  }

  // Locomotive grounded drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  roundRect(ctx, -84, -36, 176, 82, 8);
  ctx.fill();

  // Oscillating 0-6-0 coupling rods peeking beneath side running boards
  const rodOffset = Math.cos(train.wheelPhase) * 6;
  ctx.fillStyle = '#757B80';
  ctx.fillRect(-44 + rodOffset, -37, 94, 3);
  ctx.fillRect(-44 - rodOffset, 34, 94, 3);

  // Saw-Skirt & Iron Cage (reactiveSpikes upgrade — under/outer perimeter!)
  if (train.upgrades.reactiveSpikes > 0) {
    drawReactiveSawSkirt(ctx, train.upgrades.reactiveSpikes, time);
  }

  // Rear & Front Buffer Beams
  ctx.fillStyle = isE1 ? '#6E2724' : '#9B2E29';
  ctx.fillRect(-84, -32, 8, 64);
  drawBuffer(ctx, -86, -21, -1);
  drawBuffer(ctx, -86, 21, -1);

  ctx.fillStyle = '#B3352F';
  ctx.fillRect(74, -33, 9, 66);
  drawBuffer(ctx, 85, -21, 1);
  drawBuffer(ctx, 85, 21, 1);
  ctx.fillStyle = '#36383B';
  ctx.fillRect(83, -3, 7, 6);

  // Spiked Steel Ram Plow / Cowcatcher
  if (train.upgrades.ramPlow > 0) {
    drawRamPlow(ctx, train.upgrades.ramPlow);
  }

  // Voltaic Shockwave Bumper Arc Coils on front buffer beam
  if (train.upgrades.shockBumper > 0) {
    const pulse = 0.55 + Math.sin(time * 14) * 0.35;
    ctx.save();
    ctx.strokeStyle = `rgba(116, 228, 255, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(86, -30);
    ctx.quadraticCurveTo(98, 0, 86, 30);
    ctx.stroke();
    if (train.shockwaveTimer > 0) {
      const p = 1 - train.shockwaveTimer / 0.45;
      ctx.strokeStyle = `rgba(130, 232, 255, ${(1 - p) * 0.85})`;
      ctx.lineWidth = 9 * (1 - p) + 2;
      ctx.beginPath();
      ctx.arc(88, 0, 35 + p * 165, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Full-length steel running plate (footplate)
  ctx.fillStyle = '#232527';
  roundRect(ctx, -78, -33, 154, 66, 4);
  ctx.fill();
  ctx.strokeStyle = isBlackV ? '#C9382E' : is812 ? '#B3352F' : '#3F4347';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const primary = train.hitFlash > 0 ? '#A9C8CC' : loco.primaryColor;
  const secondary = train.hitFlash > 0 ? '#7EA3A8' : loco.secondaryColor;
  const trim = loco.trimColor;

  // ---- BODYWORK BY LOCOMOTIVE CLASS ----
  if (!isTender) {
    // Tank Locomotives: E2 (long side tanks), E1 (compact gray side tanks), Pannier (elevated boxed pannier tanks)
    const tankStartX = isE1 ? -14 : isPannier ? -18 : -20;
    const tankLen = isE1 ? 60 : isPannier ? 66 : 74;
    const tankW = isPannier ? 19 : 17;

    for (const side of [-1, 1]) {
      const ty = side < 0 ? -31 : 31 - tankW;
      ctx.fillStyle = primary;
      ctx.fillRect(tankStartX, ty, tankLen, tankW);

      // Shaded outer panel
      ctx.fillStyle = secondary;
      ctx.fillRect(tankStartX, side < 0 ? ty : ty + tankW - 5, tankLen, 5);

      // Livery lining stripe
      ctx.strokeStyle = trim;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(tankStartX + 2, ty + 2, tankLen - 4, tankW - 4);
      ctx.globalAlpha = 1;

      // Water filler hatch
      ctx.fillStyle = '#26292B';
      ctx.fillRect(tankStartX + tankLen - 22, ty + 4, 13, 9);
      ctx.fillStyle = trim;
      ctx.fillRect(tankStartX + tankLen - 20, ty + 5.5, 9, 6);

      // Pannier Tank extra top handrail & reinforcement straps
      if (isPannier) {
        ctx.fillStyle = '#182A1E';
        ctx.fillRect(tankStartX + 12, ty + 1, 3, tankW - 2);
        ctx.fillRect(tankStartX + 36, ty + 1, 3, tankW - 2);
      }
    }
  } else {
    // Tender Locomotives (Caledonian 812 & Black V): Open splasher arches flanking sleek express boiler
    for (const side of [-1, 1]) {
      const sy = side < 0 ? -30 : 21;
      ctx.fillStyle = primary;
      roundRect(ctx, -16, sy, 62, 9, 3);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // ---- CYLINDRICAL BOILER & DARK IRON SMOKEBOX ----
  const boilerW = isBlackV ? 38 : is812 ? 36 : 31;
  const boilerGrad = ctx.createLinearGradient(0, -boilerW * 0.5, 0, boilerW * 0.5);
  boilerGrad.addColorStop(0, secondary);
  boilerGrad.addColorStop(0.45, primary);
  boilerGrad.addColorStop(1, '#1A1E22');
  ctx.fillStyle = train.hitFlash > 0 ? '#A9C8CC' : boilerGrad;
  ctx.fillRect(-24, -boilerW * 0.5, 72, boilerW);

  // Boiler strap bands
  ctx.fillStyle = trim;
  ctx.fillRect(4, -boilerW * 0.5, 3, boilerW);
  ctx.fillRect(24, -boilerW * 0.5, 3, boilerW);
  ctx.fillRect(40, -boilerW * 0.5, 3, boilerW);

  // Forward Black Iron Smokebox
  const smokeGrad = ctx.createLinearGradient(0, -18, 0, 18);
  smokeGrad.addColorStop(0, '#1B1D1F');
  smokeGrad.addColorStop(0.45, '#3C4045');
  smokeGrad.addColorStop(1, '#151719');
  ctx.fillStyle = smokeGrad;
  roundRect(ctx, 44, -17.5, 30, 35, 4);
  ctx.fill();
  ctx.strokeStyle = '#4B5056';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Black V aerodynamic gloss-black & crimson-lined smoke deflectors flanking the smokebox
  if (isBlackV) {
    for (const side of [-1, 1]) {
      const dy = side < 0 ? -27 : 20.5;
      ctx.fillStyle = '#14161A';
      roundRect(ctx, 43, dy, 30, 6.5, 2);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Smokebox nose boss
  ctx.fillStyle = '#2A2D30';
  ctx.beginPath();
  ctx.ellipse(74, 0, 4.5, 12, 0, -Math.PI / 2, Math.PI / 2);
  ctx.fill();

  // Central Steam Dome (GWR Pannier gets iconic polished brass safety-valve bonnet!)
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(24, 2, 10.5, 0, Math.PI * 2);
  ctx.fill();
  if (isPannier) {
    const brassGrad = ctx.createRadialGradient(22, -2, 2, 24, 0, 10);
    brassGrad.addColorStop(0, '#FFE499');
    brassGrad.addColorStop(0.6, '#C9963B');
    brassGrad.addColorStop(1, '#6E4C1B');
    ctx.fillStyle = brassGrad;
  } else {
    const domeGrad = ctx.createRadialGradient(22, -2, 2, 24, 0, 10);
    domeGrad.addColorStop(0, '#B2BEC6');
    domeGrad.addColorStop(0.5, primary);
    domeGrad.addColorStop(1, secondary);
    ctx.fillStyle = domeGrad;
  }
  ctx.beginPath();
  ctx.arc(24, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Brass safety valves
  ctx.fillStyle = '#D9A74E';
  ctx.beginPath();
  ctx.arc(4, -3.5, 3, 0, Math.PI * 2);
  ctx.arc(4, 3.5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Tall Smokebox Chimney Stack
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(59, 3, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#24272A';
  ctx.beginPath();
  ctx.arc(58, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(58, 0, 8.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0F1012';
  ctx.beginPath();
  ctx.arc(58, 0, 5.4, 0, Math.PI * 2);
  ctx.fill();
  const emberPulse = 0.45 + Math.sin(time * 10) * 0.25 + train.upgrades.steamBoiler * 0.1;
  ctx.fillStyle = `rgba(242, 128, 36, ${Math.min(0.95, emberPulse)})`;
  ctx.beginPath();
  ctx.arc(58, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Front Main Headlamp + Twin Buffer-Beam Marker Lamps
  ctx.fillStyle = '#26282B';
  ctx.fillRect(72, -6, 6.5, 12);
  ctx.fillStyle = train.lightsOn ? '#FFF4C8' : '#786D58';
  ctx.fillRect(76.5, -4.5, 2.8, 9);

  // Twin brass buffer-beam lamps (port & starboard front)
  for (const ly of [-23, 23]) {
    ctx.fillStyle = '#2B2D30';
    ctx.fillRect(75, ly - 3.5, 5, 7);
    ctx.fillStyle = train.lightsOn ? '#FFE296' : '#6A6252';
    ctx.beginPath();
    ctx.arc(80, ly, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- CAB & REAR BUNKER ----
  if (!isTender) {
    // Tank engine rear coal bunker (-76 to -52)
    ctx.fillStyle = secondary;
    ctx.fillRect(-76, -28, 25, 56);
    ctx.fillStyle = '#18191B';
    ctx.fillRect(-73, -23, 19, 46);
    const coalPositions = [
      [-69, -17], [-62, -12], [-68, -4], [-60, 2], [-69, 9], [-61, 15], [-66, 18],
    ];
    for (const [cx, cy] of coalPositions) {
      ctx.fillStyle = '#2D2E30';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (train.upgrades.steamBoiler >= 2) {
      ctx.fillStyle = `rgba(245, 130, 35, ${0.35 + Math.sin(time * 9) * 0.15})`;
      ctx.beginPath();
      ctx.arc(-64, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Tender engine rear footplate walkway connecting to tender (812 & Black V)
    ctx.fillStyle = '#2B2E32';
    ctx.fillRect(-78, -24, 26, 48);
  }

  // Firebox glow
  const fireboxAlpha = 0.35 + Math.sin(time * 12) * 0.1;
  ctx.fillStyle = `rgba(248, 140, 36, ${fireboxAlpha})`;
  ctx.fillRect(-24, -14, 7, 28);

  // Cab Roof (-53 to -16)
  const roofGrad = ctx.createLinearGradient(0, -30, 0, 30);
  roofGrad.addColorStop(0, '#2B2E32');
  roofGrad.addColorStop(0.5, isE1 ? '#6A7078' : '#4A4E54');
  roofGrad.addColorStop(1, '#26292D');
  ctx.fillStyle = train.hitFlash > 0 ? '#9EA4AA' : roofGrad;
  roundRect(ctx, -53, -30, 37, 60, 3);
  ctx.fill();
  ctx.strokeStyle = '#191B1E';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#626870';
  ctx.fillRect(-52, -29, 35, 2.5);
  ctx.fillRect(-52, 26.5, 35, 2.5);

  // ---- RIVETED DREADNOUGHT BOILER ARMOR PLATING ----
  if (train.upgrades.boilerArmor > 0) {
    drawBoilerArmor(ctx, train.upgrades.boilerArmor);
  }

  // ---- FLAMETHROWER SPONSONS (Fuel tanks + nozzles on flanks) ----
  if (train.upgrades.flameSponsons > 0) {
    drawFlameSponsonsHardware(ctx, train.upgrades.flameSponsons);
  }

  // ---- BOILER ARC TESLA SPIRE ----
  if (train.upgrades.teslaCoil > 0) {
    drawTeslaSpire(ctx, 24, 0, train.upgrades.teslaCoil, time);
  }

  // ---- FOREDECK SIEGE HOWITZER ----
  if (train.upgrades.siegeMortar > 0) {
    drawSiegeHowitzer(ctx, 48, 0, train.siegeAngle, train.upgrades.siegeMortar, train.siegeFlash);
  }

  // ---- SIDE-TANK AUTO-TURRETS ----
  if (train.upgrades.tankTurrets >= 1) {
    drawSideTurret(ctx, 10, -24, train.portTurretAngle, train.upgrades.tankTurrets, train.portFlash);
  }
  if (train.upgrades.tankTurrets >= 2) {
    drawSideTurret(ctx, 10, 24, train.starboardTurretAngle, train.upgrades.tankTurrets, train.starboardFlash);
  }

  // ---- PANNIER TANK BUILT-IN EXTRA TWIN NOSE CANNONS ----
  if (loco.extraArmament) {
    drawSideTurret(ctx, 48, -24, train.nosePortAngle, 4, train.nosePortFlash);
    drawSideTurret(ctx, 48, 24, train.noseStarboardAngle, 4, train.noseStarboardFlash);
  }

  // ---- CAB ROOF AUTOCANNON / FLAK TURRET ----
  if (train.upgrades.cabFlak > 0) {
    drawCabFlakTurret(ctx, -63, 0, train.flakAngle, train.upgrades.cabFlak, train.flakFlash);
  }

  // ---- SIDE SALVO ROCKET PODS ----
  if (train.upgrades.rocketBattery > 0) {
    for (const side of [-1, 1]) {
      const py = side < 0 ? -38 : 28;
      ctx.fillStyle = '#33383E';
      ctx.fillRect(-52, py, 24, 10);
      ctx.strokeStyle = train.upgrades.rocketBattery >= 12 ? '#F5BE49' : '#D95B38';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-52, py, 24, 10);
      ctx.fillStyle = train.rocketFlash > 0 ? '#FFE28A' : '#E87A35';
      for (let rx = -48; rx <= -34; rx += 6) {
        ctx.fillRect(rx, py + 2.5, 4, 5);
      }
    }
  }

  // ---- AUTO-WELD HULL REGENERATOR DRONE / PIPES ----
  if (train.upgrades.repairDrone > 0) {
    const orbit = time * 2.8;
    const dx = -12 + Math.cos(orbit) * 32;
    const dy = Math.sin(orbit) * 44;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = 'rgba(107, 230, 148, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3C9A6E';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9FFE8';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- TWIN ROOF ROTARY GATLING BUNKERS ----
  if (train.upgrades.gatlingBunker > 0) {
    for (const gy of [-17, 17]) {
      ctx.save();
      ctx.translate(-22, gy);
      ctx.fillStyle = '#24272B';
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = train.upgrades.gatlingBunker >= 15 ? '#F5BE49' : '#9AA4AD';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.rotate(train.gatlingAngle);
      ctx.fillStyle = '#525860';
      ctx.fillRect(2, -3.5, 16, 2);
      ctx.fillRect(2, -0.8, 16, 1.6);
      ctx.fillRect(2, 1.6, 16, 2);
      if (train.gatlingFlash > 0) {
        ctx.fillStyle = '#FFE48A';
        ctx.beginPath();
        ctx.arc(21, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ---- SPINAL MAGNETIC RAILGUN CANNON ----
  if (train.upgrades.railgunCannon > 0) {
    ctx.save();
    ctx.translate(6, 0);
    ctx.fillStyle = '#1E2329';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6CE4FF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.rotate(train.railgunAngle);
    ctx.fillStyle = '#2B343D';
    ctx.fillRect(-7, -5.5, 36, 3.2);
    ctx.fillRect(-7, 2.3, 36, 3.2);
    ctx.fillStyle = train.railgunFlash > 0 ? '#FFFFFF' : '#78E8FF';
    ctx.fillRect(-2, -1.8, 30, 3.6);
    ctx.restore();
  }

  // ---- HEAVY COUPLING / MAGNETIC FREIGHT TRIM ----
  if (train.upgrades.freightBooster > 0) {
    ctx.strokeStyle = 'rgba(245, 190, 73, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-82, -34, 8, 68);
  }

  // ---- PLAYER ENGINEER IN CAB ROOF HATCH ----
  drawEngineerGunner(
    ctx,
    -35,
    0,
    train.aimAngle,
    train.activeWeapon,
    train.recoil,
    train.muzzleFlash
  );

  ctx.restore();
}

function drawReactiveSawSkirt(
  ctx: CanvasRenderingContext2D,
  level: number,
  time: number
) {
  ctx.save();
  // Heavy iron cage bars projecting outward from chassis flanks
  ctx.strokeStyle = level >= 5 ? '#E89020' : '#7B828A';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-82, -39, 162, 78);

  // Spinning buzzsaw / toothed fender blades along both flanks
  const spin = time * (9 + level * 2.5);
  const bladeCount = level >= 3 ? 3 : 2;
  const xs = bladeCount === 3 ? [-52, 0, 50] : [-30, 36];
  for (const bx of xs) {
    for (const by of [-40, 40]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(by < 0 ? spin : -spin);
      ctx.fillStyle = level >= 4 ? '#D69436' : '#A6ADB5';
      const teeth = 8;
      const rOuter = 9 + level * 0.9;
      const rInner = 5.5;
      ctx.beginPath();
      for (let t = 0; t < teeth * 2; t++) {
        const a = (t / (teeth * 2)) * Math.PI * 2;
        const r = t % 2 === 0 ? rOuter : rInner;
        if (t === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#24272A';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawFlameSponsonsHardware(ctx: CanvasRenderingContext2D, level: number) {
  ctx.save();
  for (const side of [-1, 1]) {
    const sy = side < 0 ? -36 : 28;
    // Armored red/brass coal-oil fuel canister
    ctx.fillStyle = '#8C2F23';
    roundRect(ctx, -18, sy, 22, 8, 2);
    ctx.fill();
    ctx.strokeStyle = '#C99645';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Twin flame projector nozzle pointing outward
    ctx.fillStyle = '#363A3E';
    ctx.fillRect(-10, side < 0 ? -43 : 35, 8, 8);
    ctx.fillStyle = level >= 4 ? '#FF9E30' : '#D97B29';
    ctx.fillRect(-9, side < 0 ? -45 : 42, 6, 3);
  }
  ctx.restore();
}

function drawFlameCones(
  ctx: CanvasRenderingContext2D,
  level: number,
  time: number
) {
  const reach = 135 + level * 24;
  const flicker = 0.85 + Math.sin(time * 38) * 0.15;
  ctx.save();
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(-6, side * 42, -6, side * (42 + reach));
    grad.addColorStop(0, 'rgba(255, 240, 160, 0.85)');
    grad.addColorStop(0.45, 'rgba(255, 130, 36, 0.55)');
    grad.addColorStop(1, 'rgba(220, 48, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-14, side * 42);
    ctx.lineTo(-78 * flicker, side * (42 + reach * flicker));
    ctx.lineTo(66 * flicker, side * (42 + reach * flicker));
    ctx.lineTo(2, side * 42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTeslaSpire(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  level: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);
  const glow = 0.45 + Math.sin(time * 16) * 0.25;

  // Ambient electric corona
  const rad = 16 + level * 2.5;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rad);
  g.addColorStop(0, `rgba(140, 232, 255, ${glow})`);
  g.addColorStop(1, 'rgba(90, 200, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();

  // Copper coil rings
  ctx.fillStyle = '#2B2E32';
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D4823B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
  ctx.stroke();

  // Bright cyan-white insulator orb
  ctx.fillStyle = level >= 5 ? '#FFF3B0' : '#9BE8FF';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSiegeHowitzer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  level: number,
  flash: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Heavy dark-iron octagonal artillery casemate ring
  ctx.fillStyle = '#1E2023';
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = level >= 5 ? '#F5BE49' : '#737B84';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.rotate(angle);
  // Thick recoil cradle & stubby mortar barrel
  ctx.fillStyle = '#3B4046';
  ctx.fillRect(-10, -8.5, 19, 17);
  ctx.fillStyle = '#222528';
  ctx.fillRect(6, -5.5, 20 + level * 1.4, 11);
  // Brass muzzle brake band
  ctx.fillStyle = '#D99634';
  ctx.fillRect(21 + level * 1.4, -6.5, 4.5, 13);

  if (flash > 0) {
    ctx.fillStyle = '#FFA43B';
    ctx.beginPath();
    ctx.arc(32, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7CC';
    ctx.beginPath();
    ctx.arc(30, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLightningArcs(
  ctx: CanvasRenderingContext2D,
  arcs: RenderLightningArc[]
) {
  for (const arc of arcs) {
    if (arc.points.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Outer cyan glow
    ctx.strokeStyle = `rgba(110, 224, 255, ${arc.alpha * 0.55})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(arc.points[0].x, arc.points[0].y);
    for (let i = 1; i < arc.points.length; i++) {
      ctx.lineTo(arc.points[i].x, arc.points[i].y);
    }
    ctx.stroke();

    // Inner white-hot bolt core
    ctx.strokeStyle = `rgba(240, 252, 255, ${arc.alpha})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawBuffer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number
) {
  ctx.fillStyle = '#4B4F54';
  ctx.fillRect(dir > 0 ? x - 3 : x - 2, y - 3, 5, 6);
  ctx.fillStyle = '#8C9298';
  ctx.fillRect(dir > 0 ? x + 1 : x - 4, y - 6, 3, 12);
}

function drawRamPlow(ctx: CanvasRenderingContext2D, level: number) {
  const tipX = 104 + level * 7;
  const wingY = 36 + level * 3;

  ctx.fillStyle = level >= 5 ? '#3E3830' : '#4A4D52';
  ctx.beginPath();
  ctx.moveTo(81, -wingY);
  ctx.lineTo(tipX, 0);
  ctx.lineTo(81, wingY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = level >= 5 ? '#F5BE49' : '#25272A';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.strokeStyle = '#7E848A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(82, -wingY * 0.65);
  ctx.lineTo(tipX - 8, 0);
  ctx.lineTo(82, wingY * 0.65);
  ctx.stroke();

  const spikes = 2 + level;
  ctx.fillStyle = level >= 4 ? '#F5BE49' : level >= 3 ? '#D68928' : '#A6ADB3';
  for (let i = 1; i <= spikes; i++) {
    const t = i / (spikes + 1);
    const sx = 81 + (tipX - 81) * t;
    const sy = wingY * (1 - t);
    ctx.beginPath();
    ctx.moveTo(sx - 3, -sy);
    ctx.lineTo(sx + 9, -sy - 6);
    ctx.lineTo(sx + 4, -sy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx - 3, sy);
    ctx.lineTo(sx + 9, sy + 6);
    ctx.lineTo(sx + 4, sy - 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = level >= 4 ? '#E89020' : '#B7BEC4';
  ctx.beginPath();
  ctx.moveTo(tipX - 6, -4.5);
  ctx.lineTo(tipX + 11, 0);
  ctx.lineTo(tipX - 6, 4.5);
  ctx.closePath();
  ctx.fill();
}

function drawBoilerArmor(ctx: CanvasRenderingContext2D, level: number) {
  ctx.save();
  ctx.fillStyle = level >= 5 ? '#3E444C' : '#4E5257';
  ctx.strokeStyle = level >= 5 ? '#E89020' : '#222427';
  ctx.lineWidth = 1.6;

  const thickness = 3.8 + level * 1.15;
  ctx.fillRect(-24, -33 - thickness * 0.6, 82, thickness);
  ctx.strokeRect(-24, -33 - thickness * 0.6, 82, thickness);
  ctx.fillRect(-24, 33 - thickness * 0.4, 82, thickness);
  ctx.strokeRect(-24, 33 - thickness * 0.4, 82, thickness);

  if (level >= 2) {
    ctx.fillStyle = '#5B5F66';
    ctx.fillRect(-74, -32 - thickness * 0.5, 48, thickness);
    ctx.fillRect(-74, 32 - thickness * 0.5, 48, thickness);
  }

  if (level >= 3) {
    ctx.fillStyle = '#C99645';
    for (let bx = -18; bx <= 48; bx += 16) {
      ctx.fillRect(bx, -33, 2.5, 2.5);
      ctx.fillRect(bx, 30.5, 2.5, 2.5);
    }
  }

  if (level >= 4) {
    ctx.fillStyle = level >= 5 ? '#F5BE49' : '#9BA2A8';
    for (let sx = -60; sx <= 44; sx += 24) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, -36);
      ctx.lineTo(sx, -44);
      ctx.lineTo(sx + 3, -36);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 3, 36);
      ctx.lineTo(sx, 44);
      ctx.lineTo(sx + 3, 36);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSideTurret(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  level: number,
  flash: number
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#2A2D30';
  ctx.beginPath();
  ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = level >= 5 ? '#F5BE49' : '#6A7077';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.rotate(angle);
  ctx.fillStyle = level >= 4 ? '#C48A34' : '#5E646B';
  ctx.fillRect(-5, -4.5, 11, 9);

  ctx.fillStyle = '#232629';
  if (level >= 5) {
    ctx.fillRect(5, -4.5, 15, 2);
    ctx.fillRect(5, -1, 15, 2);
    ctx.fillRect(5, 2.5, 15, 2);
  } else if (level >= 3) {
    ctx.fillRect(5, -3.5, 13, 2.4);
    ctx.fillRect(5, 1.1, 13, 2.4);
  } else {
    ctx.fillRect(5, -1.6, 12, 3.2);
  }

  if (flash > 0) {
    ctx.fillStyle = '#FFE48A';
    ctx.beginPath();
    ctx.arc(20, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCabFlakTurret(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  level: number,
  flash: number
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#232629';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = level >= 5 ? '#FFE082' : '#C99038';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.rotate(angle);
  ctx.fillStyle = '#4B5056';
  ctx.fillRect(-9, -7, 17, 14);
  ctx.fillStyle = '#D98B2B';
  ctx.fillRect(-6, -5, 5, 10);

  ctx.fillStyle = '#2E3236';
  if (level >= 3) {
    ctx.fillRect(6, -5, 19, 4);
    ctx.fillRect(6, 1, 19, 4);
  } else {
    ctx.fillRect(6, -3, 18, 6);
  }

  if (flash > 0) {
    ctx.fillStyle = '#FF9C3B';
    ctx.beginPath();
    ctx.arc(28, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath();
    ctx.arc(27, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEngineerGunner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  weapon: WeaponId,
  recoil: number,
  muzzleFlash: number
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#1E2023';
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#737A82';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.rotate(angle);

  ctx.fillStyle = '#524336';
  ctx.beginPath();
  ctx.ellipse(-1, 0, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const kick = recoil * 5;
  ctx.fillStyle = '#242628';
  let muzzleX = 20;

  if (weapon === 'pistol') {
    ctx.fillStyle = '#6B5644';
    ctx.fillRect(3, -3.5, 8, 7);
    ctx.fillStyle = '#9EA5AC';
    ctx.fillRect(10 - kick, -2, 10, 4);
    muzzleX = 21 - kick;
  } else if (weapon === 'shotgun') {
    ctx.fillStyle = '#7A4B2A';
    ctx.fillRect(4 - kick, -3.5, 9, 7);
    ctx.fillStyle = '#383C40';
    ctx.fillRect(12 - kick, -3, 13, 6);
    muzzleX = 26 - kick;
  } else if (weapon === 'smg') {
    ctx.fillStyle = '#3A3E42';
    ctx.fillRect(5 - kick, -3.5, 14, 7);
    ctx.fillStyle = '#6B7278';
    ctx.fillRect(16 - kick, -1.8, 7, 3.6);
    muzzleX = 24 - kick;
  } else if (weapon === 'rifle') {
    ctx.fillStyle = '#5E4430';
    ctx.fillRect(2 - kick, -3, 10, 6);
    ctx.fillStyle = '#8FA0AB';
    ctx.fillRect(11 - kick, -2, 19, 4);
    muzzleX = 31 - kick;
  } else if (weapon === 'launcher') {
    ctx.fillStyle = '#4B4E52';
    ctx.fillRect(2 - kick, -5, 22, 10);
    ctx.fillStyle = '#E89020';
    ctx.fillRect(19 - kick, -5.5, 4, 11);
    muzzleX = 26 - kick;
  }

  if (muzzleFlash > 0) {
    ctx.fillStyle = weapon === 'rifle' ? '#B3F0FF' : '#FFE180';
    ctx.beginPath();
    ctx.ellipse(muzzleX + 5, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(muzzleX + 2, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#3B4248';
  ctx.beginPath();
  ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E89020';
  ctx.fillRect(3.2, -4, 2.2, 8);

  ctx.restore();
}

function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: RenderProjectile[]
) {
  for (const p of projectiles) {
    ctx.save();
    const angle = Math.atan2(p.vy, p.vx);
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);

    if (p.fromEnemy) {
      ctx.fillStyle = 'rgba(155, 232, 59, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A8F244';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.25, p.radius * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.isExplosive || p.isFlak) {
      ctx.fillStyle = 'rgba(255, 130, 40, 0.35)';
      ctx.beginPath();
      ctx.arc(-4, 0, p.radius * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF7E2E';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.7, p.radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF2C2';
      ctx.beginPath();
      ctx.arc(2, 0, p.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.isPiercing) {
      ctx.strokeStyle = 'rgba(155, 229, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();

      ctx.fillStyle = '#E8FAFF';
      ctx.fillRect(-10, -1.6, 16, 3.2);
    } else {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = p.radius * 1.3;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFF6D6';
      ctx.fillRect(-3, -p.radius * 0.55, 8, p.radius * 1.1);
    }

    ctx.restore();
  }
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: RenderParticle[]
) {
  for (const pt of particles) {
    const t = 1 - pt.life / pt.maxLife;
    const size = pt.size + (pt.endSize - pt.size) * t;
    const alpha = Math.max(0, pt.alpha * (1 - t));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);

    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.5, 6 * (1 - t));
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, size), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'shell') {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-2.5, -1, 5, 2);
    } else if (pt.kind === 'debris') {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-size * 0.5, -size * 0.5, size, size * 0.7);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.8, size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: RenderFloatingText[]
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of texts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  reloading: boolean,
  reloadProgress: number,
  recoil: number
) {
  const spread = 9 + recoil * 10;
  ctx.save();
  ctx.translate(x, y);

  if (reloading) {
    ctx.strokeStyle = 'rgba(242, 237, 228, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#E89020';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      15,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * reloadProgress
    );
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(242, 237, 228, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-spread - 6, 0);
    ctx.lineTo(-spread, 0);
    ctx.moveTo(spread, 0);
    ctx.lineTo(spread + 6, 0);
    ctx.moveTo(0, -spread - 6);
    ctx.lineTo(0, -spread);
    ctx.moveTo(0, spread);
    ctx.lineTo(0, spread + 6);
    ctx.stroke();

    ctx.fillStyle = '#E89020';
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLocationLandmark(
  ctx: CanvasRenderingContext2D,
  landmark: RenderLandmark,
  time: number,
  viewLeft: number,
  viewRight: number
) {
  if (landmark.x + 520 < viewLeft || landmark.x - 520 > viewRight) return;

  ctx.save();
  ctx.translate(landmark.x, 0);

  const isHopeTown = landmark.kind === 'hopetown';
  const isTrainyard = landmark.kind === 'trainyard';
  const isTown = landmark.kind === 'town';
  const isWarehouse = landmark.kind === 'warehouse';
  const platHalfW = isTown ? 245 : isHopeTown || isTrainyard ? 182 : 138;

  // Siding platform (above railway embankment y = -114 to -66)
  ctx.fillStyle = 'rgba(20, 32, 16, 0.34)';
  ctx.fillRect(-platHalfW - 4, -110, platHalfW * 2 + 8, 48);

  ctx.fillStyle = isTrainyard
    ? '#5E6369'
    : isWarehouse
      ? '#6D6B66'
      : isHopeTown
        ? '#737069'
        : isTown
          ? '#9A7D5B'
          : '#7D6852';
  ctx.fillRect(-platHalfW, -114, platHalfW * 2, 46);

  ctx.strokeStyle = 'rgba(42, 34, 24, 0.35)';
  ctx.lineWidth = 1.2;
  const step = isWarehouse || isHopeTown || isTrainyard ? 32 : 18;
  for (let px = -platHalfW + 10; px <= platHalfW - 10; px += step) {
    ctx.beginPath();
    ctx.moveTo(px, -114);
    ctx.lineTo(px, -68);
    ctx.stroke();
  }

  // Trackside caution curb stripe
  ctx.fillStyle = landmark.hasDeliverableCargo
    ? '#6BE694'
    : isTrainyard
      ? '#9BE5FF'
      : landmark.intermissionActive && landmark.inRange
        ? '#F5BE49'
        : landmark.intermissionActive
          ? '#C27C28'
          : '#6F5D47';
  ctx.fillRect(-platHalfW, -72, platHalfW * 2, 4);

  // Iron bollards
  ctx.fillStyle = '#1E1C1B';
  for (const bx of [-platHalfW + 20, -40, 40, platHalfW - 20]) {
    ctx.beginPath();
    ctx.arc(bx, -75, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isTrainyard) {
    // ---- GRAND IRON TRAINYARD: Roundhouse shed, turntable pit, spare engines, gantry crane ----
    ctx.fillStyle = 'rgba(14, 15, 17, 0.55)';
    ctx.fillRect(-170, -264, 340, 150);
    ctx.fillStyle = '#2B2E33';
    ctx.fillRect(-168, -268, 336, 154);

    // Circular iron turntable pit on right half
    ctx.fillStyle = '#191B1E';
    ctx.beginPath();
    ctx.arc(82, -186, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6B727A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rotating turntable bridge girder
    ctx.save();
    ctx.translate(82, -186);
    ctx.rotate(Math.sin(time * 0.3) * 0.18 + 0.35);
    ctx.fillStyle = '#4B525A';
    ctx.fillRect(-52, -11, 104, 22);
    ctx.strokeStyle = '#C99645';
    ctx.lineWidth = 2;
    ctx.strokeRect(-52, -11, 104, 22);
    ctx.restore();

    // Heavy Brick & Steel Locomotive Erecting Shop on left half
    ctx.fillStyle = '#4B3229';
    ctx.fillRect(-156, -256, 166, 126);
    ctx.fillStyle = '#30363C';
    ctx.fillRect(-160, -260, 174, 62);
    ctx.fillStyle = '#23282D';
    ctx.fillRect(-160, -198, 174, 66);

    // Glowing overhead foundry skylights
    for (const sx of [-130, -76, -22]) {
      ctx.fillStyle = 'rgba(255, 198, 95, 0.34)';
      ctx.fillRect(sx, -242, 34, 16);
    }

    // Yellow overhead gantry crane beam spanning the platform
    ctx.fillStyle = '#D99426';
    ctx.fillRect(-168, -126, 336, 8);
    ctx.fillStyle = '#1E2023';
    ctx.fillRect(-168, -126, 14, 16);
    ctx.fillRect(154, -126, 14, 16);

    // Welding arc flash inside shop entrance
    if (Math.sin(time * 24) > 0.65) {
      ctx.fillStyle = 'rgba(155, 229, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(-74, -130, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isHopeTown) {
    const defLvl = landmark.hopeTownDefenseLevel ?? 0;

    ctx.fillStyle = 'rgba(18, 17, 16, 0.5)';
    ctx.fillRect(-164, -242, 328, 128);
    ctx.fillStyle = '#33322F';
    ctx.fillRect(-160, -246, 320, 132);

    ctx.fillStyle = 'rgba(12, 10, 9, 0.55)';
    ctx.beginPath();
    ctx.arc(-112, -130, 22, 0, Math.PI * 2);
    ctx.arc(108, -134, 24, 0, Math.PI * 2);
    ctx.fill();

    const shelters = [
      { x: -134, y: -234, w: 112, h: 72 },
      { x: 22, y: -234, w: 112, h: 72 },
    ];
    const windowGlow = 0.65 + Math.sin(time * 4) * 0.14;
    for (const sh of shelters) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sh.x + 4, sh.y + 4, sh.w, sh.h);
      ctx.fillStyle = '#474A4D';
      ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
      ctx.fillStyle = '#565A5E';
      ctx.fillRect(sh.x, sh.y, sh.w, sh.h * 0.45);
      ctx.strokeStyle = '#252729';
      ctx.lineWidth = 2;
      ctx.strokeRect(sh.x, sh.y, sh.w, sh.h);

      for (let wx = sh.x + 16; wx <= sh.x + sh.w - 30; wx += 30) {
        ctx.fillStyle = '#1A1816';
        ctx.fillRect(wx, sh.y + sh.h - 14, 18, 8);
        ctx.fillStyle = `rgba(255, 206, 112, ${windowGlow})`;
        ctx.fillRect(wx + 2, sh.y + sh.h - 12, 14, 4);
      }

      ctx.fillStyle = '#2B2D30';
      ctx.fillRect(sh.x + sh.w * 0.5 - 12, sh.y + sh.h - 4, 24, 6);
    }

    ctx.fillStyle = '#3B3F42';
    ctx.beginPath();
    ctx.arc(0, -198, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#73797E';
    ctx.lineWidth = 2;
    ctx.stroke();

    const hopeGlow = ctx.createRadialGradient(0, -198, 2, 0, -198, 34);
    hopeGlow.addColorStop(0, 'rgba(255, 218, 130, 0.55)');
    hopeGlow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = hopeGlow;
    ctx.beginPath();
    ctx.arc(0, -198, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE299';
    ctx.beginPath();
    ctx.arc(0, -198, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Shattered outer walls
    ctx.fillStyle = '#5B554D';
    ctx.fillRect(-164, -142, 42, 11);
    ctx.fillRect(-102, -144, 34, 9);
    ctx.fillStyle = '#4B453E';
    ctx.fillRect(-119, -138, 11, 7);
    ctx.fillRect(-114, -126, 9, 6);
    ctx.fillRect(-66, -135, 10, 6);

    ctx.fillStyle = '#5B554D';
    ctx.fillRect(58, -144, 36, 10);
    ctx.fillRect(122, -141, 42, 11);
    ctx.fillStyle = '#4B453E';
    ctx.fillRect(98, -137, 12, 8);
    ctx.fillRect(108, -128, 10, 6);

    ctx.strokeStyle = '#8F8A82';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-158, -124);
    ctx.lineTo(-142, -118);
    ctx.lineTo(-132, -126);
    ctx.lineTo(-118, -120);
    ctx.moveTo(96, -122);
    ctx.lineTo(114, -118);
    ctx.lineTo(132, -125);
    ctx.lineTo(154, -119);
    ctx.stroke();

    if (defLvl >= 1) {
      ctx.fillStyle = '#586269';
      ctx.fillRect(-124, -143, 24, 10);
      ctx.fillRect(94, -143, 28, 10);
    }
    if (defLvl >= 2) {
      ctx.fillStyle = '#7C6D55';
      ctx.fillRect(-68, -142, 34, 10);
      ctx.fillRect(26, -142, 34, 10);
    }
    if (defLvl >= 3) {
      ctx.fillStyle = '#E89020';
      ctx.fillRect(-156, -145, 312, 3);
    }

    if (landmark.hopeTownDailyReady) {
      ctx.fillStyle = '#6B4E2B';
      ctx.fillRect(-52, -104, 20, 18);
      ctx.strokeStyle = '#F5BE49';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-52, -104, 20, 18);
      ctx.fillStyle = '#6BE694';
      ctx.fillRect(-45, -98, 6, 6);
    }

    // Back Foundry District behind HopeTown shelters (visible smoking furnaces!)
    const builtFoundries = landmark.hopeTownFoundriesBuilt ?? 0;
    ctx.fillStyle = '#4B4843';
    ctx.fillRect(-146, -326, 292, 74);
    ctx.strokeStyle = '#2B2825';
    ctx.lineWidth = 2;
    ctx.strokeRect(-146, -326, 292, 74);

    for (let fi = 0; fi < 4; fi++) {
      const fx = -102 + fi * 68;
      const fy = -290;
      if (fi < builtFoundries) {
        ctx.fillStyle = '#36322E';
        ctx.fillRect(fx - 22, fy - 18, 44, 36);
        ctx.strokeStyle = '#F5BE49';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(fx - 22, fy - 18, 44, 36);
        const fPulse = 0.65 + Math.sin(time * 9 + fi) * 0.25;
        ctx.fillStyle = `rgba(255, 148, 46, ${fPulse})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF2A8';
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(205, 195, 175, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(fx - 18, fy - 14, 36, 28);
      }
    }
  } else if (isTown) {
    // ---- LARGE THRIVING COUNTRYSIDE TOWN SPRAWL ----
    // Lush town green lawn & wooden perimeter picket border
    ctx.fillStyle = '#6EA653';
    roundRect(ctx, -370, -422, 740, 308, 12);
    ctx.fill();
    ctx.strokeStyle = '#A88456';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Cobblestone main street, cross avenue, and central market plaza
    ctx.fillStyle = '#C7BAA0';
    ctx.fillRect(-340, -252, 680, 44);
    ctx.fillRect(-34, -395, 68, 281);
    roundRect(ctx, -84, -278, 168, 96, 8);
    ctx.fill();

    // Central animated village stone fountain in the square
    ctx.fillStyle = '#C5BCB0';
    ctx.beginPath();
    ctx.arc(0, -230, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4CB3DB';
    ctx.beginPath();
    ctx.arc(0, -230, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 252, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -230, 5 + ((time * 12) % 10), 0, Math.PI * 2);
    ctx.stroke();

    // Helper for pitched-roof sunlit cottages & town buildings
    const drawVillageBuilding = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      roofLight: string,
      roofDark: string,
      wallColor: string
    ) => {
      ctx.fillStyle = 'rgba(20, 36, 16, 0.3)';
      ctx.fillRect(bx + 5, by + 6, bw, bh);
      ctx.fillStyle = wallColor;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = roofLight;
      ctx.fillRect(bx - 3, by - 3, bw + 6, bh * 0.52);
      ctx.fillStyle = roofDark;
      ctx.fillRect(bx - 3, by - 3 + bh * 0.52, bw + 6, bh * 0.48 + 3);
      ctx.fillStyle = 'rgba(255, 245, 224, 0.45)';
      ctx.fillRect(bx - 3, by + bh * 0.49, bw + 6, 3);
      ctx.fillStyle = '#754638';
      ctx.fillRect(bx + bw - 18, by + 6, 10, 10);
    };

    // Northern Town Hall with brass clock dome
    drawVillageBuilding(-66, -398, 132, 74, '#4E725C', '#3A5846', '#E5DAC5');
    ctx.fillStyle = '#D9B154';
    ctx.beginPath();
    ctx.arc(0, -361, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9E8';
    ctx.beginPath();
    ctx.arc(0, -361, 8, 0, Math.PI * 2);
    ctx.fill();

    // Northwest Specialty Mill / Guildhall & Bakery
    drawVillageBuilding(-295, -392, 132, 76, '#C2583E', '#9C422D', '#E2D4BD');
    drawVillageBuilding(-150, -380, 68, 60, '#B0743A', '#8C5B2C', '#E8DEC9');

    // Northeast Town Inn & Cottages
    drawVillageBuilding(86, -384, 118, 68, '#4E6B82', '#395266', '#E4DAC6');
    drawVillageBuilding(222, -390, 108, 72, '#B8543B', '#913E2B', '#E5D8C3');

    // Southern Stationmaster Freight Depot & General Store facing tracks
    drawVillageBuilding(-290, -196, 148, 74, '#A8523B', '#843E2B', '#DFD3BE');
    drawVillageBuilding(-124, -184, 72, 60, '#4E725B', '#3A5644', '#E5DAC7');
    drawVillageBuilding(64, -194, 138, 72, '#536A78', '#3E515C', '#DED2BC');

    // Wooden Railway Water Tower on east flank
    ctx.fillStyle = 'rgba(20, 34, 16, 0.34)';
    ctx.beginPath();
    ctx.arc(278, -158, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8F6842';
    ctx.beginPath();
    ctx.arc(274, -162, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4B3623';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#6A4C2E';
    ctx.beginPath();
    ctx.arc(274, -162, 10, 0, Math.PI * 2);
    ctx.fill();

    // Colorful striped market stalls lining the plaza
    const stalls = [
      { x: -195, y: -272, color: '#D14B3A' },
      { x: -135, y: -272, color: '#3C8568' },
      { x: 105, y: -272, color: '#D99426' },
      { x: 165, y: -272, color: '#3E6E9E' },
    ];
    for (const st of stalls) {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? st.color : '#FAF2E1';
        ctx.fillRect(st.x + i * 11, st.y, 11, 20);
      }
      ctx.strokeStyle = '#4B3A2A';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(st.x, st.y, 44, 20);
    }

    // Flower beds & shade trees inside the village
    for (const [fx, fy] of [
      [-64, -274],
      [48, -274],
      [-64, -196],
      [48, -196],
    ]) {
      ctx.fillStyle = '#477E39';
      ctx.fillRect(fx, fy, 18, 12);
      ctx.fillStyle = '#FFE26A';
      ctx.fillRect(fx + 3, fy + 3, 4, 4);
      ctx.fillStyle = '#FF9EB5';
      ctx.fillRect(fx + 11, fy + 5, 4, 4);
    }
    for (const [tx, ty] of [
      [-336, -340],
      [-336, -155],
      [338, -335],
      [336, -165],
    ]) {
      ctx.fillStyle = '#3B7D3B';
      ctx.beginPath();
      ctx.arc(tx, ty, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5CA852';
      ctx.beginPath();
      ctx.arc(tx - 3, ty - 3, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trackside cargo pallets
    const pallets = [
      { x: -178, y: -104, w: 22, h: 16 },
      { x: -152, y: -101, w: 18, h: 14 },
      { x: 148, y: -104, w: 22, h: 16 },
    ];
    for (const pl of pallets) {
      ctx.fillStyle = '#9C6D38';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.strokeStyle = landmark.hasDeliverableCargo ? '#6BE694' : '#4D3418';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
    }
  } else if (isWarehouse) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(-142, -220, 284, 110);
    ctx.fillStyle = '#2A2F32';
    ctx.fillRect(-138, -224, 276, 110);
    ctx.fillStyle = '#3B4246';
    ctx.fillRect(-138, -224, 276, 54);
    ctx.fillStyle = '#1D2123';
    ctx.fillRect(-138, -171, 276, 3);

    ctx.strokeStyle = 'rgba(15, 18, 20, 0.35)';
    ctx.lineWidth = 1.5;
    for (let rx = -130; rx <= 130; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, -224);
      ctx.lineTo(rx, -114);
      ctx.stroke();
    }

    for (const sx of [-78, 0, 78]) {
      ctx.fillStyle = '#1B1F22';
      ctx.fillRect(sx - 18, -206, 36, 16);
      ctx.fillStyle = landmark.warehouseStocked
        ? 'rgba(245, 190, 73, 0.28)'
        : 'rgba(90, 100, 108, 0.2)';
      ctx.fillRect(sx - 15, -203, 30, 10);
    }

    for (const dx of [-72, 0, 72]) {
      ctx.fillStyle = landmark.warehouseStocked ? '#4D4740' : '#141312';
      ctx.fillRect(dx - 22, -121, 44, 9);
      if (landmark.warehouseStocked) {
        ctx.fillStyle = '#E89020';
        ctx.fillRect(dx - 4, -118, 8, 4);
      }
    }

    if (landmark.warehouseStocked) {
      const crates = [
        { x: -102, y: -104, s: 18 },
        { x: -80, y: -100, s: 15 },
        { x: 82, y: -105, s: 19 },
        { x: 105, y: -99, s: 14 },
      ];
      for (const cr of crates) {
        ctx.fillStyle = '#6B4A2B';
        ctx.fillRect(cr.x, cr.y, cr.s, cr.s);
        ctx.strokeStyle = '#3B2716';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cr.x, cr.y, cr.s, cr.s);
      }
    } else {
      ctx.fillStyle = '#4B3726';
      ctx.fillRect(-94, -98, 16, 4);
      ctx.fillRect(78, -94, 14, 4);
    }
  } else {
    if (landmark.npcId === 'survivor') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-102, -186, 98, 74);
      ctx.fillStyle = '#4A3128';
      ctx.fillRect(-106, -190, 98, 76);
      ctx.fillStyle = '#2E3134';
      ctx.fillRect(-110, -194, 106, 68);
      ctx.fillStyle = '#3D4247';
      ctx.fillRect(-110, -194, 106, 33);
      ctx.fillStyle = '#F5BE49';
      ctx.fillRect(-20, -124, 10, 6);
    } else if (landmark.npcId === 'pillager') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-124, -196, 140, 68);
      ctx.fillStyle = '#563428';
      ctx.fillRect(-128, -200, 140, 66);
      ctx.strokeStyle = '#331E17';
      ctx.lineWidth = 2;
      ctx.strokeRect(-128, -200, 140, 66);
      ctx.fillStyle = '#3F271E';
      ctx.fillRect(-124, -172, 132, 10);

      const flicker = 0.78 + Math.sin(time * 14) * 0.22;
      const fireGrad = ctx.createRadialGradient(-24, -92, 4, -24, -92, 44 * flicker);
      fireGrad.addColorStop(0, 'rgba(255, 160, 48, 0.52)');
      fireGrad.addColorStop(1, 'rgba(255, 120, 20, 0)');
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(-24, -92, 44 * flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#262423';
      ctx.beginPath();
      ctx.arc(-24, -92, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF9C33';
      ctx.beginPath();
      ctx.arc(-24, -92, 5.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
    } else if (landmark.npcId === 'ordnance') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-122, -206, 164, 90);
      ctx.fillStyle = '#3A3E3B';
      ctx.fillRect(-126, -210, 164, 92);
      ctx.fillStyle = '#4B504C';
      ctx.fillRect(-118, -202, 148, 76);
      ctx.strokeStyle = '#222523';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-126, -210, 164, 92);
      ctx.fillStyle = '#4A5B3A';
      ctx.fillRect(-108, -102, 24, 14);
      ctx.fillRect(-78, -100, 20, 12);
      ctx.fillStyle = '#D98B2B';
      ctx.fillRect(-102, -97, 12, 3);
    } else if (landmark.npcId === 'medic') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-122, -194, 168, 74);
      ctx.fillStyle = '#C9C4BA';
      ctx.fillRect(-126, -198, 168, 74);
      ctx.strokeStyle = '#524E47';
      ctx.lineWidth = 2;
      ctx.strokeRect(-126, -198, 168, 74);
      ctx.fillStyle = '#B83232';
      ctx.fillRect(-50, -180, 16, 40);
      ctx.fillRect(-62, -168, 40, 16);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-120, -204, 174, 88);
      ctx.fillStyle = '#3C3A36';
      ctx.fillRect(-124, -208, 174, 92);
      ctx.fillStyle = '#4B4842';
      ctx.fillRect(-124, -208, 174, 46);
      ctx.fillStyle = '#C98A2C';
      ctx.fillRect(-130, -126, 260, 7);
      ctx.fillStyle = '#22201E';
      ctx.fillRect(-130, -126, 12, 14);
      ctx.fillRect(118, -126, 12, 14);
    }
  }

  // Standing NPC figure during wave intermission
  if (landmark.npcPresent) {
    const nx =
      landmark.npcId === 'pillager'
        ? 12
        : landmark.npcId === 'warden' || landmark.npcId === 'trainmaster'
          ? 0
          : 34;
    const ny = -90;
    const bob = Math.sin(time * 4.5) * 1.4;
    const pulse = 18 + Math.sin(time * 5) * 3.5;

    ctx.strokeStyle =
      landmark.npcId === 'survivor' || landmark.npcId === 'warden'
        ? 'rgba(107, 230, 148, 0.65)'
        : landmark.npcId === 'trainmaster'
          ? 'rgba(155, 229, 255, 0.78)'
          : landmark.npcId === 'pillager' || landmark.npcId === 'merchant'
            ? 'rgba(245, 190, 73, 0.7)'
            : landmark.npcId === 'ordnance'
              ? 'rgba(232, 122, 72, 0.7)'
              : 'rgba(155, 229, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(nx + 2, ny + 4, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      landmark.npcId === 'survivor'
        ? '#3E6B5C'
        : landmark.npcId === 'pillager'
          ? '#6E2D24'
          : landmark.npcId === 'ordnance'
            ? '#4C593A'
            : landmark.npcId === 'medic'
              ? '#D4CFC5'
              : landmark.npcId === 'warden'
                ? '#3B5C6E'
                : landmark.npcId === 'trainmaster'
                  ? '#364F6B'
                  : landmark.npcId === 'merchant'
                    ? '#7D5A2C'
                    : '#2E5B78';
    ctx.beginPath();
    ctx.ellipse(nx, ny + bob, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      landmark.npcId === 'survivor'
        ? '#D9B996'
        : landmark.npcId === 'pillager'
          ? '#B94632'
          : landmark.npcId === 'ordnance'
            ? '#6D7568'
            : landmark.npcId === 'medic'
              ? '#C94242'
              : '#D4A857';
    ctx.beginPath();
    ctx.arc(nx, ny + bob, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // World signboard
  const signLabel =
    landmark.intermissionActive && landmark.inRange && landmark.promptText
      ? `${landmark.locationName} (${landmark.distanceMeters}m)  ·  ${landmark.promptText}`
      : landmark.hasDeliverableCargo
        ? `${landmark.locationName} (${landmark.distanceMeters}m)  ·  CARGO DROP-OFF`
        : landmark.intermissionActive
          ? `${landmark.locationName} (${landmark.distanceMeters}m)  ·  Pull Alongside`
          : `${landmark.locationName} (${landmark.distanceMeters}m)`;

  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(signLabel).width;
  const boxW = textW + 28;
  const boxH = 28;
  const boxY = isTown
    ? -458
    : isTrainyard
      ? -296
      : isHopeTown
        ? -274
        : isWarehouse
          ? -256
          : -232;

  ctx.fillStyle = 'rgba(20, 18, 17, 0.92)';
  roundRect(ctx, -boxW / 2, boxY, boxW, boxH, 5);
  ctx.fill();
  ctx.strokeStyle = landmark.hasDeliverableCargo
    ? 'rgba(107, 230, 148, 0.9)'
    : isTrainyard
      ? 'rgba(155, 229, 255, 0.8)'
      : landmark.intermissionActive && landmark.inRange
        ? 'rgba(245, 190, 73, 0.85)'
        : landmark.intermissionActive
          ? 'rgba(232, 144, 32, 0.45)'
          : 'rgba(242, 237, 228, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = landmark.hasDeliverableCargo
    ? '#A2F5BE'
    : isTrainyard
      ? '#C4F0FF'
      : landmark.intermissionActive && landmark.inRange
        ? '#F7D388'
        : landmark.intermissionActive
          ? '#E2CCA2'
          : '#CFC6B8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(signLabel, 0, boxY + boxH / 2 + 0.5);

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// =========================================================================
// DYNAMIC DAY-NIGHT CYCLE & VOLUMETRIC TRAIN / STATION LIGHTING SYSTEM
// =========================================================================
let overworldLightCanvas: HTMLCanvasElement | null = null;
let overworldLightCtx: CanvasRenderingContext2D | null = null;

function ensureOverworldLightCanvas(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  if (!overworldLightCanvas) {
    overworldLightCanvas = document.createElement('canvas');
    overworldLightCtx = overworldLightCanvas.getContext('2d');
  }
  if (overworldLightCanvas.width !== w || overworldLightCanvas.height !== h) {
    overworldLightCanvas.width = w;
    overworldLightCanvas.height = h;
  }
  return overworldLightCtx;
}

function punchRadialLight(
  lctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  innerR: number,
  outerR: number,
  strength: number
) {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01 || outerR <= 1) return;
  const grad = lctx.createRadialGradient(x, y, innerR, x, y, outerR);
  grad.addColorStop(0, `rgba(0, 0, 0, ${s.toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(0, 0, 0, ${(s * 0.55).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  lctx.fillStyle = grad;
  lctx.beginPath();
  lctx.arc(x, y, outerR, 0, Math.PI * 2);
  lctx.fill();
}

function punchConeLight(
  lctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angle: number,
  length: number,
  halfSpreadRad: number,
  strength: number
) {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01 || length <= 4) return;
  lctx.save();
  lctx.translate(ox, oy);
  lctx.rotate(angle);
  const grad = lctx.createRadialGradient(0, 0, 6, 0, 0, length);
  grad.addColorStop(0, `rgba(0, 0, 0, ${s.toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(0, 0, 0, ${(s * 0.78).toFixed(3)})`);
  grad.addColorStop(0.8, `rgba(0, 0, 0, ${(s * 0.34).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  lctx.fillStyle = grad;
  lctx.beginPath();
  lctx.moveTo(-6, -12);
  lctx.arc(0, 0, length, -halfSpreadRad, halfSpreadRad);
  lctx.lineTo(-6, 12);
  lctx.closePath();
  lctx.fill();
  lctx.restore();
}

function drawAdditiveCone(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angle: number,
  length: number,
  halfSpreadRad: number,
  rgb: string,
  alpha: number
) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, length);
  grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.arc(0, 0, length, -halfSpreadRad, halfSpreadRad);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAdditiveHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number
) {
  if (alpha <= 0.005 || radius <= 1) return;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.38).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function getConsistLightAnchors(train: RenderTrain) {
  const loco = LOCOMOTIVES[train.locomotiveId];
  let tailX = train.x - 86;
  const carCenters: number[] = [];
  if (loco.hasTender) {
    const tenderX = tailX - 48;
    carCenters.push(tenderX);
    tailX = tenderX - 46;
  }
  const carLength = 104;
  const carGap = 16;
  for (let i = 0; i < train.cargoCars.length; i++) {
    const cx = tailX - carGap * 0.5 - carLength * 0.5;
    carCenters.push(cx);
    tailX = cx - carLength * 0.5 - carGap * 0.5;
  }
  const rearLampX =
    train.cargoCars.length > 0 || loco.hasTender ? tailX + 5 : train.x - 84;
  return { carCenters, rearLampX };
}

function getLandmarkLanterns(
  lm: RenderLandmark
): Array<{ x: number; y: number; r: number; rgb: string }> {
  if (lm.kind === 'town') {
    return [
      { x: lm.x - 190, y: -125, r: 175, rgb: '255, 206, 118' },
      { x: lm.x, y: -145, r: 215, rgb: '255, 214, 132' },
      { x: lm.x + 190, y: -125, r: 175, rgb: '255, 206, 118' },
      { x: lm.x - 95, y: -275, r: 165, rgb: '255, 198, 108' },
      { x: lm.x + 110, y: -265, r: 165, rgb: '255, 198, 108' },
      { x: lm.x - 115, y: 120, r: 145, rgb: '255, 204, 118' },
      { x: lm.x + 115, y: 120, r: 145, rgb: '255, 204, 118' },
    ];
  }
  if (lm.kind === 'hopetown') {
    return [
      { x: lm.x - 150, y: -140, r: 195, rgb: '148, 240, 230' },
      { x: lm.x, y: -185, r: 220, rgb: '255, 218, 136' },
      { x: lm.x + 150, y: -140, r: 195, rgb: '148, 240, 230' },
      { x: lm.x, y: 125, r: 150, rgb: '148, 240, 230' },
    ];
  }
  if (lm.kind === 'trainyard') {
    return [
      { x: lm.x - 165, y: -165, r: 210, rgb: '176, 214, 255' },
      { x: lm.x, y: -185, r: 245, rgb: '255, 214, 138' },
      { x: lm.x + 165, y: -165, r: 210, rgb: '176, 214, 255' },
      { x: lm.x - 100, y: 120, r: 145, rgb: '255, 208, 128' },
      { x: lm.x + 100, y: 120, r: 145, rgb: '255, 208, 128' },
    ];
  }
  if (lm.kind === 'warehouse') {
    return [
      { x: lm.x - 105, y: -145, r: 160, rgb: '255, 198, 114' },
      { x: lm.x + 105, y: -145, r: 160, rgb: '255, 198, 114' },
    ];
  }
  // Outpost signal lanterns
  return [
    { x: lm.x - 65, y: -125, r: 155, rgb: '255, 212, 130' },
    { x: lm.x + 65, y: -125, r: 155, rgb: '255, 212, 130' },
  ];
}

function drawDayNightAtmosphereAndLights(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number
) {
  const { width, height, zoom, train, time } = state;
  const cycle = evaluateDayCycle(state.dayProgress);
  const { carCenters, rearLampX } = getConsistLightAnchors(train);
  const flicker = 0.94 + Math.sin(time * 13.7) * 0.04 + Math.sin(time * 29.1) * 0.02;
  const mainBeamLen = 620 + train.upgrades.steamBoiler * 45;
  const searchlightLen = 400 + train.upgrades.cabFlak * 22;

  // 1. Dynamic Cut-Out Darkness Lightmap (active whenever dusk, night, or dawn sets in)
  if (cycle.darkness > 0.015) {
    const lctx = ensureOverworldLightCanvas(width, height);
    if (lctx && overworldLightCanvas) {
      lctx.save();
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, overworldLightCanvas.width, overworldLightCanvas.height);

      // Ambient dusk / twilight / moonlit night wash
      const [ar, ag, ab] = cycle.ambientRgb;
      lctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${cycle.darkness.toFixed(3)})`;
      lctx.fillRect(0, 0, overworldLightCanvas.width, overworldLightCanvas.height);

      // Transform lightmap into exact world coordinates
      lctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
      lctx.scale(zoom, zoom);
      lctx.translate(-state.cameraX, -state.cameraY);
      lctx.globalCompositeOperation = 'destination-out';

      // --- LOCOMOTIVE LIGHTS ---
      if (train.lightsOn) {
        // Primary High-Beam Headlamp Cone (+X down the track)
        punchConeLight(lctx, train.x + 74, train.y, 0, mainBeamLen, 0.34, 0.98 * flicker);
        // Twin Buffer-Beam Wide Side-Spill Lamps
        punchConeLight(lctx, train.x + 78, train.y - 23, -0.18, mainBeamLen * 0.52, 0.38, 0.72);
        punchConeLight(lctx, train.x + 78, train.y + 23, 0.18, mainBeamLen * 0.52, 0.38, 0.72);
        // Aimable Cab-Roof Tactical Searchlight (follows cursor aimAngle!)
        punchConeLight(lctx, train.x - 16, train.y, train.aimAngle, searchlightLen, 0.24, 0.88);
        // Bright close halo around the locomotive nose & cab
        punchRadialLight(lctx, train.x + 76, train.y, 16, 180, 0.86);
        punchRadialLight(lctx, train.x - 18, train.y, 20, 170, 0.82);
        // Reverse backup spotlight when backing up
        if (train.vx < -10) {
          punchConeLight(lctx, rearLampX, train.y, Math.PI, 350, 0.32, 0.82);
        }
        // Coupled freight car & tender lantern pools
        for (const cx of carCenters) {
          punchRadialLight(lctx, cx, train.y, 10, 112, 0.62);
        }
        // Rear crimson tail-lamp spill
        punchRadialLight(lctx, rearLampX - 6, train.y, 6, 110, 0.68);
      } else {
        // Even with headlamps off, the firebox & cab dash keep a faint intimate ember glow
        punchRadialLight(lctx, train.x - 24, train.y, 8, 95, 0.48 * flicker);
        punchRadialLight(lctx, train.x + 58, train.y, 4, 58, 0.35 * flicker);
      }

      // --- DYNAMIC COMBAT LIGHTS (Muzzle flashes, flamethrowers, tesla arcs, explosives) ---
      if (train.muzzleFlash > 0.05) {
        const fx = train.x - 16 + Math.cos(train.aimAngle) * 32;
        const fy = train.y + Math.sin(train.aimAngle) * 32;
        punchRadialLight(lctx, fx, fy, 18, 220, Math.min(1, train.muzzleFlash * 1.2));
      }
      if (train.portFlash > 0.05 || train.starboardFlash > 0.05 || train.flakFlash > 0.05 || train.siegeFlash > 0.05) {
        punchRadialLight(lctx, train.x + 10, train.y, 24, 210, 0.85);
      }
      if (train.upgrades.flameSponsons > 0 && train.flameActiveTimer > 0) {
        punchConeLight(lctx, train.x + 12, train.y - 34, -Math.PI * 0.5, 230, 0.45, 0.9);
        punchConeLight(lctx, train.x + 12, train.y + 34, Math.PI * 0.5, 230, 0.45, 0.9);
      }
      if (train.steamBlastTimer > 0) {
        punchRadialLight(lctx, train.x, train.y, 40, train.steamBlastRadius * 0.85, 0.6);
      }
      for (const arc of state.lightningArcs) {
        for (const pt of arc.points) {
          punchRadialLight(lctx, pt.x, pt.y, 8, 125, arc.alpha * 0.85);
        }
      }
      for (const p of state.projectiles) {
        if (p.isExplosive || p.isFlak) {
          punchRadialLight(lctx, p.x, p.y, 4, 92, 0.72);
        } else if (!p.fromEnemy) {
          punchRadialLight(lctx, p.x, p.y, 2, 46, 0.42);
        }
      }
      for (const pt of state.particles) {
        if (pt.kind === 'ring' || pt.kind === 'spark') {
          const r = pt.kind === 'ring' ? Math.max(80, pt.size * 1.4) : 42;
          punchRadialLight(lctx, pt.x, pt.y, 4, r, pt.alpha * 0.65);
        }
      }

      // --- TOWN, STATION, HOPETOWN, TRAINYARD, WAREHOUSE & OCEAN CAUSEWAY LANTERNS ---
      if (state.oceanMode) {
        const om = state.oceanMode;
        const builtX = om.builtMeters * om.pixelsPerMeter;
        const islandX = om.totalMeters * om.pixelsPerMeter;
        // Bridge deck lanterns every 500 px up to builtX
        const firstLamp = Math.max(0, Math.floor(viewLeft / 500) * 500);
        const lastLamp = Math.min(builtX, viewRight + 200);
        for (let lx = firstLamp; lx <= lastLamp; lx += 500) {
          punchRadialLight(lctx, lx, -64, 10, 165, 0.85 * flicker);
          punchRadialLight(lctx, lx, 64, 10, 165, 0.85 * flicker);
        }
        // Railhead construction floodlight
        if (builtX >= viewLeft - 400 && builtX <= viewRight + 400) {
          punchRadialLight(lctx, builtX, 0, 24, 280, 0.92 * flicker);
        }
        // Cure Sanctuary Island Lighthouse & Cryo Vault
        if (islandX >= viewLeft - 900 && islandX <= viewRight + 900) {
          const beamAngle = time * 0.65;
          punchConeLight(lctx, islandX + 260, -210, beamAngle, 720, 0.24, 0.95);
          punchRadialLight(lctx, islandX + 180, 0, 40, 420, 0.95);
        }
      } else if (cycle.nightFactor > 0.1) {
        const lanternPower = Math.min(1, cycle.nightFactor * 1.15);
        for (const lm of state.landmarks) {
          if (lm.x + 420 < viewLeft || lm.x - 420 > viewRight) continue;
          const lanterns = getLandmarkLanterns(lm);
          for (const lan of lanterns) {
            punchRadialLight(lctx, lan.x, lan.y, 14, lan.r, 0.86 * lanternPower);
          }
        }
      }

      lctx.restore();

      // Composite darkness map onto main viewport
      ctx.drawImage(overworldLightCanvas, 0, 0, width, height);
    }
  }

  // 2. Additive Warm Light Bloom (Headlamp Volumetrics, Firebox, Tail-Lamp, Station Lamps & Fireflies)
  ctx.save();
  ctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cameraX, -state.cameraY);
  ctx.globalCompositeOperation = 'lighter';

  const nightBoost = 0.25 + cycle.nightFactor * 0.75;

  if (train.lightsOn) {
    // Warm golden volumetric headlamp beam
    drawAdditiveCone(
      ctx,
      train.x + 76,
      train.y,
      0,
      mainBeamLen * 0.96,
      0.3,
      '255, 224, 148',
      (0.14 + cycle.nightFactor * 0.28) * flicker
    );
    // Hot narrow center filament core
    drawAdditiveCone(
      ctx,
      train.x + 76,
      train.y,
      0,
      mainBeamLen * 0.65,
      0.11,
      '255, 246, 210',
      (0.10 + cycle.nightFactor * 0.22) * flicker
    );
    // Aimable roof searchlight beam
    drawAdditiveCone(
      ctx,
      train.x - 16,
      train.y,
      train.aimAngle,
      searchlightLen * 0.92,
      0.21,
      '255, 232, 174',
      0.08 + cycle.nightFactor * 0.2
    );
    // Bright headlamp lens flare & twin buffer lamp glows
    drawAdditiveHalo(ctx, train.x + 79, train.y, 34, '255, 244, 198', 0.42 * nightBoost);
    drawAdditiveHalo(ctx, train.x + 80, train.y - 23, 20, '255, 226, 142', 0.34 * nightBoost);
    drawAdditiveHalo(ctx, train.x + 80, train.y + 23, 20, '255, 226, 142', 0.34 * nightBoost);

    // Reverse backup glow when backing up
    if (train.vx < -10) {
      drawAdditiveCone(
        ctx,
        rearLampX,
        train.y,
        Math.PI,
        310,
        0.28,
        '255, 214, 146',
        0.1 + cycle.nightFactor * 0.2
      );
    }

    // Crimson rear tail-lantern bloom
    drawAdditiveHalo(ctx, rearLampX - 4, train.y, 44, '255, 68, 62', 0.24 + cycle.nightFactor * 0.38);

    // Subtle brass side-lantern glow along coupled freight cars
    for (const cx of carCenters) {
      drawAdditiveHalo(ctx, cx, train.y, 46, '255, 204, 118', cycle.nightFactor * 0.14);
    }
  }

  // Warm pulsing coal-firebox & cab interior glow (visible especially at dusk/night)
  if (cycle.nightFactor > 0.08 || train.lightsOn) {
    const fireboxAlpha = (0.08 + cycle.nightFactor * 0.24) * flicker;
    drawAdditiveHalo(ctx, train.x - 36, train.y, 64, '255, 138, 44', fireboxAlpha);
    drawAdditiveHalo(ctx, train.x + 58, train.y, 26, '255, 118, 36', fireboxAlpha * 0.8);
  }

  // Station, Town, HopeTown, Trainyard & Warehouse glowing lantern halos at dusk/night
  if (cycle.nightFactor > 0.14) {
    const lanAlpha = cycle.nightFactor * 0.26;
    for (const lm of state.landmarks) {
      if (lm.x + 420 < viewLeft || lm.x - 420 > viewRight) continue;
      for (const lan of getLandmarkLanterns(lm)) {
        drawAdditiveHalo(ctx, lan.x, lan.y, lan.r * 0.55, lan.rgb, lanAlpha);
        // Crisp warm lantern bulb core
        ctx.fillStyle = `rgba(${lan.rgb}, ${(cycle.nightFactor * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(lan.x, lan.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Drifting golden countryside fireflies over the grassy meadows at dusk/night
  if (cycle.nightFactor > 0.28) {
    const ffIntensity = (cycle.nightFactor - 0.28) / 0.72;
    const cellSize = 360;
    const startCol = Math.floor(viewLeft / cellSize);
    const endCol = Math.ceil(viewRight / cellSize);
    for (let col = startCol; col <= endCol; col++) {
      for (let i = 0; i < 3; i++) {
        const seed = col * 19.3 + i * 7.13;
        const h1 = hash2d(seed);
        const h2 = hash2d(seed + 41.7);
        const side = h2 > 0.5 ? 1 : -1;
        const fx =
          col * cellSize +
          h1 * cellSize +
          Math.sin(time * (0.9 + h2) + seed) * 26;
        const fy =
          side * (115 + hash2d(seed + 99) * 340) +
          Math.cos(time * (1.1 + h1) + seed) * 18;
        if (fy < viewTop || fy > viewBottom) continue;
        const pulse = Math.max(0, Math.sin(time * (2.6 + h1 * 2.2) + seed * 5));
        if (pulse <= 0.05) continue;
        const alpha = pulse * ffIntensity * 0.75;
        drawAdditiveHalo(ctx, fx, fy, 11, '218, 255, 130', alpha * 0.65);
        ctx.fillStyle = `rgba(244, 255, 178, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();

  // 3. Screen-Space Atmospheric Glaze (Golden Hour / Dawn Sunlight & Moonlit Framing)
  const [gr, gg, gb] = cycle.glazeRgb;
  if (cycle.warmGlaze > 0.02) {
    const sunGrad = ctx.createLinearGradient(0, 0, width * 0.85, height);
    sunGrad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${(cycle.warmGlaze * 0.68).toFixed(3)})`);
    sunGrad.addColorStop(0.55, `rgba(${gr}, ${gg}, ${gb}, ${(cycle.warmGlaze * 0.22).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle framing gradient that shifts naturally between sunlit meadow and moonlit night
  const rimGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.34,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.8
  );
  rimGrad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${(0.04 * (1 - cycle.nightFactor)).toFixed(3)})`);
  rimGrad.addColorStop(
    1,
    cycle.nightFactor > 0.4
      ? `rgba(8, 14, 30, ${(0.24 * cycle.nightFactor).toFixed(3)})`
      : 'rgba(32, 56, 22, 0.12)'
  );
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, width, height);
}

function drawOceanWorld(
  ctx: CanvasRenderingContext2D,
  ocean: RenderOceanMode,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number,
  time: number
) {
  const {
    totalMeters,
    builtMeters,
    pixelsPerMeter,
    cureClaimed,
    returnLoopBuilt,
    returnLoopTarget,
  } = ocean;
  const builtX = builtMeters * pixelsPerMeter;
  const islandX = totalMeters * pixelsPerMeter;
  const centerX = (viewLeft + viewRight) * 0.5;
  const progress = Math.max(0, Math.min(1, centerX / Math.max(1, islandX)));

  // 1. Depth-blended ocean water color across 0 -> 30,000 m
  const waterColor =
    progress < 0.25
      ? '#1A6E8C'
      : progress < 0.65
        ? '#14537A'
        : progress < 0.9
          ? '#104468'
          : '#166F7B';
  const deepWaveColor =
    progress < 0.25
      ? '#145A75'
      : progress < 0.65
        ? '#0E3F60'
        : progress < 0.9
          ? '#0B3352'
          : '#115863';

  ctx.fillStyle = waterColor;
  ctx.fillRect(viewLeft - 60, viewTop - 60, viewRight - viewLeft + 120, viewBottom - viewTop + 120);

  // Subtle horizontal ocean swell bands
  ctx.fillStyle = deepWaveColor;
  const swellSpacing = 120;
  const startY = Math.floor(viewTop / swellSpacing) * swellSpacing;
  for (let sy = startY; sy <= viewBottom + swellSpacing; sy += swellSpacing) {
    const waveShift = Math.sin(time * 0.8 + sy * 0.01) * 26;
    ctx.fillRect(viewLeft - 40, sy + waveShift * 0.25, viewRight - viewLeft + 80, 44);
  }

  // Animated sparkling wave crests & foam streaks
  const cellX = 220;
  const cellY = 160;
  const cStartX = Math.floor(viewLeft / cellX) - 1;
  const cEndX = Math.ceil(viewRight / cellX) + 1;
  const cStartY = Math.floor(viewTop / cellY) - 1;
  const cEndY = Math.ceil(viewBottom / cellY) + 1;
  ctx.lineCap = 'round';
  for (let cx = cStartX; cx <= cEndX; cx++) {
    for (let cy = cStartY; cy <= cEndY; cy++) {
      const seed = cx * 37.13 + cy * 91.7;
      const h1 = hash2d(seed);
      const h2 = hash2d(seed + 19.4);
      const wx = cx * cellX + h1 * cellX + Math.sin(time * 1.15 + seed) * 22;
      const wy = cy * cellY + h2 * cellY + Math.cos(time * 0.85 + seed) * 7;
      const wLen = 28 + h1 * 34;

      ctx.strokeStyle = 'rgba(182, 236, 255, 0.22)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wx - wLen * 0.5, wy);
      ctx.quadraticCurveTo(wx, wy - 4.5, wx + wLen * 0.5, wy);
      ctx.stroke();

      // Occasional floating red/green channel buoy far from track
      if (h1 > 0.94 && Math.abs(wy) > 195 && wx > 450 && wx < islandX - 600) {
        const bob = Math.sin(time * 2.4 + seed) * 2.5;
        ctx.fillStyle = 'rgba(220, 248, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(wx, wy + bob, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = wy < 0 ? '#D94A38' : '#2FA86B';
        ctx.beginPath();
        ctx.arc(wx, wy + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF3C4';
        ctx.beginPath();
        ctx.arc(wx, wy + bob, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Pinecrest North Coastal Pier (x <= 240)
  if (viewLeft < 520) {
    // Coastal shallows foam ring
    ctx.fillStyle = 'rgba(174, 240, 245, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-80, 0, 390, 620, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sandy beach & rocky pine headland
    ctx.fillStyle = '#C9B487';
    ctx.beginPath();
    ctx.ellipse(-110, 0, 340, 560, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4B7D3F';
    ctx.beginPath();
    ctx.ellipse(-155, 0, 305, 520, 0, 0, Math.PI * 2);
    ctx.fill();

    // Coastal pine trees framing the pier
    const coastalPines = [
      [-140, -230, 34], [-60, -175, 28], [-190, -125, 32],
      [-120, 185, 34], [-40, 225, 28], [-210, 140, 30],
    ];
    for (const [px, py, pr] of coastalPines) {
      ctx.fillStyle = 'rgba(12, 26, 12, 0.38)';
      ctx.beginPath();
      ctx.arc(px + 5, py + 6, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B5B2C';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3C7A3D';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, pr * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timber departure quay & gantry banner
    ctx.fillStyle = '#6E553C';
    ctx.fillRect(-260, -110, 440, 220);
    ctx.strokeStyle = '#3E2E1E';
    ctx.lineWidth = 3;
    ctx.strokeRect(-260, -110, 440, 220);

    // Depot signboard above tracks
    ctx.fillStyle = 'rgba(18, 22, 26, 0.9)';
    roundRect(ctx, -110, -162, 290, 36, 5);
    ctx.fill();
    ctx.strokeStyle = '#E89020';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F5BE49';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PINECREST NORTH PIER · 0 m', 35, -144);
  }

  // 3. Blueprint Ghost Track Ahead of Active Railhead (when unfinished)
  if (builtMeters < totalMeters) {
    const ghostStart = Math.max(builtX + 18, viewLeft - 40);
    const ghostEnd = Math.min(islandX - 240, viewRight + 40);
    if (ghostEnd > ghostStart) {
      ctx.save();
      ctx.setLineDash([18, 16]);
      ctx.strokeStyle = 'rgba(155, 229, 255, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ghostStart, -26);
      ctx.lineTo(ghostEnd, -26);
      ctx.moveTo(ghostStart, 26);
      ctx.lineTo(ghostEnd, 26);
      ctx.stroke();
      ctx.setLineDash([]);

      // Floating guide buoys marking northern heading
      const buoyStep = 450;
      const bStart = Math.ceil(ghostStart / buoyStep) * buoyStep;
      for (let bx = bStart; bx <= ghostEnd; bx += buoyStep) {
        const pulse = 0.55 + Math.sin(time * 4 + bx * 0.01) * 0.35;
        ctx.fillStyle = `rgba(155, 229, 255, ${pulse})`;
        ctx.beginPath();
        ctx.arc(bx, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 4. Built Ocean Causeway Viaduct (x = -260 .. builtX)
  const deckStart = Math.max(-260, viewLeft - 80);
  const deckEnd = Math.min(builtX, viewRight + 80);
  if (deckEnd > deckStart) {
    // Concrete piers + animated white water foam collars every 180 px
    const pierStep = 180;
    const pStart = Math.max(180, Math.floor(deckStart / pierStep) * pierStep);
    for (let px = pStart; px <= deckEnd; px += pierStep) {
      const foamR = 14 + Math.sin(time * 2.6 + px * 0.03) * 2.5;
      for (const py of [-60, 60]) {
        ctx.fillStyle = 'rgba(216, 246, 255, 0.32)';
        ctx.beginPath();
        ctx.ellipse(px, py, foamR + 8, foamR * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#56626B';
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#333C42';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Bridge shadow on water
    ctx.fillStyle = 'rgba(6, 20, 34, 0.42)';
    ctx.fillRect(deckStart, -56, deckEnd - deckStart, 122);

    // Steel truss side decks & concrete viaduct roadbed
    ctx.fillStyle = '#4A5259';
    ctx.fillRect(deckStart, -58, deckEnd - deckStart, 116);
    ctx.fillStyle = '#606970';
    ctx.fillRect(deckStart, -46, deckEnd - deckStart, 92);

    // Heavy iron side guardrails
    ctx.fillStyle = '#2C3136';
    ctx.fillRect(deckStart, -59, deckEnd - deckStart, 7);
    ctx.fillRect(deckStart, 52, deckEnd - deckStart, 7);
    ctx.fillStyle = '#C98C32';
    ctx.fillRect(deckStart, -56, deckEnd - deckStart, 2);
    ctx.fillRect(deckStart, 54, deckEnd - deckStart, 2);

    // Timber railroad ties (sleepers)
    const tieStep = 26;
    const tStart = Math.floor(deckStart / tieStep) * tieStep;
    ctx.fillStyle = '#4C3929';
    for (let tx = tStart; tx <= deckEnd; tx += tieStep) {
      ctx.fillRect(tx - 4.5, -36, 9, 72);
    }

    // Twin gleaming steel rails
    ctx.fillStyle = '#23272B';
    ctx.fillRect(deckStart, -29, deckEnd - deckStart, 6);
    ctx.fillRect(deckStart, 23, deckEnd - deckStart, 6);
    ctx.fillStyle = '#CBD6DF';
    ctx.fillRect(deckStart, -27.5, deckEnd - deckStart, 2.8);
    ctx.fillRect(deckStart, 24.5, deckEnd - deckStart, 2.8);

    // Brass bridge lamps every 360 px
    const lampStep = 360;
    const lStart = Math.max(360, Math.floor(deckStart / lampStep) * lampStep);
    for (let lx = lStart; lx <= deckEnd; lx += lampStep) {
      for (const ly of [-56, 56]) {
        ctx.fillStyle = '#25292E';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE299';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distance milepost signs every 1,000 m (2,500 px)
    const milePx = 1000 * pixelsPerMeter;
    const mStart = Math.max(milePx, Math.floor(deckStart / milePx) * milePx);
    for (let mx = mStart; mx <= deckEnd; mx += milePx) {
      const meters = Math.round(mx / pixelsPerMeter);
      ctx.fillStyle = 'rgba(18, 22, 26, 0.88)';
      roundRect(ctx, mx - 46, -98, 92, 24, 4);
      ctx.fill();
      ctx.strokeStyle = '#6BE694';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E8F7EE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${meters.toLocaleString()} m`, mx, -86);
    }
  }

  // 5. Active Construction Railhead (when unfinished)
  if (builtMeters < totalMeters && builtX >= viewLeft - 220 && builtX <= viewRight + 220) {
    ctx.save();
    ctx.translate(builtX, 0);

    // Red-and-white safety buffer stop
    ctx.fillStyle = '#D94538';
    ctx.fillRect(-10, -44, 14, 88);
    ctx.fillStyle = '#F2EDE4';
    for (let by = -36; by <= 28; by += 18) {
      ctx.fillRect(-10, by, 14, 8);
    }

    // Steel track-laying crane arm & amber warning strobe
    ctx.strokeStyle = '#D99426';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -56);
    ctx.lineTo(36, -18);
    ctx.moveTo(-24, 56);
    ctx.lineTo(36, 18);
    ctx.stroke();

    const pulse = 0.55 + Math.sin(time * 8) * 0.4;
    ctx.fillStyle = `rgba(255, 190, 72, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -64, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF4C8';
    ctx.beginPath();
    ctx.arc(0, -64, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Floating Railhead Banner
    ctx.fillStyle = 'rgba(18, 22, 26, 0.92)';
    roundRect(ctx, -108, -112, 216, 30, 5);
    ctx.fill();
    ctx.strokeStyle = '#F5BE49';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F5BE49';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`RAILHEAD · ${builtMeters.toLocaleString()} / ${totalMeters.toLocaleString()} m`, 0, -97);
    ctx.restore();
  }

  // 6. Parallel Southbound Return Viaduct Track (y = +145) once Return Loop is built!
  if (returnLoopBuilt > 0) {
    const loopRatio = Math.min(1, returnLoopBuilt / Math.max(1, returnLoopTarget));
    const returnStartX = Math.max(-180, islandX - loopRatio * islandX);
    const segLeft = Math.max(returnStartX, viewLeft - 80);
    const segRight = Math.min(islandX + 60, viewRight + 80);
    if (segRight > segLeft) {
      ctx.fillStyle = 'rgba(6, 20, 34, 0.38)';
      ctx.fillRect(segLeft, 102, segRight - segLeft, 94);
      ctx.fillStyle = '#3F5254';
      ctx.fillRect(segLeft, 106, segRight - segLeft, 78);
      ctx.fillStyle = '#536A6C';
      ctx.fillRect(segLeft, 114, segRight - segLeft, 62);

      // Emerald safety stripe on return viaduct
      ctx.fillStyle = '#5CE092';
      ctx.fillRect(segLeft, 108, segRight - segLeft, 3);
      ctx.fillRect(segLeft, 179, segRight - segLeft, 3);

      // Ties + gleaming rails at y = 145
      const tStart = Math.floor(segLeft / 28) * 28;
      ctx.fillStyle = '#4A392B';
      for (let tx = tStart; tx <= segRight; tx += 28) {
        ctx.fillRect(tx - 4, 118, 8, 54);
      }
      ctx.fillStyle = '#CBD6DF';
      ctx.fillRect(segLeft, 124, segRight - segLeft, 3);
      ctx.fillRect(segLeft, 163, segRight - segLeft, 3);
    }
  }

  // 7. Horizon Bio-Sanctuary Island (Cure Island at x = islandX = 75,000 px)
  if (viewRight > islandX - 720 && viewLeft < islandX + 950) {
    ctx.save();
    ctx.translate(islandX, 0);

    // Emerald lagoon shoal halo
    ctx.fillStyle = 'rgba(110, 240, 212, 0.24)';
    ctx.beginPath();
    ctx.ellipse(160, 0, 560, 490, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden beach shore
    ctx.fillStyle = '#DEC896';
    ctx.beginPath();
    ctx.ellipse(165, 0, 480, 415, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lush emerald island terrain
    ctx.fillStyle = '#458A4E';
    ctx.beginPath();
    ctx.ellipse(175, 0, 430, 360, 0, 0, Math.PI * 2);
    ctx.fill();

    // Island arrival rail siding extending onto island
    ctx.fillStyle = '#5C656C';
    ctx.fillRect(-160, -48, 340, 96);
    ctx.fillStyle = '#4C3929';
    for (let tx = -150; tx <= 165; tx += 26) {
      ctx.fillRect(tx - 4, -34, 8, 68);
    }
    ctx.fillStyle = '#CBD6DF';
    ctx.fillRect(-160, -27, 335, 3);
    ctx.fillRect(-160, 24, 335, 3);

    // 6-Section Sweeping 180-degree Horseshoe Return Loop around the eastern rim of Cure Island
    const loopCenterX = 165;
    const loopCenterY = 72.5;
    const loopRadius = 72.5;
    const totalSections = Math.max(1, returnLoopTarget);

    // Blueprint dashed arc for unbuilt sections
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = 'rgba(155, 229, 255, 0.5)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(loopCenterX, loopCenterY, loopRadius, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solid built viaduct sections
    for (let s = 0; s < Math.min(returnLoopBuilt, totalSections); s++) {
      const a0 = -Math.PI / 2 + (s / totalSections) * Math.PI;
      const a1 = -Math.PI / 2 + ((s + 1) / totalSections) * Math.PI;
      ctx.strokeStyle = '#4D6163';
      ctx.lineWidth = 44;
      ctx.beginPath();
      ctx.arc(loopCenterX, loopCenterY, loopRadius, a0, a1);
      ctx.stroke();

      ctx.strokeStyle = '#6BE694';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(loopCenterX, loopCenterY, loopRadius + 20, a0, a1);
      ctx.stroke();

      ctx.strokeStyle = '#D7E2EA';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(loopCenterX, loopCenterY, loopRadius - 12, a0, a1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(loopCenterX, loopCenterY, loopRadius + 12, a0, a1);
      ctx.stroke();
    }
    ctx.restore();

    // Island pine trees
    const islandPines = [
      [350, -210, 32], [430, -140, 28], [390, 210, 34],
      [270, 250, 28], [-60, -220, 26], [80, 245, 30],
    ];
    for (const [px, py, pr] of islandPines) {
      ctx.fillStyle = 'rgba(12, 30, 18, 0.38)';
      ctx.beginPath();
      ctx.arc(px + 5, py + 6, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#266135';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3B8A4E';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, pr * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizon Bio-Sanctuary Research Dome (top-north of station)
    ctx.fillStyle = 'rgba(10, 24, 18, 0.45)';
    ctx.beginPath();
    ctx.arc(175, -168, 86, 0, Math.PI * 2);
    ctx.fill();

    const domeGrad = ctx.createRadialGradient(152, -192, 10, 170, -174, 84);
    domeGrad.addColorStop(0, '#FFFFFF');
    domeGrad.addColorStop(0.55, '#D7E9E6');
    domeGrad.addColorStop(1, '#6C8B8A');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(170, -174, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#345856';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Cryo-Cure Vault Chamber inside Dome
    const cureGlow = 0.55 + Math.sin(time * 4.5) * 0.25;
    if (!cureClaimed) {
      const aura = ctx.createRadialGradient(170, -174, 6, 170, -174, 52);
      aura.addColorStop(0, `rgba(107, 255, 168, ${cureGlow})`);
      aura.addColorStop(1, 'rgba(60, 220, 130, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(170, -174, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = cureClaimed ? '#3B4A4A' : '#28D97A';
    ctx.beginPath();
    ctx.arc(170, -174, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8F7EE';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Medical cross on Bio-Dome
    ctx.fillStyle = cureClaimed ? '#99B0AD' : '#FFFFFF';
    ctx.fillRect(158, -178, 24, 8);
    ctx.fillRect(166, -186, 8, 24);

    // Tall Sanctuary Lighthouse (north-east cliff) with rotating beam
    const lhX = 365;
    const lhY = -125;
    ctx.save();
    ctx.translate(lhX, lhY);
    const beamAngle = time * 0.9;
    ctx.rotate(beamAngle);
    const beamG = ctx.createLinearGradient(0, 0, 320, 0);
    beamG.addColorStop(0, 'rgba(255, 248, 198, 0.36)');
    beamG.addColorStop(1, 'rgba(255, 248, 198, 0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(320, -78);
    ctx.lineTo(320, 78);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#F2EDE4';
    ctx.beginPath();
    ctx.arc(lhX, lhY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C93A2B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(lhX, lhY, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFF6C4';
    ctx.beginPath();
    ctx.arc(lhX, lhY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Sanctuary Island Nameplate
    ctx.fillStyle = 'rgba(14, 24, 22, 0.92)';
    roundRect(ctx, 18, -296, 304, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#6BE694';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#9BF5BC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      cureClaimed
        ? `HORIZON CURE LAB · LOOP ${returnLoopBuilt}/${returnLoopTarget}`
        : 'HORIZON BIO-SANCTUARY · 30,000 m',
      170,
      -279
    );

    ctx.restore();
  }
}


