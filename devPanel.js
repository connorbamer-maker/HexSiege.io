import { dom } from "./dom.js";
import { state, player } from "./state.js";
import { analytics } from "./analytics.js";
import { savePlayer } from "./storage.js";
import { unlockAllStore } from "./storeLogic.js";

export function openDev() { dom.devOverlay.style.display = "flex"; refreshButtons(); }
export function closeDev() { dom.devOverlay.style.display = "none"; }
export function toggleDev() { dom.devOverlay.style.display === "flex" ? closeDev() : openDev(); }

function refreshButtons() {
  dom.devToggleFree.textContent = `Free Build: ${state.devFreeBuild ? "ON" : "OFF"}`;
  dom.devGod.textContent = `God Mode: ${state.devGodMode ? "ON" : "OFF"}`;
  dom.devTesterMode.textContent = `Tester Mode: ${player.isTester ? "ON" : "OFF"}`;
}

export function bindDevPanel(updateUI, snapshotExport, snapshotImport, spawnEnemy, endWaveIfDone) {
  dom.devBtn.addEventListener("click", toggleDev);
  dom.devCloseBtn.addEventListener("click", closeDev);

  dom.devScrap10.addEventListener("click", () => { state.scrap += 10; updateUI(); });
  dom.devScrap100.addEventListener("click", () => { state.scrap += 100; updateUI(); });
  dom.devScrap1000.addEventListener("click", () => { state.scrap += 1000; updateUI(); });

  dom.devToggleFree.addEventListener("click", () => { state.devFreeBuild = !state.devFreeBuild; refreshButtons(); });
  dom.devGod.addEventListener("click", () => { state.devGodMode = !state.devGodMode; refreshButtons(); });

  dom.devClearEnemies.addEventListener("click", () => { state.enemies = []; updateUI(); });
  dom.devSkipWave.addEventListener("click", () => { state.spawnQueue = []; state.enemies = []; endWaveIfDone(); updateUI(); });

  dom.devGems1000.addEventListener("click", () => { player.testGems += 1000; analytics.log("dev_add_gems",{amount:1000}); savePlayer(); updateUI(); });
  dom.devGems10000.addEventListener("click", () => { player.testGems += 10000; analytics.log("dev_add_gems",{amount:10000}); savePlayer(); updateUI(); });

  dom.devTesterMode.addEventListener("click", () => {
    player.isTester = !player.isTester;
    analytics.log("dev_toggle_tester",{on:player.isTester});
    savePlayer();
    refreshButtons();
    updateUI();
  });

  dom.devUnlockAll.addEventListener("click", () => { unlockAllStore(); updateUI(); });

  dom.devSpawnRunner.addEventListener("click", () => spawnEnemy("RUNNER"));
  dom.devSpawnTank.addEventListener("click", () => spawnEnemy("TANK"));
  dom.devSpawnBoss.addEventListener("click", () => spawnEnemy({ type:"BOSS", hpScale:1, speedScale:1 }));

  dom.devExport.addEventListener("click", () => { dom.devText.value = snapshotExport(); });
  dom.devCopy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(dom.devText.value || snapshotExport()); } catch {}
  });
  dom.devImport.addEventListener("click", () => {
    try { snapshotImport(dom.devText.value); updateUI(); }
    catch (e) { alert("Import failed: " + e.message); }
  });
  dom.devClearAnalytics.addEventListener("click", () => analytics.clear());

  window.addEventListener("keydown", (e) => { if (e.key === "~" || e.key === "`") toggleDev(); });
}
