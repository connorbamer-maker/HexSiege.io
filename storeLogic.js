import { STORE } from "./storeData.js";
import { player } from "./state.js";
import { analytics } from "./analytics.js";
import { savePlayer } from "./storage.js";

export function ensureDefaultOwnership() {
  for (const item of STORE) if (item.ownedByDefault) player.inventory[item.id] = true;
}

export function isOwned(id) { return !!player.inventory[id]; }
export function canAfford(item) { return player.isTester ? true : (player.testGems >= (item.price ?? 0)); }

export function applyItem(itemId) {
  if (itemId === "bp_slot_1") player.blueprintSlots = Math.max(player.blueprintSlots, 3);
  if (itemId === "bp_slot_2") player.blueprintSlots = Math.max(player.blueprintSlots, 4);
}

export function buyItem(itemId) {
  const item = STORE.find(x => x.id === itemId);
  if (!item) return false;
  analytics.log("store_click_buy", { itemId });
  if (isOwned(itemId)) return true;

  const price = item.price ?? 0;
  if (!player.isTester && player.testGems < price) return false;

  if (!player.isTester) player.testGems -= price;
  player.inventory[itemId] = true;
  applyItem(itemId);

  analytics.log("store_purchase", { itemId, priceCharged: player.isTester ? 0 : price, testerMode: player.isTester });
  savePlayer();
  return true;
}

export function equipItem(itemId) {
  const item = STORE.find(x => x.id === itemId);
  if (!item || !item.slot) return false;

  analytics.log("store_click_equip", { itemId });
  if (!isOwned(itemId)) {
    const ok = buyItem(itemId);
    if (!ok) return false;
  }
  player.equipped[item.slot] = itemId;
  analytics.log("store_equip", { slot: item.slot, itemId });
  savePlayer();
  return true;
}

export function unlockAllStore() {
  for (const item of STORE) { player.inventory[item.id] = true; applyItem(item.id); }
  analytics.log("dev_unlock_all_store");
  savePlayer();
}
