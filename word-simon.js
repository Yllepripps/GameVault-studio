"use strict";

let wordBag=[],lastWord="",recentWords=[];
function nextWord(level){
  // Every difficulty draws from the full 2,000+ answer list, so the same few
  // words never loop. Easy narrows the pool to words without repeated letters.
  const all=wordAnswers.filter(w=>/^[a-z]{5}$/.test(w)&&wordGuesses.has(w));
  const pool=level===0?all.filter(w=>new Set(w).size>=4):all;
  if(!wordBag.length||wordBag.level!==level||wordBag.size!==pool.length){
    wordBag=shuffle(pool.slice());wordBag.level=level;wordBag.size=pool.length;
  }
  let word=wordBag.pop();
  // Never repeat any of the last 12 answers, even right after a level change.
  for(let guard=0;guard<40&&recentWords.includes(word)&&wordBag.length;guard++){
    wordBag.unshift(word);word=wordBag.pop();
  }
  lastWord=word;recentWords.push(word);if(recentWords.length>12)recentWords.shift();
  return word;
}
function wordMarks(guess,target){
  const marks=Array(5).fill("absent"),count={};
  for(const c of target)count[c]=(count[c]||0)+1;
  for(let i=0;i<5;i++)if(guess[i]===target[i]){marks[i]="correct";count[guess[i]]--;}
  for(let i=0;i<5;i++)if(marks[i]!=="correct"&&count[guess[i]]>0){marks[i]="present";count[guess[i]]--;}
  return marks;
}
replaceGame("wordguess",root=>{
  root.classList.add("full-board","word-board");
  const result=h("output",{class:"game-score","aria-live":"polite"}),board=h("div",{class:"word-grid"}),keys=h("div",{class:"word-keys"});
  const restart=h("button",{class:"board-tool","aria-label":"Restart word",onclick:reset},"↻");
  root.append(result,board,keys,restart);
  let answer,rows,row,guess,over,keyEls,colors,history;
  const rank={absent:1,present:2,correct:3};
  function reset(){
    answer=nextWord(gameLevel()).toUpperCase();row=0;guess="";over=false;colors={};history=[];
    board.replaceChildren();keys.replaceChildren();keyEls={};
    rows=Array.from({length:[7,6,6,5][gameLevel()]},()=>Array.from({length:5},()=>{
      const c=h("div",{class:"word-cell"});board.append(c);return c;
    }));
    for(const letters of ["QWERTYUIOP","ASDFGHJKL","↵ZXCVBNM⌫"]){
      const line=h("div",{class:"key-row"});
      for(const l of letters){
        const k=h("button",{class:"letter-key","aria-label":l==="↵"?"Enter":l==="⌫"?"Delete":l,onclick:()=>input(l)},l);
        keyEls[l]=k;line.append(k);
      }
      keys.append(line);
    }
    result.textContent="";render();
  }
  function render(){if(!over)rows[row].forEach((c,i)=>{c.textContent=guess[i]||"";c.classList.toggle("filled",!!guess[i]);});}
  function nudge(message){
    result.textContent=message;
    board.classList.remove("word-nudge");void board.offsetWidth;board.classList.add("word-nudge");
    setTimeout(()=>board.classList.remove("word-nudge"),420);
  }
  function input(k){
    if(keyEls[k]){keyEls[k].classList.remove("key-hit");void keyEls[k].offsetWidth;keyEls[k].classList.add("key-hit");}
    if(over){reset();return;}
    if(k==="⌫"){guess=guess.slice(0,-1);sound.play("click",{level:.45});}
    else if(k==="↵"){
      if(guess.length!==5){nudge("Enter 5 letters");sound.play("error",{level:.35});return;}
      if(!wordGuesses.has(guess.toLowerCase())){nudge("Not in the word list");sound.play("error",{level:.5});return;}
      if(gameLevel()>=2&&history.some(({word,marks})=>{
        const next=wordMarks(word,guess);
        return marks.some((m,i)=>(m==="correct"&&guess[i]!==word[i])||(m==="present"&&next[i]==="absent"));
      })){nudge("Use the revealed clues");return;}
      const marks=wordMarks(guess,answer);
      history.push({word:guess,marks});
      rows[row].forEach((c,i)=>{
        c.className="word-cell "+marks[i]+" reveal";c.style.setProperty("--delay",i*65+"ms");
        const l=guess[i];if(!colors[l]||rank[marks[i]]>rank[colors[l]])colors[l]=marks[i];
      });
      for(const [l,c] of Object.entries(colors))keyEls[l].className="letter-key "+c;
      const win=guess===answer;row++;over=win||row===rows.length;
      result.textContent=over?(win?"You won":"Word: "+answer):"";
      sound.play(win?"confirm":"wood",{level:.65});if(win)celebrate("wordguess");
      guess="";
    }else if(/^[A-Z]$/.test(k)&&guess.length<5){guess+=k;sound.play("click",{level:.45});}
    render();
  }
  const key=e=>{
    const k=e.key==="Enter"?"↵":e.key==="Backspace"?"⌫":e.key.toUpperCase();
    if(k in keyEls){e.preventDefault();input(k);}
  };
  window.addEventListener("keydown",key);reset();
  return {destroy(){window.removeEventListener("keydown",key);}};
});

replaceGame("simon",root=>{
  root.classList.add("full-board","simon-toy");
  const level=Math.max(0,Math.min(3,gameLevel()));
  // Easy has the classic four pads. Harder levels add colors and tighten the
  // playback pace, like a real tabletop Simon with extra wedges.
  const count=[4,6,8,10][level],pace=[800,660,560,470][level];
  const colors=["#ef4d5f","#f7b733","#4fc56a","#3a9bf2","#9b6cf0","#fb8236","#2fc4bd","#ec6fb5","#a7d94d","#6f7df0"];
  const freqs=[392,494,587,659,784,880,988,1175,1319,1480];
  const status=h("output",{class:"game-score","aria-live":"polite"});
  const toy=h("div",{class:"simon-disc"});
  const padsWrap=h("div",{class:"simon-pads"});
  const rim=h("div",{class:"simon-rim","aria-hidden":"true"});
  rim.innerHTML='<svg viewBox="0 0 200 200"><g fill="none">'+
    '<circle cx="100" cy="100" r="97" stroke="#05040a" stroke-opacity=".5" stroke-width="6"/>'+
    '<circle cx="100" cy="100" r="94" stroke="#ffffff" stroke-opacity=".13" stroke-width="1.5"/>'+
    '<circle cx="100" cy="100" r="33.5" stroke="#05040a" stroke-opacity=".55" stroke-width="5"/>'+
    '<circle cx="100" cy="100" r="31" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.4"/>'+
    '</g><g fill="#0b0912" fill-opacity=".55">'+
    [0,1,2,3].map(i=>{const a=Math.PI/4+i*Math.PI/2;return '<circle cx="'+(100+Math.cos(a)*88).toFixed(1)+'" cy="'+(100+Math.sin(a)*88).toFixed(1)+'" r="2.6"/>';}).join("")+
    '</g><g fill="#ffffff" fill-opacity=".22">'+
    [0,1,2,3].map(i=>{const a=Math.PI/4+i*Math.PI/2;return '<circle cx="'+(99.2+Math.cos(a)*87.6).toFixed(1)+'" cy="'+(99.2+Math.sin(a)*87.6).toFixed(1)+'" r="1"/>';}).join("")+
    '</g></svg>';
  const center=h("button",{class:"simon-center","aria-label":"Start Simon"});
  toy.append(padsWrap,rim,center);
  root.append(status,toy);

  let seq=[],step=0,showing=false,dead=false,ctx,timers=[],pads=[];
  const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);return t;};
  const shade=(hex,f)=>{
    const n=parseInt(hex.slice(1),16);
    return "rgb("+[16,8,0].map(s=>Math.round(Math.min(255,((n>>s)&255)*f))).join(",")+")";
  };
  const span=Math.PI*2/count,gap=Math.min(.06,span*.15);
  for(let i=0;i<count;i++){
    const a0=-Math.PI/2+i*span+gap/2,a1=a0+span-gap,mid=(a0+a1)/2;
    const arc=[];
    for(let k=0;k<=12;k++){const a=a0+(a1-a0)*k/12;arc.push((50+Math.cos(a)*50).toFixed(2)+"% "+(50+Math.sin(a)*50).toFixed(2)+"%");}
    const el=h("button",{class:"simon-pad","aria-label":"Pad "+(i+1)+" of "+count});
    el.style.clipPath="polygon(50% 50%,"+arc.join(",")+")";
    el.style.background="radial-gradient(circle at 34% 24%, #ffffffd9 0%, "+shade(colors[i],1.22)+" 21%, "+colors[i]+" 58%, "+shade(colors[i],.56)+" 100%)";
    el.style.setProperty("--glow",colors[i]);
    el.style.setProperty("--gx",(50+Math.cos(mid)*33).toFixed(1)+"%");
    el.style.setProperty("--gy",(50+Math.sin(mid)*33).toFixed(1)+"%");
    el.onclick=()=>press(i);
    padsWrap.append(el);pads.push(el);
  }
  const playIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 4.8a1.5 1.5 0 0 1 2.3-1.3l10 7a1.8 1.8 0 0 1 0 3l-10 7A1.5 1.5 0 0 1 8 19.2Z"/></svg>';
  const retryIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M19 12a7 7 0 1 1-2.6-5.5M19 3v5h-5"/></svg>';
  const watchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3v3m0 12v3M3 12h3m12 0h3"/></svg>';
  function setCenter(html,label){center.innerHTML=html;center.setAttribute("aria-label",label);}
  function tone(i,ms){
    try{
      if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
      ctx.resume().catch(()=>{});
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
      o.type="triangle";o.frequency.value=freqs[i];o.connect(g);g.connect(audioOutput(ctx));
      g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.11,t+.012);
      g.gain.setValueAtTime(.08,t+ms/1000*.65);g.gain.exponentialRampToValueAtTime(.001,t+ms/1000);
      o.onended=()=>{o.disconnect();g.disconnect();};o.start();o.stop(t+ms/1000+.01);
    }catch(_){}
  }
  function flash(i,ms){
    if(!pads[i])return;
    pads[i].classList.add("lit");tone(i,ms);
    later(()=>pads[i].classList.remove("lit"),Math.max(90,ms-40));
  }
  function show(){
    showing=true;step=0;status.textContent="Watch · Round "+seq.length;
    toy.classList.add("playing");setCenter(watchIcon,"Watch the pads");
    seq.forEach((v,i)=>later(()=>flash(v,pace*.66),280+i*pace));
    later(()=>{
      showing=false;toy.classList.remove("playing");
      status.textContent="Your turn · Round "+seq.length;
      setCenter(String(seq.length),"Repeat the sequence, round "+seq.length);
    },280+seq.length*pace);
  }
  function start(){
    if(showing)return;
    timers.forEach(clearTimeout);timers=[];pads.forEach(p=>p.classList.remove("lit"));
    dead=false;seq=[rnd(count)];show();
  }
  function press(i){
    if(showing||dead||!seq.length||i<0||i>=count)return;
    flash(i,210);
    if(seq[step]!==i){
      dead=true;status.textContent="Round "+(seq.length-1)+" · Try again";
      toy.classList.remove("playing");setCenter(retryIcon,"Try again");sound.play("error",{level:.5});return;
    }
    if(++step===seq.length){
      showing=true;step=0;seq.push(rnd(count));sound.play("confirm",{level:.3,rate:1.25});
      status.textContent="Nice · Round "+seq.length;
      later(show,640);
    }
  }
  center.onclick=()=>{if(!seq.length||dead)start();};
  setCenter(playIcon,"Start Simon");status.textContent="Simon · "+count+" pads";
  const key=e=>{
    if(e.repeat)return;
    const map={"0":9,"1":0,"2":1,"3":2,"4":3,"5":4,"6":5,"7":6,"8":7,"9":8};
    const n=map[e.key];
    if(n!==undefined&&n<count){e.preventDefault();if(!seq.length||dead)start();else press(n);}
    else if(e.key===" "||e.key==="Enter"){if(!seq.length||dead)start();}
  };
  window.addEventListener("keydown",key);
  return {pause(){if(ctx)ctx.suspend().catch(()=>{});},resume(){if(ctx)ctx.resume().catch(()=>{});},
    destroy(){timers.forEach(clearTimeout);window.removeEventListener("keydown",key);if(ctx)ctx.close().catch(()=>{});}};
});
