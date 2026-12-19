"use strict";

const guides = {
  reverse: "Record a phrase. Play it normally or backwards.",
  g2048: "Swipe or use arrow keys or WASD. Matching tiles merge.",
  mines: "Reveal safe cells. Use flag mode to mark suspected mines.",
  memory: "Turn over two cards at a time. Find every matching pair.",
  wordguess: "Guess the five-letter word in six tries. Green is correct, yellow is misplaced.",
  connect4: "Tap a column to drop a disc. Connect four before the computer.",
  simon: "Watch and listen to the sequence. Repeat it in order.",
  reaction: "Wait for green, then tap as quickly as you can.",
  snake: "Swipe or use arrow keys or WASD to steer. Eat food and avoid walls.",
  lights: "Tap a light to switch it and its neighbors. Turn them all off.",
  orbit: "Tap when the ball is inside the orange arc. Each hit changes its path.",
  nuts: "Move the top nut onto an empty bolt or one with the same color. Sort each stack.",
  bolts: "Turn over two bolts. Match all eight pairs.",
  petdoku: "Place each animal once in every row, column and box. Tap a cell, then an animal.",
  pointers: "Tap an arrow to send it out. Clear the path before removing blocked arrows.",
  tower: "Rotate with a swipe or left and right keys. Bounce on safe platforms, drop through gaps, and avoid red.",
  fruit: "Drop fruit into the box. Matching fruit merge into a larger fruit.",
  ballrun: "Drag left or right to steer the ball. Collect coins and avoid obstacles.",
  sand: "Drag to move, tap to rotate, or swipe down to drop. Pieces shatter into grains on impact. Connect a color across both walls to drain it. Use arrows or WASD on a keyboard, and Space to drop.",
  hoops: "Tap or press Space to jump. Fly through the hoops.",
  colorwheel: "Tap to rise. Pass through the wheel when your ball matches its color.",
  stack: "Tap or press Space to place the moving block. Overlap the block below on both axes. Perfect placements keep the full size."
};
const themeNames = { dark: "Dark", light: "Light", casino: "Casino", ocean: "Ocean", sunset: "Sunset" };
let pauseButton, pauseOverlay, holdTimer, holding = false;
function removePause() {
  clock.clear(holdTimer); holding = false;
  if (pauseButton) pauseButton.remove();
  if (pauseOverlay) pauseOverlay.remove();
  pauseButton = pauseOverlay = null;
}
function installPause(id, game, gameTime) {
  removePause();
  pauseButton = h("button", { class: "pause-tab", "aria-label": "Hold for 1.5 seconds to pause" });
  pauseButton.innerHTML = '<svg class="pause-ring" viewBox="0 0 64 64" aria-hidden="true"><path pathLength="100" d="M4 23 A30 30 0 1 0 60 23"/></svg><span class="pause-mark" aria-hidden="true">Ⅱ</span>';
  document.body.append(pauseButton);
  const cancel = () => {
    holding = false; clock.clear(holdTimer);
    if (pauseButton) pauseButton.classList.remove("holding");
  };
  function begin() {
    if (holding || pauseOverlay) return;
    holding = true; pauseButton.classList.add("holding");
    holdTimer = clock.timeout(() => {
      holding = false;
      pauseButton.classList.remove("holding");
      openPause(id, game, gameTime);
    }, 1500);
  }
  pauseButton.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    pauseButton.setPointerCapture(e.pointerId); begin();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) pauseButton.addEventListener(event, cancel);
  pauseButton.addEventListener("contextmenu", e => e.preventDefault());
  pauseButton.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) begin(); } });
  pauseButton.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.stopPropagation(); cancel(); } });
}
function openPause(id, game, gameTime) {
  sound.pause();
  sound.play("click",{ui:true});
  gameTime.pause();
  if (game && game.pause) game.pause();
  document.body.classList.add("paused");
  document.getElementById("view").inert = true;
  pauseButton.hidden = true;
  const slider = h("input", { type: "range", min: "0", max: "100", value: String(Math.round(volume * 100)), "aria-label": "Game volume" });
  const percent = h("span", { class: "volume-value" }, Math.round(volume * 100) + "%");
  slider.oninput = () => { setVolume(Number(slider.value) / 100); percent.textContent = slider.value + "%"; };
  const choices = h("div", { class: "theme-choices" });
  for (const theme of themes) {
    const b = h("button", { class: "theme-choice", "aria-label": themeNames[theme], "aria-pressed": String(document.documentElement.dataset.theme === theme) },
      h("span", { class: "theme-swatch " + theme }), h("span", {}, themeNames[theme]));
    b.onclick = () => {
      setTheme(theme);
      sound.play("confirm",{ui:true,level:.7});
      choices.querySelectorAll("button").forEach(el => el.setAttribute("aria-pressed", String(el === b)));
    };
    choices.append(b);
  }
  const resume = h("button", { class: "pause-resume" }, "▶  Resume");
  const restart = h("button", { class: "btn" }, "↻  Restart");
  pauseOverlay = h("div", { class: "pause-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Game paused" },
    h("section", { class: "pause-panel" }, h("h2", {}, "Paused"),
      h("p", { class: "pause-guide" }, guides[id] || ""),
      h("label", { class: "volume-row" }, h("span", {}, "Volume"), percent), slider,
      h("h3", {}, "Theme"), choices, h("div", { class: "pause-actions" }, resume, restart)));
  if (game.settings) pauseOverlay.querySelector(".pause-panel").append(h("div", { class: "pause-actions" }, game.settings));
  document.body.append(pauseOverlay);
  function close() {
    pauseOverlay.remove(); pauseOverlay = null;
    document.body.classList.remove("paused");
    document.getElementById("view").inert = false;
    pauseButton.hidden = false;
    gameTime.resume();
    sound.resume();
    sound.play("open",{ui:true});
    if (game && game.resume) game.resume();
  }
  resume.onclick = close;
  restart.onclick = () => { close(); showGame(id); sound.play("open"); };
  pauseOverlay.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") {
      const items = [...pauseOverlay.querySelectorAll("button,input")];
      if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
    }
  });
  resume.focus();
}
