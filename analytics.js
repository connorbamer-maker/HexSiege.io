import { nowISO } from "./utils.js";
import { savePlayer } from "./storage.js";

export const analytics = {
  events: [],
  log(name, data = {}) {
    this.events.push({ t: nowISO(), name, data });
    if (this.events.length > 800) this.events.splice(0, this.events.length - 800);
    savePlayer();
  },
  clear() { this.events = []; savePlayer(); }
};
