const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
let seed=123456;
const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const ctx=vm.createContext({replaceGame(){},gameArt:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","sand.js"),"utf8"),ctx);
const SandWorld=vm.runInContext("SandWorld",ctx);
const w=new SandWorld(120,180,random);
let initial=0;
for(let y=15;y<29;y++)for(let x=46;x<74;x++){
  assert.ok(w.put(x,y,1+Math.floor(random()*4),Math.round((x-60)/6),-Math.floor(random()*3)));initial++;
}
for(let i=0;i<500;i++)w.step();
const occupied=[];
for(let i=0;i<w.grains.length;i++)if(w.grains[i])occupied.push([i%w.width,Math.floor(i/w.width)]);
assert.equal(occupied.length,initial,"Grains must be conserved");
const span=Math.max(...occupied.map(p=>p[0]))-Math.min(...occupied.map(p=>p[0]))+1;
assert.ok(span>28,"Impact must spread the material sideways");
assert.ok(occupied.every(p=>p[1]>=0&&p[1]<180));
const c=new SandWorld(10,12,random);
for(let x=0;x<10;x++)c.put(x,11,1+x%4);
c.put(2,10,5);
const clears=c.clearSpans();
assert.equal(clears.length,1);assert.equal(clears[0].count,10);
assert.equal(c.grains.filter(Boolean).length,1,"Other colors survive a clear");
const gap=new SandWorld(10,12,random);
for(let x=0;x<10;x++)gap.put(x,11,x===5?5:1);
assert.equal(gap.clearSpans().length,0,"Different colors cannot bridge a gap");
console.log("Sand conservation, spreading, collision bounds and color clears passed.");
