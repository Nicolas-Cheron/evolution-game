import type { GameState } from "./types";
import { Phase } from "./types";
import {
  CANVAS_W, CANVAS_H,
  PHASE_BG, PHASE_GRID_COLOR, PHASE_PLAYER_COLOR,
} from "./constants";
import { drawMinimap } from "./minimap";

// ── World-to-screen helpers ──────────────────────────────────────────────────

function wx(state: GameState, x: number): number { return x - state.camera.x; }
function wy(state: GameState, y: number): number { return y - state.camera.y; }

function isOnScreen(state: GameState, x: number, y: number, r: number): boolean {
  const sx = wx(state, x);
  const sy = wy(state, y);
  return sx + r > -20 && sx - r < CANVAS_W + 20 && sy + r > -20 && sy - r < CANVAS_H + 20;
}

// ── Main render ──────────────────────────────────────────────────────────────

export function render(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  if (state.totalEvolutions >= 2) {
    drawImmersiveScene(ctx, state, tick);
  } else {
    drawBackground(ctx, state);
    drawGrid(ctx, state);
    drawHabitats(ctx, state);
    drawCorpses(ctx, state);
    drawDNAOrbs(ctx, state, tick);
    drawCreatures(ctx, state);
    drawParticles(ctx, state);
    drawPlayer(ctx, state, tick);
    drawAbsorptionAura(ctx, state, tick);
    drawMinimap(ctx, state, CANVAS_W, CANVAS_H);
  }
  if (state.gameOver) drawGameOver(ctx, state);
}

function drawImmersiveScene(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  drawImmersiveBackground(ctx, state, tick);
  drawImmersiveTerrain(ctx, state, tick);
  drawImmersiveHabitats(ctx, state);
  drawImmersiveCollectibles(ctx, state, tick);
  drawImmersiveCreatures(ctx, state);
  drawThirdPersonPlayer(ctx, state, tick);
  drawImmersiveOverlay(ctx, state);
}

function getForwardVector(state: GameState): { x: number; y: number } {
  const len = Math.hypot(state.viewDirection.x, state.viewDirection.y);
  if (len > 0.0001) {
    return { x: state.viewDirection.x / len, y: state.viewDirection.y / len };
  }
  return { x: 0, y: -1 };
}

function getCameraOrigin(state: GameState): { x: number; y: number } {
  const forward = getForwardVector(state);
  const backDistance = 90;
  return {
    x: state.player.pos.x - forward.x * backDistance,
    y: state.player.pos.y - forward.y * backDistance,
  };
}

function projectPoint(state: GameState, x: number, y: number): { x: number; depth: number; scale: number; baseY: number } {
  const forward = getForwardVector(state);
  const right = { x: forward.y, y: -forward.x };
  const camera = getCameraOrigin(state);
  const relX = x - camera.x;
  const relY = y - camera.y;
  const depth = relX * forward.x + relY * forward.y;
  const lateral = relX * right.x + relY * right.y;
  const safeDepth = Math.max(40, depth);
  const scale = Math.min(6, 320 / safeDepth);
  return {
    x: CANVAS_W / 2 + lateral * scale,
    depth,
    scale,
    baseY: CANVAS_H * 0.82 - Math.min(120, depth * 0.05),
  };
}

function drawImmersiveBackground(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  if (state.phase === Phase.OCEAN) {
    sky.addColorStop(0, "#89b7ff");
    sky.addColorStop(0.5, "#dcecff");
    sky.addColorStop(1, "#4e79aa");
  } else {
    sky.addColorStop(0, "#cfe1b8");
    sky.addColorStop(0.5, "#b1c98d");
    sky.addColorStop(1, "#6b8750");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const horizon = CANVAS_H * 0.46;
  const fog = ctx.createLinearGradient(0, horizon - 40, 0, CANVAS_H);
  fog.addColorStop(0, "rgba(255,255,255,0.08)");
  fog.addColorStop(1, "rgba(16,28,14,0.28)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, horizon - 40, CANVAS_W, CANVAS_H - horizon + 40);

  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(CANVAS_W * 0.78, CANVAS_H * 0.18, 30, 0, Math.PI * 2);
  ctx.fill();

  drawDistantRidges(ctx, state, tick);
}

function drawDistantRidges(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const baseY = CANVAS_H * 0.58;
  const forward = getForwardVector(state);
  ctx.fillStyle = "rgba(18,38,14,0.35)";
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= CANVAS_W; x += 32) {
    const wave = Math.sin((x + tick * 0.25) * 0.02 + forward.x * 2.2) * 14;
    const ridge = baseY - 34 + wave + Math.sin(x * 0.01) * 10;
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();
}

function drawImmersiveTerrain(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const horizon = CANVAS_H * 0.46;
  const ground = ctx.createLinearGradient(0, horizon, 0, CANVAS_H);
  ground.addColorStop(0, state.phase === Phase.OCEAN ? "#5e7d43" : "#56743b");
  ground.addColorStop(1, state.phase === Phase.OCEAN ? "#1f301a" : "#182313");
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, CANVAS_W, CANVAS_H - horizon);

  const forward = getForwardVector(state);
  const right = { x: forward.y, y: -forward.x };
  const cellSize = 150;
  const range = 7;
  const playerCellX = Math.floor(state.player.pos.x / cellSize);
  const playerCellY = Math.floor(state.player.pos.y / cellSize);

  for (let cy = playerCellY - range; cy <= playerCellY + range; cy++) {
    for (let cx = playerCellX - range; cx <= playerCellX + range; cx++) {
      const seed = hashCell(cx, cy);
      const worldX = (cx + 0.5) * cellSize;
      const worldY = (cy + 0.5) * cellSize;
      const relX = worldX - state.player.pos.x;
      const relY = worldY - state.player.pos.y;
      const depth = relX * forward.x + relY * forward.y;
      if (depth <= 30) continue;
      const lateral = relX * right.x + relY * right.y;
      if (Math.abs(lateral) > depth * 1.8) continue;

      const px = CANVAS_W / 2 + (lateral / depth) * 320;
      const scale = 300 / depth;
      const groundY = CANVAS_H * 0.84 - Math.min(80, depth * 0.03);

      if (seed < 0.18) {
        drawTreeBillboard(ctx, px, groundY, scale, seed);
      } else if (seed < 0.34) {
        drawRockBillboard(ctx, px, groundY, scale, seed);
      } else if (seed < 0.7) {
        drawGrassPatch(ctx, px, groundY, scale, seed, tick);
      }
    }
  }
}

function drawTreeBillboard(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, seed: number): void {
  const trunkH = 38 * scale;
  const canopyR = 18 * scale;
  ctx.fillStyle = "#4a351f";
  ctx.fillRect(x - 4 * scale, y - trunkH, 8 * scale, trunkH);
  ctx.fillStyle = seed > 0.09 ? "#355f25" : "#466f30";
  ctx.beginPath();
  ctx.arc(x, y - trunkH - canopyR * 0.5, canopyR, 0, Math.PI * 2);
  ctx.arc(x - canopyR * 0.7, y - trunkH - canopyR * 0.1, canopyR * 0.8, 0, Math.PI * 2);
  ctx.arc(x + canopyR * 0.75, y - trunkH - canopyR * 0.05, canopyR * 0.82, 0, Math.PI * 2);
  ctx.fill();
}

function drawRockBillboard(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, seed: number): void {
  const w = 22 * scale;
  const h = 14 * scale;
  ctx.fillStyle = seed > 0.5 ? "#5d635c" : "#70776d";
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.6, w * 0.9, h, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.ellipse(x - w * 0.2, y - h * 0.9, w * 0.3, h * 0.22, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGrassPatch(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, seed: number, tick: number): void {
  const blades = 5 + Math.floor(seed * 4);
  ctx.strokeStyle = seed > 0.5 ? "#7fa63d" : "#6b8d31";
  ctx.lineWidth = Math.max(1, scale * 1.2);
  for (let i = 0; i < blades; i++) {
    const offset = (i - blades / 2) * 3.5 * scale;
    const sway = Math.sin(tick * 0.04 + seed * 9 + i) * 2 * scale;
    ctx.beginPath();
    ctx.moveTo(x + offset, y);
    ctx.lineTo(x + offset + sway, y - 14 * scale - Math.abs(offset) * 0.2);
    ctx.stroke();
  }
}

function drawImmersiveHabitats(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const h of state.habitats) {
    const proj = projectPoint(state, h.pos.x, h.pos.y);
    if (proj.depth <= 50) continue;
    if (proj.x < -120 || proj.x > CANVAS_W + 120) continue;
    const width = Math.max(24, proj.scale * h.radius * 2.4);
    const height = Math.max(18, proj.scale * h.radius * 1.2);
    ctx.fillStyle = h.phase === Phase.OCEAN ? "rgba(80,170,140,0.35)" : "rgba(140,180,80,0.35)";
    ctx.strokeStyle = h.phase === Phase.OCEAN ? "rgba(93,202,165,0.8)" : "rgba(151,196,89,0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(proj.x - width / 2, proj.baseY - height, width, height, 8);
    ctx.fill();
    ctx.stroke();
  }
}

function drawImmersiveCollectibles(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  for (const orb of state.dnaOrbs) {
    if (orb.collected) continue;
    const proj = projectPoint(state, orb.pos.x, orb.pos.y);
    if (proj.depth <= 50) continue;
    if (proj.x < -60 || proj.x > CANVAS_W + 60) continue;
    const size = Math.max(4, proj.scale * orb.radius * 2.2);
    const bob = Math.sin(tick / 18 + orb.bobOffset) * Math.max(1, proj.scale * 1.5);
    const glow = ctx.createRadialGradient(proj.x, proj.baseY - size * 0.6, 0, proj.x, proj.baseY - size * 0.6, size * 2.5);
    glow.addColorStop(0, "rgba(175,169,236,0.42)");
    glow.addColorStop(1, "rgba(127,119,221,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(proj.x, proj.baseY - size * 0.6 + bob, size * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d9d6ff";
    ctx.beginPath();
    ctx.arc(proj.x, proj.baseY - size * 0.6 + bob, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawImmersiveCreatures(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const c of state.creatures) {
    if (c.dead) continue;
    const proj = projectPoint(state, c.pos.x, c.pos.y);
    if (proj.depth <= 25) continue;
    if (proj.x < -100 || proj.x > CANVAS_W + 100) continue;

    const width = Math.max(8, proj.scale * c.radius * 1.8);
    const height = Math.max(10, proj.scale * c.radius * 2.2);
    const baseY = proj.baseY;
    const flash = c.flashTimer > 0;
    const bodyColor = flash ? "#ffffff" : c.color;

    if (c.aggro && c.attack > 0) {
      ctx.fillStyle = "rgba(226,75,74,0.12)";
      ctx.beginPath();
      ctx.ellipse(proj.x, baseY - height * 0.55, width * 1.4, height * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    if (c.type === "fish" || c.type === "reptile") {
      ctx.ellipse(proj.x, baseY - height * 0.55, width, height * 0.55, 0, 0, Math.PI * 2);
    } else if (c.type === "shark" || c.type === "beast" || c.type === "soldier") {
      ctx.moveTo(proj.x, baseY - height);
      ctx.lineTo(proj.x + width * 0.7, baseY - height * 0.5);
      ctx.lineTo(proj.x + width * 0.2, baseY);
      ctx.lineTo(proj.x - width * 0.2, baseY);
      ctx.lineTo(proj.x - width * 0.7, baseY - height * 0.45);
      ctx.closePath();
    } else {
      ctx.arc(proj.x, baseY - height * 0.55, width * 0.55, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.strokeStyle = flash ? "#fff" : darken(c.color, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawImmersiveOverlay(ctx: CanvasRenderingContext2D, state: GameState): void {
  const vignette = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, CANVAS_W * 0.2, CANVAS_W / 2, CANVAS_H / 2, CANVAS_W * 0.68);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CANVAS_W / 2 - 10, CANVAS_H / 2);
  ctx.lineTo(CANVAS_W / 2 - 3, CANVAS_H / 2);
  ctx.moveTo(CANVAS_W / 2 + 3, CANVAS_H / 2);
  ctx.lineTo(CANVAS_W / 2 + 10, CANVAS_H / 2);
  ctx.moveTo(CANVAS_W / 2, CANVAS_H / 2 - 10);
  ctx.lineTo(CANVAS_W / 2, CANVAS_H / 2 - 3);
  ctx.moveTo(CANVAS_W / 2, CANVAS_H / 2 + 3);
  ctx.lineTo(CANVAS_W / 2, CANVAS_H / 2 + 10);
  ctx.stroke();

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(14, 14, 188, 40);
  ctx.fillStyle = "#f0f6ea";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("Mode troisième personne", 26, 38);
  ctx.font = "11px sans-serif";
  ctx.fillText(state.phase === Phase.OCEAN ? "Caméra arrière dynamique" : "Caméra derrière le joueur", 26, 52);
}

function drawThirdPersonPlayer(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const p = state.player;
  const bob = Math.sin(tick / 12) * 3;
  const bodyX = CANVAS_W / 2;
  const bodyY = CANVAS_H - 92 + bob;

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(bodyX, CANVAS_H - 20, 56, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PHASE_PLAYER_COLOR[state.phase];
  ctx.beginPath();
  ctx.arc(bodyX, bodyY - 18, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = darken(PHASE_PLAYER_COLOR[state.phase], 0.55);
  ctx.beginPath();
  ctx.arc(bodyX, bodyY + 12, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bodyX - 12, bodyY - 4);
  ctx.lineTo(bodyX - 24, bodyY + 12);
  ctx.moveTo(bodyX + 12, bodyY - 4);
  ctx.lineTo(bodyX + 24, bodyY + 12);
  ctx.stroke();

  if (p.hasThorns) {
    ctx.strokeStyle = "rgba(226,75,74,0.55)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + tick / 35;
      ctx.beginPath();
      ctx.moveTo(bodyX + Math.cos(ang) * 18, bodyY + 2 + Math.sin(ang) * 18);
      ctx.lineTo(bodyX + Math.cos(ang) * 28, bodyY + 2 + Math.sin(ang) * 28);
      ctx.stroke();
    }
  }

  if (p.hasPoison) {
    ctx.strokeStyle = "rgba(90,200,120,0.5)";
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bodyX, bodyY + 2, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function hashCell(x: number, y: number): number {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

// ── Background ───────────────────────────────────────────────────────────────

function drawBackground(ctx: CanvasRenderingContext2D, state: GameState): void {
  const bg = PHASE_BG[state.phase];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, bg.top);
  grad.addColorStop(0.5, bg.mid);
  grad.addColorStop(1, bg.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

// ── Grid ─────────────────────────────────────────────────────────────────────

function drawGrid(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.strokeStyle = PHASE_GRID_COLOR[state.phase];
  ctx.lineWidth = 1;
  const size = 60;
  const offX = -(state.camera.x % size);
  const offY = -(state.camera.y % size);
  for (let x = offX; x < CANVAS_W; x += size) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke();
  }
  for (let y = offY; y < CANVAS_H; y += size) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
  }
}

// ── Habitats ─────────────────────────────────────────────────────────────────

function drawHabitats(ctx: CanvasRenderingContext2D, state: GameState): void {
  const colors: Record<Phase, { fill: string; stroke: string }> = {
    [Phase.OCEAN]: { fill: "rgba(93,202,165,0.15)", stroke: "#5DCAA5" },
    [Phase.LAND]: { fill: "rgba(99,153,34,0.15)", stroke: "#639922" },
    [Phase.CIVILIZATION]: { fill: "rgba(127,119,221,0.2)", stroke: "#7F77DD" },
  };

  for (const h of state.habitats) {
    const sx = wx(state, h.pos.x);
    const sy = wy(state, h.pos.y);
    if (!isOnScreen(state, h.pos.x, h.pos.y, h.radius + 10)) continue;

    const col = colors[h.phase];
    ctx.fillStyle = col.fill;
    ctx.strokeStyle = col.stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx - h.radius, sy - h.radius * 0.7, h.radius * 2, h.radius * 1.4, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = col.stroke;
    ctx.fillText(h.label.split(" ")[0], sx, sy + 6);
  }
}

// ── Corpses ──────────────────────────────────────────────────────────────────

function drawCorpses(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const c of state.corpses) {
    if (!isOnScreen(state, c.pos.x, c.pos.y, c.radius + 20)) continue;
    const sx = wx(state, c.pos.x);
    const sy = wy(state, c.pos.y);
    const alpha = Math.min(1, c.timer / 80);

    ctx.globalAlpha = alpha;
    // Corpse body (desaturated)
    ctx.fillStyle = "#444";
    ctx.beginPath();
    ctx.arc(sx, sy, c.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // DNA pulse ring
    const pulse = Math.sin(Date.now() / 400) * 3;
    ctx.strokeStyle = "#7F77DD";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(sx, sy, c.radius + 8 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // "ADN" label
    ctx.fillStyle = "#AFA9EC";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ADN", sx, sy - c.radius - 6);

    ctx.globalAlpha = 1;
  }
}

// ── DNA Orbs ─────────────────────────────────────────────────────────────────

function drawDNAOrbs(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  for (const orb of state.dnaOrbs) {
    if (orb.collected) continue;
    if (!isOnScreen(state, orb.pos.x, orb.pos.y, orb.radius + 10)) continue;
    const sx = wx(state, orb.pos.x);
    const sy = wy(state, orb.pos.y) + Math.sin(tick / 20 + orb.bobOffset) * 3;

    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, orb.radius * 2);
    glow.addColorStop(0, "rgba(175,169,236,0.5)");
    glow.addColorStop(1, "rgba(127,119,221,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, orb.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#AFA9EC";
    ctx.beginPath();
    ctx.arc(sx, sy, orb.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#EEEDFE";
    ctx.beginPath();
    ctx.arc(sx - orb.radius * 0.3, sy - orb.radius * 0.3, orb.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Creatures ────────────────────────────────────────────────────────────────

function drawCreatures(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const c of state.creatures) {
    if (c.dead) continue;
    if (!isOnScreen(state, c.pos.x, c.pos.y, c.radius + 10)) continue;

    const sx = wx(state, c.pos.x);
    const sy = wy(state, c.pos.y);

    // Flash effect when hit
    const flash = c.flashTimer > 0;

    // Aggro aura for dangerous creatures
    if (c.aggro && c.attack > 0) {
      ctx.fillStyle = `rgba(226,75,74,0.08)`;
      ctx.beginPath();
      ctx.arc(sx, sy, c.radius + 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body
    ctx.fillStyle = flash ? "#ffffff" : c.color;
    ctx.beginPath();

    // Different shapes per type
    if (c.type === "fish" || c.type === "reptile") {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1.5, 0.7);
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.restore();
    } else if (c.type === "shark" || c.type === "beast" || c.type === "soldier") {
      // Spiky enemy
      drawSpiky(ctx, sx, sy, c.radius, 6);
    } else {
      ctx.arc(sx, sy, c.radius, 0, Math.PI * 2);
    }
    ctx.fill();

    // Outline
    ctx.strokeStyle = flash ? "#fff" : darken(c.color, 0.6);
    ctx.lineWidth = 1;
    ctx.stroke();

    // HP bar for non-prey
    if (c.attack > 0 && c.hp < c.maxHp) {
      drawHPBar(ctx, sx, sy - c.radius - 7, c.radius * 2, c.hp / c.maxHp);
    }
  }
}

function drawSpiky(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spikes: number): void {
  const inner = r * 0.7;
  const step = Math.PI / spikes;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = i * step - Math.PI / 2;
    if (i === 0) ctx.moveTo(x + rad * Math.cos(ang), y + rad * Math.sin(ang));
    else ctx.lineTo(x + rad * Math.cos(ang), y + rad * Math.sin(ang));
  }
  ctx.closePath();
}

function drawHPBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number): void {
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x - w / 2, y, w, 4);
  const hue = ratio > 0.5 ? "#5DCAA5" : ratio > 0.25 ? "#EF9F27" : "#E24B4A";
  ctx.fillStyle = hue;
  ctx.fillRect(x - w / 2, y, w * ratio, 4);
}

// ── Particles ────────────────────────────────────────────────────────────────

function drawParticles(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const pt of state.particles) {
    ctx.globalAlpha = pt.life / pt.maxLife;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(wx(state, pt.pos.x), wy(state, pt.pos.y), pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ── Player ───────────────────────────────────────────────────────────────────

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const p = state.player;
  const sx = wx(state, p.pos.x);
  const sy = wy(state, p.pos.y);
  const col = PHASE_PLAYER_COLOR[state.phase];

  // Outer glow
  const glow = ctx.createRadialGradient(sx, sy, p.radius * 0.3, sx, sy, p.radius * 2.5);
  glow.addColorStop(0, col + "55");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();

  // White ring
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Eyes — indicate phase
  const eyeCol = state.phase === Phase.CIVILIZATION ? "#E24B4A" : "#fff";
  ctx.fillStyle = eyeCol;
  const eyeOff = p.radius * 0.35;
  ctx.beginPath();
  ctx.arc(sx - eyeOff * 0.5, sy - eyeOff * 0.4, p.radius * 0.18, 0, Math.PI * 2);
  ctx.arc(sx + eyeOff * 0.5, sy - eyeOff * 0.4, p.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Poison aura
  if (p.hasPoison) {
    const pulse = (Math.sin(tick / 15) + 1) * 0.5;
    ctx.strokeStyle = `rgba(90,200,120,${0.3 + pulse * 0.3})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 5 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Thorns
  if (p.hasThorns) {
    ctx.strokeStyle = "rgba(226,75,74,0.6)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + tick / 40;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(ang) * p.radius, sy + Math.sin(ang) * p.radius);
      ctx.lineTo(sx + Math.cos(ang) * (p.radius + 6), sy + Math.sin(ang) * (p.radius + 6));
      ctx.stroke();
    }
  }
}

function drawAbsorptionAura(ctx: CanvasRenderingContext2D, state: GameState, tick: number): void {
  const p = state.player;
  const sx = wx(state, p.pos.x);
  const sy = wy(state, p.pos.y);
  const pulse = Math.sin(tick / 25) * 2;
  ctx.strokeStyle = "rgba(127,119,221,0.25)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(sx, sy, p.absorptionRange + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

// ── Game over ────────────────────────────────────────────────────────────────

function drawGameOver(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = "#E24B4A";
  ctx.font = "bold 42px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GAME OVER", CANVAS_W / 2, CANVAS_H / 2 - 40);

  ctx.fillStyle = "#fff";
  ctx.font = "18px sans-serif";
  ctx.fillText(`Score : ${state.score.toLocaleString()}   •   Kills : ${state.player.kills}`, CANVAS_W / 2, CANVAS_H / 2 + 5);
  ctx.fillText(`Évolutions : ${state.totalEvolutions}`, CANVAS_W / 2, CANVAS_H / 2 + 32);

  ctx.fillStyle = "rgba(93,202,165,0.9)";
  ctx.font = "14px sans-serif";
  ctx.fillText("Appuyez sur Recommencer pour rejouer", CANVAS_W / 2, CANVAS_H / 2 + 68);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function darken(hex: string, factor: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.floor(r * factor)},${Math.floor(g * factor)},${Math.floor(b * factor)})`;
}