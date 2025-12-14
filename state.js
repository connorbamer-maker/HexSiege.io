import { BASE_RADIUS, CORE_MAX_HP } from "./config.js";
import { getEdgeHexes, allHexesInRadius, axialKey } from "./hex.js";

export const player = {
  testGems: 10000,
  isTester: false,
  inventory: {},
  equipped: {
    turretSkin: "turret_default",
    coreSkin: "core_default",
    trail: "trail_default",
    badge: "badge_none",
  },
  blueprintSlots: 2,
};

export const state = {
  mode: "BUILD",
  blueprintOn: false,

  scrap: 25,
  wave: 1,
  coreHp: CORE_MAX_HP,

  coreShield: 0,
  coreShieldMax: 0,

  selectedBuild: "TURRET",
  hoveredHex: null,

  radius: BASE_RADIUS,
  coreHex: { q: 0, r: 0 },
  spawnHexes: getEdgeHexes(BASE_RADIUS),

  tiles: new Map(),
  bpTiles: new Map(),

  enemies: [],
  projectiles: [],
  fx: [],

  spawnQueue: [],
  spawnTimer: 0,

  conveyorPicker: null,

  devFreeBuild: false,
  devGodMode: false,
};

export function makeDefaultTile() {
  return {
    type: "EMPTY",
    cooldown: 0,
    angle: -Math.PI / 2,
    mineArmed: false,
    empTimer: 0,
    gravTimer: 0,
    gravPulse: 0,
    overHeat: 0,
    overShots: 0,
    conveyorDir: 0,
    pushTimer: 0,
    overloadCount: 0,
    corelinkHp: 0,
    lastSacWave: -999,
    voidTime: 0,
  };
}

export function initMap(map, radius) {
  map.clear();
  for (const h of allHexesInRadius(radius)) map.set(axialKey(h.q, h.r), makeDefaultTile());
  map.get(axialKey(0,0)).type = "CORE";
  for (const h of getEdgeHexes(radius)) map.get(axialKey(h.q,h.r)).type = "EMPTY";
}
