// audio.js — synthesized WebAudio: engine hum tied to throttle, delivery ding,
// hull alarm, thunder rumble, drop whoosh, UI clicks. Starts on first input.
"use strict";
var KL = window.KL || (window.KL = {});

KL.audioState = { ctx: null, engineOsc: null, engineGain: null, started: false };

KL.startAudioOnFirstInput = function startAudioOnFirstInput() {
  const audio = KL.audioState;
  if (audio.started) return;
  try {
    audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    audio.engineOsc = audio.ctx.createOscillator();
    audio.engineOsc.type = "sawtooth";
    const filter = audio.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    audio.engineGain = audio.ctx.createGain();
    audio.engineGain.gain.value = 0.0;
    audio.engineOsc.connect(filter);
    filter.connect(audio.engineGain);
    audio.engineGain.connect(audio.ctx.destination);
    audio.engineOsc.start();
    audio.started = true;
  } catch (err) { /* audio unavailable: the game stays silent, never blocked */ }
};

KL.updateEngineHum = function updateEngineHum(state) {
  const audio = KL.audioState;
  if (!audio.started) return;
  const flying = state.screen === "flying";
  const targetGain = flying ? 0.028 + state.plane.throttle * 0.05 : 0.0;
  audio.engineGain.gain.setTargetAtTime(targetGain, audio.ctx.currentTime, 0.12);
  audio.engineOsc.frequency.setTargetAtTime(52 + state.plane.throttle * 88, audio.ctx.currentTime, 0.12);
};

KL.playTone = function playTone(freq, seconds, type, volume, slideTo) {
  const audio = KL.audioState;
  if (!audio.started) return;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, audio.ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.ctx.currentTime + seconds);
  gain.gain.setValueAtTime(volume || 0.12, audio.ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + seconds);
  osc.connect(gain);
  gain.connect(audio.ctx.destination);
  osc.start();
  osc.stop(audio.ctx.currentTime + seconds);
};

KL.audioDeliveryDing = function audioDeliveryDing() {
  KL.playTone(880, 0.16, "sine", 0.16);
  setTimeout(function () { KL.playTone(1318, 0.24, "sine", 0.14); }, 90);
};

KL.audioMiss = function audioMiss() { KL.playTone(220, 0.22, "triangle", 0.1, 160); };
KL.audioDropWhoosh = function audioDropWhoosh() { KL.playTone(520, 0.3, "sine", 0.07, 180); };
KL.audioUiClick = function audioUiClick() { KL.playTone(660, 0.07, "square", 0.05); };
KL.audioHullAlarm = function audioHullAlarm() {
  KL.playTone(1174, 0.12, "square", 0.07);
  setTimeout(function () { KL.playTone(1174, 0.12, "square", 0.07); }, 150);
};
KL.audioCrashThud = function audioCrashThud() { KL.playTone(90, 0.5, "sine", 0.22, 40); };
KL.audioLandingFanfare = function audioLandingFanfare() {
  const notes = [523, 659, 784, 1046];
  notes.forEach(function (freq, i) {
    setTimeout(function () { KL.playTone(freq, 0.3, "triangle", 0.13); }, i * 130);
  });
};
KL.audioThunderRumble = function audioThunderRumble() { KL.playTone(58, 0.8, "sine", 0.16, 34); };
