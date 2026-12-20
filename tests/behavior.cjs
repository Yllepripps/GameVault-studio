// Simulated DOM and clock tests. No browser or external dependencies required.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
let time = 0, serial = 1;
const jobs = new Map(), listeners = new Map();
function later(fn, ms = 0, repeat = 0) {
  const id = serial++;
  jobs.set(id, { fn, at: time + Math.max(0, ms), repeat });
  return id;
}
function advance(ms) {
  const end = time + ms;
  for (let guard = 0; guard < 100000; guard++) {
    let best;
    for (const [id,j] of jobs) if (j.at <= end && (!best || j.at < best[1].at)) best = [id,j];
    if (!best) { time = end; return; }
    const [id,j] = best; time = j.at; jobs.delete(id);
    if (j.repeat) { j.at += j.repeat; jobs.set(id,j); }
    j.fn(time);
  }
  throw Error("Runaway simulated clock");
}
class Element {
  constructor(tag) {
    this.tag = tag; this.nodeType = 1; this.children = []; this.dataset = {}; this.attrs = {};
    this.style = { setProperty(k,v) { this[k] = v; } }; this.events = new Map(); this.className = "";
    this.width = 300; this.height = 150;
    this.classList = {
      add: (...xs) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean),...xs])].join(" "); },
      remove: (...xs) => { this.className = this.className.split(/\s+/).filter(x=>!xs.includes(x)).join(" "); },
      contains: x => this.className.split(/\s+/).includes(x),
      toggle: (x,force) => {
        const on = force === undefined ? !this.classList.contains(x) : force;
        if (on) this.classList.add(x); else this.classList.remove(x); return on;
      }
    };
  }
  append(...items) { items.forEach(item => { if (item && typeof item === "object") item.parent = this; this.children.push(item); }); }
  appendChild(item) { this.append(item); return item; }
  replaceChildren(...items) { this.children = []; this.append(...items); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c=>c!==this); }
  setAttribute(k,v) { this.attrs[k]=String(v); if (["value","disabled","hidden"].includes(k)) this[k]=v; }
  addEventListener(t,fn) { if (!this.events.has(t)) this.events.set(t,[]); this.events.get(t).push(fn); }
  removeEventListener(t,fn) { this.events.set(t,(this.events.get(t)||[]).filter(f=>f!==fn)); }
  dispatch(t, extra={}) {
    const e = { type:t, target:this, button:0, pointerId:1, preventDefault(){}, stopPropagation(){}, ...extra };
    for (const fn of [...(this.events.get(t)||[])]) fn(e);
    if (typeof this["on"+t] === "function") this["on"+t](e);
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const match = e => sel.split(",").some(s => s.startsWith(".") ? s.slice(1).split(".").every(c=>e.classList.contains(c)) : e.tag === s);
    const out = [];
    for (const c of this.children) if (c && c.classList) { if (match(c)) out.push(c); out.push(...c.querySelectorAll(sel)); }
    return out;
  }
  focus() { document.activeElement = this; }
  setPointerCapture() {}
  getBoundingClientRect() { return { left:0, top:0, width:360, height:720 }; }
  getContext() { return new Proxy({createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})}, { get: (o,k) => k in o ? o[k] : () => {} }); }
}
const body = new Element("body"), view = new Element("main"), home = new Element("button");
body.append(home,view);
const document = {
  body, documentElement: { dataset:{} }, activeElement:null,
  createElement: tag => new Element(tag), createTextNode: text => ({nodeType:3,text}),
  getElementById: id => id === "view" ? view : id === "homeBtn" ? home : null,
  addEventListener() {}
};
class AudioContext {
  constructor(){this.state="running";this.destination={};this.currentTime=0;}
  resume(){this.state="running";return Promise.resolve();}
  suspend(){this.state="suspended";return Promise.resolve();}
  close(){this.state="closed";return Promise.resolve();}
  addEventListener(){}
  createGain(){return {gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createOscillator(){return {frequency:{value:0},connect(){},disconnect(){},start(){},stop(){}};}
}
const sandbox = {
  AudioContext,
  document, navigator:{}, location:{hash:"",pathname:"/",search:"",protocol:"http:"},
  history:{pushState(){},replaceState(){}}, localStorage:{getItem(){return null;},setItem(){}},
  performance:{now:()=>time}, devicePixelRatio:1,
  setTimeout:(fn,ms,...a)=>later(()=>fn(...a),ms),
  clearTimeout:id=>jobs.delete(id),
  setInterval:(fn,ms,...a)=>later(()=>fn(...a),ms,Math.max(1,ms)),
  clearInterval:id=>jobs.delete(id),
  requestAnimationFrame:fn=>later(fn,16), cancelAnimationFrame:id=>jobs.delete(id),
  addEventListener:(t,fn)=>{if(!listeners.has(t))listeners.set(t,[]);listeners.get(t).push(fn);},
  removeEventListener:(t,fn)=>listeners.set(t,(listeners.get(t)||[]).filter(f=>f!==fn)),
  scrollTo(){}, console
};
sandbox.window = sandbox;
const ctx = vm.createContext(sandbox);
function run(src) {
  const result=vm.runInContext(src,ctx);
  if(src.startsWith('nav("'))body.querySelector(".setup-start")?.dispatch("click");
  return result;
}
for (const file of ["games.js","art.js","audio-dsp.js","reverse.js","challenges.js","runtime.js","sound-files.js","sound.js","pause.js","personality.js","more-games.js","stack.js","pointers.js","sand.js","setup.js","word-data.js","word-simon.js","table-games.js","duel-games.js","pet-engine.js","pet-ui.js","arcade-worlds.js","card-art.js","app.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
}
function key(k) { for(const f of [...(listeners.get("keydown")||[])]) f({key:k,preventDefault(){}}); }
const ids = sandbox.GAMES.map(g=>g.id);
assert.equal(new Set(ids).size,ids.length);
for (const id of ids) {
  run('nav("'+id+'")');
  advance(100);
  const tab = body.querySelector(".pause-tab");
  assert.ok(tab, id+" has pause");
  tab.dispatch("pointerdown"); advance(300); tab.dispatch("pointerup");
  advance(1300); assert.ok(!body.querySelector(".pause-overlay"), id+" cancels short holds");
  tab.dispatch("pointerdown");
  advance(479);
  assert.ok(!body.querySelector(".pause-overlay"), id+" waits for hold");
  advance(1);
  const overlay = body.querySelector(".pause-overlay");
  assert.ok(overlay, id+" pauses");
  assert.equal(view.inert,true);
  const swatch = overlay.querySelector(".theme-choice");
  assert.ok(swatch, id+" has themes");
  overlay.querySelector(".pause-resume").dispatch("click");
  assert.equal(view.inert,false);
  run("nav(null)");
  assert.equal(body.querySelector(".pause-tab"),null);
  console.log("Pause/resume:",id);
}
run('nav("g2048")');
const merge = view.querySelector(".merge-grid");
const before = merge.children.map(c=>c.textContent).join(",");
for(const k of ["a","w","d","s","a","w"]) key(k);
assert.notEqual(merge.children.map(c=>c.textContent).join(","),before);
run("nav(null)");
run('nav("mines")');
view.querySelector(".mine-tile").dispatch("click");
assert.ok(view.querySelector(".opened"));
assert.equal(view.querySelector(".bomb"),null);
run("nav(null)");
run('nav("wordguess")');
for(const k of ["c","r","a","n","e","Enter"]) key(k);
assert.ok(view.querySelector(".word-cell.correct") || view.querySelector(".word-cell.present") || view.querySelector(".word-cell.absent"));
run("nav(null)");
run('nav("orbit")');
view.querySelector(".play-canvas").dispatch("pointerdown",{clientX:180,clientY:360});
assert.ok(view.querySelector(".play-canvas"));
run("nav(null)");
run('nav("nuts")');
assert.ok(view.querySelector(".play-canvas"));
view.querySelector(".play-canvas").dispatch("pointerdown",{clientX:60,clientY:200});
run("nav(null)");
run('nav("lights")');
const light = view.querySelector(".bulb");
const lightGrid = view.querySelectorAll(".bulb");
const lightBefore = lightGrid.map(b=>b.classList.contains("lit"));
light.dispatch("click");
const changed = lightGrid.filter((b,i)=>b.classList.contains("lit")!==lightBefore[i]).length;
assert.equal(changed,3); // Corner toggles itself and two neighbors.
run("nav(null)");
run('nav("pointers")');
run("var savedPointerCanExit=pointerCanExit; pointerCanExit=()=>false");
const blockedArrow=view.querySelector(".pointer-route");
blockedArrow.dispatch("click");advance(100);
assert.ok(blockedArrow.classList.contains("bumping"));
assert.ok(!blockedArrow.classList.contains("wrong"),"Arrow stays neutral until impact");
advance(400);
assert.ok(blockedArrow.classList.contains("wrong"),"Arrow turns red on impact");
advance(600);
for(let i=0;i<2;i++){view.querySelector(".pointer-route").dispatch("click");advance(1100);}
assert.equal(view.querySelector(".pointer-hearts").attrs["aria-label"],"0 hearts remaining");
assert.equal(view.querySelector(".pointer-result").hidden,true);
view.querySelector(".pointer-route").dispatch("click");advance(1600);
assert.equal(view.querySelector(".pointer-result").hidden,false);
run("pointerCanExit=savedPointerCanExit");
view.querySelector(".pointer-result").querySelector("button").dispatch("click");
for(const arrow of view.querySelectorAll(".pointer-route").reverse())arrow.dispatch("click");
assert.equal(view.querySelector(".game-score").textContent,"Clear!");
run("nav(null)");
run('nav("petdoku")');
const petBoard=view.querySelector(".pet-regions"),petCell=view.querySelector(".pet-region");
assert.equal(view.querySelectorAll(".pet-region").length,36);
petCell.dispatch("pointerdown",{clientX:20,clientY:20});petBoard.dispatch("pointerup");
assert.ok(petCell.classList.contains("x"),"Single tap marks an empty cell");
view.querySelectorAll(".board-tool").find(b=>b.attrs["aria-label"]==="Undo").dispatch("click");
assert.ok(petCell.classList.contains("empty"),"Undo removes the mark");
view.querySelectorAll(".board-tool").find(b=>b.attrs["aria-label"]==="Hint").dispatch("click");
assert.ok(view.querySelector(".hinted"),"Hint highlights a logical move");
run("nav(null)");
sandbox.testClock=run("gameClock()");
sandbox.counter=0;
run("setTimeout(()=>counter++, 100); setInterval(()=>counter++, 50)");
advance(25);sandbox.testClock.pause();advance(1000);
assert.equal(sandbox.counter,0);
sandbox.testClock.resume();advance(100);
assert.equal(sandbox.counter,3);
sandbox.testClock.destroy();advance(1000);assert.equal(sandbox.counter,3);
sandbox.testClock=run("gameClock()");
sandbox.framesSeen=[];
run("requestAnimationFrame(t=>framesSeen.push(t))");
sandbox.testClock.pause();advance(5000);assert.equal(sandbox.framesSeen.length,0);
sandbox.testClock.resume();advance(16);assert.equal(sandbox.framesSeen.length,1);
assert.ok(sandbox.framesSeen[0] <= time-4900);
sandbox.testClock.destroy();
for(const id of ["snake","orbit","colorwheel","stack","sand","hoops","tower","fruit","ballrun"]){
  run('nav("'+id+'")');
  const canvas=view.querySelector(".play-canvas");
  assert.ok(canvas,id+" has a playfield");
  if(id==="sand"){key(" ");advance(2500);key(" ");advance(2500);}
  for(let n=0;n<40;n++){
    const point={clientX:35+(n*47)%290,clientY:100+(n*31)%500};
    canvas.dispatch("pointerdown",point);
    canvas.dispatch("pointermove",point);
    canvas.dispatch("pointerup",point);
    advance(300);
  }
  run("nav(null)");
}
console.log("Interaction checks passed for", ids.length, "games.");
