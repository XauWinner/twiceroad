// render-world: the drowned coast itself — seabed roads, island districts,
// tide towers with bells and gauges, markets, docks, boats parked in the
// street, houses striped with old waterlines. Everything is drawn from
// the same ground-height field the gameplay uses, so what floods on
// screen is exactly what floods under your wheels.

// Classic script for file:// offline play: DISTRICTS, TIDE_TOWERS,
// districtThreshold, ROADS, CROSSINGS and drawNeighbour arrive as
// globals from the sibling scripts loaded before this one.

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WALLS = ["#f3e9d2", "#ecd9b8", "#e6eef0", "#f0dfc8", "#e8d8e0", "#dfe8d8", "#f2e3c9",
  "#f2d7c9", "#d8e6ee", "#efe0b8", "#e9e2f0"];
const COATS = ["#37505e", "#7a4a8c", "#2e7d6b", "#b4552d", "#4a6fa5", "#8c2f39"];
// Roof palette for the whole coast: terracotta is one voice among many,
// never a uniform. Each district keeps its colour as an accent only.
const ROOFS = ["#a85238", "#5d7a8c", "#2e7d6b", "#c98a1b", "#7a4a8c",
  "#8c5a2b", "#4a6fa5", "#6b7f4a", "#94424e", "#3f6d7a"];

// Where a district chalks its prices and posts its name. The two
// causeway neighbours chalk their boards at their outer gates —
// Saltmarket's at the west gate, Lowmarsh's at the east — where
// traffic arriving along the coast road reads them first, and post
// their name signs at the causeway mouths facing each other across
// the waterline road. Every other district keeps its board east of
// the square and its sign on the north rise.
function boardPos(d) {
  if (d.id === "saltmarket") return { x: d.x - 150, y: d.y + 8 };
  if (d.id === "lowmarsh") return { x: d.x + 190, y: d.y + 8 };
  return { x: d.x + 88, y: d.y + 8 };
}
function signPos(d) {
  if (d.id === "saltmarket") return { x: d.x + 370, y: d.y - 200 };
  if (d.id === "lowmarsh") return { x: d.x - 120, y: d.y - 190 };
  return { x: d.x, y: d.y - 202 };
}

// Fixed town layouts, generated once from seeds: same town every frame,
// every screenshot, every run. Every district builds its full count
// of houses — the clearings below reject a plot, never a house: the
// loop retries on a new plot until the town is whole, so the coast
// is as dense as the district data promises (163 houses in all).
const TOWN_LAYOUTS = DISTRICTS.map((d, di) => {
  const rnd = seededRandom(1000 + di * 137);
  // the market board's clearing: nothing stands in front of the chalk
  const board = boardPos(d);
  const boardX = board.x, boardY = board.y;
  const inBoardClearing = (x, y) =>
    Math.abs(x - boardX) < 185 && y > boardY - 235 && y < boardY + 85;
  // the causeway clearing: houses, trees and crates do not grow or
  // stand in the middle of the road — the crown stays open stone
  // from district to district, dry or drowned, so the waterline
  // transition can always be read against the road itself
  const onCauseway = (x, y, margin) => ROADS.some(([a, b]) =>
    distanceToSegment(x, y, DISTRICTS[a].x, DISTRICTS[a].y,
      DISTRICTS[b].x, DISTRICTS[b].y).dist < margin);
  // the market square, stalls and dock keep their ground, and no
  // rooftop swallows a tide tower's base or the district sign
  const inSquareClearing = (x, y) =>
    x > d.x - 215 && x < d.x + 200 && y > d.y + 145 && y < d.y + 315;
  const nearTower = (x, y) => TIDE_TOWERS.some((t) =>
    t.district === d.id && Math.hypot(x - t.x, y - t.y) < 78);
  const sign = signPos(d);
  const houses = [];
  for (let guard = 0; houses.length < d.houses && guard < d.houses * 60; guard++) {
    const angle = rnd() * Math.PI * 2;
    const ring = (d.hero ? 120 : 90) + rnd() * (d.hero ? 250 : 215);
    const hx = d.x + Math.cos(angle) * ring;
    const hy = d.y + Math.sin(angle) * ring * 0.74;
    if (d.hero && hx > d.x - 40 && hx < d.x + 210 && hy > d.y - 130 && hy < d.y + 150) continue; // market square
    if (inBoardClearing(hx, hy)) continue;
    if (inSquareClearing(hx, hy)) continue;
    if (nearTower(hx, hy)) continue;
    if (Math.abs(hx - sign.x) < 130 && Math.abs(hy - sign.y) < 70) continue;
    // a full house-plot clear of the crown: no rooftop under the
    // rear wheels, no wall eating the dry stone at the waterline
    if (onCauseway(hx, hy, 100)) continue;
    houses.push({
      x: hx, y: hy, w: 44 + rnd() * 30, h: 34 + rnd() * 22,
      roof: rnd() < 0.34 ? d.roof : ROOFS[Math.floor(rnd() * ROOFS.length)],
      wall: WALLS[Math.floor(rnd() * WALLS.length)],
      // a whisper of lean for hand-built charm, never enough to fall
      lean: (rnd() - 0.5) * 0.018, lit: rnd() < 0.6,
      roofStyle: Math.floor(rnd() * 3), // gable, hip, or flat parapet
      roofLift: 0.34 + rnd() * 0.2,
    });
  }
  const neighbours = Array.from({ length: d.hero ? 9 : 5 }, (_, i) => {
    let nx = d.x + (rnd() - 0.5) * (d.hero ? 430 : 380);
    const ny = d.y + 60 + rnd() * 150;
    if (Math.abs(nx - boardX) < 185 && ny < boardY + 200) nx -= 260; // beside, not on it
    return {
      x: nx, y: ny,
      coat: COATS[Math.floor(rnd() * COATS.length)],
      hat: COATS[Math.floor(rnd() * COATS.length)],
      phase: rnd() * 6, waving: i % 3 === 0,
    };
  });
  const boats = Array.from({ length: d.hero ? 5 : 3 }, () => ({
    x: d.x + (rnd() - 0.5) * 560, y: d.y + 120 + rnd() * 190,
    angle: rnd() * Math.PI, hue: COATS[Math.floor(rnd() * COATS.length)],
  }));
  // trees keep clear of the market board and the causeway crown:
  // chalk prices read whole, and no canopy eats the dry stone
  // behind a cart-boat straddling the waterline
  const trees = [];
  for (let guard = 0; trees.length < 9 && guard < 160; guard++) {
    const tx = d.x + (rnd() - 0.5) * 620, ty = d.y + (rnd() - 0.5) * 430;
    if (inBoardClearing(tx, ty)) continue;
    if (inSquareClearing(tx, ty)) continue;
    if (onCauseway(tx, ty, 98)) continue;
    trees.push({ x: tx, y: ty, s: 0.8 + rnd() * 0.7 });
  }
  // crates retry like houses: a crate that lands on the crown or in
  // front of the chalk is re-stacked on a new plot, never left
  // standing in the road — the check repeats until it is clean
  const crates = [];
  const crateCount = d.hero ? 14 : 7;
  for (let guard = 0; crates.length < crateCount && guard < crateCount * 60; guard++) {
    const cx = d.x + (rnd() - 0.5) * 480;
    const cy = d.y + (rnd() - 0.5) * 320;
    if (Math.abs(cx - boardX) < 185 && cy < boardY + 200) continue;
    if (onCauseway(cx, cy, 66)) continue;
    crates.push({ x: cx, y: cy, s: 12 + rnd() * 12 });
  }
  return { houses, neighbours, boats, trees, crates };
});

function blobPath(ctx, x, y, radius, seed, squash = 0.78) {
  const rnd = seededRandom(seed);
  const wobble = Array.from({ length: 14 }, () => 0.86 + rnd() * 0.26);
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = radius * wobble[i % 14];
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * squash;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const pa = ((i - 0.5) / 14) * Math.PI * 2;
      const pr = radius * ((wobble[(i - 1) % 14] + wobble[i % 14]) / 2) * 1.04;
      ctx.quadraticCurveTo(x + Math.cos(pa) * pr, y + Math.sin(pa) * pr * squash, px, py);
    }
  }
  ctx.closePath();
}

function drawSeabedAndSea(ctx, view, level, time) {
  const { minX, minY, maxX, maxY } = view;
  // dawn light falls diagonally: pale shallows one corner, harbour
  // dark the other, so the sea is never one flat field of teal
  const grad = ctx.createLinearGradient(minX, minY, maxX, maxY);
  if (level > 0.25) {
    grad.addColorStop(0, "#2a93a8"); grad.addColorStop(0.45, "#166b84");
    grad.addColorStop(1, "#0a4059");
  } else if (level > -0.35) {
    grad.addColorStop(0, "#54b3ba"); grad.addColorStop(0.5, "#2b8aa0");
    grad.addColorStop(1, "#145a76");
  } else {
    grad.addColorStop(0, "#93d2c6"); grad.addColorStop(1, "#2b7f92");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
  // deep pools and sun caustics at world scale, hashed so they hold
  // still while the camera moves: depth you can navigate by
  const poolStep = 340;
  for (let gx = Math.floor(minX / poolStep) * poolStep; gx < maxX; gx += poolStep) {
    for (let gy = Math.floor(minY / poolStep) * poolStep; gy < maxY; gy += poolStep) {
      const h = Math.sin(gx * 3.17 + gy * 7.71) * 24634.63;
      const f = h - Math.floor(h);
      const px = gx + f * poolStep, py = gy + ((f * 7.3) % 1) * poolStep;
      const deep = ctx.createRadialGradient(px, py, 10, px, py, 190 + f * 130);
      deep.addColorStop(0, "rgba(6,52,78,0.34)");
      deep.addColorStop(1, "rgba(6,52,78,0)");
      ctx.fillStyle = deep;
      ctx.beginPath(); ctx.ellipse(px, py, 230 + f * 140, 150 + f * 80, f * 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (f > 0.42) { // caustic lace where the light gets through
        ctx.strokeStyle = "rgba(220,248,240,0.20)"; ctx.lineWidth = 2.2;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(px + (k - 1) * 46, py + k * 17 - 14,
            58 - k * 12, 15 - k * 3, f * 2 + k * 0.4, 0.2, Math.PI * 1.25);
          ctx.stroke();
        }
      }
    }
  }
  // wet sand and shell speckle on the exposed seabed, scattered by hash
  // so no grid ever shows through the water
  const step = 52;
  for (let gx = Math.floor(minX / step) * step; gx < maxX; gx += step) {
    for (let gy = Math.floor(minY / step) * step; gy < maxY; gy += step) {
      const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const frac = h - Math.floor(h);
      const frac2 = (frac * 13.73) % 1;
      if (frac < 0.5) {
        ctx.fillStyle = frac < 0.25 ? "rgba(238,222,178,0.13)" : "rgba(10,70,90,0.10)";
        ctx.beginPath();
        ctx.ellipse(gx + frac2 * 52, gy + frac * 52, 12 + frac * 20, 5 + frac * 7, frac * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (frac > 0.96) { // a starfish left by the ebb
        ctx.fillStyle = "rgba(217,122,63,0.45)";
        ctx.save(); ctx.translate(gx + frac2 * 52, gy + frac * 52); ctx.rotate(frac * 9);
        for (let s = 0; s < 5; s++) { ctx.rotate(Math.PI * 2 / 5); ctx.fillRect(-1.4, -6, 2.8, 6); }
        ctx.restore();
      }
    }
  }
  // slow wave strokes on open water
  ctx.strokeStyle = "rgba(235,250,255,0.35)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const wx = minX + ((i * 271.7 + time * 14) % (maxX - minX));
    const wy = minY + ((i * 173.3) % (maxY - minY));
    ctx.beginPath(); ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 16, wy - 5, wx + 34, wy); ctx.stroke();
  }
  // dawn glitter: short bright ripples drifting east and breathing
  // with the light, hashed per spark so the field never repeats on a
  // grid. Sixty strokes — cheap enough for every frame.
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 60; i++) {
    const h = Math.sin(i * 127.1) * 43758.5453;
    const f = h - Math.floor(h);
    const gx = minX + ((i * 389.3 + f * 211 + time * (22 + f * 18)) % (maxX - minX));
    const gy = minY + ((i * 197.9 + f * 331) % (maxY - minY));
    const twinkle = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 1.7);
    const len = 10 + f * 22 + twinkle * 8;
    ctx.strokeStyle = `rgba(255,240,196,${(0.10 + twinkle * 0.30).toFixed(3)})`;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + len / 2, gy - 3 - twinkle * 2, gx + len, gy);
    ctx.stroke();
  }
}

function drawCausewayRoads(ctx, level, groundAt) {
  ctx.lineCap = "round";
  for (const [a, b] of ROADS) {
    const da = DISTRICTS[a], db = DISTRICTS[b];
    // stone causeway body with a darker wet edge — wide enough that
    // the cart-boat's whole wheel track stands on dry stone when
    // the crown is dry, matching the flat crown in the ground model:
    // her wheels roll 40 units either side of the centreline, so the
    // stone table is drawn 100 wide and both rear wheels read as
    // standing on the crown, never astride its wet shoulder
    ctx.strokeStyle = "#6e5b3e"; ctx.lineWidth = 112;
    ctx.beginPath(); ctx.moveTo(da.x, da.y); ctx.lineTo(db.x, db.y); ctx.stroke();
    ctx.strokeStyle = "#c9b183"; ctx.lineWidth = 100;
    ctx.beginPath(); ctx.moveTo(da.x, da.y); ctx.lineTo(db.x, db.y); ctx.stroke();
    ctx.strokeStyle = "#bfa678"; ctx.lineWidth = 72;
    ctx.beginPath(); ctx.moveTo(da.x, da.y); ctx.lineTo(db.x, db.y); ctx.stroke();
    // cobble seams across the crown
    const len = Math.hypot(db.x - da.x, db.y - da.y);
    const ux = (db.x - da.x) / len, uy = (db.y - da.y) / len;
    ctx.strokeStyle = "rgba(110,91,62,0.45)"; ctx.lineWidth = 2.4;
    for (let s = 40; s < len - 20; s += 42) {
      const px = da.x + ux * s, py = da.y + uy * s;
      ctx.beginPath();
      ctx.moveTo(px - uy * 38, py + ux * 38); ctx.lineTo(px + uy * 38, py - ux * 38);
      ctx.stroke();
    }
    // centre line of white harbour paint, worn by two tides a day
    ctx.strokeStyle = "rgba(250,246,230,0.85)"; ctx.lineWidth = 4;
    ctx.setLineDash([26, 22]);
    ctx.beginPath(); ctx.moveTo(da.x, da.y); ctx.lineTo(db.x, db.y); ctx.stroke();
    ctx.setLineDash([]);
    // edge posts with lamps, so the road reads even under water
    for (let s = 90; s < len - 40; s += 150) {
      for (const side of [-1, 1]) {
        const px = da.x + ux * s - uy * 56 * side, py = da.y + uy * s + ux * 56 * side;
        ctx.fillStyle = "#4c3a22";
        ctx.fillRect(px - 3, py - 26, 6, 28);
        ctx.fillStyle = "#ffd97a"; ctx.strokeStyle = "#4c3a22"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(px, py - 31, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  }
  // crossing gate posts: paired stone pillars with a gauge board
  for (const c of CROSSINGS) {
    ctx.fillStyle = "#8d99a4"; ctx.strokeStyle = "#43525e"; ctx.lineWidth = 2;
    for (const off of [-30, 30]) {
      ctx.fillRect(c.x + off - 7, c.y - 34, 14, 40);
      ctx.strokeRect(c.x + off - 7, c.y - 34, 14, 40);
      ctx.fillStyle = "#c1272d"; ctx.fillRect(c.x + off - 7, c.y - 34, 14, 8);
      ctx.fillStyle = "#8d99a4";
    }
  }
}

function drawDistrictIslands(ctx, states, level) {
  DISTRICTS.forEach((d, di) => {
    const flooded = level > districtThreshold(d, states[di]);
    blobPath(ctx, d.x, d.y, d.hero ? 440 : 385, 500 + di * 31);
    ctx.fillStyle = "#e3cf9e"; ctx.fill(); // sand rim
    // foam collar where the sea meets the island, broken like real surf
    ctx.strokeStyle = "rgba(248,254,255,0.65)"; ctx.lineWidth = 4.5;
    ctx.setLineDash([46, 30, 18, 38]);
    blobPath(ctx, d.x, d.y, (d.hero ? 440 : 385) * 1.015, 500 + di * 31);
    ctx.stroke(); ctx.setLineDash([]);
    blobPath(ctx, d.x, d.y, d.hero ? 395 : 345, 500 + di * 31);
    ctx.fillStyle = flooded ? "#3e7268" : "#8fae62"; ctx.fill(); // salt grass, drowned teal
    blobPath(ctx, d.x, d.y, d.hero ? 300 : 255, 900 + di * 17);
    ctx.fillStyle = flooded ? "#4d6d78" : "#c9b183"; ctx.fill(); // town stone under water
    // streets radiating from the market square
    ctx.strokeStyle = "rgba(140,116,78,0.7)"; ctx.lineWidth = 15; ctx.lineCap = "round";
    for (let s = 0; s < 6; s++) {
      const a = s * Math.PI / 3 + di;
      ctx.beginPath(); ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + Math.cos(a) * 300, d.y + Math.sin(a) * 230); ctx.stroke();
    }
    if (states[di].levee) drawLeveeRing(ctx, d);
  });
}

function drawLeveeRing(ctx, d) {
  // the stone ring and pump house a saved district wears with pride:
  // dry golden ground inside the ring, the sea kept visibly outside it
  ctx.save();
  ctx.fillStyle = "rgba(242,183,5,0.16)";
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 402, 316, 0, 0, Math.PI * 2); ctx.fill();
  // foam lapping the outside of the wall: the sea, kept out, visibly
  ctx.strokeStyle = "rgba(248,254,255,0.55)"; ctx.lineWidth = 5;
  ctx.setLineDash([34, 26]);
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 430, 342, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#37454f"; ctx.lineWidth = 32;
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 408, 322, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#5d6d78"; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 408, 322, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#c8b280"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 408, 322, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(50,65,75,0.8)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(d.x + Math.cos(a) * 398, d.y + Math.sin(a) * 314);
    ctx.lineTo(d.x + Math.cos(a) * 418, d.y + Math.sin(a) * 330);
    ctx.stroke();
  }
  // pump house with a turning wheel
  const px = d.x + 330, py = d.y + 205;
  ctx.fillStyle = "#f3e9d2"; ctx.strokeStyle = "#43525e"; ctx.lineWidth = 2.4;
  ctx.fillRect(px - 26, py - 34, 52, 40); ctx.strokeRect(px - 26, py - 34, 52, 40);
  ctx.fillStyle = "#2e7d6b";
  ctx.beginPath(); ctx.moveTo(px - 32, py - 34); ctx.lineTo(px, py - 56); ctx.lineTo(px + 32, py - 34);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#37505e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(px + 34, py - 6, 17, 0, Math.PI * 2); ctx.stroke();
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(px + 34 - Math.cos(a) * 16, py - 6 - Math.sin(a) * 16);
    ctx.lineTo(px + 34 + Math.cos(a) * 16, py - 6 + Math.sin(a) * 16);
    ctx.stroke();
  }
  ctx.restore();
}

// The flood itself: a translucent sea over every place whose ground is
// below the tide, foam where it meets dry land. Painted as overlapping
// soft depth-blobs, never tiles — shallow water is pale and the road
// shows through it, deep water darkens until the street is a canal.
// Drowned, not deleted: that is the whole law of this world.
function drawFloodWater(ctx, view, level, groundAt, time) {
  // cell grows as the camera pulls back: same soft depth read at any
  // zoom, without paying for ten thousand ground samples a frame
  const cell = Math.max(20, Math.min(46, (view.maxX - view.minX) / 96));
  const blobScale = cell / 20;
  const x0 = Math.floor(view.minX / cell) * cell, x1 = view.maxX;
  const y0 = Math.floor(view.minY / cell) * cell, y1 = view.maxY;
  for (let x = x0; x < x1; x += cell) {
    for (let y = y0; y < y1; y += cell) {
      const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const f = h - Math.floor(h);
      const cx = x + cell / 2 + (f - 0.5) * 14;
      const cy = y + cell / 2 + (f * 7 % 1 - 0.5) * 11;
      const ground = groundAt(cx, cy);
      const depth = level - ground;
      if (depth <= 0.005) continue;
      if (ground < -0.38 && depth > 0.72) continue; // open sea is already sea
      // depth gradient: ankle-deep wash -> harbour teal -> drowned dark
      const t = Math.min(1, depth / 0.85);
      const r = Math.round(64 - t * 52), g = Math.round(164 - t * 84), b = Math.round(178 - t * 62);
      // ankle-deep water is a wash the stone shows through; only the
      // deep canal goes dark. That gradient IS the waterline read.
      const alpha = 0.09 + t * 0.42;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (36 + f * 12) * blobScale, (27 + f * 8) * blobScale,
        f * 1.6, 0, Math.PI * 2);
      ctx.fill();
      if (depth < 0.13) { // foam lace where the sea is still deciding
        ctx.fillStyle = "rgba(248,254,255,0.85)";
        ctx.beginPath();
        ctx.ellipse(cx + (f - 0.5) * 22, cy + (f * 5 % 1 - 0.5) * 16,
          7 + f * 8, 2.8, f * 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (f > 0.86) { // sun ripples riding the flood water
        const shimmer = 0.5 + 0.5 * Math.sin(time * 3.1 + f * 40);
        ctx.strokeStyle = `rgba(255,242,200,${(0.22 + shimmer * 0.38).toFixed(3)})`;
        ctx.lineWidth = 2.2; ctx.lineCap = "round";
        const wx = cx - 11 + ((time * 24 + f * 40) % 18);
        ctx.beginPath(); ctx.moveTo(wx, cy);
        ctx.quadraticCurveTo(wx + 9, cy - 4 - shimmer * 2, wx + 19, cy); ctx.stroke();
        ctx.strokeStyle = "rgba(235,252,255,0.35)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(wx + 4, cy + 6);
        ctx.quadraticCurveTo(wx + 11, cy + 3, wx + 18, cy + 6); ctx.stroke();
      }
    }
  }
}

// The same road on both sides of the waterline. Where the sea took
// it: pale stone and the white centre line continuing under
// translucent water, darker the deeper it lies. Where the crown is
// still dry: the stone redrawn clean over the flood wash, because
// dry stone above the tide is not tinted by the water beside it —
// without this, flood blobs from the deep side wash the dry half of
// the causeway teal and the transition photograph loses its road.
// This is the frame the whole game is about.
function drawDrownedRoads(ctx, level, groundAt) {
  ctx.lineCap = "round";
  for (const [a, b] of ROADS) {
    const da = DISTRICTS[a], db = DISTRICTS[b];
    const len = Math.hypot(db.x - da.x, db.y - da.y);
    const ang = Math.atan2(db.y - da.y, db.x - da.x);
    for (let s = 0; s <= len; s += 17) {
      const x = da.x + (db.x - da.x) * (s / len);
      const y = da.y + (db.y - da.y) * (s / len);
      const depth = level - groundAt(x, y);
      if (depth <= -0.005) {
        // dry crown: warm stone redrawn across the full width of the
        // stone table, centre paint solid, wet edge left washed
        // where the flood blobs lap the shoulder — the dry half of
        // the causeway must read dry right out to the wheel track
        ctx.fillStyle = "rgba(201,177,131,0.96)";
        ctx.beginPath(); ctx.ellipse(x, y, 24, 50, ang, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(191,166,120,0.9)";
        ctx.beginPath(); ctx.ellipse(x, y, 18, 38, ang, 0, Math.PI * 2); ctx.fill();
        if (s % 51 < 17) {
          ctx.fillStyle = "rgba(250,246,230,0.9)";
          ctx.beginPath(); ctx.ellipse(x, y, 12, 4, ang, 0, Math.PI * 2); ctx.fill();
        }
        continue;
      }
      if (depth <= 0.01) continue;
      const fade = depth < 0.25 ? 0.52 - depth * 0.62
        : Math.max(0.05, 0.33 - depth * 0.35);
      ctx.fillStyle = `rgba(214,194,150,${fade.toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(x, y, 20, 48, ang, 0, Math.PI * 2); ctx.fill();
      if (depth < 0.09 && s % 34 < 17) {
        // foam stitching along both edges where the sea first takes
        // the crown: the exact line between road and canal
        ctx.fillStyle = "rgba(248,254,255,0.9)";
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x - Math.sin(ang) * 52 * side, y + Math.cos(ang) * 52 * side,
            10, 3.4, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (s % 51 < 17) { // centre paint, ghosting through
        ctx.fillStyle = `rgba(250,246,230,${(fade + 0.22).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(x, y, 12, 4,
          Math.atan2(db.y - da.y, db.x - da.x), 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawHouse(ctx, house, flooded, level) {
  const { x, y, w, h } = house;
  ctx.save(); ctx.translate(x, y); ctx.rotate(house.lean);
  ctx.fillStyle = "rgba(30,45,40,0.28)";
  ctx.beginPath(); ctx.ellipse(4, 4, w * 0.62, 9, 0, 0, Math.PI * 2); ctx.fill();
  if (flooded) { // stilts and a water ring: the house waits out the tide
    ctx.strokeStyle = "#4c3a22"; ctx.lineWidth = 4;
    for (const sx of [-w / 2 + 5, w / 2 - 5]) {
      ctx.beginPath(); ctx.moveTo(sx, -6); ctx.lineTo(sx, 12); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(248,254,255,0.85)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 9, w * 0.66, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // walls, with the dark stripe of every past high water painted by the sea
  ctx.fillStyle = house.wall; ctx.strokeStyle = "rgba(60,50,35,0.65)"; ctx.lineWidth = 2;
  ctx.fillRect(-w / 2, -h, w, h); ctx.strokeRect(-w / 2, -h, w, h);
  ctx.fillStyle = "rgba(16,90,105,0.75)";
  ctx.fillRect(-w / 2, -h * 0.34, w, 5);
  ctx.fillStyle = "rgba(90,140,110,0.8)";
  ctx.fillRect(-w / 2, -h * 0.34 + 5, w, 3);
  if (flooded) { // the sea inside the house, up to the window sills
    ctx.fillStyle = "rgba(13,94,120,0.72)";
    ctx.fillRect(-w / 2, -h * 0.52, w, h * 0.52);
    ctx.fillStyle = "rgba(248,254,255,0.9)";
    ctx.fillRect(-w / 2, -h * 0.52, w, 3);
    // a crate escaped and floats against the wall
    ctx.fillStyle = "#b98a4e"; ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 1.6;
    ctx.save(); ctx.translate(w / 2 + 9, -h * 0.40); ctx.rotate(0.24);
    ctx.fillRect(-8, -8, 16, 16); ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  // door and lit windows, dressed per house from a position hash:
  // painted doors and shutters in harbour colours, no two alike
  const dressHash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  const dress = dressHash - Math.floor(dressHash);
  const dressColour = COATS[Math.floor(dress * COATS.length) % COATS.length];
  ctx.fillStyle = dressColour; ctx.fillRect(-6, -20, 12, 20);
  ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(-6, -20, 3, 20);
  ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(3.5, -10, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = house.lit ? "#ffd97a" : "#9fc6cf";
  ctx.fillRect(-w / 2 + 6, -h + 9, 11, 12);
  ctx.fillRect(w / 2 - 17, -h + 9, 11, 12);
  ctx.strokeStyle = "rgba(60,50,35,0.7)"; ctx.lineWidth = 1.4;
  ctx.strokeRect(-w / 2 + 6, -h + 9, 11, 12);
  ctx.strokeRect(w / 2 - 17, -h + 9, 11, 12);
  if (dress > 0.35 && w > 52) { // shutters, only where the wall has room
    ctx.fillStyle = dressColour;
    ctx.fillRect(-w / 2 + 1.5, -h + 9, 3.6, 12);
    ctx.fillRect(-w / 2 + 17.9, -h + 9, 3.6, 12);
    ctx.fillRect(w / 2 - 21.5, -h + 9, 3.6, 12);
    ctx.fillRect(w / 2 - 5.1, -h + 9, 3.6, 12);
  }
  if (dress > 0.62) { // a striped awning over the door, market-day pride
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#f7efdb" : dressColour;
      ctx.beginPath();
      ctx.moveTo(-11 + i * 5.5, -21); ctx.lineTo(-5.5 + i * 5.5, -21);
      ctx.lineTo(-3.5 + i * 5.5, -27); ctx.lineTo(-9 + i * 5.5, -27);
      ctx.closePath(); ctx.fill();
    }
  }
  // roof in one of three coastal shapes, offset upward for the
  // oblique view, with a chimney — no two streets alike
  const lift = w * (house.roofLift || 0.42);
  ctx.fillStyle = house.roof; ctx.strokeStyle = "rgba(40,25,20,0.7)"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (house.roofStyle === 1) { // hip: a flattened pyramid
    ctx.moveTo(-w / 2 - 7, -h); ctx.lineTo(-w * 0.18, -h - lift);
    ctx.lineTo(w * 0.18, -h - lift); ctx.lineTo(w / 2 + 7, -h);
  } else if (house.roofStyle === 2) { // flat parapet with a roof terrace
    ctx.moveTo(-w / 2 - 5, -h); ctx.lineTo(-w / 2 - 5, -h - 9);
    ctx.lineTo(w / 2 + 5, -h - 9); ctx.lineTo(w / 2 + 5, -h);
  } else { // gable
    ctx.moveTo(-w / 2 - 7, -h); ctx.lineTo(0, -h - lift); ctx.lineTo(w / 2 + 7, -h);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  if (house.roofStyle === 2) {
    ctx.moveTo(-w / 2 - 5, -h - 9); ctx.lineTo(w / 2 + 5, -h - 9);
    ctx.lineTo(w / 2 + 5, -h - 4); ctx.lineTo(-w / 2 - 5, -h - 4);
  } else {
    ctx.moveTo(0, -h - lift); ctx.lineTo(w / 2 + 7, -h); ctx.lineTo(0, -h);
  }
  ctx.closePath(); ctx.fill();
  if (house.roofStyle === 0 && dress > 0.45) { // round attic window in the gable
    ctx.fillStyle = house.lit ? "#ffd97a" : "#9fc6cf";
    ctx.strokeStyle = "rgba(60,50,35,0.75)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -h - lift * 0.42, 4.6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = "#8d99a4";
  ctx.fillRect(w / 4, -h - (house.roofStyle === 2 ? 20 : lift * 0.8), 8, 15);
  ctx.restore();
}

function drawTideTower(ctx, tower, level, time) {
  // the great tower stands half again as tall as her sisters —
  // landmark enough that her whole clock, bell and pennant fit in
  // one frame with the causeway she watches over
  const s = tower.great ? 1.5 : 0.86;
  ctx.save(); ctx.translate(tower.x, tower.y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(20,40,45,0.32)";
  ctx.beginPath(); ctx.ellipse(5, 5, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  // tapered stone shaft with red-and-white gauge bands
  ctx.fillStyle = "#aeb9c0"; ctx.strokeStyle = "#43525e"; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-21, 0); ctx.lineTo(-14, -104); ctx.lineTo(14, -104); ctx.lineTo(21, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#f3e9d2" : "#c1272d";
    const yBand = -12 - i * 17, wBand = 20 - i * 1.4;
    ctx.fillRect(-wBand, yBand - 8, wBand * 2, 8);
  }
  // the live water mark on the gauge
  const markY = -46 - level * 34;
  ctx.fillStyle = "#0d6e8c";
  ctx.beginPath(); ctx.moveTo(16, markY); ctx.lineTo(30, markY - 6); ctx.lineTo(30, markY + 6);
  ctx.closePath(); ctx.fill();
  // bell arch: the bell rings the turn of the tide
  ctx.fillStyle = "#8d99a4"; ctx.strokeStyle = "#43525e";
  ctx.fillRect(-17, -136, 34, 34); ctx.strokeRect(-17, -136, 34, 34);
  ctx.fillStyle = "#22333f";
  ctx.beginPath(); ctx.arc(0, -112, 10, Math.PI, 0); ctx.lineTo(10, -104); ctx.lineTo(-10, -104);
  ctx.closePath(); ctx.fill();
  const swing = Math.sin(time * 2.4) * 0.16;
  ctx.save(); ctx.translate(0, -120); ctx.rotate(swing);
  ctx.fillStyle = "#e8b13a"; ctx.strokeStyle = "#7a5200"; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-9, 10, -10, 15); ctx.lineTo(10, 15);
  ctx.quadraticCurveTo(9, 10, 4, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // conical roof and pennant
  ctx.fillStyle = "#14606e"; ctx.strokeStyle = "#0a2e3a"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-23, -136); ctx.lineTo(0, -172); ctx.lineTo(23, -136);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#43525e"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -172); ctx.lineTo(0, -188); ctx.stroke();
  ctx.fillStyle = "#c1272d";
  ctx.beginPath(); ctx.moveTo(0, -188);
  ctx.lineTo(24, -182 + Math.sin(time * 5) * 2.4); ctx.lineTo(0, -176);
  ctx.closePath(); ctx.fill();
  if (tower.great) { // tide clock face on the great tower
    ctx.fillStyle = "#f7efdb"; ctx.strokeStyle = "#43525e"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, -82, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#0d6e8c"; ctx.lineWidth = 3;
    const a = -Math.PI / 2 + level * 1.9;
    ctx.beginPath(); ctx.moveTo(0, -82);
    ctx.lineTo(Math.cos(a) * 11, -82 + Math.sin(a) * 11); ctx.stroke();
  }
  ctx.restore();
}

function drawBoat(ctx, boat, afloat, time) {
  ctx.save(); ctx.translate(boat.x, boat.y); ctx.rotate(boat.angle);
  if (afloat) {
    ctx.strokeStyle = "rgba(248,254,255,0.7)"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 6, 52, 17, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = boat.hue; ctx.strokeStyle = "rgba(30,35,40,0.7)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(46, 0); ctx.quadraticCurveTo(24, -16, -34, -14);
  ctx.quadraticCurveTo(-46, 0, -34, 14); ctx.quadraticCurveTo(24, 16, 46, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8dcc0";
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -40); ctx.stroke();
  ctx.fillStyle = "#f7efdb"; ctx.strokeStyle = "#8a6d3b"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(8, -38); ctx.quadraticCurveTo(30, -20, 8, -4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawMarketStall(ctx, x, y, awning, goodsColour, seed) {
  const rnd = seededRandom(seed);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,45,40,0.28)";
  ctx.beginPath(); ctx.ellipse(3, 4, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a6d3b"; ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 2.2;
  ctx.fillRect(-40, -26, 80, 28); ctx.strokeRect(-40, -26, 80, 28);
  for (let i = 0; i < 7; i++) { // goods heaped on the counter
    ctx.fillStyle = goodsColour;
    ctx.beginPath();
    ctx.arc(-32 + i * 11, -30 - rnd() * 5, 6.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(-42, -62); ctx.moveTo(42, 0); ctx.lineTo(42, -62); ctx.stroke();
  // striped awning
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#f7efdb" : awning;
    ctx.beginPath();
    ctx.moveTo(-50 + i * 17, -62); ctx.lineTo(-33 + i * 17, -62);
    ctx.lineTo(-28 + i * 17, -84); ctx.lineTo(-45 + i * 17, -84);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(60,45,25,0.7)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-50, -62); ctx.lineTo(52, -62); ctx.stroke();
  ctx.restore();
}

// The market order board: chalked prices in the world, never a menu.
// Prices carry their water bonus as a rising arrow the tide rewrites.
function drawMarketBoard(ctx, x, y, scale, boardRows, districtName) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(30,45,40,0.32)";
  ctx.beginPath(); ctx.ellipse(4, 6, 128, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5e421f";
  ctx.fillRect(-108, -30, 13, 42); ctx.fillRect(95, -30, 13, 42);
  ctx.fillStyle = "#274b3a"; ctx.strokeStyle = "#3d2c14"; ctx.lineWidth = 5;
  ctx.fillRect(-126, -224, 252, 200); ctx.strokeRect(-126, -224, 252, 200);
  ctx.strokeStyle = "rgba(247,239,219,0.5)"; ctx.lineWidth = 1.6;
  ctx.strokeRect(-116, -214, 232, 180);
  ctx.fillStyle = "#f7efdb"; ctx.textAlign = "center";
  // title as large as the chalk frame allows: short names grow to
  // 25px, the longest still shrink to fit inside the inner border
  const boardTitle = `${districtName.toUpperCase()} MARKET`;
  let titleSize = 25;
  ctx.font = `bold ${titleSize}px Georgia, serif`;
  while (titleSize > 17 && ctx.measureText(boardTitle).width > 222) {
    titleSize -= 1;
    ctx.font = `bold ${titleSize}px Georgia, serif`;
  }
  ctx.fillText(boardTitle, 0, -190);
  ctx.font = "italic bold 15.5px Georgia, serif"; ctx.fillStyle = "#bfe3d8";
  ctx.fillText("prices rise with the water", 0, -169);
  ctx.textAlign = "left";
  boardRows.slice(0, 5).forEach((row, i) => {
    const ry = -152 + i * 27; // five rows, all inside the chalk frame
    if (row.active) { // the order on your back, chalked in gold
      ctx.fillStyle = "rgba(242,183,5,0.30)";
      ctx.fillRect(-114, ry - 16, 228, 30);
      ctx.strokeStyle = "#ffd97a"; ctx.lineWidth = 2;
      ctx.strokeRect(-114, ry - 16, 228, 30);
    }
    ctx.font = "bold 18px Georgia, serif"; ctx.fillStyle = "#f7efdb";
    ctx.fillText(`${row.order.crates}× ${row.order.goods}`, -108, ry);
    ctx.font = "italic bold 15px Georgia, serif"; ctx.fillStyle = "#cdeee2";
    ctx.fillText(`deliver to ${DISTRICTS[row.order.toIndex].name}`, -108, ry + 14);
    ctx.textAlign = "right";
    ctx.font = "bold 22.5px Georgia, serif";
    ctx.fillStyle = row.risk > 0.45 ? "#ffd97a" : "#f7efdb";
    ctx.fillText(`${row.price}c${row.risk > 0.12 ? " ↑" : ""}`, 108, ry + 4);
    ctx.textAlign = "left";
    if (i < 4) {
      ctx.strokeStyle = "rgba(247,239,219,0.25)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-108, ry + 18); ctx.lineTo(108, ry + 18); ctx.stroke();
    }
  });
  ctx.restore();
}

function drawDistrictSign(ctx, d, state, flooded) {
  const at = signPos(d);
  ctx.save(); ctx.translate(at.x, at.y);
  ctx.fillStyle = "#5e421f"; ctx.fillRect(-4, -6, 8, 46);
  ctx.fillStyle = flooded ? "#14606e" : "#7a5a2e";
  ctx.strokeStyle = "#3d2c14"; ctx.lineWidth = 2.6;
  const label = d.name.toUpperCase() + (state.levee ? " · LEVEE" : flooded ? " · FLOODED" : "");
  ctx.font = "bold 19px Georgia, serif";
  const w = ctx.measureText(label).width + 34;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -38); ctx.lineTo(w / 2, -38); ctx.lineTo(w / 2 + 14, -22);
  ctx.lineTo(w / 2, -6); ctx.lineTo(-w / 2, -6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f7efdb"; ctx.textAlign = "center";
  ctx.fillText(label, 0, -15);
  ctx.restore();
}

// Towns, towers, markets, neighbours, boats in the street: everything
// standing in the world, painter-sorted by depth.
function drawTowns(ctx, states, level, time, boardFor, view) {
  const standing = [];
  DISTRICTS.forEach((d, di) => {
    // towns beyond the camera's reach cost nothing this frame
    if (view && (d.x < view.minX - 560 || d.x > view.maxX + 560 ||
        d.y < view.minY - 560 || d.y > view.maxY + 560)) return;
    const flooded = level > districtThreshold(d, states[di]);
    const layout = TOWN_LAYOUTS[di];
    for (const tree of layout.trees) standing.push({ y: tree.y, draw: () => {
      ctx.save(); ctx.translate(tree.x, tree.y); ctx.scale(tree.s, tree.s);
      ctx.strokeStyle = "#4c3a22"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
      ctx.fillStyle = "#3f7a4d";
      for (const [ox, oy, r] of [[0, -44, 22], [-16, -32, 15], [16, -32, 15]]) {
        ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.arc(-7, -52, 11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }});
    for (const crate of layout.crates) standing.push({ y: crate.y, draw: () => {
      ctx.fillStyle = "#b98a4e"; ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 1.8;
      ctx.fillRect(crate.x, crate.y - crate.s, crate.s, crate.s);
      ctx.strokeRect(crate.x, crate.y - crate.s, crate.s, crate.s);
      ctx.beginPath(); ctx.moveTo(crate.x, crate.y - crate.s);
      ctx.lineTo(crate.x + crate.s, crate.y); ctx.stroke();
    }});
    for (const boat of layout.boats) standing.push({
      y: boat.y, draw: () => drawBoat(ctx, boat, flooded, time),
    });
    for (const house of layout.houses) standing.push({
      y: house.y, draw: () => drawHouse(ctx, house, flooded, level),
    });
    // market square: stalls and the chalk board in every district
    const stallColours = ["#c1272d", "#2e7d6b", "#c98a1b", "#4a6fa5"];
    const stallCount = d.hero ? 4 : 2;
    for (let i = 0; i < stallCount; i++) {
      const sx = d.x - 170 + i * 88, sy = d.y + 222;
      standing.push({ y: sy, draw: () =>
        drawMarketStall(ctx, sx, sy, stallColours[(i + di) % 4],
          ["#e07a3f", "#7fb069", "#d9c441", "#b4552d"][(i + di) % 4], 700 + di * 10 + i) });
    }
    // board sorts late: it is a tall sign and its chalk must never be
    // eaten by a rooftop that happens to stand south of it
    const boardAt = boardPos(d);
    standing.push({ y: boardAt.y + 167, draw: () =>
      drawMarketBoard(ctx, boardAt.x, boardAt.y, d.hero ? 0.68 : 0.6,
        boardFor(di), d.name) });
    // dock planks reaching into the street-harbour, neighbours waiting
    standing.push({ y: d.y + 215, draw: () => {
      ctx.fillStyle = "#8a6d3b"; ctx.strokeStyle = "#5e421f"; ctx.lineWidth = 2;
      ctx.fillRect(d.x - 190, d.y + 196, 380, 20);
      ctx.strokeRect(d.x - 190, d.y + 196, 380, 20);
      ctx.strokeStyle = "rgba(94,66,31,0.7)"; ctx.lineWidth = 1.6;
      for (let px = -180; px < 190; px += 24) {
        ctx.beginPath(); ctx.moveTo(d.x + px, d.y + 196); ctx.lineTo(d.x + px, d.y + 216); ctx.stroke();
      }
      for (const px of [-170, -60, 60, 170]) {
        ctx.fillStyle = "#4c3a22"; ctx.fillRect(d.x + px - 4, d.y + 210, 8, 26);
      }
    }});
    for (const n of layout.neighbours) standing.push({
      y: n.y, draw: () => drawNeighbour(ctx, n.x, n.y, 0.92, n.coat,
        { time, waving: n.waving, phase: n.phase, hat: n.hat }),
    });
  });
  for (const tower of TIDE_TOWERS) {
    if (view && (tower.x < view.minX - 320 || tower.x > view.maxX + 320 ||
        tower.y < view.minY - 420 || tower.y > view.maxY + 320)) continue;
    standing.push({
      y: tower.y, draw: () => drawTideTower(ctx, tower, level, time),
    });
  }
  standing.sort((a, b) => a.y - b.y);
  for (const item of standing) item.draw();
  // district name signs last, so a tower never eats the town's name
  DISTRICTS.forEach((d, di) => {
    if (view && (d.x < view.minX - 560 || d.x > view.maxX + 560 ||
        d.y < view.minY - 560 || d.y > view.maxY + 560)) return;
    drawDistrictSign(ctx, d, states[di], level > districtThreshold(d, states[di]));
  });
}

function drawGulls(ctx, view, time) {
  ctx.strokeStyle = "rgba(250,252,255,0.9)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const gx = view.minX + ((i * 337.7 + time * (26 + i * 3)) % (view.maxX - view.minX));
    const gy = view.minY + 60 + ((i * 149.3) % 300) + Math.sin(time * 1.7 + i) * 9;
    const flap = Math.sin(time * 7 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}
