// render.js — pseudo-3D chase-view rendering: golden-hour sky, sparkling sea,
// archipelago islands (volcano, lighthouse, town, harbor), glowing delivery
// rings, storm cells with lightning, and the big banking cargo plane.
"use strict";
var KL = window.KL || (window.KL = {});

KL.drawGoldenHourSky = function drawGoldenHourSky(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, "#232c5c");
  sky.addColorStop(0.42, "#6b4378");
  sky.addColorStop(0.72, "#d96a5e");
  sky.addColorStop(1, "#ffb347");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 480);
  // Sun low over the sea, right of center, with a warm halo.
  const sunX = 930 - state.cameraYaw * 60, sunY = 196;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,220,150,0.95)");
  halo.addColorStop(0.25, "rgba(255,180,90,0.45)");
  halo.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = "#ffe9b0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, 6.29);
  ctx.fill();
  // Early stars up top.
  const rand = KL.makeSeededRandom(4242);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 46; i += 1) {
    ctx.fillRect(rand() * 1280, rand() * 95, 2, 2);
  }
};

KL.drawSeaAndSparkle = function drawSeaAndSparkle(ctx, state) {
  const horizonY = 168 + state.cameraPitch * 60;
  const sea = ctx.createLinearGradient(0, horizonY, 0, 480);
  sea.addColorStop(0, "#e88a5e");
  sea.addColorStop(0.18, "#7a5a7e");
  sea.addColorStop(0.5, "#2e4a6e");
  sea.addColorStop(1, "#16324f");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, 1280, 480 - horizonY);
  // Sun glitter path on the water.
  const sunX = 930 - state.cameraYaw * 60;
  ctx.fillStyle = "rgba(255,200,110,0.10)";
  ctx.beginPath();
  ctx.moveTo(sunX - 20, horizonY);
  ctx.lineTo(sunX + 20, horizonY);
  ctx.lineTo(sunX + 88, 480);
  ctx.lineTo(sunX - 88, 480);
  ctx.closePath();
  ctx.fill();
  for (const sp of state.sparkles) {
    const wrappedZ = sp.z + Math.floor(state.plane.z / 4200) * 4200;
    let relZ = wrappedZ - state.plane.z;
    if (relZ < 30) relZ += 4200;
    const proj = KL.projectWorldPoint(state, sp.x, 0, state.plane.z + relZ);
    if (!proj || proj.y > 482) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.elapsed * 2 + sp.phase));
    ctx.fillStyle = "rgba(255,230,170," + (0.5 * twinkle).toFixed(3) + ")";
    ctx.fillRect(proj.x, proj.y, sp.len * proj.scale * 0.7, Math.max(1, proj.scale * 0.7));
  }
};

KL.drawCloudField = function drawCloudField(ctx, state) {
  for (const cloud of state.clouds) {
    let relZ = cloud.z - (state.plane.z % 4200);
    if (relZ < 60) relZ += 4200;
    const proj = KL.projectWorldPoint(state, cloud.x + Math.sin(state.elapsed * 0.05 * cloud.drift) * 12, cloud.y, state.plane.z + relZ);
    if (!proj) continue;
    const w = cloud.scale * proj.scale;
    if (w < 6) continue;
    ctx.fillStyle = "rgba(255,205,170,0.38)";
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(proj.x + (i - 1.5) * w * 0.32, proj.y + (i % 2) * w * 0.06, w * 0.34, w * 0.13, 0, 0, 6.29);
      ctx.fill();
    }
  }
};

KL.drawIslandFeature = function drawIslandFeature(ctx, state, island, base) {
  const s = base.scale;
  const rand = KL.makeSeededRandom(island.seed);
  if (island.kind === "volcano") {
    const h = island.height * s * 0.82;
    const w = island.radius * s * 0.62;
    ctx.fillStyle = "#4a3648";
    ctx.beginPath();
    ctx.moveTo(base.x - w, base.y);
    ctx.lineTo(base.x - w * 0.16, base.y - h);
    ctx.lineTo(base.x + w * 0.16, base.y - h);
    ctx.lineTo(base.x + w, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5e4453";
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.16, base.y - h);
    ctx.lineTo(base.x, base.y - h * 0.55);
    ctx.lineTo(base.x + w * 0.16, base.y - h);
    ctx.closePath();
    ctx.fill();
    // Glowing crater and lava streak.
    ctx.fillStyle = "#ff7a3c";
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - h, w * 0.15, h * 0.05, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,122,60,0.85)";
    ctx.lineWidth = Math.max(1.5, s * 1.6);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - h);
    ctx.lineTo(base.x - w * 0.2, base.y - h * 0.45);
    ctx.lineTo(base.x - w * 0.1, base.y - h * 0.1);
    ctx.stroke();
    // Smoke puffs rising from the crater.
    for (let i = 0; i < 5; i += 1) {
      const rise = ((state.elapsed * 9 + i * 13) % 64);
      ctx.fillStyle = "rgba(220,210,225," + (0.5 - rise / 150).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(base.x + rise * 0.35 * s + Math.sin(i * 2.1) * 3 * s, base.y - h - rise * s * 0.8, (5 + rise * 0.22) * s, 0, 6.29);
      ctx.fill();
    }
  } else if (island.kind === "lighthouse") {
    const tw = 9 * s, th = 46 * s;
    const tx = base.x, ty = base.y;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#f2ede4" : "#d94f3d";
      ctx.fillRect(tx - tw / 2 + i * tw * 0.06, ty - th + i * th / 4, tw - i * tw * 0.12, th / 4);
    }
    ctx.fillStyle = "#2b2b3a";
    ctx.fillRect(tx - tw * 0.42, ty - th - 6 * s, tw * 0.84, 6 * s);
    ctx.fillStyle = "#ffe27a";
    ctx.beginPath();
    ctx.arc(tx, ty - th - 3 * s, 3.4 * s, 0, 6.29);
    ctx.fill();
    // Rotating light beam.
    const beamAngle = Math.sin(state.elapsed * 0.7) * 0.55;
    ctx.fillStyle = "rgba(255,240,170,0.30)";
    ctx.beginPath();
    ctx.moveTo(tx, ty - th - 3 * s);
    ctx.lineTo(tx + Math.cos(beamAngle) * 190 * s, ty - th - 3 * s + Math.sin(beamAngle) * 60 * s - 14 * s);
    ctx.lineTo(tx + Math.cos(beamAngle) * 190 * s, ty - th - 3 * s + Math.sin(beamAngle) * 60 * s + 14 * s);
    ctx.closePath();
    ctx.fill();
  } else if (island.kind === "town" || island.kind === "harbor") {
    for (let i = 0; i < island.houses; i += 1) {
      const hx = base.x + (rand() * 2 - 1) * island.radius * s * 0.55;
      const hw = (7 + rand() * 7) * s, hh = (6 + rand() * 9) * s;
      ctx.fillStyle = ["#e8dcc8", "#d9c8ae", "#cdbfa8"][i % 3];
      ctx.fillRect(hx - hw / 2, base.y - hh, hw, hh);
      ctx.fillStyle = "#8a4a3a";
      ctx.beginPath();
      ctx.moveTo(hx - hw * 0.62, base.y - hh);
      ctx.lineTo(hx, base.y - hh - hw * 0.4);
      ctx.lineTo(hx + hw * 0.62, base.y - hh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(hx - hw * 0.2, base.y - hh * 0.62, Math.max(1.4, hw * 0.16), Math.max(1.4, hh * 0.2));
      ctx.fillRect(hx + hw * 0.08, base.y - hh * 0.4, Math.max(1.4, hw * 0.16), Math.max(1.4, hh * 0.2));
    }
    if (island.kind === "harbor") {
      ctx.fillStyle = "#6e4a2f";
      ctx.fillRect(base.x - island.radius * s * 0.7, base.y - 2 * s, island.radius * s * 1.4, 3 * s);
      ctx.fillStyle = "#e8dcc8";
      ctx.beginPath();
      ctx.moveTo(base.x + island.radius * s * 0.3, base.y - 3 * s);
      ctx.lineTo(base.x + island.radius * s * 0.3, base.y - 16 * s);
      ctx.lineTo(base.x + island.radius * s * 0.46, base.y - 3 * s);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Palm trees on every island.
  ctx.strokeStyle = "#3f7a4a";
  for (let i = 0; i < island.palms; i += 1) {
    const px = base.x + (rand() * 2 - 1) * island.radius * s * 0.7;
    const ph = (11 + rand() * 7) * s;
    ctx.lineWidth = Math.max(1, s * 1.2);
    ctx.beginPath();
    ctx.moveTo(px, base.y);
    ctx.quadraticCurveTo(px + 3 * s, base.y - ph * 0.6, px + 5 * s, base.y - ph);
    ctx.stroke();
    ctx.beginPath();
    for (let f = 0; f < 4; f += 1) {
      ctx.moveTo(px + 5 * s, base.y - ph);
      ctx.lineTo(px + 5 * s + Math.cos(f * 1.7) * 7 * s, base.y - ph - 3 * s + Math.abs(Math.sin(f * 1.7)) * 3 * s);
    }
    ctx.stroke();
  }
};

KL.drawRunwayOnIsland = function drawRunwayOnIsland(ctx, state) {
  const landing = state.landing;
  if (!landing || !landing.island) return;
  const near = KL.projectWorldPoint(state, landing.runwayX, 0, landing.runwayZ - 150);
  const far = KL.projectWorldPoint(state, landing.runwayX, 0, landing.runwayZ + 60);
  if (!near || !far) return;
  const nearW = 30 * near.scale, farW = 30 * far.scale;
  ctx.fillStyle = "#3a3f4a";
  ctx.beginPath();
  ctx.moveTo(near.x - nearW, near.y);
  ctx.lineTo(near.x + nearW, near.y);
  ctx.lineTo(far.x + farW, far.y);
  ctx.lineTo(far.x - farW, far.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.5, near.scale * 1.4);
  ctx.setLineDash([10 * near.scale * 0.4, 8 * near.scale * 0.4]);
  ctx.beginPath();
  ctx.moveTo(near.x, near.y);
  ctx.lineTo(far.x, far.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Threshold lights.
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const lx = near.x + (far.x - near.x) * t;
    const ly = near.y + (far.y - near.y) * t;
    const lw = nearW + (farW - nearW) * t;
    ctx.fillStyle = "#ffe27a";
    ctx.beginPath();
    ctx.arc(lx - lw, ly, Math.max(1.6, near.scale * 1.5), 0, 6.29);
    ctx.arc(lx + lw, ly, Math.max(1.6, near.scale * 1.5), 0, 6.29);
    ctx.fill();
  }
  if (near.dz < 1000) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.min(20, Math.max(11, Math.round(near.scale * 7))) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RUNWAY " + (state.route ? state.route.to : ""), near.x, near.y + Math.max(14, near.scale * 9));
    // PAPI glide-slope lights beside the threshold: white = on glide, red = low.
    const remaining = Math.max(0, landing.runwayZ - state.plane.z);
    const idealY = Math.max(3, remaining * 0.045);
    const dy = state.plane.y - idealY;
    const whiteCount = dy > 9 ? 4 : dy > 3 ? 3 : dy > -3 ? 2 : dy > -9 ? 1 : 0;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i < whiteCount ? "#ffffff" : "#ff4d4d";
      ctx.beginPath();
      ctx.arc(near.x - nearW - 10 - i * Math.max(7, near.scale * 5), near.y - 2, Math.max(2.2, near.scale * 2), 0, 6.29);
      ctx.fill();
    }
  }
};

KL.drawArchipelago = function drawArchipelago(ctx, state) {
  const sorted = state.islands.slice().sort(function (a, b) { return b.z - a.z; });
  for (const island of sorted) {
    const base = KL.projectWorldPoint(state, island.x, 0, island.z);
    if (!base || base.y < 150 || base.dz < 70) continue;
    const s = base.scale;
    const rw = island.radius * s;
    if (rw < 3) continue;
    // Beach ring, then a low green mound so features stand proud of it.
    ctx.fillStyle = "#e8c98f";
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, rw, rw * 0.20, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#4a8a4f";
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - island.height * s * 0.10, rw * 0.82, island.height * s * 0.16 + rw * 0.06, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#5da35f";
    ctx.beginPath();
    ctx.ellipse(base.x - rw * 0.18, base.y - island.height * s * 0.14, rw * 0.5, island.height * s * 0.11 + rw * 0.04, 0, 0, 6.29);
    ctx.fill();
    KL.drawIslandFeature(ctx, state, island, base);
  }
  KL.drawRunwayOnIsland(ctx, state);
  // Drop-zone targets on islands.
  for (const zone of state.dropZones) {
    const proj = KL.projectWorldPoint(state, zone.x, 4, zone.z);
    if (!proj || proj.x < -60 || proj.x > 1340) continue;
    const r = zone.radius * proj.scale;
    ctx.strokeStyle = zone.hit ? "#7af2a0" : "#ffe27a";
    ctx.lineWidth = Math.max(2, proj.scale * 2);
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y, r, r * 0.32, 0, 0, 6.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y, r * 0.45, r * 0.15, 0, 0, 6.29);
    ctx.stroke();
    if (proj.x > 90 && proj.x < 1190) {
      ctx.fillStyle = zone.hit ? "#7af2a0" : "#ffe27a";
      ctx.font = "bold " + Math.max(10, Math.round(proj.scale * 6)) + "px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(zone.hit ? "DROP ✓" : "DROP ZONE", proj.x, proj.y - r * 0.4);
    }
  }
};

KL.drawDeliveryRing = function drawDeliveryRing(ctx, state, ring) {
  const proj = KL.projectWorldPoint(state, ring.x, ring.y, ring.z);
  if (!proj) return;
  const r = ring.radius * proj.scale;
  if (r < 4) return;
  const pulse = 1 + Math.sin(ring.pulse) * 0.05;
  const glow = ctx.createRadialGradient(proj.x, proj.y, r * 0.5, proj.x, proj.y, r * 1.5);
  glow.addColorStop(0, "rgba(255,210,90,0.35)");
  glow.addColorStop(1, "rgba(255,210,90,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, r * 1.5, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = ring.delivered ? "#7af2a0" : "#ffd94d";
  ctx.lineWidth = Math.max(3, r * 0.14);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, r * pulse, 0, 6.29);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, r * pulse * 0.86, 0, 6.29);
  ctx.stroke();
  // Sparkles around the ring.
  ctx.fillStyle = "#fff3b0";
  for (let i = 0; i < 6; i += 1) {
    const a = ring.pulse * 0.8 + i * 1.05;
    ctx.fillRect(proj.x + Math.cos(a) * r * 1.12 - 2, proj.y + Math.sin(a) * r * 1.12 - 2, 4, 4);
  }
  // Package icon at ring center.
  ctx.font = Math.max(12, Math.round(r * 0.5)) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("📦", proj.x, proj.y + r * 0.18);
};

KL.drawStormCell = function drawStormCell(ctx, state, storm) {
  const proj = KL.projectWorldPoint(state, storm.x, storm.y, storm.z);
  if (!proj) return;
  const r = storm.radius * proj.scale;
  if (r < 8) return;
  const rand = KL.makeSeededRandom(storm.seed);
  ctx.fillStyle = "rgba(52,44,78,0.92)";
  for (let i = 0; i < 7; i += 1) {
    const ox = (rand() * 2 - 1) * r * 0.7;
    const oy = (rand() * 2 - 1) * r * 0.22;
    ctx.beginPath();
    ctx.ellipse(proj.x + ox, proj.y + oy, r * (0.32 + rand() * 0.2), r * 0.20, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(90,78,120,0.85)";
  ctx.beginPath();
  ctx.ellipse(proj.x, proj.y - r * 0.12, r * 0.55, r * 0.16, 0, 0, 6.29);
  ctx.fill();
  // Rain streaks under the cell.
  ctx.strokeStyle = "rgba(170,200,255,0.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const rx = proj.x + (rand() * 2 - 1) * r * 0.8;
    const ry = proj.y + r * 0.15 + ((state.elapsed * 240 + i * 37) % Math.max(20, r * 0.7));
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 11);
  }
  ctx.stroke();
  // Lightning bolt while the timer is in its flash window.
  if (storm.lightningTimer > 0 && storm.lightningTimer < 0.16) {
    ctx.strokeStyle = "#fff7ae";
    ctx.lineWidth = Math.max(2, proj.scale * 2.4);
    ctx.beginPath();
    let lx = proj.x + (rand() * 2 - 1) * r * 0.3;
    let ly = proj.y + r * 0.1;
    ctx.moveTo(lx, ly);
    for (let seg = 0; seg < 4; seg += 1) {
      lx += (rand() * 2 - 1) * r * 0.16;
      ly += r * 0.18;
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    if (proj.dz < 500) KL.audioThunderRumble(state);
  }
  ctx.fillStyle = "#cfc4ff";
  ctx.font = "bold " + Math.min(18, Math.max(11, Math.round(proj.scale * 6.5))) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("⛈ BADAI", proj.x, proj.y + r * 0.46);
};

KL.drawBirdsAndBalloon = function drawBirdsAndBalloon(ctx, state) {
  for (const flock of state.birdFlocks) {
    if (flock.hit) continue;
    const proj = KL.projectWorldPoint(state, flock.x, flock.y, flock.z);
    if (!proj) continue;
    const s = proj.scale;
    ctx.strokeStyle = "#2b2b3a";
    ctx.lineWidth = Math.max(1.6, s * 1.6);
    for (let i = 0; i < 5; i += 1) {
      const bx = proj.x + (i - 2) * 13 * s;
      const by = proj.y + Math.abs(i - 2) * 4 * s + Math.sin(flock.phase + i) * 2 * s;
      const flap = Math.sin(flock.phase * 2 + i * 1.3) * 4 * s;
      ctx.beginPath();
      ctx.moveTo(bx - 7 * s, by - flap);
      ctx.quadraticCurveTo(bx, by + 2 * s, bx + 7 * s, by - flap);
      ctx.stroke();
    }
  }
  const balloon = state.balloon;
  if (balloon && !balloon.hit) {
    const proj = KL.projectWorldPoint(state, balloon.x, balloon.y + Math.sin(balloon.bob) * 3, balloon.z);
    if (proj) {
      const s = proj.scale;
      const r = 15 * s;
      const stripes = ["#d94f3d", "#f2ede4", "#ffb347", "#f2ede4"];
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = stripes[i];
        ctx.beginPath();
        ctx.ellipse(proj.x, proj.y, r * (1 - i * 0.18), r * 1.12, 0, Math.PI * (0.5 + i * 0.25), Math.PI * (0.75 + i * 0.25));
        ctx.fill();
      }
      ctx.fillStyle = "#d94f3d";
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, r, 0, 6.29);
      ctx.globalAlpha = 0.25;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#5a4632";
      ctx.lineWidth = Math.max(1, s);
      ctx.beginPath();
      ctx.moveTo(proj.x - r * 0.4, proj.y + r * 0.8);
      ctx.lineTo(proj.x - r * 0.3, proj.y + r * 1.35);
      ctx.moveTo(proj.x + r * 0.4, proj.y + r * 0.8);
      ctx.lineTo(proj.x + r * 0.3, proj.y + r * 1.35);
      ctx.stroke();
      ctx.fillStyle = "#8a5a33";
      ctx.fillRect(proj.x - r * 0.34, proj.y + r * 1.35, r * 0.68, r * 0.5);
    }
  }
};

KL.drawDroppedPackages = function drawDroppedPackages(ctx, state) {
  for (const pack of state.droppedPackages) {
    const proj = KL.projectWorldPoint(state, pack.x, pack.y, pack.z);
    if (!proj) continue;
    const s = proj.scale;
    if (!pack.landed) {
      ctx.fillStyle = "#ff8f5e";
      ctx.beginPath();
      ctx.arc(proj.x, proj.y - 8 * s, 9 * s, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, s * 0.8);
      ctx.beginPath();
      ctx.moveTo(proj.x - 9 * s, proj.y - 8 * s);
      ctx.lineTo(proj.x, proj.y);
      ctx.moveTo(proj.x + 9 * s, proj.y - 8 * s);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
    }
    ctx.fillStyle = "#b07a45";
    ctx.fillRect(proj.x - 4.5 * s, proj.y, 9 * s, 7 * s);
    ctx.strokeStyle = "#7a4f27";
    ctx.strokeRect(proj.x - 4.5 * s, proj.y, 9 * s, 7 * s);
  }
};

KL.drawParticles = function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const proj = KL.projectWorldPoint(state, particle.x, particle.y, particle.z);
    if (!proj) continue;
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    const size = Math.max(2, proj.scale * 2.4);
    ctx.fillRect(proj.x - size / 2, proj.y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
};

// The hero of every frame: a big cream-and-teal cargo plane seen from
// behind-above, banking and pitching with the flight model, propeller
// blurred, package slung under the belly, nav lights blinking.
KL.drawCargoPlane = function drawCargoPlane(ctx, state) {
  const p = state.plane;
  const cx = 640 + p.bank * 26;
  const cy = 272 - p.pitch * 16;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.42);
  const wingSpan = 360;
  const squash = 1 - Math.abs(p.pitch) * 0.12;
  // Wings with teal tops and orange tips.
  ctx.fillStyle = "#2e8b8b";
  ctx.beginPath();
  ctx.moveTo(-wingSpan / 2, 6);
  ctx.lineTo(-30, -14 * squash);
  ctx.lineTo(30, -14 * squash);
  ctx.lineTo(wingSpan / 2, 6);
  ctx.lineTo(wingSpan / 2 - 16, 20);
  ctx.lineTo(-wingSpan / 2 + 16, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff8f3c";
  ctx.fillRect(-wingSpan / 2, 4, 26, 15);
  ctx.fillRect(wingSpan / 2 - 26, 4, 26, 15);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(-wingSpan / 2 + 30, 0, wingSpan - 60, 5);
  // Fuselage from tail (near) to nose (far).
  const body = ctx.createLinearGradient(0, -70, 0, 44);
  body.addColorStop(0, "#f7f0dd");
  body.addColorStop(1, "#d9c9a8");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -78 * squash);
  ctx.quadraticCurveTo(26, -46 * squash, 24, 6);
  ctx.quadraticCurveTo(22, 34, 12, 44);
  ctx.lineTo(-12, 44);
  ctx.quadraticCurveTo(-22, 34, -24, 6);
  ctx.quadraticCurveTo(-26, -46 * squash, 0, -78 * squash);
  ctx.fill();
  ctx.strokeStyle = "#8a7a5a";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cockpit glass.
  ctx.fillStyle = "#7ad4e8";
  ctx.beginPath();
  ctx.ellipse(0, -46 * squash, 13, 10 * squash, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.ellipse(-4, -49 * squash, 5, 3.4 * squash, -0.4, 0, 6.29);
  ctx.fill();
  // Propeller blur disc at the nose.
  ctx.save();
  ctx.translate(0, -80 * squash);
  ctx.fillStyle = "rgba(60,60,80,0.30)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 9, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "rgba(40,40,60,0.55)";
  ctx.lineWidth = 3;
  const pa = p.propellerAngle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * -42, Math.sin(pa) * 4);
  ctx.lineTo(Math.cos(pa) * 42, Math.sin(pa) * -4);
  ctx.stroke();
  ctx.fillStyle = "#3a3f4a";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, 6.29);
  ctx.fill();
  ctx.restore();
  // Tail fin and stabilizers, red.
  ctx.fillStyle = "#d94f3d";
  ctx.beginPath();
  ctx.moveTo(-4, 26);
  ctx.lineTo(0, 2);
  ctx.lineTo(5, 26);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-58, 40);
  ctx.lineTo(58, 40);
  ctx.lineTo(48, 50);
  ctx.lineTo(-48, 50);
  ctx.closePath();
  ctx.fill();
  // Landing gear drops on final approach.
  if (state.landing && state.landing.ready) {
    ctx.strokeStyle = "#3a3f4a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-13, 36);
    ctx.lineTo(-17, 56);
    ctx.moveTo(13, 36);
    ctx.lineTo(17, 56);
    ctx.stroke();
    ctx.fillStyle = "#22242c";
    ctx.beginPath();
    ctx.arc(-18, 60, 6, 0, 6.29);
    ctx.arc(18, 60, 6, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#c9ccd4";
    ctx.beginPath();
    ctx.arc(-18, 60, 2.4, 0, 6.29);
    ctx.arc(18, 60, 2.4, 0, 6.29);
    ctx.fill();
  }
  // Slung delivery package under the belly.
  if (p.hasPackage) {
    ctx.strokeStyle = "#5a4632";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 30);
    ctx.lineTo(-16, 46);
    ctx.moveTo(14, 30);
    ctx.lineTo(16, 46);
    ctx.stroke();
    ctx.fillStyle = "#b07a45";
    ctx.fillRect(-24, 46, 48, 30);
    ctx.strokeStyle = "#7a4f27";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-24, 46, 48, 30);
    ctx.beginPath();
    ctx.moveTo(-24, 61);
    ctx.lineTo(24, 61);
    ctx.moveTo(0, 46);
    ctx.lineTo(0, 76);
    ctx.stroke();
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(-9, 52, 18, 10);
    ctx.fillStyle = "#7a4f27";
    ctx.font = "bold 8px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("POS", 0, 60);
  }
  // Blinking nav lights: red left, green right, white strobe.
  const blink = Math.sin(state.elapsed * 6) > 0;
  ctx.fillStyle = blink ? "#ff4d4d" : "#7a2020";
  ctx.beginPath(); ctx.arc(-wingSpan / 2 + 4, 10, 4.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = blink ? "#4dff7a" : "#1f6e35";
  ctx.beginPath(); ctx.arc(wingSpan / 2 - 4, 10, 4.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = Math.sin(state.elapsed * 6 + 1.5) > 0.6 ? "#ffffff" : "rgba(255,255,255,0.25)";
  ctx.beginPath(); ctx.arc(0, 46, 3.4, 0, 6.29); ctx.fill();
  // Exhaust shimmer.
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.ellipse(10, 46 + Math.sin(state.elapsed * 20) * 1.5, 7, 3, 0.3, 0, 6.29);
  ctx.fill();
  ctx.restore();
  // Speed streaks at the frame edges when fast.
  if (p.speed > 150) {
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2;
    const rand = KL.makeSeededRandom(Math.floor(state.elapsed * 12));
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const y = 60 + rand() * 340;
      const x = rand() > 0.5 ? rand() * 180 : 1100 + rand() * 180;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (x < 640 ? -46 : 46), y + 4);
    }
    ctx.stroke();
  }
};

KL.drawFloatersAndBanner = function drawFloatersAndBanner(ctx, state) {
  ctx.textAlign = "center";
  state.floaters.forEach(function (floater, i) {
    ctx.globalAlpha = Math.min(1, floater.timer);
    ctx.fillStyle = floater.color;
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText(floater.text, 640, 104 + i * 28 - (2.4 - floater.timer) * 8);
  });
  ctx.globalAlpha = 1;
  if (state.banner && state.banner.timer > 0) {
    KL.drawHudPanel(ctx, 340, 60, 600, 40);
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "bold 19px system-ui, sans-serif";
    ctx.fillText(state.banner.text, 640, 86);
  }
};

KL.drawTouchControls = function drawTouchControls(ctx, state) {
  if (!state.touchSeen) return;
  ctx.fillStyle = "rgba(10,14,28,0.55)";
  ctx.strokeStyle = "rgba(255,196,86,0.6)";
  ctx.lineWidth = 1.5;
  const buttons = [
    { x: 1046, y: 392, w: 64, h: 64, label: "▲ GAS" },
    { x: 1122, y: 392, w: 64, h: 64, label: "▼ REM" },
    { x: 1198, y: 392, w: 64, h: 64, label: "📦 DROP" },
  ];
  ctx.textAlign = "center";
  for (const b of buttons) {
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 38);
    ctx.fillStyle = "rgba(10,14,28,0.55)";
  }
};

KL.drawFlightScene = function drawFlightScene(ctx, state) {
  KL.drawGoldenHourSky(ctx, state);
  KL.drawSeaAndSparkle(ctx, state);
  KL.drawCloudField(ctx, state);
  KL.drawArchipelago(ctx, state);
  for (const storm of state.storms) KL.drawStormCell(ctx, state, storm);
  const ringsFarFirst = state.rings.slice().sort(function (a, b) { return b.z - a.z; });
  for (const ring of ringsFarFirst) KL.drawDeliveryRing(ctx, state, ring);
  KL.drawBirdsAndBalloon(ctx, state);
  KL.drawDroppedPackages(ctx, state);
  KL.drawParticles(ctx, state);
  KL.drawCargoPlane(ctx, state);
  KL.drawFlightHud(ctx, state);
  KL.drawFloatersAndBanner(ctx, state);
  KL.drawTouchControls(ctx, state);
  if (state.insideStorm) {
    ctx.fillStyle = "rgba(40,34,70,0.22)";
    ctx.fillRect(0, 0, 1280, 480);
  }
};
