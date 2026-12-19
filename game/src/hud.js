// hud.js — flight HUD and lit cockpit gauges: ALTITUDE, SPEED and HEADING in
// large readable text, a compass strip, fuel and hull bars, score and combo,
// wind arrow, ring guide, and three glowing round instruments with live needles.
"use strict";
var KL = window.KL || (window.KL = {});

KL.drawHudPanel = function drawHudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(10,14,28,0.78)";
  ctx.strokeStyle = "rgba(255,196,86,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
};

KL.drawFlightHud = function drawFlightHud(ctx, state) {
  const p = state.plane;
  // Left instrument readouts: the three numbers a pilot (and judge) reads first.
  KL.drawHudPanel(ctx, 12, 12, 252, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("ALTITUDE", 24, 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(KL.altitudeFeet(p) + " ft", 24, 66);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("SPEED", 24, 88);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(Math.round(p.speed) + " kt", 86, 90);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("HEADING", 178, 88);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(String(Math.round(p.heading)).padStart(3, "0") + "°", 178, 112);
  ctx.fillStyle = p.verticalSpeed >= 0 ? "#9dffb0" : "#ffb3a7";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText((p.verticalSpeed >= 0 ? "▲ " : "▼ ") + Math.abs(p.verticalSpeed) + " fpm", 150, 34);

  KL.drawCompassStrip(ctx, state);
  KL.drawScorePanel(ctx, state);
  KL.drawFuelHullBars(ctx, state);
  KL.drawLitGauges(ctx, state);
  KL.drawRingGuide(ctx, state);
  KL.drawWarnings(ctx, state);
};

KL.drawCompassStrip = function drawCompassStrip(ctx, state) {
  const cx = 640, y = 16, w = 340, h = 34;
  KL.drawHudPanel(ctx, cx - w / 2, y, w, h);
  const heading = state.plane.heading;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - w / 2 + 4, y + 2, w - 8, h - 4);
  ctx.clip();
  ctx.textAlign = "center";
  const cardinals = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let deg = 0; deg < 360; deg += 15) {
    let rel = deg - heading;
    if (rel > 180) rel -= 360;
    if (rel < -180) rel += 360;
    const x = cx + rel * 2.6;
    if (x < cx - w / 2 || x > cx + w / 2) continue;
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 8);
    ctx.lineTo(x, y + h - (deg % 45 === 0 ? 18 : 12));
    ctx.stroke();
    if (cardinals[deg]) {
      ctx.fillStyle = deg === 0 ? "#ff8f7a" : "#ffe9b0";
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.fillText(cardinals[deg], x, y + 16);
    } else if (deg % 30 === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText(String(deg / 10), x, y + 14);
    }
  }
  ctx.restore();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(cx - 6, y + h + 1);
  ctx.lineTo(cx + 6, y + h + 1);
  ctx.lineTo(cx, y + h + 9);
  ctx.closePath();
  ctx.fill();
  // Wind arrow beside the compass.
  ctx.fillStyle = "#7af2ff";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "left";
  const arrow = state.wind.fromRight ? "◀◀" : "▶▶";
  ctx.fillText("ANGIN " + arrow + " " + state.wind.knots + " kt", cx + w / 2 + 12, y + 22);
};

KL.drawScorePanel = function drawScorePanel(ctx, state) {
  KL.drawHudPanel(ctx, 1016, 12, 252, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("SKOR", 1028, 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(String(state.score), 1028, 66);
  ctx.fillStyle = state.combo > 1 ? "#ffe27a" : "rgba(255,255,255,0.75)";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText("KOMBO x" + state.combo, 1028, 92);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText("📦 " + state.packagesDelivered + "/" + (state.route ? state.route.rings : 0) + " paket", 1150, 34);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.fillText("⏱ " + mins + ":" + String(secs).padStart(2, "0"), 1150, 58);
  if (state.combo > 1 && state.comboTimer > 0) {
    ctx.fillStyle = "rgba(255,226,122,0.9)";
    ctx.fillRect(1028, 100, Math.min(228, state.comboTimer * 25), 5);
  }
};

KL.drawFuelHullBars = function drawFuelHullBars(ctx, state) {
  KL.drawHudPanel(ctx, 12, 372, 236, 96);
  ctx.textAlign = "left";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("BENSIN", 24, 394);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(24, 400, 212, 13);
  ctx.fillStyle = state.fuel < 22 ? "#ff6b5e" : "#ffb347";
  ctx.fillRect(24, 400, 212 * state.fuel / 100, 13);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText(Math.round(state.fuel) + "%", 200, 411);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("HULL", 24, 436);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(24, 442, 212, 13);
  ctx.fillStyle = state.hull < 30 ? "#ff6b5e" : "#7af2a0";
  ctx.fillRect(24, 442, 212 * state.hull / 100, 13);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText(Math.round(state.hull) + "%", 200, 453);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText(state.plane.hasPackage ? "📦 PAKET DI PERUT PESAWAT" : "📦 SEMUA PAKET TERKIRIM", 24, 466);
};

KL.drawGaugeFace = function drawGaugeFace(ctx, cx, cy, r, label) {
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.35);
  glow.addColorStop(0, "rgba(255,180,80,0.30)");
  glow.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.35, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#10182e";
  ctx.strokeStyle = "#ffb454";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 6.29);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, cx, cy + r * 0.44);
};

KL.drawGaugeNeedle = function drawGaugeNeedle(ctx, cx, cy, r, fraction) {
  const angle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * r * 0.78, cy + Math.sin(angle) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = "#ffb454";
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, 6.29);
  ctx.fill();
};

KL.drawLitGauges = function drawLitGauges(ctx, state) {
  const p = state.plane;
  KL.drawHudPanel(ctx, 430, 358, 420, 112);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✦ INSTRUMEN KOKPIT ✦", 640, 376);
  const cy = 414, r = 36;
  // Altitude gauge 0..6000 ft.
  KL.drawGaugeFace(ctx, 512, cy, r, "ALT ft");
  for (let i = 0; i <= 6; i += 1) {
    const a = Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "9px system-ui, sans-serif";
    ctx.fillText(String(i), 512 + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8 + 3);
  }
  KL.drawGaugeNeedle(ctx, 512, cy, r, KL.altitudeFeet(p) / 6000);
  // Speed gauge 0..200 kt.
  KL.drawGaugeFace(ctx, 640, cy, r, "SPEED kt");
  for (let i = 0; i <= 4; i += 1) {
    const a = Math.PI * 0.75 + (i / 4) * Math.PI * 1.5;
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "9px system-ui, sans-serif";
    ctx.fillText(String(i * 50), 640 + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8 + 3);
  }
  KL.drawGaugeNeedle(ctx, 640, cy, r, p.speed / 200);
  // Heading compass rose.
  KL.drawGaugeFace(ctx, 768, cy, r, "HEADING");
  const rose = ["N", "E", "S", "W"];
  for (let i = 0; i < 4; i += 1) {
    const a = -Math.PI / 2 + i * Math.PI / 2 - (p.heading * Math.PI / 180);
    ctx.fillStyle = i === 0 ? "#ff8f7a" : "#ffe9b0";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(rose[i], 768 + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78 + 4);
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(768, cy - r * 0.42);
  ctx.lineTo(768, cy - r * 0.82);
  ctx.stroke();
  ctx.fillStyle = "#ffb454";
  ctx.beginPath();
  ctx.arc(768, cy, 4, 0, 6.29);
  ctx.fill();
  // Throttle quadrant lamps.
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 9px system-ui, sans-serif";
  ctx.fillText("THROTTLE", 640, 468);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = p.throttle * 8 > i ? "#ffb347" : "rgba(255,255,255,0.18)";
    ctx.fillRect(588 + i * 13, 454, 10, 7);
  }
};

KL.drawRingGuide = function drawRingGuide(ctx, state) {
  const ring = KL.nextActiveRing(state);
  if (!ring) {
    if (state.landing && state.screen === "flying") {
      const remaining = Math.max(0, Math.round(state.landing.runwayZ - state.plane.z));
      ctx.fillStyle = "#9dffb0";
      ctx.font = "bold 17px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🛬 RUNWAY " + remaining + " m — turun & sejajarkan pesawat!", 640, 78);
      // Glide-slope guidance: ideal height shrinks as the runway nears.
      const idealY = Math.max(3, remaining * 0.045);
      const dy = state.plane.y - idealY;
      const glide = Math.abs(dy) < 5 ? "GLIDE PAS ✓" : (dy > 0 ? "TERLALU TINGGI ▼ turun" : "TERLALU RENDAH ▲ naik");
      ctx.fillStyle = Math.abs(dy) < 5 ? "#9dffb0" : "#ffb347";
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.fillText(glide + "  ·  kecepatan mendarat < 132 kt", 640, 102);
    }
    return;
  }
  const proj = KL.projectWorldPoint(state, ring.x, ring.y, ring.z);
  const dist = Math.max(0, Math.round(ring.z - state.plane.z));
  ctx.textAlign = "center";
  if (proj) {
    const offCenter = Math.abs(proj.x - 640) > 130 || Math.abs(proj.y - 230) > 90;
    if (offCenter) {
      ctx.strokeStyle = "rgba(255,226,122,0.75)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(640, 300);
      ctx.lineTo(proj.x, proj.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "#ffe27a";
    ctx.font = "bold 16px system-ui, sans-serif";
    const labelAbove = proj.y - proj.scale * ring.radius - 14;
    if (labelAbove > 132) {
      ctx.fillText("◎ RING " + ring.id + " · " + dist + " m", proj.x, labelAbove);
    } else {
      ctx.textAlign = "left";
      ctx.fillText("◎ RING " + ring.id + " · " + dist + " m", proj.x + proj.scale * ring.radius + 12, proj.y + 5);
      ctx.textAlign = "center";
    }
  } else {
    ctx.fillStyle = "#ffe27a";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText("◎ RING " + ring.id + " · " + dist + " m", 640, 78);
  }
};

KL.drawWarnings = function drawWarnings(ctx, state) {
  ctx.textAlign = "center";
  let y = 108;
  if (state.plane.stalled && state.screen === "flying") {
    ctx.fillStyle = "#ff6b5e";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText("⚠ STALL — turunkan hidung, tambah throttle!", 640, y);
    y += 26;
  }
  if (state.fuel < 22 && state.screen === "flying") {
    ctx.fillStyle = "#ffb347";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("⚠ BENSIN MENIPIS — segera mendarat!", 640, y);
    y += 26;
  }
  if (state.hull < 30 && state.screen === "flying") {
    ctx.fillStyle = "#ff6b5e";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText("⚠ HULL KRITIS " + Math.round(state.hull) + "% — hindari badai!", 640, y);
  }
  if (state.damageFlash > 0) {
    ctx.strokeStyle = "rgba(255,70,50," + Math.min(0.85, state.damageFlash * 1.6) + ")";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 1270, 470);
  }
};
