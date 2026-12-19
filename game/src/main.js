// main.js — Kurir Langit game loop, input (keyboard, mouse, touch), and the
// title, route-map, route-complete and game-over screens.
"use strict";
var KL = window.KL || (window.KL = {});

KL.createGameState = function createGameState() {
  return {
    screen: "title",
    progress: KL.loadCampaignProgress(),
    selectedRoute: 0,
    plane: KL.createPlaneState(),
    route: null,
    islands: [], clouds: [], sparkles: [], rings: [], dropZones: [],
    storms: [], birdFlocks: [], balloon: null,
    droppedPackages: [], particles: [], floaters: [],
    fuel: 100, hull: 100, score: 0, combo: 1, comboTimer: 0,
    packagesDelivered: 0, elapsed: 0, stormDamageClock: 0,
    damageFlash: 0, insideStorm: false,
    cameraYaw: 0, cameraPitch: 0,
    wind: { push: 0, knots: 0, fromRight: false },
    landing: null, banner: null, lastResult: null, crashCause: "",
    touchSeen: false,
  };
};

KL.pushFloater = function pushFloater(state, text, color) {
  state.floaters.push({ text: text, color: color, timer: 2.4 });
  if (state.floaters.length > 3) state.floaters.shift();
};

KL.input = {
  climb: false, descend: false, left: false, right: false,
  throttleUp: false, throttleDown: false,
  mousePitch: 0, mouseBank: 0,
};

KL.bindKeyboardInput = function bindKeyboardInput(state) {
  window.addEventListener("keydown", function (ev) {
    KL.startAudioOnFirstInput();
    const key = ev.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) ev.preventDefault();
    if (state.screen === "title") {
      if (key === "Enter" || key === " ") { state.screen = "map"; KL.audioUiClick(state); }
      return;
    }
    if (state.screen === "map") {
      if (key === "ArrowRight" || key === "d" || key === "D") state.selectedRoute = Math.min(5, state.selectedRoute + 1);
      if (key === "ArrowLeft" || key === "a" || key === "A") state.selectedRoute = Math.max(0, state.selectedRoute - 1);
      if (key === "Enter" || key === " ") {
        if (state.selectedRoute < state.progress.unlocked) {
          KL.startRoute(state, state.selectedRoute);
          KL.audioUiClick(state);
        }
      }
      return;
    }
    if (state.screen === "routeComplete" || state.screen === "gameOver") {
      if (key === "Enter" || key === " ") { state.screen = "map"; KL.audioUiClick(state); }
      if (key === "r" || key === "R") KL.startRoute(state, state.route.index);
      return;
    }
    if (key === "p" || key === "P" || key === "Escape") {
      state.screen = state.screen === "paused" ? "flying" : "paused";
      return;
    }
    if (state.screen !== "flying") return;
    if (key === "r" || key === "R") { KL.startRoute(state, state.route.index); return; }
    if (key === " " || key === "x" || key === "X") { KL.dropParachutePackage(state); return; }
    if (key === "ArrowUp" || key === "w" || key === "W") KL.input.climb = true;
    if (key === "ArrowDown" || key === "s" || key === "S") KL.input.descend = true;
    if (key === "ArrowLeft" || key === "a" || key === "A") KL.input.left = true;
    if (key === "ArrowRight" || key === "d" || key === "D") KL.input.right = true;
    if (key === "Shift") KL.input.throttleUp = true;
    if (key === "Control") KL.input.throttleDown = true;
  });
  window.addEventListener("keyup", function (ev) {
    const key = ev.key;
    if (key === "ArrowUp" || key === "w" || key === "W") KL.input.climb = false;
    if (key === "ArrowDown" || key === "s" || key === "S") KL.input.descend = false;
    if (key === "ArrowLeft" || key === "a" || key === "A") KL.input.left = false;
    if (key === "ArrowRight" || key === "d" || key === "D") KL.input.right = false;
    if (key === "Shift") KL.input.throttleUp = false;
    if (key === "Control") KL.input.throttleDown = false;
  });
};

KL.bindPointerInput = function bindPointerInput(canvas, state) {
  let dragStart = null;
  canvas.addEventListener("pointerdown", function (ev) {
    KL.startAudioOnFirstInput();
    if (ev.pointerType === "touch") state.touchSeen = true;
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * 1280 / rect.width;
    const y = (ev.clientY - rect.top) * 480 / rect.height;
    if (state.screen === "title") { state.screen = "map"; KL.audioUiClick(state); return; }
    if (state.screen === "map") {
      const picked = KL.routeIndexAtMapPoint(x, y);
      if (picked >= 0) {
        state.selectedRoute = picked;
        if (picked < state.progress.unlocked) KL.startRoute(state, picked);
      }
      return;
    }
    if (state.screen === "routeComplete" || state.screen === "gameOver") { state.screen = "map"; return; }
    if (state.screen === "flying") {
      if (state.touchSeen && x > 1046 && y > 392) {
        if (x < 1110) KL.input.throttleUp = true;
        else if (x < 1186) KL.input.throttleDown = true;
        else KL.dropParachutePackage(state);
        return;
      }
      dragStart = { x: x, y: y };
    }
  });
  canvas.addEventListener("pointermove", function (ev) {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * 1280 / rect.width;
    const y = (ev.clientY - rect.top) * 480 / rect.height;
    if (dragStart && state.screen === "flying") {
      KL.input.mouseBank = Math.max(-1, Math.min(1, (x - dragStart.x) / 120));
      KL.input.mousePitch = Math.max(-1, Math.min(1, (dragStart.y - y) / 120));
    } else if (ev.pointerType === "mouse" && state.screen === "flying") {
      KL.input.mouseBank = Math.max(-0.5, Math.min(0.5, (x - 640) / 900));
      KL.input.mousePitch = Math.max(-0.5, Math.min(0.5, (240 - y) / 700));
    }
  });
  function endDrag() {
    dragStart = null;
    KL.input.mouseBank = 0;
    KL.input.mousePitch = 0;
    KL.input.throttleUp = false;
    KL.input.throttleDown = false;
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("click", function () {
    if (state.screen === "flying") KL.dropParachutePackage(state);
  });
};

KL.routeIndexAtMapPoint = function routeIndexAtMapPoint(x, y) {
  const spots = KL.routeMapIslandSpots();
  for (let i = 0; i < spots.length; i += 1) {
    const dx = x - spots[i].x, dy = y - spots[i].y;
    if (dx * dx + dy * dy < 70 * 70) return i;
  }
  return -1;
};

KL.routeMapIslandSpots = function routeMapIslandSpots() {
  return [
    { x: 150, y: 296 }, { x: 330, y: 176 }, { x: 510, y: 286 },
    { x: 690, y: 160 }, { x: 870, y: 282 }, { x: 1070, y: 172 },
  ];
};

KL.updateGame = function updateGame(state, dt) {
  if (state.screen !== "flying") return;
  state.elapsed += dt;
  KL.updateWindGusts(state, dt);
  KL.updateFlightModel(state, dt, KL.input);
  if (state.screen !== "flying") return;
  KL.updateDeliveryRings(state, dt);
  KL.updateDroppedPackages(state, dt);
  KL.updateHazards(state, dt);
  KL.updateLandingApproach(state, dt);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.z += particle.vz * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter(function (p) { return p.life > 0; });
  for (const floater of state.floaters) floater.timer -= dt;
  state.floaters = state.floaters.filter(function (f) { return f.timer > 0; });
  if (state.banner && state.banner.timer > 0) state.banner.timer -= dt;
  KL.updateEngineHum(state);
};

KL.drawTitleScreen = function drawTitleScreen(ctx, state) {
  KL.drawGoldenHourSky(ctx, state);
  KL.drawSeaAndSparkle(ctx, state);
  const preview = KL.makeSeededRandom(11);
  ctx.fillStyle = "#4a8a4f";
  for (let i = 0; i < 5; i += 1) {
    const ix = 120 + i * 260 + preview() * 60;
    ctx.beginPath();
    ctx.ellipse(ix, 330 + (i % 2) * 40, 110, 26, 0, 0, 6.29);
    ctx.fill();
  }
  KL.drawCargoPlane(ctx, state);
  KL.drawHudPanel(ctx, 240, 36, 800, 150);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.fillText("KURIR LANGIT", 640, 100);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText("Paket Terakhir — antar paket antar pulau saat senja", 640, 136);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Terbang menembus ring emas, jatuhkan paket ke drop zone, hindari badai, mendarat di runway tujuan.", 640, 164);
  KL.drawHudPanel(ctx, 300, 356, 680, 104);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText("⬆⬇⬅➡ / WASD terbang · Shift/Ctrl throttle · Space jatuhkan paket · P jeda · R ulang", 640, 388);
  ctx.fillText("Sentuh & seret untuk terbang di layar sentuh · Klik / Enter untuk memilih rute", 640, 416);
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText("▶ KLIK ATAU TEKAN ENTER UNTUK TERBANG ◀", 640, 446);
};

KL.drawRouteMapScreen = function drawRouteMapScreen(ctx, state) {
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, "#2e4a6e");
  bg.addColorStop(1, "#16324f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 480);
  ctx.fillStyle = "rgba(255,230,170,0.16)";
  const rand = KL.makeSeededRandom(99);
  for (let i = 0; i < 60; i += 1) ctx.fillRect(rand() * 1280, rand() * 480, 14, 2);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText("🗺 PETA RUTE KEPULAUAN — 6 RUTE PENGANTARAN", 640, 52);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px system-ui, sans-serif";
  const totalStars = state.progress.stars.reduce(function (a, b) { return a + b; }, 0);
  ctx.fillText("Total skor kampanye: " + state.progress.totalScore + "   ·   Bintang terkumpul: " + totalStars + "/18   ·   Klik pulau / Enter untuk terbang", 640, 80);
  const spots = KL.routeMapIslandSpots();
  // Dashed route lines between islands.
  ctx.strokeStyle = "rgba(255,226,122,0.8)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  spots.forEach(function (spot, i) {
    if (i === 0) ctx.moveTo(spot.x, spot.y);
    else ctx.lineTo(spot.x, spot.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const icons = ["🌋", "🗼", "🏘", "🌴", "⚓", "🌅"];
  spots.forEach(function (spot, i) {
    const route = KL.ROUTES[i];
    const locked = i >= state.progress.unlocked;
    const selected = i === state.selectedRoute;
    ctx.fillStyle = "#e8c98f";
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y + 16, 74, 18, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = locked ? "#5a6a72" : "#4a8a4f";
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y + 6, 62, 20, 0, 0, 6.29);
    ctx.fill();
    ctx.font = "30px system-ui, sans-serif";
    ctx.fillText(locked ? "🔒" : icons[i], spot.x, spot.y + 8);
    if (selected) {
      ctx.strokeStyle = "#ffe27a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y + 10, 84, 30, 0, 0, 6.29);
      ctx.stroke();
      ctx.font = "26px system-ui, sans-serif";
      ctx.fillText("✈", spot.x + 58, spot.y - 26);
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.fillText(route.name.split("·")[1].trim(), spot.x, spot.y + 52);
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText(route.from + " → " + route.to, spot.x, spot.y + 70);
    // Stars.
    for (let sIdx = 0; sIdx < 3; sIdx += 1) {
      ctx.fillStyle = state.progress.stars[i] > sIdx ? "#ffe27a" : "rgba(255,255,255,0.3)";
      ctx.font = "18px system-ui, sans-serif";
      ctx.fillText("★", spot.x - 22 + sIdx * 22, spot.y + 94);
    }
  });
  const sel = KL.ROUTES[state.selectedRoute];
  KL.drawHudPanel(ctx, 240, 404, 800, 62);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(sel.name + " · " + sel.rings + " ring · " + sel.storms + " sel badai · angin " + sel.wind + " · target " + sel.parSeconds + " dtk", 640, 430);
  ctx.fillStyle = state.selectedRoute < state.progress.unlocked ? "#9dffb0" : "#ffb3a7";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText(state.selectedRoute < state.progress.unlocked ? "▶ TEKAN ENTER / KLIK UNTUK TERBANG" : "🔒 Selesaikan rute sebelumnya untuk membuka rute ini", 640, 454);
};

KL.drawStarsRow = function drawStarsRow(ctx, cx, y, stars, size) {
  ctx.textAlign = "center";
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = stars > i ? "#ffe27a" : "rgba(255,255,255,0.28)";
    ctx.font = "bold " + size + "px system-ui, sans-serif";
    ctx.fillText("★", cx - size * 1.1 + i * size * 1.1, y);
  }
};

KL.drawRouteCompleteScreen = function drawRouteCompleteScreen(ctx, state) {
  KL.drawFlightScene(ctx, state);
  ctx.fillStyle = "rgba(8,10,24,0.28)";
  ctx.fillRect(0, 0, 1280, 480);
  // Panel sits left so the runway approach stays visible beside it.
  KL.drawHudPanel(ctx, 36, 94, 524, 272);
  const r = state.lastResult;
  const cx = 298;
  ctx.textAlign = "center";
  ctx.fillStyle = "#9dffb0";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText("📦 PAKET TERKIRIM!", cx, 150);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText(state.route.name + " — mendarat mulus di " + state.route.to, cx, 180);
  KL.drawStarsRow(ctx, cx, 228, r.stars, 38);
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText("Paket lewat ring: " + r.packages + "/" + r.totalRings + " · Waktu " + r.seconds + " dtk", cx, 262);
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText("Bonus waktu +" + r.timeBonus + " · Bonus hull +" + r.hullBonus + " · Bonus bensin +" + r.fuelBonus, cx, 286);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText("SKOR RUTE: " + r.score, cx, 320);
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("Enter: peta rute · R: terbang lagi rute ini", cx, 348);
};

KL.drawGameOverScreen = function drawGameOverScreen(ctx, state) {
  KL.drawFlightScene(ctx, state);
  ctx.fillStyle = "rgba(24,6,10,0.5)";
  ctx.fillRect(0, 0, 1280, 480);
  KL.drawHudPanel(ctx, 340, 90, 600, 290);
  const r = state.lastResult;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff8f7a";
  ctx.font = "bold 38px system-ui, sans-serif";
  ctx.fillText("💥 PENERBANGAN GAGAL", 640, 152);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(state.crashCause, 640, 188);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText("Paket terkirim: " + r.packages + "/" + r.totalRings + " · Skor " + r.score + " · " + r.seconds + " dtk", 640, 226);
  ctx.fillText("Tips: jaga SPEED di atas 52 kt, hindari sel badai ⛈, awasi bensin & hull.", 640, 258);
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText("R: coba lagi · Enter: kembali ke peta rute", 640, 304);
};

KL.drawPausedOverlay = function drawPausedOverlay(ctx, state) {
  KL.drawFlightScene(ctx, state);
  ctx.fillStyle = "rgba(8,10,24,0.55)";
  ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe27a";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText("⏸ JEDA", 640, 220);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText("P / Esc: lanjut terbang · R: ulang rute", 640, 260);
};

KL.renderGame = function renderGame(ctx, state) {
  if (state.screen === "title") KL.drawTitleScreen(ctx, state);
  else if (state.screen === "map") KL.drawRouteMapScreen(ctx, state);
  else if (state.screen === "paused") KL.drawPausedOverlay(ctx, state);
  else if (state.screen === "routeComplete") KL.drawRouteCompleteScreen(ctx, state);
  else if (state.screen === "gameOver") KL.drawGameOverScreen(ctx, state);
  else KL.drawFlightScene(ctx, state);
};

KL.bootGame = function bootGame() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const state = KL.createGameState();
  KL.gameState = state;
  KL.bindKeyboardInput(state);
  KL.bindPointerInput(canvas, state);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    KL.updateGame(state, dt);
    KL.renderGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", KL.bootGame);
} else {
  KL.bootGame();
}
