import type {
  ExploreNpc,
  ExploreObstacle,
  ExplorePaperItem,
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
import type { WeaponId } from './types';

export interface ExploreRenderState {
  mode: 'TOWN_EXPLORE' | 'RAID_EXPLORE';
  width: number;
  height: number;
  zoom: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  townLayout: TownLayout | null;
  raidLayout: RaidLayout | null;
  paperCollected: boolean;
  player: {
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
    weapon: WeaponId;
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
  // Bright sunlit meadow backdrop outside arena edges
  ctx.fillStyle = state.townLayout?.grassColor ?? '#5D9249';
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
  }

  // Draw the player character on foot
  drawPlayerOnFoot(ctx, state.player, state.mode === 'RAID_EXPLORE');

  // Projectiles, particles & floating callouts
  drawProjectiles(ctx, state.projectiles);
  drawParticles(ctx, state.particles);
  drawFloatingTexts(ctx, state.floatingTexts);

  // Floating context prompt above the player when near an NPC, paper scrap, or train gate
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

  // Crosshair during Warehouse Raid combat
  if (state.showReticle && state.mode === 'RAID_EXPLORE') {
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
  showWeapon: boolean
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

  if (showWeapon) {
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

  // Engineer cap & goggles
  ctx.fillStyle = '#3B4248';
  ctx.beginPath();
  ctx.arc(1, 0, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E89020';
  ctx.fillRect(4.2, -4.5, 2.5, 9);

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
