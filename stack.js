"use strict";

// Intersect two footprints. The remaining rectangles partition the overhang
// without overlapping, including when both axes miss.
function stackCut(block, below) {
  const x = Math.max(block.x, below.x), z = Math.max(block.z, below.z);
  const r = Math.min(block.x + block.w, below.x + below.w);
  const b = Math.min(block.z + block.d, below.z + below.d);
  if (r <= x || b <= z) return { kept: null, scraps: [block] };
  const scraps = [];
  function add(px, pz, w, d) { if (w > 0 && d > 0) scraps.push({x:px,z:pz,w,d}); }
  add(block.x, block.z, x-block.x, block.d);
  add(r, block.z, block.x+block.w-r, block.d);
  add(x, block.z, r-x, z-block.z);
  add(x, b, r-x, block.z+block.d-b);
  return { kept: {x,z,w:r-x,d:b-z}, scraps };
}

// Cabinet projection with a horizontal front edge and a shorter depth axis.
function stackProject(x, z, y, base) {
  return [180+x*.98-z*.60, base+z*.88-y];
}

replaceGame("stack", root => canvasGame(root, ctx => {
  const palette = ["#ff758c","#ffb65c","#62dbc2","#759aff","#c18bff","#ff83be","#78d9ee"];
  const step = 32, limit = 112;
  let blocks, active, phase, sweep, fragments, lost, lossTime, flash, streak;
  function startSweep(below, forward) {
    // Keep depth fixed and slide along the front edge of the tower.
    sweep={lo:-limit,hi:limit-below.w};
    phase=forward?0:Math.PI;
    active={...below,x:forward?sweep.lo:sweep.hi};
  }
  function reset() {
    blocks = [{x:-60,z:-60,w:120,d:120}];
    startSweep(blocks[0],true);
    fragments = []; lost = false;
    lossTime = flash = streak = 0;
  }
  function shed(rect, level, color) {
    fragments.push({rect,level,color,t:0});
  }
  function place() {
    if (lost) { if (lossTime > .45) reset(); return; }
    const below = blocks[blocks.length-1], level = blocks.length;
    const color = palette[level % palette.length];
    // Magnetic snap makes a near-perfect tap feel intentional.
    const perfect = Math.abs(active.x-below.x)<4 && Math.abs(active.z-below.z)<4;
    if (perfect) { active.x=below.x; active.z=below.z; }
    const cut = stackCut(active, below);
    if (!cut.kept || cut.kept.w < 3 || cut.kept.d < 3) {
      shed(active,level,color); lost=true; lossTime=0;
      sound.play("error"); return;
    }
    cut.scraps.forEach(s => shed(s,level,color));
    blocks.push(cut.kept);
    streak = perfect ? streak+1 : 0;
    flash = perfect ? .75 : 0;
    sound.play(perfect?"bell":"woodHit",{rate:1+Math.min(streak,10)*.025});
    if (cut.scraps.length) sound.play("wood",{level:.65,rate:.8});
    startSweep(cut.kept,level%2===0);
  }
  reset();

  function shade(hex, factor) {
    const n = parseInt(hex.slice(1),16);
    const c = shift => Math.max(0,Math.min(255,Math.round(((n>>shift)&255)*factor)));
    return "rgb("+c(16)+","+c(8)+","+c(0)+")";
  }
  function polygon(points, color) {
    ctx.beginPath(); ctx.moveTo(points[0][0],points[0][1]);
    for (let i=1;i<points.length;i++) ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function prism(b, y, color, project) {
    const x=b.x,z=b.z,r=x+b.w,d=z+b.d;
    const top=[project(x,z,y+step),project(r,z,y+step),project(r,d,y+step),project(x,d,y+step)];
    const low=[project(x,z,y),project(r,z,y),project(r,d,y),project(x,d,y)];
    polygon([top[1],low[1],low[2],top[2]],shade(color,.68));
    polygon([top[2],low[2],low[3],top[3]],shade(color,.84));
    polygon(top,color);
    // A slim lit edge catches the light on the upper surface.
    ctx.beginPath();ctx.moveTo(top[3][0],top[3][1]);ctx.lineTo(top[0][0],top[0][1]);
    ctx.lineTo(top[1][0],top[1][1]);ctx.strokeStyle=shade(color,1.18);ctx.lineWidth=1.5;ctx.stroke();
  }
  return {
    pointer(type) { if (type === "pointerdown") place(); },
    key(e) { if ((e.key===" " || e.key==="Enter") && !e.repeat) { place(); return true; } return false; },
    draw(dt,H) {
      if (!lost) {
        const range=sweep.hi-sweep.lo;
        const speed=Math.min(145,70+blocks.length*2);
        phase=(phase+2*speed/Math.max(1,range)*dt)%(Math.PI*2);
        active.x=sweep.lo+range*(1-Math.cos(phase))*.5;
      } else lossTime+=dt;
      flash=Math.max(0,flash-dt);
      fragments.forEach(f=>f.t+=dt);
      fragments=fragments.filter(f=>f.t<1.6);
      // Reframe only when a block is placed. The moving block stays on the
      // same surface plane throughout its sweep.
      const base=H*.72+Math.max(0,blocks.length-5)*step;
      // Oblique projection keeps the sliding edge horizontal on screen.
      const project=(x,z,y)=>stackProject(x,z,y,base);

      const sky=ctx.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,backdrop("#342851")); sky.addColorStop(1,backdrop("#24566b"));
      ctx.fillStyle=sky;ctx.fillRect(0,0,360,H);
      // Quiet perspective lines establish depth behind the tower.
      ctx.save();ctx.globalAlpha=.13;ctx.strokeStyle="#b9ddff";ctx.lineWidth=1;
      for (let i=-8;i<=8;i++) {
        ctx.beginPath();ctx.moveTo(180+i*13,H*.46);ctx.lineTo(180+i*54,H);ctx.stroke();
      }
      for (let i=1;i<=7;i++) {
        const y=H*.46+H*.54*(i/7)**1.65;
        ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(360,y);ctx.stroke();
      }
      ctx.restore();
      // Falling scraps pass behind the tower silhouette as they descend.
      // Drawing them first keeps them from covering the top and front faces.
      for (const f of fragments) {
        ctx.save();ctx.translate(0,35*f.t+230*f.t*f.t);
        ctx.globalAlpha=Math.min(1,(1.6-f.t)*3);
        prism(f.rect,f.level*step,f.color,project);ctx.restore();
      }
      // Draw the base and each layer back to front.
      if (base < H+100) prism({x:-76,z:-76,w:152,d:152},-step-3,"#6883a3",project);
      blocks.forEach((b,i)=>{
        if (base-i*step < H+90) prism(b,i*step,palette[i%palette.length],project);
      });
      if (!lost) {
        prism(active,blocks.length*step,palette[blocks.length%palette.length],project);
      }
      hud(ctx,String(blocks.length-1),180,52);
      if (flash>0 && !lost) {
        ctx.save();ctx.globalAlpha=Math.min(1,flash*4);
        ctx.font="700 23px Fredoka, system-ui";ctx.textAlign="center";ctx.fillStyle="#ffe39a";
        ctx.fillText(streak>1?"PERFECT ×"+streak:"PERFECT",180,86);ctx.restore();
      }
      if (lost && lossTime>.3) lostScreen(ctx,H);
    }
  };
}));
