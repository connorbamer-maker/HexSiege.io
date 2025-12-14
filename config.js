export const STORAGE_KEY = "hexsiege_beta_player_v1";
export const STORAGE_SNAPSHOT_KEY = "hexsiege_beta_snapshot_v1";

export const HEX_SIZE = 26;
export const BASE_RADIUS = 6;
export const MAX_RADIUS = 10;
export const CORE_MAX_HP = 20;

export const DIRS = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

export const COST = {
  TURRET:10, WALL:4, SLOW:6,
  BOOST:8, AMMO:8, OVERCLOCK:9, RELAY:6, MIRROR:7,
  SHIELD:9, REPAIR:8, CORELINK:10,
  SPIKE:7, EMP:10, MINE:7, GRAV:10,
  CONVEYOR:6, GATE_A:6, GATE_B:6,
  HARVESTER:10, BOUNTY:9,
  MUTATION:6, VOID:8,
  PUSH:9, PIERCE:9, OVERLOAD:9, DECAY:10, DILATE:9, REFRACTOR:9,
  ALTAR:8, ANCHOR:7, PHASE:7,
  ERASE:0
};

export const DESC = {
  TURRET:"Shoots the closest enemy. Rotates to aim.",
  WALL:"Blocks enemies. Must leave at least 1 path from edge to core.",
  SLOW:"Enemies moving over it are slowed.",
  SHIELD:"Adds Core shield max. Shield refills at wave start and absorbs damage first.",
  REPAIR:"Heals the Core slowly during waves.",
  CORELINK:"Soaks a portion of Core damage until depleted, then breaks.",
  SPIKE:"Deals damage over time to enemies standing on it.",
  EMP:"Pulses periodically to stun enemies in a radius.",
  MINE:"Explodes on contact, dealing AoE damage, then disappears.",
  GRAV:"Pulses to pull enemies toward it (kill-zone tool).",
  CONVEYOR:"Pushes enemies in a chosen direction. Click conveyor to pick direction.",
  GATE_A:"Teleport pair with Gate B. Enemy touching A goes to B.",
  GATE_B:"Teleport pair with Gate A. Enemy touching B goes to A.",
  BOOST:"Aura: turrets shoot faster.",
  AMMO:"Aura: turrets shoot faster (stacks softly with Boost).",
  OVERCLOCK:"Aura: turrets do more damage & shoot faster, but can overheat briefly.",
  RELAY:"Aura: increases turret range.",
  MIRROR:"Reflects projectiles passing over it.",
  HARVESTER:"Gives extra scrap at the start of each wave.",
  BOUNTY:"Enemies killed near it give bonus scrap.",
  MUTATION:"Enemies stepping on it can change type randomly.",
  VOID:"Kills enemies that linger on it too long.",
  PUSH:"Pulses to push enemies away from the core.",
  PIERCE:"Aura: turret shots pierce +1 enemy.",
  OVERLOAD:"Trap: counts enemy steps; explodes after enough triggers.",
  DECAY:"Aura: reduces enemy max HP over time (anti-tank/boss).",
  DILATE:"Aura: increases duration of negative effects (stun/pulls).",
  REFRACTOR:"Aura: turret shots split mid-flight into 2 weaker shots.",
  ALTAR:"Click altar, then click an adjacent block to sacrifice it for scrap (simplified).",
  ANCHOR:"Enemies on it can’t be moved by GRAV/PUSH/CONVEYOR. Slows slightly.",
  PHASE:"Enemies stepping on it may skip ahead 1–2 path nodes (chaos).",
  ERASE:"Removes a placed tile back to EMPTY.",
};

// Cosmetics preview colors
export const COSMETICS = {
  turretSkin: {
    turret_default: { ring:"#13293a", tri:"#e8eef7" },
    turret_neon:    { ring:"#0d2b2a", tri:"#b7fff6" },
    turret_lava:    { ring:"#2f1212", tri:"#ffd2a0" },
    turret_ice:     { ring:"#10203a", tri:"#cfe7ff" },
  },
  coreSkin: {
    core_default: { fill:"#3a1220", ring:"#ff7a7a" },
    core_reactor: { fill:"#1a1f3b", ring:"#7aa6ff" },
    core_vault:   { fill:"#1f2630", ring:"#cfe7ff" },
  },
  trail: {
    trail_default: { head:"#cfe7ff" },
    trail_spark:   { head:"#fff0b7" },
    trail_void:    { head:"#cbb7ff" },
  },
};

// Combat constants (same as last version)
export const TURRET = { baseRange: 3.3, baseCooldown: 0.48, baseDamage: 2, projSpeed: 520 };
export const BOOST = { auraHex: 1.2, cooldownMult: 0.78 };
export const AMMO  = { auraHex: 1.2, cooldownMult: 0.82 };
export const OVERCLOCK = { auraHex: 1.0, dmgMult: 1.6, cooldownMult: 0.7, heatShots: 6, overheatTime: 1.2 };
export const RELAY = { auraHex: 1.1, rangeAdd: 0.9 };

export const ENEMY = { baseSpeed: 70, slowMult: 0.45 };
export const SPIKE = { dps: 2.0 };
export const EMP = { radiusHex: 1.6, pulseEvery: 2.2, stunTime: 0.9 };
export const MINE = { blastRadiusPx: 62, damage: 7 };
export const GRAV = { radiusHex: 1.8, pullStrength: 220, pulseEvery: 1.6, pulseTime: 0.35 };

export const SHIELD = { perTileMax: 4 };
export const REPAIR = { hpPerSec: 0.7 };

export const CONVEYOR = { pushPxPerSec: 95 };
export const GATE = { cooldown: 0.9 };

export const HARVESTER = { scrapPerWave: 6 };
export const BOUNTY = { radiusHex: 2.1, bonusPerKill: 1 };

export const MUTATION = { chance: 1.0 };
export const VOID = { killAfter: 1.25 };

export const BOSS = { every: 5, hpMult: 12, speedMult: 0.55, dmgToCore: 4, auraStompEvery: 2.2, stompDmg: 2 };

export const PUSH = { radiusHex: 1.8, pulseEvery: 1.4, pushStrength: 220, bossMult: 0.4 };
export const PIERCE = { auraHex: 1.2, pierce: 1 };
export const OVERLOAD = { triggers: 5, blastRadiusPx: 70, damage: 10 };
export const DECAY = { auraHex: 2.0, maxHpPerSec: 1.2, bossMult: 0.5 };
export const DILATE = { auraHex: 2.0, effectMult: 1.45 };
export const REFRACTOR = { auraHex: 1.2, splitAfterSec: 0.12, dmgMult: 0.6, angleDeltaRad: 0.26 };
export const CORELINK = { hp: 12, redirect: 0.5 };
export const ANCHOR = { slowMult: 0.75 };
export const PHASE = { chance: 0.55, maxSkip: 2 };
