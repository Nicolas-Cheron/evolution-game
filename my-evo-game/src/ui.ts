import type { GameState } from "./types";
import { Phase } from "./types";
import { PHASE_LABELS, PHASE_UNLOCK_EVOLUTIONS } from "./constants";
import { getEvolutionChoices } from "./game";

export interface UIRefs {
  hpVal: HTMLElement;
  hpBar: HTMLElement;
  dnaBar: HTMLElement;
  evoBar: HTMLElement;
  dnaVal: HTMLElement;
  atkVal: HTMLElement;
  spdVal: HTMLElement;
  killsVal: HTMLElement;
  scoreVal: HTMLElement;
  phaseBadge: HTMLElement;
  msgEl: HTMLElement;
  killLog: HTMLElement;
  evoPanel: HTMLElement;
  evoTitle: HTMLElement;
  evoChoices: HTMLElement;
}

export function buildUI(container: HTMLElement): UIRefs {
  container.innerHTML = `
<div id="game-wrap" style="font-family:system-ui,sans-serif;color:#e0e0e0;max-width:800px;margin:0 auto;user-select:none;">
  <div id="hud" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0;">
    <span id="phase-badge" style="font-size:11px;font-weight:600;padding:4px 10px;border-radius:12px;background:#1e3a5c;color:#85B7EB;">Océan primitif</span>
    <div class="stat" title="Points de vie">❤ <span id="hp-val">12</span></div>
    <div class="stat" title="Attaque">⚔ <span id="atk-val">2</span></div>
    <div class="stat" title="Vitesse">💨 <span id="spd-val">2.2</span></div>
    <div class="stat" title="Kills">☠ <span id="kills-val">0</span></div>
    <div class="stat" title="Score">★ <span id="score-val">0</span></div>
    <div style="flex:1;min-width:100px;">
      <div style="font-size:11px;color:#888;margin-bottom:2px;">Santé</div>
      <div style="background:rgba(255,255,255,0.1);border-radius:4px;height:7px;overflow:hidden;"><div id="hp-bar" style="height:100%;background:#E24B4A;border-radius:4px;transition:width .2s;width:100%"></div></div>
    </div>
    <div style="flex:1;min-width:100px;">
      <div style="font-size:11px;color:#888;margin-bottom:2px;">ADN <span id="dna-val" style="color:#AFA9EC;">0</span></div>
      <div style="background:rgba(255,255,255,0.1);border-radius:4px;height:7px;overflow:hidden;"><div id="dna-bar" style="height:100%;background:#7F77DD;border-radius:4px;transition:width .2s;width:0%"></div></div>
    </div>
    <div style="flex:1;min-width:100px;">
      <div style="font-size:11px;color:#888;margin-bottom:2px;">Évolution</div>
      <div style="background:rgba(255,255,255,0.1);border-radius:4px;height:7px;overflow:hidden;"><div id="evo-bar" style="height:100%;background:#5DCAA5;border-radius:4px;transition:width .2s;width:0%"></div></div>
    </div>
    <button id="restart-btn" style="background:transparent;border:1px solid rgba(255,255,255,0.2);border-radius:8px;color:#ccc;padding:5px 12px;cursor:pointer;font-size:12px;">Recommencer</button>
  </div>
  <div id="msg" style="font-size:12px;color:#888;min-height:18px;margin-bottom:4px;padding:0 2px;">Déplacez-vous avec les flèches / ZQSD. Mangez les proies, tuez les ennemis, récupérez leur ADN !</div>
  <div id="evo-panel" style="display:none;background:#0f1a2e;border:1px solid #3a4a6a;border-radius:10px;padding:14px;margin-bottom:8px;">
    <div id="evo-title" style="font-size:15px;font-weight:600;margin-bottom:8px;color:#AFA9EC;">⟳ Évolution disponible !</div>
    <div id="evo-choices" style="display:flex;gap:8px;flex-wrap:wrap;"></div>
  </div>
  <canvas id="game-canvas" width="800" height="500" style="display:block;border-radius:10px;cursor:crosshair;max-width:100%;"></canvas>
  <div id="kill-log" style="font-size:11px;color:#666;margin-top:4px;min-height:16px;"></div>
  <div style="font-size:11px;color:#444;margin-top:4px;">🕹 Flèches / ZQSD pour se déplacer • Mobile : glisser le doigt sur le canvas</div>
</div>
<style>
.stat{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:4px 10px;font-size:12px;white-space:nowrap;}
.stat span{font-weight:600;color:#e0e0e0;}
.evo-choice{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:10px 14px;cursor:pointer;font-size:13px;flex:1;min-width:140px;transition:background .15s;text-align:left;}
.evo-choice:hover{background:rgba(255,255,255,0.12);}
.evo-choice .icon{font-size:18px;}
.evo-choice .lbl{font-weight:600;font-size:13px;margin:4px 0 2px;color:#e0e0e0;}
.evo-choice .desc{font-size:11px;color:#888;}
.phase-unlock{border-color:#5DCAA5 !important;background:rgba(93,202,165,0.08) !important;}
.phase-unlock .lbl{color:#5DCAA5 !important;}
</style>
  `;

  return {
    hpVal: document.getElementById("hp-val")!,
    hpBar: document.getElementById("hp-bar")!,
    dnaBar: document.getElementById("dna-bar")!,
    evoBar: document.getElementById("evo-bar")!,
    dnaVal: document.getElementById("dna-val")!,
    atkVal: document.getElementById("atk-val")!,
    spdVal: document.getElementById("spd-val")!,
    killsVal: document.getElementById("kills-val")!,
    scoreVal: document.getElementById("score-val")!,
    phaseBadge: document.getElementById("phase-badge")!,
    msgEl: document.getElementById("msg")!,
    killLog: document.getElementById("kill-log")!,
    evoPanel: document.getElementById("evo-panel")!,
    evoTitle: document.getElementById("evo-title")!,
    evoChoices: document.getElementById("evo-choices")!,
  };
}

export function updateHUD(ui: UIRefs, state: GameState): void {
  const p = state.player;
  ui.hpVal.textContent = Math.ceil(p.hp).toString();
  ui.atkVal.textContent = p.attack.toFixed(1);
  ui.spdVal.textContent = p.speed.toFixed(1);
  ui.killsVal.textContent = p.kills.toString();
  ui.scoreVal.textContent = state.score.toLocaleString();
  ui.dnaVal.textContent = `${Math.floor(p.dna)} / ${p.dnaNeeded}`;

  ui.hpBar.style.width = Math.max(0, (p.hp / p.maxHp) * 100).toFixed(1) + "%";
  ui.dnaBar.style.width = Math.min(100, (p.dna / p.dnaNeeded) * 100).toFixed(1) + "%";

  const evoMax = PHASE_UNLOCK_EVOLUTIONS[state.phase];
  ui.evoBar.style.width = Math.min(100, (state.evolutionUpgrades / evoMax) * 100).toFixed(1) + "%";

  const phaseColors: Record<Phase, { bg: string; text: string }> = {
    [Phase.OCEAN]: { bg: "#1e3a5c", text: "#85B7EB" },
    [Phase.LAND]: { bg: "#1a3010", text: "#97C459" },
    [Phase.CIVILIZATION]: { bg: "#221a42", text: "#AFA9EC" },
  };
  const pc = phaseColors[state.phase];
  ui.phaseBadge.style.background = pc.bg;
  ui.phaseBadge.style.color = pc.text;
  ui.phaseBadge.textContent = PHASE_LABELS[state.phase];

  if (state.killLog.length > 0) {
    ui.killLog.textContent = state.killLog.slice(0, 4).join("  •  ");
  }
}

export function setMsg(ui: UIRefs, msg: string): void {
  ui.msgEl.textContent = msg;
}

export function showEvolutionPanel(
  ui: UIRefs,
  state: GameState,
  onChoice: (idx: number, isPhaseUnlock: boolean) => void,
): void {
  const { upgrades, phaseUnlock, canUnlock } = getEvolutionChoices(state);

  ui.evoPanel.style.display = "block";

  if (canUnlock && phaseUnlock) {
    ui.evoTitle.textContent = "🌟 GRANDE ÉVOLUTION DISPONIBLE !";
    ui.evoTitle.style.color = "#5DCAA5";
  } else {
    ui.evoTitle.textContent = "⟳ Phase d'évolution !";
    ui.evoTitle.style.color = "#AFA9EC";
  }

  ui.evoChoices.innerHTML = "";

  const addBtn = (label: string, desc: string, icon: string, isUnlock: boolean, idx: number) => {
    const btn = document.createElement("button");
    btn.className = "evo-choice" + (isUnlock ? " phase-unlock" : "");
    btn.innerHTML = `<div class="icon">${icon}</div><div class="lbl">${label}</div><div class="desc">${desc}</div>`;
    btn.onclick = () => {
      ui.evoPanel.style.display = "none";
      onChoice(idx, isUnlock);
    };
    ui.evoChoices.appendChild(btn);
  };

  if (canUnlock && phaseUnlock) {
    addBtn(phaseUnlock.label, phaseUnlock.description, phaseUnlock.icon, true, -1);
  }

  upgrades.forEach((u, i) => {
    addBtn(u.label, u.description, u.icon, false, i);
  });
}

export function hideEvolutionPanel(ui: UIRefs): void {
  ui.evoPanel.style.display = "none";
}