"use strict";

// Petdoku is a one-pet-per-row/column/region puzzle with no touching pets.
function petNeighbors(i,n){
  const x=i%n,y=Math.floor(i/n),out=[];
  if(x)out.push(i-1);if(x<n-1)out.push(i+1);
  if(y)out.push(i-n);if(y<n-1)out.push(i+n);
  return out;
}
function petConflict(a,b,n,regions){
  return a%n===b%n||Math.floor(a/n)===Math.floor(b/n)||regions[a]===regions[b]||
    Math.max(Math.abs(a%n-b%n),Math.abs(Math.floor(a/n)-Math.floor(b/n)))<=1;
}
function petSolutions(regions,n,limit=2){
  const solutions=[],placed=[];
  function visit(row,cols,areas){
    if(solutions.length>=limit)return;
    if(row===n){solutions.push(placed.slice());return;}
    for(let c=0;c<n;c++){
      const i=row*n+c,region=regions[i];
      if((cols&(1<<c))||(areas&(1<<region))||row&&Math.abs(c-placed[row-1]%n)<=1)continue;
      placed.push(i);visit(row+1,cols|(1<<c),areas|(1<<region));placed.pop();
    }
  }
  visit(0,0,0);return solutions;
}
// Singles and locked candidates provide a human-readable, guessing-free path.
function petLogic(regions,n,initial=[]){
  const groups=[];
  for(let k=0;k<n;k++){
    groups.push(Array.from({length:n},(_,c)=>k*n+c));
    groups.push(Array.from({length:n},(_,r)=>r*n+k));
    groups.push(regions.map((v,i)=>v===k?i:-1).filter(i=>i>=0));
  }
  const labels=Array.from({length:n},(_,k)=>["row "+(k+1),"column "+(k+1),"region "+(k+1)]).flat();
  const candidates=new Set(Array.from({length:n*n},(_,i)=>i)),placed=[],steps=[];
  function place(i,label){
    if(placed.includes(i))return;
    placed.push(i);steps.push({cell:i,reason:"Only one possible pet in "+label+"."});
    for(const j of [...candidates])if(petConflict(i,j,n,regions))candidates.delete(j);
  }
  for(const i of initial){
    if(!candidates.has(i))return {solved:false,steps:[],placed:[]};
    place(i,"a placed group");
  }
  let changed=true;
  while(changed&&placed.length<n){
    changed=false;
    for(let g=0;g<groups.length;g++){
      if(groups[g].some(i=>placed.includes(i)))continue;
      const possible=groups[g].filter(i=>candidates.has(i));
      if(!possible.length)return {solved:false,steps,placed};
      if(possible.length===1){place(possible[0],labels[g]);changed=true;break;}
      // Any cell conflicting with every possible pet in a group is ruled out.
      for(const i of [...candidates]){
        if(!possible.includes(i)&&possible.every(j=>petConflict(i,j,n,regions))){
          candidates.delete(i);changed=true;
        }
      }
    }
  }
  return {solved:placed.length===n,steps,placed};
}
function petConnected(regions,n,region){
  const first=regions.indexOf(region);if(first<0)return false;
  const seen=new Set([first]),queue=[first];
  while(queue.length)for(const j of petNeighbors(queue.pop(),n))
    if(regions[j]===region&&!seen.has(j)){seen.add(j);queue.push(j);}
  return seen.size===regions.filter(v=>v===region).length;
}
function petRefine(regions,n,solution,random){
  const fixed=new Set(solution);
  for(let turn=0;turn<180;turn++){
    const sols=petSolutions(regions,n,2);
    if(sols.length===1)return petLogic(regions,n).solved;
    const other=sols.find(s=>s.some((v,i)=>v!==solution[i]));
    if(!other)return false;
    const edits=[];
    for(const i of other){
      if(fixed.has(i))continue;
      const old=regions[i];
      for(const to of new Set(petNeighbors(i,n).map(j=>regions[j]))){
        if(to===old)continue;
        regions[i]=to;const connected=petConnected(regions,n,old);regions[i]=old;
        if(connected)edits.push([i,to]);
      }
    }
    if(!edits.length)return false;
    const [i,to]=edits[Math.floor(random()*edits.length)];regions[i]=to;
  }
  return false;
}
function makePetBoard(n,random=Math.random){
  const pickOne=a=>a[Math.floor(random()*a.length)];
  function shuffled(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  for(let attempt=0;attempt<400;attempt++){
    // Generate a non-touching permutation, then grow connected regions from it.
    const solution=[];
    function seed(row,used){
      if(row===n)return true;
      for(const c of shuffled(Array.from({length:n},(_,i)=>i))){
        if(used&(1<<c)||row&&Math.abs(c-solution[row-1]%n)<=1)continue;
        solution.push(row*n+c);
        if(seed(row+1,used|(1<<c)))return true;
        solution.pop();
      }
      return false;
    }
    if(!seed(0,0))continue;
    const regions=Array(n*n).fill(-1);
    solution.forEach((v,i)=>regions[v]=i);
    let remaining=n*n-n;
    const weight=Array.from({length:n},()=>.35+random()*1.8);
    while(remaining){
      const frontier=[];
      for(let i=0;i<n*n;i++)if(regions[i]>=0){
        for(const j of petNeighbors(i,n))if(regions[j]<0)frontier.push([j,regions[i]]);
      }
      if(!frontier.length)break;
      // Uneven growth makes distinct, irregular connected territories.
      const [cell,region]=pickOne(frontier);
      if(random()>Math.min(1,weight[region]))continue;
      regions[cell]=region;remaining--;
    }
    if(remaining)continue;
    if(petRefine(regions,n,solution,random))return {n,regions,solution};
  }
  return null;
}
