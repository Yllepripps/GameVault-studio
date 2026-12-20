"use strict";

const fruitKinds=["grapes","cherry","apple","orange","pear","peach","pineapple","melon","carrot","banana"];
const fruitPaint=["#8957d6","#e83956","#e8483d","#f69032","#a5c64c","#f39172","#e5ad36","#65ad55","#f18131","#f0c63e"];
function paintFruit(ctx,x,y,r,kind){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);
  const color=fruitPaint[kind];
  const ellipse=(a,b,c,d,fill,rot=0)=>{
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(a,b,c,d,rot,0,Math.PI*2);ctx.fill();
  };
  function leaf(a,b,rot){
    ellipse(a,b,.33,.13,"#397d46",rot);ellipse(a-.02,b-.03,.24,.065,"#78b955",rot);
  }
  function stem(){
    ctx.strokeStyle="#79502d";ctx.lineWidth=.11;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(0,-.7);ctx.quadraticCurveTo(-.08,-1.03,.12,-1.15);ctx.stroke();
  }
  if(kind===0){
    stem();leaf(.28,-1.03,-.35);
    for(const [a,b] of [[-.36,-.45],[.04,-.5],[.4,-.38],[-.5,-.05],[-.1,-.08],[.3,.03],[-.3,.32],[.12,.34],[0,.66]]){
      ellipse(a,b,.28,.29,"#6338a1");ellipse(a-.035,b-.04,.24,.24,"#a36fe2");
      ellipse(a-.11,b-.13,.075,.05,"#d4b8ff");
    }
  }else if(kind===8){
    leaf(-.18,-.92,-1.9);leaf(.13,-.98,-1.1);leaf(.34,-.88,-.65);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-.5,-.65);
    ctx.quadraticCurveTo(0,-.95,.5,-.65);ctx.quadraticCurveTo(.4,.1,0,1);
    ctx.quadraticCurveTo(-.42,.12,-.5,-.65);ctx.fill();
    ctx.strokeStyle="#bd5329";ctx.lineWidth=.07;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-.38+i*.09,-.36+i*.37);ctx.lineTo(-.04,-.26+i*.37);ctx.stroke();}
  }else if(kind===9){
    ctx.fillStyle="#a87827";ctx.beginPath();ctx.moveTo(-.82,-.7);ctx.quadraticCurveTo(-.1,.55,.92,-.6);
    ctx.quadraticCurveTo(.56,.75,-.38,.66);ctx.quadraticCurveTo(-1,.38,-.82,-.7);ctx.fill();
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-.78,-.75);ctx.quadraticCurveTo(-.1,.35,.9,-.65);
    ctx.quadraticCurveTo(.48,.58,-.38,.53);ctx.quadraticCurveTo(-.9,.2,-.78,-.75);ctx.fill();
    ctx.strokeStyle="#ffe57c";ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(-.6,-.25);ctx.quadraticCurveTo(-.1,.6,.58,-.12);ctx.stroke();
  }else{
    const grad=ctx.createLinearGradient(-.7,-.8,.7,.9);
    grad.addColorStop(0,"#fff1c0");grad.addColorStop(.24,color);grad.addColorStop(1,"#593349");
    ctx.fillStyle=grad;ctx.beginPath();
    if(kind===4){
      ctx.moveTo(0,-.95);ctx.bezierCurveTo(.45,-.98,.32,-.4,.65,-.05);
      ctx.bezierCurveTo(1,.4,.72,.95,0,.98);ctx.bezierCurveTo(-.72,.95,-1,.4,-.65,-.05);
      ctx.bezierCurveTo(-.32,-.4,-.45,-.98,0,-.95);
    }else if(kind===2||kind===5||kind===1){
      ctx.moveTo(0,-.72);ctx.bezierCurveTo(-.65,-1.15,-1,-.5,-.88,.15);
      ctx.bezierCurveTo(-.78,.85,-.35,1.05,0,.84);
      ctx.bezierCurveTo(.4,1.06,.87,.7,.92,.05);ctx.bezierCurveTo(1,-.7,.45,-1.02,0,-.72);
    }else ctx.arc(0,0,.92,0,Math.PI*2);
    ctx.fill();ellipse(-.4,-.38,.2,.11,"#ffffff65",-.7);
    if(kind===6){
      ctx.strokeStyle="#ad762c";ctx.lineWidth=.045;
      for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(-.65,i*.28-.3);ctx.lineTo(.65,i*.28+.3);ctx.stroke();
        ctx.beginPath();ctx.moveTo(-.65,i*.28+.3);ctx.lineTo(.65,i*.28-.3);ctx.stroke();}
      for(let i=-1;i<=1;i++)leaf(i*.22,-.88,-1.57+i*.45);
    }else if(kind===2||kind===4||kind===1){stem();leaf(.28,-1.02,-.35);}
    else if(kind===7){
      ctx.strokeStyle="#398f49";ctx.lineWidth=.13;
      for(let i=-1;i<=1;i++){ctx.beginPath();ctx.ellipse(i*.33,0,.13,.8,0,0,Math.PI*2);ctx.stroke();}
    }
  }
  ctx.restore();
}

replaceGame("snake",root=>canvasGame(root,(ctx,size,canvas)=>{
  const cols=16,cell=360/cols,kinds=[2,6,4,8,0,9,1,3,5,7];
  let snake,previous,dir,queued,food,acc,lost,score,rows,death=0,clock=0;
  const interval=[.21,.16,.12,.085][gameLevel()];
  function place(){
    const free=[];
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)
      if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
    food=free.length?{pos:pick(free),kind:pick(kinds)}:null;
    if(!food)lost=true;
  }
  function reset(){
    rows=Math.max(12,Math.floor(size().H/cell));
    snake=[[7,6],[6,6],[5,6],[4,6],[3,6],[2,6]];previous=snake.map(p=>p.slice());
    dir=queued=[1,0];acc=score=death=clock=0;lost=false;place();
  }
  function turn(dx,dy){if(!lost&&dx!==-dir[0]||!lost&&dy!==-dir[1])queued=[dx,dy];}
  reset();const cleanup=steer(canvas,turn);
  canvas.addEventListener("pointerdown",restart);
  function restart(){if(lost)reset();}
  function step(){
    dir=queued;const p=[snake[0][0]+dir[0],snake[0][1]+dir[1]];
    const eat=food&&p[0]===food.pos[0]&&p[1]===food.pos[1];
    if(p[0]<0||p[0]>=cols||p[1]<0||p[1]>=rows||
      snake.slice(0,eat?undefined:-1).some(q=>q[0]===p[0]&&q[1]===p[1])){
      lost=true;death=0;sound.play("error",{level:.65});return;
    }
    previous=snake.map(q=>q.slice());snake.unshift(p);
    if(eat){score++;sound.crunch();sound.play("wood",{rate:1.45,level:.16});place();}else snake.pop();
  }
  function body(points,width,color,start=0,end=points.length-1){
    if(!points.length)return;
    ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=width;ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(...points[start]);
    for(let i=start+1;i<=end;i++)ctx.lineTo(...points[i]);
    ctx.stroke();
  }
  function smoothBody(points){
    const out=[points[0]];
    let a=points[0];
    for(let i=1;i<points.length;i++){
      const b=points[i],c=i===points.length-1?b:[(b[0]+points[i+1][0])/2,(b[1]+points[i+1][1])/2];
      for(let j=1;j<=6;j++){
        const t=j/6,u=1-t;out.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]);
      }
      a=c;
    }
    return out.map(([x,y],i)=>{
      if(i===0||i===out.length-1)return [x,y];
      const a=out[i-1],b=out[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
      const wave=Math.sin(i*.22-clock*5)*cell*.065*Math.sin(Math.PI*i/out.length);
      return [x-dy/len*wave,y+dx/len*wave];
    });
  }
  return {
    draw(dt,H){
      clock+=dt;
      if(!lost){acc+=dt;while(acc>=interval&&!lost){acc-=interval;step();}}
      else death=Math.min(.4,death+dt);
      ctx.fillStyle=backdrop("#397e49");ctx.fillRect(0,0,360,H);
      ctx.fillStyle="#ffffff0a";
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if((x+y)%2===0)ctx.fillRect(x*cell,y*cell,cell,cell);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const hash=(Math.imul(x+11,73856093)^Math.imul(y+7,19349663))>>>0;
        if(hash%9!==0)continue;
        const px=(x+.3+(hash%5)*.09)*cell,py=(y+.67)*cell;
        ctx.strokeStyle="#b6e68644";ctx.lineWidth=1.5;ctx.beginPath();
        ctx.moveTo(px-4,py-4);ctx.lineTo(px,py);ctx.lineTo(px+3,py-6);ctx.stroke();
      }
      if(food){
        const x=(food.pos[0]+.5)*cell,y=(food.pos[1]+.5)*cell;
        ctx.fillStyle="#234e3388";ctx.beginPath();ctx.ellipse(x,y+7,9,3,0,0,Math.PI*2);ctx.fill();
        paintFruit(ctx,x,y,cell*.52,food.kind);
      }
      const p=lost?1:Math.min(1,acc/interval);
      const points=snake.map((q,i)=>{
        const old=previous[Math.min(i,previous.length-1)]||q;
        return [(old[0]+(q[0]-old[0])*p+.5)*cell,(old[1]+(q[1]-old[1])*p+.5)*cell];
      });
      const smooth=smoothBody(points),tail=Math.floor(smooth.length*.73);
      body(smooth.map(([x,y])=>[x,y+3]),cell*.83,"#244a2a88",0,tail);
      body(smooth,cell*.81,"#bd8721",0,tail);body(smooth,cell*.67,"#f7cf35",0,tail);
      body(smooth,cell*.16,"#ffe87999",0,tail);
      for(let i=tail;i<smooth.length-1;i++){
        const t=(i-tail)/(smooth.length-tail),w=cell*(.79-.67*t);
        body(smooth,w,"#bd8721",i,i+1);body(smooth,w*.81,"#f7cf35",i,i+1);
      }
      for(let i=7;i<tail;i+=5){
        const p=smooth[i],a=smooth[i-1],b=smooth[i+1],ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
        ctx.save();ctx.translate(...p);ctx.rotate(ang);ctx.strokeStyle="#b98127aa";ctx.lineWidth=1.4;
        ctx.beginPath();ctx.moveTo(-2,-cell*.22);ctx.lineTo(1,0);ctx.lineTo(-2,cell*.22);ctx.stroke();ctx.restore();
      }
      const [x,y]=points[0],d=dir,pop=lost?1+Math.sin(Math.min(1,death/.4)*Math.PI)*.55:1;
      const blink=lost?1:(Math.sin(clock*2.6+1)>.962?.16:1);
      const tongue=lost?0:Math.max(0,Math.sin(clock*7))*cell*.14;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(d[1],d[0]));
      ctx.fillStyle="#e1a624";ctx.beginPath();ctx.ellipse(1,2,cell*.55,cell*.45,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#ffdf49";ctx.beginPath();ctx.ellipse(1,0,cell*.55,cell*.45,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#c99a1d66";ctx.beginPath();ctx.ellipse(cell*.3,0,cell*.16,cell*.3,0,0,Math.PI*2);ctx.fill();
      // Forked tongue flicks out on the beat.
      if(tongue>1){
        ctx.strokeStyle="#e85a6a";ctx.lineWidth=2;ctx.lineCap="round";
        ctx.beginPath();ctx.moveTo(cell*.5,0);ctx.lineTo(cell*.58+tongue,0);
        ctx.lineTo(cell*.68+tongue,-3);ctx.moveTo(cell*.58+tongue,0);ctx.lineTo(cell*.68+tongue,3);ctx.stroke();
      }
      for(const s of [-1,1]){
        const ex=cell*.17,ey=s*cell*.21*pop;
        ctx.save();ctx.translate(ex,ey);ctx.scale(1,blink);
        circle(ctx,0,0,cell*.18*pop,"#fff8dc");
        if(lost){
          ctx.strokeStyle="#4a3226";ctx.lineWidth=2.2;ctx.lineCap="round";
          ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(4,-4);ctx.lineTo(-4,4);ctx.stroke();
        }else{
          circle(ctx,cell*.055,0,cell*.085,"#38301f");
          circle(ctx,cell*.085,-cell*.035,cell*.027,"#ffffff");
        }
        ctx.restore();
      }
      // A dizzy little halo when the snake is gone.
      if(lost){
        ctx.strokeStyle="#ffe879aa";ctx.lineWidth=1.5;ctx.setLineDash([3,4]);
        ctx.beginPath();ctx.arc(0,-cell*.15,cell*.62,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      }
      ctx.restore();
      hud(ctx,String(score));if(lost)lostScreen(ctx,H);
    },destroy(){cleanup();canvas.removeEventListener("pointerdown",restart);}
  };
}));

function worldShade(hex,f){
  const n=parseInt(hex.slice(1),16),v=s=>Math.min(255,Math.round(((n>>s)&255)*f));
  return "rgb("+v(16)+","+v(8)+","+v(0)+")";
}
function worldPoly(ctx,pts,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();ctx.fill();
}
// ---- Small 3D toolkit shared by 3D arcade worlds (no WebGL required) ----
function orbitEye(target,dist,yaw,pitch){
  return [target[0]+dist*Math.sin(yaw)*Math.cos(pitch),target[1]+dist*Math.sin(pitch),target[2]+dist*Math.cos(yaw)*Math.cos(pitch)];
}
function viewMake(eye,target,focal,cx,cy){
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
  const f=norm(sub(target,eye)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  const project=(x,y,z)=>{
    const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2];
    const Z=Math.max(.1,dx*f[0]+dy*f[1]+dz*f[2]),s=focal/Z;
    return [cx+(dx*r[0]+dy*r[1]+dz*r[2])*s,cy-(dx*u[0]+dy*u[1]+dz*u[2])*s,Z,s];
  };
  return {project,eye,dot,cross,norm,sub,focal};
}
function fill3(ctx,V,pts,fill,stroke,lineWidth){
  ctx.beginPath();
  for(let i=0;i<pts.length;i++){
    const p=V.project(pts[i][0],pts[i][1],pts[i][2]);
    if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
  }
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth||.7;ctx.lineJoin="round";ctx.stroke();}
}
function drawPrism3D(ctx,V,cx,y0,y1,cz,r0,r1,segs,baseColor,topColor){
  const light=V.norm([-.35,.9,.5]);
  const bot=[],top=[];
  for(let i=0;i<segs;i++){
    const a=i/segs*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    bot.push([cx+c*r0,y0,cz+s*r0]);top.push([cx+c*r1,y1,cz+s*r1]);
  }
  const sides=[];
  for(let i=0;i<segs;i++){
    const j=(i+1)%segs,mid=(i+.5)/segs*Math.PI*2;
    const n=V.norm([Math.cos(mid),.28,Math.sin(mid)]);
    const cpt=[cx+Math.cos(mid)*(r0+r1)/2,(y0+y1)/2,cz+Math.sin(mid)*(r0+r1)/2];
    if(V.dot(n,[V.eye[0]-cpt[0],V.eye[1]-cpt[1],V.eye[2]-cpt[2]])<=0)continue;
    const k=.42+.72*Math.max(0,V.dot(n,light))+.16*Math.pow(Math.max(0,V.dot(n,V.norm([.45,.75,.5]))),6);
    sides.push({pts:[bot[i],bot[j],top[j],top[i]],depth:V.project(cpt[0],cpt[1],cpt[2])[2],color:worldShade(baseColor,k)});
  }
  sides.sort((a,b)=>b.depth-a.depth);
  for(const f of sides)fill3(ctx,V,f.pts,f.color,f.color,.6);
  fill3(ctx,V,top,topColor,worldShade(topColor,.78),.8);
}
function drawNut3D(ctx,V,cx,cy,cz,rot,color,R,h){
  const n=8,light=V.norm([-.35,.9,.5]);
  const topR=R*.9,holeR=R*.4;
  const top=[],bot=[],inTop=[],inBot=[];
  for(let i=0;i<n;i++){
    const a=rot+i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    top.push([cx+c*topR,cy+h/2,cz+s*topR]);
    bot.push([cx+c*R,cy-h/2,cz+s*R]);
    inTop.push([cx+c*holeR,cy+h/2,cz+s*holeR]);
    inBot.push([cx+c*holeR,cy-h/2,cz+s*holeR]);
  }
  const faces=[];
  const add=(pts,normal,fill)=>{
    const f={pts,fill,depth:0};
    let mx=0,my=0,mz=0;
    for(const p of pts){mx+=p[0];my+=p[1];mz+=p[2];}
    mx/=pts.length;my/=pts.length;mz/=pts.length;
    if(V.dot(normal,[V.eye[0]-mx,V.eye[1]-my,V.eye[2]-mz])<=.0001)return;
    f.depth=V.project(mx,my,mz)[2];faces.push(f);
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n,mid=(i+.5)/n*Math.PI*2;
    const nOut=V.norm([Math.cos(mid),.32,Math.sin(mid)]);
    add([bot[i],bot[j],top[j],top[i]],nOut,worldShade(color,.6+.56*Math.max(0,V.dot(nOut,light))));
    const t=1.2+.05*Math.cos(mid*2+.5);
    add([top[i],top[j],inTop[j],inTop[i]],[0,1,0],worldShade(color,t));
    const nIn=V.norm([-Math.cos(mid),.35,-Math.sin(mid)]);
    add([inBot[i],inBot[j],inTop[j],inTop[i]],nIn,worldShade(color,.38+.35*Math.max(0,V.dot(nIn,light))));
  }
  faces.sort((a,b)=>b.depth-a.depth);
  for(const f of faces)fill3(ctx,V,f.pts,f.fill,f.fill,.75);
  // Rim glints make the octagonal top read as machined metal.
  fill3(ctx,V,top,"rgba(0,0,0,0)","rgba(255,255,255,.34)",1.05);
  fill3(ctx,V,inTop,"rgba(0,0,0,0)","rgba(22,14,34,.5)",1);
}

replaceGame("nuts",root=>canvasGame(root,(ctx,size)=>{
  const colors=["#ef5363","#f8bd3a","#3f93ec","#4cc97f","#a873f0","#f58b43","#2ec7bd","#ee78b4"];
  const count=[5,7,9][gameLevel()],stands=count+2,cap=4;
  const cols=stands<=6?3:stands<=8?4:stands<=10?5:6,rows=Math.ceil(stands/cols);
  const spacingX=cols===3?1.9:cols===4?1.62:cols===5?1.42:1.22,spacingZ=2.5;
  const baseY=.3,nutH=.34,nutR=.6,stepY=.39,rodTop=3.28,liftY=3.04;
  const slotY=j=>baseY+.15+j*stepY;
  let stacks,selected,lift,transfer,moves,won,bad,badT,drop,lastView,clock=0;
  function slot(i){const row=Math.floor(i/cols),col=i%cols;return [(col-(cols-1)/2)*spacingX,(row-(rows-1)/2)*spacingZ];}
  function solved(){return stacks.every(s=>!s.length||(s.length===cap&&s.every(v=>v===s[0])));}
  function fresh(){
    stacks=Array.from({length:stands},(_,i)=>i<count?Array(cap).fill(i):[]);
    let last=null;
    const legal=()=>{
      const options=[];
      for(let a=0;a<stands;a++)for(let b=0;b<stands;b++){
        const src=stacks[a],dst=stacks[b],v=src.at(-1);
        if(a!==b&&src.length&&dst.length<cap&&(!dst.length||dst.at(-1)===v)&&!(last&&last[0]===b&&last[1]===a))options.push([a,b]);
      }
      return options;
    };
    for(let k=0;k<count*48;k++){
      const options=legal();if(!options.length)break;
      // Prefer moves that mix colors onto a new stand so the puzzle is not trivial.
      const mixed=options.filter(([a,b])=>stacks[b].length&&stacks[b].at(-1)!==(stacks[a].length>1?stacks[a].at(-2):-1));
      const [a,b]=pick(mixed.length&&Math.random()<.62?mixed:options);
      stacks[b].push(stacks[a].pop());last=[a,b];
    }
    for(let guard=0;guard<40&&solved();guard++){
      const options=legal();if(!options.length)break;
      const [a,b]=pick(options);stacks[b].push(stacks[a].pop());last=[a,b];
    }
    selected=-1;lift=0;transfer=null;moves=0;won=false;bad=-1;badT=0;drop=null;
  }
  function choose(i){
    if(won){fresh();return;}
    if(transfer)return;
    if(selected<0){if(stacks[i].length){selected=i;lift=0;sound.play("metal",{level:.62,rate:1.04});}return;}
    if(selected===i){selected=-1;lift=0;sound.play("metal",{level:.46,rate:.9});return;}
    const a=stacks[selected],b=stacks[i],v=a.at(-1);
    if(b.length>=cap||(b.length&&b.at(-1)!==v)){bad=i;badT=.38;sound.play("error",{level:.5});return;}
    const [fx,fz]=slot(selected),[tx,tz]=slot(i);
    const e=lift*lift*(3-2*lift);
    const fromY=slotY(a.length-1)*(1-e)+liftY*e;
    a.pop();
    transfer={from:selected,to:i,color:v,t:0,dur:.64,fromY,toY:slotY(b.length),fromRot:lift*Math.PI*4,fx,fz,tx,tz};
    selected=-1;lift=0;
    sound.play("metal",{level:.5,rate:1.35});
  }
  function drawStand(ctx,V,i,time){
    const [sx0,sz]=slot(i);let sx=sx0;
    if(bad===i&&badT>0)sx+=Math.sin(badT*62)*.075*(badT/.38);
    const base=V.project(sx,0,sz),P=V.project;
    const sc=base[3]/56; // px-per-world-unit normalised to screen scale
    // Soft floor shadow, no square tile under the stand.
    ctx.save();ctx.translate(base[0]+2*sc,base[1]+3*sc);
    ctx.fillStyle="rgba(8,6,20,.20)";ctx.beginPath();ctx.ellipse(0,0,58*sc,19*sc,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="rgba(8,6,20,.26)";ctx.beginPath();ctx.ellipse(0,0,36*sc,11*sc,0,0,Math.PI*2);ctx.fill();ctx.restore();
    // Turned metal pedestal + threaded stand.
    drawPrism3D(ctx,V,sx,0,.27,sz,.54,.47,14,"#aeb9d2","#e7edf9");
    drawPrism3D(ctx,V,sx,.2,.31,sz,.25,.2,10,"#7d88a3","#cfd8ea");
    drawPrism3D(ctx,V,sx,.27,rodTop,sz,.105,.095,10,"#c2cce0","#f4f7ff");
    // Threading rings up the rod give the screw a tactile read.
    for(let y=.55;y<rodTop-.1;y+=.24){
      const a=P(sx-.108,y,sz),b=P(sx+.108,y+.035,sz);
      ctx.strokeStyle="rgba(58,66,96,.55)";ctx.lineWidth=Math.max(.7,1.1*a[3]);
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }
    const stack=stacks[i],topIndex=stack.length-1;
    stack.forEach((v,j)=>{
      let y=slotY(j),rot=(i*.37+j*.61)%1.2;
      if(j===topIndex){
        if(i===selected){const e=lift*lift*(3-2*lift);y=slotY(j)*(1-e)+liftY*e;rot+=e*Math.PI*4;}
        if(drop&&drop.to===i){const t=Math.min(1,drop.t/.22);y+=Math.sin(t*Math.PI)*.055;}
      }
      drawNut3D(ctx,V,sx,y,sz,rot,colors[v],nutR,nutH);
    });
  }
  fresh();
  return {
    pointer(type,x,y){
      if(type!=="pointerdown")return;
      const V=lastView;if(!V)return;
      let best=-1,bestD=Infinity;
      for(let i=0;i<stands;i++){
        const [sx,sz]=slot(i);
        const b=V.project(sx,.1,sz),t=V.project(sx,3.15,sz);
        const vx=t[0]-b[0],vy=t[1]-b[1],wx=x-b[0],wy=y-b[1];
        const k=Math.max(0,Math.min(1,(wx*vx+wy*vy)/(vx*vx+vy*vy||1)));
        const d=Math.hypot(wx-vx*k,wy-vy*k);
        if(d<bestD){bestD=d;best=i;}
      }
      if(best>=0&&bestD<Math.min(48,size().W*.145))choose(best);
    },
    draw(dt,H){
      clock+=dt;if(selected>=0)lift=Math.min(1,lift+dt/.24);
      if(badT>0)badT=Math.max(0,badT-dt);
      if(drop){drop.t+=dt;if(drop.t>.24)drop=null;}
      if(transfer){
        transfer.t+=dt;
        if(transfer.t>=transfer.dur){
          stacks[transfer.to].push(transfer.color);
          moves++;drop={to:transfer.to,t:0};
          const landed=transfer.to;transfer=null;
          sound.play("metalHit",{level:.8,rate:.9+stacks[landed].length*.03});
          won=solved();if(won)celebrate("nuts");
        }
      }
      // High, top-right camera so the octagonal nuts and their stands read in 3D.
      const target=[0,1.5,0],eye=orbitEye(target,12.6,.7,1.05);
      const focal=Math.min(640,H*1.02);
      const V=viewMake(eye,target,focal,180,H*.59);lastView=V;
      const P=V.project;
      const g=ctx.createLinearGradient(0,0,0,H);
      g.addColorStop(0,backdrop("#211c3d"));g.addColorStop(.55,backdrop("#322a5e"));g.addColorStop(1,backdrop("#1a1730"));
      ctx.fillStyle=g;ctx.fillRect(0,0,360,H);
      // Glow pool and drifting dust behind the table.
      for(const [r,a] of [[210,.045],[150,.06],[95,.075],[48,.09]]){ctx.fillStyle="rgba(150,130,255,"+a+")";ctx.beginPath();ctx.arc(225,Math.max(120,H*.2),r,0,Math.PI*2);ctx.fill();}
      for(let i=0;i<14;i++){
        const px=((i*97+31)%360),py=80+((i*131+40)%Math.max(160,H-140));
        const r=1+((i*7)%5)*.55;
        circle(ctx,px+(Math.sin(i*2.1+clock*.95)*6),py,r,"#ffffff12");
      }
      // Single glossy oval workbench (no squares under stands).
      const rx=cols===6?4.2:cols===5?3.95:cols===4?3.72:3.05,rz=rows===2?2.45:3.1;
      const segs=40,sides=[];
      for(let i=0;i<segs;i++){
        const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2,mid=(a0+a1)/2;
        const p=(a,y)=>[Math.cos(a)*rx,y,Math.sin(a)*rz];
        const n=V.norm([Math.cos(mid)/rx,0,Math.sin(mid)/rz]),cpt=p(mid,-.16);
        if(V.dot(n,[V.eye[0]-cpt[0],V.eye[1]-cpt[1],V.eye[2]-cpt[2]])<=0)continue;
        sides.push({pts:[p(a0,0),p(a1,0),p(a1,-.32),p(a0,-.32)],depth:P(cpt[0],cpt[1],cpt[2])[2],a:mid});
      }
      sides.sort((a,b)=>b.depth-a.depth);
      for(const s of sides)fill3(ctx,V,s.pts,worldShade("#4c5387",.55+.35*Math.max(0,Math.cos(s.a-1.1))),"rgba(20,18,45,.35)",.6);
      const t0=P(-rx,0,-rz),t1=P(rx,0,rz);
      const tg=ctx.createLinearGradient(t0[0]-40,t0[1]-30,t1[0]+30,t1[1]+40);
      tg.addColorStop(0,"#7d88d6");tg.addColorStop(.42,"#4d5597");tg.addColorStop(1,"#2d3266");
      const topPts=[];for(let i=0;i<segs;i++)topPts.push([Math.cos(i/segs*Math.PI*2)*rx,0,Math.sin(i/segs*Math.PI*2)*rz]);
      fill3(ctx,V,topPts,tg,"rgba(255,255,255,.22)",1.6);
      // Inset rim + playful painted ring on the bench.
      const ringPts=[];for(let i=0;i<segs;i++)ringPts.push([Math.cos(i/segs*Math.PI*2)*rx*.82,.012,Math.sin(i/segs*Math.PI*2)*rz*.78]);
      fill3(ctx,V,ringPts,"rgba(255,255,255,0)","rgba(255,255,255,.12)",1.3);
      // Far-to-near stand order.
      const order=Array.from({length:stands},(_,i)=>{const [sx,sz]=slot(i);return {i,depth:P(sx,0,sz)[2]};}).sort((a,b)=>b.depth-a.depth);
      const now=performance.now()/1000;
      for(const {i} of order)drawStand(ctx,V,i,now);
      // Nut in flight between stands.
      if(transfer){
        const p=Math.min(1,transfer.t/transfer.dur),e=p*p*(3-2*p);
        const x=transfer.fx+(transfer.tx-transfer.fx)*e,z=transfer.fz+(transfer.tz-transfer.fz)*e;
        const y=transfer.fromY+(transfer.toY-transfer.fromY)*e+Math.sin(Math.PI*e)*1.25;
        // A final twist as it settles onto the thread.
        const screw=Math.max(0,(p-.72)/.28);
        const spin=transfer.fromRot+e*Math.PI*8+screw*Math.PI*2;
        // Soft shadow tracks the flight below.
        const sp=P(x,0,z);
        ctx.fillStyle="rgba(8,6,20,.28)";ctx.beginPath();ctx.ellipse(sp[0],sp[1],30*sp[3]/56*(1-.25*Math.sin(Math.PI*e)),10*sp[3]/56,0,0,Math.PI*2);ctx.fill();
        drawNut3D(ctx,V,x,y,z,spin,colors[transfer.color],nutR,nutH);
        if(screw>0){
          ctx.save();ctx.globalAlpha=(1-screw)*.7;ctx.strokeStyle="#fff3c8";ctx.lineWidth=1.6;
          ctx.beginPath();ctx.ellipse(sp[0],sp[1],30*sp[3]/56*(1+screw),10*sp[3]/56*(1+screw),0,0,Math.PI*2);ctx.stroke();ctx.restore();
        }
      }
      hud(ctx,won?"Sorted!":String(moves));
    }
  };
}));

replaceGame("hoops",root=>canvasGame(root,(ctx,size)=>{
  let y,vy,hoops,score,lost,time,shake,sparks,trail;
  const speed=[135,160,190][gameLevel()],radius=14,ballX=70;
  function reset(){y=.46;vy=0;hoops=[];score=0;lost=false;time=0;shake=0;sparks=[];trail=[];}
  function jump(){if(lost){reset();return;}vy=-292;sound.play("soft",{rate:1.15,level:.55});}
  const holeFor=H=>Math.min(62,H*.125);
  function spawn(H){
    hoops.push({x:400,y:.28+Math.random()*.44,angle:(Math.random()*2-1)*.95,
      passed:false,done:false,cool:0,bounce:0,glow:0,phase:Math.random()*6.28});
  }
  function ringPoint(o,H,t){
    const hole=holeFor(H),rx=14,ry=hole;
    const ca=Math.cos(o.angle),sa=Math.sin(o.angle);
    const x=Math.cos(t)*rx,yy=Math.sin(t)*ry;
    return [o.x+x*ca-yy*sa,o.y*H+x*sa+yy*ca];
  }
  function ringHalf(o,H,front){
    const depth=t=>front?Math.cos(t)>=0:Math.cos(t)<0;
    for(const [w,dy,col] of front?[[12,3,"#8f4420"],[8.5,0,"#ffb542"],[2.4,-2.6,"#ffe9b4"]]:
                                     [[9,2,"#6d3418"],[6,0,"#c98536"]]){
      ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
      let joined=false;
      for(let i=0;i<72;i++){
        const t0=i/72*Math.PI*2,t1=(i+1)/72*Math.PI*2;
        if(!depth((t0+t1)/2)){joined=false;continue;}
        const p=ringPoint(o,H,t0),q=ringPoint(o,H,t1);
        if(!joined)ctx.moveTo(p[0],p[1]+dy);
        ctx.lineTo(q[0],q[1]+dy);joined=true;
      }
      ctx.stroke();
    }
    if(front){
      // Chunky bead highlight makes the near rim read as shiny plastic.
      for(let i=0;i<72;i++){
        const t=i/72*Math.PI*2;if(Math.cos(t)<.2)continue;
        const p=ringPoint(o,H,t);
        ctx.fillStyle="#ffe9b4aa";ctx.beginPath();ctx.ellipse(p[0]-1,p[1]-2,1.7,2.6,o.angle,0,Math.PI*2);ctx.fill();
      }
    }
  }
  function ball(H){
    const cy=y*H,flap=Math.sin(time*18)*.5+Math.max(-.7,Math.min(.7,vy/520));
    ctx.save();ctx.translate(ballX,cy);
    for(const s of [-1,1]){
      ctx.save();ctx.scale(s,1);ctx.rotate(-.42+flap*.45);
      ctx.fillStyle="#dbe5ff";ctx.beginPath();ctx.moveTo(6,0);
      ctx.quadraticCurveTo(20,-20,34,-15);ctx.quadraticCurveTo(27,2,10,7);ctx.closePath();ctx.fill();
      ctx.fillStyle="#b9c8f0";ctx.beginPath();ctx.moveTo(8,2);
      ctx.quadraticCurveTo(22,-4,30,-10);ctx.quadraticCurveTo(21,3,9,6);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#93a6d8";ctx.lineWidth=1.3;
      for(let f=0;f<3;f++){ctx.beginPath();ctx.moveTo(10+f*2,1+f);ctx.lineTo(24+f*2,-8-f*3);ctx.stroke();}
      ctx.restore();
    }
    circle(ctx,0,3,15,"#51418a");
    const glow=ctx.createLinearGradient(-10,-13,10,13);
    glow.addColorStop(0,"#ffe399");glow.addColorStop(.38,"#ffab40");glow.addColorStop(1,"#d86a29");
    circle(ctx,0,0,14,glow);
    ctx.strokeStyle="#5a3014";ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();
    ctx.save();ctx.rotate(time*2.7);ctx.strokeStyle="#ad5827";ctx.lineWidth=1.4;ctx.beginPath();
    ctx.moveTo(-13,0);ctx.quadraticCurveTo(0,4,13,0);
    ctx.moveTo(0,-13);ctx.quadraticCurveTo(4,0,0,13);
    ctx.moveTo(-11,-7);ctx.quadraticCurveTo(-3,0,-10,8);
    ctx.moveTo(11,-7);ctx.quadraticCurveTo(3,0,10,8);ctx.stroke();ctx.restore();
    circle(ctx,-5,-6,3,"#ffe9a8aa");ctx.restore();
  }
  reset();
  return {
    pointer(type){if(type==="pointerdown")jump();},
    key(e){if([" ","ArrowUp","w"].includes(e.key)){jump();return true;}return false;},
    draw(dt,H){
      time+=dt;shake=Math.max(0,shake-dt);
      if(!lost){
        vy+=760*dt;y+=vy*dt/H;
        if(!hoops.length||hoops.at(-1).x<130)spawn(H);
        const hole=holeFor(H);
        for(const o of hoops){
          const old=o.x;o.x-=speed*dt;o.cool=Math.max(0,o.cool-dt);
          o.bounce=Math.max(0,o.bounce-dt);o.glow=Math.max(0,o.glow-dt);
          const dy=y*H-o.y*H;
          // Touching the rim is a bounce, never a loss.
          if(o.cool<=0&&Math.abs(o.x-ballX)<17&&Math.abs(dy)>hole-radius*.25&&Math.abs(dy)<hole+radius+11){
            vy=(dy>0?-1:1)*255;o.x=ballX+80;o.cool=.62;o.bounce=.32;shake=.18;
            sparks.push({x:ballX,y:y*H,t:0});
            sound.play("woodHit",{level:.6,rate:1.05});
          }
          if(old>=ballX&&o.x<ballX&&!o.done){
            o.done=true;
            if(Math.abs(dy)<=hole+radius*.4){o.passed=true;score++;o.glow=.45;sound.play("metal",{level:.6,rate:1.15});}
            else {lost=true;sound.play("error",{level:.65});}
          }
        }
        hoops=hoops.filter(o=>o.x>-95);
        if(y<radius/H||y>1-radius/H){lost=true;sound.play("error",{level:.65});}
        trail.push({x:ballX-16,y:y*H,t:0});
      }
      trail.forEach(p=>p.t+=dt);trail=trail.filter(p=>p.t<.32);
      sparks.forEach(p=>p.t+=dt);sparks=sparks.filter(p=>p.t<.4);
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,backdrop("#4f51a1"));g.addColorStop(1,backdrop("#7955a2"));
      ctx.fillStyle=g;ctx.fillRect(0,0,360,H);
      ctx.save();
      if(shake>0)ctx.translate((Math.random()-.5)*shake*34,(Math.random()-.5)*shake*22);
      // Soft drifting bubbles give the sky depth.
      for(let i=0;i<9;i++){
        const x=((i*83-time*11)%460+460)%460-50,cy=40+(i*97)%Math.max(120,H-70);
        ctx.fillStyle="#c7b9ff20";ctx.beginPath();ctx.ellipse(x,cy,26,8,0,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.ellipse(x-6,cy-5,10,6,0,0,Math.PI*2);ctx.fill();
      }
      for(const p of trail){
        const a=1-p.t/.32;
        circle(ctx,p.x,p.y,8*a,"#ffe3991f");
      }
      for(const o of hoops)ringHalf(o,H,false);
      ball(H);
      for(const o of hoops)ringHalf(o,H,true);
      for(const o of hoops){
        if(o.glow>0){
          ctx.save();ctx.globalAlpha=o.glow*1.6;ctx.strokeStyle="#fff3b8";ctx.lineWidth=2;
          ctx.beginPath();ctx.ellipse(o.x,o.y*H,22+(1-o.glow/.45)*18,holeFor(H)+(1-o.glow/.45)*24,o.angle,0,Math.PI*2);ctx.stroke();ctx.restore();
        }
      }
      for(const p of sparks){
        const a=1-p.t/.4;
        ctx.strokeStyle="#ffe9a0";ctx.globalAlpha=a;ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,5+p.t*46,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
      }
      ctx.restore();
      ctx.fillStyle="#2e245c";ctx.fillRect(0,0,360,7);ctx.fillRect(0,H-8,360,8);
      hud(ctx,String(score));if(lost)lostScreen(ctx,H);
    }
  };
}));

replaceGame("tower",root=>canvasGame(root,(ctx,size)=>{
  const tau=Math.PI*2,wrap=a=>((a%tau)+tau)%tau;
  const R=1.14,inner=.5,thick=.15,gapHalf=.8,SEG=20,ballAngle=.42;
  let rotation,z,velocity,score,lost,drag,spin,clock=0,sparks=[];
  const gapCenter=n=>n*1.83-1.41;
  function reset(){rotation=0;z=.08;velocity=0;score=0;lost=false;drag=null;spin=0;sparks=[];clock=0;}
  reset();
  function shade(hex,f){
    const n=parseInt(hex.slice(1),16),v=s=>Math.min(255,Math.round(((n>>s)&255)*f));
    return "rgb("+v(16)+","+v(8)+","+v(0)+")";
  }
  return {
    pointer(type,x){
      if(type==="pointerdown"){if(lost){reset();return;}drag=x;spin=x<180?-1:1;}
      if(type==="pointermove"&&drag!==null){rotation+=(x-drag)*.018;drag=x;spin=0;}
      if(type==="pointerup"||type==="pointercancel"){drag=null;spin=0;}
    },
    key(e){
      if(["ArrowLeft","a","A"].includes(e.key)){rotation-=.22;return true;}
      if(["ArrowRight","d","D"].includes(e.key)){rotation+=.22;return true;}
      if(lost&&e.key==="Enter"){reset();return true;}return false;
    },
    draw(dt,H){
      clock+=dt;
      if(!lost){
        rotation+=spin*dt*[1.8,2.4,3][gameLevel()];
        velocity=Math.min([4.5,5,5.5][gameLevel()],velocity+dt*5.2);
        const next=z+velocity*dt,plane=Math.floor(z)+1;
        if(next>=plane){
          const diff=wrap(ballAngle-rotation-gapCenter(plane)),dist=Math.min(diff,tau-diff);
          if(dist<gapHalf-.04){
            z=next;score=Math.max(score,plane);sound.play("stone",{rate:1.2,level:.45});
            for(let i=0;i<8;i++)sparks.push({a:Math.random()*tau,r:.9+Math.random()*.45,y:plane,
              vy:-.35-Math.random()*.85,t:0,color:["#ffe57a","#ffd0a0","#bff5ea"][i%3]});
          }
          else if(dist<1.5){z=plane-.01;lost=true;sound.play("stone",{rate:.65,level:1.05});}
          else {z=plane-.015;velocity=-2.3;sound.play("woodHit",{rate:.78,level:.65});}
        }else z=Math.max(.02,next);
      }
      sparks.forEach(p=>{p.t+=dt;p.y+=p.vy*dt;p.r+=dt*.4;});sparks=sparks.filter(p=>p.t<.7);

      const target=[0,z+.55,0],eye=orbitEye(target,7.4,.42,.52);
      const V=viewMake(eye,target,Math.min(560,H*1.05),180,H*.46);
      const P=V.project;
      const bg=ctx.createLinearGradient(0,0,0,H);
      bg.addColorStop(0,backdrop("#34264f"));bg.addColorStop(1,backdrop("#67538d"));
      ctx.fillStyle=bg;ctx.fillRect(0,0,360,H);
      // Quiet side rails give the tower a sense of height without clutter.
      ctx.save();ctx.globalAlpha=.2;
      for(const side of [-1,1]){
        const x=180+side*164;
        const rail=ctx.createLinearGradient(x-12,0,x+12,0);
        rail.addColorStop(0,"#514479");rail.addColorStop(.5,"#a18bbd");rail.addColorStop(1,"#483e70");
        ctx.fillStyle=rail;ctx.fillRect(x-8,0,16,H);
        const shift=(z*54)%70;
        for(let yy=-70+shift;yy<H;yy+=70){ctx.fillStyle="#c7b2e0";ctx.fillRect(x-7,yy,14,3);}
      }
      ctx.restore();
      // Central mast behind the rings.
      const p0=P(0,Math.max(0,z-2.4),0),p1=P(0,z+5.2,0);
      const pole=ctx.createLinearGradient(p0[0]-10,0,p0[0]+10,0);
      pole.addColorStop(0,"#594373");pole.addColorStop(.38,"#c3a9e3");pole.addColorStop(1,"#644783");
      ctx.strokeStyle=pole;ctx.lineWidth=Math.max(3,9*p0[3]/56);ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();

      const items=[];
      const light=V.norm([-.4,.85,.35]);
      const addFace=(pts,color)=>{
        let cx=0,cy=0,cz=0;
        for(const p of pts){cx+=p[0]/pts.length;cy+=p[1]/pts.length;cz+=p[2]/pts.length;}
        items.push({pts,color,depth:P(cx,cy,cz)[2]});
      };
      const bottom=Math.max(1,Math.floor(z)-1),top=Math.floor(z)+4;
      for(let n=bottom;n<=top;n++){
        const center=rotation+gapCenter(n),start=center+gapHalf,end=center+tau-gapHalf;
        for(let i=0;i<SEG;i++){
          const a0=start+(end-start)*i/SEG,a1=start+(end-start)*(i+1)/SEG,mid=(a0+a1)/2;
          const danger=wrap(mid-center)<1.55||wrap(center-mid)<1.55;
          const base=danger?"#ef5d64":["#f0aa46","#55c8bd","#e87fa7"][n%3];
          const ca0=Math.cos(a0),sa0=Math.sin(a0),ca1=Math.cos(a1),sa1=Math.sin(a1);
          const o0=[ca0*R,n,sa0*R],o1=[ca1*R,n,sa1*R];
          const q0=[ca0*inner,n,sa0*inner],q1=[ca1*inner,n,sa1*inner];
          const o0b=[ca0*R,n-thick,sa0*R],o1b=[ca1*R,n-thick,sa1*R];
          const q0b=[ca0*inner,n-thick,sa0*inner],q1b=[ca1*inner,n-thick,sa1*inner];
          // Top deck catches the most light.
          addFace([q0,o0,o1,q1],shade(base,.9+.18*Math.max(0,Math.sin(mid))));
          const no=[Math.cos(mid),0,Math.sin(mid)];
          const co=[Math.cos(mid)*(R+inner)/2,n-thick/2,Math.sin(mid)*(R+inner)/2];
          if(V.dot(no,[V.eye[0]-co[0],V.eye[1]-co[1],V.eye[2]-co[2]])>0)
            addFace([o0b,o1b,o1,o0],shade(base,.45+.4*Math.max(0,V.dot(no,light))));
          const ni=[-Math.cos(mid),0,-Math.sin(mid)];
          const ci=[Math.cos(mid)*inner,n-thick/2,Math.sin(mid)*inner];
          if(V.dot(ni,[V.eye[0]-ci[0],V.eye[1]-ci[1],V.eye[2]-ci[2]])>0)
            addFace([q1b,q0b,q0,q1],shade(base,.32+.25*Math.max(0,V.dot(ni,light))));
        }
        // Closed end caps at both sides of the gap.
        for(const a of [start,end]){
          const ca=Math.cos(a),sa=Math.sin(a);
          const cap=[[ca*inner,n,sa*inner],[ca*R,n,sa*R],[ca*R,n-thick,sa*R],[ca*inner,n-thick,sa*inner]];
          const normal=[sa,0,-ca];
          const cc=[ca*(R+inner)/2,n-thick/2,sa*(R+inner)/2];
          if(V.dot(normal,[V.eye[0]-cc[0],V.eye[1]-cc[1],V.eye[2]-cc[2]])>0)
            addFace(cap,shade("#c96a7a",.9));
        }
      }
      // Contact shadow on the platform under the ball.
      const shadowY=Math.floor(z);
      if(shadowY>=1){
        const sp=P(Math.cos(ballAngle)*R,shadowY+.012,Math.sin(ballAngle)*R);
        items.push({shadow:true,depth:sp[2]+.02,x:sp[0],y:sp[1],s:sp[3]});
      }
      // The ball itself.
      const bp=P(Math.cos(ballAngle)*R,z+.14,Math.sin(ballAngle)*R);
      items.push({ball:true,depth:bp[2]-.06,x:bp[0],y:bp[1],s:bp[3]});      items.sort((a,b)=>b.depth-a.depth);
      for(const it of items){
        if(it.shadow){
          ctx.fillStyle="rgba(10,5,25,.32)";ctx.beginPath();
          ctx.ellipse(it.x,it.y,16*it.s/74,6*it.s/74,0,0,tau);ctx.fill();continue;
        }
        if(it.ball){
          const r=Math.max(9,.19*it.s);
          circle(ctx,it.x,it.y+2,r,"#2d1b4a66");
          const g=ctx.createLinearGradient(it.x-r,it.y-r,it.x+r,it.y+r);
          g.addColorStop(0,"#fff6b8");g.addColorStop(.45,"#ffe15a");g.addColorStop(1,"#d88b22");
          circle(ctx,it.x,it.y,r,g);
          circle(ctx,it.x-r*.35,it.y-r*.4,r*.24,"#fffbe0");
          continue;
        }
        ctx.beginPath();
        it.pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});
        ctx.closePath();ctx.fillStyle=it.color;ctx.fill();
        ctx.strokeStyle="rgba(20,10,40,.08)";ctx.lineWidth=.4;ctx.stroke();
      }
      for(const p of sparks){
        const q=P(Math.cos(p.a)*p.r,p.y,Math.sin(p.a)*p.r);
        ctx.globalAlpha=1-p.t/.7;circle(ctx,q[0],q[1],2.5,p.color);
      }
      ctx.globalAlpha=1;
      hud(ctx,String(score));if(lost)lostScreen(ctx,H);
    }
  };
}));

replaceGame("fruit",root=>canvasGame(root,(ctx,size)=>{
  const radii=[13,18,23,29,36,43,51,60],mass=radii.map(r=>r*r);
  let balls,held,aim,cool,score,lost,effects,drag,time=0;
  const speed=[590,700,810][gameLevel()];
  function reset(){balls=[];held=rnd(4);aim=180;cool=score=0;lost=drag=false;effects=[];}
  function landing(x,r,H){
    let y=H-22-r;
    for(const b of balls){
      const rr=r+radii[b.type],dx=x-b.x;
      if(Math.abs(dx)<rr)y=Math.min(y,b.y-Math.sqrt(rr*rr-dx*dx));
    }
    return Math.max(75,y);
  }
  function setAim(x){aim=Math.max(14+radii[held],Math.min(346-radii[held],x));}
  reset();
  return {
    pointer(type,x){
      if(lost){if(type==="pointerdown")reset();return;}
      if(type==="pointerdown"){drag=true;setAim(x);}
      if(type==="pointermove"&&drag)setAim(x);
      if(type==="pointerup"&&drag){
        drag=false;setAim(x);
        if(cool<=0){balls.push({x:aim,y:75,vx:0,vy:0,type:held,age:0,rot:0,squash:1,phase:Math.random()*6.28});
          held=rnd(4);cool=.42;sound.play("soft",{level:.55});}
      }
      if(type==="pointercancel")drag=false;
    },
    draw(dt,H){
      time+=dt;
      cool=Math.max(0,cool-dt);const floor=H-22;
      if(!lost){
        // Small fixed substeps keep fast, heavy fruit from tunneling.
        const steps=Math.max(1,Math.ceil(dt/.009)),h=dt/steps;
        for(let step=0;step<steps;step++){
          for(const b of balls){
            b.age+=h;
            // Bigger fruit feels heavier: it drops a touch faster.
            b.vy+=speed*h*(1+b.type*.045);
            b.x+=b.vx*h;b.y+=b.vy*h;
            b.rot+=b.vx*h/(radii[b.type]||1);
            b.squash+=(1-b.squash)*Math.min(1,h*13);
          }
          for(const b of balls){
            const r=radii[b.type];
            if(b.x<14+r){b.x=14+r;b.vx=Math.abs(b.vx)*.28;b.squash=Math.max(b.squash,.86);}
            if(b.x>346-r){b.x=346-r;b.vx=-Math.abs(b.vx)*.28;b.squash=Math.max(b.squash,.86);}
            if(b.y+r>floor){b.y=floor-r;if(b.vy>55){sound.play("soft",{level:.45,rate:1-b.type*.035});b.squash=Math.min(1.3,1+Math.abs(b.vy)*.00075);}
              b.vy=-Math.abs(b.vy)*(.34-b.type*.025);b.vx*=.93;}
          }
          let merged=false;
          for(let i=0;i<balls.length&&!merged;i++)for(let j=i+1;j<balls.length;j++){
            const a=balls[i],b=balls[j],ra=radii[a.type],rb=radii[b.type];
            const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.001;
            if(d>=ra+rb)continue;
            if(a.type===b.type&&a.type<radii.length-1){
              const x=(a.x+b.x)/2,y=(a.y+b.y)/2,type=a.type+1;
              balls.splice(j,1);balls[i]={x,y,type,vx:(a.vx+b.vx)/2,vy:Math.min(0,(a.vy+b.vy)*.18),age:0,rot:0,squash:1.32,phase:Math.random()*6.28};
              effects.push({x,y,t:0,type});score+=type*10;merged=true;
              sound.play("glass",{level:.65,rate:.85+type*.055});break;
            }
            const nx=dx/d,ny=dy/d,ia=1/mass[a.type],ib=1/mass[b.type],sum=ia+ib;
            const penetration=(ra+rb-d)*.75;
            a.x-=nx*penetration*ia/sum;a.y-=ny*penetration*ia/sum;
            b.x+=nx*penetration*ib/sum;b.y+=ny*penetration*ib/sum;
            const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
            if(rel<0){const impulse=-(1.2)*rel/sum;
              a.vx-=impulse*nx*ia;a.vy-=impulse*ny*ia;b.vx+=impulse*nx*ib;b.vy+=impulse*ny*ib;}
          }
        }
        if(balls.some(b=>b.age>1.8&&b.y-radii[b.type]<98&&Math.abs(b.vy)<35)){lost=true;sound.play("error",{level:.65});}
      }
      effects.forEach(e=>e.t+=dt);effects=effects.filter(e=>e.t<.5);
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,backdrop("#62416d"));g.addColorStop(1,backdrop("#864b69"));
      ctx.fillStyle=g;ctx.fillRect(0,0,360,H);
      rounded(ctx,6,104,348,H-114,15,"#925779");
      ctx.fillStyle="#ffd19a80";ctx.fillRect(12,104,336,2);
      function drawFruit(x,y,r,type,rot=0,squash=1,phase=0){
        const sq=Math.max(0,squash-1);
        ctx.save();ctx.translate(x,y);ctx.rotate(rot*.35);ctx.scale(1+sq*.28,1-sq*.28);
        paintFruit(ctx,0,0,r,type);
        const blink=Math.sin(time*2.4+phase)>.965?.12:1;
        const ex=r*.17,ey=-r*.06,er=r*.1;
        ctx.save();ctx.scale(1,blink);
        for(const s of [-1,1]){
          circle(ctx,s*ex,ey/blink,er,"#fffdf2");
          circle(ctx,s*ex+s*r*.018,ey/blink,er*.5,"#3a2a38");
          circle(ctx,s*ex+r*.02,ey/blink-er*.32,er*.18,"#ffffff");
        }
        ctx.restore();
        ctx.strokeStyle="#5a3440";ctx.lineWidth=Math.max(1.1,r*.035);ctx.lineCap="round";
        ctx.beginPath();
        if(squash>1.14)ctx.arc(0,r*.22,r*.14,0,Math.PI*2);
        else ctx.arc(0,r*.1,r*.17,.25,Math.PI-.25);
        ctx.stroke();
        ctx.restore();
      }
      const landingY=landing(aim,radii[held],H);
      if(!lost){
        ctx.save();ctx.strokeStyle="#ffe0a6a0";ctx.lineWidth=2;ctx.setLineDash([5,6]);
        ctx.beginPath();ctx.moveTo(aim,89);ctx.lineTo(aim,landingY);ctx.stroke();
        ctx.setLineDash([]);ctx.strokeStyle="#ffe0a680";ctx.lineWidth=1.6;
        ctx.beginPath();ctx.ellipse(aim,landingY,radii[held]*.9,radii[held]*.3,0,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      for(const b of balls){
        const r=radii[b.type];circle(ctx,b.x,b.y+3,r,"#32233f55");
        drawFruit(b.x,b.y,r,b.type,b.rot,b.squash,b.phase);
      }
      for(const e of effects){
        const p=e.t/.5;ctx.save();ctx.globalAlpha=1-p;
        ctx.strokeStyle="#ffe59a";ctx.lineWidth=3*(1-p)+.5;ctx.beginPath();
        ctx.arc(e.x,e.y,radii[e.type]*(.7+p*.9),0,Math.PI*2);ctx.stroke();
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6+e.type;
          circle(ctx,e.x+Math.cos(a)*radii[e.type]*(.4+p*1.05),
            e.y+Math.sin(a)*radii[e.type]*(.4+p*1.05)+p*p*30,(1-p)*3,fruitPaint[e.type]);
        }
        ctx.restore();
      }
      if(!lost)drawFruit(aim,75+Math.sin(time*3)*2,radii[held],held,Math.sin(time*1.7)*.08,1,0);
      hud(ctx,String(score),180,32);if(lost)lostScreen(ctx,H);
    }
  };
}));

replaceGame("ballrun",root=>canvasGame(root,(ctx,size)=>{
  const lanes=[-1.05,0,1.05],speed=[120,150,185][gameLevel()];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let x,target,travel,objects,score,lost,drag,time,tilt,trail,sparks,nextSpawn;
  function spawn(z){
    const order=shuffle(lanes.slice());
    const blocked=gameLevel()>=2?2:1;
    for(const lane of order.slice(0,blocked))objects.push({z,lane,type:rnd(3),hit:false});
    const free=order.slice(blocked);
    free.forEach((lane,k)=>{if(k===0||Math.random()<.55)objects.push({z:z+15+k*11,lane,coin:true,hit:false});});
  }
  function reset(){
    x=target=travel=score=time=tilt=0;lost=drag=false;objects=[];trail=[];sparks=[];nextSpawn=72;
    while(nextSpawn<140){spawn(nextSpawn);nextSpawn+=52+Math.random()*18;}
  }
  function scenery(H){
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,backdrop("#29476e"));sky.addColorStop(.34,backdrop("#69a5af"));sky.addColorStop(1,backdrop("#27635f"));
    ctx.fillStyle=sky;ctx.fillRect(0,0,360,H);
    circle(ctx,276,H*.15,30,"#ffe29a");
    for(let layer=0;layer<2;layer++){
      const yy=H*(.31+layer*.05),shift=(travel*(.5+layer*.45))%100;
      const pts=[[-120,H]];
      for(let px=-120;px<=480;px+=12){
        const q=px+shift,peak=Math.sin(q*.043+layer)*.5+Math.sin(q*.019+2)*.5;
        pts.push([px,yy-peak*H*(layer?.04:.06)]);
      }
      pts.push([480,H]);worldPoly(ctx,pts,layer?"#397c78":"#50878f");
    }
  }
  function track(H,P){
    for(let z=66;z>=-2.6;z-=2){
      const z1=z,z0=z-2;
      const a=P(-1.62,0,z0),b=P(1.62,0,z0),c=P(1.62,0,z1),d=P(-1.62,0,z1);
      const alt=Math.floor((z0+travel)/4)%2;
      worldPoly(ctx,[a,b,c,d],alt?"#2f8a7d":"#348f82");
      for(const side of [-1,1]){
        const p=P(side*1.62,0,z0),q=P(side*1.62,0,z1);
        const r=P(side*1.8,0,z1),s=P(side*1.8,0,z0);
        worldPoly(ctx,[p,q,r,s],alt?"#f1bb66":"#e88658");
        const pt=P(side*1.8,.2,z0),qt=P(side*1.8,.2,z1);
        worldPoly(ctx,[p,q,qt,pt],alt?"#d99a4c":"#c97445");
      }
      if(Math.floor((z0+travel)/3)%2===0){
        for(const lane of [-.53,.53]){
          const p=P(lane+.055,.01,z0),q=P(lane+.055,.01,z1);
          const r=P(lane-.055,.01,z1),s=P(lane-.055,.01,z0);
          worldPoly(ctx,[p,q,r,s],"#b7e8c8");
        }
      }
    }
    for(let z=Math.ceil((travel-4)/8)*8;z<travel+70;z+=8){
      const rel=z-travel;
      for(const side of [-1,1]){
        const base=P(side*2.18,0,rel),top=P(side*2.18,1.35,rel);
        ctx.strokeStyle="#7fc4b1";ctx.lineWidth=Math.max(1,2.4*base[3]/70);
        ctx.beginPath();ctx.moveTo(base[0],base[1]);ctx.lineTo(top[0],top[1]);ctx.stroke();
        circle(ctx,top[0],top[1],Math.max(1.5,3.6*base[3]/70),side<0?"#ffd36a":"#ff8ea8");
      }
    }
  }
  function drawBox(V,P,lane,rel,w,hh,d,colors){
    const x0=lane-w/2,x1=lane+w/2,z0=rel-d/2,z1=rel+d/2;
    const faces=[];
    const add=(pts,fill)=>{
      let cx=0,cy=0,cz=0;
      for(const p of pts){cx+=p[0]/pts.length;cy+=p[1]/pts.length;cz+=p[2]/pts.length;}
      faces.push({pts,fill,depth:P(cx,cy,cz)[2]});
    };
    add([[x0,0,z0],[x1,0,z0],[x1,hh,z0],[x0,hh,z0]],colors[0]);
    add([[x0,hh,z0],[x1,hh,z0],[x1,hh,z1],[x0,hh,z1]],colors[1]);
    if(V.eye[0]<x0)add([[x0,0,z1],[x0,0,z0],[x0,hh,z0],[x0,hh,z1]],colors[2]);
    if(V.eye[0]>x1)add([[x1,0,z0],[x1,0,z1],[x1,hh,z1],[x1,hh,z0]],colors[2]);
    faces.sort((a,b)=>b.depth-a.depth);
    for(const f of faces){
      ctx.beginPath();
      f.pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});
      ctx.closePath();ctx.fillStyle=f.fill;ctx.fill();
      ctx.strokeStyle="rgba(30,15,50,.24)";ctx.lineWidth=.8;ctx.stroke();
    }
    // Warning chevrons on the face nearest the player.
    const ca=P(x0,hh*.6,z0),cb=P(x1,hh*.6,z0),cc=P(x1,hh*.82,z0),cd=P(x0,hh*.82,z0);
    worldPoly(ctx,[ca,cb,cc,cd],"#ffffff30");
  }
  function drawCoin(P,lane,rel,t){
    const c=P(lane,.5,rel),s=c[3],spin=Math.cos(t*5+rel*.8);
    const rx=Math.max(.03,.2*Math.abs(spin)+.045)*s,ry=.27*s;
    ctx.save();ctx.globalAlpha=clamp((rel+5)/12,0,1);
    ctx.fillStyle="#ffe58a44";ctx.beginPath();ctx.ellipse(c[0],c[1],rx*2,ry*1.8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#c98a22";ctx.beginPath();ctx.ellipse(c[0]+1.5,c[1]+2,rx,ry,0,0,Math.PI*2);ctx.fill();
    const g=ctx.createLinearGradient(c[0]-rx,c[1]-ry,c[0]+rx,c[1]+ry);
    g.addColorStop(0,"#fff4b0");g.addColorStop(.5,"#ffd45c");g.addColorStop(1,"#d99a2b");
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(c[0],c[1],rx,ry,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#fff3ad";ctx.lineWidth=Math.max(.6,1.3*s/70);
    ctx.beginPath();ctx.ellipse(c[0],c[1],rx*.55,ry*.62,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
  function drawBall(P){
    const sh=P(x,0,0),bp=P(x,.26,0),s=bp[3],r=Math.max(6,.25*s);
    ctx.fillStyle="#1d514d88";ctx.beginPath();ctx.ellipse(sh[0],sh[1],.34*s,.11*s,0,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(bp[0],bp[1]);ctx.rotate(tilt);
    const g=ctx.createLinearGradient(-r,-r,r,r);
    g.addColorStop(0,"#e4d8ff");g.addColorStop(.4,"#a58af4");g.addColorStop(1,"#6748ba");
    circle(ctx,0,0,r,g);
    ctx.strokeStyle="#7051b899";ctx.lineWidth=Math.max(1,1.5*s/70);
    ctx.beginPath();ctx.ellipse(0,0,r*.45,r,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,0,r,r*.4,0,0,Math.PI*2);ctx.stroke();
    circle(ctx,-r*.35,-r*.38,r*.22,"#f1e8ff99");
    ctx.restore();
  }
  reset();
  return {
    pointer(type,px){
      if(lost){if(type==="pointerdown")reset();return;}
      if(type==="pointerdown")drag=true;
      if(drag&&(type==="pointerdown"||type==="pointermove"))
        target=lanes[clamp(Math.round((px-180)/110)+1,0,2)];
      if(type==="pointerup"||type==="pointercancel")drag=false;
    },
    key(e){
      if(["a","ArrowLeft"].includes(e.key)){target=lanes[Math.max(0,lanes.indexOf(target)-1)];return true;}
      if(["d","ArrowRight"].includes(e.key)){target=lanes[Math.min(2,lanes.indexOf(target)+1)];return true;}
      if(lost&&e.key==="Enter"){reset();return true;}return false;
    },
    draw(dt,H){
      const bursts=[];
      if(!lost){
        time+=dt;x+=(target-x)*Math.min(1,dt*10);tilt=clamp((target-x)*.55,-.38,.38);
        travel+=dt*(speed+Math.min(105,travel/110));
        for(const o of objects){
          if(o.hit)continue;
          const rel=o.z-travel;
          if(Math.abs(rel)<.62&&Math.abs(o.lane-x)<.46){
            o.hit=true;
            if(o.coin){score++;sound.play("bell",{level:.6,rate:1.2});bursts.push({lane:o.lane,rel});}
            else{lost=true;sound.play("error",{level:.65});}
          }
        }
        objects=objects.filter(o=>o.z-travel>-7&&!o.hit);
        while(nextSpawn<travel+82){spawn(nextSpawn);nextSpawn+=52+Math.random()*18;}
        trail.push({x,t:0});if(trail.length>24)trail.shift();
      }
      trail.forEach(p=>p.t+=dt);trail=trail.filter(p=>p.t<.34);
      sparks.forEach(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt;});sparks=sparks.filter(p=>p.t<.65);
      const V=viewMake([x*.18,2.9,-5.1],[x*.12,.45,6.2],Math.min(520,H*1.04),180,H*.42);
      const P=V.project;
      for(const b of bursts){
        const p=P(b.lane,.5,b.rel);
        for(let i=0;i<10;i++)sparks.push({x:p[0],y:p[1],vx:(Math.random()-.5)*160,vy:-40-Math.random()*130,t:0,color:i%2?"#ffe27a":"#fff7c8"});
      }
      scenery(H);track(H,P);
      for(const o of [...objects].sort((a,b)=>(b.z-travel)-(a.z-travel))){
        const rel=o.z-travel;if(rel<-7||rel>68)continue;
        if(o.coin)drawCoin(P,o.lane,rel,time);
        else drawBox(V,P,o.lane,rel,.54,.92,.82,
          [["#ffb96d","#ffe0a8","#df684e"],["#f59db6","#ffd0dd","#c75b7d"],["#a9a0f4","#d8d2ff","#7768c1"]][o.type]);
      }
      for(const p of trail){
        const q=P(p.x,.26,0),a=1-p.t/.34;
        circle(ctx,q[0],q[1],12*a,"#a58af433");
      }
      drawBall(P);
      for(const p of sparks){
        const a=1-p.t/.65;ctx.globalAlpha=a;circle(ctx,p.x,p.y,3*a,p.color);
      }
      ctx.globalAlpha=1;
      hud(ctx,String(score));if(lost)lostScreen(ctx,H);
    }
  };
}));
