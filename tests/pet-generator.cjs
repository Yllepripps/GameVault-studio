const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,"..","pet-engine.js"),"utf8"),ctx);
const make=vm.runInContext("makePetBoard",ctx),solve=vm.runInContext("petSolutions",ctx);
const logic=vm.runInContext("petLogic",ctx),neighbors=vm.runInContext("petNeighbors",ctx);
let seed=123456;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(const n of [5,6,8])for(let k=0;k<3;k++){
  const start=Date.now(),board=make(n,random);
  assert.ok(board,"Generator must find a board for "+n);
  assert.equal(solve(board.regions,n).length,1);
  assert.ok(logic(board.regions,n).solved);
  for(let r=0;r<n;r++){
    const cells=board.regions.map((v,i)=>v===r?i:-1).filter(i=>i>=0),seen=new Set([cells[0]]),queue=[cells[0]];
    while(queue.length)for(const j of neighbors(queue.pop(),n))if(board.regions[j]===r&&!seen.has(j)){seen.add(j);queue.push(j);}
    assert.equal(seen.size,cells.length,"Regions must be contiguous");
  }
  console.log(n+"×"+n,Date.now()-start+"ms");
}
