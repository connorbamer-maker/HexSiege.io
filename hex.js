import { HEX_SIZE, DIRS } from "./config.js";

export const axialKey = (q, r) => `${q},${r}`;

export function hexDistance(a, b) {
  const ax = a.q, az = a.r, ay = -ax - az;
  const bx = b.q, bz = b.r, by = -bx - bz;
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
}

export function axialToPixel(q, r) {
  const x = HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const y = HEX_SIZE * ((3 / 2) * r);
  return { x, y };
}

function axialToCube(a) { return { x: a.q, z: a.r, y: -a.q - a.r }; }
function cubeToAxial(c) { return { q: c.x, r: c.z }; }

function cubeRound(c) {
  let rx = Math.round(c.x), ry = Math.round(c.y), rz = Math.round(c.z);
  const xDiff = Math.abs(rx - c.x), yDiff = Math.abs(ry - c.y), zDiff = Math.abs(rz - c.z);
  if (xDiff > yDiff && xDiff > zDiff) rx = -ry - rz;
  else if (yDiff > zDiff) ry = -rx - rz;
  else rz = -rx - ry;
  return cubeToAxial({ x: rx, y: ry, z: rz });
}

export function pixelToAxial(x, y) {
  const q = (Math.sqrt(3) / 3 * x - 1 / 3 * y) / HEX_SIZE;
  const r = (2 / 3 * y) / HEX_SIZE;
  return cubeRound(axialToCube({ q, r }));
}

export function allHexesInRadius(radius) {
  const res = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) res.push({ q, r });
  }
  return res;
}

export function getEdgeHexes(radius) {
  const edges = [];
  for (const h of allHexesInRadius(radius)) {
    if (hexDistance(h, { q: 0, r: 0 }) === radius) edges.push(h);
  }
  return edges;
}

export function hexPolygonPoints(cx, cy) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push({ x: cx + HEX_SIZE * Math.cos(angle), y: cy + HEX_SIZE * Math.sin(angle) });
  }
  return pts;
}

export function neighbor(q, r, dir) {
  const d = DIRS[dir];
  return { q: q + d.q, r: r + d.r };
}
