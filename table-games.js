"use strict";

const connectDirections=[[0,1],[1,0],[1,1],[1,-1]];
function connectWin(board,r,c,who){
  for(const [dr,dc] of connectDirections){
    let n=1;
    for(const s of [-1,1]){
      let y=r+dr*s,x=c+dc*s;
      while(y>=0&&y<6&&x>=0&&x<7&&board[y*7+x]===who){n++;y+=dr*s;x+=dc*s;}
    }
    if(n>=4)return true;
  }
  return false;
}
function connectRow(board,c){for(let r=5;r>=0;r--)if(!board[r*7+c])return r;return -1;}
function connectBot(board,level){
  const order=[3,2,4,1,5,0,6],open=order.filter(c=>connectRow(board,c)>=0);
  if(!open.length)return -1;
  function search(depth,who,alpha,beta){
    let best=who===2?-100000:100000,found=false;
    for(const c of order){
      const r=connectRow(board,c);if(r<0)continue;found=true;
      board[r*7+c]=who;
      const value=connectWin(board,r,c,who)?(who===2?10000+depth:-10000-depth):
        depth>1?search(depth-1,3-who,alpha,beta):0;
      board[r*7+c]=0;
      if(who===2){best=Math.max(best,value);alpha=Math.max(alpha,best);}
      else {best=Math.min(best,value);beta=Math.min(beta,best);}
      if(beta<=alpha)break;
    }
    return found?best:0;
  }
  let best=-Infinity,choices=[];
  for(const c of open){
    const r=connectRow(board,c);board[r*7+c]=2;
    const v=connectWin(board,r,c,2)?20000:search([1,2,3,5][level],1,-100000,100000)+(.12-Math.abs(3-c)*.025);
    board[r*7+c]=0;
    if(v>best){best=v;choices=[c];}else if(v===best)choices.push(c);
  }
  return pick(choices);
}
replaceGame("connect4",root=>{
  root.classList.add("full-board","connect-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),stage=h("div",{class:"c4-stage"});
  const grid=h("div",{class:"c4-grid"}),drops=h("div",{class:"c4-drops","aria-hidden":"true"});
  const ghost=h("span",{class:"c4-ghost","aria-hidden":"true"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  stage.append(grid,drops);drops.append(ghost);root.append(h("div",{class:"board-tools"},status,reset),stage);  const cells=[];let board,turn,over,busy,timer,disc,hoverCol=-1;
  for(let r=0;r<6;r++)for(let c=0;c<7;c++){
    const b=h("button",{class:"c4-cell","aria-label":"Drop in column "+(c+1),onclick:()=>drop(c)});
    b.addEventListener("pointerenter",()=>{if(!busy&&!over)setHover(c);});
    b.addEventListener("pointerleave",()=>{if(hoverCol===c)setHover(-1);});
    cells.push(b);grid.append(b);
  }
  function setHover(c){
    hoverCol=c;stage.dataset.col=String(c);
    cells.forEach((b,i)=>b.classList.toggle("hovered",c>=0&&i%7===c));
    ghost.style.gridColumn=String(c+1);ghost.style.gridRow="1";
    ghost.className="c4-ghost"+(c>=0?" show p"+(turn||1):"");
  }
  function fresh(){clearTimeout(timer);if(disc)disc.remove();disc=null;board=Array(42).fill(0);turn=1;over=busy=false;setHover(-1);render();}
  function render(){
    cells.forEach((b,i)=>{b.className="c4-cell"+(board[i]?" p"+board[i]:"");});
    const open=c=>connectRow(board,c)>=0;
    cells.forEach((b,i)=>b.classList.toggle("column-full",!open(i%7)));
    status.textContent=over?over:(turn===1?"Red":"Yellow")+" to move";
    if(hoverCol>=0){cells.forEach((b,i)=>b.classList.toggle("hovered",i%7===hoverCol));ghost.className="c4-ghost show p"+turn;}
  }
  function drop(c){
    if(over||busy||turn===2&&gameOptions.opponent==="bot")return;
    const r=connectRow(board,c);if(r<0)return;
    busy=true;setHover(-1);const who=turn;board[r*7+c]=who;
    disc=h("span",{class:"c4-drop p"+who,"aria-hidden":"true"});
    const duration=Math.min(640,260+r*56);
    // The drop layer mirrors the board grid, so the falling disc lines up
    // pixel-perfectly with the target slot at every screen size.
    disc.style.gridColumn=String(c+1);disc.style.gridRow=String(r+1);
    disc.style.setProperty("--fall",(-((r+1)*1.25+.15)*100)+"%");
    disc.style.setProperty("--drop-time",duration+"ms");
    drops.append(disc);
    timer=setTimeout(()=>{
      if(disc)disc.remove();disc=null;busy=false;
      sound.play("woodHit",{pan:(c-3)/5,level:.8});
      if(connectWin(board,r,c,who)){over=(who===1?"Red":"Yellow")+" wins";render();celebrate("connect4");return;}
      if(board.every(Boolean)){over="Draw";render();return;}
      turn=3-who;render();
      if(turn===2&&gameOptions.opponent==="bot")timer=setTimeout(()=>dropBot(),320);
    },duration);
  }
  function dropBot(){
    if(over||busy||turn!==2)return;
    const c=connectBot(board,gameLevel());
    if(c<0)return;
    // The bot uses the same drop animation and resolution as the player.
    const old=gameOptions.opponent;gameOptions.opponent="friend";drop(c);gameOptions.opponent=old;
  }
  fresh();return {destroy(){clearTimeout(timer);}};
});

function ticWinner(b){
  for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if(b[line[0]]&&line.every(i=>b[i]===b[line[0]]))return b[line[0]];
  return b.every(Boolean)?3:0;
}
function ticBot(b,level){
  function value(turn,depth){
    const w=ticWinner(b);if(w)return w===2?10-depth:w===1?depth-10:0;
    let best=turn===2?-100:100;
    for(let i=0;i<9;i++)if(!b[i]){
      b[i]=turn;const v=value(3-turn,depth+1);b[i]=0;
      best=turn===2?Math.max(best,v):Math.min(best,v);
    }
    return best;
  }
  const open=b.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if(level===0)return pick(open);
  if(level===1){
    for(const who of [2,1])for(const i of open){b[i]=who;const w=ticWinner(b);b[i]=0;if(w===who)return i;}
    return pick(open);
  }
  let best=-Infinity,choices=[];
  for(const i of open){b[i]=2;const v=value(1,0);b[i]=0;if(v>best){best=v;choices=[i];}else if(v===best)choices.push(i);}
  return pick(choices);
}
window.GAMES.push({id:"ttt",name:"Tic Tac Toe",mount(root){
  root.classList.add("full-board","table-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"tic-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let board,turn,over,timer;
  function fresh(){clearTimeout(timer);board=Array(9).fill(0);turn=1;over=false;render();}
  function render(){
    grid.replaceChildren();
    board.forEach((v,i)=>grid.append(h("button",{class:"tic-cell p"+v,"aria-label":"Cell "+(i+1),onclick:()=>move(i)},v===1?"×":v===2?"○":"")));
    status.textContent=over?(over===3?"Draw":(over===1?"Cross":"Circle")+" wins"):(turn===1?"Cross":"Circle")+" to move";
  }
  function move(i,bot=false){
    if(over||board[i]||turn===2&&gameOptions.opponent==="bot"&&!bot)return;
    board[i]=turn;sound.play("wood",{level:.65});over=ticWinner(board);
    if(over){render();if(over!==3)celebrate("ttt");return;}
    turn=3-turn;render();
    if(turn===2&&gameOptions.opponent==="bot")timer=setTimeout(()=>move(ticBot(board,gameLevel()),true),360);
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});

// Each team alternates turns. Within a team, seats take turns in order.
function teamTurns(size){
  let team=0;const seat=[0,0];
  return {get team(){return team;},get seat(){return seat[team];},
    next(){seat[team]=(seat[team]+1)%size;team=1-team;},
    label(){return (team?"Gold":"Blue")+(size>1?" "+(seat[team]+1):"");}};
}
function dotLayout(n){
  const edges=[],boxes=[];
  const edge=(x,y)=>{const i=edges.length;edges.push({x,y,boxes:[]});return i;};
  const hor=Array.from({length:n+1},(_,y)=>Array.from({length:n},(_,x)=>edge(2*x+1,2*y)));
  const ver=Array.from({length:n},(_,y)=>Array.from({length:n+1},(_,x)=>edge(2*x,2*y+1)));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const ids=[hor[y][x],hor[y+1][x],ver[y][x],ver[y][x+1]],i=boxes.length;
    boxes.push({x:2*x+1,y:2*y+1,edges:ids});ids.forEach(e=>edges[e].boxes.push(i));
  }
  return {edges,boxes};
}
window.GAMES.push({id:"dots",name:"Dots & Boxes",mount(root){
  root.classList.add("full-board","table-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"dots-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let layout,edges,boxes,turn,timer,over,n;
  function fresh(){
    clearTimeout(timer);n=[3,4,5][gameLevel()];layout=dotLayout(n);
    edges=Array(layout.edges.length).fill(0);boxes=Array(layout.boxes.length).fill(0);
    turn=teamTurns(gameOptions.teamSize);over=false;render();
  }
  function play(i,bot=false){
    if(over||edges[i]||turn.team===1&&gameOptions.opponent==="bot"&&!bot)return;
    const t=turn.team+1;edges[i]=t;let gained=0;
    for(const b of layout.edges[i].boxes)if(!boxes[b]&&layout.boxes[b].edges.every(e=>edges[e])){boxes[b]=t;gained++;}
    sound.play(gained?"confirm":"wood",{level:.65});
    if(boxes.every(Boolean))over=true;else if(!gained)turn.next();
    render();if(!over&&turn.team===1&&gameOptions.opponent==="bot")timer=setTimeout(botMove,380);
  }
  function botMove(){
    const open=edges.map((v,i)=>v?-1:i).filter(i=>i>=0);if(!open.length)return;
    const count=b=>layout.boxes[b].edges.filter(e=>edges[e]).length;
    const win=open.filter(i=>layout.edges[i].boxes.some(b=>count(b)===3));
    const safe=open.filter(i=>layout.edges[i].boxes.every(b=>count(b)<2));
    play(pick(gameLevel()&&win.length?win:gameLevel()>=1&&safe.length?safe:open),true);
  }
  function render(){
    const scores=[1,2].map(t=>boxes.filter(v=>v===t).length);
    status.textContent=over?(scores[0]===scores[1]?"Draw":scores[0]>scores[1]?"Blue wins":"Gold wins"):
      turn.label()+" · "+scores.join(" : ");
    grid.replaceChildren();grid.style.setProperty("--dots-n",String(2*n+1));
    for(let y=0;y<=2*n;y++)for(let x=0;x<=2*n;x++){
      let el;
      if(x%2===0&&y%2===0)el=h("i",{class:"dot-pin","aria-hidden":"true"});
      else if(x%2&&y%2){
        const b=layout.boxes.findIndex(v=>v.x===x&&v.y===y);
        el=h("i",{class:"dot-box p"+boxes[b],"aria-hidden":"true"});
      }else{
        const i=layout.edges.findIndex(v=>v.x===x&&v.y===y);
        el=h("button",{class:"dot-edge "+(x%2?"horizontal":"vertical")+" p"+edges[i],
          "aria-label":"Edge "+(i+1),onclick:()=>play(i)});
      }
      grid.append(el);
    }
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});

window.GAMES.push({id:"territory",name:"Territory Trail",mount(root){
  root.classList.add("full-board","table-board");
  const status=h("output",{class:"game-score","aria-live":"polite"}),grid=h("div",{class:"territory-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Restart match",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),grid);
  let n,land,players,turn,over,timer;
  function fresh(){
    clearTimeout(timer);n=gameOptions.teamSize>2?9:7;
    land=Array(n*n).fill(0);players=[[],[]];turn=teamTurns(gameOptions.teamSize);over=false;
    for(let t=0;t<2;t++)for(let s=0;s<gameOptions.teamSize;s++){
      const x=Math.floor((s+1)*n/(gameOptions.teamSize+1)),y=t?n-1:0,i=y*n+x;
      players[t].push(i);land[i]=t+1;
    }
    render();
  }
  function legal(t,s){
    const i=players[t][s],x=i%n,y=Math.floor(i/n),out=[];
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=x+dx,b=y+dy,j=b*n+a;
      if(a>=0&&a<n&&b>=0&&b<n&&!land[j])out.push(j);
    }
    return out;
  }
  function advance(){
    for(let k=0;k<gameOptions.teamSize*2;k++){
      turn.next();if(legal(turn.team,turn.seat).length)return;
    }
    over=true;
  }
  function move(i,bot=false){
    if(over||turn.team===1&&gameOptions.opponent==="bot"&&!bot||!legal(turn.team,turn.seat).includes(i))return;
    players[turn.team][turn.seat]=i;land[i]=turn.team+1;sound.play("wood",{level:.65});
    advance();render();
    if(over){celebrate("territory");return;}
    if(turn.team===1&&gameOptions.opponent==="bot")timer=setTimeout(()=>{
      const moves=legal(turn.team,turn.seat);
      if(moves.length)move(pick(moves),true);
    },400);
  }
  function render(){
    const score=[1,2].map(t=>land.filter(v=>v===t).length),possible=over?[]:legal(turn.team,turn.seat);
    status.textContent=over?(score[0]===score[1]?"Draw":score[0]>score[1]?"Blue wins":"Gold wins"):
      turn.label()+" · "+score.join(" : ");
    grid.style.setProperty("--territory-n",String(n));grid.replaceChildren();
    land.forEach((v,i)=>{
      const seat=players[v-1]?.indexOf(i)??-1;
      grid.append(h("button",{class:"territory-cell p"+v+(possible.includes(i)?" legal":""),
        "aria-label":"Cell "+(i+1),onclick:()=>move(i)},seat>=0?String(seat+1):""));
    });
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});

Object.assign(gameArt,{
  ttt:["#5e4d91",'<g fill="none" stroke="#f4d378" stroke-width="8" stroke-linecap="round"><path d="m57 26 39 40m0-40L57 66"/><circle cx="151" cy="94" r="26"/></g><path d="M108 18v108M38 77h164" stroke="#c1a8e7" stroke-width="4"/>'],
  dots:["#326c78",'<g stroke="#a4e7d3" stroke-width="6" stroke-linecap="round"><path d="M57 33h62v62h62M57 95V33m62 0 62 0v62"/><path d="M57 95h62"/></g><g fill="#ffd47a"><circle cx="57" cy="33" r="7"/><circle cx="119" cy="33" r="7"/><circle cx="181" cy="33" r="7"/><circle cx="57" cy="95" r="7"/><circle cx="119" cy="95" r="7"/><circle cx="181" cy="95" r="7"/></g>'],
  territory:["#72503c",'<g transform="translate(48 18) rotate(-5 72 54)">'+Array.from({length:16},(_,i)=>'<rect x="'+(i%4*36)+'" y="'+(Math.floor(i/4)*29)+'" width="32" height="25" rx="4" fill="'+(["#67c6eb","#67c6eb","#edaf4c","#edaf4c"][Math.floor(i/4)+(i%4>1?1:0)&3])+'"/>').join("")+'</g>'],
  teamemory:["#5c4a8a",'<g transform="translate(50 12) rotate(-6 70 60)">'+
    Array.from({length:12},(_,i)=>{const x=i%4*36,y=Math.floor(i/4)*34;return '<rect x="'+x+'" y="'+y+'" width="31" height="28" rx="6" fill="'+["#f5a1d9","#b59bff","#94c9f4","#a6d575"][i%4]+'"/><circle cx="'+(x+10)+'" cy="'+(y+9)+'" r="3" fill="#3b2a55"/><circle cx="'+(x+21)+'" cy="'+(y+9)+'" r="3" fill="#3b2a55"/>';}).join("")+'</g>']
});

// ---------------- Team Memory (2v2 / 3v3 / 4v4, local) ----------------
window.GAMES.push({id:"teamemory",name:"Team Memory",mount(root){
  root.classList.add("full-board","table-board","team-memory");
  const status=h("output",{class:"game-score","aria-live":"polite"});
  const scoresEl=h("div",{class:"team-scores"});
  const grid=h("div",{class:"team-grid"});
  const reset=h("button",{class:"board-tool","aria-label":"Shuffle cards",onclick:fresh},"↻");
  root.append(h("div",{class:"board-tools"},status,reset),scoresEl,grid);
  const pairs=[8,10,12][gameLevel()],columns=[4,5,6][gameLevel()];
  let deck,turn,scores,first,locked,over,timer;
  function fresh(){
    clearTimeout(timer);first=null;locked=false;over=false;
    turn=teamTurns(gameOptions.teamSize);scores=[0,0];
    deck=shuffle([...Array(pairs).keys(),...Array(pairs).keys()]).map(id=>({id,up:false,done:false}));
    grid.style.setProperty("--team-cols",String(columns));
    grid.replaceChildren(...deck.map((c,i)=>{
      c.el=h("button",{class:"team-card","aria-label":"Hidden card",onclick:()=>flip(i)});
      return c.el;
    }));
    render();
  }
  function flip(i){
    if(locked||over)return;
    const c=deck[i];if(c.up||c.done)return;
    c.up=true;sound.play("plank",{rate:.9+c.id*.02,level:.6});render();
    if(first===null){first=i;return;}
    locked=true;
    const a=deck[first];
    if(a.id===c.id){
      timer=setTimeout(()=>{
        a.done=c.done=true;scores[turn.team]++;sound.play("glass",{level:.7});
        first=null;locked=false;
        if(deck.every(x=>x.done)){over=true;render();celebrate("teamemory");}
        else{turn.next();render();}
      },380);
    }else{
      timer=setTimeout(()=>{
        a.up=c.up=false;first=null;locked=false;turn.next();render();
        sound.play("soft",{level:.6,rate:.85});
      },820);
    }
  }
  function render(){
    deck.forEach((c,i)=>{
      c.el.className="team-card"+(c.up||c.done?" flipped":"")+(c.done?" matched":"");
      c.el.innerHTML=c.up||c.done?petArt(c.id):'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="48" height="48" rx="12" fill="#8066b8"/><circle cx="25" cy="27" r="5" fill="#d9c6ff"/><circle cx="39" cy="27" r="5" fill="#d9c6ff"/><path d="M24 39q8 7 16 0" fill="none" stroke="#d9c6ff" stroke-width="3" stroke-linecap="round"/></svg>';
      c.el.setAttribute("aria-label",c.up||c.done?pets[c.id%pets.length][2]:"Hidden card");
    });
    scoresEl.replaceChildren(
      h("span",{class:"team-chip blue"+(turn.team===0?" active":"")},"Blue · "+scores[0]),
      h("span",{class:"team-chip gold"+(turn.team===1?" active":"")},"Gold · "+scores[1])
    );
    status.textContent=over?(scores[0]===scores[1]?"Draw":scores[0]>scores[1]?"Blue wins":"Gold wins"):turn.label()+"'s turn";
  }
  fresh();return {destroy(){clearTimeout(timer);}};
}});


