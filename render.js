import { dom } from "./dom.js";
import { state, player } from "./state.js";
import { COSMETICS, OVERLOAD } from "./config.js";
import { axialToPixel, allHexesInRadius, hexPolygonPoints, axialKey, neighbor } from "./hex.js";

let DPR = 1;
export function resizeCanvas() {
  DPR = Math.max(1, window.devicePixelRatio || 1);
  const maxW = Math.min(window.innerWidth - 22, 1200);
  const maxH = Math.min(window.innerHeight - 190, 860);

  dom.canvas.style.width = `${maxW}px`;
  dom.canvas.style.height = `${maxH}px`;
  dom.canvas.width = Math.floor(maxW * DPR);
  dom.canvas.height = Math.floor(maxH * DPR);
  dom.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

export const W = () => dom.canvas.width / DPR;
export const H = () => dom.canvas.height / DPR;

function drawHex(cx, cy, fill, stroke, lineWidth = 1) {
  const pts = hexPolygonPoints(cx, cy);
  const ctx = dom.ctx;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawText(x, y, s) {
  const ctx = dom.ctx;
  ctx.fillStyle = "#e8eef7";
  ctx.font = "12px system-ui";
  const m = ctx.measureText(s);
  ctx.fillText(s, x - m.width / 2, y);
}

function drawRotatingTurretTriangle(cx, cy, angle) {
  const ctx = dom.ctx;
  const skin = COSMETICS.turretSkin[player.equipped.turretSkin] || COSMETICS.turretSkin.turret_default;
  const r = 10;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(-r * 0.6, -r * 0.6);
  ctx.lineTo(-r * 0.6, r * 0.6);
  ctx.closePath();
  ctx.fillStyle = skin.tri;
  ctx.fill();
  ctx.restore();
}

function tileIcon(type, t) {
  return (
    type === "CORE" ? "CORE" :
    type === "WALL" ? "■" :
    type === "SLOW" ? "~" :
    type === "BOOST" ? "✦" :
    type === "AMMO" ? "A" :
    type === "OVERCLOCK" ? "OC" :
    type === "RELAY" ? "R" :
    type === "MIRROR" ? "⟂" :
    type === "SHIELD" ? "S" :
    type === "REPAIR" ? "+" :
    type === "CORELINK" ? `${Math.max(0, Math.round(t.corelinkHp ?? 0))}` :
    type === "SPIKE" ? "▲" :
    type === "EMP" ? "E" :
    type === "MINE" ? "●" :
    type === "GRAV" ? "G" :
    type === "CONVEYOR" ? `→${t.conveyorDir ?? 0}` :
    type === "GATE_A" ? "A" :
    type === "GATE_B" ? "B" :
    type === "HARVESTER" ? "$" :
    type === "BOUNTY" ? "B$" :
    type === "MUTATION" ? "?" :
    type === "VOID" ? "Ø" :
    type === "PUSH" ? "P" :
    type === "PIERCE" ? "Pi" :
    type === "OVERLOAD" ? `${t.overloadCount ?? 0}/${OVERLOAD.triggers}` :
    type === "DECAY" ? "D" :
    type === "DILATE" ? "T" :
    type === "REFRACTOR" ? "Rf" :
    type === "ALTAR" ? "Δ" :
    type === "ANCHOR" ? "⚓" :
    type === "PHASE" ? "Φ" :
    ""
  );
}

function renderMap(blueprint) {
  const ctx = dom.ctx;
  const turretSkin = COSMETICS.turretSkin[player.equipped.turretSkin] || COSMETICS.turretSkin.turret_default;
  const coreSkin = COSMETICS.coreSkin[player.equipped.coreSkin] || COSMETICS.coreSkin.core_default;

  const colorMap = {
    CORE: coreSkin.fill,
    WALL:"#1f2630", TURRET: turretSkin.ring, SLOW:"#102a1f",
    BOOST:"#1b2140", AMMO:"#2a2f10", OVERCLOCK:"#2f1212", RELAY:"#112a2f", MIRROR:"#22222a",
    SHIELD:"#10203a", REPAIR:"#102a18", CORELINK:"#133041",
    SPIKE:"#2a1c10", EMP:"#24103a", MINE:"#2a1a2a", GRAV:"#101f2a",
    CONVEYOR:"#0f2a2a", GATE_A:"#2a1040", GATE_B:"#10402a",
    HARVESTER:"#2a2a10", BOUNTY:"#3a2a10", MUTATION:"#2a1020", VOID:"#090914",
    PUSH:"#20311b", PIERCE:"#1c2d3b", OVERLOAD:"#3a2a2a", DECAY:"#1b2a16",
    DILATE:"#1c1430", REFRACTOR:"#16302a", ALTAR:"#3a3012", ANCHOR:"#2b2b35", PHASE:"#2a1330",
    EMPTY:"#0b1a2a",
  };

  const map = blueprint ? state.bpTiles : state.tiles;

  for (const h of allHexesInRadius(state.radius)) {
    const t = map.get(axialKey(h.q, h.r));
    if (!t) continue;

    const p = axialToPixel(h.q, h.r);
    let fill = colorMap[t.type] ?? "#0b1a2a";
    let stroke = "#1d334f";

    const dist = Math.max(Math.abs(h.q), Math.abs(h.r), Math.abs(-h.q-h.r));
    if (dist === state.radius) { fill = "#0a1422"; stroke = "#2b4b72"; }
    if (h.q === 0 && h.r === 0) fill = coreSkin.fill;

    if (blueprint) {
      if (t.type === "EMPTY") continue;
      ctx.globalAlpha = 0.45;
      drawHex(p.x, p.y, fill, "#7aa6ff", 2);
      const icon = tileIcon(t.type, t);
      if (icon) drawText(p.x, p.y + 5, icon);
      ctx.globalAlpha = 1;
    } else {
      drawHex(p.x, p.y, fill, stroke, 1);
      const icon = tileIcon(t.type, t);
      if (icon) drawText(p.x, p.y + 5, icon);
      if (t.type === "TURRET") drawRotatingTurretTriangle(p.x, p.y, t.angle ?? -Math.PI/2);
      if (t.type === "CORE") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.strokeStyle = coreSkin.ring;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
}

export function render() {
  const ctx = dom.ctx;
  ctx.clearRect(0, 0, W(), H());
  ctx.save();
  ctx.translate(W()/2, H()/2);

  renderMap(false);
  if (state.blueprintOn) renderMap(true);

  if (state.hoveredHex) {
    const p = axialToPixel(state.hoveredHex.q, state.hoveredHex.r);
    drawHex(p.x, p.y, null, "#7aa6ff", 2);
  }

  for (const e of state.enemies) {
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.type === "BOSS" ? 16 : 10, 0, Math.PI * 2);
    ctx.fillStyle = (e.type === "BOSS") ? "#ff7a7a" : (e.type === "TANK") ? "#b05555" : (e.type === "SPLITTER") ? "#b88a3a" : "#d67b7b";
    ctx.fill();
  }

  const trail = COSMETICS.trail[player.equipped.trail] || COSMETICS.trail.trail_default;
  for (const p of state.projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = trail.head;
    ctx.fill();
  }

  ctx.restore();
}
