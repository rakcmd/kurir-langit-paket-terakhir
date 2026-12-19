// rings.js — delivery rings and parachute package drops: the two delivery verbs.
// Fly through a glowing ring to hand over the slung package; press Space to
// drop a parachute package onto a marked island drop zone for bonus points.
"use strict";
var KL = window.KL || (window.KL = {});

KL.buildDeliveryRings = function buildDeliveryRings(seed, route) {
  const rand = KL.makeSeededRandom(seed ^ 0x27d4eb2f);
  const rings = [];
  const spacing = (route.length - 650) / route.rings;
  for (let i = 0; i < route.rings; i += 1) {
    rings.push({
      id: i + 1,
      x: (rand() * 2 - 1) * 110,
      y: 42 + rand() * 48,
      z: 300 + spacing * i,
      radius: 38,
      delivered: false,
      missed: false,
      pulse: rand() * 6.28,
    });
  }
  return rings;
};

KL.buildDropZones = function buildDropZones(islands, route) {
  const zones = [];
  for (const island of islands) {
    if (island.z > 500 && island.z < route.length - 300 && zones.length < route.drops) {
      zones.push({ x: island.x, z: island.z, radius: 46, hit: false, islandKind: island.kind });
    }
  }
  return zones;
};

KL.nextActiveRing = function nextActiveRing(state) {
  for (const ring of state.rings) {
    if (!ring.delivered && !ring.missed) return ring;
  }
  return null;
};

KL.updateDeliveryRings = function updateDeliveryRings(state, dt) {
  const p = state.plane;
  for (const ring of state.rings) {
    ring.pulse += dt * 3;
    if (ring.delivered || ring.missed) continue;
    const dz = ring.z - p.z;
    if (Math.abs(dz) < 7) {
      const dx = p.x - ring.x;
      const dy = p.y - ring.y;
      if (Math.sqrt(dx * dx + dy * dy) <= ring.radius) {
        KL.deliverPackageThroughRing(state, ring);
      }
    } else if (dz < -14) {
      ring.missed = true;
      state.combo = 1;
      state.comboTimer = 0;
      KL.pushFloater(state, "RING TERLEWAT — kombo reset", "#ffb3a7");
      KL.audioMiss(state);
    }
  }
};

KL.deliverPackageThroughRing = function deliverPackageThroughRing(state, ring) {
  ring.delivered = true;
  state.packagesDelivered += 1;
  state.combo = Math.min(8, state.combo + 1);
  state.comboTimer = 9;
  const points = 250 * state.combo;
  state.score += points;
  state.plane.hasPackage = state.packagesDelivered < state.rings.length;
  KL.spawnDeliveryBurst(state, ring);
  KL.pushFloater(state, "PAKET TERKIRIM! +" + points + "  KOMBO x" + state.combo, "#ffe27a");
  KL.audioDeliveryDing(state);
};

KL.dropParachutePackage = function dropParachutePackage(state) {
  if (state.droppedPackages.length >= 3 || state.screen !== "flying") return;
  const p = state.plane;
  state.droppedPackages.push({
    x: p.x, y: p.y - 3, z: p.z + 6,
    vy: 0, sway: 0, landed: false, scored: false,
  });
  KL.audioDropWhoosh(state);
};

KL.updateDroppedPackages = function updateDroppedPackages(state, dt) {
  for (const pack of state.droppedPackages) {
    if (pack.landed) continue;
    pack.sway += dt * 2.4;
    pack.vy = Math.min(11, pack.vy + dt * 22);
    pack.y -= pack.vy * dt;
    pack.x += Math.sin(pack.sway) * dt * 3 + state.wind.push * dt * 0.4;
    pack.z += state.plane.speed * 0.1 * dt;
    if (pack.y <= 3) {
      pack.y = 3;
      pack.landed = true;
      let scored = false;
      for (const zone of state.dropZones) {
        if (!zone.hit && Math.abs(pack.x - zone.x) < zone.radius && Math.abs(pack.z - zone.z) < zone.radius * 1.6) {
          zone.hit = true;
          scored = true;
          state.score += 400;
          KL.pushFloater(state, "DROP ZONE KENA! +400", "#9dffb0");
          KL.audioDeliveryDing(state);
        }
      }
      if (!scored) KL.pushFloater(state, "Paket jatuh di laut…", "#c9d4ff");
    }
  }
};

KL.spawnDeliveryBurst = function spawnDeliveryBurst(state, ring) {
  const rand = KL.makeSeededRandom(Math.floor(ring.z) * 7 + state.packagesDelivered * 131);
  for (let i = 0; i < 26; i += 1) {
    state.particles.push({
      x: ring.x, y: ring.y, z: ring.z,
      vx: (rand() * 2 - 1) * 26, vy: (rand() * 2 - 1) * 26, vz: (rand() * 2 - 1) * 8,
      life: 0.9, maxLife: 0.9,
      color: i % 3 === 0 ? "#ffe27a" : (i % 3 === 1 ? "#7af2ff" : "#ffffff"),
    });
  }
};
