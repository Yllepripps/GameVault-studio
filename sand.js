"use strict";

// Each occupied cell is one grain. Colors retain two bits of per-grain shading.
class SandWorld {
  constructor(width, height, random = Math.random) {
    this.width = width; this.height = height; this.random = random;
    const n = width * height;
    this.grains = new Uint8Array(n);
    this.vx = new Int8Array(n); this.vy = new Int8Array(n);
    this.sleep = new Uint8Array(n);
    this.stamp = new Uint32Array(n); this.tick = 0;this.revision=0;this.active=false;
    this.visited = new Uint8Array(n); this.queue = new Int32Array(n);
    this.rowActive = new Uint8Array(height);
  }
  inside(x, y) { return x >= 0 && x < this.width && y >= 0 && y < this.height; }
  empty(x, y) { return this.inside(x,y) && !this.grains[y*this.width+x]; }
  put(x, y, color, vx = 0, vy = 0) {
    if (!this.empty(x,y)) return false;
    const i=y*this.width+x;
    this.grains[i]=color; this.vx[i]=vx; this.vy[i]=vy;this.sleep[i]=0;
    this.rowActive[y]=1;
    this.revision++;this.active=true;
    return true;
  }
  wakeAbove(x,y){
    if(y<=0)return;
    const row=(y-1)*this.width;
    this.rowActive[y-1]=1;
    for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<this.width)this.sleep[row+x+dx]=0;
  }
  move(from, x, y, vx, vy) {
    const to=y*this.width+x;
    this.grains[to]=this.grains[from]; this.vx[to]=vx; this.vy[to]=vy;this.sleep[to]=0;
    this.grains[from]=0; this.vx[from]=0; this.vy[from]=0;this.sleep[from]=0;
    this.rowActive[y]=1;this.rowActive[Math.floor(from/this.width)]=1;
    this.wakeAbove(from%this.width,Math.floor(from/this.width));
    this.revision++;this.active=true;
    this.stamp[to]=this.tick;
    return to;
  }
  wakeAll(){this.rowActive.fill(1);this.active=true;}
  step() {
    if(!this.active)return;
    const w=this.width, h=this.height;
    this.tick++;this.active=false;
    // Only rows that changed last tick can contain a grain that still needs
    // work. This keeps a settled dune nearly free to simulate.
    let top=h,bottom=-1;
    for(let y=0;y<h;y++)if(this.rowActive[y]){if(y<top)top=y;bottom=y;}
    if(bottom<0)return;
    this.rowActive.fill(0);
    // Alternate scan direction to avoid a persistent lean in the pile.
    const right=(this.tick & 1) === 0;
    for (let y=bottom;y>=top;y--) {
      for (let k=0;k<w;k++) {
        let x=right?k:w-1-k, yy=y, i=y*w+x;
        if (!this.grains[i] || this.sleep[i] || this.stamp[i]===this.tick) continue;
        let vx=this.vx[i], vy=this.vy[i];
        // A newly shattered piece briefly throws grains upward and sideways.
        if (vy<0) {
          const dx=Math.sign(vx);
          if (dx && this.empty(x+dx,yy-1) && this.empty(x+dx,yy)) {
            x+=dx; yy--; i=this.move(i,x,yy,vx,vy+1);
          } else if (this.empty(x,yy-1)) {
            yy--; i=this.move(i,x,yy,vx,vy+1);
          } else { this.stamp[i]=this.tick; this.vy[i]=0; }
          this.active=true;continue;
        }
        vy=Math.min(4,vy+1);
        for (let fall=0;fall<vy;fall++) {
          let nx=x, ny=yy+1;
          const drift=Math.sign(vx);
          if (drift && this.empty(x+drift,yy) && this.empty(x+drift,ny)) nx=x+drift;
          else if (!this.empty(x,ny)) {
            const first=drift || (this.random()<.5?-1:1);
            if (this.empty(x+first,ny) && this.empty(x+first,yy)) nx=x+first;
            else if (this.empty(x-first,ny) && this.empty(x-first,yy)) nx=x-first;
            else break;
          }
          i=this.move(i,nx,ny,vx,vy); x=nx; yy=ny;
        }
        // Residual sideways momentum makes impacts fan out over the surface.
        if (yy===y && vx && this.empty(x+Math.sign(vx),yy)) {
          x+=Math.sign(vx); i=this.move(i,x,yy,vx,0);
        }
        const drag = this.tick%2===0 ? Math.sign(vx) : 0;
        this.vx[i]=vx-drag;
        this.vy[i]=this.empty(x,yy+1)?vy:0;
        // A settled grain only needs another update when a supporting cell moves.
        if(!this.vx[i]&&!this.empty(x,yy+1)&&!this.empty(x-1,yy+1)&&!this.empty(x+1,yy+1))
          this.sleep[i]=1;
        if(!this.sleep[i]){this.active=true;this.rowActive[yy]=1;}
        this.stamp[i]=this.tick;
      }
    }
  }
  clearSpans() {
    const w=this.width,h=this.height,seen=this.visited,q=this.queue, clears=[];
    seen.fill(0);
    for (let y=0;y<h;y++) {
      const start=y*w, value=this.grains[start];
      if (!value || seen[start]) continue;
      const color=(value-1)>>2;
      let head=0,tail=0, spans=false;
      q[tail++]=start; seen[start]=1;
      while (head<tail) {
        const i=q[head++],x=i%w,yy=Math.floor(i/w);
        if (x===w-1) spans=true;
        // Diagonal contact joins the same color into a continuous vein.
        for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
          const nx=x+dx,ny=yy+dy;
          if ((!dx&&!dy)||nx<0||nx>=w||ny<0||ny>=h) continue;
          const n=ny*w+nx,v=this.grains[n];
          if (!seen[n] && v && ((v-1)>>2)===color) { seen[n]=1; q[tail++]=n; }
        }
      }
      if (spans) {
        const sparks=[];
        for (let j=0;j<tail;j++) {
          const i=q[j];
          if (j%24===0) sparks.push([i%w,Math.floor(i/w),this.grains[i]]);
          this.grains[i]=0; this.vx[i]=0; this.vy[i]=0;this.sleep[i]=0;
          this.wakeAbove(i%w,Math.floor(i/w));
        }
        this.revision++;this.active=true;
        clears.push({count:tail,sparks,color});
      }
    }
    return clears;
  }
}

const sandShapes = [
  [[0,0],[1,0],[2,0],[3,0]], [[0,0],[1,0],[0,1],[1,1]],
  [[0,0],[1,0],[2,0],[1,1]], [[0,0],[0,1],[1,1],[2,1]],
  [[2,0],[0,1],[1,1],[2,1]], [[1,0],[2,0],[0,1],[1,1]],
  [[0,0],[1,0],[1,1],[2,1]]
];
function rotateSandShape(shape) {
  const out=shape.map(([x,y])=>[-y,x]);
  const minX=Math.min(...out.map(p=>p[0])),minY=Math.min(...out.map(p=>p[1]));
  return out.map(([x,y])=>[x-minX,y-minY]);
}
const sandPalette = [
  ["#f3a342","#ffc76b","#ffda89","#e88935"],
  ["#ec527c","#ff769b","#ff9fbb","#c93e6c"],
  ["#36b8ce","#61dbe3","#9aeeee","#278da9"],
  ["#9368e8","#b08af5","#c8a9ff","#7653cd"]
];
const sandRGB = sandPalette.flat().map(hex=>[
  parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)
]);

// The cover shows the same material breaking into a dune.
{
  const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  const grains={};
  function grain(x,y,n,color) {
    const fill=sandPalette[color][Math.floor(noise(n)*4)];
    (grains[fill] ||= []).push("M"+Math.round(x)+" "+Math.round(y)+"h3v3h-3z");
  }
  for(let y=0;y<14;y++)for(let x=0;x<28;x++){
    if(y>=7&&x>=7&&x<21)continue;
    grain(78+x*3,8+y*3,y*28+x,0);
  }
  for(let i=0;i<130;i++){
    const t=noise(i+800),x=115+(noise(i+300)-.5)*(12+t*115),y=51+t*53;
    grain(x,y,i+1200,0);
  }
  for(let x=24;x<218;x+=3) {
    const top=117-25*Math.exp(-Math.pow((x-118)/47,2))+noise(x)*5;
    for(let y=top;y<144;y+=3)grain(x,y,x*31+y, y>130?2:0);
  }
  gameArt.sand=["#624386",Object.entries(grains).map(([fill,paths])=>'<path fill="'+fill+'" d="'+paths.join("")+'"/>').join("")];
}

replaceGame("sand", root=>canvasGame(root,(ctx,size)=>{
  const width=120, unit=7, cell=336/width, top=88;
  let H=size().H, rows=Math.max(80,Math.min(260,Math.floor((H-top-12)/cell)));
  let world=new SandWorld(width,rows), piece, next, score=0, lost=false;
  let falling=0, sim=0, settle=0, check=0, particles=[], pointer=null, previousH=H, imageTick=-1;
  const pixels=document.createElement("canvas");
  pixels.width=width; pixels.height=rows;
  let pixelCtx=pixels.getContext("2d"), image=pixelCtx.createImageData(width,rows);
  const pieceBuckets=[[],[],[],[]];
  function makePiece() {
    const shape=pick(sandShapes).map(p=>p.slice()), color=rnd(4);
    return {shape,color,x:0,y:0};
  }
  function extent(shape) { return [(Math.max(...shape.map(p=>p[0]))+1)*unit,(Math.max(...shape.map(p=>p[1]))+1)*unit]; }
  function fits(p,x,y,shape=p.shape) {
    const [w,h]=extent(shape);
    if(x<0||y<0||x+w>width||y+h>rows)return false;
    for(const [sx,sy] of shape) for(let yy=0;yy<unit;yy++) for(let xx=0;xx<unit;xx++) {
      if(world.grains[(y+sy*unit+yy)*width+x+sx*unit+xx])return false;
    }
    return true;
  }
  function spawn() {
    piece=next||makePiece(); next=makePiece();
    piece.x=Math.floor((width-extent(piece.shape)[0])/2); piece.y=0;
    if(!fits(piece,piece.x,0)){lost=true;piece=null;}
  }
  function reset() {
    world=new SandWorld(width,rows); score=0; lost=false; falling=sim=settle=check=0; particles=[];imageTick=-1;
    next=makePiece();spawn();
  }
  function shatter() {
    if(!piece)return;
    // Convert in place with no sideways kick: grains simply lose height and
    // pile up naturally instead of exploding outward.
    for(const [sx,sy] of [...piece.shape].sort((a,b)=>b[1]-a[1])) for(let yy=unit-1;yy>=0;yy--) for(let xx=0;xx<unit;xx++) {
      const x=piece.x+sx*unit+xx,y=piece.y+sy*unit+yy;
      world.put(x,y,piece.color*4+1+rnd(4),0,0);
    }
    for(let i=0;i<10;i++)particles.push({x:piece.x+(Math.random()-.5)*20,y:piece.y+(Math.random()-.4)*6,
      vx:(Math.random()-.5)*14,vy:-4-Math.random()*8,life:.55,c:piece.color*4+1+rnd(4)});
    imageTick=-1;piece=null;settle=.08;
    sound.play("sand",{rate:.86,level:.9});
  }
  function down() {
    if(!piece||lost)return;
    if(fits(piece,piece.x,piece.y+1))piece.y++;
    else shatter();
  }
  function shift(dx) {
    if(!piece||lost)return;
    const sign=Math.sign(dx);
    for(let i=0;i<Math.abs(dx);i++) {
      if(fits(piece,piece.x+sign,piece.y))piece.x+=sign;else break;
    }
  }
  function rotate() {
    if(!piece||lost)return;
    const shape=rotateSandShape(piece.shape);
    for(const kick of [0,-1,1,-3,3,-unit,unit]) {
      if(fits(piece,piece.x+kick,piece.y,shape)){piece.x+=kick;piece.shape=shape;return;}
    }
  }
  function drop() {
    if(!piece||lost)return;
    while(fits(piece,piece.x,piece.y+1))piece.y++;
    shatter();
  }
  function resizeWorld(newH) {
    const nr=Math.max(80,Math.min(260,Math.floor((newH-top-12)/cell)));
    if(nr===rows)return;
    const old=world, oldRows=rows; rows=nr; world=new SandWorld(width,rows);
    for(let y=0;y<Math.min(oldRows,rows);y++) {
      const src=(oldRows-1-y)*width,dst=(rows-1-y)*width;
      world.grains.set(old.grains.subarray(src,src+width),dst);
      world.vx.set(old.vx.subarray(src,src+width),dst);world.vy.set(old.vy.subarray(src,src+width),dst);
    }
    world.active=true;world.revision++;world.wakeAll();
    pixels.height=rows;image=pixelCtx.createImageData(width,rows);imageTick=-1;
    if(piece){piece.y=Math.max(0,Math.min(rows-extent(piece.shape)[1],piece.y+rows-oldRows));
      if(!fits(piece,piece.x,piece.y)){piece=null;lost=true;}}
  }
  reset();
  return {
    pointer(type,x,y) {
      if(lost){if(type==="pointerdown")reset();return;}
      if(type==="pointerdown")pointer={x,y,last:x,shifted:false};
      if(type==="pointermove"&&pointer) {
        const delta=x-pointer.last;
        if(Math.abs(delta)>=cell*2) {
          const n=Math.trunc(delta/cell);
          shift(n);pointer.last+=n*cell;pointer.shifted=true;
        }
      }
      if(type==="pointerup"&&pointer) {
        const dy=y-pointer.y,dx=x-pointer.x;
        if(dy>45&&dy>Math.abs(dx))drop();
        else if(!pointer.shifted&&Math.abs(dy)<25)rotate();
        pointer=null;
      }
      if(type==="pointercancel")pointer=null;
    },
    key(e) {
      if(lost&&e.key==="Enter"){reset();return true;}
      if(["ArrowLeft","a","A"].includes(e.key)){shift(3);return true;}
      if(["ArrowRight","d","D"].includes(e.key)){shift(3);return true;}
      if(["ArrowUp","w","W"].includes(e.key)){rotate();return true;}
      if(["ArrowDown","s","S"].includes(e.key)){for(let i=0;i<3;i++)down();return true;}
      if(e.key===" "){drop();return true;}return false;
    },
    draw(dt,height) {
      H=height;
      if(Math.abs(H-previousH)>2){resizeWorld(H);previousH=H;}
      if(!lost) {
        sim+=dt;
        while(sim>=1/40) {
          sim-=1/40; world.step(); check++;
          if(check>=12) {
            check=0;
            for(const clear of world.clearSpans()) {
              score+=Math.max(1,Math.floor(clear.count/8));
              for(const [x,y,c] of clear.sparks) particles.push({x,y,vx:(Math.random()-.5)*16,vy:-5-Math.random()*12,life:.65,c});
              sound.play("glass",{rate:1+clear.color*.08,level:.85});
            }
          }
        }
        if(piece) {
          falling+=dt*([16,22,29][gameLevel()]+Math.min(35,score/35));
          while(falling>=1&&piece){falling--;down();}
        } else {
          settle-=dt;if(settle<=0){falling=0;spawn();}
        }
      }
      ctx.fillStyle=backdrop("#282346");ctx.fillRect(0,0,360,H);
      rounded(ctx,5,top-6,350,rows*cell+12,12,"#695588");
      rounded(ctx,9,top-3,342,rows*cell+6,8,"#1d1935");
      if(imageTick!==world.revision){
        const data=image.data;
        for(let i=0;i<world.grains.length;i++) {
          const v=world.grains[i],j=i*4;
          if(v){const c=sandRGB[v-1];data[j]=c[0];data[j+1]=c[1];data[j+2]=c[2];data[j+3]=255;}
          else data[j+3]=0;
        }
        pixelCtx.putImageData(image,0,0);imageTick=world.revision;
      }
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(pixels,12,top,width*cell,rows*cell);
      if(piece) {
        const smooth=fits(piece,piece.x,piece.y+1)?falling:0;
        // Group grains by palette shade so the whole piece costs four state
        // changes instead of one per grain.
        for(const list of pieceBuckets)list.length=0;
        for(const [sx,sy] of piece.shape) for(let yy=0;yy<unit;yy++) for(let xx=0;xx<unit;xx++) {
          const x=piece.x+sx*unit+xx,y=piece.y+sy*unit+yy;
          const hash=Math.imul(x+17,374761393)^Math.imul(y+31,668265263);
          const k=((hash^(hash>>>13))>>>0)%4;
          pieceBuckets[k].push(12+x*cell,top+(y+smooth)*cell);
        }
        for(let k=0;k<4;k++){
          const list=pieceBuckets[k];if(!list.length)continue;
          ctx.fillStyle=sandPalette[piece.color][k];
          for(let i=0;i<list.length;i+=2)ctx.fillRect(list[i],list[i+1],cell+.25,cell+.25);
        }
      }
      ctx.restore();
      for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=25*dt;
        ctx.fillStyle=sandRGB[p.c-1]?sandPalette[(p.c-1)>>2][(p.c-1)&3]:"#fff";
        ctx.fillRect(12+p.x*cell,top+p.y*cell,cell*1.5,cell*1.5);
      }
      particles=particles.filter(p=>p.life>0);
      hud(ctx,String(score),180,43);
      if(next) {
        const [nw,nh]=extent(next.shape),s=3,ox=300-nw*s/2,oy=54-nh*s/2;
        rounded(ctx,244,8,112,76,12,"#ffffff12");
        ctx.font="800 15px Fredoka, system-ui";ctx.textAlign="center";ctx.fillStyle="#f5dcad";ctx.fillText("NEXT",300,25);
        for(const [x,y] of next.shape){
          const px=ox+x*unit*s,py=oy+y*unit*s,w=unit*s-1.2;
          ctx.fillStyle=sandPalette[next.color][3];ctx.fillRect(px,py+2,w,w-1);
          ctx.fillStyle=sandPalette[next.color][1];ctx.fillRect(px,py,w,w-3);
          ctx.fillStyle=sandPalette[next.color][2];ctx.fillRect(px+1,py,w-2,2);
        }
      }
      if(lost)lostScreen(ctx,H);
    }
  };
}));
