// staged-shots: four maker stills of one living world, designed before
// the code was. Every frame shares the same sea — flood tide, water at
// +0.42 m and rising, the same cargo, the same leveed Saltmarket and the
// same sunken Lowmarsh — so the screenshots are one honest moment seen
// from four places, never four different games. Open the game with
// ?shot=hero, ?shot=map, ?shot=task or ?shot=consequence to stand in
// exactly the frame the maker stood in; without the parameter the same
// world simply plays.

// Classic script for file:// offline play: DISTRICTS, TIDE_TOWERS,
// MARKET_ORDERS, STAGED_TIDE_PHASE and tideLevelAtPhase arrive as
// globals from the sibling scripts loaded before this one.

const SHOT_NAMES = ["hero", "map", "task", "consequence"];

// Walk the Saltmarket–Lowmarsh causeway until the water is exactly at the
// wheels: hull floating, tyres still biting. That point is the hero.
function findWaterlinePoint(groundAt, level) {
  const a = DISTRICTS[5], b = DISTRICTS[6];
  let best = null, bestScore = Infinity;
  for (let t = 0.18; t <= 0.85; t += 0.004) {
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const depth = level - groundAt(x, y);
    // ankle-deep at her centre: stern wheels still on dry crown,
    // bow hull already afloat — the transition itself, photographed
    const score = Math.abs(depth - 0.005);
    if (score < bestScore) { bestScore = score; best = { x, y, depth, t }; }
  }
  return best;
}

function applyStagedShot(S, shotName) {
  S.phase = STAGED_TIDE_PHASE;
  S.level = tideLevelAtPhase(S.phase);
  S.time = 12.0;
  S.cycle = 3;
  S.purse = { coins: 186, delivered: 7 };
  // One shared history: Saltmarket was saved, Lowmarsh was neglected.
  S.states[5].levee = true;
  S.states[5].savedCycles = 2;
  S.states[6].sink = 0.24;
  S.states[8].sink = 0.12;
  // The same cargo in every frame: tide charts for drowned Lowmarsh,
  // priced by the rising water.
  S.activeOrder = MARKET_ORDERS.find((o) => o.fromIndex === 5 && o.toIndex === 6);
  S.cargoCrates = S.activeOrder.crates;
  S.refreshPrices();
  S.refreshRoute();

  const hero = findWaterlinePoint(S.groundAt, S.level);
  const roadAngle = Math.atan2(DISTRICTS[6].y - DISTRICTS[5].y, DISTRICTS[6].x - DISTRICTS[5].x);

  if (shotName === "hero") {
    // The transition itself, photographed: rear wheels still on the
    // dry stone crown, bow hull already afloat on the drowned stretch,
    // the foam line bisecting one cart-boat. One focal point, nothing
    // sharing the stage — both market boards are framed OUT by the
    // camera (the task frame already proves the economy), while the
    // great tide tower stands behind her and the road runs on into
    // flooded Lowmarsh ahead. Keeper big at the helm, tagline below.
    S.vehicle.x = hero.x; S.vehicle.y = hero.y; S.vehicle.angle = roadAngle;
    S.riding = true;
    S.player.x = hero.x; S.player.y = hero.y;
    S.keeperScale = 1.8;
    // Framing, measured on the 1280x720 canvas with the hero point
    // near (-121, 93). Zoomed out to 1.25 — a quarter wider than a
    // boat poster — so the frame proves the open world around the
    // transition: the great tide tower whole at the left with her
    // clock readable, both causeway-mouth signs whole across the
    // top (SALTMARKET · LEVEE behind her, LOWMARSH · FLOODED ahead),
    // dry stone running in from the lower left under her rear
    // wheels, the same road drowned and foam-stitched running out
    // to the right under her floating bow. The two market boards
    // stand at the outer gates (Saltmarket's right edge x≈-564,
    // Lowmarsh's left edge x≈544), so at this zoom both fall wholly
    // outside the frame — the task frame already proves the
    // economy, and nothing half-cut steals a corner here. The
    // cart-boat sits large at about (525, 465), keeper big at the
    // helm, the foam seam bisecting her at the waterline.
    S.cam.x = -10; S.cam.y = 28;
    S.cam.zoom = 1.25; S.cam.rot = -0.28;
    S.caption = "The road is only a road twice a day.";
  } else if (shotName === "map") {
    // The chart unrolled beside the living coast: the parchment now
    // takes only the right ~55% of the frame, and the left is the
    // world itself at reading distance — leveed Saltmarket whole,
    // its market board and bell tower standing in the same sea the
    // chart names, the causeway running east under the parchment
    // toward drowned Lowmarsh. Same tide, same cargo, both geographies.
    S.vehicle.x = hero.x; S.vehicle.y = hero.y; S.vehicle.angle = roadAngle;
    S.riding = true;
    S.player.x = hero.x; S.player.y = hero.y;
    S.keeperScale = 1.3;
    // Camera measured against the parchment's left edge (x≈548):
    // Saltmarket's board projects whole at about x 252–432, the
    // great tower stands at x≈485 with the parchment just behind
    // it, and the levee ring, market stalls and rooftops fill the
    // living strip. The keeper waits on the causeway beneath the
    // chart's edge — the red "you" on the parchment is her.
    S.cam.x = -180; S.cam.y = 20;
    S.cam.zoom = 1.05; S.cam.rot = -0.08;
    S.mapOpen = true;
    S.caption = "";
  } else if (shotName === "task") {
    // Close on the dock: keeper shouldering a crate of tide charts, a
    // neighbour handing over the next, cart-boat loaded in the
    // foreground, the chalk board behind with her order in gold.
    S.vehicle.x = -210; S.vehicle.y = 292; S.vehicle.angle = -0.10;
    S.riding = false;
    S.player.x = -448; S.player.y = 252;
    S.keeperScale = 1.6;
    S.keeperCarry = true;
    // a step back and west, following the board to its west gate:
    // chalk whole and readable at centre, the causeway-mouth sign
    // whole below the task banner at the right (never behind it),
    // the great tower whole between them, keeper and loaded
    // cart-boat in the foreground, Lowmarsh's sign wholly out of
    // frame to the east — no half-cut names at the edges
    S.cam.x = -530; S.cam.y = 140;
    S.cam.zoom = 0.88; S.cam.rot = 0.02;
    S.caption = "Prices rise with the water — deliver before the sea takes the route back.";
  } else if (shotName === "consequence") {
    // Zoomed-in contrast, not a second map: Saltmarket's levee wall
    // and dry market on the left, Lowmarsh drowned to the windows on
    // the right, the keeper big on the great tower between them,
    // looking at what neglect cost.
    const great = TIDE_TOWERS.find((t) => t.great);
    S.keeperOnTower = { x: great.x, y: great.y - 185 };
    S.keeperScale = 2.1;
    S.vehicle.x = -58; S.vehicle.y = 196; S.vehicle.angle = 0.24;
    S.riding = false;
    S.player.x = great.x; S.player.y = great.y;
    // pulled back until the coast itself testifies: leveed Saltmarket
    // and drowned Lowmarsh in front, more districts and crossings
    // running out of frame — breadth, not one diorama
    S.cam.x = -40; S.cam.y = 60;
    S.cam.zoom = 0.66; S.cam.rot = -0.03;
    S.caption = "Saltmarket's levee holds. Lowmarsh, neglected, sank deeper.";
  }
  S.staged = shotName;
  return S;
}
