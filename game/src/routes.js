// routes.js — the 6-route delivery campaign: escalating distance, wind and
// storms, a route map with stars and locks, and route-complete scoring.
"use strict";
var KL = window.KL || (window.KL = {});

KL.ROUTES = [
  { index: 0, name: "Rute 1 · Senja Pertama", from: "Pelabuhan Kala", to: "Pulau Mercusuar", length: 2600, rings: 4, drops: 1, storms: 1, wind: 3, parSeconds: 95, seed: 30801 },
  { index: 1, name: "Rute 2 · Angin Pasat", from: "Pulau Mercusuar", to: "Kota Lampu", length: 3200, rings: 5, drops: 1, storms: 2, wind: 5, parSeconds: 115, seed: 30802 },
  { index: 2, name: "Rute 3 · Bayang Vulkano", from: "Kota Lampu", to: "Atol Koral", length: 3800, rings: 6, drops: 2, storms: 3, wind: 7, parSeconds: 135, seed: 30803 },
  { index: 3, name: "Rute 4 · Selat Bergelombang", from: "Atol Koral", to: "Pelabuhan Nelayan", length: 4400, rings: 7, drops: 2, storms: 4, wind: 9, parSeconds: 155, seed: 30804 },
  { index: 4, name: "Rute 5 · Front Badai", from: "Pelabuhan Nelayan", to: "Pulau Kelapa", length: 5000, rings: 8, drops: 3, storms: 5, wind: 12, parSeconds: 175, seed: 30805 },
  { index: 5, name: "Rute 6 · Paket Terakhir", from: "Pulau Kelapa", to: "Dermaga Fajar", length: 5800, rings: 10, drops: 3, storms: 7, wind: 15, parSeconds: 205, seed: 30806 },
];

KL.loadCampaignProgress = function loadCampaignProgress() {
  try {
    const raw = window.localStorage.getItem("kurir-langit-progress");
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage unavailable: play without saving */ }
  return { stars: [0, 0, 0, 0, 0, 0], unlocked: 1, totalScore: 0 };
};

KL.saveCampaignProgress = function saveCampaignProgress(progress) {
  try {
    window.localStorage.setItem("kurir-langit-progress", JSON.stringify(progress));
  } catch (err) { /* storage unavailable */ }
};

KL.startRoute = function startRoute(state, routeIndex) {
  const route = KL.ROUTES[routeIndex];
  state.route = route;
  state.plane = KL.createPlaneState();
  state.islands = KL.buildArchipelago(route.seed, route.length);
  state.clouds = KL.buildCloudField(route.seed, 26);
  state.sparkles = KL.buildSeaSparkle(route.seed, 130);
  state.rings = KL.buildDeliveryRings(route.seed, route);
  state.dropZones = KL.buildDropZones(state.islands, route);
  state.storms = KL.buildStormCells(route.seed, route);
  state.birdFlocks = KL.buildBirdFlocks(route.seed, route);
  state.balloon = KL.buildBalloon(route.seed, route);
  state.droppedPackages = [];
  state.particles = [];
  state.floaters = [];
  state.fuel = 100;
  state.hull = 100;
  state.score = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.packagesDelivered = 0;
  state.elapsed = 0;
  state.stormDamageClock = 0;
  state.damageFlash = 0;
  state.insideStorm = false;
  state.cameraYaw = 0;
  state.cameraPitch = 0;
  state.wind = { push: 0, knots: 0, fromRight: false };
  const runwayIsland = KL.findRunwayIsland(state.islands, route);
  state.landing = {
    runwayX: runwayIsland ? runwayIsland.x : 0,
    runwayZ: route.length,
    ready: false,
    island: runwayIsland,
  };
  state.screen = "flying";
  state.banner = { text: route.name + " — antar " + route.rings + " paket!", timer: 3.2 };
};

KL.findRunwayIsland = function findRunwayIsland(islands, route) {
  let best = null;
  for (const island of islands) {
    if (island.z > route.length - 500 && island.z < route.length + 500) {
      if (!best || Math.abs(island.z - route.length) < Math.abs(best.z - route.length)) best = island;
    }
  }
  if (!best) {
    best = { kind: "harbor", x: 0, z: route.length, radius: 150, height: 30, palms: 4, houses: 3, seed: 777 };
    islands.push(best);
  }
  best.z = route.length;
  best.x = Math.max(-60, Math.min(60, best.x));
  return best;
};

KL.updateLandingApproach = function updateLandingApproach(state, dt) {
  const landing = state.landing;
  const p = state.plane;
  const remaining = landing.runwayZ - p.z;
  landing.ready = remaining < 640;
  if (remaining < -160 && state.screen === "flying") {
    KL.crashPlane(state, "Runway terlewat — tidak ada bahan bakar untuk putar balik.");
  }
};

KL.completeRouteLanding = function completeRouteLanding(state) {
  if (state.screen !== "flying") return;
  const route = state.route;
  const timeBonus = Math.max(0, Math.round((route.parSeconds - state.elapsed) * 6));
  const hullBonus = Math.round(state.hull * 4);
  const fuelBonus = Math.round(state.fuel * 3);
  state.score += 500 + timeBonus + hullBonus + fuelBonus;
  let stars = 1;
  if (state.packagesDelivered >= Math.ceil(route.rings * 0.7)) stars = 2;
  if (state.packagesDelivered === route.rings && state.hull >= 60) stars = 3;
  state.lastResult = {
    stars: stars,
    timeBonus: timeBonus,
    hullBonus: hullBonus,
    fuelBonus: fuelBonus,
    packages: state.packagesDelivered,
    totalRings: route.rings,
    score: state.score,
    seconds: Math.round(state.elapsed),
  };
  const progress = state.progress;
  progress.stars[route.index] = Math.max(progress.stars[route.index], stars);
  progress.unlocked = Math.max(progress.unlocked, Math.min(6, route.index + 2));
  progress.totalScore += state.score;
  KL.saveCampaignProgress(progress);
  state.screen = "routeComplete";
  KL.audioLandingFanfare(state);
};

KL.crashPlane = function crashPlane(state, cause) {
  if (state.screen !== "flying") return;
  state.screen = "gameOver";
  state.crashCause = cause;
  state.lastResult = {
    stars: 0,
    packages: state.packagesDelivered,
    totalRings: state.route ? state.route.rings : 0,
    score: state.score,
    seconds: Math.round(state.elapsed),
  };
  KL.audioCrashThud(state);
};
