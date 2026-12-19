// shots.js — screenshot staging: an autopilot flies the real flight model and
// delivery rules to each shot's moment, then flags window.__shotReady.
"use strict";
var KL = window.KL || (window.KL = {});

KL.autopilotSteerTowardRing = function autopilotSteerTowardRing(state) {
  const ring = KL.nextActiveRing(state);
  const input = KL.input;
  input.climb = input.descend = input.left = input.right = false;
  input.throttleUp = input.throttleDown = false;
  input.mousePitch = 0;
  input.mouseBank = 0;
  if (!ring) {
    const remaining = state.landing.runwayZ - state.plane.z;
    if (remaining < 540) {
      input.descend = state.plane.y > 3;
      input.throttleDown = state.plane.speed > 108;
    } else {
      input.descend = state.plane.y > 26;
      input.climb = state.plane.y < 22;
      input.throttleUp = state.plane.speed < 104;
    }
    input.left = state.plane.x > state.landing.runwayX + 6;
    input.right = state.plane.x < state.landing.runwayX - 6;
    return;
  }
  input.right = ring.x > state.plane.x + 5;
  input.left = ring.x < state.plane.x - 5;
  input.climb = ring.y > state.plane.y + 3;
  input.descend = ring.y < state.plane.y - 3;
  input.throttleUp = state.plane.speed < 104;
  input.throttleDown = state.plane.speed > 122;
};

KL.runAutopilotTicks = function runAutopilotTicks(state, maxTicks, stopWhen) {
  const dt = 1 / 30;
  for (let i = 0; i < maxTicks; i += 1) {
    if (state.screen !== "flying") break;
    KL.autopilotSteerTowardRing(state);
    KL.updateGame(state, dt);
    if (stopWhen && stopWhen(state)) break;
  }
};

KL.neutralizeInput = function neutralizeInput() {
  KL.input.climb = KL.input.descend = KL.input.left = KL.input.right = false;
  KL.input.throttleUp = KL.input.throttleDown = false;
  KL.input.mousePitch = 0;
  KL.input.mouseBank = 0;
};

KL.stageHeroShot = function stageHeroShot(state) {
  KL.startRoute(state, 0);
  KL.runAutopilotTicks(state, 2400, function (s) {
    return s.packagesDelivered >= 1 && s.plane.z >= 330;
  });
  // A gentle bank toward the next ring keeps the pose dynamic. Stopping
  // farther out keeps ring 2 whole above the nose, clear of the fuselage.
  KL.input.right = true;
  for (let i = 0; i < 5; i += 1) KL.updateGame(state, 1 / 30);
  KL.neutralizeInput();
  // One clean floater only: the ring-1 delivery floater is still alive at
  // this earlier stop, so clear before pushing the staged line.
  state.floaters = [];
  KL.pushFloater(state, "PAKET TERKIRIM! +500  KOMBO x2", "#ffe27a");
  state.banner = null;
};

KL.stageStormShot = function stageStormShot(state) {
  KL.startRoute(state, 2);
  KL.runAutopilotTicks(state, 3600, function (s) {
    return s.packagesDelivered >= 2 && s.plane.z >= 1450;
  });
  const storm = state.storms[1];
  const ring = state.rings[3];
  state.plane.z = ring.z - 255;
  state.plane.x = ring.x - 27;
  state.plane.y = 68;
  state.plane.speed = 121;
  state.plane.throttle = 0.8;
  state.plane.heading = 98;
  state.plane.bank = 0.14;
  state.plane.pitch = 0.04;
  state.cameraYaw = 0.07;
  state.cameraPitch = 0.02;
  // Rings behind the staged position count as delivered on the way here.
  let delivered = 0;
  for (const ring of state.rings) {
    if (ring.z < state.plane.z) { ring.delivered = true; ring.missed = false; delivered += 1; }
  }
  state.packagesDelivered = delivered;
  state.combo = Math.min(8, 1 + delivered);
  state.comboTimer = 8;
  state.score = 250 * delivered * (delivered + 3) / 2;
  state.hull = 57;
  state.damageFlash = 0.4;
  state.insideStorm = true;
  state.floaters = [];
  KL.pushFloater(state, "BADAI MENGHANTAM SAYAP!  HULL -4", "#ff8f7a");
  state.banner = null;
  KL.neutralizeInput();
  // Keep lightning flashing and the damage vignette lit until capture.
  window.setInterval(function () {
    storm.lightningTimer = 0.08;
    state.damageFlash = Math.max(state.damageFlash, 0.32);
  }, 90);
};

KL.stageRoutesShot = function stageRoutesShot(state) {
  state.progress = { stars: [3, 2, 1, 0, 0, 0], unlocked: 4, totalScore: 8450 };
  state.selectedRoute = 2;
  state.screen = "map";
};

KL.stageLandingShot = function stageLandingShot(state) {
  KL.startRoute(state, 0);
  KL.runAutopilotTicks(state, 6000, function (s) {
    return s.packagesDelivered >= s.route.rings;
  });
  // Final approach, not the results panel: runway + PAPI lights dead ahead,
  // gear down, plane aligned on the glide slope, HUD fully readable.
  const landing = state.landing;
  state.plane.z = landing.runwayZ - 400;
  state.plane.x = landing.runwayX + 3;
  state.plane.y = 19;
  state.plane.speed = 101;
  state.plane.throttle = 0.36;
  state.plane.heading = 89;
  state.plane.bank = 0.03;
  state.plane.pitch = -0.08;
  state.hull = Math.max(state.hull, 82);
  state.fuel = Math.max(state.fuel, 40);
  // No staged floater: the HUD's own landing guidance (runway distance +
  // glide callout) already labels the approach without overlapping text.
  state.floaters = [];
  state.banner = null;
  KL.updateLandingApproach(state, 1 / 30);
  KL.neutralizeInput();
};

KL.stageScreenshotFromQuery = function stageScreenshotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return;
  const state = KL.gameState;
  if (!state) { window.setTimeout(KL.stageScreenshotFromQuery, 30); return; }
  if (shot === "hero") KL.stageHeroShot(state);
  else if (shot === "storm") KL.stageStormShot(state);
  else if (shot === "routes") KL.stageRoutesShot(state);
  else if (shot === "landing") KL.stageLandingShot(state);
  else return;
  window.__shotReady = true;
};

window.setTimeout(KL.stageScreenshotFromQuery, 60);
