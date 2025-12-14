import { DIRS } from "./config.js";
import { axialKey } from "./hex.js";
import { state } from "./state.js";

export function getTile(q, r, blueprint = false) {
  const map = blueprint ? state.bpTiles : state.tiles;
  return map.get(axialKey(q, r)) || null;
}
export function isWalkable(q, r) {
  const t = getTile(q, r, false);
  return !!t && t.type !== "WALL";
}

export function findPath(start, goal) {
  const startKey = axialKey(start.q, start.r);
  const goalKey = axialKey(goal.q, goal.r);

  const queue = [start];
  const came = new Map();
  came.set(startKey, null);

  while (queue.length) {
    const cur = queue.shift();
    const ck = axialKey(cur.q, cur.r);
    if (ck === goalKey) break;

    for (const d of DIRS) {
      const nq = cur.q + d.q, nr = cur.r + d.r;
      const nk = axialKey(nq, nr);
      if (came.has(nk)) continue;

      const tile = getTile(nq, nr, false);
      if (!tile) continue;
      if (nk !== goalKey && !isWalkable(nq, nr)) continue;

      came.set(nk, cur);
      queue.push({ q: nq, r: nr });
    }
  }

  if (!came.has(goalKey)) return null;

  const path = [];
  let cur = goal;
  while (cur) {
    path.push({ q: cur.q, r: cur.r });
    cur = came.get(axialKey(cur.q, cur.r));
  }
  path.reverse();
  return path;
}

export function hasAnyPath() {
  for (const s of state.spawnHexes) if (findPath(s, state.coreHex)) return true;
  return false;
}
