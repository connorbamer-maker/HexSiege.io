import { dom } from "./dom.js";
import { DESC, CORE_MAX_HP, STORAGE_SNAPSHOT_KEY } from "./config.js";
import { state, initMap } from "./state.js";
import { player } from "./state.js";
import { loadPlayer, savePlayer } from "./storage.js";
import { ensureDefaultOwnership } from "./storeLogic.js";
import { openStore, closeStore, setStoreTab, renderStore } from "./storeUI.js";
import { bindInput } from "./input.js";
import { bindDevPanel } from "./devPanel.js";
import { resizeCanvas } from "./render.js";
import { analytics } from "./analytics.js";
import { startLoop } from "./loop.js";
import { updateRadiusForWave, rebuildMapsForRadius } from "./waves.js";
import { hasAnyPath } from "./pathfinding.js";
import { spawnEnemy, startWaveEconomy, computeCoreShieldMax } from "./entities.js";
import { allHexesInRadius, axialKey } from "./hex.js";

function updateUI() {
  dom.modePill.textContent = `Mode: ${state.mode}`;
  dom.bpPill.textContent = `Blueprint: ${state.blueprintOn ? "ON" : "OFF"}`;
  dom.scrapPill.textContent = `Scrap: ${state.scrap}`;
  dom.gemsPill.textContent = `Test Gems: ${player.testGems}`;
  dom.wavePill.textContent = `Wave: ${state.wave} | Map R: ${state.radius}`;
  dom.corePill.textContent = `Core HP: ${Math.round(state.coreHp)}`;
  dom.shieldPill.textContent = `Shield: ${state.coreShield}/${state.coreShieldMax}`;
  dom.startBtn.disabled = (state.mode !== "BUILD");
  dom.startBtn.textContent = (state.mode === "BUILD") ? "Start Wave" : "Wave Running";
}

function resetGame() {
  state.mode = "BUILD";
  state.blueprintOn = false;
  state.scrap = 25;
  state.wave = 1;
  state.coreHp = CORE_MAX_HP;
  state.enemies = [];
  state.projectiles = [];
  state.fx = [];
  state.spawnQueue = [];
  state.spawnTimer = 0;
  state.conveyorPicker = null;

  updateRadiusForWave(state.wave);
  initMap(state.tiles, state.radius);
  initMap(state.bpTiles, state.radius);

  computeCoreShieldMax();
  state.coreShield = state.coreShieldMax;

  dom.desc.textContent = DESC[state.selectedBuild] ?? "Select a block to see what it does.";
  updateUI();
}

function startWave() {
  if (state.mode !== "BUILD") return;
  if (!hasAnyPath()) { alert("No path to Core. Remove walls."); return; }
  startWaveEconomy();
  analytics.log("wave_start", { wave: state.wave });
  state.mode = "WAVE";
  // spawn queue built in waves.js in the single-file version; keep simple here
  // Minimal: runners + tanks + boss
  const isBoss = (state.wave % 5 === 0);
  const count = 7 + state.wave * 2;
  state.spawnQueue = [];
  for (let i=0;i<count;i++){
    const type = (state.wave>=4 && i%7===0) ? "TANK" : (state.wave>=7 && i%9===0) ? "SPLITTER" : "RUNNER";
    state.spawnQueue.push({ type, hpScale: 1 + (state.wave-1)*0.12, speedScale: 1 + (state.wave-1)*0.02 });
  }
  if (isBoss) state.spawnQueue.push({ type:"BOSS", hpScale: 1 + (state.wave-1)*0.12, speedScale: 1 + (state.wave-1)*0.02 });
  state.spawnTimer = 0;
  updateUI();
}

function endWaveIfDone() {
  if (state.mode !== "WAVE") return;
  if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
    analytics.log("wave_clear", { wave: state.wave });
    state.mode = "BUILD";
    state.wave += 1;
    state.scrap += 10;

    const prev = state.radius;
    updateRadiusForWave(state.wave);
    if (state.radius !== prev) rebuildMapsForRadius(state.radius);

    updateUI();
  }
}

function updateGame(dt) {
  if (state.coreHp <= 0) { resetGame(); return; }

  if (state.mode === "WAVE") {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.spawnQueue.length > 0) {
      spawnEnemy(state.spawnQueue.shift());
      state.spawnTimer = Math.max(0.32, 0.7 - state.wave * 0.02);
    }
  }

  endWaveIfDone();
  updateUI();
}

function snapshotExport() {
  const live = {}, bp = {};
  for (const h of allHexesInRadius(state.radius)) {
    const k = axialKey(h.q,h.r);
    const t = state.tiles.get(k);
    const b = state.bpTiles.get(k);
    if (t) live[k] = { type:t.type, conveyorDir:t.conveyorDir ?? 0, corelinkHp:t.corelinkHp ?? 0 };
    if (b) bp[k] = { type:b.type, conveyorDir:b.conveyorDir ?? 0 };
  }
  return JSON.stringify({ v:"modules-0.5", radius:state.radius, wave:state.wave, scrap:state.scrap, coreHp:state.coreHp, coreShield:state.coreShield, coreShieldMax:state.coreShieldMax, live, bp, analytics: analytics.events }, null, 2);
}

function snapshotImport(text) {
  const obj = JSON.parse(text);
  if (!obj?.live || !obj?.bp) throw new Error("Bad snapshot");

  state.wave = obj.wave ?? 1;
  state.scrap = obj.scrap ?? 25;
  state.coreHp = obj.coreHp ?? CORE_MAX_HP;

  state.radius = obj.radius ?? state.radius;
  rebuildMapsForRadius(state.radius);

  for (const h of allHexesInRadius(state.radius)) {
    const k = axialKey(h.q,h.r);
    const t = state.tiles.get(k);
    const b = state.bpTiles.get(k);
    if (t && obj.live[k]) { t.type = obj.live[k].type ?? "EMPTY"; t.conveyorDir = obj.live[k].conveyorDir ?? 0; t.corelinkHp = obj.live[k].corelinkHp ?? 0; }
    if (b && obj.bp[k]) { b.type = obj.bp[k].type ?? "EMPTY"; b.conveyorDir = obj.bp[k].conveyorDir ?? 0; }
  }

  computeCoreShieldMax();
  state.coreShield = Math.min(obj.coreShield ?? state.coreShieldMax, state.coreShieldMax);

  if (Array.isArray(obj.analytics)) analytics.events = obj.analytics;

  state.enemies = [];
  state.projectiles = [];
  state.fx = [];
  state.spawnQueue = [];
  state.spawnTimer = 0;
  state.mode = "BUILD";
  updateUI();
}

function bindStore() {
  dom.storeBtn.addEventListener("click", openStore);
  dom.storeCloseBtn.addEventListener("click", closeStore);
  document.querySelectorAll(".tabBtn").forEach(btn => btn.addEventListener("click", () => setStoreTab(btn.dataset.tab)));
}

function bindButtons() {
  dom.startBtn.addEventListener("click", startWave);
  dom.resetBtn.addEventListener("click", () => { analytics.log("reset_game"); resetGame(); });
}

function boot() {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  loadPlayer();
  ensureDefaultOwnership();
  savePlayer();

  updateRadiusForWave(state.wave);
  initMap(state.tiles, state.radius);
  initMap(state.bpTiles, state.radius);

  dom.desc.textContent = DESC[state.selectedBuild] ?? "Select a block to see what it does.";

  bindStore();
  bindButtons();

  bindInput(updateUI);

  bindDevPanel(updateUI, snapshotExport, snapshotImport, spawnEnemy, endWaveIfDone);

  renderStore();
  updateUI();
  startLoop(updateGame);
}

boot();
