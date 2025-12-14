import { STORAGE_KEY } from "./config.js";
import { player } from "./state.js";
import { analytics } from "./analytics.js";

export function savePlayer() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      testGems: player.testGems,
      isTester: player.isTester,
      inventory: player.inventory,
      equipped: player.equipped,
      blueprintSlots: player.blueprintSlots,
      analytics: analytics.events,
    }));
  } catch {}
}

export function loadPlayer() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (!obj) return;
    player.testGems = Number(obj.testGems ?? player.testGems);
    player.isTester = !!obj.isTester;
    player.inventory = obj.inventory ?? player.inventory;
    player.equipped = obj.equipped ?? player.equipped;
    player.blueprintSlots = Number(obj.blueprintSlots ?? player.blueprintSlots);
    if (Array.isArray(obj.analytics)) analytics.events = obj.analytics;
  } catch {}
}
