"use strict";

// Keep game clocks separate from the pause controls.
const clock = {
  timeout: window.setTimeout.bind(window), clear: window.clearTimeout.bind(window),
  frame: window.requestAnimationFrame.bind(window), cancel: window.cancelAnimationFrame.bind(window)
};
function gameClock() {
  const saved = {};
  const jobs = new Map(), frames = new Map();
  let next = 1, paused = false, pausedAt = 0, pausedDuration = 0;
  for (const key of ["setTimeout","clearTimeout","setInterval","clearInterval","requestAnimationFrame","cancelAnimationFrame"]) saved[key] = window[key];
  const now = () => performance.now();
  function arm(id, job) {
    job.due = now() + job.left;
    job.handle = clock.timeout(() => {
      if (!jobs.has(id)) return;
      if (!job.repeat) jobs.delete(id);
      else { job.left = job.delay; arm(id, job); }
      job.fn(...job.args);
    }, job.left);
  }
  function schedule(fn, delay, repeat, args) {
    const id = next++, ms = Math.max(repeat ? 4 : 0, Number(delay) || 0);
    const job = { fn, args, repeat, delay: ms, left: ms, handle: null };
    jobs.set(id, job); if (!paused) arm(id, job); return id;
  }
  function clear(id) { const j = jobs.get(id); if (j) { clock.clear(j.handle); jobs.delete(id); } }
  function armFrame(id, fn) {
    frames.set(id, { fn, handle: clock.frame(t => { frames.delete(id); fn(t - pausedDuration); }) });
  }
  window.setTimeout = (fn, ms, ...args) => schedule(fn, ms, false, args);
  window.setInterval = (fn, ms, ...args) => schedule(fn, ms, true, args);
  window.clearTimeout = window.clearInterval = clear;
  window.requestAnimationFrame = fn => {
    const id = next++; frames.set(id, { fn, handle: null });
    if (!paused) armFrame(id, fn); return id;
  };
  window.cancelAnimationFrame = id => { const f = frames.get(id); if (f) { clock.cancel(f.handle); frames.delete(id); } };
  return {
    pause() {
      if (paused) return; paused = true; pausedAt = now();
      jobs.forEach(j => { clock.clear(j.handle); j.left = Math.max(0, j.due - now()); });
      frames.forEach(f => { clock.cancel(f.handle); f.handle = null; });
    },
    resume() {
      if (!paused) return; paused = false; pausedDuration += now() - pausedAt;
      jobs.forEach((j, id) => arm(id, j));
      frames.forEach((f, id) => armFrame(id, f.fn));
    },
    destroy() {
      jobs.forEach(j => clock.clear(j.handle)); frames.forEach(f => clock.cancel(f.handle));
      jobs.clear(); frames.clear(); Object.assign(window, saved);
    }
  };
}
let volume = .7;
try { const stored = localStorage.getItem("arcade-volume"); if (stored !== null) volume = Math.max(0, Math.min(1, Number(stored) || 0)); } catch (_) {}
const audioGains = new Map();
function audioOutput(ctx) {
  if (!audioGains.has(ctx)) {
    const gain = ctx.createGain(); gain.gain.value = volume; gain.connect(ctx.destination); audioGains.set(ctx, gain);
    ctx.addEventListener("statechange", () => { if (ctx.state === "closed") audioGains.delete(ctx); });
  }
  return audioGains.get(ctx);
}
function setVolume(value) {
  volume = value;
  audioGains.forEach((gain, ctx) => {
    if (ctx.state === "closed") audioGains.delete(ctx);
    else gain.gain.value = value;
  });
  try { localStorage.setItem("arcade-volume", String(value)); } catch (_) {}
}
const themes = ["dark", "light", "casino", "ocean", "sunset"];
function setTheme(theme) {
  document.documentElement.dataset.theme = themes.includes(theme) ? theme : "dark";
  try { localStorage.setItem("arcade-theme", document.documentElement.dataset.theme); } catch (_) {}
}
try { setTheme(localStorage.getItem("arcade-theme") || "dark"); } catch (_) { setTheme("dark"); }
