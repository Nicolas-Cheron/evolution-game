import { Phase, CreatureType } from "./types";

export const CANVAS_W = 800;
export const CANVAS_H = 500;
export const WORLD_W = 2400;
export const WORLD_H = 1600;

export const FPS = 60;
export const TICK_MS = 1000 / FPS;

export const PLAYER_START_RADIUS = 6;
export const PLAYER_START_HP = 12;
export const PLAYER_START_SPEED = 2.2;
export const PLAYER_START_ATTACK = 2;
export const PLAYER_START_DNA_NEEDED = 100;
export const PLAYER_ABSORPTION_RANGE = 18;

export const HP_REGEN_INTERVAL = 150; // ticks
export const CORPSE_LIFETIME = 400;   // ticks
export const DNA_ORB_LIFETIME = 600;

export const MAX_UPGRADES_PER_PHASE = 5;

// How many total evolutions before phase unlock
export const PHASE_UNLOCK_EVOLUTIONS: Record<Phase, number> = {
  [Phase.OCEAN]: 5,
  [Phase.LAND]: 5,
  [Phase.CIVILIZATION]: 99,
};

export interface CreatureTemplate {
  type: CreatureType;
  radius: [number, number];
  hp: [number, number];
  attack: [number, number];
  speed: [number, number];
  color: string;
  dnaReward: [number, number];
  aggroRange: number;
  isPrey: boolean;
}

export const CREATURE_TEMPLATES: Record<CreatureType, CreatureTemplate> = {
  [CreatureType.PLANKTON]: {
    type: CreatureType.PLANKTON, radius: [3, 5], hp: [2, 4], attack: [0, 0],
    speed: [0.5, 1.0], color: "#FAC775", dnaReward: [8, 14], aggroRange: 0, isPrey: true,
  },
  [CreatureType.FISH]: {
    type: CreatureType.FISH, radius: [5, 8], hp: [8, 16], attack: [1, 2],
    speed: [1.2, 2.0], color: "#85B7EB", dnaReward: [15, 25], aggroRange: 100, isPrey: false,
  },
  [CreatureType.SHARK]: {
    type: CreatureType.SHARK, radius: [10, 16], hp: [20, 40], attack: [3, 6],
    speed: [1.5, 2.5], color: "#E24B4A", dnaReward: [40, 70], aggroRange: 150, isPrey: false,
  },
  [CreatureType.INSECT]: {
    type: CreatureType.INSECT, radius: [3, 5], hp: [3, 6], attack: [0.5, 1],
    speed: [1.5, 2.5], color: "#C0DD97", dnaReward: [10, 18], aggroRange: 0, isPrey: true,
  },
  [CreatureType.REPTILE]: {
    type: CreatureType.REPTILE, radius: [7, 11], hp: [12, 24], attack: [2, 4],
    speed: [1.0, 1.8], color: "#EF9F27", dnaReward: [25, 45], aggroRange: 110, isPrey: false,
  },
  [CreatureType.BEAST]: {
    type: CreatureType.BEAST, radius: [12, 18], hp: [30, 55], attack: [4, 8],
    speed: [1.8, 2.8], color: "#D85A30", dnaReward: [60, 100], aggroRange: 160, isPrey: false,
  },
  [CreatureType.HUMAN]: {
    type: CreatureType.HUMAN, radius: [5, 7], hp: [20, 40], attack: [4, 8],
    speed: [1.8, 2.5], color: "#F0997B", dnaReward: [50, 90], aggroRange: 120, isPrey: false,
  },
  [CreatureType.SOLDIER]: {
    type: CreatureType.SOLDIER, radius: [7, 10], hp: [40, 70], attack: [7, 14],
    speed: [1.6, 2.4], color: "#993C1D", dnaReward: [100, 180], aggroRange: 180, isPrey: false,
  },
};

export const PHASE_CREATURES: Record<Phase, CreatureType[]> = {
  [Phase.OCEAN]: [CreatureType.PLANKTON, CreatureType.PLANKTON, CreatureType.FISH, CreatureType.FISH, CreatureType.SHARK],
  [Phase.LAND]: [CreatureType.INSECT, CreatureType.INSECT, CreatureType.REPTILE, CreatureType.REPTILE, CreatureType.BEAST],
  [Phase.CIVILIZATION]: [CreatureType.HUMAN, CreatureType.HUMAN, CreatureType.SOLDIER],
};

export const PHASE_LABELS: Record<Phase, string> = {
  [Phase.OCEAN]: "Océan primitif",
  [Phase.LAND]: "Terre ferme",
  [Phase.CIVILIZATION]: "Civilisation",
};

export const PHASE_BG: Record<Phase, { top: string; mid: string; bottom: string }> = {
  [Phase.OCEAN]: { top: "#040d1f", mid: "#0a1e42", bottom: "#122d5e" },
  [Phase.LAND]: { top: "#0d1a06", mid: "#152d0a", bottom: "#1e4010" },
  [Phase.CIVILIZATION]: { top: "#0d0d1a", mid: "#16163a", bottom: "#1e1e54" },
};

export const PHASE_GRID_COLOR: Record<Phase, string> = {
  [Phase.OCEAN]: "rgba(100,160,255,0.05)",
  [Phase.LAND]: "rgba(100,200,80,0.05)",
  [Phase.CIVILIZATION]: "rgba(160,130,255,0.06)",
};

export const PHASE_PLAYER_COLOR: Record<Phase, string> = {
  [Phase.OCEAN]: "#5DCAA5",
  [Phase.LAND]: "#97C459",
  [Phase.CIVILIZATION]: "#AFA9EC",
};