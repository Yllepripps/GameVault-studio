"use strict";

// Shared setup for games. Team sizes describe local, same-device play.
const gameProfiles={
  reverse:{guide:"Record a phrase, then play it forward or backward."},
  g2048:{levels:["Relaxed","Classic","Tough"],guide:"Swipe or use arrow keys to slide tiles. Matching numbers merge."},
  mines:{levels:["Easy","Medium","Hard","Expert"],guide:"Reveal safe tiles and flag suspected mines. Open every safe tile."},
  memory:{levels:["Easy","Medium","Hard"],guide:"Turn over two cards at a time. Match every pair."},
  wordguess:{levels:["Easy","Classic","Hard","Expert"],guide:"Guess a five-letter word. Green is in place, yellow is elsewhere."},
  connect4:{teams:[1],levels:["Easy","Medium","Hard","Expert"],guide:"Choose a column to drop a disc. Connect four in a row."},
  simon:{levels:["Easy","Medium","Hard","Expert"],guide:"Watch the round pads light up, then tap them in the same order. Harder levels add more colors and speed up."},
  reaction:{levels:["Easy","Medium","Hard"],guide:"Wait for green, then tap as quickly as you can."},
  snake:{levels:["Easy","Medium","Hard","Expert"],guide:"Swipe or use arrow keys to steer. Eat fruit and avoid walls and yourself."},
  lights:{levels:["Easy","Medium","Hard"],guide:"Tap a light to toggle it and its neighbors. Turn every light off."},
  orbit:{levels:["Easy","Medium","Hard"],guide:"Tap when the ball enters the orange arc."},
  nuts:{levels:["Easy","Medium","Hard"],guide:"Move the top nut onto an empty stand or a matching color. Sort every stand."},
  petdoku:{levels:["Easy","Medium","Hard"],guide:"Place one pet in each row, column and colored region. Pets cannot touch."},
  pointers:{levels:["Easy","Medium","Hard"],guide:"Send arrows out in the direction they point. Clear blockers first."},
  tower:{levels:["Easy","Medium","Hard"],guide:"Rotate the tower to guide the ball through gaps. Avoid red sections."},
  fruit:{levels:["Easy","Medium","Hard"],guide:"Drop fruit into the box. Matching fruit combine into a larger one."},
  ballrun:{levels:["Easy","Medium","Hard"],guide:"Steer across the track. Collect coins and avoid obstacles."},
  sand:{levels:["Easy","Medium","Hard"],guide:"Move and rotate pieces. Sand spreads on impact. Connect a color across the board to clear it."},
  hoops:{levels:["Easy","Medium","Hard"],guide:"Tap to flap through hoops. Bumpers bounce you away; avoid the ceiling and ground."},
  colorwheel:{levels:["Easy","Medium","Hard"],guide:"Tap to rise. Touch a matching color on each wheel."},
  stack:{levels:["Easy","Medium","Hard"],guide:"Tap or press Space to stop the moving block. Keep a perfect streak to grow it."},
  ttt:{teams:[1],levels:["Easy","Medium","Hard","Expert"],guide:"Take turns placing marks. Make three in a line to win."},
  checkers:{teams:[1],levels:["Easy","Medium","Hard","Expert"],guide:"Tap a piece, then a highlighted square. Jump over an opponent to capture it. Reach the far side to become a king."},
  dots:{teams:[1,2,3,4],levels:["Easy","Medium","Hard"],guide:"Take turns drawing an edge. Complete a square to claim it and play again."},
  territory:{teams:[1,2,3,4],levels:["Easy","Medium","Hard"],guide:"Move a team token to a neighboring open cell. Claim the most cells together."},
  hex:{teams:[1,2,3,4],levels:["Easy","Medium","Hard","Expert"],guide:"Place stones to connect your two sides of the hex board."},
  reversi:{teams:[1,2,3,4],levels:["Easy","Medium","Hard","Expert"],guide:"Place a disc to trap and flip opposing discs. Finish with the most discs."},
  teamemory:{teams:[2,3,4],party:true,levels:["Easy","Medium","Hard"],guide:"Flip two cards. Match a pair to score for your team. Most pairs wins."},
  paddle:{teams:[1],levels:["Easy","Medium","Hard","Expert"],guide:"Drag on your half to move the paddle. In friend mode, each player controls one half. First to five wins."}
};
let gameOptions={level:1,opponent:"bot",teamSize:1}, catalogFilter="all", setupOverlay=null;
function gameLevel(){return gameOptions.level;}
// Keep phones upright. Android/installed PWAs can use the native orientation
// lock (manifest is portrait too). iOS Safari ignores that API, so landscape
// phone viewports fall back to a CSS-rotated app shell.
function lockPortrait(){
  // Installed PWAs and Android Chrome can lock natively while fullscreen.
  try{
    const o=window.screen&&window.screen.orientation;
    if(o&&typeof o.lock==="function"){
      const p=o.lock("portrait");
      if(p&&p.catch)p.catch(()=>{});
    }
  }catch(_){}
  // iOS Safari ignores the lock API, so keep the app shell portrait with CSS.
  try{
    const root=document.documentElement;
    const mq=window.matchMedia;
    const coarse=mq?mq("(pointer: coarse)").matches:false;
    const landscape=mq?mq("(orientation: landscape)").matches:(window.innerWidth||0)>(window.innerHeight||0);
    const phone=Math.min(window.innerWidth||0,window.innerHeight||0)<=600;
    const sideways=coarse&&landscape&&phone;
    const angle=window.screen&&window.screen.orientation&&typeof window.screen.orientation.angle==="number"
      ?window.screen.orientation.angle:(typeof window.orientation==="number"?window.orientation:0);
    const turn=(angle===270||angle===-90)?"-90deg":"90deg";
    root.classList.toggle("force-portrait",sideways);
    root.style.setProperty("--lock-rotate",turn);
    root.style.setProperty("--app-width",(window.innerHeight||0)+"px");
  }catch(_){}
}
function watchPortraitLock(){
  lockPortrait();
  try{
    window.addEventListener("resize",lockPortrait,{passive:true});
    window.addEventListener("orientationchange",lockPortrait,{passive:true});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)lockPortrait();});
    document.addEventListener("fullscreenchange",lockPortrait);
    document.addEventListener("pointerdown",lockPortrait,{passive:true});
  }catch(_){}
}
watchPortraitLock();
function removeSetup(){
  if(setupOverlay)setupOverlay.remove();
  setupOverlay=null;
  const view=document.getElementById("view");if(view)view.inert=false;
}
function catalogFilters(change){
  const bar=h("nav",{class:"catalog-filters","aria-label":"Filter games"});
  for(const [id,label] of [["all","All games"],["1","1v1"],["2","2v2"],["3","3v3"],["4","4v4"]]){
    bar.append(h("button",{class:"filter-chip","aria-pressed":String(catalogFilter===id),onclick:()=>change(id)},label));
  }
  return bar;
}
function setupGame(id,launch){
  removeSetup();
  const profile=gameProfiles[id]||{}, levels=profile.levels||[];
  const party=!!profile.party;
  let level=Math.min(1,levels.length-1), opponent=profile.teams&&!party?"bot":"friend";
  let teamSize=profile.teams?(profile.teams.includes(Number(catalogFilter))?Number(catalogFilter):profile.teams[0]):1;
  const title=window.GAMES.find(g=>g.id===id).name;
  const panel=h("section",{class:"setup-panel"});
  const overlay=h("div",{class:"setup-overlay",role:"dialog","aria-modal":"true","aria-label":title+" setup"},panel);
  setupOverlay=overlay;document.getElementById("view").inert=true;
  panel.append(h("h2",{},title),h("p",{class:"setup-guide"},profile.guide||"Play at your own pace."));
  // A tiny, readable tutorial mirrors the guide inside the pause menu.
  const tutorial=h("div",{class:"setup-tutorial"});
  tutorial.append(h("div",{class:"setup-tutorial-title"},"Quick tutorial"));
  (profile.guide||"Play at your own pace.").split(/(?<=\.)\s+/).filter(Boolean).forEach((text,i)=>{
    tutorial.append(h("div",{class:"setup-step"},h("span",{class:"setup-step-num"},String(i+1)),h("span",{},text)));
  });
  panel.append(tutorial);
  let levelBox, slider, levelLabel;
  if(levels.length){
    levelBox=h("div",{class:"setup-level"});
    levelLabel=h("output",{},levels[level]);
    slider=h("input",{type:"range",min:"0",max:String(levels.length-1),step:"1",value:String(level),"aria-label":"Difficulty"});
    slider.oninput=()=>{level=Number(slider.value);levelLabel.textContent=levels[level];};
    levelBox.append(h("label",{class:"setup-label"},"Difficulty",levelLabel),slider);
    panel.append(levelBox);
  }
  if(profile.teams){
    if(!party){
      const choices=h("div",{class:"setup-choices"});
      const buttons=[];
      for(const [v,label] of [["bot","Bot"],["friend","Friend · same device"]]){
        const b=h("button",{class:"setup-choice","aria-pressed":String(opponent===v),onclick:()=>{
          opponent=v;buttons.forEach(([el,k])=>el.setAttribute("aria-pressed",String(k===v)));
          if(levelBox)levelBox.hidden=v==="friend";
        }},label);
        buttons.push([b,v]);choices.append(b);
      }
      panel.append(h("div",{class:"setup-label"},"Opponent"),choices);
      if(levelBox)levelBox.hidden=opponent==="friend";
    }
    if(profile.teams.length>1){
      const sizes=h("div",{class:"setup-choices"}),sizeButtons=[];
      for(const size of profile.teams){
        const b=h("button",{class:"setup-choice","aria-pressed":String(size===teamSize),onclick:()=>{
          teamSize=size;sizeButtons.forEach(([el,n])=>el.setAttribute("aria-pressed",String(n===size)));
        }},size+"v"+size);
        sizeButtons.push([b,size]);sizes.append(b);
      }
      panel.append(h("div",{class:"setup-label"},"Teams"),sizes);
    }
  }
  const vol=h("input",{type:"range",min:"0",max:"100",value:String(Math.round(volume*100)),"aria-label":"Game volume"});
  const vLabel=h("output",{},Math.round(volume*100)+"%");
  vol.oninput=()=>{setVolume(Number(vol.value)/100);vLabel.textContent=vol.value+"%";};
  panel.append(h("label",{class:"setup-label"},"Volume",vLabel),vol);
  const start=h("button",{class:"setup-start","aria-label":"Start "+title},'▶  Play');
  start.onclick=()=>{
    gameOptions={level:profile.teams&&!party&&opponent==="friend"?1:Math.max(0,level),opponent,teamSize};
    removeSetup();
    lockPortrait();
    sound.play("click",{ui:true,level:.22});launch();
  };
  const back=h("button",{class:"setup-back",onclick:()=>nav(null)},"Back to games");
  panel.append(start,back);document.body.append(overlay);
  overlay.addEventListener("keydown",e=>{if(e.key!=="Escape")e.stopPropagation();});
  start.focus();
}
