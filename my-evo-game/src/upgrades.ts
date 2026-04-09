import type { EvolutionUpgrade, GameState } from "./types";
import { Phase } from "./types";

// ── Ocean upgrades ──────────────────────────────────────────────────────────

const oceanUpgrades: EvolutionUpgrade[] = [
  {
    icon: "🦷",
    label: "Mâchoires acérées",
    description: "+3 attaque",
    apply: (p) => { p.attack += 3; },
  },
  {
    icon: "💨",
    label: "Nageoires hydrodynamiques",
    description: "+0.8 vitesse",
    apply: (p) => { p.speed += 0.8; },
  },
  {
    icon: "🛡",
    label: "Carapace chitineuse",
    description: "+12 HP max",
    apply: (p) => { p.maxHp += 12; p.hp = Math.min(p.hp + 12, p.maxHp); },
  },
  {
    icon: "🔬",
    label: "Membrane absorbante",
    description: "Rayon de collecte +8, ADN requis -15%",
    apply: (p) => { p.absorptionRange += 8; p.dnaNeeded = Math.floor(p.dnaNeeded * 0.85); },
  },
  {
    icon: "☠",
    label: "Glandes à venin",
    description: "Empoisonne les ennemis au contact",
    apply: (p) => { p.hasPoison = true; },
    available: (p) => !p.hasPoison,
  },
  {
    icon: "🌊",
    label: "Corps agrandi",
    description: "+2 rayon, +5 attaque",
    apply: (p) => { p.radius += 2; p.attack += 5; },
  },
  {
    icon: "💉",
    label: "Régénération cellulaire",
    description: "Régénère 2 HP/s au lieu de 1",
    apply: (p) => { p.hasRegen = true; },
    available: (p) => !p.hasRegen,
  },
  {
    icon: "🧬",
    label: "Épines dorsales",
    description: "Renvoie des dégâts aux attaquants",
    apply: (p) => { p.hasThorns = true; },
    available: (p) => !p.hasThorns,
  },
];

// ── Land upgrades ───────────────────────────────────────────────────────────

const landUpgrades: EvolutionUpgrade[] = [
  {
    icon: "💪",
    label: "Muscles hypertrophiés",
    description: "+4 attaque",
    apply: (p) => { p.attack += 4; },
  },
  {
    icon: "🦵",
    label: "Membres allongés",
    description: "+1.2 vitesse",
    apply: (p) => { p.speed += 1.2; },
  },
  {
    icon: "🦴",
    label: "Squelette renforcé",
    description: "+18 HP max",
    apply: (p) => { p.maxHp += 18; p.hp = Math.min(p.hp + 18, p.maxHp); },
  },
  {
    icon: "🧪",
    label: "Peau épaissie",
    description: "+6 attaque, +8 HP",
    apply: (p) => { p.attack += 6; p.maxHp += 8; p.hp = Math.min(p.hp + 8, p.maxHp); },
  },
  {
    icon: "🐾",
    label: "Griffes acérées",
    description: "+5 attaque, rayon +1",
    apply: (p) => { p.attack += 5; p.radius += 1; },
  },
  {
    icon: "🧠",
    label: "Cerveau développé",
    description: "+2 vitesse, ADN requis -20%",
    apply: (p) => { p.speed += 2; p.dnaNeeded = Math.floor(p.dnaNeeded * 0.80); },
  },
  {
    icon: "☠",
    label: "Venin terrestre",
    description: "Empoisonne les ennemis",
    apply: (p) => { p.hasPoison = true; },
    available: (p) => !p.hasPoison,
  },
  {
    icon: "💉",
    label: "Métabolisme rapide",
    description: "Régénération améliorée",
    apply: (p) => { p.hasRegen = true; },
    available: (p) => !p.hasRegen,
  },
];

// ── Civilization upgrades ───────────────────────────────────────────────────

const civUpgrades: EvolutionUpgrade[] = [
  {
    icon: "⚔",
    label: "Armure technologique",
    description: "+8 attaque, +20 HP",
    apply: (p) => { p.attack += 8; p.maxHp += 20; p.hp = Math.min(p.hp + 20, p.maxHp); },
  },
  {
    icon: "⚡",
    label: "Implants cybernétiques",
    description: "+2.5 vitesse, +5 attaque",
    apply: (p) => { p.speed += 2.5; p.attack += 5; },
  },
  {
    icon: "🧬",
    label: "Nano-régénération",
    description: "+30 HP max, régénération ++",
    apply: (p) => { p.maxHp += 30; p.hp = Math.min(p.hp + 30, p.maxHp); p.hasRegen = true; },
  },
  {
    icon: "💀",
    label: "Toxines avancées",
    description: "Venin + épines",
    apply: (p) => { p.hasPoison = true; p.hasThorns = true; },
  },
  {
    icon: "🌍",
    label: "Domination génétique",
    description: "+10 attaque, +3 vitesse, +25 HP",
    apply: (p) => { p.attack += 10; p.speed += 3; p.maxHp += 25; p.hp = Math.min(p.hp + 25, p.maxHp); },
  },
  {
    icon: "🔬",
    label: "Absorption maximale",
    description: "Rayon collecte ×2",
    apply: (p) => { p.absorptionRange *= 2; },
  },
];

// ── Phase unlock upgrades ───────────────────────────────────────────────────

export function getPhaseUnlockUpgrade(currentPhase: Phase): EvolutionUpgrade | null {
  if (currentPhase === Phase.OCEAN) {
    return {
      icon: "🌿",
      label: "COLONISER LA TERRE FERME",
      description: "Grande évolution — entrez dans une nouvelle ère",
      apply: () => {},
    };
  }
  if (currentPhase === Phase.LAND) {
    return {
      icon: "🏙",
      label: "BÂTIR UNE CIVILISATION",
      description: "Grande évolution — devenez la créature dominante",
      apply: () => {},
    };
  }
  return null;
}

// ── Get available upgrades for current state ────────────────────────────────

export function getAvailableUpgrades(state: GameState): EvolutionUpgrade[] {
  const p = state.player;
  let pool: EvolutionUpgrade[];

  if (state.phase === Phase.OCEAN) pool = oceanUpgrades;
  else if (state.phase === Phase.LAND) pool = landUpgrades;
  else pool = civUpgrades;

  // Filter by availability
  const filtered = pool.filter((u) => !u.available || u.available(p));

  // Pick 3 random unique upgrades
  const shuffled = filtered.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}