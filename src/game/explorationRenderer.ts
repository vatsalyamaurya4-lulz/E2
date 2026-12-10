import type {
  ExploreNpc,
  ExploreObstacle,
  ExplorePaperItem,
  ForestLayout,
  ForestResourceNode,
  FoundryPadSpot,
  HopeTownFoundryLayout,
  RaidLayout,
  TownLayout,
} from './exploration';
import type {
  RenderCoin,
  RenderDecal,
  RenderFloatingText,
  RenderParticle,
  RenderProjectile,
  RenderZombie,
} from './renderer';
import { evaluateDayCycle } from './lighting';
import type {
  ExploreToolMode,
  FoundryUnitState,
  NpcId,
  WeaponId,
} from './types';

export interface RenderCrewAlly {
  id: NpcId;
  name: string;
  role: string;
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  muzzleFlash: number;
  coatColor: string;
  hatColor: string;
  healPulseTimer: number;
}

export interface ExploreRenderState {
  mode: 'TOWN_EXPLORE' | 'RAID_EXPLORE' | 'FOREST_EXPLORE' | 'HOPETOWN_FOUNDRY';
  width: number;
  height: number;
  zoom: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  dayProgress: number;
  lightsOn: boolean;
  townLayout: TownLayout | null;
  raidLayout: RaidLayout | null;
  forestLayout: ForestLayout | null;
  foundryLayout: HopeTownFoundryLayout | null;
  foundries: FoundryUnitState[];
  axeFound: boolean;
  paperCollected: boolean;
  player: {
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
    weapon: WeaponId;
    toolMode: ExploreToolMode;
    axeLevel: number;
    pickaxeLevel: number;
    toolSwing: number;
    recoil: number;
    muzzleFlash: number;
    hitFlash: number;
    hp: number;
    maxHp: number;
  };
  krag: {
    active: boolean;
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
    muzzleFlash: number;
  };
  crewAllies: RenderCrewAlly[];
  medkits: Array<{ id: number; x: number; y: number; bob: number }>;
  zombies: RenderZombie[];
  projectiles: RenderProjectile[];
  coins: RenderCoin[];
  particles: RenderParticle[];
  decals: RenderDecal[];
  floatingTexts: RenderFloatingText[];
  mouseScreenX: number;
  mouseScreenY: number;
  reloading: boolean;
  reloadProgress: number;
  showReticle: boolean;
  nearbyPrompt: string | null;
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

export function renderExplorationScene(
  ctx: CanvasRenderingContext2D,
  state: ExploreRenderState
) {
  const { width, height, zoom } = state;

  ctx.save();
  // Backdrop fill outside arena bounds
  ctx.fillStyle =
    state.mode === 'FOREST_EXPLORE'
      ? '#3F7137'
      : state.mode === 'HOPETOWN_FOUNDRY'
        ? '#587846'
        : state.townLayout?.grassColor ?? '#5D9249';
  ctx.fillRect(0, 0, width, height);

  ctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cameraX, -state.cameraY);

  if (state.mode === 'TOWN_EXPLORE' && state.townLayout) {
    drawTownEnvironment(ctx, state.townLayout, state.time);
    drawObstacles(ctx, state.townLayout.obstacles, state.time);
    if (!state.paperCollected) {
      drawPaperScrap(ctx, state.townLayout.paperItem, state.time);
    }
    for (const npc of state.townLayout.npcs) {
      drawTownNpc(ctx, npc, state.player.x, state.player.y, state.time);
    }
  } else if (state.mode === 'RAID_EXPLORE' && state.raidLayout) {
    drawRaidEnvironment(ctx, state.raidLayout, state.time);
    drawDecals(ctx, state.decals);
    drawObstacles(ctx, state.raidLayout.obstacles, state.time);
    drawMedkits(ctx, state.medkits, state.time);
    drawCoins(ctx, state.coins, state.time);
    drawZombies(ctx, state.zombies);
    if (state.krag.active) {
      drawKragBot(ctx, state.krag, state.time);
    }
  } else if (state.mode === 'FOREST_EXPLORE' && state.forestLayout) {
    drawForestEnvironment(ctx, state.forestLayout, state.time);
    drawDecals(ctx, state.decals);
    drawObstacles(ctx, state.forestLayout.obstacles, state.time);
    drawAxeStump(ctx, state.forestLayout.axeStump, state.axeFound, state.time);
    drawForestResourceNodes(ctx, state.forestLayout.nodes, state.time);
    drawMedkits(ctx, state.medkits, state.time);
    drawCoins(ctx, state.coins, state.time);
    drawZombies(ctx, state.zombies);
    for (const ally of state.crewAllies) {
      drawCrewAlly(ctx, ally, state.time);
    }
  } else if (state.mode === 'HOPETOWN_FOUNDRY' && state.foundryLayout) {
    drawHopeTownFoundryEnvironment(ctx, state.foundryLayout, state.time);
    drawObstacles(ctx, state.foundryLayout.obstacles, state.time);
    drawFoundryPads(ctx, state.foundryLayout.pads, state.foundries, state.time);
    drawFoundryAnvil(ctx, state.foundryLayout.anvilSpot, state.time);
    for (const npc of state.foundryLayout.npcs) {
      drawTownNpc(ctx, npc, state.player.x, state.player.y, state.time);
    }
  }

  // Draw the player character on foot
  drawPlayerOnFoot(
    ctx,
    state.player,
    state.mode === 'RAID_EXPLORE' || state.mode === 'FOREST_EXPLORE'
  );

  // Projectiles, particles & floating callouts
  drawProjectiles(ctx, state.projectiles);
  drawParticles(ctx, state.particles);
  drawFloatingTexts(ctx, state.floatingTexts);

  // Floating context prompt above the player when near an NPC, paper scrap, foundry, resource, or gate
  if (state.nearbyPrompt) {
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(state.nearbyPrompt).width;
    const bw = tw + 24;
    const bx = state.player.x - bw * 0.5;
    const by = state.player.y - 54;
    ctx.fillStyle = 'rgba(22, 20, 18, 0.9)';
    roundRect(ctx, bx, by, bw, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#F5BE49';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFF3D4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.nearbyPrompt, state.player.x, by + 13.5);
  }

  ctx.restore();

  // Dynamic Day-Night atmospheric lighting: town streetlamps, forest lamps,
  // molten HopeTown foundries, raid flashlight, and golden-hour glaze
  drawExploreAtmosphereAndLights(ctx, state);

  // Crosshair during combat / forest expeditions
  if (
    state.showReticle &&
    (state.mode === 'RAID_EXPLORE' || state.mode === 'FOREST_EXPLORE')
  ) {
    drawRaidCrosshair(
      ctx,
      state.mouseScreenX,
      state.mouseScreenY,
      state.reloading,
      state.reloadProgress,
      state.player.recoil
    );
  }
}

function drawTownEnvironment(
  ctx: CanvasRenderingContext2D,
  town: TownLayout,
  time: number
) {
  // Bright sunlit meadow ground with soft grass patches
  ctx.fillStyle = town.grassColor;
  ctx.fillRect(0, 0, town.width, town.height);

  ctx.fillStyle = town.meadowHighlight;
  ctx.globalAlpha = 0.35;
  for (let gx = 90; gx < town.width; gx += 190) {
    for (let gy = 80; gy < town.height - 130; gy += 165) {
      ctx.beginPath();
      ctx.ellipse(gx, gy, 72, 46, (gx + gy) * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Cobblestone streets and village square
  for (const p of town.paths) {
    ctx.fillStyle = 'rgba(42, 60, 28, 0.25)';
    roundRect(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 8);
    ctx.fill();
    ctx.fillStyle = p.color;
    roundRect(ctx, p.x, p.y, p.w, p.h, 6);
    ctx.fill();

    // Subtle cobblestone seams
    ctx.strokeStyle = 'rgba(92, 82, 66, 0.22)';
    ctx.lineWidth = 1;
    for (let sx = p.x + 28; sx < p.x + p.w - 10; sx += 32) {
      ctx.beginPath();
      ctx.moveTo(sx, p.y + 4);
      ctx.lineTo(sx, p.y + p.h - 4);
      ctx.stroke();
    }
  }

  // Colorful flower gardens
  for (const fb of town.flowerBeds) {
    ctx.fillStyle = '#4B7D3A';
    roundRect(ctx, fb.x, fb.y, fb.w, fb.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#7D5C3B';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let fx = fb.x + 12; fx < fb.x + fb.w - 8; fx += 16) {
      for (let fy = fb.y + 12; fy < fb.y + fb.h - 8; fy += 16) {
        ctx.fillStyle = (fx + fy) % 32 === 0 ? '#FFF7E0' : fb.accentColor;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Wooden perimeter picket fence around village
  ctx.strokeStyle = '#9E7D54';
  ctx.lineWidth = 5;
  ctx.strokeRect(54, 60, town.width - 108, town.height - 150);

  // Southern Railway Boarding Platform & Tracks
  ctx.fillStyle = '#8F887A';
  ctx.fillRect(0, town.height - 96, town.width, 96);
  ctx.fillStyle = '#524030';
  for (let tx = 20; tx < town.width; tx += 30) {
    ctx.fillRect(tx, town.height - 62, 10, 52);
  }
  ctx.fillStyle = '#BCC3C9';
  ctx.fillRect(0, town.height - 52, town.width, 4);
  ctx.fillRect(0, town.height - 20, town.width, 4);

  // Highlighted Train Boarding Gate (Exit back to locomotive)
  const ex = town.exitRect;
  const pulse = 0.55 + Math.sin(time * 4) * 0.25;
  ctx.fillStyle = `rgba(232, 144, 32, ${0.18 + pulse * 0.14})`;
  roundRect(ctx, ex.x, ex.y, ex.w, ex.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#E89020';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFF6DE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOARD TRAIN (Walk Here / E)', ex.x + ex.w * 0.5, ex.y + ex.h * 0.5);
}

function drawRaidEnvironment(
  ctx: CanvasRenderingContext2D,
  raid: RaidLayout,
  time: number
) {
  // Grassy sunlit outer yard around the warehouse compound
  ctx.fillStyle = '#5F934B';
  ctx.fillRect(0, 0, raid.width, raid.height);

  // Warehouse concrete floor slab
  const fl = raid.floorRect;
  ctx.fillStyle = 'rgba(24, 34, 18, 0.35)';
  ctx.fillRect(fl.x + 8, fl.y + 8, fl.w, fl.h);
  ctx.fillStyle = '#7E817D';
  ctx.fillRect(fl.x, fl.y, fl.w, fl.h);

  // Expansion joint concrete grid lines
  ctx.strokeStyle = 'rgba(52, 56, 52, 0.24)';
  ctx.lineWidth = 1.5;
  for (let gx = fl.x + 120; gx < fl.x + fl.w; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, fl.y);
    ctx.lineTo(gx, fl.y + fl.h);
    ctx.stroke();
  }
  for (let gy = fl.y + 120; gy < fl.y + fl.h; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(fl.x, gy);
    ctx.lineTo(fl.x + fl.w, gy);
    ctx.stroke();
  }

  // Sunlit skylight light patches across the warehouse floor
  ctx.fillStyle = 'rgba(255, 248, 212, 0.16)';
  for (const sx of [340, 740, 1140]) {
    ctx.fillRect(sx - 95, 290, 190, 160);
    ctx.fillRect(sx - 95, 610, 190, 145);
  }

  // Thick industrial walls around the warehouse compound
  ctx.strokeStyle = '#3B3F44';
  ctx.lineWidth = 14;
  ctx.strokeRect(fl.x, fl.y, fl.w, fl.h);

  // Yellow safety floor markings
  ctx.strokeStyle = 'rgba(242, 189, 64, 0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(fl.x + 28, fl.y + 28, fl.w - 56, fl.h - 56);
  ctx.setLineDash([]);

  // Open zombie breach shutters (spawn doors)
  for (const door of raid.spawnDoors) {
    ctx.fillStyle = '#2A2724';
    roundRect(ctx, door.x - 36, door.y - 16, 72, 32, 4);
    ctx.fill();
    ctx.strokeStyle = '#D95B38';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F5B59B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BREACH', door.x, door.y);
  }

  // Southern Extraction Gate back to the train
  const ex = raid.exitRect;
  const pulse = 0.5 + Math.sin(time * 3.5) * 0.25;
  ctx.fillStyle = `rgba(92, 214, 150, ${0.14 + pulse * 0.1})`;
  roundRect(ctx, ex.x, ex.y, ex.w, ex.h, 6);
  ctx.fill();
  ctx.strokeStyle = '#6BE694';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E8FFF0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRAIN EXTRACTION GATE', ex.x + ex.w * 0.5, ex.y + ex.h * 0.5);
}

function drawObstacles(
  ctx: CanvasRenderingContext2D,
  obstacles: ExploreObstacle[],
  time: number
) {
  for (const obs of obstacles) {
    ctx.save();
    ctx.translate(obs.x, obs.y);
    const hw = obs.w * 0.5;
    const hh = obs.h * 0.5;

    if (obs.kind === 'tree') {
      const r = hw;
      ctx.fillStyle = 'rgba(24, 42, 18, 0.28)';
      ctx.beginPath();
      ctx.arc(6, 7, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2F6934';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#448B44';
      ctx.beginPath();
      ctx.arc(-4, -4, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64B258';
      ctx.beginPath();
      ctx.arc(-6, -6, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    if (obs.kind === 'fountain') {
      const r = hw;
      ctx.fillStyle = 'rgba(25, 35, 22, 0.3)';
      ctx.beginPath();
      ctx.arc(4, 6, r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C9C0B1';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#877E70';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#4CAED4';
      ctx.beginPath();
      ctx.arc(0, 0, r - 8, 0, Math.PI * 2);
      ctx.fill();

      // Animated water ripples
      const rip = 10 + ((time * 18) % (r - 16));
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, rip, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#B7AFA0';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8FAFF';
      ctx.beginPath();
      ctx.arc(0, 0, 4 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(20, 26, 18, 0.32)';
    roundRect(ctx, -hw + 6, -hh + 7, obs.w, obs.h, 4);
    ctx.fill();

    if (
      obs.kind === 'house' ||
      obs.kind === 'shop' ||
      obs.kind === 'hall' ||
      obs.kind === 'mill' ||
      obs.kind === 'greenhouse'
    ) {
      // Walls
      ctx.fillStyle = obs.wallColor ?? '#DFD4C0';
      roundRect(ctx, -hw, -hh, obs.w, obs.h, 4);
      ctx.fill();
      ctx.strokeStyle = '#574B3E';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (obs.kind === 'greenhouse') {
        ctx.fillStyle = '#9EDCF0';
        ctx.fillRect(-hw + 8, -hh + 8, obs.w - 16, obs.h - 16);
        ctx.strokeStyle = '#F2F8FA';
        ctx.lineWidth = 2;
        for (let gx = -hw + 32; gx < hw - 10; gx += 28) {
          ctx.beginPath();
          ctx.moveTo(gx, -hh + 8);
          ctx.lineTo(gx, hh - 8);
          ctx.stroke();
        }
      } else {
        // Pitched sunlit roof
        ctx.fillStyle = obs.roofColor ?? '#B3533C';
        ctx.fillRect(-hw - 4, -hh - 4, obs.w + 8, obs.h * 0.54);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(-hw - 4, -hh - 4 + obs.h * 0.54, obs.w + 8, obs.h * 0.46 + 4);
        ctx.fillStyle = obs.roofColor ?? '#B3533C';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-hw - 4, -hh - 4 + obs.h * 0.54, obs.w + 8, obs.h * 0.46 + 4);
        ctx.globalAlpha = 1;
        // Roof ridge line
        ctx.fillStyle = 'rgba(255, 245, 224, 0.35)';
        ctx.fillRect(-hw - 4, -2, obs.w + 8, 4);
        // Brick chimney
        ctx.fillStyle = '#754638';
        ctx.fillRect(hw - 30, -hh + 12, 16, 16);
      }

      // Warm doorway mat at southern facade
      ctx.fillStyle = '#6E4C2F';
      ctx.fillRect(-16, hh - 4, 32, 8);

      // Clean building label on roof
      if (obs.label) {
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(obs.label).width;
        ctx.fillStyle = 'rgba(22, 20, 18, 0.78)';
        roundRect(ctx, -tw * 0.5 - 8, -11, tw + 16, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#F7F1E3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(obs.label, 0, 0.5);
      }
    } else if (obs.kind === 'stall') {
      // Striped market stall awning
      const stripes = 5;
      const sw = obs.w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? obs.roofColor ?? '#C94B3A' : '#F6EFE0';
        ctx.fillRect(-hw + i * sw, -hh, sw + 0.5, obs.h);
      }
      ctx.strokeStyle = '#4B3A2A';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, obs.w, obs.h);
    } else if (obs.kind === 'wagon') {
      ctx.fillStyle = '#8C6239';
      roundRect(ctx, -hw, -hh, obs.w, obs.h, 4);
      ctx.fill();
      ctx.strokeStyle = '#47301A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#E5C66B';
      ctx.fillRect(-hw + 8, -hh + 6, obs.w - 16, obs.h - 12);
    } else if (obs.kind === 'container') {
      ctx.fillStyle = obs.roofColor ?? '#3A6378';
      ctx.fillRect(-hw, -hh, obs.w, obs.h);
      ctx.strokeStyle = '#1E2A30';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-hw, -hh, obs.w, obs.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let rx = -hw + 14; rx < hw - 10; rx += 16) {
        ctx.beginPath();
        ctx.moveTo(rx, -hh + 3);
        ctx.lineTo(rx, hh - 3);
        ctx.stroke();
      }
    } else if (obs.kind === 'crate') {
      ctx.fillStyle = '#9C7244';
      ctx.fillRect(-hw, -hh, obs.w, obs.h);
      ctx.strokeStyle = '#543A20';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-hw, -hh, obs.w, obs.h);
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, hh);
      ctx.moveTo(hw, -hh);
      ctx.lineTo(-hw, hh);
      ctx.stroke();
    } else if (obs.kind === 'shelf') {
      ctx.fillStyle = '#525B63';
      ctx.fillRect(-hw, -hh, obs.w, obs.h);
      ctx.strokeStyle = '#2B3036';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, obs.w, obs.h);
      ctx.fillStyle = '#A87D4B';
      ctx.fillRect(-hw + 6, -hh + 6, obs.w - 12, obs.h - 12);
    } else {
      ctx.fillStyle = '#4B5056';
      ctx.fillRect(-hw, -hh, obs.w, obs.h);
      ctx.strokeStyle = '#E89020';
      ctx.lineWidth = 2;
      ctx.strokeRect(-hw, -hh, obs.w, obs.h);
    }

    ctx.restore();
  }
}

function drawPaperScrap(
  ctx: CanvasRenderingContext2D,
  paper: ExplorePaperItem,
  time: number
) {
  const bob = Math.sin(time * 4.5) * 3.5;
  const glowR = 26 + Math.sin(time * 5) * 5;

  ctx.save();
  ctx.translate(paper.x, paper.y + bob);

  // Bright golden beacon ring so observant walkers spot it easily
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
  grad.addColorStop(0, 'rgba(255, 232, 130, 0.75)');
  grad.addColorStop(1, 'rgba(255, 210, 90, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Torn parchment sheet
  ctx.rotate(-0.14 + Math.sin(time * 2.2) * 0.06);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-11, -13, 24, 28);
  ctx.fillStyle = '#FAF0D2';
  ctx.beginPath();
  ctx.moveTo(-12, -14);
  ctx.lineTo(12, -14);
  ctx.lineTo(12, 10);
  ctx.lineTo(5, 14);
  ctx.lineTo(-2, 10);
  ctx.lineTo(-12, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8C6B3B';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Ink scribbles
  ctx.strokeStyle = '#4D3C27';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-7, -6);
  ctx.lineTo(7, -6);
  ctx.moveTo(-7, 0);
  ctx.lineTo(5, 0);
  ctx.moveTo(-7, 6);
  ctx.lineTo(2, 6);
  ctx.stroke();

  ctx.restore();

  // Label above paper
  ctx.save();
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 18, 16, 0.84)';
  roundRect(ctx, paper.x - 46, paper.y - 36 + bob, 92, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#FFE48F';
  ctx.fillText('TORN PAPER', paper.x, paper.y - 24 + bob);
  ctx.restore();
}

function drawTownNpc(
  ctx: CanvasRenderingContext2D,
  npc: ExploreNpc,
  playerX: number,
  playerY: number,
  time: number
) {
  const dist = Math.hypot(playerX - npc.x, playerY - npc.y);
  const bob = Math.sin(time * 3.8 + npc.x * 0.02) * 1.4;

  ctx.save();
  ctx.translate(npc.x, npc.y);

  if (dist < 115) {
    ctx.strokeStyle = 'rgba(245, 190, 73, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + Math.sin(time * 6) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = 'rgba(18, 28, 14, 0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoulders
  ctx.fillStyle = npc.shirtColor;
  ctx.beginPath();
  ctx.ellipse(0, bob, 13, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#24201C';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Head / Hat
  ctx.fillStyle = npc.hatColor;
  ctx.beginPath();
  ctx.arc(0, bob, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Nameplate
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(npc.name).width;
  ctx.fillStyle = 'rgba(22, 20, 18, 0.84)';
  roundRect(ctx, -tw * 0.5 - 7, -30, tw + 14, 18, 4);
  ctx.fill();
  ctx.fillStyle = npc.actionKind === 'open_freight' ? '#F5BE49' : '#F2EDE4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(npc.name, 0, -20.5);

  ctx.restore();
}

function drawPlayerOnFoot(
  ctx: CanvasRenderingContext2D,
  player: ExploreRenderState['player'],
  showCombatGear: boolean
) {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(14, 22, 12, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(player.angle);
  const step = Math.sin(player.walkPhase) * 3;

  // Boots stepping
  ctx.fillStyle = '#2D241C';
  ctx.beginPath();
  ctx.arc(step, -7, 4.5, 0, Math.PI * 2);
  ctx.arc(-step, 7, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Coat shoulders
  ctx.fillStyle = player.hitFlash > 0 ? '#F27E72' : '#2C5E66';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#182426';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (showCombatGear) {
    if (player.toolMode === 'axe' && player.axeLevel > 0) {
      const swing = Math.sin(player.toolSwing * Math.PI) * 1.15;
      ctx.save();
      ctx.rotate(-0.45 + swing);
      // Hardwood handle
      ctx.fillStyle = '#7A5230';
      ctx.fillRect(6, -2, 22, 4);
      // Tiered axe head color
      const bladeColor =
        player.axeLevel >= 5
          ? '#F5BE49'
          : player.axeLevel === 4
            ? '#8CE0F5'
            : player.axeLevel === 3
              ? '#CBD4DC'
              : player.axeLevel === 2
                ? '#9E9A90'
                : '#B5BAC0';
      ctx.fillStyle = bladeColor;
      ctx.beginPath();
      ctx.moveTo(21, -2);
      ctx.lineTo(30, -10);
      ctx.quadraticCurveTo(34, 0, 30, 10);
      ctx.lineTo(21, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#25282B';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (player.toolMode === 'pickaxe' && player.pickaxeLevel > 0) {
      const swing = Math.sin(player.toolSwing * Math.PI) * 1.15;
      ctx.save();
      ctx.rotate(-0.45 + swing);
      ctx.fillStyle = '#7A5230';
      ctx.fillRect(6, -2, 22, 4);
      const pickColor =
        player.pickaxeLevel >= 5
          ? '#F5BE49'
          : player.pickaxeLevel === 4
            ? '#8CE0F5'
            : player.pickaxeLevel === 3
              ? '#CBD4DC'
              : player.pickaxeLevel === 2
                ? '#9E9A90'
                : '#A37748';
      ctx.strokeStyle = pickColor;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(25, -13);
      ctx.quadraticCurveTo(30, 0, 25, 13);
      ctx.stroke();
      ctx.restore();
    } else {
      const kick = player.recoil * 5;
      ctx.fillStyle = '#31353A';
      ctx.fillRect(6 - kick, -3, 19, 6);
      ctx.fillStyle = '#9EA5AC';
      ctx.fillRect(14 - kick, -1.8, 12, 3.6);

      if (player.muzzleFlash > 0) {
        ctx.fillStyle = '#FFE180';
        ctx.beginPath();
        ctx.ellipse(30 - kick, 0, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Engineer cap & goggles
  ctx.fillStyle = '#3B4248';
  ctx.beginPath();
  ctx.arc(1, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E89020';
  ctx.fillRect(4.2, -4.5, 2.5, 9);

  ctx.restore();
}

function drawForestEnvironment(
  ctx: CanvasRenderingContext2D,
  forest: ForestLayout,
  time: number
) {
  // Lush forest floor base
  ctx.fillStyle = '#4B7F3F';
  ctx.fillRect(0, 0, forest.width, forest.height);

  // Soft sunlit dappled glades across woodland
  ctx.fillStyle = '#62994D';
  ctx.globalAlpha = 0.35;
  for (let gx = 120; gx < forest.width; gx += 220) {
    for (let gy = 300; gy < forest.height - 140; gy += 195) {
      ctx.beginPath();
      ctx.ellipse(gx, gy, 88, 56, (gx + gy) * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Northern Rocky Mineral Quarry Ridge (Stone, Iron Ore, Gold Veins)
  ctx.fillStyle = '#736E64';
  roundRect(ctx, 84, 70, forest.width - 168, 255, 22);
  ctx.fill();
  ctx.strokeStyle = '#524E47';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Quarry ridge subtle gravel texture
  ctx.fillStyle = 'rgba(180, 174, 158, 0.28)';
  for (let qx = 130; qx < forest.width - 130; qx += 120) {
    ctx.beginPath();
    ctx.ellipse(qx, 190 + ((qx % 3) - 1) * 32, 48, 22, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(242, 237, 228, 0.72)';
  ctx.textAlign = 'center';
  ctx.fillText('NORTHERN MINERAL QUARRY — STONE · IRON ORE · GOLD VEINS', forest.width * 0.5, 96);

  // Dirt logging trail connecting railway trailhead to central clearing & quarry
  ctx.fillStyle = '#A89370';
  roundRect(ctx, forest.width * 0.5 - 46, 315, 92, forest.height - 415, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(forest.axeStump.x, forest.axeStump.y, 118, 0, Math.PI * 2);
  ctx.fill();

  // Perimeter timber posts & dense boundary line
  ctx.strokeStyle = '#305428';
  ctx.lineWidth = 8;
  ctx.strokeRect(44, 44, forest.width - 88, forest.height - 130);

  // Southern Railway Siding Trailhead
  ctx.fillStyle = '#878073';
  ctx.fillRect(0, forest.height - 96, forest.width, 96);
  ctx.fillStyle = '#524030';
  for (let tx = 20; tx < forest.width; tx += 30) {
    ctx.fillRect(tx, forest.height - 62, 10, 52);
  }
  ctx.fillStyle = '#BCC3C9';
  ctx.fillRect(0, forest.height - 52, forest.width, 4);
  ctx.fillRect(0, forest.height - 20, forest.width, 4);

  // Return-to-train extraction gate
  const ex = forest.exitRect;
  const pulse = 0.55 + Math.sin(time * 4) * 0.25;
  ctx.fillStyle = `rgba(232, 144, 32, ${0.18 + pulse * 0.14})`;
  roundRect(ctx, ex.x, ex.y, ex.w, ex.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#E89020';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFF6DE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RETURN TO TRAIN (Walk Here / E)', ex.x + ex.w * 0.5, ex.y + ex.h * 0.5);
}

function drawAxeStump(
  ctx: CanvasRenderingContext2D,
  stump: { x: number; y: number },
  axeFound: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(stump.x, stump.y);

  // Golden beacon ring when axe has not yet been claimed
  if (!axeFound) {
    const glowR = 46 + Math.sin(time * 4.5) * 6;
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, glowR);
    grad.addColorStop(0, 'rgba(255, 224, 120, 0.72)');
    grad.addColorStop(1, 'rgba(255, 195, 70, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mossy old cedar stump
  ctx.fillStyle = 'rgba(18, 28, 12, 0.36)';
  ctx.beginPath();
  ctx.arc(4, 6, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6B4B2E';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C7A274';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8F6A42';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.stroke();

  if (!axeFound) {
    // Gleaming Woodsman's Axe embedded in stump
    ctx.save();
    ctx.rotate(-0.45 + Math.sin(time * 3) * 0.05);
    ctx.fillStyle = '#7C512D';
    ctx.fillRect(-3, -24, 6, 30);
    ctx.fillStyle = '#DCE4EC';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(15, -18);
    ctx.quadraticCurveTo(19, -8, 15, 2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2B3036';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.font = '700 11px "JetBrains Mono", monospace';
    const label = "WOODSMAN'S AXE · PRESS E";
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(20, 18, 16, 0.88)';
    roundRect(ctx, -tw * 0.5 - 8, -46, tw + 16, 19, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE48F';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -36.5);
  }

  ctx.restore();
}

function drawForestResourceNodes(
  ctx: CanvasRenderingContext2D,
  nodes: ForestResourceNode[],
  time: number
) {
  for (const n of nodes) {
    ctx.save();
    const shakeX = n.hitFlash > 0 ? Math.sin(time * 55) * 3.5 * n.hitFlash : 0;
    ctx.translate(n.x + shakeX, n.y);

    if (n.depleted) {
      // Stump or crushed rubble while regrowing
      if (n.kind === 'pine' || n.kind === 'oak') {
        ctx.fillStyle = '#6B4C2F';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B89468';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(72, 68, 62, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 9, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    if (n.kind === 'pine' || n.kind === 'oak') {
      const r = n.radius;
      ctx.fillStyle = 'rgba(18, 34, 14, 0.3)';
      ctx.beginPath();
      ctx.arc(6, 7, r, 0, Math.PI * 2);
      ctx.fill();

      const outer = n.hitFlash > 0 ? '#7CC468' : n.kind === 'pine' ? '#265E30' : '#357435';
      const mid = n.hitFlash > 0 ? '#98DB82' : n.kind === 'pine' ? '#388240' : '#4E9946';
      const inner = n.hitFlash > 0 ? '#C8F2B8' : n.kind === 'pine' ? '#58A856' : '#73BA58';

      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.arc(-4, -4, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(-7, -7, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Mineable Rock / Iron Ore / Gold Ore Vein
      const r = n.radius;
      ctx.fillStyle = 'rgba(18, 22, 16, 0.34)';
      ctx.beginPath();
      ctx.ellipse(5, 6, r * 1.05, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = n.hitFlash > 0 ? '#C9C4BA' : n.kind === 'stone' ? '#85827A' : '#636468';
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.82, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3B3D40';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = n.kind === 'stone' ? '#A6A298' : '#7A7C82';
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.16, r * 0.58, r * 0.45, -0.2, 0, Math.PI * 2);
      ctx.fill();

      if (n.kind === 'iron_vein' || n.kind === 'gold_vein') {
        const oreColor = n.kind === 'gold_vein' ? '#F5C445' : '#D9864E';
        const glintColor = n.kind === 'gold_vein' ? '#FFF2A8' : '#F2B888';
        const specks = [
          [-9, -5],
          [7, -6],
          [-4, 7],
          [9, 5],
          [1, -1],
        ];
        for (const [sx, sy] of specks) {
          ctx.fillStyle = oreColor;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = glintColor;
          ctx.fillRect(sx - 1.5, sy - 1.5, 2, 2);
        }
      }

      // Small mineral label tag for clarity
      if (n.kind !== 'stone') {
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = n.kind === 'gold_vein' ? '#FFE484' : '#F2B382';
        ctx.fillText(n.kind === 'gold_vein' ? 'GOLD ORE' : 'IRON ORE', 0, r + 12);
      }
    }

    // Harvest HP bar when damaged
    if (n.hp < n.maxHp) {
      const bw = 42;
      const ratio = Math.max(0, n.hp / n.maxHp);
      ctx.fillStyle = 'rgba(14, 12, 10, 0.82)';
      ctx.fillRect(-bw * 0.5, -n.radius - 13, bw, 5);
      ctx.fillStyle =
        n.kind === 'gold_vein'
          ? '#F5C445'
          : n.kind === 'iron_vein'
            ? '#E0884E'
            : n.kind === 'stone'
              ? '#C9C4B8'
              : '#7CE07C';
      ctx.fillRect(-bw * 0.5 + 1, -n.radius - 12, (bw - 2) * ratio, 3);
    }

    ctx.restore();
  }
}

function drawCrewAlly(
  ctx: CanvasRenderingContext2D,
  ally: RenderCrewAlly,
  time: number
) {
  ctx.save();
  ctx.translate(ally.x, ally.y);

  // Subtle golden invincible-ally ring
  ctx.strokeStyle = 'rgba(245, 190, 73, 0.72)';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, 20 + Math.sin(time * 5 + ally.x * 0.02) * 2, 0, Math.PI * 2);
  ctx.stroke();

  // Medic healing pulse wave when Dr. Lind heals player
  if (ally.healPulseTimer > 0) {
    const p = 1 - ally.healPulseTimer / 0.8;
    ctx.strokeStyle = `rgba(107, 230, 148, ${(1 - p) * 0.85})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + p * 95, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = 'rgba(14, 20, 14, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(ally.angle);
  const step = Math.sin(ally.walkPhase) * 3;
  ctx.fillStyle = '#2A1D17';
  ctx.beginPath();
  ctx.arc(step, -7.5, 4.4, 0, Math.PI * 2);
  ctx.arc(-step, 7.5, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Ally coat shoulders
  ctx.fillStyle = ally.coatColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#201B18';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Rifle / carbine held forward
  ctx.fillStyle = '#2D3135';
  ctx.fillRect(6, -3, 19, 6);
  ctx.fillStyle = '#8F979E';
  ctx.fillRect(14, -1.7, 11, 3.4);

  if (ally.muzzleFlash > 0) {
    ctx.fillStyle = '#FFCE6B';
    ctx.beginPath();
    ctx.ellipse(29, 0, 9.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hat / head
  ctx.fillStyle = ally.hatColor;
  ctx.beginPath();
  ctx.arc(1, 0, 7.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Nameplate showing ally is invincible crew
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tag = `${ally.name.toUpperCase()} · INVINCIBLE`;
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = 'rgba(20, 18, 16, 0.86)';
  roundRect(ctx, -tw * 0.5 - 6, -34, tw + 12, 16, 4);
  ctx.fill();
  ctx.fillStyle = ally.id === 'medic' ? '#82F0B0' : '#F5BE49';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, 0, -26);

  ctx.restore();
}

function drawHopeTownFoundryEnvironment(
  ctx: CanvasRenderingContext2D,
  layout: HopeTownFoundryLayout,
  time: number
) {
  // Sunlit grass surrounding HopeTown's industrial back yard
  ctx.fillStyle = '#5E8E4A';
  ctx.fillRect(0, 0, layout.width, layout.height);

  // Heavy compacted stone & brick foundry courtyard slab
  ctx.fillStyle = '#5F5B54';
  roundRect(ctx, 110, 90, layout.width - 220, layout.height - 230, 14);
  ctx.fill();
  ctx.strokeStyle = '#3B3732';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Brick courtyard tile lines
  ctx.strokeStyle = 'rgba(34, 30, 26, 0.24)';
  ctx.lineWidth = 1.2;
  for (let gx = 190; gx < layout.width - 120; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 94);
    ctx.lineTo(gx, layout.height - 144);
    ctx.stroke();
  }
  for (let gy = 170; gy < layout.height - 144; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(114, gy);
    ctx.lineTo(layout.width - 114, gy);
    ctx.stroke();
  }

  // Painted yellow foundry safety lanes leading to pads & anvil
  ctx.strokeStyle = 'rgba(245, 190, 73, 0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(175, 145, layout.width - 350, 560);
  ctx.setLineDash([]);

  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#F5E8C8';
  ctx.textAlign = 'center';
  ctx.fillText('HOPETOWN BACK FOUNDRY DISTRICT — ORE SMELTING & MOLDING YARD', layout.width * 0.5, 122);

  // Southern Boarding Track back to locomotive
  ctx.fillStyle = '#878073';
  ctx.fillRect(0, layout.height - 96, layout.width, 96);
  ctx.fillStyle = '#524030';
  for (let tx = 20; tx < layout.width; tx += 30) {
    ctx.fillRect(tx, layout.height - 62, 10, 52);
  }
  ctx.fillStyle = '#BCC3C9';
  ctx.fillRect(0, layout.height - 52, layout.width, 4);
  ctx.fillRect(0, layout.height - 20, layout.width, 4);

  const ex = layout.exitRect;
  const pulse = 0.55 + Math.sin(time * 4) * 0.25;
  ctx.fillStyle = `rgba(232, 144, 32, ${0.18 + pulse * 0.14})`;
  roundRect(ctx, ex.x, ex.y, ex.w, ex.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#E89020';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFF6DE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOARD TRAIN (Walk Here / E)', ex.x + ex.w * 0.5, ex.y + ex.h * 0.5);
}

function drawFoundryPads(
  ctx: CanvasRenderingContext2D,
  pads: FoundryPadSpot[],
  foundries: FoundryUnitState[],
  time: number
) {
  for (const pad of pads) {
    const unit = foundries[pad.padIndex];
    const level = unit?.built ? unit.tier : 0;
    const isSmelting = Boolean(unit?.activeRecipe && !unit.readyOutput);
    const isReady = Boolean(unit?.readyOutput);

    ctx.save();
    ctx.translate(pad.x, pad.y);

    // Concrete foundation pad
    ctx.fillStyle = 'rgba(18, 16, 14, 0.4)';
    roundRect(ctx, -78, -56, 160, 118, 8);
    ctx.fill();
    ctx.fillStyle = '#474542';
    roundRect(ctx, -80, -60, 160, 120, 8);
    ctx.fill();
    ctx.strokeStyle = isReady ? '#6BE694' : isSmelting ? '#FF9C38' : '#7C776E';
    ctx.lineWidth = isReady || isSmelting ? 2.6 : 1.8;
    ctx.stroke();

    if (level === 0) {
      // Unbuilt blueprint markings
      ctx.strokeStyle = 'rgba(245, 190, 73, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(-58, -38, 116, 76);
      ctx.setLineDash([]);

      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E8D8B5';
      ctx.textAlign = 'center';
      ctx.fillText(pad.label.toUpperCase(), 0, -6);
      ctx.fillStyle = '#F5BE49';
      ctx.fillText('PRESS E TO BUILD', 0, 12);
    } else {
      // Built Stone / Blast / Dreadnought Smelting Foundry
      const bodyColor = level >= 3 ? '#2B3038' : level === 2 ? '#4D3A34' : '#635B52';
      const trimColor = level >= 3 ? '#F5BE49' : level === 2 ? '#D9863B' : '#948B7E';

      ctx.fillStyle = bodyColor;
      roundRect(ctx, -60, -40, 120, 80, 6);
      ctx.fill();
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Glowing molten crucible pit in center
      const flicker = 0.72 + Math.sin(time * 11 + pad.padIndex * 2) * 0.22;
      if (isSmelting || isReady) {
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
        glow.addColorStop(0, `rgba(255, 224, 120, ${0.85 * flicker})`);
        glow.addColorStop(0.5, `rgba(255, 112, 32, ${0.55 * flicker})`);
        glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#1B1917';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSmelting || isReady ? '#FF9E2C' : '#4D3324';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      if (isSmelting || isReady) {
        ctx.fillStyle = '#FFF0A8';
        ctx.beginPath();
        ctx.arc(0, 0, 8 + Math.sin(time * 15) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twin smokestacks on upper corners
      for (const sx of [-42, 42]) {
        ctx.fillStyle = '#232629';
        ctx.beginPath();
        ctx.arc(sx, -24, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Status / Progress bar
      const tierLabel = `T${level} FOUNDRY`;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFF3D4';
      ctx.fillText(tierLabel, 0, -47);

      if (isReady) {
        ctx.fillStyle = 'rgba(20, 38, 24, 0.9)';
        roundRect(ctx, -56, 36, 112, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#6BE694';
        ctx.fillText('READY · PRESS E', 0, 48);
      } else if (isSmelting && unit && unit.duration > 0) {
        const pct = Math.max(
          0,
          Math.min(1, unit.progress / unit.duration)
        );
        ctx.fillStyle = 'rgba(18, 16, 14, 0.88)';
        ctx.fillRect(-52, 42, 104, 8);
        ctx.fillStyle = '#FF9C38';
        ctx.fillRect(-51, 43, 102 * pct, 6);
      } else {
        ctx.fillStyle = '#CFC7B8';
        ctx.fillText('IDLE · PRESS E', 0, 50);
      }
    }

    ctx.restore();
  }
}

function drawFoundryAnvil(
  ctx: CanvasRenderingContext2D,
  spot: { x: number; y: number },
  time: number
) {
  ctx.save();
  ctx.translate(spot.x, spot.y);

  // Subtle brass casting circle
  ctx.fillStyle = '#4B4843';
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D99426';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Heavy cast-iron molding anvil & ingot mold trough
  ctx.fillStyle = '#23262A';
  roundRect(ctx, -26, -13, 52, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#4A5058';
  roundRect(ctx, -22, -9, 44, 18, 3);
  ctx.fill();

  // Glowing freshly poured ingot bar
  const glow = 0.65 + Math.sin(time * 7) * 0.25;
  ctx.fillStyle = `rgba(255, 178, 66, ${glow})`;
  ctx.fillRect(-12, -4, 24, 8);

  ctx.font = '700 11px "JetBrains Mono", monospace';
  const label = 'MOLDING ANVIL & TOOL FORGE (E)';
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(20, 18, 16, 0.88)';
  roundRect(ctx, -tw * 0.5 - 8, -44, tw + 16, 19, 4);
  ctx.fill();
  ctx.fillStyle = '#FFE48F';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -34.5);

  ctx.restore();
}

function drawKragBot(
  ctx: CanvasRenderingContext2D,
  krag: ExploreRenderState['krag'],
  time: number
) {
  ctx.save();
  ctx.translate(krag.x, krag.y);

  // Subtle golden invincible ally aura ring
  ctx.strokeStyle = 'rgba(245, 190, 73, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 21 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
  ctx.stroke();

  // Shadow
  ctx.fillStyle = 'rgba(14, 18, 14, 0.4)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(krag.angle);
  const step = Math.sin(krag.walkPhase) * 3;
  ctx.fillStyle = '#2A1D17';
  ctx.beginPath();
  ctx.arc(step, -8, 4.8, 0, Math.PI * 2);
  ctx.arc(-step, 8, 4.8, 0, Math.PI * 2);
  ctx.fill();

  // Krag's crimson-brown armored pillager trenchcoat
  ctx.fillStyle = '#7D3025';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2A1512';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brass bandolier & heavy sawed-off scattergun
  ctx.fillStyle = '#D9A036';
  ctx.fillRect(-3, -11, 4, 22);
  ctx.fillStyle = '#2E3236';
  ctx.fillRect(6, -4, 21, 8);
  ctx.fillStyle = '#6E4C32';
  ctx.fillRect(3, -3.2, 8, 6.4);

  if (krag.muzzleFlash > 0) {
    ctx.fillStyle = '#FFAD42';
    ctx.beginPath();
    ctx.ellipse(32, 0, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Krag's helmet/head
  ctx.fillStyle = '#B84A34';
  ctx.beginPath();
  ctx.arc(1, 0, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Overhead Invincible Ally Tag
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tag = 'KRAG · INVINCIBLE ALLY';
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = 'rgba(22, 18, 16, 0.88)';
  roundRect(ctx, -tw * 0.5 - 6, -34, tw + 12, 17, 4);
  ctx.fill();
  ctx.fillStyle = '#F5BE49';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, 0, -25.5);

  ctx.restore();
}

function drawMedkits(
  ctx: CanvasRenderingContext2D,
  medkits: ExploreRenderState['medkits'],
  time: number
) {
  for (const mk of medkits) {
    const bob = Math.sin(time * 5 + mk.bob) * 2.5;
    ctx.save();
    ctx.translate(mk.x, mk.y + bob);
    ctx.fillStyle = 'rgba(107, 230, 148, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2F5F2';
    roundRect(ctx, -11, -9, 22, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#3C9A6E';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#D93B3B';
    ctx.fillRect(-2.5, -6, 5, 12);
    ctx.fillRect(-6, -2.5, 12, 5);
    ctx.restore();
  }
}

function drawDecals(ctx: CanvasRenderingContext2D, decals: RenderDecal[]) {
  for (const d of decals) {
    ctx.save();
    ctx.globalAlpha = d.alpha * 0.65;
    ctx.fillStyle = d.kind === 'ichor' ? '#3F5234' : '#2E2B28';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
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
    const r = 6 * pulse;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = '#D6891B';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7C95C';
    ctx.beginPath();
    ctx.arc(-0.6, -0.6, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawZombies(ctx: CanvasRenderingContext2D, zombies: RenderZombie[]) {
  for (const z of zombies) {
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.angle);
    const wobble = Math.sin(z.walkPhase) * 2.5;
    const armReach = z.radius * 0.85 + Math.sin(z.walkPhase * 1.2) * 3 + z.attackSwing * 7;

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, z.radius * 1.05, z.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    let skin = '#6E825E';
    let cloth = '#3E3935';
    let eye = '#E64B3C';
    if (z.kind === 'runner') {
      skin = '#8A6F68';
      cloth = '#592E2B';
      eye = '#FF5533';
    } else if (z.kind === 'spitter') {
      skin = '#669454';
      cloth = '#2E402B';
      eye = '#B5FF4D';
    } else if (z.kind === 'brute') {
      skin = '#5E6E58';
      cloth = '#343638';
      eye = '#FF8C24';
    }
    if (z.hitFlash > 0) {
      skin = '#F3EAD8';
      cloth = '#D9CBB4';
    }

    ctx.strokeStyle = skin;
    ctx.lineWidth = z.kind === 'brute' ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -z.radius * 0.65);
    ctx.lineTo(armReach, -z.radius * 0.42 + wobble * 0.5);
    ctx.moveTo(2, z.radius * 0.65);
    ctx.lineTo(armReach, z.radius * 0.42 - wobble * 0.5);
    ctx.stroke();

    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius * 0.72, z.radius * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(z.radius * 0.24, wobble * 0.25, z.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(z.radius * 0.55, -z.radius * 0.22, 1.8, 0, Math.PI * 2);
    ctx.arc(z.radius * 0.55, z.radius * 0.22, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (z.hp < z.maxHp) {
      const bw = Math.max(24, z.radius * 2);
      const ratio = Math.max(0, z.hp / z.maxHp);
      ctx.fillStyle = 'rgba(12,10,9,0.75)';
      ctx.fillRect(z.x - bw * 0.5, z.y - z.radius - 11, bw, 4.5);
      ctx.fillStyle = '#D94B38';
      ctx.fillRect(z.x - bw * 0.5 + 1, z.y - z.radius - 10, (bw - 2) * ratio, 2.5);
    }
  }
}

function drawProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: RenderProjectile[]
) {
  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    if (p.fromEnemy) {
      ctx.fillStyle = '#A8F244';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.isExplosive) {
      ctx.fillStyle = '#FF7E2E';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius * 1.2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
      ctx.fillStyle = '#FFF8DC';
      ctx.fillRect(-2, -1.5, 6, 3);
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
      ctx.lineWidth = Math.max(1.5, 5 * (1 - t));
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, size), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, size), 0, Math.PI * 2);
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
    ctx.font = `700 ${Math.round(13 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}

function drawRaidCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  reloading: boolean,
  reloadProgress: number,
  recoil: number
) {
  const spread = 8 + recoil * 10;
  ctx.save();
  ctx.translate(x, y);
  if (reloading) {
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#E89020';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * reloadProgress);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 3.2;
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

    ctx.strokeStyle = '#FFF7E0';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#E89020';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =========================================================================
// EXPLORATION DAY-NIGHT LIGHTING (Town Streetlamps & Raid Flashlight)
// =========================================================================
let exploreLightCanvas: HTMLCanvasElement | null = null;
let exploreLightCtx: CanvasRenderingContext2D | null = null;

function ensureExploreLightCanvas(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  if (!exploreLightCanvas) {
    exploreLightCanvas = document.createElement('canvas');
    exploreLightCtx = exploreLightCanvas.getContext('2d');
  }
  if (exploreLightCanvas.width !== w || exploreLightCanvas.height !== h) {
    exploreLightCanvas.width = w;
    exploreLightCanvas.height = h;
  }
  return exploreLightCtx;
}

function punchExploreRadial(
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

function punchExploreCone(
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
  const grad = lctx.createRadialGradient(0, 0, 4, 0, 0, length);
  grad.addColorStop(0, `rgba(0, 0, 0, ${s.toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(0, 0, 0, ${(s * 0.72).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  lctx.fillStyle = grad;
  lctx.beginPath();
  lctx.moveTo(0, -8);
  lctx.arc(0, 0, length, -halfSpreadRad, halfSpreadRad);
  lctx.lineTo(0, 8);
  lctx.closePath();
  lctx.fill();
  lctx.restore();
}

function drawExploreHalo(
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

function drawExploreAtmosphereAndLights(
  ctx: CanvasRenderingContext2D,
  state: ExploreRenderState
) {
  const { width, height, zoom, time, player, krag } = state;
  const cycle = evaluateDayCycle(state.dayProgress);
  const isRaid = state.mode === 'RAID_EXPLORE';
  // Indoor warehouse stays slightly moodier than open daytime meadows, and darkens naturally at night
  const effectiveDarkness = isRaid
    ? Math.min(0.76, cycle.darkness * 0.85 + 0.14)
    : cycle.darkness * 0.92;
  const lanternActive = cycle.nightFactor > 0.12 || state.lightsOn;
  const flicker = 0.95 + Math.sin(time * 12.3) * 0.03 + Math.sin(time * 23.7) * 0.02;

  if (effectiveDarkness > 0.015) {
    const lctx = ensureExploreLightCanvas(width, height);
    if (lctx && exploreLightCanvas) {
      lctx.save();
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, exploreLightCanvas.width, exploreLightCanvas.height);

      const [ar, ag, ab] = cycle.ambientRgb;
      const fillR = isRaid && cycle.nightFactor < 0.3 ? 28 : ar;
      const fillG = isRaid && cycle.nightFactor < 0.3 ? 32 : ag;
      const fillB = isRaid && cycle.nightFactor < 0.3 ? 40 : ab;
      lctx.fillStyle = `rgba(${fillR}, ${fillG}, ${fillB}, ${effectiveDarkness.toFixed(3)})`;
      lctx.fillRect(0, 0, exploreLightCanvas.width, exploreLightCanvas.height);

      lctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
      lctx.scale(zoom, zoom);
      lctx.translate(-state.cameraX, -state.cameraY);
      lctx.globalCompositeOperation = 'destination-out';

      if (state.mode === 'TOWN_EXPLORE' && state.townLayout) {
        const town = state.townLayout;
        // Player personal brass railway lantern
        punchExploreRadial(lctx, player.x, player.y, 18, lanternActive ? 250 : 155, 0.92 * flicker);
        // Station boarding gate lamp
        punchExploreRadial(
          lctx,
          town.exitRect.x + town.exitRect.w * 0.5,
          town.exitRect.y + town.exitRect.h * 0.5,
          20,
          240,
          0.9
        );
        // Glowing warm plaza fountain, doorway lamps on buildings, & market stall lamps
        for (const ob of town.obstacles) {
          if (ob.kind === 'fountain') {
            punchExploreRadial(lctx, ob.x + ob.w * 0.5, ob.y + ob.h * 0.5, 20, 260, 0.88);
          } else if (
            ob.kind === 'house' ||
            ob.kind === 'shop' ||
            ob.kind === 'hall' ||
            ob.kind === 'mill' ||
            ob.kind === 'greenhouse'
          ) {
            punchExploreRadial(lctx, ob.x + ob.w * 0.5, ob.y + ob.h + 14, 12, 185, 0.78);
          } else if (ob.kind === 'stall') {
            punchExploreRadial(lctx, ob.x + ob.w * 0.5, ob.y + ob.h + 12, 10, 135, 0.75);
          }
        }
        // NPC handheld lanterns
        for (const npc of town.npcs) {
          punchExploreRadial(lctx, npc.x, npc.y, 10, 125, 0.72);
        }
        // Torn paper scrap unmistakable golden beacon at night
        if (!state.paperCollected) {
          punchExploreRadial(lctx, town.paperItem.x, town.paperItem.y, 8, 130, 0.88);
        }
      } else if (isRaid && state.raidLayout) {
        const raid = state.raidLayout;
        // Player close aura + aimed tactical flashlight cone
        punchExploreRadial(lctx, player.x, player.y, 16, 175, 0.9);
        if (lanternActive || cycle.nightFactor > 0.08) {
          punchExploreCone(lctx, player.x, player.y, player.angle, 390, 0.34, 0.94 * flicker);
        }
        // Muzzle flash punches bright burst
        if (player.muzzleFlash > 0.05) {
          punchExploreRadial(lctx, player.x, player.y, 24, 240, 0.95);
        }
        // Invincible Krag AI bot lantern + scattergun muzzle glow
        if (krag.active) {
          punchExploreRadial(lctx, krag.x, krag.y, 18, 220, 0.9);
          if (krag.muzzleFlash > 0.05) {
            punchExploreRadial(lctx, krag.x, krag.y, 24, 230, 0.95);
          }
        }
        // Overhead warehouse work-lamps distributed cleanly through the compound
        const cols = [0.22, 0.5, 0.78];
        const rows = [0.25, 0.55, 0.82];
        for (const cx of cols) {
          for (const cy of rows) {
            punchExploreRadial(
              lctx,
              raid.width * cx,
              raid.height * cy,
              22,
              210,
              0.68
            );
          }
        }
        // Projectiles & explosions illuminate dark corners
        for (const p of state.projectiles) {
          punchExploreRadial(lctx, p.x, p.y, 2, p.isExplosive ? 95 : 44, 0.55);
        }
      } else if (state.mode === 'FOREST_EXPLORE' && state.forestLayout) {
        const forest = state.forestLayout;
        punchExploreRadial(lctx, player.x, player.y, 18, lanternActive ? 225 : 165, 0.92);
        if (lanternActive || cycle.nightFactor > 0.08) {
          punchExploreCone(lctx, player.x, player.y, player.angle, 380, 0.34, 0.92 * flicker);
        }
        if (player.muzzleFlash > 0.05) {
          punchExploreRadial(lctx, player.x, player.y, 24, 240, 0.95);
        }
        for (const ally of state.crewAllies) {
          punchExploreRadial(lctx, ally.x, ally.y, 16, 195, 0.88);
          if (ally.muzzleFlash > 0.05) {
            punchExploreRadial(lctx, ally.x, ally.y, 20, 220, 0.95);
          }
        }
        if (!state.axeFound) {
          punchExploreRadial(lctx, forest.axeStump.x, forest.axeStump.y, 18, 175, 0.9);
        }
        punchExploreRadial(
          lctx,
          forest.exitRect.x + forest.exitRect.w * 0.5,
          forest.exitRect.y + forest.exitRect.h * 0.5,
          20,
          230,
          0.9
        );
      } else if (state.mode === 'HOPETOWN_FOUNDRY' && state.foundryLayout) {
        const fy = state.foundryLayout;
        punchExploreRadial(lctx, player.x, player.y, 18, 240, 0.92 * flicker);
        punchExploreRadial(lctx, fy.anvilSpot.x, fy.anvilSpot.y, 22, 240, 0.92);
        punchExploreRadial(
          lctx,
          fy.exitRect.x + fy.exitRect.w * 0.5,
          fy.exitRect.y + fy.exitRect.h * 0.5,
          20,
          230,
          0.9
        );
        for (const pad of fy.pads) {
          const unit = state.foundries[pad.padIndex];
          const built = Boolean(unit?.built && unit.tier > 0);
          punchExploreRadial(
            lctx,
            pad.x,
            pad.y,
            24,
            built ? 290 : 140,
            built ? 0.95 * flicker : 0.72
          );
        }
        for (const npc of fy.npcs) {
          punchExploreRadial(lctx, npc.x, npc.y, 10, 140, 0.8);
        }
      }

      lctx.restore();
      ctx.drawImage(exploreLightCanvas, 0, 0, width, height);
    }
  }

  // Additive warm lamp glows, molten foundry radiance & flashlight cone in world space
  if (cycle.nightFactor > 0.1 || isRaid || state.mode === 'HOPETOWN_FOUNDRY') {
    ctx.save();
    ctx.translate(width * 0.5 + state.shakeX, height * 0.5 + state.shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.cameraX, -state.cameraY);
    ctx.globalCompositeOperation = 'lighter';

    if (state.mode === 'TOWN_EXPLORE' && state.townLayout && cycle.nightFactor > 0.1) {
      const town = state.townLayout;
      const gAlpha = cycle.nightFactor * 0.24;
      drawExploreHalo(ctx, player.x, player.y, 95, '255, 214, 134', gAlpha * 0.9);
      drawExploreHalo(
        ctx,
        town.exitRect.x + town.exitRect.w * 0.5,
        town.exitRect.y + town.exitRect.h * 0.5,
        115,
        '255, 206, 118',
        gAlpha
      );
      for (const ob of town.obstacles) {
        if (ob.kind === 'fountain') {
          drawExploreHalo(ctx, ob.x + ob.w * 0.5, ob.y + ob.h * 0.5, 130, '255, 220, 146', gAlpha);
        } else if (
          ob.kind === 'house' ||
          ob.kind === 'shop' ||
          ob.kind === 'hall' ||
          ob.kind === 'mill' ||
          ob.kind === 'greenhouse'
        ) {
          drawExploreHalo(ctx, ob.x + ob.w * 0.5, ob.y + ob.h + 12, 85, '255, 198, 108', gAlpha * 0.85);
        }
      }
    } else if (
      (isRaid || state.mode === 'FOREST_EXPLORE') &&
      (lanternActive || cycle.nightFactor > 0.08)
    ) {
      // Tactical flashlight volumetric spill
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);
      const coneAlpha = 0.1 + cycle.nightFactor * 0.18;
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 360);
      grad.addColorStop(0, `rgba(255, 238, 186, ${coneAlpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 224, 152, ${(coneAlpha * 0.35).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 210, 130, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.arc(0, 0, 360, -0.32, 0.32);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (krag.active) {
        drawExploreHalo(ctx, krag.x, krag.y, 92, '255, 208, 102', 0.12 + cycle.nightFactor * 0.18);
      }
      for (const ally of state.crewAllies) {
        drawExploreHalo(ctx, ally.x, ally.y, 82, '255, 214, 128', 0.08 + cycle.nightFactor * 0.16);
      }
    } else if (state.mode === 'HOPETOWN_FOUNDRY' && state.foundryLayout) {
      const baseGlow = 0.14 + cycle.nightFactor * 0.24;
      for (const pad of state.foundryLayout.pads) {
        const unit = state.foundries[pad.padIndex];
        if (unit?.built && unit.tier > 0) {
          drawExploreHalo(
            ctx,
            pad.x,
            pad.y,
            145,
            unit.activeRecipe || unit.readyOutput ? '255, 146, 52' : '255, 196, 110',
            baseGlow * flicker
          );
        }
      }
      drawExploreHalo(
        ctx,
        state.foundryLayout.anvilSpot.x,
        state.foundryLayout.anvilSpot.y,
        105,
        '255, 204, 116',
        baseGlow * 0.8
      );
    }

    ctx.restore();
  }

  // Screen-space golden hour / dawn warmth wash
  if (cycle.warmGlaze > 0.02) {
    const [gr, gg, gb] = cycle.glazeRgb;
    const sunGrad = ctx.createLinearGradient(0, 0, width * 0.85, height);
    sunGrad.addColorStop(0, `rgba(${gr}, ${gg}, ${gb}, ${(cycle.warmGlaze * 0.55).toFixed(3)})`);
    sunGrad.addColorStop(0.6, `rgba(${gr}, ${gg}, ${gb}, ${(cycle.warmGlaze * 0.16).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);
  }
}

