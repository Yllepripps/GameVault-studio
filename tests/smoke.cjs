// Dependency-free mount smoke test. Run with: node tests/smoke.cjs
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
class Element {
  constructor(tag) {
    this.tag = tag; this.nodeType = 1; this.children = []; this.dataset = {};
    this.style = { setProperty(k,v) { this[k] = v; } };
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  append(...items) { this.children.push(...items); }
  appendChild(item) { this.append(item); return item; }
  replaceChildren(...items) { this.children = items; }
  setAttribute() {}
  focus() {}
  getBoundingClientRect() { return { left:0, top:0, width:360, height:640 }; }
  addEventListener() {}
  removeEventListener() {}
  getContext() { return new Proxy({ createLinearGradient:()=>({addColorStop(){}}), createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}) }, { get: (o,k) => k in o ? o[k] : () => {} }); }
}
class AudioContext {
  close() { return Promise.resolve(); }
}
const context = vm.createContext({
  window: {
    AudioContext, addEventListener() {}, removeEventListener() {},
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  },
  document: {
    documentElement: { dataset: {} },
    addEventListener() {},
    createElement: tag => new Element(tag),
    createTextNode: text => ({ nodeType: 3, text })
  },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  Math, console, performance, localStorage: { getItem() { return null; }, setItem() {} }
});
for (const file of ["games.js", "art.js", "audio-dsp.js", "reverse.js", "challenges.js", "runtime.js", "sound-files.js", "sound.js", "pause.js", "personality.js", "more-games.js", "stack.js", "pointers.js", "sand.js", "setup.js", "word-data.js", "word-simon.js", "table-games.js", "duel-games.js", "pet-engine.js", "pet-ui.js", "arcade-worlds.js", "card-art.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
const games = context.window.GAMES;
assert.equal(new Set(games.map(g => g.id)).size, games.length);
for (const game of games) {
  assert.ok(vm.runInContext("gameArt", context)[game.id], "Missing artwork: "+game.id);
  assert.ok(vm.runInContext("illustration", context)(game.id).includes("<svg"));
  const instance = game.mount(new Element("section"));
  if (instance && instance.destroy) instance.destroy();
  console.log("Mounted:", game.name);
}
