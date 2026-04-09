import { initState, updateGame, applyEvolutionChoice, buildHabitat, getEvolutionChoices } from "./game";
import { render } from "./renderer";
import { createInputState, bindInput } from "./input";
import { buildUI, updateHUD, setMsg, showEvolutionPanel } from "./ui";
import { submitScore, getBestScore, getHighScores } from "./save";
import { TICK_MS } from "./constants";
import type { GameState } from "./types";

function main() {
  const root = document.getElementById("app") ?? document.getElementById("root") ?? document.body;
  if (!root) {
    throw new Error("Element de montage introuvable: #app ou #root");
  }
  const ui = buildUI(root);

  const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;

  let state: GameState = initState();
  const input = createInputState();
  bindInput(input, canvas);

  let prevEvoPending = false;
  let gameOverSubmitted = false;

  function refreshBest() {
    const bestEl = document.getElementById("best-score");
    if (bestEl) bestEl.textContent = getBestScore().toLocaleString();
  }
  refreshBest();

  // High scores panel
  document.getElementById("scores-btn")?.addEventListener("click", () => {
    const panel = document.getElementById("scores-panel");
    if (!panel) return;
    const scores = getHighScores();
    const tbody = document.getElementById("scores-tbody")!;
    tbody.innerHTML = scores.length === 0
      ? `<tr><td colspan="4" style="text-align:center;color:#555;padding:12px;">Aucun score enregistré</td></tr>`
      : scores.map((s, i) => `
        <tr style="border-top:1px solid rgba(255,255,255,0.06);">
          <td style="padding:6px 8px;color:#666;">${i + 1}</td>
          <td style="padding:6px 8px;color:#e0e0e0;font-weight:600;">${s.score.toLocaleString()}</td>
          <td style="padding:6px 8px;color:#888;">${s.kills} kills · ${s.evolutions} évol.</td>
          <td style="padding:6px 8px;color:#555;font-size:11px;">${s.date}</td>
        </tr>`).join("");
    panel.style.display = panel.style.display === "none" ? "block" : "none";
  });
  document.getElementById("scores-close")?.addEventListener("click", () => {
    const panel = document.getElementById("scores-panel");
    if (panel) panel.style.display = "none";
  });

  document.getElementById("restart-btn")!.addEventListener("click", () => {
    state = initState();
    gameOverSubmitted = false;
    prevEvoPending = false;
    setMsg(ui, "Bonne chasse ! Flèches / ZQSD pour bouger.");
    refreshBest();
  });

  let lastTime = 0;
  let accumulator = 0;

  function loop(now: number) {
    const delta = Math.min(now - lastTime, 100);
    lastTime = now;
    accumulator += delta;
    while (accumulator >= TICK_MS) {
      updateGame(state, input);
      accumulator -= TICK_MS;
    }

    if (state.evoPending && !prevEvoPending) {
      showEvolutionPanel(ui, state, (idx, isPhaseUnlock) => {
        if (!isPhaseUnlock) {
          const { upgrades } = getEvolutionChoices(state);
          if (upgrades[idx]?.label?.toLowerCase().includes("habitat")) buildHabitat(state);
        }
        applyEvolutionChoice(state, idx, isPhaseUnlock);
        setMsg(ui, isPhaseUnlock ? "🌟 Grande évolution !" : "✔ Amélioration appliquée !");
      });
    }
    prevEvoPending = state.evoPending;

    if (state.gameOver && !gameOverSubmitted) {
      gameOverSubmitted = true;
      submitScore(state);
      refreshBest();
    }

    render(ctx, state, state.tick);
    updateHUD(ui, state);
    requestAnimationFrame(loop);
  }

  setMsg(ui, "🎮 Flèches / ZQSD pour bouger. Mangez les proies, tuez les ennemis, évoluez !");
  requestAnimationFrame((now) => { lastTime = now; loop(now); });
}

main();