import type { GameState, Player, Creature, Corpse, Particle, DNAOrb, Vec2 } from "./types";
import { Phase, CreatureType } from "./types";
import {
  PLAYER_START_RADIUS, PLAYER_START_HP, PLAYER_START_SPEED, PLAYER_START_ATTACK,
  PLAYER_START_DNA_NEEDED, PLAYER_ABSORPTION_RANGE, WORLD_W, WORLD_H,
  MAX_UPGRADES_PER_PHASE, CREATURE_TEMPLATES, PHASE_CREATURES, CORPSE_LIFETIME,
} from "./constants";
import { randRange, randInt, vec2 } from "./math";

let _idCounter = 0;
export function nextId(): number { return ++_idCounter; }

export function createPlayer(): Player {
  return {
    pos: vec2(WORLD_W / 2, WORLD_H / 2),
    radius: PLAYER_START_RADIUS,
    hp: PLAYER_START_HP,
    maxHp: PLAYER_START_HP,
    speed: PLAYER_START_SPEED,
    attack: PLAYER_START_ATTACK,
    dna: 0,
    dnaNeeded: PLAYER_START_DNA_NEEDED,
    evolutionPoints: 0,
    evolutionThreshold: 1,
    kills: 0,
    hasPoison: false,
    hasThorns: false,
    hasRegen: false,
    absorptionRange: PLAYER_ABSORPTION_RANGE,
  };
}

export function spawnCreature(phase: Phase, playerPos: Vec2, level: number): Creature {
  const pool = PHASE_CREATURES[phase];
  const type: CreatureType = pool[randInt(0, pool.length - 1)];
  const tpl = CREATURE_TEMPLATES[type];

  let x: number, y: number;
  const minDist = 200;
  let tries = 0;
  do {
    x = randRange(50, WORLD_W - 50);
    y = randRange(50, WORLD_H - 50);
    tries++;
  } while (
    Math.sqrt((x - playerPos.x) ** 2 + (y - playerPos.y) ** 2) < minDist &&
    tries < 30
  );

  const lvlMult = 1 + (level - 1) * 0.25;
  const r = randRange(tpl.radius[0], tpl.radius[1]);
  const baseHp = randRange(tpl.hp[0], tpl.hp[1]) * lvlMult;
  const baseAtk = randRange(tpl.attack[0], tpl.attack[1]) * lvlMult;
  const baseSpd = randRange(tpl.speed[0], tpl.speed[1]);
  const dna = randRange(tpl.dnaReward[0], tpl.dnaReward[1]) * lvlMult;

  return {
    id: nextId(),
    pos: vec2(x, y),
    radius: r,
    hp: baseHp,
    maxHp: baseHp,
    attack: baseAtk,
    speed: baseSpd,
    type,
    color: tpl.color,
    dnaReward: dna,
    aggro: false,
    dir: Math.random() * Math.PI * 2,
    changeDirAt: 0,
    dead: false,
    flashTimer: 0,
  };
}

export function createCorpse(c: Creature): Corpse {
  return {
    pos: vec2(c.pos.x, c.pos.y),
    radius: c.radius,
    color: c.color,
    dnaReward: c.dnaReward * 1.8,
    timer: CORPSE_LIFETIME,
    maxTimer: CORPSE_LIFETIME,
    creatureType: c.type,
  };
}

export function spawnParticles(
  particles: Particle[],
  pos: Vec2,
  color: string,
  count = 8,
  speed = 3,
) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = randRange(speed * 0.3, speed);
    particles.push({
      pos: vec2(pos.x, pos.y),
      vel: vec2(Math.cos(ang) * spd, Math.sin(ang) * spd),
      color,
      life: randRange(20, 40),
      maxLife: 40,
      radius: randRange(2, 5),
    });
  }
}

export function spawnDNAOrb(orbs: DNAOrb[], pos: Vec2, value: number) {
  // Scatter a few orbs around the position
  const count = Math.min(5, Math.ceil(value / 15));
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const d = randRange(10, 35);
    orbs.push({
      pos: vec2(pos.x + Math.cos(angle) * d, pos.y + Math.sin(angle) * d),
      radius: randRange(4, 8),
      value: value / count,
      bobOffset: Math.random() * Math.PI * 2,
      collected: false,
    });
  }
}

export function createGameState(): GameState {
  const player = createPlayer();
  const state: GameState = {
    phase: Phase.OCEAN,
    player,
    creatures: [],
    corpses: [],
    particles: [],
    dnaOrbs: [],
    habitats: [],
    tick: 0,
    evolutionUpgrades: 0,
    maxUpgradesPerPhase: MAX_UPGRADES_PER_PHASE,
    evoPending: false,
    gameOver: false,
    killLog: [],
    creatureIdCounter: 0,
    camera: vec2(player.pos.x - 400, player.pos.y - 250),
    worldW: WORLD_W,
    worldH: WORLD_H,
    score: 0,
    totalEvolutions: 0,
    viewDirection: vec2(0, -1),
  };

  for (let i = 0; i < 20; i++) {
    state.creatures.push(spawnCreature(Phase.OCEAN, player.pos, 1));
  }
  return state;
}