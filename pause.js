"use strict";

const guides = {
  reverse: "Record a phrase. Play it normally or backwards.",
  g2048: "Swipe or use arrow keys or WASD. Matching tiles merge.",
  mines: "Reveal safe cells. Use flag mode to mark suspected mines.",
  memory: "Turn over two cards at a time. Find every matching pair.",
  wordguess: "Guess a five-letter word. Green is in place, yellow is elsewhere. Use the on-screen keys or your keyboard.",
  connect4: "Tap a column to drop a disc. Connect four of your color in a row.",
  simon: "Watch the round pads light up, then tap them in the same order. Easy has 4 pads, Medium 6, Hard 8, and Expert 8 faster. Number keys 1–8 also work.",
  reaction: "Wait for green, then tap as quickly as you can.",
  snake: "Swipe or use arrow keys or WASD to steer. Eat food and avoid walls.",
  lights: "Tap a light to switch it and its neighbors. Turn them all off.",
  orbit: "Tap when the ball is inside the orange arc. Each hit changes its path.",
  nuts: "Move the top nut onto an empty bolt or one with the same color. Sort each stack.",
  petdoku: "Place one pet in each row, column and colored region. Pets cannot touch. Double tap or hold to place a pet. Tap or drag to mark empty cells.",
  pointers: "Tap an arrow to send it out. Clear the path before removing blocked arrows.",
  tower: "Rotate with a swipe or left and right keys. Bounce on safe platforms, drop through gaps, and avoid red.",
  fruit: "Drop fruit into the box. Matching fruit merge into a larger fruit.",
  ballrun: "Drag left or right to steer the ball. Collect coins and avoid obstacles.",
  sand: "Drag to move, tap to rotate, or swipe down to drop. Pieces shatter into grains on impact. Connect a color across both walls to drain it. Use arrows or WASD on a keyboard, and Space to drop.",
  hoops: "Tap or press Space to flap. Fly through each hoop. Its rim bounces you away.",
  colorwheel: "Tap to rise. Pass through the wheel when your ball matches its color.",
  stack: "Tap or press Space to stop the moving block. Overlap the block below on both axes. Five perfect placements grow the next block.",
  ttt: "Take turns placing marks. Make three in a row to win.",
  checkers: "Tap a piece, then a highlighted square. Jump over an opponent to capture it. Reach the far side to crown a king.",
  dots: "Draw an edge by tapping it. Complete a square to claim it and take another turn.",
  territory: "Move a team token to a neighboring open cell. Claim the most cells together.",
  hex: "Place stones to connect your two sides. Blue connects top to bottom. Gold connects left to right.",
  reversi: "Tap a marked square to place a disc. Trapped enemy discs flip to your color. The most discs wins.",
  teamemory: "Flip two cards. Match a pair to score for your team. Teams take turns, and the most pairs wins.",
  paddle: "Drag on your half to move. Blue uses the arrow keys. Gold uses A and D in friend mode. First to five wins."
};
const themeNames = { dark: "Dark", light: "Light", casino: "Casino", ocean: "Ocean", sunset: "Sunset" };
let pauseButton, pauseOverlay, holdTimer, holding = false;
const pauseHoldMs=480;
function removePause() {
  clock.clear(holdTimer); holding = false;
  if (pauseButton) pauseButton.remove();
  if (pauseOverlay) pauseOverlay.remove();
  pauseButton = pauseOverlay = null;
}
function installPause(id, game, gameTime) {
  removePause();
  pauseButton = h("button", { class: "pause-tab", "aria-label": "Hold to pause" });
  pauseButton.innerHTML = '<svg class="pause-ring" viewBox="0 0 64 64" aria-hidden="true"><path pathLength="100" d="M4 23 A30 30 0 1 0 60 23"/></svg><span class="pause-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 3.8 21 12 7 20.2Z"/></svg></span>';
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
    }, pauseHoldMs);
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
  const actions=h("div",{class:"pause-actions"},resume,restart);
  pauseOverlay = h("div", { class: "pause-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Game paused" },
    h("section", { class: "pause-panel" }, h("h2", {}, "Paused"),
      h("p", { class: "pause-guide" }, guides[id] || ""),
      h("label", { class: "volume-row" }, h("span", {}, "Volume"), percent), slider,
      h("h3", {}, "Theme"), choices));
  const panel=pauseOverlay.querySelector(".pause-panel"),profile=gameProfiles[id]||{},party=!!profile.party;
  let pendingLevel=gameOptions.level,pendingOpponent=gameOptions.opponent,pendingTeamSize=gameOptions.teamSize||1,levelControl;
  const changed=()=>{
    restart.textContent=pendingLevel!==gameOptions.level||pendingOpponent!==gameOptions.opponent||pendingTeamSize!==(gameOptions.teamSize||1)?
      "↻  Restart with settings":"↻  Restart";
  };
  if(profile.levels){
    const levelName=h("output",{},profile.levels[pendingLevel]);
    const levelSlider=h("input",{type:"range",min:"0",max:String(profile.levels.length-1),
      step:"1",value:String(pendingLevel),"aria-label":"Difficulty on restart"});
    levelSlider.oninput=()=>{pendingLevel=Number(levelSlider.value);levelName.textContent=profile.levels[pendingLevel];changed();};
    levelControl=h("div",{class:"setup-level"},h("label",{class:"volume-row"},h("span",{},"Difficulty"),levelName),levelSlider);
    levelControl.hidden=!!profile.teams&&!party&&pendingOpponent==="friend";panel.append(levelControl);
  }
  if(profile.teams){
    if(!party){
      const options=h("div",{class:"setup-choices"}),buttons=[];
      for(const [value,label] of [["bot","Bot"],["friend","Friend · same device"]]){
        const b=h("button",{class:"setup-choice","aria-pressed":String(value===pendingOpponent),onclick:()=>{
          pendingOpponent=value;buttons.forEach(([el,v])=>el.setAttribute("aria-pressed",String(v===value)));
          if(levelControl)levelControl.hidden=value==="friend";changed();
        }},label);
        buttons.push([b,value]);options.append(b);
      }
      panel.append(h("h3",{},"Opponent"),options);
    }
    if(profile.teams.length>1){
      const sizes=h("div",{class:"setup-choices"}),sizeButtons=[];
      for(const size of profile.teams){
        const b=h("button",{class:"setup-choice","aria-pressed":String(size===pendingTeamSize),onclick:()=>{
          pendingTeamSize=size;sizeButtons.forEach(([el,n])=>el.setAttribute("aria-pressed",String(n===size)));changed();
        }},size+"v"+size);
        sizeButtons.push([b,size]);sizes.append(b);
      }
      panel.append(h("h3",{},"Team size"),sizes);
    }
  }
  if (game.settings) pauseOverlay.querySelector(".pause-panel").append(h("div", { class: "pause-actions" }, game.settings));
  panel.append(actions);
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
  restart.onclick = () => {
    gameOptions={...gameOptions,level:profile.teams&&!party&&pendingOpponent==="friend"?1:pendingLevel,opponent:pendingOpponent,teamSize:profile.teams?pendingTeamSize:1};
    close();showGame(id,true);sound.play("open",{ui:true,level:.3});
  };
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
