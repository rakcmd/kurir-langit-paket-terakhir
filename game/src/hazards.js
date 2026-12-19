// hazards.js — storm cells, birds, hot-air balloon, and wind gusts.
// Storms chew the hull and flash lightning; birds and the balloon are solid
// obstacles; gusts shove the plane sideways and show on the HUD wind arrow.
"use strict";
var KL = window.KL || (window.KL = {});

KL.buildStormCells = function buildStormCells(seed, route) {
  const rand = KL.makeSeededRandom(seed ^ 0x165667b1);
  const storms = [];
  for (let i = 0; i < route.storms; i += 1) {
    storms.push({
      x: (rand() * 2 - 1) * 150,
      y: 55 + rand() * 45,
      z: 700 + (route.length - 1100) * ((i + 0.5) / route.storms) + (rand() * 2 - 1) * 120,
      radius: 85 + rand() * 45,
      lightningTimer: rand() * 2,
      seed: Math.floor(rand() * 1e9),
    });
  }
  return storms;
};

KL.buildBirdFlocks = function buildBirdFlocks(seed, route) {
  const rand = KL.makeSeededRandom(seed ^ 0x2c1b3c6d);
  const flocks = [];
  const count = 2 + route.index;
  for (let i = 0; i < count; i += 1) {
    flocks.push({
      x: (rand() * 2 - 1) * 140,
      y: 45 + rand() * 50,
      z: 600 + rand() * (route.length - 900),
      driftX: (rand() * 2 - 1) * 6,
      phase: rand() * 6.28,
      hit: false,
    });
  }
  return flocks;
};

KL.buildBalloon = function buildBalloon(seed, route) {
  const rand = KL.makeSeededRandom(seed ^ 0x74a3d9f1);
  return {
    x: (rand() * 2 - 1) * 110,
    y: 78,
    z: route.length * 0.55,
    bob: rand() * 6.28,
    hit: false,
  };
};

KL.updateWindGusts = function updateWindGusts(state, dt) {
  const t = state.elapsed;
  const base = state.route ? state.route.wind : 4;
  const gust = Math.sin(t * 0.35) * 0.6 + Math.sin(t * 1.17) * 0.4;
  state.wind.push = gust * base;
  state.wind.knots = Math.round(Math.abs(state.wind.push) * 2.2);
  state.wind.fromRight = state.wind.push < 0;
};

KL.damageHull = function damageHull(state, amount, cause) {
  state.hull = Math.max(0, state.hull - amount);
  state.damageFlash = 0.45;
  KL.pushFloater(state, cause + "  HULL -" + Math.round(amount), "#ff8f7a");
  KL.audioHullAlarm(state);
  if (state.hull <= 0) {
    KL.crashPlane(state, "Hull hancur — pesawat tidak bisa lanjut terbang.");
  }
};

KL.updateHazards = function updateHazards(state, dt) {
  const p = state.plane;
  state.insideStorm = false;
  for (const storm of state.storms) {
    storm.lightningTimer -= dt;
    if (storm.lightningTimer < -0.14) storm.lightningTimer = 1.2 + (storm.seed % 17) / 10;
    const dx = p.x - storm.x, dy = p.y - storm.y, dz = p.z - storm.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < storm.radius * 0.82) {
      state.insideStorm = true;
      state.stormDamageClock += dt;
      if (state.stormDamageClock > 0.55) {
        state.stormDamageClock = 0;
        KL.damageHull(state, 3, "BADAI MENGHANTAM SAYAP!");
      }
    }
  }
  for (const flock of state.birdFlocks) {
    flock.phase += dt * 6;
    flock.x += flock.driftX * dt;
    if (!flock.hit && Math.abs(p.z - flock.z) < 8 && Math.abs(p.x - flock.x) < 22 && Math.abs(p.y - flock.y) < 16) {
      flock.hit = true;
      KL.damageHull(state, 9, "BURUNG MENABRAK PROPELLER!");
    }
  }
  const balloon = state.balloon;
  if (balloon) {
    balloon.bob += dt * 0.8;
    if (!balloon.hit && Math.abs(p.z - balloon.z) < 10 && Math.abs(p.x - balloon.x) < 24 && Math.abs(p.y - balloon.y) < 22) {
      balloon.hit = true;
      KL.damageHull(state, 14, "BALON UDARA TERSEREMPET!");
    }
  }
  if (state.damageFlash > 0) state.damageFlash -= dt;
};
