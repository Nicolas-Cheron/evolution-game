import type { GameState } from "./types";

const SAVE_KEY = "evo_game_save";
const SCORES_KEY = "evo_game_scores";

export interface SaveData {
  score: number;
  kills: number;
  totalEvolutions: number;
  phase: number;
  savedAt: number;
}

export interface ScoreEntry {
  score: number;
  kills: number;
  evolutions: number;
  date: string;
}

// ── Save / Load ──────────────────────────────────────────────────────────────

export function saveGame(state: GameState): void {
  try {
    const data: SaveData = {
      score: state.score,
      kills: state.player.kills,
      totalEvolutions: state.totalEvolutions,
      phase: state.phase,
      savedAt: Date.now(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (_) {}
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveData;
  } catch (_) { return null; }
}

export function clearSave(): void {
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
}

// ── High scores ──────────────────────────────────────────────────────────────

export function submitScore(state: GameState): void {
  try {
    const entry: ScoreEntry = {
      score: state.score,
      kills: state.player.kills,
      evolutions: state.totalEvolutions,
      date: new Date().toLocaleDateString("fr-FR"),
    };
    const raw = localStorage.getItem(SCORES_KEY);
    const scores: ScoreEntry[] = raw ? JSON.parse(raw) : [];
    scores.push(entry);
    scores.sort((a, b) => b.score - a.score);
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, 10)));
  } catch (_) {}
}

export function getHighScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) { return []; }
}

export function getBestScore(): number {
  const scores = getHighScores();
  return scores.length > 0 ? scores[0].score : 0;
}