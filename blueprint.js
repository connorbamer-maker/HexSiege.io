import { state } from "./state.js";
import { analytics } from "./analytics.js";
import { allHexesInRadius, axialKey } from "./hex.js";
import { hasAnyPath } from "./pathfinding.js";
import { computeCoreShieldMax } from "./entities.js";

export function toggleBlueprint() {
  if (state.mode !== "BUILD") return;
  state.blueprintOn = !state.blueprintOn;
  state.conveyorPicker = null;
  analytics.log("blueprint_toggle", { on: state.blueprintOn });
}

export function applyBlueprintToLive() {
  if (state.mode !== "BUILD") return;

  for (const h of allHexesInRadius(state.radius)) {
    if (h.q === 0 && h.r === 0) continue;
    const bp = state.bpTiles.get(axialKey(h.q, h.r));
    const live = state.tiles.get(axialKey(h.q, h.r));
    if (!bp || !live) continue;

    live.type = bp.type;
    live.conveyorDir = bp.conveyorDir ?? 0;
    live.overloadCount = 0;
    live.mineArmed = (live.type === "MINE");
    live.corelinkHp = (live.type === "CORELINK") ? 12 : 0;
    live.lastSacWave = -999;
  }

  if (!hasAnyPath()) {
    alert("Blueprint would block all paths. Fix it before applying.");
    return;
  }

  computeCoreShieldMax();
  state.coreShield = state.coreShieldMax;
  analytics.log("blueprint_apply");
}
