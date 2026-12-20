"use strict";

const pointerDirections=[[0,-1],[1,0],[0,1],[-1,0]];
const pointerWidth=18, pointerHeight=28;
const pointerInside=(x,y)=>x>=1&&x<pointerWidth&&y>=1&&y<pointerHeight;
const pointerKey=(x,y)=>y*pointerWidth+x;

// Each new route has a clear exit through the routes already placed.
// Removing routes in reverse creation order is therefore always a solution.
function makePointerPuzzle(random=Math.random,density=.88) {
  const occupied=new Map(), routes=[];
  const choose=a=>a[Math.floor(random()*a.length)];
  for(let attempt=0;attempt<7000 && occupied.size<(pointerWidth-1)*(pointerHeight-1)*density;attempt++){
    const x=1+Math.floor(random()*(pointerWidth-1)), y=1+Math.floor(random()*(pointerHeight-1));
    const dir=Math.floor(random()*4), [dx,dy]=pointerDirections[dir];
    if(occupied.has(pointerKey(x,y)))continue;
    const forbidden=new Set();
    let clear=true;
    for(let a=x+dx,b=y+dy;pointerInside(a,b);a+=dx,b+=dy){
      const k=pointerKey(a,b);forbidden.add(k);
      if(occupied.has(k)){clear=false;break;}
    }
    if(!clear)continue;
    const back=[[x,y]], used=new Set([pointerKey(x,y)]);
    let cx=x,cy=y,heading=(dir+2)%4;
    const length=6+Math.floor(random()*11);
    for(let n=1;n<length;n++){
      const options=[];
      for(let d=0;d<4;d++){
        const [vx,vy]=pointerDirections[d], nx=cx+vx,ny=cy+vy,k=pointerKey(nx,ny);
        if(pointerInside(nx,ny)&&!occupied.has(k)&&!used.has(k)&&!forbidden.has(k))
          options.push(d);
      }
      if(!options.length || (n===1&&!options.includes(heading)))break;
      const d=n===1?heading:options.includes(heading)&&random()<.64?heading:choose(options);
      const [vx,vy]=pointerDirections[d];cx+=vx;cy+=vy;heading=d;
      back.push([cx,cy]);used.add(pointerKey(cx,cy));
    }
    if(back.length<4)continue;
    const route={id:routes.length,dir,points:back.reverse()};
    routes.push(route);
    for(const [a,b] of route.points)occupied.set(pointerKey(a,b),route.id);
  }
  return {routes,occupied};
}

// Routes only depend on later routes because of the generation order.
// Prefer boards with long dependency chains and few immediately available exits.
function pointerPuzzleQuality(puzzle){
  const depths=new Uint16Array(puzzle.routes.length);let maximum=0,total=0,open=0;
  for(let i=puzzle.routes.length-1;i>=0;i--){
    const r=puzzle.routes[i],head=r.points.at(-1),[dx,dy]=pointerDirections[r.dir];
    let depth=1;
    for(let x=head[0]+dx,y=head[1]+dy;pointerInside(x,y);x+=dx,y+=dy){
      const id=puzzle.occupied.get(pointerKey(x,y));
      if(id!==undefined&&id!==i)depth=Math.max(depth,1+depths[id]);
    }
    depths[i]=depth;maximum=Math.max(maximum,depth);total+=depth;if(depth===1)open++;
  }
  const area=(pointerWidth-1)*(pointerHeight-1);
  // Deep dependency chains are the fun part: reward them heavily and punish
  // arrows that can leave immediately.
  return maximum*13+total/Math.max(1,puzzle.routes.length)*4-open*1.3+puzzle.occupied.size/area*14;
}
function makeLayeredPointerPuzzle(level){
  let best=null,quality=-Infinity;
  for(let i=0;i<6;i++){
    const candidate=makePointerPuzzle(Math.random,[.9,.95,.985][level]);
    const value=pointerPuzzleQuality(candidate);
    if(value>quality){best=candidate;quality=value;}
  }
  return best;
}

function pointerBlockDistance(route,occupied) {
  const [x,y]=route.points[route.points.length-1], [dx,dy]=pointerDirections[route.dir];
  for(let a=x+dx,b=y+dy,d=1;pointerInside(a,b);a+=dx,b+=dy,d++)
    if(occupied.has(pointerKey(a,b)))return d;
  return Infinity;
}
function pointerCanExit(route,occupied) { return pointerBlockDistance(route,occupied)===Infinity; }

// Move a fixed-length section along the route, then along its straight exit.
// The visible body stays on the original bends until the tail reaches them.
function pointerSlide(route, distance) {
  const pts=route.points, head=pts[pts.length-1], [dx,dy]=pointerDirections[route.dir];
  const lengths=[0];
  for(let i=1;i<pts.length;i++)
    lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const length=lengths[lengths.length-1];
  function at(s){
    if(s>=length)return [head[0]+dx*(s-length),head[1]+dy*(s-length)];
    for(let i=1;i<pts.length;i++)if(s<=lengths[i]){
      const t=(s-lengths[i-1])/(lengths[i]-lengths[i-1]);
      return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t];
    }
    return pts[0];
  }
  const start=Math.max(0,distance), end=start+length, body=[at(start)];
  for(let i=1;i<pts.length;i++)if(lengths[i]>start&&lengths[i]<end)body.push(pts[i]);
  body.push(at(end));
  return {...route,points:body};
}

function pointerFlightDistance(route) {
  const pts=route.points, [x,y]=pts[pts.length-1], [dx,dy]=pointerDirections[route.dir];
  const length=pts.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0);
  const exit=dx>0?pointerWidth-x:dx<0?x:dy>0?pointerHeight-y:y;
  return length+exit+2;
}

function pointerDrawing(route, hit=true) {
  const pts=route.points, head=pts[pts.length-1], [dx,dy]=pointerDirections[route.dir];
  const [x,y]=head, bx=x-dx*.48,by=y-dy*.48;
  const path=pts.map(([a,b],i)=>(i?"L":"M")+a+" "+b).join(" ");
  const tip=(x+dx*.16)+","+(y+dy*.16)+" "+(bx-dy*.29)+","+(by+dx*.29)+" "+(bx+dy*.29)+","+(by-dx*.29);
  return '<svg viewBox="0 0 18 28" aria-hidden="true"><g>'+
    (hit?'<path class="pointer-hit" d="'+path+'"/>':'')+
    '<path class="pointer-line" d="'+path+'"/><polygon class="pointer-tip" points="'+tip+'"/></g></svg>';
}

replaceGame("pointers", root=>{
  root.classList.add("full-board","pointer-board");
  const hearts=h("div",{class:"pointer-hearts","aria-label":"Lives"});
  const score=h("output",{class:"game-score"});
  const reset=h("button",{class:"board-tool","aria-label":"New tangle"},"↻");
  const field=h("div",{class:"pointer-field","aria-label":"Arrow maze"});
  const result=h("div",{class:"pointer-result",hidden:true});
  root.append(h("div",{class:"board-tools pointer-tools"},hearts,score,reset),field);
  field.append(result);
  let puzzle, remaining, lives, ended, bump,routeButtons;
  const timers=new Map(), flights=new Set();
  const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.5 12.5C-2 7 5.5 .5 10 5L12 7l2-2c4.5-4.5 12 2 6.5 7.5Z"/></svg>';
  function status(){
    hearts.innerHTML=Array.from({length:3},(_,i)=>'<span class="pointer-heart'+(i>=lives?' spent':'')+'">'+heart+'</span>').join("");
    hearts.setAttribute("aria-label",lives+" hearts remaining");
    score.textContent=remaining?remaining+" arrows":"Clear!";
  }
  function clean(){
    timers.forEach(t=>clearTimeout(t));timers.clear();
    flights.forEach(f=>{cancelAnimationFrame(f.frame);f.el.remove();});flights.clear();
    if(bump){cancelAnimationFrame(bump.frame);bump=null;}
  }
  function fly(route, button){
    button.remove();
    if(typeof motionAllowed==="function"&&!motionAllowed())return;
    const el=h("div",{class:"pointer-flight","aria-hidden":"true"});
    el.innerHTML=pointerDrawing(route,false);field.append(el);
    const f={el,frame:0,start:null};flights.add(f);
    const travel=pointerFlightDistance(route), duration=Math.max(550,travel/23*1000);
    function tick(t){
      if(f.start===null)f.start=t;
      const p=Math.min(1,(t-f.start)/duration),ease=p*p*(3-2*p);
      el.innerHTML=pointerDrawing(pointerSlide(route,travel*ease),false);
      if(p<1)f.frame=requestAnimationFrame(tick);
      else {el.remove();flights.delete(f);}
    }
    f.frame=requestAnimationFrame(tick);
  }
  function showLoss(){
    result.hidden=false;
    result.replaceChildren(h("strong",{},"Game over"),h("button",{class:"board-tool",onclick:fresh,"aria-label":"Restart puzzle"},"↻"));
  }
  function impact(route,button){
    button.classList.add("wrong");sound.play("error");
    if(lives===0){
      ended=true;
      timers.set(route.id,setTimeout(()=>{timers.delete(route.id);showLoss();},1000));
    }else{
      lives--;status();
      timers.set(route.id,setTimeout(()=>{button.classList.remove("wrong");timers.delete(route.id);},1000));
    }
  }
  function recoil(route,button){
    if(typeof motionAllowed==="function"&&!motionAllowed()){impact(route,button);return;}
    const distance=pointerBlockDistance(route,puzzle.occupied);
    // Stop just before the blocking arrow's centerline.
    const reach=Number.isFinite(distance)?Math.max(.15,distance-.34):.66;
    const out=Math.min(380,140+reach*48), pause=45, back=Math.min(260,100+reach*27);
    button.classList.add("bumping");
    const b={frame:0,start:null,hit:false};bump=b;
    function tick(t){
      if(b.start===null)b.start=t;
      const elapsed=t-b.start;
      let d;
      if(elapsed<out){
        const p=elapsed/out;d=reach*p*p;
      }else{
        if(!b.hit){b.hit=true;impact(route,button);}
        const p=Math.min(1,Math.max(0,(elapsed-out-pause)/back));
        d=reach*(1-p)**3;
        if(p===1){
          button.innerHTML=pointerDrawing(route);button.classList.remove("bumping");
          bump=null;return;
        }
      }
      button.innerHTML=pointerDrawing(pointerSlide(route,d));
      b.frame=requestAnimationFrame(tick);
    }
    b.frame=requestAnimationFrame(tick);
  }
  function chooseRoute(route,button){
    if(ended||bump||!puzzle.occupied.has(pointerKey(...route.points[0])))return;
    if(pointerCanExit(route,puzzle.occupied)){
      if(timers.has(route.id)){clearTimeout(timers.get(route.id));timers.delete(route.id);}
      for(const [x,y] of route.points)puzzle.occupied.delete(pointerKey(x,y));
      remaining--;status();fly(route,button);sound.play("wood",{rate:1.04});
      if(!remaining)celebrate("pointers");
    }else{
      if(timers.has(route.id)){clearTimeout(timers.get(route.id));timers.delete(route.id);}
      button.classList.remove("wrong");
      recoil(route,button);
    }
  }
  function fresh(){
    clean();puzzle=makeLayeredPointerPuzzle(gameLevel());remaining=puzzle.routes.length;lives=3;ended=false;
    field.replaceChildren(result);result.hidden=true;routeButtons=[];
    for(const route of puzzle.routes){
      const button=h("button",{class:"pointer-route","aria-label":"Arrow "+(route.id+1)+", "+["up","right","down","left"][route.dir]});
      button.innerHTML=pointerDrawing(route);
      button.addEventListener("click",()=>chooseRoute(route,button));
      routeButtons[route.id]=button;field.append(button);
    }
    status();
  }
  // Give touch users a little room around the thin maze lines.
  field.addEventListener("click",e=>{
    if(e.target!==field||ended)return;
    const r=field.getBoundingClientRect(),scale=r.width/18;
    const x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/(r.height/28);
    let best=null,dist=Math.min(.85,13/scale);
    for(const route of puzzle.routes){
      if(!puzzle.occupied.has(pointerKey(...route.points[0])))continue;
      const pts=route.points;
      for(let i=1;i<pts.length;i++){
        const [ax,ay]=pts[i-1],[bx,by]=pts[i],dx=bx-ax,dy=by-ay;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
        const d=Math.hypot(x-ax-t*dx,y-ay-t*dy);
        if(d<dist){dist=d;best=route;}
      }
    }
    if(best)chooseRoute(best,routeButtons[best.id]);
  });
  reset.onclick=fresh;fresh();
  return {destroy:clean};
});
