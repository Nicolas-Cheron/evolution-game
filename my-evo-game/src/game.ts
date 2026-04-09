import type { GameState, InputState, Creature } from "./types";
import { Phase } from "./types";
import {
  CANVAS_W, CANVAS_H, WORLD_W, WORLD_H,
  HP_REGEN_INTERVAL, PHASE_UNLOCK_EVOLUTIONS,
} from "./constants";
import { dist, angle, clamp, vec2, randRange } from "./math";
import {
  spawnCreature, createCorpse, spawnParticles, spawnDNAOrb, createGameState,
} from "./factory";
import { getAvailableUpgrades, getPhaseUnlockUpgrade } from "./upgrades";
import { sfxEat, sfxHit, sfxKill, sfxEvolve, sfxPhaseChange, sfxDNACollect, sfxGameOver } from "./audio";

const POISON_DAMAGE_PER_TICK = 0.04;
const THORN_REFLECT_RATIO = 0.4;
const COMBAT_INTERVAL = 30; // ticks between hits

// ── Public API ───────────────────────────────────────────────────────────────

export function initState(): GameState {
  return createGameState();
}

export function updateGame(state: GameState, input: InputState): void {
  if (state.gameOver || state.evoPending) return;
  state.tick++;

  updateViewDirection(state, input);
  movePlayer(state, input);
  updateCreatures(state);
  checkPlayerCreatureCollisions(state);
  collectDNAOrbs(state);
  updateCorpses(state);
  updateParticles(state);
  updateDNAOrbs(state);
  regenPlayer(state);
  maintainCreaturePopulation(state);
  updateCamera(state);
}

function isImmersiveMode(state: GameState): boolean {
  return state.totalEvolutions >= 2;
}

function updateViewDirection(state: GameState, input: InputState): void {
  if (isImmersiveMode(state)) {
    const centerX = CANVAS_W / 2;
    const centerY = CANVAS_H / 2;
    const mouseDX = input.mousePos.x - centerX;
    const mouseDY = input.mousePos.y - centerY;
    const mouseLen = Math.hypot(mouseDX, mouseDY);
    if (mouseLen > 18) {
      state.viewDirection.x = mouseDX / mouseLen;
      state.viewDirection.y = mouseDY / mouseLen;
      return;
    }

    if (input.touchDelta) {
      const touchLen = Math.hypot(input.touchDelta.x, input.touchDelta.y);
      if (touchLen > 0.1) {
        state.viewDirection.x = input.touchDelta.x / touchLen;
        state.viewDirection.y = input.touchDelta.y / touchLen;
      }
    }
    return;
  }

  let dx = 0;
  let dy = 0;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.touchDelta) {
    dx += input.touchDelta.x;
    dy += input.touchDelta.y;
  }

  const len = Math.hypot(dx, dy);
  if (len > 0.001) {
    state.viewDirection.x = dx / len;
    state.viewDirection.y = dy / len;
  }
}

// ── Player movement ──────────────────────────────────────────────────────────

function movePlayer(state: GameState, input: InputState): void {
  const p = state.player;
  let moveX = 0;
  let moveY = 0;

  if (input.up) moveY -= 1;
  if (input.down) moveY += 1;
  if (input.left) moveX -= 1;
  if (input.right) moveX += 1;

  // Touch joystick
  if (input.touchDelta) {
    moveX += input.touchDelta.x;
    moveY += input.touchDelta.y;
  }

  const len = Math.hypot(moveX, moveY);
  if (len > 0) {
    const normX = moveX / len;
    const normY = moveY / len;

    if (isImmersiveMode(state)) {
      const forward = normalize(state.viewDirection.x, state.viewDirection.y, 0, -1);
      const right = { x: forward.y, y: -forward.x };
      const worldDX = right.x * normX + forward.x * normY;
      const worldDY = right.y * normX + forward.y * normY;
      p.pos.x = clamp(p.pos.x + worldDX * p.speed, p.radius, WORLD_W - p.radius);
      p.pos.y = clamp(p.pos.y + worldDY * p.speed, p.radius, WORLD_H - p.radius);
    } else {
      p.pos.x = clamp(p.pos.x + normX * p.speed, p.radius, WORLD_W - p.radius);
      p.pos.y = clamp(p.pos.y + normY * p.speed, p.radius, WORLD_H - p.radius);
      state.viewDirection.x = normX;
      state.viewDirection.y = normY;
    }
  }
}

function normalize(x: number, y: number, fallbackX: number, fallbackY: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len > 0.0001) {
    return { x: x / len, y: y / len };
  }
  return { x: fallbackX, y: fallbackY };
}

// ── Camera ───────────────────────────────────────────────────────────────────

function updateCamera(state: GameState): void {
  const targetX = state.player.pos.x - CANVAS_W / 2;
  const targetY = state.player.pos.y - CANVAS_H / 2;
  state.camera.x += (targetX - state.camera.x) * 0.1;
  state.camera.y += (targetY - state.camera.y) * 0.1;
  state.camera.x = clamp(state.camera.x, 0, WORLD_W - CANVAS_W);
  state.camera.y = clamp(state.camera.y, 0, WORLD_H - CANVAS_H);
}

// ── Creatures AI ────────────────────────────────────────────────────────────

function updateCreatures(state: GameState): void {
  const p = state.player;

  for (const c of state.creatures) {
    if (c.dead) continue;

    // Flash timer
    if (c.flashTimer > 0) c.flashTimer--;

    const d = dist(p.pos, c.pos);
    const aggroRange = getAggroRange(c);

    c.aggro = d < aggroRange && !c.dead;

    if (c.aggro && aggroRange > 0) {
      // Chase player
      const ang = angle(c.pos, p.pos);
      c.pos.x = clamp(c.pos.x + Math.cos(ang) * c.speed * 0.75, c.radius, WORLD_W - c.radius);
      c.pos.y = clamp(c.pos.y + Math.sin(ang) * c.speed * 0.75, c.radius, WORLD_H - c.radius);
    } else {
      // Wander
      if (state.tick >= c.changeDirAt) {
        c.dir = Math.random() * Math.PI * 2;
        c.changeDirAt = state.tick + 60 + Math.random() * 80;
      }
      c.pos.x = clamp(c.pos.x + Math.cos(c.dir) * c.speed * 0.5, c.radius, WORLD_W - c.radius);
      c.pos.y = clamp(c.pos.y + Math.sin(c.dir) * c.speed * 0.5, c.radius, WORLD_H - c.radius);
    }
  }
}

function getAggroRange(c: Creature): number {
  // Imported via constants but repeated here for clarity
  switch (c.type) {
    case "shark": case "beast": case "soldier": return 160;
    case "fish": case "reptile": case "human": return 110;
    default: return 0;
  }
}

// ── Combat ───────────────────────────────────────────────────────────────────

function checkPlayerCreatureCollisions(state: GameState): void {
  const p = state.player;

  for (const c of state.creatures) {
    if (c.dead) continue;

    const d = dist(p.pos, c.pos);
    const contactDist = p.radius + c.radius;

    if (d < contactDist + 2) {
      if (c.attack === 0) {
        // Pure prey — absorb instantly
        absorbCreature(state, c, true);
        continue;
      }

      // Combat tick
      if (state.tick % COMBAT_INTERVAL === 0) {
        // Player attacks creature
        let dmg = p.attack;
        if (p.hasPoison) dmg += POISON_DAMAGE_PER_TICK * COMBAT_INTERVAL;
        c.hp -= dmg;
        c.flashTimer = 8;

        if (c.hp <= 0) {
          killCreature(state, c);
          continue;
        }

        // Creature attacks player
        let incoming = c.attack;
        if (p.hasThorns) {
          c.hp -= incoming * THORN_REFLECT_RATIO;
          spawnParticles(state.particles, c.pos, "#E24B4A", 4, 2);
          if (c.hp <= 0) { killCreature(state, c); continue; }
        }
        p.hp -= incoming;
        spawnParticles(state.particles, p.pos, "#E24B4A", 4, 2);
        sfxHit();

        if (p.hp <= 0) {
          p.hp = 0;
          state.gameOver = true;
          sfxGameOver();
          return;
        }
      }

      // Poison ticks even outside combat
      if (p.hasPoison && state.tick % 20 === 0) {
        c.hp -= POISON_DAMAGE_PER_TICK * 20;
        if (c.hp <= 0) { killCreature(state, c); continue; }
      }
    }
  }
}

function absorbCreature(state: GameState, c: Creature, instant: boolean): void {
  c.dead = true;
  spawnParticles(state.particles, c.pos, c.color, 6, 2.5);
  spawnParticles(state.particles, c.pos, "#7F77DD", 4, 2);
  addDNA(state, c.dnaReward);
  state.score += Math.floor(c.dnaReward);
  sfxEat();
  if (!instant) {
    state.player.kills++;
    logKill(state, c.type as string);
  }
}

function killCreature(state: GameState, c: Creature): void {
  c.dead = true;
  state.player.kills++;
  state.score += Math.floor(c.dnaReward * 1.5);
  spawnParticles(state.particles, c.pos, c.color, 10, 3.5);
  state.corpses.push(createCorpse(c));
  spawnDNAOrb(state.dnaOrbs, c.pos, c.dnaReward * 1.5);
  logKill(state, c.type as string);
  sfxKill();
}

function logKill(state: GameState, type: string): void {
  state.killLog.unshift(`☠ ${type}`);
  if (state.killLog.length > 4) state.killLog.pop();
}

// ── DNA / Evolution ──────────────────────────────────────────────────────────

export function addDNA(state: GameState, amount: number): void {
  const p = state.player;
  p.dna += amount;
  if (p.dna >= p.dnaNeeded) {
    p.dna -= p.dnaNeeded;
    p.dnaNeeded = Math.floor(p.dnaNeeded * 1.35);
    state.evolutionUpgrades++;
    state.totalEvolutions++;
    triggerEvolution(state);
  }
}

function triggerEvolution(state: GameState): void {
  state.evoPending = true;
  state.player.radius = Math.min(state.player.radius + 0.6, 28);
  sfxEvolve();
}

export function applyEvolutionChoice(state: GameState, choiceIndex: number, isPhaseUnlock: boolean): void {
  if (isPhaseUnlock) {
    advancePhase(state);
  } else {
    const upgrades = getAvailableUpgrades(state);
    if (upgrades[choiceIndex]) {
      upgrades[choiceIndex].apply(state.player);
    }
  }
  state.evoPending = false;
}

export function getEvolutionChoices(state: GameState) {
  const unlockThreshold = PHASE_UNLOCK_EVOLUTIONS[state.phase];
  const canUnlock = state.evolutionUpgrades >= unlockThreshold && state.phase !== Phase.CIVILIZATION;
  const phaseUnlock = canUnlock ? getPhaseUnlockUpgrade(state.phase) : null;
  const upgrades = getAvailableUpgrades(state);
  return { upgrades, phaseUnlock, canUnlock };
}

// ── Phase advancement ────────────────────────────────────────────────────────

function advancePhase(state: GameState): void {
  if (state.phase === Phase.OCEAN) state.phase = Phase.LAND;
  else if (state.phase === Phase.LAND) state.phase = Phase.CIVILIZATION;

  state.evolutionUpgrades = 0;
  state.creatures = [];
  state.corpses = [];
  state.dnaOrbs = [];

  state.player.maxHp += 15;
  state.player.hp = state.player.maxHp;
  state.player.attack += 3;
  sfxPhaseChange();

  for (let i = 0; i < 18; i++) {
    state.creatures.push(spawnCreature(state.phase, state.player.pos, 1));
  }
}

// ── Corpses ──────────────────────────────────────────────────────────────────

function updateCorpses(state: GameState): void {
  for (let i = state.corpses.length - 1; i >= 0; i--) {
    state.corpses[i].timer--;
    if (state.corpses[i].timer <= 0) state.corpses.splice(i, 1);
  }
}

// ── DNA Orbs ─────────────────────────────────────────────────────────────────

function collectDNAOrbs(state: GameState): void {
  const p = state.player;
  for (const orb of state.dnaOrbs) {
    if (orb.collected) continue;
    if (dist(p.pos, orb.pos) < p.absorptionRange + orb.radius) {
      orb.collected = true;
      addDNA(state, orb.value);
      spawnParticles(state.particles, orb.pos, "#7F77DD", 5, 2);
      sfxDNACollect();
    }
  }
}

function updateDNAOrbs(state: GameState): void {
  state.dnaOrbs = state.dnaOrbs.filter((o) => !o.collected);
}

// ── Particles ────────────────────────────────────────────────────────────────

function updateParticles(state: GameState): void {
  for (const pt of state.particles) {
    pt.pos.x += pt.vel.x;
    pt.pos.y += pt.vel.y;
    pt.vel.x *= 0.93;
    pt.vel.y *= 0.93;
    pt.life--;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

// ── HP Regen ─────────────────────────────────────────────────────────────────

function regenPlayer(state: GameState): void {
  const interval = state.player.hasRegen ? HP_REGEN_INTERVAL / 2 : HP_REGEN_INTERVAL;
  if (state.tick % interval === 0 && state.player.hp < state.player.maxHp) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + (state.player.hasRegen ? 3 : 1));
  }
}

// ── Population ───────────────────────────────────────────────────────────────

function maintainCreaturePopulation(state: GameState): void {
  const alive = state.creatures.filter((c) => !c.dead).length;
  const target = 18;
  if (alive < target && state.tick % 90 === 0) {
    const missing = Math.min(target - alive, 4);
    for (let i = 0; i < missing; i++) {
      state.creatures.push(spawnCreature(state.phase, state.player.pos, 1 + Math.floor(state.totalEvolutions / 3)));
    }
  }
  // Prune dead
  if (state.creatures.length > 60) {
    state.creatures = state.creatures.filter((c) => !c.dead);
  }
}

// ── Habitat ──────────────────────────────────────────────────────────────────

export function buildHabitat(state: GameState): void {
  const p = state.player;
  const offset = 60;
  const label = state.phase === Phase.CIVILIZATION ? "🏰 Forteresse" :
    state.phase === Phase.LAND ? "🏕 Camp" : "🪸 Récif";

  state.habitats.push({
    pos: vec2(
      clamp(p.pos.x + randRange(-offset, offset), 40, WORLD_W - 40),
      clamp(p.pos.y + randRange(-offset, offset), 40, WORLD_H - 40),
    ),
    phase: state.phase,
    radius: 30,
    label,
  });
}