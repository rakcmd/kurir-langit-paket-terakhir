// plane.js — cargo plane flight model: throttle, pitch, roll, stall, wind push.
// Arcade-but-honest: speed answers throttle, climb bleeds speed, banking turns
// the nose and slides the plane sideways, gusts shove it off line.
"use strict";
var KL = window.KL || (window.KL = {});

KL.createPlaneState = function createPlaneState() {
  return {
    x: 0, y: 62, z: 0,
    speed: 96,          // knots
    throttle: 0.62,     // 0..1
    pitch: 0,           // -1..1, positive = climb
    bank: 0,            // -1..1, positive = right bank
    heading: 87,        // degrees
    verticalSpeed: 0,   // feet per minute, derived
    propellerAngle: 0,
    hasPackage: true,
    stalled: false,
  };
};

KL.STALL_SPEED_KNOTS = 52;
KL.MAX_SPEED_KNOTS = 196;
KL.CRUISE_ALTITUDE_FEET = 2400;

KL.altitudeFeet = function altitudeFeet(plane) {
  return Math.max(0, Math.round(plane.y * 38));
};

KL.updateFlightModel = function updateFlightModel(state, dt, input) {
  const p = state.plane;
  const route = state.route;

  // Throttle: Shift/Ctrl or W/S (and touch buttons) move the lever.
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (input.throttleDown) p.throttle = Math.max(0.12, p.throttle - dt * 0.55);

  // Pitch and bank ease toward the stick, so the plane feels weighted.
  const pitchTarget = (input.climb ? 1 : 0) - (input.descend ? 1 : 0) + input.mousePitch;
  const bankTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.mouseBank;
  p.pitch += (Math.max(-1, Math.min(1, pitchTarget)) - p.pitch) * Math.min(1, dt * 4.2);
  p.bank += (Math.max(-1, Math.min(1, bankTarget)) - p.bank) * Math.min(1, dt * 3.4);

  // Speed: thrust from throttle, drag from climbing, bonus from diving.
  const thrustSpeed = 34 + p.throttle * 168;
  p.speed += (thrustSpeed - p.speed) * Math.min(1, dt * 0.5);
  p.speed -= p.pitch * dt * 26;
  p.speed = Math.max(28, Math.min(KL.MAX_SPEED_KNOTS, p.speed));
  p.stalled = p.speed < KL.STALL_SPEED_KNOTS;

  // Climb: pitch lifts, a stall drops the nose and the plane.
  let climbRate = p.pitch * (p.speed / 9);
  if (p.stalled) climbRate -= 16;
  p.y += climbRate * dt;
  p.verticalSpeed = Math.round(climbRate * 95);
  if (p.y > 150) p.y = 150;

  // Turn: bank swings heading and slides the plane across the route line.
  p.heading = (p.heading + p.bank * dt * 14 + 360) % 360;
  const lateralSpeed = p.bank * (p.speed * 0.16);
  p.x += lateralSpeed * dt;
  p.x += state.wind.push * dt;

  // Forward motion along the route.
  p.z += (p.speed * 0.42) * dt;
  p.propellerAngle += dt * (14 + p.throttle * 46);

  // Fuel burns with throttle; an empty tank means the engine quits.
  state.fuel = Math.max(0, state.fuel - dt * (0.3 + p.throttle * 0.6) * (route && route.fuelBurn ? route.fuelBurn : 1));
  if (state.fuel <= 0) {
    p.throttle = 0;
    p.speed = Math.max(30, p.speed - dt * 9);
  }

  // Ground and sea contact: skimming the water either lands or splashes.
  if (p.y <= 3.2) {
    if (state.landing.ready && Math.abs(p.x - state.landing.runwayX) < 26 && p.speed < 132) {
      KL.completeRouteLanding(state);
    } else {
      KL.crashPlane(state, state.fuel <= 0 ? "Bensin habis — mesin mati di atas laut." : "Pesawat menyentuh laut. Terbang lebih tinggi!");
    }
  }

  // Camera follows bank and pitch a beat behind the plane.
  state.cameraYaw += (p.bank * 0.55 - state.cameraYaw) * Math.min(1, dt * 2.6);
  state.cameraPitch += (p.pitch * 0.5 - state.cameraPitch) * Math.min(1, dt * 2.6);
};
