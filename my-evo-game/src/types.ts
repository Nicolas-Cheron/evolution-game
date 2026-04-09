// ── Game Enums ──────────────────────────────────────────────────────────────

export const Phase = {
  OCEAN: 0,
  LAND: 1,
  CIVILIZATION: 2,
} as const;

export type Phase = (typeof Phase)[keyof typeof Phase];

export const CreatureType = {
  // Ocean
  PLANKTON: "plankton",
  FISH: "fish",
  SHARK: "shark",
  // Land
  INSECT: "insect",
  REPTILE: "reptile",
  BEAST: "beast",
  // Civilization
  HUMAN: "human",
  SOLDIER: "soldier",
} as const;

export type CreatureType =
  (typeof CreatureType)[keyof typeof CreatureType];

export const UpgradeType = {
  SPEED: "speed",
  ATTACK: "attack",
  REGEN: "regen",
  THORNS: "thorns",
  POISON: "poison",
} as const;

export type UpgradeType = (typeof UpgradeType)[keyof typeof UpgradeType];

export const DamageType = {
  MELEE: "melee",
  DOT: "dot",
  THORNS: "thorns",
} as const;

export type DamageType = (typeof DamageType)[keyof typeof DamageType];

export const InputAction = {
  UP: "up",
  DOWN: "down",
  LEFT: "left",
  RIGHT: "right",
} as const;

export type InputAction = (typeof InputAction)[keyof typeof InputAction];

// ── Interfaces ───────────────────────────────────────────────────────────────

export interface Vec2 {
  x: number;
  y: number;
}

export interface Player {
  pos: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  attack: number;
  // DNA / Evolution
  dna: number;
  dnaNeeded: number;
  evolutionPoints: number;
  evolutionThreshold: number;
  kills: number;
  // Abilities
  hasPoison: boolean;
  hasThorns: boolean;
  hasRegen: boolean;
  absorptionRange: number;
}

export interface Creature {
  id: number;
  pos: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
  type: CreatureType;
  color: string;
  dnaReward: number;
  aggro: boolean;
  dir: number;
  changeDirAt: number;
  dead: boolean;
  flashTimer: number;
}

export interface Corpse {
  pos: Vec2;
  radius: number;
  color: string;
  dnaReward: number;
  timer: number;
  maxTimer: number;
  creatureType: CreatureType;
}

export interface Particle {
  pos: Vec2;
  vel: Vec2;
  color: string;
  life: number;
  maxLife: number;
  radius: number;
}

export interface DNAOrb {
  pos: Vec2;
  radius: number;
  value: number;
  bobOffset: number;
  collected: boolean;
}

export interface Habitat {
  pos: Vec2;
  phase: Phase;
  radius: number;
  label: string;
}

export interface EvolutionUpgrade {
  label: string;
  description: string;
  icon: string;
  apply: (player: Player) => void;
  available?: (player: Player) => boolean;
}

export interface GameState {
  phase: Phase;
  player: Player;
  creatures: Creature[];
  corpses: Corpse[];
  particles: Particle[];
  dnaOrbs: DNAOrb[];
  habitats: Habitat[];
  tick: number;
  evolutionUpgrades: number;
  maxUpgradesPerPhase: number;
  evoPending: boolean;
  gameOver: boolean;
  killLog: string[];
  creatureIdCounter: number;
  camera: Vec2;
  worldW: number;
  worldH: number;
  score: number;
  totalEvolutions: number;
  viewDirection: Vec2;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  mousePos: Vec2;
  mouseDown: boolean;
  touchDelta: Vec2 | null;
}