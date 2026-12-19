const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({replaceGame(){}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","pointers.js"),"utf8"),ctx);
const make=vm.runInContext("makePointerPuzzle",ctx), canExit=vm.runInContext("pointerCanExit",ctx);
const key=vm.runInContext("pointerKey",ctx), dirs=vm.runInContext("pointerDirections",ctx);
const slide=vm.runInContext("pointerSlide",ctx), flight=vm.runInContext("pointerFlightDistance",ctx);
const blockDistance=vm.runInContext("pointerBlockDistance",ctx);
const obstruction={dir:1,points:[[1,2],[2,2]]};
assert.equal(blockDistance(obstruction,new Map([[key(5,2),1],[key(7,2),2]])),3,"Hit the nearest blocker");
const pathLength=r=>r.points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-r.points[i][0],p[1]-r.points[i][1]),0);
const bent={dir:1,points:[[2,2],[2,3],[2,4],[3,4],[4,4]]};
for(let d=0;d<=flight(bent);d+=.17)
  assert.ok(Math.abs(pathLength(slide(bent,d))-pathLength(bent))<1e-8,"Sliding keeps body length");
const early=slide(bent,.5);
assert.deepEqual(Array.from(early.points[0]),[2,2.5],"Tail follows the first bend");
assert.deepEqual(Array.from(early.points.at(-1)),[4.5,4],"Head leads the exit");
const late=slide(bent,flight(bent));
assert.ok(late.points.every(p=>p[0]>18),"Tail eventually leaves the field");
let seed=9182;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
let count=0,blocked=0;
for(let n=0;n<40;n++){
  const {routes,occupied}=make(random);
  assert.ok(occupied.size>220,"Maze should be dense");
  assert.ok(routes.length>20,"Maze should contain many arrows");
  count+=routes.length;
  blocked+=routes.filter(r=>!canExit(r,occupied)).length;
  for(const r of routes){
    const p=r.points,head=p.at(-1),prev=p.at(-2),[dx,dy]=dirs[r.dir];
    assert.equal(head[0]-prev[0],dx);assert.equal(head[1]-prev[1],dy);
  }
  for(const r of [...routes].reverse()){
    assert.ok(canExit(r,occupied),"Every maze must have a solution");
    for(const [x,y] of r.points)occupied.delete(key(x,y));
  }
  assert.equal(occupied.size,0);
}
assert.ok(blocked/count>.25,"Most puzzles should require planning");
console.log("Pointers density, direction and solvability passed.");
