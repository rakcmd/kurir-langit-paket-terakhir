// world.js — Kurir Langit archipelago: seeded island chain, volcano, lighthouse, town, sea.
// The world is a chain of islands along +Z. Every island is generated from a
// fixed seed so a route always looks the same and screenshot staging is stable.
"use strict";
var KL = window.KL || (window.KL = {});

KL.makeSeededRandom = function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

KL.ISLAND_KINDS = ["lighthouse", "volcano", "town", "palm", "harbor", "atoll"];

KL.buildArchipelago = function buildArchipelago(seed, routeLength) {
  const rand = KL.makeSeededRandom(seed);
  const islands = [];
  let z = 260;
  let kindIndex = 0;
  while (z < routeLength + 900) {
    const kind = KL.ISLAND_KINDS[kindIndex % KL.ISLAND_KINDS.length];
    kindIndex += 1;
    islands.push({
      kind: kind,
      x: (rand() * 2 - 1) * 190,
      z: z,
      radius: 90 + rand() * 110,
      height: kind === "volcano" ? 92 : 26 + rand() * 30,
      palms: 3 + Math.floor(rand() * 6),
      houses: kind === "town" ? 9 + Math.floor(rand() * 6) : 2 + Math.floor(rand() * 3),
      seed: Math.floor(rand() * 1e9),
    });
    z += 300 + rand() * 260;
  }
  return islands;
};

KL.buildCloudField = function buildCloudField(seed, count) {
  const rand = KL.makeSeededRandom(seed ^ 0x9e3779b9);
  const clouds = [];
  for (let i = 0; i < count; i += 1) {
    clouds.push({
      x: (rand() * 2 - 1) * 420,
      y: 150 + rand() * 120,
      z: rand() * 4200,
      scale: 40 + rand() * 90,
      drift: 0.4 + rand() * 0.8,
    });
  }
  return clouds;
};

KL.buildSeaSparkle = function buildSeaSparkle(seed, count) {
  const rand = KL.makeSeededRandom(seed ^ 0x51ed270b);
  const sparkles = [];
  for (let i = 0; i < count; i += 1) {
    sparkles.push({ x: (rand() * 2 - 1) * 600, z: rand() * 4200, len: 6 + rand() * 16, phase: rand() * 6.28 });
  }
  return sparkles;
};

// Pseudo-3D projection: world (x right, y up, z ahead) -> screen point + scale.
// Camera sits at the plane, looking along +Z with a slight downward tilt, so
// the horizon rides above mid-screen and terrain fills the lower frame.
KL.projectWorldPoint = function projectWorldPoint(state, wx, wy, wz) {
  const dz = wz - state.plane.z;
  if (dz < 4) return null;
  const focal = 560;
  const horizonY = 168 + state.cameraPitch * 60;
  const scale = focal / dz;
  return {
    x: 640 + (wx - state.plane.x) * scale - state.cameraYaw * 90,
    y: horizonY + (state.plane.y - wy) * scale * 0.82,
    scale: scale,
    dz: dz,
  };
};

KL.groundScreenY = function groundScreenY(state, wz) {
  const p = KL.projectWorldPoint(state, state.plane.x, 0, wz);
  return p ? p.y : 480;
};
