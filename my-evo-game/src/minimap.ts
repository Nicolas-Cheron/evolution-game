import type { GameState } from "./types";
import { Phase } from "./types";
import { WORLD_W, WORLD_H, PHASE_PLAYER_COLOR } from "./constants";

const MAP_W = 140;
const MAP_H = 94;
const PAD = 8;

export function drawMinimap(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  canvasW: number,
  canvasH: number,
) {
  const ox = canvasW - MAP_W - PAD;
  const oy = canvasH - MAP_H - PAD;

  // Background
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.beginPath();
  (ctx as any).roundRect(ox, oy, MAP_W, MAP_H, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 0.5;
  ctx.stroke();

  const scaleX = MAP_W / WORLD_W;
  const scaleY = MAP_H / WORLD_H;

  // Habitats
  for (const h of state.habitats) {
    const hcols: Record<Phase, string> = {
      [Phase.OCEAN]: "#5DCAA5",
      [Phase.LAND]: "#97C459",
      [Phase.CIVILIZATION]: "#AFA9EC",
    };
    ctx.fillStyle = hcols[h.phase];
    ctx.fillRect(
      ox + h.pos.x * scaleX - 2,
      oy + h.pos.y * scaleY - 2,
      4, 4,
    );
  }

  // Creatures (dots)
  for (const c of state.creatures) {
    if (c.dead) continue;
    ctx.fillStyle = c.color + "99";
    ctx.beginPath();
    ctx.arc(ox + c.pos.x * scaleX, oy + c.pos.y * scaleY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corpses
  for (const c of state.corpses) {
    ctx.fillStyle = "#7F77DD88";
    ctx.beginPath();
    ctx.arc(ox + c.pos.x * scaleX, oy + c.pos.y * scaleY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Camera viewport rect
  const vx = ox + state.camera.x * scaleX;
  const vy = oy + state.camera.y * scaleY;
  const vw = 800 * scaleX;
  const vh = 500 * scaleY;
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 0.5;
  ctx.strokeRect(vx, vy, vw, vh);

  // Player dot
  const px = ox + state.player.pos.x * scaleX;
  const py = oy + state.player.pos.y * scaleY;
  ctx.fillStyle = PHASE_PLAYER_COLOR[state.phase];
  ctx.beginPath();
  ctx.arc(px, py, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 0.8;
  ctx.stroke();
}