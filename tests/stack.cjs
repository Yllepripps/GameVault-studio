const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const assert = require("node:assert/strict");
let mount, rotations=0, polygons=0, translations=[], moves=[];
const context=vm.createContext({
  replaceGame:(_,fn)=>{mount=fn;},
  canvasGame:(_,setup)=>setup(ctx),
  sound:{play(){}}, backdrop:c=>c, hud(){}, lostScreen(){},
  ctx:null
});
const ctx=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  rotate(){rotations++;}, translate(x,y){translations.push([x,y]);}, closePath(){polygons++;},
  moveTo(x,y){moves.push([x,y]);}
},{get:(o,k)=>k in o?o[k]:()=>{}});
context.ctx=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","stack.js"),"utf8"),context);
const cut=vm.runInContext("stackCut",context);
const project=vm.runInContext("stackProject",context);
const origin=project(0,0,0,0), front=project(120,0,0,0), depth=project(0,120,0,0);
assert.equal(front[1],origin[1],"Slide must remain horizontal");
assert.ok(depth[1]-origin[1]>=80,"Block depth must remain visible");
assert.ok(Math.abs(depth[0]-origin[0])<front[0]-origin[0],"Depth should be foreshortened");
const area=b=>b.w*b.d;
for(let i=0;i<500;i++){
  const a={x:i%19-10,z:i%13-7,w:12,d:10}, b={x:-3,z:-2,w:9,d:8};
  const result=cut(a,b);
  assert.equal((result.kept?area(result.kept):0)+result.scraps.reduce((s,v)=>s+area(v),0),area(a));
  if(result.kept){
    assert.ok(result.kept.x>=b.x && result.kept.x+result.kept.w<=b.x+b.w);
    assert.ok(result.kept.z>=b.z && result.kept.z+result.kept.d<=b.z+b.d);
  }
}
const game=mount({});
game.draw(.3,700);
const firstHeight=moves.at(-1)[1];
game.draw(.1,700);
assert.ok(Math.abs(moves.at(-1)[1]-firstHeight)<1e-8,"Sliding block must stay at the same projected height");
game.pointer("pointerdown");
game.draw(.1,700);
assert.ok(polygons>0 && translations.some(([x,y])=>x===0 && y>0),"Overhangs should fall vertically");
assert.equal(rotations,0,"Falling edges should not spin");
assert.equal(game.key({key:" ",repeat:true}),false);
console.log("Stack footprint and vertical falling edges passed.");
