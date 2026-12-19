"use strict";

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
};
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[rnd(a.length)];

window.GAMES = [

/* ---------------- 3. 2048 ---------------- */
{ id: "g2048", name: "2048" },

/* ---------------- 4. minesweeper ---------------- */
{ id: "mines", name: "Minesweeper" },

/* ---------------- 5. memory ---------------- */
{ id: "memory", name: "Memory" },

/* ---------------- 7. word guess ---------------- */
{ id: "wordguess", name: "Word Guess" },

/* ---------------- 8. connect 4 ---------------- */
{
  id: "connect4", name: "Connect 4",
  mount(root) {
    const COLS = 7, ROWS = 6;
    let board = [], over = false, turn = 1, aiTimer;
    const status = h("div", { class: "status" });
    const grid = h("div", { class: "c4-grid" });
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const el = h("button", { class: "c4-cell" });
      el.addEventListener("click", () => drop(c));
      cells.push(el);
      grid.append(el);
    }
    root.append(status, grid, h("button", { class: "btn", onclick: reset }, "new game"));

    const idx = (r, c) => r * COLS + c;

    function reset() {
      clearTimeout(aiTimer);
      board = Array(ROWS * COLS).fill(0);
      over = false; turn = 1;
      render();
      status.textContent = "red to move";
    }

    function drop(c) {
      if (over || turn !== 1) return;
      let placed = -1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (!board[idx(r, c)]) { board[idx(r, c)] = turn; placed = r; break; }
      }
      if (placed < 0) return;
      render();
      sound.play("woodHit",{pan:(c-3)/5});
      if (wins(placed, c, turn)) { over = true; status.textContent = (turn === 1 ? "red" : "yellow") + " wins."; return; }
      if (board.every(v => v)) { over = true; status.textContent = "draw."; return; }
      turn = turn === 1 ? 2 : 1;
      status.textContent = (turn === 1 ? "red" : "yellow") + " to move";
      if (turn === 2) aiTimer = setTimeout(ai, 260);
    }

    function ai() {
      if (over || turn !== 2) return;
      const open = [];
      for (let c = 0; c < COLS; c++) if (!board[idx(0, c)]) open.push(c);
      if (!open.length) return;
      for (const c of open) {
        const r = lowest(c);
        board[idx(r, c)] = 2;
        if (wins(r, c, 2)) { render(); sound.play("woodHit",{pan:(c-3)/5}); over = true; status.textContent = "yellow wins."; return; }
        board[idx(r, c)] = 0;
      }
      for (const c of open) {
        const r = lowest(c);
        board[idx(r, c)] = 1;
        if (wins(r, c, 1)) { board[idx(r, c)] = 2; render(); sound.play("woodHit",{pan:(c-3)/5}); turn = 1; status.textContent = "red to move"; return; }
        board[idx(r, c)] = 0;
      }
      const c = pick(open);
      board[idx(lowest(c), c)] = 2;
      render();
      sound.play("woodHit",{pan:(c-3)/5});
      turn = 1;
      status.textContent = "red to move";
    }

    const lowest = c => { for (let r = ROWS - 1; r >= 0; r--) if (!board[idx(r, c)]) return r; return -1; };

    function wins(r, c, who) {
      const dirs = [[0,1],[1,0],[1,1],[1,-1]];
      for (const [dr, dc] of dirs) {
        let n = 1;
        for (const s of [1, -1]) {
          let rr = r + dr * s, cc = c + dc * s;
          while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[idx(rr, cc)] === who) { n++; rr += dr * s; cc += dc * s; }
        }
        if (n >= 4) return true;
      }
      return false;
    }

    function render() {
      board.forEach((v, i) => { cells[i].className = "c4-cell" + (v === 1 ? " p1" : v === 2 ? " p2" : ""); });
    }

    reset();
    return { destroy() { clearTimeout(aiTimer); } };
  }
},

/* ---------------- 9. simon ---------------- */
{
  id: "simon", name: "Simon",
  mount(root) {
    const pads = [
      { key: "g", freq: 392, cls: "g" },
      { key: "r", freq: 330, cls: "r" },
      { key: "y", freq: 494, cls: "y" },
      { key: "b", freq: 262, cls: "b" },
    ];
    let seq = [], step = 0, playing = false, dead = false;
    const status = h("div", { class: "status" }, "watch, then repeat");
    const grid = h("div", { class: "simon-grid" });
    const els = pads.map(p => {
      const b = h("button", { class: "simon-pad " + p.cls, "aria-label": ({g:"Green", r:"Red", y:"Yellow", b:"Blue"})[p.cls] });
      b.addEventListener("click", () => press(p));
      grid.append(b);
      return b;
    });
    const startButton = h("button", { class: "btn", onclick: start }, "Start");
    root.append(status, grid, startButton);

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let timers = [];

    function tone(freq, ms) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type="sine";o.frequency.value = freq;
      o.connect(g); g.connect(audioOutput(ctx));
      const t=ctx.currentTime, duration=ms/1000;
      g.gain.setValueAtTime(0.001,t);
      g.gain.exponentialRampToValueAtTime(0.18,t+.012);
      g.gain.setValueAtTime(.13,t+duration*.65);
      g.gain.exponentialRampToValueAtTime(.001,t+duration);
      o.onended=()=>{o.disconnect();g.disconnect();};
      o.start();
      o.stop(t+duration+.01);
    }

    function flash(i, ms) {
      els[i].classList.add("lit");
      tone(pads[i].freq, ms);
      timers.push(setTimeout(() => els[i].classList.remove("lit"), ms));
    }

    async function show() {
      playing = true;
      status.textContent = "watch…";
      for (let i = 0; i < seq.length; i++) {
        flash(seq[i], 380);
        await sleep(560);
      }
      playing = false;
      step = 0;
      status.textContent = "your turn — " + seq.length + " long";
    }

    function start() {
      if (playing) return;
      ctx.resume();
      startButton.disabled = true;
      seq = [rnd(4)];
      dead = false;
      show();
    }

    function press(p) {
      if (playing || dead) return;
      if (!seq.length) { start(); return; }
      const i = pads.indexOf(p);
      flash(i, 220);
      if (seq[step] !== i) {
        dead = true;
        startButton.disabled = false;
        status.textContent = "wrong — reached " + (seq.length - 1) + ". tap start.";
        return;
      }
      step++;
      if (step === seq.length) {
        status.textContent = "good — next round";
        seq.push(rnd(4));
        playing = true;
        setTimeout(show, 700);
      }
    }

    return {
      pause() { ctx.suspend().catch(() => {}); },
      resume() { ctx.resume().catch(() => {}); },
      destroy() {
        timers.forEach(clearTimeout);
        ctx.close();
      }
    };
  }
},

/* ---------------- 10. reaction ---------------- */
{ id: "reaction", name: "Reaction" },

/* ---------------- 17. snake ---------------- */
{ id: "snake", name: "Snake" },
];
