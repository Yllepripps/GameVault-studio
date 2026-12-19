"use strict";

function replaceGame(id, mount) { window.GAMES.find(g => g.id === id).mount = mount; }
// Return the side of the wheel first touched by the ball, including a
// swept crossing when a frame skips over the contact band.
function wheelContact(previous, current, height) {
  const band=65/Math.max(1,height);
  if(previous!==undefined && previous>band && current<=band)return 1;
  if(previous!==undefined && previous<-band && current>=-band)return -1;
  if(Math.abs(current)<=band)return Math.sign(previous||current||1);
  return 0;
}

Object.assign(gameArt, {
  nuts: ["#453665", `
    ${[48,120,192].map((x,i)=>'<g><ellipse cx="'+x+'" cy="119" rx="28" ry="9" fill="#aaa0c7"/><rect x="'+(x-5)+'" y="23" width="10" height="96" rx="4" fill="#c6bfdc"/>'+
      [0,1,2,3].map(j=>'<path d="M'+(x-22)+' '+(102-j*20)+'l22-8 22 8v14l-22 8-22-8z" fill="'+["#f2b63f","#fa6759","#518dff"][i]+'"/><path d="M'+(x-22)+' '+(102-j*20)+'l22-8 22 8-22 8z" fill="#ffffff38"/>').join('')+'</g>').join('')}`],
  bolts: ["#533b59", `
    <g transform="translate(75 27) rotate(-18 44 45)"><path d="M44 0 84 23v45L44 92 4 68V23Z" fill="#ffb452"/><circle cx="44" cy="45" r="18" fill="#68445c"/></g>
    <g transform="translate(133 48) rotate(15 36 36)"><path d="M36 0 70 19v38L36 78 2 57V19Z" fill="#ed6aa7"/><circle cx="36" cy="38" r="15" fill="#68445c"/></g>`],
  petdoku: ["#595080", `
    <g transform="translate(49 10) rotate(-6 70 65)">
      ${Array.from({length:16},(_,i)=>'<rect x="'+(Math.floor(i%4)*35)+'" y="'+(Math.floor(i/4)*30)+'" width="31" height="26" rx="5" fill="'+(["#b1d684","#e8ad75","#ae9be9","#e792b2"][i%4])+'"/>').join('')}
      <g fill="#523b66"><circle cx="9" cy="12" r="3"/><circle cx="22" cy="12" r="3"/><path d="m43 10 5 7 5-7z"/></g>
    </g>`],
  pointers: ["#3b5272", `
    <g transform="translate(52 14) rotate(7 70 60)">
      ${Array.from({length:16},(_,i)=>'<rect x="'+(i%4*35)+'" y="'+(Math.floor(i/4)*29)+'" width="30" height="25" rx="5" fill="#637bb0"/><path d="M'+(i%4*35+15)+' '+(Math.floor(i/4)*29+12)+'m-7 0 7-7 7 7m-7-7v15" transform="rotate('+(i*90%360)+' '+(i%4*35+15)+' '+(Math.floor(i/4)*29+12)+')" fill="none" stroke="#ffe081" stroke-width="4" stroke-linecap="round"/>').join('')}
    </g>`],
  tower: ["#5b407a", `
    <rect x="112" y="5" width="17" height="135" rx="8" fill="#b69bd4"/>
    ${[30,65,100].map((y,i)=>'<ellipse cx="120" cy="'+(y+8)+'" rx="75" ry="17" fill="#37254f"/><path d="M45 '+y+'a75 17 0 1 0 150 0a75 17 0 1 0-150 0" fill="'+["#ef789a","#f4ae4e","#62c9c5"][i]+'"/>').join('')}
    <circle cx="142" cy="36" r="12" fill="#ffe565"/>`],
  fruit: ["#713c60", `
    <circle cx="79" cy="87" r="34" fill="#fa6659"/><circle cx="136" cy="96" r="30" fill="#f3a347"/><circle cx="151" cy="47" r="25" fill="#f7cf4d"/>
    <path d="M144 25q8-17 26-11-7 14-26 11M69 56q-1-18 17-22 2 16-17 22" fill="#8ac65c"/>
    <g fill="#ffffff50"><circle cx="67" cy="74" r="8"/><circle cx="126" cy="84" r="6"/></g>`],
  ballrun: ["#27636b", `
    <path d="m67 137 25-130h56l25 130Z" fill="#41a99d"/><path d="m88 100 8-44h48l8 44" fill="#f0755c"/>
    <circle cx="116" cy="93" r="18" fill="#b29aff"/><circle cx="110" cy="86" r="6" fill="#e1d5ff"/><circle cx="126" cy="36" r="8" fill="#ffd45c"/>`],
  sand: ["#433673", `
    ${Array.from({length:24},(_,i)=>'<rect x="'+(57+i%6*21)+'" y="'+(27+Math.floor(i/6)*23)+'" width="18" height="20" rx="4" fill="'+["#f5bf51","#f17aa5","#67c8dc","#a798ee"][Math.floor(i/6)%4]+'"/>').join('')}
    <rect x="98" y="5" width="18" height="20" rx="4" fill="#f5bf51"/><rect x="119" y="5" width="18" height="20" rx="4" fill="#f5bf51"/>`],
  hoops: ["#555ba0", `
    <ellipse cx="161" cy="72" rx="19" ry="48" fill="none" stroke="#ffb44d" stroke-width="10"/>
    <circle cx="83" cy="80" r="25" fill="#f49a39"/><path d="M60 76q26 2 45 12M78 56q-9 25 8 48m-24-9q25-22 42-20" stroke="#ab5428" stroke-width="3" fill="none"/>
    <path d="m27 78 21-4m-16 17 16-3" stroke="#c6b7ff" stroke-width="4" stroke-linecap="round"/>`]
});
const directions = { ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0], ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1] };
function steer(el, action) {
  let x, y;
  const key = e => { const d = directions[e.key] || directions[e.key.toLowerCase()]; if (d) { e.preventDefault(); action(...d); } };
  const down = e => { x = e.clientX; y = e.clientY; el.setPointerCapture(e.pointerId); };
  const up = e => {
    if (x === undefined) return;
    const dx = e.clientX - x, dy = e.clientY - y; x = y = undefined;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    action(...(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx),0] : [0,Math.sign(dy)]));
  };
  window.addEventListener("keydown", key); el.addEventListener("pointerdown", down); el.addEventListener("pointerup", up);
  return () => { window.removeEventListener("keydown", key); el.removeEventListener("pointerdown", down); el.removeEventListener("pointerup", up); };
}
replaceGame("g2048", root => {
  root.classList.add("full-board", "merge-board");
  const board = h("div", { class: "merge-grid", "aria-label": "2048 board" });
  const cells = Array.from({length:16}, () => board.appendChild(h("div", { class: "merge-cell" })));
  const score = h("output", { class: "game-score" }, "0");
  root.append(score, board);
  let grid, points, lost;
  function spawn() { const empty = grid.map((v,i) => v ? -1 : i).filter(i => i >= 0); if (empty.length) grid[pick(empty)] = Math.random() < .9 ? 2 : 4; }
  function render() {
    cells.forEach((c,i) => {
      c.textContent = grid[i] || ""; c.dataset.value = String(grid[i]);
      c.className = "merge-cell" + (grid[i] ? " filled" : "");
    });
    score.textContent = points;
  }
  function reset() { grid = Array(16).fill(0); points = 0; lost = false; spawn(); spawn(); render(); }
  function move(dx,dy) {
    if (lost) { reset(); return; }
    const before = grid.join(","), travel = [], merged = [];
    const rects = cells.map(c => c.getBoundingClientRect());
    for (let line = 0; line < 4; line++) {
      const ids = Array.from({length:4}, (_,j) => dx ? line*4 + (dx > 0 ? 3-j : j) : (dy > 0 ? 3-j : j)*4 + line);
      const vals = ids.filter(i => grid[i]), out = [];
      for (let j = 0; j < vals.length; j++) {
        const from = vals[j], to = ids[out.length];
        travel.push([from,to]);
        if (grid[from] === grid[vals[j+1]]) {
          out.push(grid[from]*2); points += grid[from]*2; merged.push(to); j++;
        } else out.push(grid[from]);
      }
      while (out.length < 4) out.push(0);
      ids.forEach((i,j) => { grid[i] = out[j]; });
    }
    if (before === grid.join(",")) return;
    spawn(); render();
    sound.play(merged.length?"woodHit":"wood",{level:merged.length?1:.72,rate:merged.length?1:.92});
    if(merged.some(i=>grid[i]>=256))sound.play("glass",{level:.65});
    if (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const [from,to] of travel) {
        const dx = rects[from].left - rects[to].left, dy = rects[from].top - rects[to].top;
        if ((dx || dy) && cells[to].animate) cells[to].animate(
          [{ transform: "translate("+dx+"px,"+dy+"px)" }, { transform: "none" }],
          { duration: 130, easing: "ease-out" }
        );
      }
      for (const to of merged) if (cells[to].animate) cells[to].animate(
        [{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], { duration: 180, delay: 100 }
      );
    }
    lost = grid.every((v,i) => v && (i%4 === 3 || v !== grid[i+1]) && (i >= 12 || v !== grid[i+4]));
    if (lost) score.textContent = "Game over · " + points;
  }
  reset(); const cleanup = steer(root, move);
  return { destroy: cleanup };
});

// Shared illustrated pets for matching and Petdoku.
const pets = [
  ["#f5a64c","#8a421e","cat"], ["#94c9f4","#3d67a0","bear"], ["#ed91ad","#a74772","rabbit"],
  ["#a6d575","#507b36","frog"], ["#ba9dec","#6851a2","owl"], ["#f2d371","#ad7427","dog"],
  ["#72d3c4","#307e78","fox"], ["#f19076","#a34b38","hamster"]
];
function petArt(i) {
  const [base, dark, type] = pets[i % pets.length];
  const ears = type === "rabbit" ? '<ellipse cx="39" cy="24" rx="10" ry="24"/><ellipse cx="61" cy="24" rx="10" ry="24"/>' :
    ["cat","fox","owl"].includes(type) ? '<path d="M17 43 18 13 40 33ZM60 33 82 13 83 43Z"/>' :
    type === "dog" ? '<ellipse cx="18" cy="44" rx="12" ry="24"/><ellipse cx="82" cy="44" rx="12" ry="24"/>' :
    '<circle cx="23" cy="28" r="13"/><circle cx="77" cy="28" r="13"/>';
  return '<svg viewBox="0 0 100 96" aria-hidden="true"><g fill="'+dark+'">'+ears+'</g><ellipse cx="50" cy="57" rx="38" ry="32" fill="'+base+'"/><ellipse cx="50" cy="70" rx="20" ry="13" fill="#fff1d2" opacity=".8"/><g fill="#302b37"><ellipse cx="35" cy="52" rx="4" ry="6"/><ellipse cx="65" cy="52" rx="4" ry="6"/><path d="M44 64q6-5 12 0l-6 6z"/></g><path d="M43 73q7 7 14 0" fill="none" stroke="#67424a" stroke-width="2.5" stroke-linecap="round"/><g fill="#ef7780" opacity=".65"><ellipse cx="24" cy="64" rx="6" ry="3"/><ellipse cx="76" cy="64" rx="6" ry="3"/></g></svg>';
}
replaceGame("memory", root => {
  root.classList.add("full-board", "pet-memory");
  const score = h("output", { class: "game-score" });
  const grid = h("div", { class: "pet-grid" }); root.append(score, grid);
  let deck, first, locked, pairs, moves, timer;
  function reset() {
    clearTimeout(timer); first = null; locked = false; pairs = moves = 0;
    deck = shuffle([...Array(8).keys(), ...Array(8).keys()]).map(id => ({ id, up:false, done:false }));
    grid.replaceChildren();
    deck.forEach((c,i) => {
      c.el = h("button", { class: "pet-card", "aria-label": "Hidden card", onclick: () => flip(i) });
      grid.append(c.el);
    }); render();
  }
  function render() {
    score.textContent = pairs === 8 ? "All matched · " + moves : pairs + " / 8 · " + moves + " moves";
    deck.forEach(c => {
      c.el.className = "pet-card" + (c.up || c.done ? " flipped" : "") + (c.done ? " matched" : "");
      c.el.innerHTML = c.up || c.done ? petArt(c.id) : '<span class="card-paw">✦</span>';
      c.el.setAttribute("aria-label", c.up || c.done ? pets[c.id][2] : "Hidden card");
    });
  }
  function flip(i) {
    const c = deck[i]; if (locked || c.up || c.done) return;
    c.up = true; render(); sound.play("plank",{rate:.91+c.id*.018});
    if (!first) { first = c; return; }
    moves++; const a = first; first = null;
    if (a.id === c.id) { a.done = c.done = true; pairs++; render(); sound.play("glass"); if(pairs===8)celebrate("memory"); }
    else { locked = true; timer = setTimeout(() => { a.up = c.up = false; locked = false; render(); sound.play("soft",{level:.7,rate:.85}); }, 750); }
  }
  reset();
  const restart = h("button", { class: "board-restart", "aria-label": "Shuffle cards", onclick: reset }, "↻");
  root.append(restart); return { destroy() { clearTimeout(timer); } };
});

replaceGame("wordguess", root => {
  root.classList.add("full-board", "word-board");
  const words = ["crane","slate","flame","plant","stone","brave","chime","drift","ember","glide","honey","ivory","lemon","ocean","pixel","raven","tiger","vivid","zebra","bloom","crisp","frost","grape","jumpy"];
  const board = h("div", { class: "word-grid" }), keys = h("div", { class: "word-keys" });
  const result = h("output", { class: "game-score" }); root.append(result, board, keys);
  let answer, rows, row, guess, over, keyEls, colors;
  function reset() {
    answer = pick(words); row = 0; guess = ""; over = false; colors = {};
    board.replaceChildren(); keys.replaceChildren(); keyEls = {};
    rows = Array.from({length:6}, () => Array.from({length:5}, () => {
      const c = h("div", { class: "word-cell" }); board.append(c); return c;
    }));
    for (const letters of ["QWERTYUIOP","ASDFGHJKL","↵ZXCVBNM⌫"]) {
      const line = h("div", { class: "key-row" });
      for (const letter of letters) {
        const k = h("button", { class: "letter-key", "aria-label": letter === "↵" ? "Enter" : letter === "⌫" ? "Delete" : letter, onclick: () => input(letter) }, letter);
        keyEls[letter] = k; line.append(k);
      }
      keys.append(line);
    }
    result.textContent = ""; render();
  }
  function render() { if (row < 6) rows[row].forEach((c,i) => { c.textContent = guess[i] || ""; }); }
  function input(k) {
    if (over) { reset(); return; }
    if (k === "⌫") { if(guess.length)sound.play("click",{rate:.83}); guess = guess.slice(0,-1); }
    else if (k === "↵") {
      if (guess.length !== 5) { sound.play("error",{level:.65});result.textContent = "Enter 5 letters"; return; }
      const target = answer.toUpperCase(), marks = Array(5).fill("absent"), count = {};
      for (const c of target) count[c] = (count[c] || 0) + 1;
      for (let i=0;i<5;i++) if (guess[i] === target[i]) { marks[i] = "correct"; count[guess[i]]--; }
      for (let i=0;i<5;i++) if (marks[i] !== "correct" && count[guess[i]] > 0) { marks[i] = "present"; count[guess[i]]--; }
      const rank = { absent:1, present:2, correct:3 };
      sound.play(marks.includes("correct")?"confirm":"wood",{level:.7});
      rows[row].forEach((c,i) => {
        c.className = "word-cell " + marks[i];
        const l = guess[i]; if (!colors[l] || rank[marks[i]] > rank[colors[l]]) colors[l] = marks[i];
      });
      Object.entries(colors).forEach(([l,c]) => { keyEls[l].className = "letter-key " + c; });
      row++; over = guess === target || row === 6;
      if(guess===target)celebrate("wordguess");
      guess = "";
      result.textContent = over ? (marks.every(m => m === "correct") ? "You won" : answer.toUpperCase()) + " · Tap to restart" : "";
    } else if (/^[A-Z]$/.test(k) && guess.length < 5) {guess += k;sound.play("click",{rate:.95+(k.charCodeAt(0)%7)*.016,level:.72});}
    render();
  }
  const key = e => {
    const k = e.key === "Enter" ? "↵" : e.key === "Backspace" ? "⌫" : e.key.toUpperCase();
    if (k in keyEls) { e.preventDefault(); input(k); }
  };
  result.onclick = () => { if (over) reset(); };
  window.addEventListener("keydown", key); reset();
  return { destroy() { window.removeEventListener("keydown", key); } };
});

replaceGame("reaction", root => {
  root.classList.add("full-board", "reaction-screen");
  let state = "ready", timer, start, best = Infinity;
  const face = h("button", { class: "reaction-face" });
  root.append(face);
  function draw() {
    face.className = "reaction-face " + state;
    face.textContent = state === "ready" ? "Tap to start" : state === "wait" ? "Wait…" : state === "go" ? "TAP!" : state === "early" ? "Too soon · Retry" : start + " ms · Retry";
  }
  face.onclick = () => {
    if (state === "wait") { clearTimeout(timer); state = "early";sound.play("error",{level:.7}); }
    else if (state === "go") { start = Math.round(performance.now() - start); best = Math.min(best, start); state = "result";sound.play("woodHit"); }
    else { state = "wait";sound.play("click"); timer = setTimeout(() => { state = "go"; start = performance.now(); draw();sound.play("confirm",{level:.72}); }, 1600 + Math.random()*3600); }
    draw();
  };
  draw();
  return { pause() { if (state === "go") { state = "ready"; draw(); } }, destroy() { clearTimeout(timer); } };
});

// Canvas games share a high-DPI surface, pointer coordinates and a capped frame delta.
function canvasGame(root, setup) {
  root.classList.add("canvas-game");
  const canvas = h("canvas", { class: "play-canvas", "aria-label": "Game playfield" });
  root.append(canvas);
  const ctx = canvas.getContext("2d");
  let W = 360, H = 640, last = 0, frame, dead = false, stageTime = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    const w = Math.round(r.width*dpr), h = Math.round(r.height*dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    H = h / w * W;
    ctx.setTransform(w/W,0,0,w/W,0,0);
  }
  resize();
  const game = setup(ctx, () => ({ W, H }), canvas);
  const key = e => { if (game.key && game.key(e)) e.preventDefault(); };
  const pointer = e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX-r.left)/r.width*W, y = (e.clientY-r.top)/r.height*H;
    if (e.type === "pointerdown") canvas.setPointerCapture(e.pointerId);
    if (game.pointer) game.pointer(e.type, x, y);
  };
  ["pointerdown","pointermove","pointerup","pointercancel"].forEach(t => canvas.addEventListener(t, pointer));
  window.addEventListener("keydown", key);
  function loop(t) {
    if (dead) return;
    resize(); const dt = last ? Math.min(.035, (t-last)/1000) : 0; last = t;
    stageTime+=dt;game.draw(dt, H);stageMotes(ctx,H,stageTime,activeId);
    frame = requestAnimationFrame(loop);
  }
  frame = requestAnimationFrame(loop);
  return { destroy() { dead = true; cancelAnimationFrame(frame); window.removeEventListener("keydown", key); if (game.destroy) game.destroy(); } };
}
function rounded(ctx,x,y,w,h,r,color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
}
function circle(ctx,x,y,r,color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
function hud(ctx, text, x=180, y=55) {
  ctx.font = "700 23px Fredoka, system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.fillText(text,x,y);
}
function backdrop(base) {
  const tint = { light:"#e1cce8", casino:"#225d43", ocean:"#176b83", sunset:"#a04d51" }[document.documentElement.dataset.theme];
  if (!tint) return base;
  const a = parseInt(base.slice(1),16), b = parseInt(tint.slice(1),16), mix = .4;
  const channel = shift => Math.round(((a>>shift)&255)*(1-mix)+((b>>shift)&255)*mix);
  return "rgb("+channel(16)+","+channel(8)+","+channel(0)+")";
}
function lostScreen(ctx,H) {
  ctx.save(); ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = "#777777"; ctx.fillRect(0,0,360,H); ctx.restore();
  ctx.fillStyle = "#23252d70"; ctx.fillRect(0,0,360,H);
  ctx.font = "700 43px Fredoka, system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("YOU LOST",180,H/2);
}
replaceGame("orbit", root => canvasGame(root, (ctx, size) => {
  let angle, target, speed, direction, score, lost, flash;
  function reset() { angle = 0; target = Math.PI*1.5; speed = 3.8; direction = 1; score = 0; lost = false; flash = 0; }
  reset();
  const distance = (a,b) => Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  return {
    pointer(type) {
      if (type !== "pointerdown") return;
      if (lost) { reset(); return; }
      if (distance(angle,target) > .27) { lost = true;sound.play("error"); return; }
      canvasBurst(ctx.canvas,180+Math.cos(angle)*137,size().H/2+Math.sin(angle)*137,size().H,"orbit");
      score++; sound.play("bell",{rate:1+Math.min(12,score)*.025}); speed = Math.min(15, speed*1.13 + .15); direction *= -1;
      target = (target + 1.4 + Math.random()*3.4) % (Math.PI*2); flash = .2;
    },
    draw(dt,H) {
      if (!lost) angle = (angle + direction*speed*dt + Math.PI*2) % (Math.PI*2);
      flash = Math.max(0,flash-dt);
      ctx.fillStyle = backdrop("#263456"); ctx.fillRect(0,0,360,H);
      const y = H/2, r = Math.min(137,H*.32);
      circle(ctx,180,y,r+17,"#34476c"); circle(ctx,180,y,r+7,"#202d4d");
      ctx.strokeStyle = "#6885ad"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(180,y,r,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle = "#ffad43"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(180,y,r,target-.27,target+.27); ctx.stroke();
      circle(ctx,180+Math.cos(angle)*r,y+Math.sin(angle)*r,11,flash ? "#fff3ad" : "#6ce9ef");
      hud(ctx,String(score),180,y+8); if (lost) lostScreen(ctx,H);
    }
  };
}));
replaceGame("snake", root => canvasGame(root, (ctx, size, canvas) => {
  const cols = 16, cell = 360/cols;
  let snake, dir, queued, food, acc, lost, score;
  function place() {
    const rows = Math.max(12,Math.floor(size().H/cell));
    const free = [];
    for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) if (!snake.some(p => p[0]===x && p[1]===y)) free.push([x,y]);
    food = pick(free); if (!food) lost = true;
  }
  function reset() { snake = [[7,6],[6,6],[5,6]]; dir = queued = [1,0]; acc=score=0; lost=false; place(); }
  function turn(dx,dy) { if (dx !== -dir[0] || dy !== -dir[1]) queued = [dx,dy]; }
  reset();
  const cleanup = steer(canvas,turn);
  function step() {
    dir = queued; const p = [snake[0][0]+dir[0],snake[0][1]+dir[1]];
    const rows = Math.floor(size().H/cell), eat = food && p[0]===food[0] && p[1]===food[1];
    if (p[0]<0 || p[0]>=cols || p[1]<0 || p[1]>=rows || snake.slice(0,eat ? undefined : -1).some(q => q[0]===p[0] && q[1]===p[1])) { lost=true;sound.play("soft",{rate:.72}); return; }
    snake.unshift(p); if (eat) { score++;sound.play("grass",{rate:1.04}); place(); } else snake.pop();
  }
  const restart = () => { if (lost) reset(); };
  canvas.addEventListener("pointerdown",restart);
  return {
    draw(dt,H) {
      if (!lost) { acc += dt; if (acc >= .14) { acc=0; step(); } }
      ctx.fillStyle = backdrop("#348e47"); ctx.fillRect(0,0,360,H);
      for (let y=0;y<Math.ceil(H/cell);y++) for (let x=0;x<cols;x++) if ((x+y)%2===0) {
        ctx.fillStyle = "#419b4e"; ctx.fillRect(x*cell,y*cell,cell,cell);
      }
      if (food) circle(ctx,(food[0]+.5)*cell,(food[1]+.5)*cell,8,"#ff6c54");
      snake.forEach(([x,y],i) => rounded(ctx,x*cell+1,y*cell+1,cell-2,cell-2,7,i ? "#f8cd32" : "#fff078"));
      hud(ctx,String(score)); if (lost) lostScreen(ctx,H);
    }, destroy: cleanup
  };
}));

replaceGame("mines", root => {
  root.classList.add("full-board", "mine-board");
  const bar = h("div", { class: "board-tools" });
  const count = h("output", { class: "game-score" });
  const flag = h("button", { class: "board-tool", "aria-label": "Toggle flag mode" }, "⚑");
  const reset = h("button", { class: "board-tool", "aria-label": "New minefield" }, "↻");
  const grid = h("div", { class: "mine-grid" }); bar.append(count,flag,reset); root.append(bar,grid);
  const N=9, total=N*N, mines=12;
  let cells, started, over, flagMode, buttons;
  function around(i) {
    const out=[], x=i%N,y=Math.floor(i/N);
    for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) if ((dx||dy) && x+dx>=0 && x+dx<N && y+dy>=0 && y+dy<N) out.push((y+dy)*N+x+dx);
    return out;
  }
  function resetBoard() {
    started=over=flagMode=false;
    cells=Array.from({length:total},()=>({mine:false,open:false,flag:false,n:0}));
    grid.replaceChildren();
    buttons=cells.map((_,i) => {
      const b=h("button",{class:"mine-tile", "aria-label":"Covered cell", onclick:()=>act(i,flagMode)});
      b.addEventListener("contextmenu",e=>{e.preventDefault();act(i,true);});
      grid.append(b); return b;
    }); render();
  }
  function seed(safe) {
    const candidates=shuffle([...Array(total).keys()].filter(i=>i!==safe && !around(safe).includes(i)));
    candidates.slice(0,mines).forEach(i=>{cells[i].mine=true;});
    cells.forEach((c,i)=>{c.n=around(i).filter(j=>cells[j].mine).length;}); started=true;
  }
  function reveal(i) {
    const c=cells[i]; if (c.open||c.flag) return; c.open=true;
    if (!c.n&&!c.mine) around(i).forEach(reveal);
  }
  function act(i,mark) {
    if (over || cells[i].open) return;
    if (mark) cells[i].flag=!cells[i].flag;
    else {
      if (cells[i].flag) return;
      if (!started) seed(i);
      if (cells[i].mine) { over=true; cells.forEach(c=>{if(c.mine)c.open=true;}); }
      else { reveal(i); if (cells.filter(c=>c.open).length===total-mines) {over=true;celebrate("mines");} }
    } render();
    if(cells[i].mine&&cells[i].open){sound.play("stone",{rate:.7});sound.play("error",{level:.7});}
    else sound.play(mark?"metal":"wood",{rate:mark?.9:1+cells[i].n*.025,level:mark?.85:.78});
  }
  function render() {
    count.textContent="⚑ "+(mines-cells.filter(c=>c.flag).length);
    flag.classList.toggle("selected",flagMode);
    flag.setAttribute("aria-pressed",String(flagMode));
    buttons.forEach((b,i)=>{
      const c=cells[i]; b.className="mine-tile"+(c.open?" opened":"")+(c.flag?" flagged":"")+(c.open&&c.mine?" bomb":"");
      b.textContent=c.open?(c.mine?"✹":c.n||""):c.flag?"⚑":"";
      b.dataset.n=String(c.n); b.setAttribute("aria-label",c.open?(c.mine?"Mine":c.n+" neighboring mines"):c.flag?"Flagged":"Covered cell");
    });
    if(over) count.textContent=cells.some(c=>c.mine&&c.open)?"Try again":"Field cleared!";
  }
  flag.onclick=()=>{flagMode=!flagMode;render();}; reset.onclick=resetBoard; resetBoard(); return {};
});
replaceGame("lights", root => {
  root.classList.add("full-board","lights-board");
  const grid=h("div",{class:"bulb-grid"}), score=h("output",{class:"game-score"});
  const reset=h("button",{class:"board-tool","aria-label":"New puzzle"},"↻");
  root.append(h("div",{class:"board-tools"},score,reset),grid);
  let board,moves;
  const buttons=Array.from({length:16},(_,i)=>{
    const b=h("button",{class:"bulb","aria-label":"Light "+(i+1),onclick:()=>{if(board.some(Boolean)){toggle(i);moves++;render();sound.play("metal",{rate:.95+(i%4)*.025,level:.72});if(!board.some(Boolean))celebrate("lights");}}});
    b.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5a14 14 0 0 0-10 24c3 3 4 5 4 9h12c0-4 1-6 4-9A14 14 0 0 0 24 5Z" fill="currentColor"/><path d="M18 42h12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
    grid.append(b);return b;
  });
  function toggle(i) { for(const [x,y] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
    const c=i%4+x,r=Math.floor(i/4)+y;if(c>=0&&c<4&&r>=0&&r<4)board[r*4+c]^=1;
  } }
  function render(){buttons.forEach((b,i)=>{b.classList.toggle("lit",!!board[i]);b.setAttribute("aria-pressed",String(!!board[i]));});score.textContent=board.some(Boolean)?moves+" moves":"Solved!";}
  function fresh(){board=Array(16).fill(0);moves=0;for(let i=0;i<7;i++)toggle(rnd(16));if(!board.some(Boolean))toggle(0);render();}
  reset.onclick=fresh;fresh();return {};
});

window.GAMES.push({
  id:"nuts", name:"Nuts & Bolts",
  mount(root) {
    root.classList.add("full-board","nuts-board");
    const grid=h("div",{class:"bolt-grid"}), count=h("output",{class:"game-score"}), reset=h("button",{class:"board-tool","aria-label":"New puzzle"},"↻");
    root.append(h("div",{class:"board-tools"},count,reset),grid);
    const colors=["#ffca42","#ff614d","#438aff","#db5bc7"];
    let stacks, selected, moves;
    function fresh() {
      const pool=shuffle(colors.flatMap((_,i)=>[i,i,i,i]));
      stacks=Array.from({length:4},(_,i)=>pool.slice(i*4,i*4+4)).concat([[],[]]);
      selected=-1;moves=0;render();
    }
    function choose(i) {
      if(selected<0){if(stacks[i].length)selected=i;render();return;}
      if(selected===i){selected=-1;render();return;}
      const a=stacks[selected],b=stacks[i],v=a[a.length-1];
      if(b.length<4 && (!b.length||b[b.length-1]===v)){b.push(a.pop());moves++;sound.play("metalHit");}
      else sound.play("metal",{rate:.76,level:.65});
      selected=-1;render();
      if(stacks.every(s=>!s.length||(s.length===4&&s.every(v=>v===s[0]))))celebrate("nuts");
    }
    function render() {
      grid.replaceChildren();
      stacks.forEach((stack,i)=>{
        const b=h("button",{class:"bolt"+(selected===i?" selected":""),"aria-label":"Bolt "+(i+1),onclick:()=>choose(i)});
        b.innerHTML='<span class="bolt-rod"></span><span class="bolt-base"></span>';
        stack.forEach((v,j)=>{const nut=h("span",{class:"nut"});nut.style.setProperty("--nut",colors[v]);nut.style.bottom=(13+j*13)+"%";b.append(nut);});
        grid.append(b);
      });
      const won=stacks.every(s=>!s.length||(s.length===4&&s.every(v=>v===s[0])));
      count.textContent=won?"Sorted! · "+moves:moves+" moves";
    }
    reset.onclick=fresh;fresh();return {};
  }
}, {
  id:"bolts", name:"Match Bolts",
  mount(root) {
    root.classList.add("full-board","pet-memory");
    const grid=h("div",{class:"pet-grid"}), score=h("output",{class:"game-score"}), reset=h("button",{class:"board-tool","aria-label":"Shuffle"},"↻");
    root.append(h("div",{class:"board-tools"},score,reset),grid);
    let selected=[], removed, deck, timer;
    function fresh(){clearTimeout(timer);selected=[];removed=new Set();deck=shuffle([...Array(8).keys(),...Array(8).keys()]);render();}
    function choose(i){
      if(selected.length===2||removed.has(i)||selected.includes(i))return;
      selected.push(i);render();
      sound.play("metal",{rate:.93+deck[i]*.018});
      if(selected.length===2) timer=setTimeout(()=>{
        if(deck[selected[0]]===deck[selected[1]]){selected.forEach(j=>removed.add(j));sound.play("glass");if(removed.size===16)celebrate("bolts");}
        else sound.play("soft",{rate:.8,level:.7});
        selected=[];render();
      },450);
    }
    function render(){
      grid.replaceChildren();score.textContent=removed.size===16?"Matched!":removed.size/2+" / 8";
      deck.forEach((v,i)=>{
        const b=h("button",{class:"pet-card"+(selected.includes(i)?" flipped":""),onclick:()=>choose(i),disabled:removed.has(i),"aria-label":"Bolt "+(v+1)});
        if(removed.has(i)) b.style.visibility="hidden";
        const c=["#f0aa3e","#ec6656","#559af2","#de67bc","#8cc55e","#9f84e9","#56c5b4","#e88b55"][v];
        b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m32 4 24 14v28L32 60 8 46V18Z" fill="'+c+'"/><path d="m32 12 17 10v20L32 52 15 42V22Z" fill="#ffffff38"/><circle cx="32" cy="32" r="10" fill="#373247"/></svg>';grid.append(b);
      });
    }
    reset.onclick=fresh;fresh();return {destroy(){clearTimeout(timer);}};
  }
}, {
  id:"petdoku", name:"Petdoku",
  mount(root) {
    root.classList.add("full-board","petdoku-board");
    const grid=h("div",{class:"petdoku-grid"}), picker=h("div",{class:"pet-picker"}), score=h("output",{class:"game-score"});
    const reset=h("button",{class:"board-tool","aria-label":"New puzzle"},"↻");
    root.append(h("div",{class:"board-tools"},score,reset),grid,picker);
    let board,given,selected,types;
    function fresh(){
      types=shuffle([0,1,2,3]);board=Array.from({length:16},(_,i)=>types[(Math.floor(i/4)*2+Math.floor(i/8)+i%4)%4]);
      given=board.map(()=>true);
      // Remove only clues that leave a unique solution.
      for(const i of shuffle([...Array(16).keys()])){
        if(given.filter(v=>!v).length>=8)break;
        given[i]=false; const saved=board[i];board[i]=-1;
        if(solutions(board)!==1){given[i]=true;board[i]=saved;}
      }
      selected=-1;render();
    }
    function valid(b,i,v){
      const r=Math.floor(i/4),c=i%4;
      for(let j=0;j<16;j++)if(j!==i&&b[j]===v&&(Math.floor(j/4)===r||j%4===c||(Math.floor(Math.floor(j/4)/2)===Math.floor(r/2)&&Math.floor((j%4)/2)===Math.floor(c/2))))return false;
      return true;
    }
    function solutions(b){
      const i=b.indexOf(-1);if(i<0)return 1;
      let n=0;for(let v=0;v<4;v++)if(valid(b,i,v)){b[i]=v;n+=solutions(b);b[i]=-1;if(n>1)break;}return n;
    }
    function render(){
      grid.replaceChildren();picker.replaceChildren();
      board.forEach((v,i)=>{
        const b=h("button",{class:"petdoku-cell"+(given[i]?" clue":"")+(selected===i?" selected":""),"aria-label":"Cell "+(i+1),onclick:()=>{if(!given[i]){selected=i;render();}}});
        if(v>=0)b.innerHTML=petArt(v);grid.append(b);
      });
      for(let v=0;v<4;v++){
        const b=h("button",{class:"pet-choice","aria-label":pets[v][2],onclick:()=>{
          if(selected<0)return;
          if(valid(board,selected,v)){board[selected]=v;selected=-1;render();sound.play("wood");if(board.every(n=>n>=0))celebrate("petdoku");}
          else{score.textContent="That pet is already nearby.";sound.play("error",{level:.65});}
        }});b.innerHTML=petArt(v);picker.append(b);
      }
      picker.append(h("button",{class:"board-tool","aria-label":"Erase",onclick:()=>{if(selected>=0){board[selected]=-1;render();}}},"⌫"));
      score.textContent=board.every(v=>v>=0)?"Solved!":"Petdoku";
    }
    fresh();reset.onclick=fresh;return {};
  }
}, {
  id:"pointers", name:"Pointers"
});

Object.assign(gameArt, {
  colorwheel: ["#49406d", `<g transform="translate(120 72) rotate(-20)">
    ${["#f26e91","#f4bf4b","#68cfad","#8d8bfa"].map((c,i)=>'<path transform="rotate('+(i*90)+')" d="M0 0V-51A51 51 0 0 1 51 0Z" fill="'+c+'"/>').join('')}
    <circle r="19" fill="#49406d"/><circle cx="41" cy="-25" r="10" fill="#fff1c8"/>
    </g>`],
  stack: ["#365a70", `<g transform="translate(46 17)">
    ${["#f17a89","#f1b650","#70cbbd","#a499f3"].map((c,i)=>'<g transform="translate('+(i%2*9)+' '+(94-i*24)+')"><rect width="138" height="22" rx="5" fill="'+c+'"/><rect x="4" y="3" width="130" height="4" rx="2" fill="#ffffff50"/></g>').join('')}
    </g>`]
});
window.GAMES.push({
  id:"colorwheel",name:"Color Wheel",
  mount:root=>canvasGame(root,(ctx,size)=>{
    const colors=["#f26e91","#f4bf4b","#68cfad","#8d8bfa"];
    let angle,y,vy,score,lost,wheels,bursts;
    function reset(){angle=0;y=.65;vy=0;score=0;lost=false;bursts=[];wheels=[{y:.29,phase:0,passed:false},{y:-.18,phase:1,passed:false}];}
    function jump(){if(lost){reset();sound.play("open");return;}vy=-.43;sound.play("soft",{rate:1.18,level:.75});}
    function tint(hex,factor){
      const n=parseInt(hex.slice(1),16),c=s=>Math.min(255,Math.round(((n>>s)&255)*factor));
      return "rgb("+c(16)+","+c(8)+","+c(0)+")";
    }
    function ring(cy,phase,scale=1){
      if(scale<=.005)return;
      ctx.save();ctx.translate(180,cy);ctx.scale(scale,scale);ctx.lineCap="butt";
      function arc(radius,a,b,width,color,dy=0){
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
        ctx.arc(0,dy,radius,a,b);ctx.stroke();
      }
      arc(45,0,Math.PI*2,24,"#17132b77",9);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2-angle-phase*1.57,b=a+Math.PI/2;
        arc(45,a,b,19,tint(colors[i],.53),5);
      }
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2-angle-phase*1.57,b=a+Math.PI/2;
        const g=ctx.createLinearGradient(-35,-48,32,48);
        g.addColorStop(0,tint(colors[i],1.22));g.addColorStop(.5,colors[i]);g.addColorStop(1,tint(colors[i],.79));
        arc(45,a,b,16,g);
        arc(51,a,b,1.5,tint(colors[i],1.25));
        arc(38,a,b,1.5,tint(colors[i],.62));
      }
      ctx.restore();
    }
    function pop(w){
      const pieces=Array.from({length:28},(_,i)=>{
        const a=Math.PI*2*i/28+Math.random()*.15,s=55+Math.random()*110;
        return {x:Math.cos(a)*43,y:Math.sin(a)*43,vx:Math.cos(a)*s,vy:Math.sin(a)*s-35,
          spin:(Math.random()-.5)*16,rot:Math.random()*Math.PI,color:[...colors,"#ffe7a0","#ffffff"][i%6]};
      });
      bursts.push({y:w.y,phase:w.phase,age:0,pieces});
      sound.horn();
    }
    reset();
    return {
      pointer(type){if(type==="pointerdown")jump();},
      key(e){if(e.key===" "||e.key==="ArrowUp"){jump();return true;}return false;},
      draw(dt,H){
        if(!lost){
          angle=(angle+dt*1.65)%(Math.PI*2);vy+=dt*1.25;y+=vy*dt;
          if(y<.48){const shift=.48-y;y=.48;wheels.forEach(w=>w.y+=shift);bursts.forEach(b=>b.y+=shift);}
          for(const w of wheels){
            const rel=y-w.y;
            const side=wheelContact(w.lastRel,rel,H);
            if(!w.passed && side){
              const contact=side>0 ? Math.PI/2 : -Math.PI/2;
              const a=((contact+angle+w.phase*1.57)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
              const sector=Math.floor(a/(Math.PI/2));
              if(sector!==score%4){lost=true;sound.play("error");}
              else { w.passed=true; score++;pop(w); }
            }
            w.lastRel=rel;
          }
          wheels=wheels.filter(w=>w.y<1.1&&!w.passed);
          if(wheels.length&&wheels[wheels.length-1].y>.15)wheels.push({y:wheels[wheels.length-1].y-.47,phase:rnd(4),passed:false});
          if(y>1&&!lost){lost=true;sound.play("error");}
        }
        bursts.forEach(b=>b.age+=dt);bursts=bursts.filter(b=>b.age<.3);
        ctx.fillStyle=backdrop("#30294e");ctx.fillRect(0,0,360,H);
        for(const w of wheels)ring(w.y*H,w.phase);
        for(const b of bursts){
          const p=Math.min(1,b.age/.3);
          // A quick swell, followed by a smooth collapse.
          const scale=p<.22?1+.24*Math.sin(p/.22*Math.PI/2):1.24*(1-((p-.22)/.78)**2);
          ring(b.y*H,b.phase,scale);
          for(const c of b.pieces){
            const t=b.age;
            ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*2.5);
            ctx.translate(180+c.x+c.vx*t,b.y*H+c.y+c.vy*t+105*t*t);
            ctx.rotate(c.rot+c.spin*t);ctx.fillStyle=c.color;ctx.fillRect(-2.5,-1.5,5,3);ctx.restore();
          }
        }
        circle(ctx,180,y*H+4,13,"#1d1938");circle(ctx,180,y*H,12,tint(colors[score%4],.78));
        circle(ctx,179,y*H-2,10,colors[score%4]);circle(ctx,175,y*H-6,3,"#ffffff80");
        hud(ctx,String(score));if(lost)lostScreen(ctx,H);
      }
    };
  })
},{
  id:"stack",name:"Stack Blocks"
});

window.GAMES.push({
  id:"sand", name:"Sand Tetris"
},{
  id:"hoops",name:"Flappy Hoops",
  mount:root=>canvasGame(root,(ctx,size)=>{
    let y,vy,hoops,score,lost,elapsed;
    function reset(){y=.46;vy=0;hoops=[];score=0;lost=false;elapsed=0;}
    function jump(){if(lost){reset();sound.play("open");return;}vy=-295;sound.play("soft",{rate:1.2,level:.75});}
    reset();
    return {
      pointer(type){if(type==="pointerdown")jump();},
      key(e){if(e.key===" "||e.key==="ArrowUp"||e.key==="w"){jump();return true;}return false;},
      draw(dt,H){
        if(!lost){
          elapsed+=dt;vy+=790*dt;y+=vy*dt/H;
          if(!hoops.length||hoops[hoops.length-1].x<125)hoops.push({x:390,y:H*(.32+Math.random()*.37),passed:false});
          hoops.forEach(o=>{o.x-=155*dt;if(!o.passed&&o.x<70){o.passed=true;score++;sound.play("metal",{rate:1.15});}if(Math.abs(o.x-70)<15&&Math.abs(o.y-y*H)>Math.min(68,H*.14)-12)lost=true;});
          hoops=hoops.filter(o=>o.x>-25);if(y<0||y>1)lost=true;
          if(lost)sound.play("soft",{rate:.65,level:1.1});
        }
        ctx.fillStyle=backdrop("#5b69bc");ctx.fillRect(0,0,360,H);
        for(let i=0;i<8;i++){const x=((i*73-elapsed*15)%430+430)%430-35;circle(ctx,x,45+(i*91)%(Math.max(100,H-80)),15,"#a5a9ee55");}
        for(const o of hoops){
          const gap=Math.min(68,H*.14);
          ctx.strokeStyle="#bd6237";ctx.lineWidth=12;ctx.beginPath();ctx.ellipse(o.x+3,o.y+3,17,gap+3,0,0,Math.PI*2);ctx.stroke();
          ctx.strokeStyle="#ffb54b";ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(o.x,o.y,17,gap,0,0,Math.PI*2);ctx.stroke();
          ctx.strokeStyle="#ffe19a";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(o.x-1,o.y-1,17,gap,0,Math.PI*.9,Math.PI*1.65);ctx.stroke();
        }
        circle(ctx,70,y*H+3,14,"#554799");circle(ctx,70,y*H,14,"#ff9b37");
        ctx.save();ctx.translate(70,y*H);ctx.rotate(elapsed*3);
        ctx.strokeStyle="#a94e26";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(13,0);ctx.moveTo(0,-13);ctx.lineTo(0,13);ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,9,-1,1);ctx.stroke();ctx.restore();
        hud(ctx,String(score));if(lost)lostScreen(ctx,H);
      }
    };
  })
});

window.GAMES.push({
  id:"tower", name:"Bouncy Tower",
  mount: root=>canvasGame(root,(ctx,size)=>{
    let rotation,z,velocity,score,lost,drag,spin;
    const tau=Math.PI*2;
    const wrap=a=>((a%tau)+tau)%tau;
    const gapCenter=n=>n*1.83;
    function reset(){rotation=0;z=.08;velocity=0;score=0;lost=false;drag=null;spin=0;}
    reset();
    return {
      pointer(type,x){
        if(type==="pointerdown"){if(lost){reset();return;}drag=x;spin=x<180?-1:1;}
        if(type==="pointermove"&&drag!==null){rotation+=(x-drag)*.018;drag=x;spin=0;}
        if(type==="pointerup"||type==="pointercancel"){drag=null;spin=0;}
      },
      key(e){
        if(["ArrowLeft","a","A"].includes(e.key)){rotation-=.22;return true;}
        if(["ArrowRight","d","D"].includes(e.key)){rotation+=.22;return true;}
        if(lost&&e.key==="Enter"){reset();return true;}return false;
      },
      draw(dt,H){
        if(!lost){
          rotation+=spin*dt*2.7;
          velocity=Math.min(5,velocity+dt*5.2);
          const next=z+velocity*dt, plane=Math.floor(z)+1;
          if(next>=plane){
            const front=wrap(Math.PI/2-rotation-gapCenter(plane));
            const dist=Math.min(front,tau-front);
            if(dist<.8){z=next;score=Math.max(score,plane);sound.play("stone",{rate:1.15,level:.65});}
            else if(front>.8&&front<1.6){z=plane-.01;lost=true;sound.play("stone",{rate:.65,level:1.15});}
            else {z=plane-.015;velocity=-2.3;sound.play("woodHit",{rate:.78,level:.85});}
          }else z=next;
        }
        ctx.fillStyle=backdrop("#48346c");ctx.fillRect(0,0,360,H);
        const cy=H*.37, spacing=Math.min(74,H*.115);
        rounded(ctx,156,0,48,H,22,"#755396");
        rounded(ctx,165,0,12,H,6,"#a484c4");
        for(let n=Math.floor(z)+6;n>=Math.max(1,Math.floor(z)-2);n--){
          const y=cy+(n-z)*spacing, a=rotation+gapCenter(n);
          if(y<-60||y>H+60)continue;
          ctx.save();ctx.translate(180,y);ctx.scale(1,.32);
          ctx.strokeStyle="#342349";ctx.lineWidth=35;ctx.beginPath();ctx.arc(0,15,113,a+.8,a+tau-.8);ctx.stroke();
          ctx.strokeStyle=["#f59d43","#e75d87","#5ec6bc"][n%3];ctx.lineWidth=31;ctx.beginPath();ctx.arc(0,0,113,a+.8,a+tau-.8);ctx.stroke();
          ctx.strokeStyle="#f04d58";ctx.beginPath();ctx.arc(0,0,113,a+.8,a+1.6);ctx.stroke();
          ctx.restore();
        }
        const ballY=cy+23;
        circle(ctx,180,ballY+21,15,"#30204770");circle(ctx,180,ballY,17,"#ffe354");circle(ctx,174,ballY-6,5,"#fff4ad");
        hud(ctx,String(score));if(lost)lostScreen(ctx,H);
      }
    };
  })
},{
  id:"fruit",name:"Fruit Merge",
  mount:root=>canvasGame(root,(ctx,size)=>{
    const fruitColors=["#b880f0","#f4678c","#f54d48","#ff9c35","#f2ca40","#8ccd50","#4fb971","#3eae9d"];
    const radii=[12,17,23,29,36,44,52,61];
    let balls,held,aim,dropDelay,score,lost;
    function reset(){balls=[];held=rnd(4);aim=180;dropDelay=score=0;lost=false;}
    reset();
    return {
      pointer(type,x){
        if(lost){if(type==="pointerdown")reset();return;}
        aim=Math.max(radii[held]+12,Math.min(348-radii[held],x));
        if(type==="pointerup"&&dropDelay<=0){
          balls.push({x:aim,y:75,vx:0,vy:0,t:held,age:0});held=rnd(4);dropDelay=.45;sound.play("soft",{rate:.95});
        }
      },
      draw(dt,H){
        dropDelay=Math.max(0,dropDelay-dt);
        const floor=H-22;
        if(!lost){
          balls.forEach(b=>{b.age+=dt;b.vy+=700*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;});
          for(let iter=0;iter<3;iter++){
            for(let i=0;i<balls.length;i++){
              const a=balls[i],r=radii[a.t];
              a.x=Math.max(12+r,Math.min(348-r,a.x));
              if(a.y+r>floor){
                if(a.vy>95)sound.play("soft",{level:.65,rate:.82+a.t*.035,pan:(a.x-180)/240});
                a.y=floor-r;a.vy*=-.2;a.vx*=.93;
              }
              for(let j=i+1;j<balls.length;j++){
                const b=balls[j],rb=radii[b.t],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01;
                if(d>=r+rb)continue;
                if(a.t===b.t&&a.t<7){
                  balls.splice(j,1);a.x=(a.x+b.x)/2;a.y=(a.y+b.y)/2;a.t++;a.vy=0;score+=a.t*10;
                  sound.play("glass",{rate:.85+a.t*.07});sound.play("soft",{level:.65,rate:.9});break;
                }
                const nx=dx/d,ny=dy/d,p=(r+rb-d)*.5;
                a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p;
                const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
                if(v<0){a.vx+=v*nx*.5;a.vy+=v*ny*.5;b.vx-=v*nx*.5;b.vy-=v*ny*.5;}
              }
            }
          }
          if(balls.some(b=>b.age>1.5&&b.y-radii[b.t]<95&&Math.abs(b.vy)<30)){lost=true;sound.play("error");}
        }
        ctx.fillStyle=backdrop("#653955");ctx.fillRect(0,0,360,H);
        rounded(ctx,6,104,348,H-114,15,"#874c70");
        ctx.fillStyle="#ffcf8b80";ctx.fillRect(12,104,336,2);
        function fruit(x,y,t){
          const r=radii[t];circle(ctx,x,y+3,r,"#32233f55");circle(ctx,x,y,r,fruitColors[t]);
          circle(ctx,x-r*.35,y-r*.38,r*.19,"#ffffff65");
          circle(ctx,x-4,y+2,2,"#472941");circle(ctx,x+4,y+2,2,"#472941");
          ctx.fillStyle="#81d45d";ctx.beginPath();ctx.ellipse(x+3,y-r+1,r*.25,3,-.4,0,Math.PI*2);ctx.fill();
        }
        balls.forEach(b=>fruit(b.x,b.y,b.t));if(!lost)fruit(aim,75,held);
        hud(ctx,String(score),180,32);if(lost)lostScreen(ctx,H);
      }
    };
  })
},{
  id:"ballrun",name:"Ball Run",
  mount:root=>canvasGame(root,(ctx,size)=>{
    let x,obstacles,coins,travel,score,lost,drag;
    function reset(){x=180;obstacles=[];coins=[];travel=score=0;lost=false;drag=false;for(let i=0;i<8;i++)add(100+i*135);}
    function add(z){const lane=pick([65,180,295]);obstacles.push({x:lane,z});coins.push({x:pick([65,180,295].filter(v=>v!==lane)),z:z+50,taken:false});}
    reset();
    return {
      pointer(type,px){if(lost){if(type==="pointerdown")reset();return;}if(type==="pointerdown")drag=true;if(drag&&(type==="pointerdown"||type==="pointermove"))x=Math.max(40,Math.min(320,px));if(type==="pointerup"||type==="pointercancel")drag=false;},
      key(e){if(["ArrowLeft","a","A"].includes(e.key)){x=Math.max(40,x-25);return true;}if(["ArrowRight","d","D"].includes(e.key)){x=Math.min(320,x+25);return true;}return false;},
      draw(dt,H){
        const playerY=H*.78;
        if(!lost){travel+=dt*(170+Math.min(100,travel/60));
          for(const o of obstacles)if(Math.abs(playerY-(playerY+travel-o.z))<24&&Math.abs(x-o.x)<32){lost=true;sound.play("woodHit",{rate:.68,level:1.1});}
          for(const c of coins)if(!c.taken&&Math.abs(travel-c.z)<25&&Math.abs(x-c.x)<24){c.taken=true;score++;sound.play("bell",{rate:1.3});}
          if(obstacles.length&&obstacles[obstacles.length-1].z<travel+H+200)add(obstacles[obstacles.length-1].z+135);
          obstacles=obstacles.filter(o=>o.z>travel-H);coins=coins.filter(o=>o.z>travel-H);
        }
        const horizon=H*.12;
        function project(px,dist){
          const scale=1/(1+Math.max(-110,dist)/440);
          return [180+(px-180)*scale,horizon+(playerY-horizon)*scale,scale];
        }
        ctx.fillStyle=backdrop("#1d5e66");ctx.fillRect(0,0,360,H);
        const a=project(18,1500),b=project(342,1500),c=project(342,-100),d=project(18,-100);
        ctx.fillStyle="#278988";ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.fill();
        for(let z=Math.floor(travel/60)*60-60;z<travel+1500;z+=60){
          for(const lane of [125,232]){
            const p=project(lane,z-travel),q=project(lane,z-travel+28);
            ctx.strokeStyle="#64b9a2";ctx.lineWidth=3*p[2];ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
          }
        }
        for(const o of [...obstacles].reverse()){
          const dist=o.z-travel;if(dist< -100||dist>1500)continue;
          const [px,py,s]=project(o.x,dist);
          rounded(ctx,px-26*s,py-15*s,52*s,30*s,7*s,"#c14b49");
          rounded(ctx,px-26*s,py-20*s,52*s,26*s,6*s,"#fb7055");
          rounded(ctx,px-22*s,py-18*s,44*s,7*s,4*s,"#ffaf70");
        }
        for(const c of coins){
          const dist=c.z-travel;if(c.taken||dist< -100||dist>1500)continue;
          const [px,py,s]=project(c.x,dist);circle(ctx,px,py,10*s,"#ffd34c");
        }
        circle(ctx,x,playerY+13,20,"#184d5670");circle(ctx,x,playerY,19,"#a792ff");circle(ctx,x-6,playerY-7,6,"#ded2ff");
        hud(ctx,String(score));if(lost)lostScreen(ctx,H);
      }
    };
  })
});
