import {
  CORE_MAX_HP, BOSS, ENEMY, TURRET, BOOST, AMMO, OVERCLOCK, RELAY, PIERCE, REFRACTOR,
  SPIKE, EMP, MINE, GRAV, VOID, MUTATION, HARVESTER, BOUNTY, SHIELD, REPAIR,
  CONVEYOR, GATE, PUSH, OVERLOAD, DECAY, DILATE, CORELINK, ANCHOR, PHASE
} from "./config.js";
import { state } from "./state.js";
import { analytics } from "./analytics.js";
import { randFrom, angleTo } from "./utils.js";
import { axialToPixel, pixelToAxial, allHexesInRadius, axialKey, hexDistance, neighbor } from "./hex.js";
import { findPath } from "./pathfinding.js";

function getTile(q, r) { return state.tiles.get(axialKey(q, r)) || null; }
function isAnchor(e) { const t = getTile(e.q, e.r); return t && t.type === "ANCHOR"; }

export function countTiles(type) {
  let n = 0;
  for (const [, t] of state.tiles) if (t.type === type) n++;
  return n;
}

export function computeCoreShieldMax() {
  state.coreShieldMax = countTiles("SHIELD") * SHIELD.perTileMax;
}

export function startWaveEconomy() {
  computeCoreShieldMax();
  state.coreShield = state.coreShieldMax;
  state.scrap += countTiles("HARVESTER") * HARVESTER.scrapPerWave;
}

export function spawnEnemy(specOrType) {
  const spec = (typeof specOrType === "string")
    ? { type: specOrType, hpScale: 1, speedScale: 1 }
    : specOrType;

  let start = null, path = null;
  for (let tries = 0; tries < 30; tries++) {
    const cand = randFrom(state.spawnHexes);
    const p = findPath(cand, state.coreHex);
    if (p) { start = cand; path = p; break; }
  }
  if (!start || !path) return;

  const pix = axialToPixel(start.q, start.r);
  const base = spec.type;
  const hpScale = spec.hpScale ?? 1;
  const speedScale = spec.speedScale ?? 1;

  const baseHP = base === "TANK" ? 12 : base === "SPLITTER" ? 7 : base === "BOSS" ? 30 : 5;
  const baseSpeed = base === "TANK" ? ENEMY.baseSpeed * 0.62 : base === "BOSS" ? ENEMY.baseSpeed * BOSS.speedMult : ENEMY.baseSpeed;

  const hpMax = Math.round(baseHP * hpScale * (base === "BOSS" ? BOSS.hpMult : 1));

  state.enemies.push({
    type: base,
    q: start.q, r: start.r,
    x: pix.x, y: pix.y,
    hpMax, hp: hpMax,
    speed: baseSpeed * speedScale,
    path, pathIndex: 0,
    stun: 0,
    bossStomp: 0,
    lastGate: 0,
    voidTime: 0,
  });
}

function isNearBounty(x, y) {
  const approx = pixelToAxial(x, y);
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === "BOUNTY" && hexDistance(approx, h) <= BOUNTY.radiusHex) return true;
  }
  return false;
}

function killEnemy(e, x, y) {
  let gain = (e.type === "TANK") ? 3 : (e.type === "BOSS" ? 10 : 1);
  if (isNearBounty(x, y)) gain += BOUNTY.bonusPerKill;
  state.scrap += gain;
  analytics.log("enemy_kill", { type: e.type, gain });
}

export function fireProjectile(fromX, fromY, toX, toY, dmg, pierce, refract) {
  const dx = toX - fromX, dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const vx = (dx / len) * TURRET.projSpeed;
  const vy = (dy / len) * TURRET.projSpeed;
  state.projectiles.push({ x: fromX, y: fromY, vx, vy, dmg, pierce: pierce ?? 0, age: 0, refract: !!refract, splitDone: false });
}

function applyCoreDamage(amount) {
  if (state.devGodMode) return;
  let remaining = amount;

  // CoreLink redirect
  const links = [];
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === "CORELINK" && (t.corelinkHp ?? 0) > 0) links.push(t);
  }
  if (links.length) {
    const redirect = remaining * CORELINK.redirect;
    let toRedirect = redirect;
    for (const t of links) {
      if (toRedirect <= 0) break;
      const take = Math.min(t.corelinkHp, toRedirect);
      t.corelinkHp -= take;
      toRedirect -= take;
      if (t.corelinkHp <= 0) t.type = "EMPTY";
    }
    remaining -= (redirect - toRedirect);
  }

  const s = Math.min(state.coreShield, remaining);
  state.coreShield -= s;
  remaining -= s;
  if (remaining > 0) state.coreHp -= remaining;
}

function inDilateAura(ax) {
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === "DILATE" && hexDistance(ax, h) <= DILATE.auraHex) return true;
  }
  return false;
}
function inDecayAura(ax) {
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === "DECAY" && hexDistance(ax, h) <= DECAY.auraHex) return true;
  }
  return false;
}

function hasAura(type, q, r, radiusHex) {
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === type && hexDistance({ q, r }, h) <= radiusHex) return true;
  }
  return false;
}
function countAura(type, q, r, radiusHex) {
  let c = 0;
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (t && t.type === type && hexDistance({ q, r }, h) <= radiusHex) c++;
  }
  return c;
}

export function updateEntities(dt) {
  // turrets
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (!t || t.type !== "TURRET") continue;

    t.angle = (t.angle ?? -Math.PI / 2);
    t.cooldown = Math.max(0, (t.cooldown ?? 0) - dt);

    const isOver = hasAura("OVERCLOCK", h.q, h.r, OVERCLOCK.auraHex);
    if (isOver && (t.overHeat ?? 0) > 0) { t.overHeat = Math.max(0, t.overHeat - dt); continue; }
    if (t.cooldown > 0) continue;

    const boostCount = countAura("BOOST", h.q, h.r, BOOST.auraHex);
    const ammoCount  = countAura("AMMO",  h.q, h.r, AMMO.auraHex);
    const relayCount = countAura("RELAY", h.q, h.r, RELAY.auraHex);

    const inPierce = hasAura("PIERCE", h.q, h.r, PIERCE.auraHex);
    const inRefract = hasAura("REFRACTOR", h.q, h.r, REFRACTOR.auraHex);

    const range = TURRET.baseRange + Math.min(3, relayCount) * RELAY.rangeAdd;

    let best = null, bestD = Infinity;
    for (const e of state.enemies) {
      const d = hexDistance(h, { q: e.q, r: e.r });
      if (d <= range && d < bestD) { bestD = d; best = e; }
    }
    if (!best) continue;

    const from = axialToPixel(h.q, h.r);
    t.angle = angleTo(from.x, from.y, best.x, best.y);

    const dmg = TURRET.baseDamage * (isOver ? OVERCLOCK.dmgMult : 1);
    const pierce = inPierce ? PIERCE.pierce : 0;
    fireProjectile(from.x, from.y, best.x, best.y, dmg, pierce, inRefract);

    let cd = TURRET.baseCooldown;
    if (boostCount > 0) cd *= BOOST.cooldownMult;
    if (ammoCount > 0)  cd *= AMMO.cooldownMult;
    if (isOver) cd *= OVERCLOCK.cooldownMult;
    t.cooldown = cd;

    if (isOver) {
      t.overShots = (t.overShots ?? 0) + 1;
      if (t.overShots >= OVERCLOCK.heatShots) { t.overShots = 0; t.overHeat = OVERCLOCK.overheatTime; }
    }
  }

  // EMP + PUSH pulses
  for (const h of allHexesInRadius(state.radius)) {
    const t = getTile(h.q, h.r);
    if (!t) continue;

    if (t.type === "EMP") {
      t.empTimer = (t.empTimer ?? 0) - dt;
      if (t.empTimer <= 0) {
        t.empTimer = EMP.pulseEvery;
        for (const e of state.enemies) {
          if (hexDistance({q:e.q,r:e.r}, h) <= EMP.radiusHex) {
            let stun = EMP.stunTime;
            if (inDilateAura({q:e.q,r:e.r})) stun *= DILATE.effectMult;
            e.stun = Math.max(e.stun, stun);
          }
        }
      }
    }

    if (t.type === "PUSH") {
      t.pushTimer = (t.pushTimer ?? 0) - dt;
      if (t.pushTimer <= 0) {
        t.pushTimer = PUSH.pulseEvery;
        for (const e of state.enemies) {
          if (hexDistance({q:e.q,r:e.r}, h) > PUSH.radiusHex) continue;
          if (isAnchor(e)) continue;
          const dx = e.x, dy = e.y;
          const dist = Math.hypot(dx, dy) || 1;
          const mult = (e.type === "BOSS") ? PUSH.bossMult : 1;
          e.x += (dx/dist) * PUSH.pushStrength * mult * 0.12;
          e.y += (dy/dist) * PUSH.pushStrength * mult * 0.12;
        }
      }
    }

    if (t.type === "REPAIR" && state.mode === "WAVE") {
      state.coreHp = Math.min(CORE_MAX_HP, state.coreHp + REPAIR.hpPerSec * dt);
    }
  }

  // enemies
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    e.stun = Math.max(0, e.stun - dt);
    if (e.type === "BOSS") e.bossStomp = Math.max(0, e.bossStomp - dt);

    if (e.type === "BOSS" && e.bossStomp <= 0) {
      e.bossStomp = BOSS.auraStompEvery;
      if (Math.hypot(e.x, e.y) < 140) applyCoreDamage(BOSS.stompDmg);
    }

    if (e.stun > 0) continue;

    const cur = getTile(e.q, e.r);

    // decay aura
    if (inDecayAura({ q:e.q, r:e.r })) {
      const mult = (e.type === "BOSS") ? DECAY.bossMult : 1;
      e.hpMax = Math.max(1, e.hpMax - DECAY.maxHpPerSec * mult * dt);
      if (e.hp > e.hpMax) e.hp = e.hpMax;
    }

    // slow / anchor
    let speedMult = 1;
    if (cur && cur.type === "SLOW") speedMult *= ENEMY.slowMult;
    if (cur && cur.type === "ANCHOR") speedMult *= ANCHOR.slowMult;

    // spike
    if (cur && cur.type === "SPIKE") {
      e.hp -= SPIKE.dps * dt;
      if (e.hp <= 0) { const ex=e.x, ey=e.y; state.enemies.splice(i,1); killEnemy(e,ex,ey); continue; }
    }

    // mine
    if (cur && cur.type === "MINE") {
      e.hp -= MINE.damage;
      cur.type = "EMPTY";
      if (e.hp <= 0) { const ex=e.x, ey=e.y; state.enemies.splice(i,1); killEnemy(e,ex,ey); continue; }
    }

    // overload trap
    if (cur && cur.type === "OVERLOAD") {
      cur.overloadCount = (cur.overloadCount ?? 0) + 1;
      if (cur.overloadCount >= OVERLOAD.triggers) {
        cur.type = "EMPTY";
        // AoE damage around current position
        for (let j = state.enemies.length - 1; j >= 0; j--) {
          const o = state.enemies[j];
          if (Math.hypot(o.x - e.x, o.y - e.y) <= OVERLOAD.blastRadiusPx) {
            o.hp -= OVERLOAD.damage;
            if (o.hp <= 0) { const ox=o.x, oy=o.y; state.enemies.splice(j,1); killEnemy(o,ox,oy); }
          }
        }
      }
    }

    // void
    if (cur && cur.type === "VOID") {
      e.voidTime += dt;
      if (e.voidTime >= VOID.killAfter) { const ex=e.x, ey=e.y; state.enemies.splice(i,1); killEnemy(e,ex,ey); continue; }
    } else e.voidTime = 0;

    // mutation
    if (cur && cur.type === "MUTATION" && Math.random() < MUTATION.chance * dt) {
      e.type = randFrom(["RUNNER", "TANK", "SPLITTER"]);
    }

    // gravity well
    if (cur && cur.type === "GRAV" && !isAnchor(e)) {
      // simple pull to tile center
      const p = axialToPixel(e.q, e.r);
      const dx = p.x - e.x, dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.x += (dx / dist) * GRAV.pullStrength * dt * 0.15;
      e.y += (dy / dist) * GRAV.pullStrength * dt * 0.15;
    }

    // conveyor
    if (cur && cur.type === "CONVEYOR" && !isAnchor(e)) {
      const d = cur.conveyorDir ?? 0;
      const step = axialToPixel(neighbor(0,0,d).q, neighbor(0,0,d).r);
      const len = Math.hypot(step.x, step.y) || 1;
      e.x += (step.x / len) * CONVEYOR.pushPxPerSec * dt;
      e.y += (step.y / len) * CONVEYOR.pushPxPerSec * dt;
    }

    // movement along path
    const nextIndex = Math.min(e.path.length - 1, e.pathIndex + 1);
    const nextHex = e.path[nextIndex];
    const target = axialToPixel(nextHex.q, nextHex.r);
    const dx = target.x - e.x, dy = target.y - e.y;
    const dist = Math.hypot(dx, dy);

    const spd = e.speed * speedMult;
    if (dist < spd * dt + 1) {
      e.x = target.x; e.y = target.y;
      e.q = nextHex.q; e.r = nextHex.r;
      e.pathIndex = nextIndex;

      // phase: skip ahead
      const tileNow = getTile(e.q, e.r);
      if (tileNow && tileNow.type === "PHASE" && Math.random() < PHASE.chance) {
        const skip = 1 + ((Math.random() * PHASE.maxSkip) | 0);
        e.pathIndex = Math.min(e.path.length - 1, e.pathIndex + skip);
        const skipHex = e.path[e.pathIndex];
        const sp = axialToPixel(skipHex.q, skipHex.r);
        e.q = skipHex.q; e.r = skipHex.r; e.x = sp.x; e.y = sp.y;
      }

      // reached core
      if (e.q === 0 && e.r === 0) {
        const dmg = (e.type === "BOSS") ? BOSS.dmgToCore : 1;
        applyCoreDamage(dmg);
        state.enemies.splice(i, 1);
        analytics.log("enemy_reach_core", { type: e.type, dmg });
      }
    } else {
      e.x += (dx / (dist || 1)) * spd * dt;
      e.y += (dy / (dist || 1)) * spd * dt;
    }
  }

  // projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.refract && !p.splitDone && p.age >= REFRACTOR.splitAfterSec) {
      p.splitDone = true;
      const baseAng = Math.atan2(p.vy, p.vx);
      const spd = Math.hypot(p.vx, p.vy);
      const a1 = baseAng + REFRACTOR.angleDeltaRad;
      const a2 = baseAng - REFRACTOR.angleDeltaRad;
      state.projectiles.push({ x:p.x,y:p.y, vx:Math.cos(a1)*spd, vy:Math.sin(a1)*spd, dmg:p.dmg*REFRACTOR.dmgMult, pierce:p.pierce, age:0, refract:false, splitDone:true });
      state.projectiles.push({ x:p.x,y:p.y, vx:Math.cos(a2)*spd, vy:Math.sin(a2)*spd, dmg:p.dmg*REFRACTOR.dmgMult, pierce:p.pierce, age:0, refract:false, splitDone:true });
    }

    let hitIdx = -1;
    for (let j = 0; j < state.enemies.length; j++) {
      const e = state.enemies[j];
      if (Math.hypot(e.x - p.x, e.y - p.y) < 12) { hitIdx = j; break; }
    }
    if (hitIdx >= 0) {
      const e = state.enemies[hitIdx];
      const dmg = (e.type === "BOSS") ? p.dmg * 0.75 : p.dmg;
      e.hp -= dmg;
      if (e.hp <= 0) { const ex=e.x, ey=e.y; state.enemies.splice(hitIdx,1); killEnemy(e,ex,ey); }
      if (p.pierce > 0) p.pierce -= 1;
      else state.projectiles.splice(i,1);
    }

    if (i < state.projectiles.length) {
      if (Math.abs(p.x) > 2000 || Math.abs(p.y) > 1600) state.projectiles.splice(i, 1);
    }
  }
}
