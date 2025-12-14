import { BASE_RADIUS, MAX_RADIUS, BOSS } from "./config.js";
import { getEdgeHexes, allHexesInRadius, axialKey } from "./hex.js";
import { state, makeDefaultTile } from "./state.js";
import { analytics } from "./analytics.js";
import { computeCoreShieldMax } from "./entities.js";

export function updateRadiusForWave(wave) {
  const add = Math.floor((Math.max(1, wave) - 1) / 3);
  state.radius = Math.min(MAX_RADIUS, BASE_RADIUS + add);
  state.spawnHexes = getEdgeHexes(state.radius);
}

export function rebuildMapsForRadius(newRadius) {
  const prevRadius = state.radius;
  const liveOld = new Map(state.tiles);
  const bpOld = new Map(state.bpTiles);

  state.tiles.clear();
  state.bpTiles.clear();

  for (const h of allHexesInRadius(newRadius)) {
    const k = axialKey(h.q, h.r);
    state.tiles.set(k, liveOld.get(k) ?? makeDefaultTile());
    state.bpTiles.set(k, bpOld.get(k) ?? makeDefaultTile());
  }

  state.tiles.get(axialKey(0,0)).type = "CORE";
  state.bpTiles.get(axialKey(0,0)).type = "CORE";

  for (const h of getEdgeHexes(newRadius)) {
    const t = state.tiles.get(axialKey(h.q,h.r));
    const b = state.bpTiles.get(axialKey(h.q,h.r));
    if (t) { t.type = "EMPTY"; t.conveyorDir = 0; }
    if (b) { b.type = "EMPTY"; b.conveyorDir = 0; }
  }

  computeCoreShieldMax();
  state.coreShield = Math.min(state.coreShield, state.coreShieldMax);

  if (newRadius !== prevRadius) analytics.log("map_radius_change", { from: prevRadius, to: newRadius, wave: state.wave });
}

export function buildWave(waveNum) {
  const isBoss = (waveNum % BOSS.every === 0);
  const baseCount = 7 + waveNum * 2;
  const count = isBoss ? Math.max(8, Math.floor(baseCount * 0.6)) : baseCount;

  const hpScale = 1 + (waveNum - 1) * 0.12;
  const speedScale = 1 + (waveNum - 1) * 0.02;

  const q = [];
  for (let i = 0; i < count; i++) {
    const type =
      (waveNum >= 4 && i % 7 === 0) ? "TANK" :
      (waveNum >= 7 && i % 9 === 0) ? "SPLITTER" :
      "RUNNER";
    q.push({ type, hpScale, speedScale });
  }
  if (isBoss) q.push({ type: "BOSS", hpScale, speedScale });
  return q;
}
