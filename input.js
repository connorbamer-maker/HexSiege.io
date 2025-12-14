import { dom } from "./dom.js";
import { state } from "./state.js";
import { COST, DESC } from "./config.js";
import { analytics } from "./analytics.js";
import { pixelToAxial, axialKey } from "./hex.js";
import { hasAnyPath } from "./pathfinding.js";
import { toggleBlueprint, applyBlueprintToLive } from "./blueprint.js";
import { closeStore } from "./storeUI.js";
import { closeDev } from "./devPanel.js";

export function screenToWorld(mx, my) {
  return { x: mx - (dom.canvas.width / (window.devicePixelRatio||1)) / 2, y: my - (dom.canvas.height / (window.devicePixelRatio||1)) / 2 };
}

export function canEditTile(q, r) {
  if (q === 0 && r === 0) return false;
  const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(-q-r));
  if (dist === state.radius) return false;
  return true;
}

function getTile(q, r, blueprint) {
  const map = blueprint ? state.bpTiles : state.tiles;
  return map.get(axialKey(q, r)) || null;
}

function setTile(q, r, type, blueprint) {
  const t = getTile(q, r, blueprint);
  if (!t) return;
  const prevDir = t.conveyorDir ?? 0;
  Object.assign(t, {
    type,
    cooldown: 0,
    mineArmed: (type === "MINE"),
    conveyorDir: (type === "CONVEYOR" ? prevDir : 0),
    corelinkHp: (type === "CORELINK" ? 12 : 0),
    overloadCount: 0,
  });
}

export function tryPlace(q, r, choice, blueprint) {
  if (!canEditTile(q, r)) return false;
  const tile = getTile(q, r, blueprint);
  if (!tile) return false;

  if (choice === "ERASE") { setTile(q, r, "EMPTY", blueprint); return true; }

  const cost = COST[choice] ?? 0;
  const free = blueprint || state.devFreeBuild;
  if (!free && state.scrap < cost) return false;

  const prev = tile.type;
  setTile(q, r, choice, blueprint);

  if (!blueprint && !hasAnyPath()) { setTile(q, r, prev, blueprint); return false; }
  if (!free && prev !== choice) state.scrap -= cost;

  if (choice === "CONVEYOR") state.conveyorPicker = { q, r, blueprint };
  analytics.log("place_tile", { type: choice, blueprint, freeBuild: free });
  return true;
}

export function bindInput(updateUI) {
  dom.buildSelect.addEventListener("change", () => {
    state.selectedBuild = dom.buildSelect.value;
    dom.desc.textContent = DESC[state.selectedBuild] ?? "No description.";
    analytics.log("select_build", { type: state.selectedBuild });
  });

  dom.blueprintBtn.addEventListener("click", () => { toggleBlueprint(); updateUI(); });

  let bpPressTimer = null;
  dom.blueprintBtn.addEventListener("pointerdown", () => { bpPressTimer = setTimeout(() => { applyBlueprintToLive(); updateUI(); }, 650); });
  dom.blueprintBtn.addEventListener("pointerup", () => { if (bpPressTimer) clearTimeout(bpPressTimer); bpPressTimer = null; });

  dom.canvas.addEventListener("pointermove", (e) => {
    const rect = dom.canvas.getBoundingClientRect();
    const w = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const a = pixelToAxial(w.x, w.y);
    state.hoveredHex = getTile(a.q, a.r, false) ? a : null;
  });

  dom.canvas.addEventListener("pointerdown", (e) => {
    const rect = dom.canvas.getBoundingClientRect();
    const w = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const a = pixelToAxial(w.x, w.y);

    if (state.conveyorPicker && state.mode === "BUILD") {
      return;
    }

    if (state.mode !== "BUILD") return;

    const blueprint = state.blueprintOn;
    const tile = getTile(a.q, a.r, blueprint);
    if (!tile || !canEditTile(a.q, a.r)) return;

    if (tile.type === "CONVEYOR") { state.conveyorPicker = { q: a.q, r: a.r, blueprint }; return; }

    const ok = tryPlace(a.q, a.r, state.selectedBuild, blueprint);
    if (ok) updateUI();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "b" || e.key === "B") { toggleBlueprint(); updateUI(); }
    if (e.key === "Enter" && state.blueprintOn) { applyBlueprintToLive(); updateUI(); }
    if (e.key === "Escape") {
      state.conveyorPicker = null;
      closeDev();
      closeStore();
    }
  });
}
