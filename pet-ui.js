"use strict";

/* ==========================================================================
   PETDOKU — a cozy logic puzzle (Star Battle / Queens style, one pet per
   row, column and colored region, with no touching pets — not even diagonally).

   Embeddable: drop `<div id="petdoku-app"></div>` in any page and include
       pet-engine.js   (board generator + human-style logic hints)
       pet-ui.js       (this file — self-contained UI, styles are in pet-ui.css
                        and also bundled in upgrades.css)
   The script auto-mounts on #petdoku-app. You can also call
       const game = mountPetdoku(container, { level: 1, embedded: true });
       game.destroy();   // clean up timers + listeners
   level: 0 = Easy (5×5), 1 = Medium (6×6), 2 = Hard (8×8).

   Inputs
     · Tap / click ............ cycle empty → X → empty (never overwrites a pet)
     · Tap-drag ............... paint X; starting on an X erases instead
     · Double-tap / double-click, right-click, or long-press (400 ms) ... place pet
     · Toolbar ................ Undo · Clear · Hint · Auto-X
     · Theme chips ............ Kittens 🐱 · Puppies 🐶 · Hamsters 🐹
   ========================================================================== */

(function () {
  // ---- Palettes & art -----------------------------------------------------
  const REGION_COLORS = ["#cfe6c8", "#f6d5bd", "#c4e1ec", "#d9cdf0", "#f4e6b0", "#f2c8d5", "#c2e4d8", "#e7d5bf"];
  const CONFETTI = ["#f6a4c3", "#ffd36a", "#9ed8c3", "#b59bff", "#ff9f7a", "#8fd3f4", "#f8b06a"];
  const PETS = [
    { name: "Kittens", emoji: "🐱" },
    { name: "Puppies", emoji: "🐶" },
    { name: "Hamsters", emoji: "🐹" }
  ];
  const FACE = [
    // Kitten
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="M20 43 15 13 41 30Z" fill="#f2ab5e"/><path d="M24 37 22 21 35 30Z" fill="#ffc6c6"/>' +
      '<path d="M80 43 85 13 59 30Z" fill="#f2ab5e"/><path d="M76 37 78 21 65 30Z" fill="#ffc6c6"/>' +
      '<ellipse cx="50" cy="58" rx="36" ry="31" fill="#f8bd72"/>' +
      '<path d="M43 31q1 9-2 13M50 29q0 9 0 13M57 31q-1 9 2 13" stroke="#e39a4a" stroke-width="3.6" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="50" cy="70" rx="18" ry="12" fill="#fff3df"/>' +
      '<ellipse cx="35" cy="55" rx="4.6" ry="6.4" fill="#3b2f36"/><circle cx="36.6" cy="52.6" r="1.7" fill="#fff"/>' +
      '<ellipse cx="65" cy="55" rx="4.6" ry="6.4" fill="#3b2f36"/><circle cx="66.6" cy="52.6" r="1.7" fill="#fff"/>' +
      '<path d="M45.5 63.5h9l-4.5 5Z" fill="#e57b8c"/>' +
      '<path d="M50 68.5q-4 5-8 1.5M50 68.5q4 5 8 1.5" stroke="#7a4b45" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<g stroke="#cf9358" stroke-width="1.8" stroke-linecap="round"><path d="M26 64 12 61M26 69 12 70M74 64 88 61M74 69 88 70"/></g>' +
      '<ellipse cx="26" cy="66" rx="5.5" ry="3.2" fill="#ff9aa2" opacity=".55"/><ellipse cx="74" cy="66" rx="5.5" ry="3.2" fill="#ff9aa2" opacity=".55"/>' +
    '</svg>',
    // Puppy
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<ellipse cx="15" cy="52" rx="12" ry="25" transform="rotate(14 15 52)" fill="#9c6a42"/>' +
      '<ellipse cx="85" cy="52" rx="12" ry="25" transform="rotate(-14 85 52)" fill="#9c6a42"/>' +
      '<ellipse cx="50" cy="55" rx="34" ry="32" fill="#e9b877"/>' +
      '<path d="M50 24q-11 2-15 17 8-5 15-4 7-1 15 4-4-15-15-17Z" fill="#f7dcae" opacity=".85"/>' +
      '<ellipse cx="50" cy="68" rx="22" ry="17" fill="#fff0d6"/>' +
      '<ellipse cx="37" cy="50" rx="4.8" ry="6.4" fill="#3a2b2b"/><circle cx="38.6" cy="47.6" r="1.8" fill="#fff"/>' +
      '<ellipse cx="63" cy="50" rx="4.8" ry="6.4" fill="#3a2b2b"/><circle cx="64.6" cy="47.6" r="1.8" fill="#fff"/>' +
      '<ellipse cx="50" cy="62" rx="6.6" ry="4.8" fill="#3a2b2b"/><ellipse cx="48" cy="60.4" rx="2" ry="1.2" fill="#ffffff88"/>' +
      '<path d="M50 67v4M50 71q-5 5-9 1M50 71q5 5 9 1" stroke="#6d4a3a" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M47 74q3 7 8 2" stroke="#f07c8a" stroke-width="4.5" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="25" cy="62" rx="5" ry="3" fill="#f08f95" opacity=".42"/><ellipse cx="75" cy="62" rx="5" ry="3" fill="#f08f95" opacity=".42"/>' +
    '</svg>',
    // Hamster
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle cx="24" cy="29" r="11" fill="#efc469"/><circle cx="24" cy="29" r="5.5" fill="#ffc6c6"/>' +
      '<circle cx="76" cy="29" r="11" fill="#efc469"/><circle cx="76" cy="29" r="5.5" fill="#ffc6c6"/>' +
      '<ellipse cx="50" cy="58" rx="37" ry="32" fill="#f6d27f"/>' +
      '<ellipse cx="50" cy="70" rx="26" ry="19" fill="#fff4e2"/>' +
      '<ellipse cx="34" cy="52" rx="4.8" ry="6.2" fill="#3b2e2c"/><circle cx="35.6" cy="49.8" r="1.8" fill="#fff"/>' +
      '<ellipse cx="66" cy="52" rx="4.8" ry="6.2" fill="#3b2e2c"/><circle cx="67.6" cy="49.8" r="1.8" fill="#fff"/>' +
      '<ellipse cx="50" cy="62" rx="4.6" ry="3.4" fill="#e27d8c"/>' +
      '<path d="M50 65v3M50 68q-4 4-7 1M50 68q4 4 7 1" stroke="#7c5544" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="24" cy="64" rx="7" ry="4.5" fill="#ff9f9f" opacity=".55"/><ellipse cx="76" cy="64" rx="7" ry="4.5" fill="#ff9f9f" opacity=".55"/>' +
      '<g fill="#e5a94f"><ellipse cx="28" cy="84" rx="7" ry="4.5"/><ellipse cx="72" cy="84" rx="7" ry="4.5"/></g>' +
    '</svg>'
  ];
  const HEART_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path class="pet-heart-bg" d="M12 21C7.2 17.4 2 13.4 2 8.6 2 5.5 4.4 3.2 7.4 3.2c1.8 0 3.5 1 4.6 2.6 1.1-1.6 2.8-2.6 4.6-2.6C19.6 3.2 22 5.5 22 8.6c0 4.8-5.2 8.8-10 12.4Z"/>' +
      '<path class="pet-heart-crack" pathLength="1" d="M12.4 4.6 10 9.4l3.2 2.6-2.8 3.2 1.8 3.4"/>' +
    '</svg>';
  const X_SVG = '<svg class="pet-x" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 5l14 14"/><path pathLength="1" d="M19 5 5 19"/></svg>';
  const DIFF = ["Easy", "Medium", "Hard"];
  const SIZES = [5, 6, 8];

  const safeSound = (name, opts) => {
    try { if (typeof sound !== "undefined" && sound && sound.play) sound.play(name, opts); } catch (_) {}
  };
  const rain = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; };

  // ---- Mount ----------------------------------------------------------------
  function mountPetdoku(root, options) {
    options = options || {};
    const embedded = !!options.embedded;
    const levelOf = () => {
      const raw = options.level !== undefined ? options.level : (typeof gameLevel === "function" ? gameLevel() : 1);
      return Math.max(0, Math.min(2, Number(raw) || 0));
    };

    root.classList.add("full-board", "pet-puzzle");
    root.classList.toggle("pet-embedded", embedded);

    // --- Static chrome (built once; cells rebuilt per puzzle) ---
    const heartsEl = h("div", { class: "pet-hearts", "aria-label": "3 hearts" });
    const heartEls = rain(3).map((k) => {
      const el = h("span", { class: "pet-heart" });
      el.innerHTML = HEART_SVG;
      heartsEl.append(el);
      return el;
    });
    const hud = h("output", { class: "game-score pet-progress", "aria-live": "polite" }, "0 / 6 pets");
    const top = h("div", { class: "pet-top" }, heartsEl, hud);

    const wrap = h("div", { class: "pet-board-wrap" });
    const board = h("div", { class: "pet-regions", role: "group", "aria-label": "Petdoku board" });
    const shimmer = h("div", { class: "pet-shimmer", "aria-hidden": "true" });
    wrap.append(board, shimmer);

    const makeTool = (label, text, aria, onclick) => {
      const b = h("button", { class: "board-tool pet-tool", type: "button", "aria-label": aria, onclick });
      b.append(h("span", { class: "pet-tool-label" }, text));
      b.title = aria;
      return b;
    };
    const undo = makeTool("Undo", "↶ Undo", "Undo", () => doUndo());
    const clear = makeTool("Clear", "Clear", "Clear board", () => doClear());
    const hint = makeTool("Hint", "💡 Hint", "Hint", () => doHint());
    const auto = makeTool("Auto X", "Auto X", "Toggle automatic X marks", () => { autoX = !autoX; updateHud(); });
    auto.setAttribute("aria-pressed", "true");
    const toolbar = h("div", { class: "pet-toolbar board-tools" }, undo, clear, hint, auto);

    const themesEl = h("div", { class: "pet-themes", role: "group", "aria-label": "Pet theme" });
    const themeBtns = PETS.map((p, k) => {
      const b = h("button", { class: "pet-theme", type: "button", "aria-pressed": String(k === 0), onclick: () => setTheme(k) });
      b.append(h("span", { class: "pet-theme-emoji" }, p.emoji), h("span", { class: "pet-theme-name" }, p.name));
      themesEl.append(b);
      return b;
    });

    const toast = h("div", { class: "pet-toast", role: "status", "aria-live": "polite" });
    const modal = h("div", { class: "pet-modal", hidden: true });
    const fx = h("div", { class: "pet-fx", "aria-hidden": "true" });

    if (embedded) {
      const head = h("div", { class: "pet-head" },
        h("div", { class: "pet-brand" }, h("span", { class: "pet-brand-mark" }, "🐾"), "Petdoku"),
        top);
      root.append(head);
    } else {
      root.append(top);
    }
    root.append(wrap, toolbar, themesEl, toast, fx, modal);

    // --- State ---
    let level = levelOf();
    let n = SIZES[level];
    let puzzle = null;
    let marks = [];
    let cellsMeta = []; // { mark } last rendered logical value per cell ("","x","auto","pet")
    let buttons = [];
    let history = [];
    let hearts = 3;
    let autoX = true;
    let themeId = 0;
    let ended = false;
    let started = 0;
    let gesture = null;
    let holdTimer = 0, lastTap = null, lastLong = null;
    let toastTimer = 0, hintTimer = 0, errorTimer = 0, modalTimer = 0, loseTimer = 0;
    const extraTimers = new Set();

    const after = (fn, ms) => {
      const id = setTimeout(() => { extraTimers.delete(id); fn(); }, ms);
      extraTimers.add(id);
      return id;
    };
    const clearTimers = () => {
      clearTimeout(holdTimer); clearTimeout(toastTimer); clearTimeout(hintTimer);
      clearTimeout(errorTimer); clearTimeout(modalTimer); clearTimeout(loseTimer);
      for (const id of extraTimers) clearTimeout(id);
      extraTimers.clear();
    };

    // --- Helpers ---
    const placed = () => {
      const out = [];
      for (let i = 0; i < marks.length; i++) if (marks[i] === "pet") out.push(i);
      return out;
    };
    const effective = (i) => {
      if (marks[i]) return marks[i];
      if (autoX) {
        const pets = placed();
        for (const p of pets) if (petConflict(p, i, n, puzzle.regions)) return "auto";
      }
      return "";
    };
    const snapshot = () => {
      history.push({ marks: marks.slice(), hearts });
      if (history.length > 250) history.shift();
    };
    const diffName = () => DIFF[level];
    const formatTime = (ms) => {
      const s = Math.max(0, Math.round(ms / 1000));
      return s >= 60 ? Math.floor(s / 60) + "m " + String(s % 60).padStart(2, "0") + "s" : s + "s";
    };

    // --- Rendering ---
    function updateHud() {
      const pets = placed().length;
      hud.textContent = pets + " / " + n + " pets";
      hud.setAttribute("aria-label", hearts + " hearts, " + pets + " of " + n + " pets placed");
      heartsEl.setAttribute("aria-label", hearts + " of 3 hearts left");
      heartEls.forEach((el, k) => el.classList.toggle("lost", k >= hearts));
      undo.disabled = !history.length || ended;
      clear.disabled = ended || !marks.some((m) => m);
      hint.disabled = ended;
      auto.setAttribute("aria-pressed", String(autoX));
      auto.classList.toggle("is-on", autoX);
      themeBtns.forEach((b, k) => b.setAttribute("aria-pressed", String(k === themeId)));
    }

    function updateCell(i, opts) {
      const opts2 = opts || {};
      const b = buttons[i];
      if (!b) return;
      const m = effective(i);
      const prev = cellsMeta[i].mark;
      if (m === prev && !opts2.force) return;
      cellsMeta[i].mark = m;
      b.classList.remove("empty", "x", "auto", "pet");
      b.classList.add(m || "empty");
      if (m === "pet") {
        if (prev !== "pet" || opts2.force) {
          b.parts.face.innerHTML = FACE[themeId];
          b.parts.face.classList.remove("breathe");
          b.parts.x.innerHTML = "";
          // retrigger pop animation
          b.classList.remove("pet-pop");
          void b.offsetWidth;
          b.classList.add("pet-pop");
          after(() => b.classList.remove("pet-pop"), 420);
        }
      } else {
        if (prev === "pet") {
          b.parts.face.innerHTML = "";
          b.classList.remove("pet-pop", "pet-victory", "pet-swap");
        }
        if (m === "x" || m === "auto") {
          if (!b.parts.x.firstChild) b.parts.x.innerHTML = X_SVG;
        } else {
          b.parts.x.innerHTML = "";
        }
      }
      b.setAttribute("aria-label", "Row " + (Math.floor(i / n) + 1) + ", column " + (i % n + 1) + (m === "pet" ? ", pet" : m === "x" ? ", marked empty" : m === "auto" ? ", ruled out" : ""));
    }

    function renderAll(force) {
      for (let i = 0; i < n * n; i++) updateCell(i, { force: !!force });
      updateHud();
    }

    function layoutRegions() {
      buttons.forEach((b, i) => {
        const x = i % n, y = Math.floor(i / n), r = puzzle.regions[i];
        b.style.setProperty("--region", REGION_COLORS[r % REGION_COLORS.length]);
        const sides = [["top", y === 0, i - n], ["right", x === n - 1, i + 1], ["bottom", y === n - 1, i + n], ["left", x === 0, i - 1]];
        for (const [side, edge, j] of sides) {
          const thick = edge || puzzle.regions[j] !== r;
          b.style.setProperty("--b-" + side, thick ? "3px" : "1px");
          b.style.setProperty("--c-" + side, thick ? "#a8988a" : "#e4d9cc");
        }
      });
    }

    function buildBoard() {
      board.replaceChildren();
      board.style.setProperty("--pet-n", String(n));
      buttons = [];
      cellsMeta = [];
      for (let i = 0; i < n * n; i++) {
        const b = h("button", { class: "pet-region empty", type: "button" });
        b.dataset.petCell = String(i);
        const xSlot = h("span", { class: "pet-x-slot" });
        const face = h("span", { class: "pet-face" });
        b.append(xSlot, face);
        b.parts = { x: xSlot, face };
        b.addEventListener("pointerdown", (e) => down(e, i));
        b.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          if (ended) return;
          if (lastLong && lastLong.i === i && performance.now() - lastLong.t < 800) return; // already placed by long-press
          place(i);
        });
        b.addEventListener("click", (e) => {
          if (!ended && e.detail === 0) toggle(i); // keyboard activation only
        });
        buttons.push(b);
        cellsMeta.push({ mark: "" });
        board.append(b);
      }
      layoutRegions();
    }

    // --- Game setup ---
    function fresh() {
      clearTimers();
      holdTimer = toastTimer = hintTimer = errorTimer = modalTimer = loseTimer = 0;
      gesture = null; lastTap = null; lastLong = null;
      level = levelOf();
      n = SIZES[level];
      let attempts = 0;
      puzzle = makePetBoard(n);
      while (!puzzle && attempts++ < 80) puzzle = makePetBoard(n);
      if (!puzzle) puzzle = makePetBoard(5) || { n: 5, regions: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4], solution: [0, 6, 12, 18, 24] };
      n = puzzle.n;
      marks = Array(n * n).fill("");
      history = [];
      hearts = 3;
      ended = false;
      started = performance.now();
      modal.hidden = true;
      wrap.classList.remove("pet-solved");
      toast.textContent = "";
      fx.replaceChildren();
      heartEls.forEach((el) => el.classList.remove("lost", "crack"));
      buildBoard();
      renderAll();
    }

    // --- Actions ---
    function toggle(i) {
      if (ended || marks[i] === "pet") return;
      snapshot();
      marks[i] = marks[i] === "x" ? "" : "x";
      updateCell(i);
      updateHud();
      safeSound(marks[i] ? "soft" : "click", { level: .4, rate: marks[i] ? 1.5 : 1.1 });
    }

    function paint(i, value) {
      if (i < 0 || i >= n * n || ended) return;
      if (marks[i] === "pet" || marks[i] === value) return;
      if (!gesture || !gesture.snapshotted) {
        snapshot();
        if (gesture) gesture.snapshotted = true;
      }
      marks[i] = value;
      updateCell(i);
      updateHud();
    }

    function spawnBurst(i) {
      const rootRect = root.getBoundingClientRect ? root.getBoundingClientRect() : null;
      const cellRect = buttons[i] && buttons[i].getBoundingClientRect ? buttons[i].getBoundingClientRect() : null;
      if (!rootRect || !cellRect || !cellRect.width) return;
      const cx = cellRect.left - rootRect.left + cellRect.width / 2;
      const cy = cellRect.top - rootRect.top + cellRect.height / 2;
      const count = 12;
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 2 + Math.random() * .45;
        const dist = cellRect.width * (.42 + Math.random() * .5);
        const p = h("span", { class: "pet-particle" });
        p.style.setProperty("--x", cx.toFixed(1) + "px");
        p.style.setProperty("--y", cy.toFixed(1) + "px");
        p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
        p.style.setProperty("--dy", (Math.sin(ang) * dist - 6).toFixed(1) + "px");
        p.style.setProperty("--c", CONFETTI[k % CONFETTI.length]);
        p.style.setProperty("--s", (5 + Math.random() * 5).toFixed(1) + "px");
        p.style.setProperty("--rot", (Math.random() * 220 - 110).toFixed(0) + "deg");
        fx.append(p);
      }
      after(() => {
        const parts = fx.querySelectorAll ? fx.querySelectorAll(".pet-particle") : [];
        for (const p of parts) p.remove();
      }, 760);
    }

    function place(i) {
      if (ended || i < 0 || i >= n * n) return;
      if (marks[i] === "pet") return;
      clearTimeout(holdTimer); holdTimer = 0;
      snapshot();
      const bad = !puzzle.solution.includes(i) || placed().some((p) => petConflict(p, i, n, puzzle.regions));
      if (bad) {
        marks[i] = "x";
        hearts--;
        updateCell(i);
        renderAll();
        const b = buttons[i];
        b.classList.remove("hinted");
        b.classList.remove("pet-error");
        void b.offsetWidth;
        b.classList.add("pet-error");
        clearTimeout(errorTimer);
        errorTimer = setTimeout(() => { b.classList.remove("pet-error"); }, 560);
        // Crack the heart that was just lost.
        const lostHeart = heartEls[hearts];
        if (lostHeart) {
          lostHeart.classList.remove("crack");
          void lostHeart.offsetWidth;
          lostHeart.classList.add("crack");
        }
        safeSound("error", { level: .7 });
        if (hearts <= 0) {
          ended = true;
          updateHud();
          loseTimer = setTimeout(() => { if (ended && hearts <= 0) showLoseModal(); }, 480);
        }
        return;
      }
      const before = placed();
      marks[i] = "pet";
      buttons[i].classList.remove("hinted");
      updateCell(i);
      renderAll();
      spawnBurst(i);
      // Soft wave through the row, column and region that are now settled.
      const px = i % n, py = Math.floor(i / n), r = puzzle.regions[i];
      for (let j = 0; j < n * n; j++) {
        const x = j % n, y = Math.floor(j / n);
        const wasCovered = before.some((p) => (p % n === px && x === px) || (Math.floor(p / n) === py && y === py) || (puzzle.regions[p] === r && puzzle.regions[j] === r));
        if (!wasCovered && ((x === px) || (y === py) || puzzle.regions[j] === r)) {
          buttons[j].classList.add("pet-sweep");
          buttons[j].style.setProperty("--pet-delay", (Math.abs(x - px) + Math.abs(y - py)) * 26 + "ms");
          after(() => buttons[j] && buttons[j].classList.remove("pet-sweep"), 620);
        }
      }
      safeSound("soft", { level: .55, rate: 1.35 });
      if (placed().length === n) finish(true);
    }

    function doUndo() {
      if (ended || !history.length) return;
      const s = history.pop();
      marks = s.marks;
      hearts = s.hearts;
      buttons.forEach((b, i) => {
        b.classList.remove("pet-error", "hinted", "pet-victory", "pet-pop", "pet-swap", "pet-sweep");
        cellsMeta[i].mark = "";
      });
      wrap.classList.remove("pet-solved");
      fx.replaceChildren();
      heartEls.forEach((el) => el.classList.remove("crack"));
      renderAll(true);
      safeSound("click", { level: .35, rate: .9 });
    }

    function doClear() {
      if (ended || !marks.some((m) => m)) return;
      snapshot();
      marks = Array(n * n).fill("");
      buttons.forEach((b) => b.classList.remove("hinted", "pet-error", "pet-victory", "pet-pop"));
      renderAll();
      safeSound("soft", { level: .4, rate: .8 });
    }

    function say(message, cell) {
      clearTimeout(toastTimer); clearTimeout(hintTimer);
      toast.textContent = message;
      toast.classList.remove("show");
      void toast.offsetWidth;
      toast.classList.add("show");
      buttons.forEach((b) => b.classList.remove("hinted"));
      if (cell >= 0 && buttons[cell]) {
        buttons[cell].classList.add("hinted");
        hintTimer = setTimeout(() => { buttons[cell] && buttons[cell].classList.remove("hinted"); toast.classList.remove("show"); }, 3200);
      }
      toastTimer = setTimeout(() => { toast.classList.remove("show"); }, 3600);
    }

    function doHint() {
      if (ended) return;
      const pets = placed();
      let step = null;
      try { step = petLogic(puzzle.regions, n, pets).steps.find((s) => !pets.includes(s.cell)); } catch (_) {}
      if (step) {
        say(step.reason + " The glowing cell is a safe bet — double-tap or hold it.", step.cell);
        safeSound("click", { level: .5, rate: 1.2 });
      } else if (puzzle.solution) {
        const cell = puzzle.solution.find((c) => !pets.includes(c));
        if (cell !== undefined) say("Look closely at the glowing cell — it must hold a pet.", cell);
      }
    }

    function setTheme(k) {
      if (themeId === k) return;
      themeId = k;
      buttons.forEach((b, i) => {
        if (marks[i] === "pet") {
          b.parts.face.innerHTML = FACE[themeId];
          b.classList.remove("pet-swap");
          void b.offsetWidth;
          b.classList.add("pet-swap");
        }
      });
      updateHud();
      safeSound("click", { level: .4, rate: 1.25 });
    }

    // --- Victory / defeat ---
    function confettiRain() {
      const count = 72;
      for (let k = 0; k < count; k++) {
        const piece = h("span", { class: "pet-confetti" });
        piece.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
        piece.style.setProperty("--dx", (Math.random() * 120 - 60).toFixed(0) + "px");
        piece.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
        piece.style.setProperty("--delay", (Math.random() * .45).toFixed(2) + "s");
        piece.style.setProperty("--dur", (1.6 + Math.random() * 1.1).toFixed(2) + "s");
        piece.style.setProperty("--c", CONFETTI[k % CONFETTI.length]);
        piece.style.setProperty("--w", (6 + Math.random() * 6).toFixed(0) + "px");
        piece.style.setProperty("--h", (9 + Math.random() * 8).toFixed(0) + "px");
        fx.append(piece);
      }
      after(() => { fx.replaceChildren(); }, 3400);
    }

    function finish(win) {
      ended = true;
      clearTimeout(holdTimer); clearTimeout(loseTimer);
      clearTimeout(toastTimer); clearTimeout(hintTimer); toastTimer = hintTimer = 0;
      toast.classList.remove("show"); toast.textContent = "";
      buttons.forEach((b) => b.classList.remove("hinted"));
      updateHud();
      if (!win) { showLoseModal(); return; }
      wrap.classList.add("pet-solved");
      const order = placed().slice().sort((a, b) => a - b);
      order.forEach((cell, k) => {
        const b = buttons[cell];
        b.classList.add("pet-victory");
        b.style.setProperty("--pet-delay", (k * 60) + "ms");
      });
      confettiRain();
      safeSound("confirm", { level: .75 });
      try { if (typeof celebrate === "function") celebrate("petdoku"); } catch (_) {}
      const elapsed = performance.now() - started;
      modalTimer = setTimeout(() => { if (ended) showWinModal(elapsed); }, 1050);
    }

    function showWinModal(elapsed) {
      const stat = (value, label) => h("div", { class: "pet-stat" }, h("b", {}, value), h("small", {}, label));
      const card = h("section", { class: "pet-modal-card pet-win-card", role: "dialog", "aria-label": "Puzzle solved" },
        h("div", { class: "pet-modal-pets", "aria-hidden": "true" }, FACE[themeId], FACE[themeId]),
        h("h2", {}, "Puzzle Solved!"),
        h("p", { class: "pet-modal-sub" }, "Every pet found its cozy spot."),
        h("div", { class: "pet-modal-stats" },
          stat(formatTime(elapsed), "Time"),
          stat(diffName() + " · " + n + "×" + n, "Difficulty")),
        h("button", { class: "setup-start pet-modal-btn", type: "button", onclick: () => fresh() }, "Next puzzle"));
      modal.replaceChildren(card);
      modal.hidden = false;
    }

    function showLoseModal() {
      const card = h("section", { class: "pet-modal-card pet-lose-card", role: "dialog", "aria-label": "Out of hearts" },
        h("div", { class: "pet-modal-broken", "aria-hidden": "true" }, "💔"),
        h("h2", {}, "Out of Hearts"),
        h("p", { class: "pet-modal-sub" }, "No worries — every puzzler deserves a cozy fresh start."),
        h("button", { class: "setup-start pet-modal-btn", type: "button", onclick: () => fresh() }, "Retry"));
      modal.replaceChildren(card);
      modal.hidden = false;
    }

    // --- Pointer gestures (tap, drag-paint, double-tap, long-press) ---
    function cellFromEvent(e) {
      if (typeof document.elementFromPoint === "function") {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const hit = el && el.closest ? el.closest("[data-pet-cell]") : null;
        if (hit) return Number(hit.dataset.petCell);
      }
      return -1;
    }

    function down(e, i) {
      if (ended) return;
      if (e.button > 0) return;
      if (e.preventDefault) e.preventDefault();
      clearTimeout(holdTimer);
      gesture = { i, x: e.clientX || 0, y: e.clientY || 0, drag: false, long: false, erase: marks[i] === "x", visited: new Set([i]), snapshotted: false };
      holdTimer = setTimeout(() => {
        if (gesture && !gesture.drag && !gesture.long) {
          gesture.long = true;
          lastLong = { i, t: performance.now() };
          place(i);
          if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
        }
      }, 400);
      if (board.setPointerCapture && e.pointerId !== undefined) { try { board.setPointerCapture(e.pointerId); } catch (_) {} }
    }

    function move(e) {
      if (!gesture || gesture.long || ended) return;
      const dx = (e.clientX || 0) - gesture.x, dy = (e.clientY || 0) - gesture.y;
      if (!gesture.drag && Math.hypot(dx, dy) > 7) {
        clearTimeout(holdTimer);
        gesture.drag = true;
        paint(gesture.i, gesture.erase ? "" : "x");
      }
      if (!gesture.drag) return;
      const i = cellFromEvent(e);
      if (i >= 0 && !gesture.visited.has(i)) {
        gesture.visited.add(i);
        paint(i, gesture.erase ? "" : "x");
      }
    }

    function up() {
      clearTimeout(holdTimer); holdTimer = 0;
      if (!gesture) return;
      const g = gesture;
      gesture = null;
      if (g.drag || g.long || ended) return;
      const now = performance.now();
      if (lastTap && lastTap.i === g.i && now - lastTap.t < 320) {
        lastTap = null;
        place(g.i);
      } else {
        toggle(g.i);
        lastTap = { i: g.i, t: now };
      }
    }

    function cancel() {
      clearTimeout(holdTimer); holdTimer = 0;
      gesture = null;
    }

    board.addEventListener("pointermove", move);
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", cancel);
    board.addEventListener("pointerleave", () => {}, { passive: true });

    // Re-render hearts/undo when the toolbar state changes
    fresh();

    return {
      destroy() {
        clearTimers();
      },
      restart() { fresh(); },
      get state() { return { n, level, hearts, ended, marks: marks.slice() }; }
    };
  }

  window.mountPetdoku = mountPetdoku;

  // Arcade integration: replace the "petdoku" entry using the shared game host.
  if (typeof replaceGame === "function") {
    replaceGame("petdoku", (root) => mountPetdoku(root, {}));
  }

  // Stand-alone embed: auto-mount inside <div id="petdoku-app"></div>.
  if (typeof document !== "undefined" && document.getElementById) {
    const mount = () => {
      const el = document.getElementById("petdoku-app");
      if (el && !el.dataset.petdokuMounted) {
        el.dataset.petdokuMounted = "1";
        mountPetdoku(el, { embedded: true, level: el.dataset.level !== undefined ? Number(el.dataset.level) : 1 });
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
    else mount();
  }
})();
