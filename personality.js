"use strict";

// Each cabinet gets a patterned backdrop drawn from its own illustration.
const stageIds = new Set(["g2048","mines","memory","wordguess","connect4","simon","lights","nuts","bolts","petdoku","pointers"]);
const fxColors = {
  g2048:["#ffd36a","#ff8269"], mines:["#a5e57b","#ffe26e"],
  memory:["#f5a1d9","#b59bff"], wordguess:["#69df9b","#ffd05b"],
  connect4:["#ff6c7d","#ffd25c"], simon:["#8bb2ff","#f9a0c6"],
  lights:["#ffe073","#bd9bff"], nuts:["#ffbe4c","#ff6b91"],
  bolts:["#72d9ed","#ffaf67"], petdoku:["#a3df85","#f6a4c3"],
  pointers:["#ffe07d","#85afff"], sand:["#ffbe61","#d59bff"],
  orbit:["#ffb447","#78d9ff"], snake:["#ffe46b","#a9e973"],
  tower:["#ffcb56","#e985d9"], fruit:["#ff9973","#9bdf74"],
  ballrun:["#a89bff","#ffca69"], hoops:["#ffab50","#ffe186"],
  stack:["#79e1ca","#f9a0b8"], colorwheel:["#f49ac2","#75daca"]
};
function stageMotif(id) {
  const motifs={
    g2048:'<rect x="4" y="4" width="13" height="13" rx="3"/><rect x="22" y="22" width="13" height="13" rx="3"/>',
    mines:'<path d="M5 30q4-11 8-15m-4 16q10-8 15-9m-8 12q5-7 12-9"/>',
    memory:'<path d="M11 25q0-9 9-9t9 9q-3 6-9 3-6 3-9-3Z"/><circle cx="8" cy="14" r="3"/><circle cx="16" cy="9" r="3"/><circle cx="25" cy="9" r="3"/><circle cx="33" cy="14" r="3"/>',
    petdoku:'<path d="M11 25q0-9 9-9t9 9q-3 6-9 3-6 3-9-3Z"/><circle cx="8" cy="14" r="3"/><circle cx="16" cy="9" r="3"/><circle cx="25" cy="9" r="3"/><circle cx="33" cy="14" r="3"/>',
    wordguess:'<rect x="3" y="8" width="14" height="14" rx="4"/><rect x="22" y="8" width="14" height="14" rx="4"/><path d="M7 29h25"/>',
    connect4:'<circle cx="10" cy="10" r="6"/><circle cx="28" cy="10" r="6"/><circle cx="19" cy="28" r="6"/>',
    simon:'<path d="M4 20a16 16 0 0 1 32 0m-26 0a10 10 0 0 1 20 0m-14 0a4 4 0 0 1 8 0"/>',
    lights:'<path d="M20 3v7m0 20v7M3 20h7m20 0h7M8 8l5 5m14 14 5 5M8 32l5-5m14-14 5-5"/><circle cx="20" cy="20" r="5"/>',
    nuts:'<path d="m20 3 15 9v16l-15 9-15-9V12z"/><circle cx="20" cy="20" r="6"/>',
    bolts:'<path d="m20 3 15 9v16l-15 9-15-9V12z"/><circle cx="20" cy="20" r="6"/>',
    pointers:'<path d="M7 20h25m-10-10 10 10-10 10"/>'
  };
  return motifs[id]||'<circle cx="20" cy="20" r="3"/>';
}
function stageDecor(id) {
  if (!stageIds.has(id) || !gameArt[id]) return null;
  const [base,drawing]=gameArt[id], seed=[...id].reduce((n,c)=>n+c.charCodeAt(0),0);
  const decor=h("div",{class:"stage-decor","aria-hidden":"true"});
  const dots=Array.from({length:16},(_,i)=>{
    const x=(seed+i*79)%400,y=(seed*3+i*113)%740;
    return '<path d="M'+x+' '+(y-4)+'q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z"/>';
  }).join("");
  decor.innerHTML='<svg viewBox="0 0 400 740" preserveAspectRatio="xMidYMid slice">'+
    '<defs><linearGradient id="stage-'+id+'" x2=".8" y2="1"><stop stop-color="'+base+'" stop-opacity=".85"/><stop offset="1" stop-color="#211a39" stop-opacity=".4"/></linearGradient>'+
    '<pattern id="stage-dots-'+id+'" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><g fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".085">'+stageMotif(id)+'</g></pattern></defs>'+
    '<rect width="400" height="740" fill="url(#stage-'+id+')"/><rect width="400" height="740" fill="url(#stage-dots-'+id+')"/>'+
    '<g fill="none" stroke="#fff" opacity=".12"><circle cx="400" cy="32" r="105" stroke-width="3"/><circle cx="400" cy="32" r="125" stroke-dasharray="4 10"/>'+
    '<path d="M-40 670q95-65 175 15m-180 10q95-65 175 15" stroke-width="3"/></g>'+
    '<g fill="#ffe5ae" opacity=".28">'+dots+'</g>'+
    '<g class="stage-emblem" opacity=".22"><svg x="-52" y="625" width="172" height="103" viewBox="0 0 240 144">'+drawing+'</svg></g>'+
    '</svg>';
  return decor;
}

let fxLayer;
function motionAllowed() { return !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
function burstAt(x,y,colors=["#ffd36a","#b59bff"],amount=7) {
  if (!motionAllowed() || !Number.isFinite(x) || !Number.isFinite(y)) return;
  if (!fxLayer || !fxLayer.isConnected) {
    fxLayer=h("div",{class:"fx-layer","aria-hidden":"true"});document.body.append(fxLayer);
  }
  if (fxLayer.children.length>70) return;
  for(let i=0;i<amount;i++) {
    const p=h("i",{class:"fx-particle"+(i%3===0?" star":"")});
    p.style.setProperty("--fx-color",colors[i%colors.length]);
    p.style.left=x+"px";p.style.top=y+"px";fxLayer.append(p);
    if (!p.animate) { p.remove();continue; }
    const angle=Math.PI*2*i/amount,dist=20+Math.random()*34;
    const anim=p.animate([
      {transform:"translate(-50%,-50%) scale(.5)",opacity:1},
      {transform:"translate("+(-50+Math.cos(angle)*dist)+"%,"+(-50+Math.sin(angle)*dist*2)+"%) rotate("+((i%2?1:-1)*100)+"deg) scale(1)",opacity:1,offset:.55},
      {transform:"translate("+(-50+Math.cos(angle)*dist*1.5)+"%,"+(-50+Math.sin(angle)*dist*2.7+40)+"%) rotate(160deg) scale(.1)",opacity:0}
    ],{duration:420+Math.random()*170,easing:"cubic-bezier(.15,.7,.25,1)"});
    anim.onfinish=anim.oncancel=()=>p.remove();
  }
}
function canvasBurst(canvas,x,y,height,id) {
  if (!canvas || typeof canvas.getBoundingClientRect!=="function") return;
  const r=canvas.getBoundingClientRect();
  burstAt(r.left+x/360*r.width,r.top+y/height*r.height,fxColors[id],9);
}
function celebrate(id) {
  const colors=fxColors[id]||["#ffd36a","#b59bff"];
  chime(660);
  if(!motionAllowed())return;
  for(let i=0;i<3;i++)clock.timeout(()=>{
    if(activeId!==id)return;
    burstAt(window.innerWidth*(.22+i*.28),window.innerHeight*(.34+(i%2)*.12),colors,14);
    if(i===2)chime(880);
  },i*110);
}
function installStageMotion(root) {
  if (!motionAllowed() || !window.MutationObserver) return ()=>{};
  const observer=new MutationObserver(records=>{
    const scores=new Set();
    for(const r of records) {
      const el=r.target.nodeType===3?r.target.parentElement:r.target;
      if(el && el.matches && el.matches(".game-score") && el.animate) scores.add(el);
    }
    scores.forEach(el=>el.animate([{transform:"scale(1.12)"},{transform:"scale(1)"}],{duration:190,easing:"ease-out"}));
  });
  observer.observe(root,{childList:true,characterData:true,subtree:true});
  return ()=>observer.disconnect();
}
document.addEventListener("click",e=>{
  const t=e.target && e.target.closest && e.target.closest(".catalog-tile,.pet-card,.mine-tile,.bulb,.bolt,.letter-key,.pointer-cell,.c4-cell,.simon-pad");
  if(!t)return;
  const r=t.getBoundingClientRect(), x=e.detail?e.clientX:r.left+r.width/2, y=e.detail?e.clientY:r.top+r.height/2;
  burstAt(x,y,fxColors[activeId || t.dataset.game] || ["#ffd36a","#b59bff"],t.classList.contains("catalog-tile")?9:5);
});

function stageMotes(ctx,height,time,id) {
  const colors=fxColors[id];
  if(!colors)return;
  if(!motionAllowed())time=0;
  ctx.save();ctx.globalAlpha=.38;
  for(let i=0;i<14;i++){
    const side=i%2, x=side?354-(i%3)*2:6+(i%3)*2;
    const y=((i*79+time*(7+i%4*2))%(height+24))-12;
    const r=1.2+(i%3)*.65;
    ctx.fillStyle=colors[i%colors.length];ctx.beginPath();
    ctx.moveTo(x,y-r*2);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*2);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
document.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse"||!motionAllowed())return;
  const card=e.target && e.target.closest && e.target.closest(".catalog-tile");
  if(!card)return;
  const r=card.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
  card.style.setProperty("--tilt-x",(-dy*9)+"deg");card.style.setProperty("--tilt-y",(dx*9)+"deg");
});
document.addEventListener("pointerout",e=>{
  const card=e.target && e.target.closest && e.target.closest(".catalog-tile");
  if(card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
    card.style.setProperty("--tilt-x","0deg");card.style.setProperty("--tilt-y","0deg");
  }
});
