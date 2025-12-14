import { dom } from "./dom.js";
import { STORE } from "./storeData.js";
import { player } from "./state.js";
import { analytics } from "./analytics.js";
import { buyItem, equipItem, isOwned, canAfford } from "./storeLogic.js";

export let storeTab = "cosmetics";

export function setStoreTab(tab) {
  storeTab = tab;
  document.querySelectorAll(".tabBtn").forEach(btn => btn.classList.toggle("active", btn.dataset.tab === tab));
  renderStore();
}

export function openStore() {
  dom.storeOverlay.style.display = "flex";
  analytics.log("store_open");
  renderStore();
}

export function closeStore() {
  dom.storeOverlay.style.display = "none";
  analytics.log("store_close");
}

function refreshHeader() {
  dom.storeGemsPill.textContent = `Test Gems: ${player.testGems}`;
  dom.storeTesterPill.textContent = `Tester Mode: ${player.isTester ? "ON" : "OFF"}`;
}

export function renderStore() {
  refreshHeader();
  const items = STORE.filter(x => x.cat === storeTab);
  dom.storeGrid.innerHTML = "";

  for (const item of items) {
    const owned = isOwned(item.id);
    const equipped = item.slot ? (player.equipped[item.slot] === item.id) : false;

    const card = document.createElement("div");
    card.className = "itemCard";

    const title = document.createElement("div");
    title.className = "itemTitle";
    title.textContent = item.title;

    const desc = document.createElement("div");
    desc.className = "itemDesc";
    desc.textContent = item.desc;

    const meta = document.createElement("div");
    meta.className = "itemMeta";

    const tagOwned = document.createElement("span");
    tagOwned.className = "tag";
    tagOwned.textContent = owned ? "Owned" : "Not owned";

    const tagPrice = document.createElement("span");
    tagPrice.className = "tag";
    const priceLabel = (item.price ?? 0);
    tagPrice.textContent = player.isTester ? `Price: ${priceLabel} (FREE in Tester Mode)` : `Price: ${priceLabel} gems`;

    meta.appendChild(tagOwned);
    meta.appendChild(tagPrice);

    if (item.slot) {
      const tagEq = document.createElement("span");
      tagEq.className = "tag";
      tagEq.textContent = equipped ? "Equipped" : `Slot: ${item.slot}`;
      meta.appendChild(tagEq);
    }

    const btnRow = document.createElement("div");
    btnRow.className = "rowBtns";

    const buyBtn = document.createElement("button");
    buyBtn.textContent = owned ? "Owned" : "Buy";
    buyBtn.disabled = owned || !canAfford(item);
    buyBtn.addEventListener("click", () => {
      const ok = buyItem(item.id);
      if (!ok) return;
      renderStore();
    });
    btnRow.appendChild(buyBtn);

    if (item.slot) {
      const equipBtn = document.createElement("button");
      equipBtn.textContent = equipped ? "Equipped" : "Equip";
      equipBtn.disabled = equipped || (!owned && !canAfford(item));
      equipBtn.addEventListener("click", () => {
        const ok = equipItem(item.id);
        if (!ok) return;
        renderStore();
      });
      btnRow.appendChild(equipBtn);
    }

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(meta);
    card.appendChild(btnRow);
    dom.storeGrid.appendChild(card);
  }
}
