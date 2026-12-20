"use strict";

function stackCut(block,below){
  const x=Math.max(block.x,below.x),z=Math.max(block.z,below.z);
  const r=Math.min(block.x+block.w,below.x+below.w),b=Math.min(block.z+block.d,below.z+below.d);
  if(r<=x||b<=z)return {kept:null,scraps:[block]};
  const scraps=[];
  function add(px,pz,w,d){if(w>0&&d>0)scraps.push({x:px,z:pz,w,d});}
  add(block.x,block.z,x-block.x,block.d);add(r,block.z,block.x+block.w-r,block.d);
  add(x,block.z,r-x,z-block.z);add(x,b,r-x,block.z+block.d-b);
  return {kept:{x,z,w:r-x,d:b-z},scraps};
}
// A chunky, near-isometric cube: equal treatment of both ground axes and a
// tall vertical face so blocks read as cubes rather than flat cards.
function stackProject(x,z,y,base){return [180+(x-z)*.62,base+(x+z)*.34-y*.92];}

replaceGame("stack",root=>canvasGame(root,ctx=>{
  const colors=["#f47d99","#f4b65d","#64d2b2","#7c9af2","#b68af4","#f187bc"];
  const step=88,limit=105,lift=.92;
  // x+, z+, x-, z-, then diagonal sweeps that travel in depth.
  const sweeps=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1]];
  let blocks,active,axis,direction,phase,range,fragments,flashes,particles,streak,bonus,lost,lossTime,flash;
  function sweep(b,side){
    const [sx,sz]=sweeps[side%sweeps.length];
    axis=sx?"x":sz?"z":null;direction=[sx,sz];
    active={...b};
    range=2*limit-Math.max(sx?b.w:0,sz?b.d:0);
    phase=(sx<0||sz<0)?Math.PI:0;
  }
  function advance(dt,speed){
    if(!axis)return;
    phase=(phase+2*speed/Math.max(1,range)*dt)%(Math.PI*2);
    const progress=(1-Math.cos(phase))*.5;
    for(const [key,sign,extent,base] of [["x",direction[0],active.w,blocks.at(-1).x],["z",direction[1],active.d,blocks.at(-1).z]]){
      if(!sign)continue;
      const p=sign>0?progress:1-progress;
      active[key]=-limit+(2*limit-extent)*p;
    }
  }
  function reset(){
    blocks=[{x:-50,z:-50,w:100,d:100}];fragments=[];flashes=[];particles=[];
    streak=bonus=lossTime=flash=0;lost=false;sweep(blocks[0],0);
  }
  function place(){
    if(lost){if(lossTime>.4)reset();return;}
    const below=blocks.at(-1),level=blocks.length,color=colors[level%colors.length];
    const perfect=Math.abs(active.x-below.x)<5&&Math.abs(active.z-below.z)<5;
    if(perfect){active.x=below.x;active.z=below.z;}
    const cut=stackCut(active,below);
    if(!cut.kept||cut.kept.w<5||cut.kept.d<5){
      fragments.push({b:active,level,color,t:0});lost=true;lossTime=0;sound.play("error",{level:.65});return;
    }
    cut.scraps.forEach(b=>fragments.push({b,level,color,t:0}));
    const kept=cut.kept;
    if(perfect){
      streak++;
      flashes.push({b:{...kept},level,t:0,big:streak%5===0});
      if(streak%5===0){
        // Growing the tower is the reward that lasts until the streak breaks.
        const grow=Math.min(15,(126-kept.w)/2,(126-kept.d)/2);
        if(grow>0){kept.x-=grow;kept.z-=grow;kept.w+=2*grow;kept.d+=2*grow;bonus+=2*grow;}
        for(let i=0;i<44;i++){
          const a=Math.PI*2*i/44,ring=i%2?1.6:.9;
          particles.push({x:kept.x+kept.w/2,z:kept.z+kept.d/2,level:level+1,
            vx:Math.cos(a)*(35+Math.random()*80)*ring,vz:Math.sin(a)*(35+Math.random()*80)*ring,
            vy:35+Math.random()*95,t:0,color:colors[i%colors.length]});
        }
        flash=.55;sound.horn();
      }else sound.play("bell",{level:.6,rate:1+streak*.03});
    }else{
      streak=0;
      // A broken streak shrinks the oversized block back to its honest size.
      if(bonus){
        const shrink=Math.min(bonus,kept.w-12,kept.d-12);
        if(shrink>0){kept.x+=shrink/2;kept.z+=shrink/2;kept.w-=shrink;kept.d-=shrink;}
        bonus=0;
      }
      sound.play("woodHit",{level:.72});
    }
    blocks.push(kept);
    sweep(kept,level%6);
  }
  function poly(p,c){worldPoly(ctx,p,c);}
  function prism(b,y,color,project){
    const {x,z,w,d}=b;
    const top=[project(x,z,y+step),project(x+w,z,y+step),project(x+w,z+d,y+step),project(x,z+d,y+step)];
    const low=[project(x,z,y),project(x+w,z,y),project(x+w,z+d,y),project(x,z+d,y)];
    poly([top[1],low[1],low[2],top[2]],worldShade(color,.62));
    poly([top[2],low[2],low[3],top[3]],worldShade(color,.82));poly(top,color);
    ctx.strokeStyle=worldShade(color,1.22);ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(...top[3]);ctx.lineTo(...top[0]);ctx.lineTo(...top[1]);ctx.stroke();
    // Inner bevel keeps the cube faces from reading as flat stickers.
    ctx.strokeStyle=worldShade(color,.72);ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(...top[1]);ctx.lineTo(...low[1]);ctx.lineTo(...low[2]);ctx.stroke();
  }
  reset();
  return {
    pointer(type){if(type==="pointerdown")place();},
    key(e){if([" ","Enter"].includes(e.key)&&!e.repeat){place();return true;}return false;},
    draw(dt,H){
      if(!lost){
        const speed=[66,85,105][gameLevel()];
        advance(dt,speed);
      }else lossTime+=dt;
      fragments.forEach(f=>f.t+=dt);fragments=fragments.filter(f=>f.t<1.3);
      flashes.forEach(f=>f.t+=dt);flashes=flashes.filter(f=>f.t<.55);
      particles.forEach(p=>p.t+=dt);particles=particles.filter(p=>p.t<.9);
      flash=Math.max(0,flash-dt);
      const base=H*.70+Math.max(0,blocks.length-4)*step*lift;
      const project=(x,z,y)=>stackProject(x,z,y,base);
      const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,backdrop("#342851"));bg.addColorStop(1,backdrop("#24566b"));
      ctx.fillStyle=bg;ctx.fillRect(0,0,360,H);
      ctx.save();ctx.globalAlpha=.12;ctx.strokeStyle="#c7ddff";ctx.lineWidth=1;
      for(let i=-8;i<=8;i++){ctx.beginPath();ctx.moveTo(180+i*13,H*.46);ctx.lineTo(180+i*54,H);ctx.stroke();}
      for(let i=1;i<=7;i++){const y=H*.46+H*.54*(i/7)**1.65;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(360,y);ctx.stroke();}
      ctx.restore();
      if(base<H+100)prism({x:-66,z:-66,w:132,d:132},-step-3,"#6883a3",project);
      blocks.forEach((b,i)=>{if(base-i*step*lift<H+110)prism(b,i*step,colors[i%colors.length],project);});
      if(!lost)prism(active,blocks.length*step,colors[blocks.length%colors.length],project);
      // Foreground debris remains visible in front of the tower.
      for(const f of fragments){
        ctx.save();ctx.translate(0,30*f.t+250*f.t*f.t);ctx.globalAlpha=Math.min(1,(1.3-f.t)*3);
        prism(f.b,f.level*step,f.color,project);ctx.restore();
      }
      // Perfect placements send a crisp white rectangle outward before it fades.
      for(const f of flashes){
        const p=f.t/.55,e=1-(1-p)*(1-p),b=f.b,y=(f.level+1)*step;
        const ex=2+e*(f.big?30:17),ez=2+e*(f.big?30:17),rise=e*(f.big?26:13);
        const pts=[project(b.x-ex,b.z-ez,y+rise),project(b.x+b.w+ex,b.z-ez,y+rise),
          project(b.x+b.w+ex,b.z+b.d+ex,y+rise),project(b.x-ex,b.z+b.d+ex,y+rise)];
        ctx.save();ctx.globalAlpha=Math.pow(1-p,1.35);ctx.strokeStyle="#fff";ctx.lineWidth=(f.big?4:2.6)*(1-p)+.6;
        ctx.lineJoin="round";ctx.shadowColor="#ffffffaa";ctx.shadowBlur=(1-p)*10;
        ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(v=>ctx.lineTo(...v));ctx.closePath();ctx.stroke();ctx.restore();
      }
      for(const p of particles){
        const t=p.t,pt=project(p.x+p.vx*t,p.z+p.vz*t,p.level*step+p.vy*t-95*t*t);
        ctx.save();ctx.globalAlpha=1-t/.9;ctx.fillStyle=p.color;
        const s=4.5-t*2;ctx.fillRect(pt[0]-s/2,pt[1]-s/2,s,s);ctx.restore();
      }
      if(flash>0){ctx.fillStyle="rgba(255,244,190,"+(flash*.5)+")";ctx.fillRect(0,0,360,H);}
      hud(ctx,String(blocks.length-1));if(lost&&lossTime>.3)lostScreen(ctx,H);
    }
  };
}));
