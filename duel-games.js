"use strict";

const hexSteps=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
function hexNeighbors(i,n){
  const x=i%n,y=Math.floor(i/n),out=[];
  for(const [dx,dy] of hexSteps){
    const a=x+dx,b=y+dy;if(a>=0&&a<n&&b>=0&&b<n)out.push(b*n+a);
  }
  return out;
}
function hexStarts(n,team){
  return Array.from({length:n},(_,i)=>team===1?i:i*n);
}
function hexGoal(i,n,team){return team===1?Math.floor(i/n)===n-1:i%n===n-1;}
function hexPath(board,n,team){
  const prev=new Int32Array(n*n).fill(-1),q=[];
  for(const i of hexStarts(n,team))if(board[i]===team){prev[i]=i;q.push(i);}
  for(let k=0;k<q.length;k++){
    const i=q[k];
    if(hexGoal(i,n,team)){
      const path=[i];while(prev[path.at(-1)]!==path.at(-1))path.push(prev[path.at(-1)]);
      return path;
    }
    for(const j of hexNeighbors(i,n))if(board[j]===team&&prev[j]<0){prev[j]=i;q.push(j);}
  }
  return [];
}
// Minimum number of empty cells needed to connect the two sides.
function hexDistance(board,n,team){
  const d=new Float64Array(n*n).fill(Infinity),used=new Uint8Array(n*n);
  for(const i of hexStarts(n,team))if(board[i]!==3-team)d[i]=board[i]===team?0:1;
  for(let k=0;k<n*n;k++){
    let best=-1;
    for(let i=0;i<d.length;i++)if(!used[i]&&Number.isFinite(d[i])&&(best<0||d[i]<d[best]))best=i;
    if(best<0)return Infinity;
    if(hexGoal(best,n,team))return d[best];
    used[best]=1;
    for(const j of hexNeighbors(best,n))if(board[j]!==3-team)
      d[j]=Math.min(d[j],d[best]+(board[j]===team?0:1));
  }
  return Infinity;
}
function hexBot(board,n,level){
  const open=board.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if(level===0)return pick(open);
  const finite=d=>Number.isFinite(d)?d:n*2;
  const score=i=>{
    board[i]=2;
    const own=finite(hexDistance(board,n,2)),opp=finite(hexDistance(board,n,1));
    board[i]=0;return -own*(level===1?3:2)+opp*(level===1?.4:1.6);
  };
  const ranked=open.map(i=>({i,v:score(i)})).sort((a,b)=>b.v-a.v);
  if(level===3){
    for(const entry of ranked.slice(0,6)){
      board[entry.i]=2;let worst=Infinity;
      for(const j of open)if(j!==entry.i){
        board[j]=1;
        const v=finite(hexDistance(board,n,1))-finite(hexDistance(board,n,2));
        board[j]=0;worst=Math.min(worst,v);
      }
      board[entry.i]=0;entry.v+=worst*1.7;
    }
    ranked.sort((a,b)=>b.v-a.v);
  }
  const best=ranked[0].v,choices=ranked.filter(x=>Math.abs(x.v-best)<.0001);
  return pick(choices).i;
}

window.GAMES.push({id:"hex",name:"Hex",mount(root){
  root.classList.add("full-board","table-board","hex-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"hex-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let n,board,turn,over,path,timer,last=-1;
  function fresh(){
    clearTimeout(timer);n=[5,7,9,9][gameLevel()];board=Array(n*n).fill(0);
    turn=teamTurns(gameOptions.teamSize);over=false;path=[];last=-1;render();
  }
  function move(i,bot=false){
    if(over||board[i]||turn.team===1&&gameOptions.opponent==="bot"&&!bot)return;
    const team=turn.team+1;board[i]=team;last=i;path=hexPath(board,n,team);
    sound.play("wood",{level:.65,rate:.94+team*.05});
    if(path.length){over=true;render();celebrate("hex");return;}
    turn.next();render();
    if(turn.team===1&&gameOptions.opponent==="bot")timer=setTimeout(()=>move(hexBot(board,n,gameLevel()),true),380);
  }
  function render(){
    status.textContent=over?(board[path[0]]===1?"Blue":"Gold")+" wins":turn.label()+" to move";
    const w=Math.sqrt(3)*(1+1.5*(n-1)),height=2+1.5*(n-1);
    grid.style.setProperty("--hex-ratio",w+" / "+height);
    grid.replaceChildren();
    board.forEach((v,i)=>{
      const x=i%n,y=Math.floor(i/n),b=h("button",{class:"hex-cell p"+v+(path.includes(i)?" won":"")+(i===last?" recent":""),
        "aria-label":"Row "+(y+1)+", column "+(x+1)+(v?", claimed":""),onclick:()=>move(i)});
      b.style.left=((Math.sqrt(3)*(x+y*.5))/w*100)+"%";
      b.style.top=(y*1.5/height*100)+"%";
      b.style.width=(Math.sqrt(3)/w*100)+"%";b.style.height=(2/height*100)+"%";
      b.innerHTML='<svg viewBox="0 0 100 116" preserveAspectRatio="none" aria-hidden="true"><path class="hex-side" d="M50 0 100 29v58l-50 29L0 87V29Z"/><path class="hex-top" d="M50 3 97 30v51L50 108 3 81V30Z"/></svg>';
      grid.append(b);
    });
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});

const reversiDirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
function reversiFlips(board,i,team){
  if(board[i])return [];
  const x=i%8,y=Math.floor(i/8),out=[];
  for(const [dx,dy] of reversiDirs){
    let a=x+dx,b=y+dy;const line=[];
    while(a>=0&&a<8&&b>=0&&b<8&&board[b*8+a]===3-team){line.push(b*8+a);a+=dx;b+=dy;}
    if(line.length&&a>=0&&a<8&&b>=0&&b<8&&board[b*8+a]===team)out.push(...line);
  }
  return out;
}
function reversiMoves(board,team){
  return board.map((_,i)=>({i,flips:reversiFlips(board,i,team)})).filter(m=>m.flips.length);
}
function reversiApply(board,move,team){
  const next=board.slice();next[move.i]=team;for(const i of move.flips)next[i]=team;return next;
}
const reversiWeights=[
  30,-9,4,3,3,4,-9,30, -9,-14,-2,-2,-2,-2,-14,-9,
  4,-2,3,1,1,3,-2,4, 3,-2,1,0,0,1,-2,3,
  3,-2,1,0,0,1,-2,3, 4,-2,3,1,1,3,-2,4,
  -9,-14,-2,-2,-2,-2,-14,-9, 30,-9,4,3,3,4,-9,30
];
function reversiBot(board,level){
  const moves=reversiMoves(board,2);if(!moves.length)return null;
  if(level===0)return pick(moves);
  let best=-Infinity,choices=[];
  for(const m of moves){
    const next=reversiApply(board,m,2);
    let v=reversiWeights[m.i]+m.flips.length*(level===1?1:.1);
    if(level>=2)v-=reversiMoves(next,1).length*.9;
    if(level===3){
      let reply=0;
      for(const r of reversiMoves(next,1))reply=Math.max(reply,reversiWeights[r.i]+r.flips.length*.1);
      v-=reply*.7;
    }
    if(v>best){best=v;choices=[m];}else if(v===best)choices.push(m);
  }
  return pick(choices);
}
window.GAMES.push({id:"reversi",name:"Reversi",mount(root){
  root.classList.add("full-board","table-board","reversi-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"reversi-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let board,turn,over,timer,changed=[],pass="";
  function fresh(){
    clearTimeout(timer);board=Array(64).fill(0);
    board[27]=board[36]=2;board[28]=board[35]=1;
    turn=teamTurns(gameOptions.teamSize);over=false;changed=[];pass="";render();
  }
  function move(i,bot=false){
    if(over||turn.team===1&&gameOptions.opponent==="bot"&&!bot)return;
    const team=turn.team+1,flips=reversiFlips(board,i,team);if(!flips.length)return;
    board=reversiApply(board,{i,flips},team);changed=[i,...flips];pass="";
    sound.play("woodHit",{level:.65});turn.next();
    if(!reversiMoves(board,turn.team+1).length){
      pass=(turn.team?"Gold":"Blue")+" passes";turn.next();
      if(!reversiMoves(board,turn.team+1).length)over=true;
    }
    render();if(over){celebrate("reversi");return;}
    if(turn.team===1&&gameOptions.opponent==="bot")timer=setTimeout(()=>{
      const m=reversiBot(board,gameLevel());if(m)move(m.i,true);
    },380);
  }
  function render(){
    const scores=[1,2].map(t=>board.filter(v=>v===t).length),legal=over?[]:reversiMoves(board,turn.team+1).map(m=>m.i);
    status.textContent=over?(scores[0]===scores[1]?"Draw":scores[0]>scores[1]?"Blue wins":"Gold wins"):
      (pass?pass+" · ":"")+turn.label()+" · "+scores.join(" : ");
    grid.replaceChildren();
    board.forEach((v,i)=>grid.append(h("button",{class:"reversi-cell p"+v+(legal.includes(i)?" legal":"")+(changed.includes(i)?" flipped":""),
      "aria-label":"Cell "+(i+1)+(v?", occupied":legal.includes(i)?", legal move":""),onclick:()=>move(i)},
      v?h("span",{class:"reversi-disc"}):null)));
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});

Object.assign(gameArt,{
  hex:["#345f83",'<g transform="translate(57 20)">'+Array.from({length:16},(_,i)=>{
    const x=(i%4)*27+Math.floor(i/4)*12,y=Math.floor(i/4)*24;
    return '<path d="M'+(x+13)+' '+y+'l13 7v14l-13 7-13-7V7Z" fill="'+(i%5===0?"#f5bb58":i%3===0?"#65c2df":"#46789f")+'"/>';
  }).join("")+'</g>'],
  reversi:["#426d52",'<g transform="translate(60 15) rotate(-8 60 55)">'+
    Array.from({length:16},(_,i)=>'<rect x="'+(i%4*29)+'" y="'+(Math.floor(i/4)*29)+'" width="27" height="27" rx="3" fill="#6ba978"/>'+
      (i%3?'<ellipse cx="'+(i%4*29+13)+'" cy="'+(Math.floor(i/4)*29+14)+'" rx="10" ry="9" fill="'+(i%2?"#f5c354":"#3d4b68")+'"/>':"")).join("")+'</g>'],
  checkers:["#7a4a3a",'<g transform="translate(56 14) rotate(-6 64 58)"><rect width="128" height="116" rx="8" fill="#d8a873"/>'+
    Array.from({length:16},(_,i)=>{const x=i%4*32,y=Math.floor(i/4)*29;return ((i%4+Math.floor(i/4))%2?'<rect x="'+x+'" y="'+y+'" width="32" height="29" fill="#8a5a44"/>':'')+
      (i%5===0||i===10?'<g><ellipse cx="'+(x+16)+'" cy="'+(y+15)+'" rx="11" ry="9" fill="'+(i%2?"#f2c14e":"#5aa9e6")+'"/><ellipse cx="'+(x+16)+'" cy="'+(y+12)+'" rx="11" ry="9" fill="'+(i%2?"#ffd96b":"#7cc4f5")+'"/><path d="M'+(x+11)+' '+(y+10)+'h10" stroke="#ffffff88" stroke-width="2"/></g>':"");}).join("")+'</g>']
});

// ---------------- Checkers (1v1, bot or friend) ----------------
const checkersDirs=[[-1,-1],[-1,1],[1,-1],[1,1]];
const checkerTeam=v=>!v?0:v<=2?(v===1?1:2):(v===3?1:2);
const checkerKing=v=>v>2;
function checkerMoves(board,team,from){
  const out=[],v=board[from];
  if(!v||checkerTeam(v)!==team)return out;
  const r=Math.floor(from/8),c=from%8,king=checkerKing(v);
  for(const [dr,dc] of checkersDirs){
    if(!king&&((team===1&&dr>0)||(team===2&&dr<0)))continue;
    const r1=r+dr,c1=c+dc;
    if(r1<0||r1>7||c1<0||c1>7)continue;
    const i1=r1*8+c1;
    if(!board[i1]){out.push({from,to:i1,cap:-1});continue;}
    if(checkerTeam(board[i1])===team)continue;
    const r2=r1+dr,c2=c1+dc;
    if(r2<0||r2>7||c2<0||c2>7)continue;
    const i2=r2*8+c2;
    if(!board[i2])out.push({from,to:i2,cap:i1});
  }
  return out;
}
function checkerAll(board,team){
  const moves=[];
  for(let i=0;i<64;i++)moves.push(...checkerMoves(board,team,i));
  const jumps=moves.filter(m=>m.cap>=0);
  return jumps.length?jumps:moves;
}
function checkerApply(board,m,team){
  const next=board.slice();
  next[m.to]=next[m.from];next[m.from]=0;
  if(m.cap>=0)next[m.cap]=0;
  const row=Math.floor(m.to/8);
  if(team===1&&row===0&&next[m.to]===1)next[m.to]=3;
  if(team===2&&row===7&&next[m.to]===2)next[m.to]=4;
  return next;
}
function checkerBot(board,level){
  const moves=checkerAll(board,2);
  if(!moves.length)return null;
  if(level===0)return moves[Math.floor(Math.random()*moves.length)];
  const depth=[1,2,3,4][level],cap=[0,1200,5000,16000][level];
  let nodes=0;
  function evaluate(b){
    let s=0;
    for(let i=0;i<64;i++){
      const v=b[i];if(!v)continue;
      const team=checkerTeam(v),adv=team===2?Math.floor(i/8):7-Math.floor(i/8);
      const value=(checkerKing(v)?2.6:1)+adv*.07;
      s+=team===2?value:-value;
    }
    return s;
  }
  function search(b,team,d,alpha,beta){
    if(nodes++>cap||d===0)return evaluate(b);
    const ms=checkerAll(b,team);
    if(!ms.length)return team===2?-9999+d:9999-d;
    if(team===2){
      let best=-Infinity;
      for(const m of ms){
        const nb=checkerApply(b,m,team);
        const more=checkerAll(nb,team).some(x=>x.from===m.to&&x.cap>=0);
        best=Math.max(best,search(nb,more?team:1,d-1,alpha,beta));
        alpha=Math.max(alpha,best);if(beta<=alpha)break;
      }
      return best;
    }
    let best=Infinity;
    for(const m of ms){
      const nb=checkerApply(b,m,team);
      const more=checkerAll(nb,team).some(x=>x.from===m.to&&x.cap>=0);
      best=Math.min(best,search(nb,more?team:2,d-1,alpha,beta));
      beta=Math.min(beta,best);if(beta<=alpha)break;
    }
    return best;
  }
  let best=-Infinity,choice=moves[0];
  for(const m of moves){
    const nb=checkerApply(board,m,2);
    const more=checkerAll(nb,2).some(x=>x.from===m.to&&x.cap>=0);
    const value=search(nb,more?2:1,depth-1,-Infinity,Infinity);
    if(value>best){best=value;choice=m;}
  }
  return choice;
}
window.GAMES.push({id:"checkers",name:"Checkers",mount(root){
  root.classList.add("full-board","table-board","checkers-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"checkers-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let board,turn,over,timer,selected,last;
  const cells=Array.from({length:64},(_,i)=>{
    const b=h("button",{class:"checker-cell "+(((i%8)+Math.floor(i/8))%2?"dark":"light"),"aria-label":"Square "+(i+1),onclick:()=>tap(i)});
    grid.append(b);return b;
  });
  function fresh(){
    clearTimeout(timer);board=Array(64).fill(0);
    for(let r=0;r<3;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*8+c]=2;
    for(let r=5;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*8+c]=1;
    turn=teamTurns(1);selected=-1;over=false;last=null;render();
  }
  function tap(i){
    if(over)return;
    if(turn.team===1&&gameOptions.opponent==="bot")return;
    const legal=selected>=0?checkerAll(board,turn.team+1).filter(m=>m.from===selected&&m.to===i):[];
    if(legal.length){play(selected,i);return;}
    if(board[i]&&checkerTeam(board[i])===turn.team+1){selected=i;render();sound.play("click",{level:.3});}
    else if(selected>=0){selected=-1;render();}
  }
  function play(from,to){
    if(over)return;
    const team=turn.team+1,m=checkerAll(board,team).find(v=>v.from===from&&v.to===to);
    if(!m)return;
    board=checkerApply(board,m,team);last={to:m.to,cap:m.cap};
    sound.play(m.cap>=0?"woodHit":"wood",{level:.65,rate:m.cap>=0?1.08:.96});
    const more=checkerAll(board,team).some(v=>v.from===m.to&&v.cap>=0);
    if(more)selected=m.to;
    else{
      selected=-1;turn.next();
      if(!checkerAll(board,turn.team+1).length)over=(turn.team?"Blue":"Gold")+" wins";
    }
    render();
    if(over){celebrate("checkers");return;}
    if(turn.team===1&&gameOptions.opponent==="bot")timer=setTimeout(botTurn,340);
  }
  function botTurn(){
    if(over||turn.team!==1)return;
    const m=checkerBot(board,gameLevel());
    if(!m)return;
    play(m.from,m.to);
  }
  function render(){
    const legal=selected>=0?checkerAll(board,turn.team+1).filter(m=>m.from===selected):[];
    cells.forEach((el,i)=>{
      const v=board[i],team=checkerTeam(v);
      el.className="checker-cell "+(((i%8)+Math.floor(i/8))%2?"dark":"light")+
        (v?" p"+team+(checkerKing(v)?" king":"")+" piece":"")+
        (i===selected?" selected":"")+
        (legal.some(m=>m.to===i)?" target"+(legal.find(m=>m.to===i).cap>=0?" capture":""):"")+
        (last&&i===last.to?" moved":"")+(last&&i===last.cap?" captured":"");
      el.innerHTML=v?'<span class="checker-disc" aria-hidden="true">'+(checkerKing(v)?'<svg viewBox="0 0 24 24"><path fill="#fff3c4" d="M3 8l4 3 5-6 5 6 4-3-2 10H5Z"/><rect x="5" y="18" width="14" height="3" rx="1.5" fill="#fff3c4"/></svg>':"")+'</span>':"";
      el.setAttribute("aria-label","Square "+(i+1)+(v?", "+(team===1?"blue":"gold")+(checkerKing(v)?" king":""):", empty"));
    });
    status.textContent=over?over:turn.label()+" · "+(selected>=0?(legal.some(m=>m.cap>=0)?"jump!":"choose a square"):"pick a piece");
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});


// Portrait paddle court. Each player can hold a separate touch on their half.
window.GAMES.push({id:"paddle",name:"Paddle Rally",mount:root=>canvasGame(root,(ctx,size)=>{
  const bot=gameOptions.opponent==="bot",level=gameLevel(),width=86,radius=10;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let paddles,targets,keys,touches,ball,scores,delay,winner,impact,time;
  function serve(toward){
    ball={x:180,y:0,vx:(Math.random()<.5?-1:1)*105,vy:toward*205};
    delay=.65;
  }
  function fresh(){
    paddles=[180,180];targets=[180,180];keys=new Set();touches=new Map();
    scores=[0,0];winner=-1;impact=[];time=0;serve(1);
  }
  function intercept(){
    const raw=ball.x+ball.vx*Math.max(0,(ball.y-size().H*.16)/Math.max(1,-ball.vy));
    const span=360-2*radius,period=span*2;
    const v=((raw-radius)%period+period)%period;
    return radius+(v>span?period-v:v);
  }
  function bounce(side,y){
    const offset=clamp((ball.x-paddles[side])/(width/2),-1,1);
    const speed=Math.min(520,Math.hypot(ball.vx,ball.vy)*1.055);
    const angle=offset*1.03;
    ball.vx=Math.sin(angle)*speed;ball.vy=(side===0?-1:1)*Math.cos(angle)*speed;
    impact.push({x:ball.x,y,t:0});sound.play("woodHit",{level:.65,rate:1+Math.abs(offset)*.12});
  }
  function point(side,H){
    scores[side]++;sound.play("bell",{level:.7});
    if(scores[side]>=5){winner=side;celebrate("paddle");return;}
    serve(side===0?-1:1);ball.y=H/2;
  }
  fresh();
  return {
    pointer(type,x,y,e){
      const H=size().H;
      if(winner>=0){if(type==="pointerdown")fresh();return;}
      if(type==="pointerdown"){
        const side=y>=H/2?0:1;if(side===1&&bot)return;
        touches.set(e?.pointerId??0,side);targets[side]=x;
      }else if(type==="pointermove"){
        const side=touches.get(e?.pointerId??0);if(side!==undefined)targets[side]=x;
      }else if(type==="pointerup"||type==="pointercancel")touches.delete(e?.pointerId??0);
    },
    key(e){
      const k=e.key.toLowerCase();
      if(["arrowleft","arrowright","a","d"].includes(k)){keys.add(k);return true;}
      if(winner>=0&&k==="enter"){fresh();return true;}return false;
    },
    keyUp(e){keys.delete(e.key.toLowerCase());},releaseKeys(){keys.clear();touches.clear();},
    draw(dt,H){
      time+=dt;const py=[H*.84,H*.16];
      if(winner<0){
        const left=keys.has("arrowleft")||(bot&&keys.has("a"));
        const right=keys.has("arrowright")||(bot&&keys.has("d"));
        if(left||right)targets[0]+=((right?1:0)-(left?1:0))*300*dt;
        if(!bot){
          const d=(keys.has("d")?1:0)-(keys.has("a")?1:0);
          if(d)targets[1]+=d*300*dt;
        }else{
          const aim=ball.vy<0?intercept():180;
          const error=[35,19,8,2][level]*Math.sin(time*3.1);
          targets[1]=aim+error;
        }
        for(let side=0;side<2;side++){
          targets[side]=clamp(targets[side],width/2,360-width/2);
          const speed=side===1&&bot?[155,215,285,365][level]:700;
          paddles[side]+=clamp(targets[side]-paddles[side],-speed*dt,speed*dt);
        }
        if(delay>0){delay-=dt;ball.y=H/2;}
        else{
          const steps=Math.max(1,Math.ceil(dt/.005)),h=dt/steps;
          for(let k=0;k<steps&&winner<0;k++){
            const old=ball.y;ball.x+=ball.vx*h;ball.y+=ball.vy*h;
            if(ball.x<radius||ball.x>360-radius){
              ball.x=clamp(ball.x,radius,360-radius);ball.vx*=-1;sound.play("wood",{level:.45});
            }
            for(let side=0;side<2;side++){
              const edge=py[side]+(side===0?-1:1)*(radius+7);
              const crossing=side===0?ball.vy>0&&old<=edge&&ball.y>=edge:ball.vy<0&&old>=edge&&ball.y<=edge;
              if(crossing&&Math.abs(ball.x-paddles[side])<width/2+radius*.6){ball.y=edge;bounce(side,edge);}
            }
            if(ball.y<0){point(0,H);break;}if(ball.y>H){point(1,H);break;}
          }
        }
      }
      impact.forEach(p=>p.t+=dt);impact=impact.filter(p=>p.t<.3);
      const bg=ctx.createLinearGradient(0,0,360,H);bg.addColorStop(0,backdrop("#342a59"));bg.addColorStop(1,backdrop("#20586a"));
      ctx.fillStyle=bg;ctx.fillRect(0,0,360,H);
      ctx.fillStyle="#ffffff12";for(let x=14;x<360;x+=22)ctx.fillRect(x,H/2-2,12,4);
      ctx.strokeStyle="#ffffff24";ctx.lineWidth=2;ctx.beginPath();ctx.arc(180,H/2,42,0,Math.PI*2);ctx.stroke();
      for(let side=0;side<2;side++){
        const x=paddles[side]-width/2,y=py[side],color=side?"#f3bb52":"#64c8f2";
        rounded(ctx,x,y-5,width,17,8,side?"#a4632a":"#287cae");rounded(ctx,x,y-8,width,16,8,color);
        ctx.font="700 27px Fredoka, system-ui";ctx.textAlign="center";ctx.fillStyle=color;
        ctx.fillText(String(scores[side]),180,side?H*.28:H*.75);
      }
      for(const p of impact){
        ctx.save();ctx.globalAlpha=1-p.t/.3;ctx.strokeStyle="#fff2bb";ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,5+p.t*65,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      circle(ctx,ball.x,ball.y+3,radius,"#19193677");circle(ctx,ball.x,ball.y,radius,"#ffe394");
      circle(ctx,ball.x-3,ball.y-4,3,"#fff8df");
      if(winner>=0){ctx.font="700 38px Fredoka, system-ui";ctx.textAlign="center";ctx.fillStyle="#fff";
        ctx.fillText((winner?"Gold":"Blue")+" wins",180,H/2);}
    }
  };
})});

Object.assign(gameArt,{
  paddle:["#3b5376",'<g transform="translate(52 14)"><path d="M24 0h91l22 110H0Z" fill="#438b9f"/>'+
    '<path d="M12 56h113" stroke="#9bd6db" stroke-width="2" stroke-dasharray="6 5"/>'+
    '<rect x="34" y="12" width="54" height="10" rx="5" fill="#f3b84d"/>'+
    '<rect x="38" y="91" width="66" height="13" rx="6" fill="#65c6ee"/>'+
    '<circle cx="78" cy="50" r="10" fill="#ffdd79"/><circle cx="75" cy="47" r="3" fill="#fff5c3"/></g>']
});
