"use strict";

// Short, varied Foley clips. Gains are normalized on decode and routed through
// the same master volume as recordings and Simon's tones.
const soundProfiles = {
  click:   ["click", .26, 45, 0],
  open:    ["open", .16, 90, 1],
  close:   ["back", .14, 90, 1],
  confirm: ["confirmation", .38, 110, 2],
  error:   ["error", .34, 160, 2],
  wood:    ["impactWood_light", .34, 45, 1],
  woodHit: ["impactWood_medium", .42, 75, 2],
  metal:   ["impactMetal_light", .32, 55, 1],
  metalHit:["impactMetal_medium", .38, 90, 2],
  glass:   ["impactGlass_light", .30, 95, 2],
  bell:    ["impactBell_heavy", .29, 100, 2],
  soft:    ["impactGeneric_light", .31, 55, 1],
  sand:    ["footstep_snow", .36, 90, 1],
  grass:   ["footstep_grass", .29, 90, 1],
  stone:   ["impactMining", .36, 85, 2],
  plank:   ["impactPlank_medium", .36, 75, 1],
  plate:   ["impactPlate_light", .32, 75, 1]
};
const soundScenes = {
  home:["click","open","close"],
  reverse:["click","confirm","error"],
  g2048:["wood","woodHit","glass","error"],
  mines:["wood","metal","stone","error","confirm"],
  memory:["plank","glass","soft","confirm","error"],
  wordguess:["click","wood","confirm","error"],
  connect4:["woodHit","wood","confirm","error"],
  simon:["click","error","confirm"],
  reaction:["click","wood","error","confirm"],
  snake:["grass","soft","error"],
  lights:["click","metal","confirm"],
  orbit:["metal","bell","error"],
  nuts:["metal","metalHit","confirm"],
  petdoku:["wood","soft","confirm","error"],
  pointers:["wood","soft","confirm","error"],
  colorwheel:["soft","glass","error"],
  stack:["wood","woodHit","bell","error"],
  sand:["sand","stone","glass","error"],
  hoops:["soft","woodHit","metal","confirm","error"],
  tower:["soft","woodHit","stone","error"],
  fruit:["soft","wood","glass","bell","error"],
  ballrun:["metal","soft","bell","error"],
  checkers:["wood","woodHit","confirm","error"],
  cannon:["metal","stone","woodHit","confirm","error"],
  quadlines:["wood","woodHit","confirm","error"],
  teammemory:["plank","glass","soft","confirm","error"]
};
const soundClips = (() => {
  const out={};
  for(const [name,[prefix]] of Object.entries(soundProfiles)) {
    out[name]=SOUND_ASSETS.filter(path=>path.slice(8).startsWith(prefix+"_"));
  }
  return out;
})();
const sound = (() => {
  let ctx=null,bus=null,scene="home",paused=false,hidden=false,capturing=false;
  const raw=new Map(), decoded=new Map(), lastFile=new Map(), lastPlay=new Map(), voices=new Set();
  const maxVoices=8;
  const sceneNames=()=>[...new Set(["click","open","close","bell","confirm",...(soundScenes[scene]||soundScenes.home)])];
  function fetchClip(path) {
    if(!raw.has(path) && typeof fetch==="function") {
      raw.set(path,fetch(path).then(r=>{if(!r.ok)throw Error("Audio unavailable");return r.arrayBuffer();})
        .catch(()=>{raw.delete(path);return null;}));
    }
    return raw.get(path);
  }
  function decode(path) {
    if(!ctx)return;
    if(!decoded.has(path)) {
      const request=fetchClip(path);if(!request)return;
      decoded.set(path,request.then(bytes=>{
        if(!bytes)return null;
        return ctx.decodeAudioData(bytes.slice(0));
      }).then(buffer=>{
        if(!buffer)return null;
        let peak=0;
        for(let c=0;c<buffer.numberOfChannels;c++){
          const data=buffer.getChannelData(c);
          for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
        }
        return {buffer,trim:Math.min(3,.8/Math.max(.08,peak))};
      }).catch(()=>null).then(value=>{if(!value)decoded.delete(path);return value;}));
    }
    return decoded.get(path);
  }
  const ready=new Map();
  function warm(names) {
    for(const name of names)for(const path of soundClips[name]||[]) {
      const request=fetchClip(path);
      if(ctx&&request)decode(path)?.then(v=>{if(v)ready.set(path,v);});
    }
  }
  function unlock() {
    try {
      if(!ctx) {
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
        ctx=new Audio();
        if(ctx.createDynamicsCompressor) {
          bus=ctx.createDynamicsCompressor();
          bus.threshold.value=-16;bus.knee.value=18;bus.ratio.value=3;
          bus.attack.value=.004;bus.release.value=.13;
        } else bus=ctx.createGain();
        bus.connect(audioOutput(ctx));
        warm(sceneNames());
      }
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      return true;
    } catch(_) { return false; }
  }
  function stopVoice(v) {
    if(!voices.has(v))return;
    voices.delete(v);
    try {
      const t=ctx.currentTime;
      v.gain.gain.cancelScheduledValues(t);
      v.gain.gain.setTargetAtTime(.0001,t,.008);
      v.source.stop(t+.04);
    } catch(_) {}
  }
  function stopAll(){for(const v of [...voices])stopVoice(v);}
  function attach(source,gain,pan,priority) {
    let tail=gain;
    if(ctx.createStereoPanner && pan) {
      const p=ctx.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(bus);tail=p;
    } else gain.connect(bus);
    const v={source,gain,priority,time:performance.now()};
    voices.add(v);
    source.onended=()=>{voices.delete(v);try{source.disconnect();gain.disconnect();if(tail!==gain)tail.disconnect();}catch(_){}};
    source.connect(gain);return v;
  }
  function fallback(name,level,rate,pan,priority) {
    // A very short filtered transient covers first-play decoding delays.
    const length=Math.floor(ctx.sampleRate*.045),b=ctx.createBuffer(1,length,ctx.sampleRate);
    const d=b.getChannelData(0);
    for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(length*.16));
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=b;source.playbackRate.value=rate;filter.type="lowpass";
    filter.frequency.value=name==="metal"||name==="glass"?4200:1700;
    gain.gain.value=level*.28;source.connect(filter);filter.connect(gain);gain.connect(bus);
    const v={source,gain,priority,time:performance.now()};voices.add(v);
    source.onended=()=>{voices.delete(v);try{source.disconnect();filter.disconnect();gain.disconnect();}catch(_){}};
    source.start();return v;
  }
  function play(name,options={}) {
    const profile=soundProfiles[name];
    if(!profile||paused&&!options.ui||hidden||capturing||volume<=0||!ctx)return false;
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
    const [,base,cooldown,defaultPriority]=profile,t=performance.now();
    const key=options.key||name,previous=lastPlay.get(key);
    if(previous!==undefined && t-previous<cooldown)return false;
    const priority=options.priority??defaultPriority;
    if(voices.size>=maxVoices) {
      const oldest=[...voices].sort((a,b)=>a.priority-b.priority||a.time-b.time)[0];
      if(oldest.priority>priority)return false;
      stopVoice(oldest);
    }
    lastPlay.set(key,t);
    const choices=soundClips[name]||[];
    let candidates=choices.filter(p=>p!==lastFile.get(name));
    if(!candidates.length)candidates=choices;
    const path=candidates[Math.floor(Math.random()*candidates.length)];
    lastFile.set(name,path);
    const level=Math.max(0,Math.min(1,base*(options.level??1)));
    const rate=Math.max(.55,Math.min(1.7,(options.rate??1)*(.97+Math.random()*.06)));
    const pan=Math.max(-.7,Math.min(.7,options.pan||0));
    try {
      const clip=ready.get(path);
      if(!clip) {
        if(path)decode(path)?.then(v=>{if(v)ready.set(path,v);});
        if(ctx.createBiquadFilter&&ctx.createBuffer)return !!fallback(name,level,rate,pan,priority);
        return false;
      }
      const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
      source.buffer=clip.buffer;source.playbackRate.value=rate;
      const duration=clip.buffer.duration/rate,amp=level*clip.trim;
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.linearRampToValueAtTime(amp,now+.004);
      gain.gain.setValueAtTime(amp,now+Math.max(.004,duration-.018));
      gain.gain.linearRampToValueAtTime(.0001,now+Math.max(.008,duration));
      attach(source,gain,pan,priority);source.start();return true;
    } catch(_) {return false;}
  }
  function setScene(id) {
    stopAll();scene=id||"home";paused=false;lastPlay.clear();
    warm(sceneNames());
  }
  function horn() {
    if(!ctx||!ctx.createOscillator||paused||hidden||capturing||volume<=0)return false;
    const now=ctx.currentTime, stamp=performance.now(), last=lastPlay.get("horn");
    if(last!==undefined&&stamp-last<400)return false;
    lastPlay.set("horn",stamp);
    try {
      // A soft, buzzy brass tone with a short upward scoop.
      const wave=ctx.createPeriodicWave && ctx.createPeriodicWave(
        new Float32Array(9),new Float32Array([0,1,.65,.38,.26,.16,.1,.06,.03]));
      for(const [delay,note,duration] of [[0,440,.10],[.105,587,.11],[.22,659,.25]]){
        const osc=ctx.createOscillator(),gain=ctx.createGain(),t=now+delay;
        if(wave)osc.setPeriodicWave(wave);else osc.type="triangle";
        osc.frequency.setValueAtTime(note*.83,t);
        osc.frequency.exponentialRampToValueAtTime(note,t+.045);
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.linearRampToValueAtTime(.075,t+.018);
        gain.gain.setValueAtTime(.075,t+duration-.035);
        gain.gain.linearRampToValueAtTime(.0001,t+duration);
        attach(osc,gain,0,2);osc.start(t);osc.stop(t+duration+.01);
      }
      return true;
    } catch(_) {return false;}
  }
  function crunch() {
    if(!ctx||!ctx.createBuffer||!ctx.createBiquadFilter||paused||hidden||capturing||volume<=0)return false;
    const now=performance.now(),last=lastPlay.get("crunch");
    if(last!==undefined&&now-last<180)return false;
    lastPlay.set("crunch",now);
    try{
      const length=Math.floor(ctx.sampleRate*.22),buffer=ctx.createBuffer(1,length,ctx.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<length;i++){
        const t=i/ctx.sampleRate;
        const envelope=[0,.036,.082,.135].reduce((a,p)=>a+(t>=p?Math.exp(-(t-p)/.016):0),0);
        data[i]=(Math.random()*2-1)*Math.min(1,envelope);
      }
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      source.buffer=buffer;filter.type="bandpass";filter.frequency.value=1850;filter.Q.value=.7;
      gain.gain.value=.21;source.connect(filter);filter.connect(gain);gain.connect(bus);
      const voice={source,gain,priority:1,time:now};voices.add(voice);
      source.onended=()=>{voices.delete(voice);source.disconnect();filter.disconnect();gain.disconnect();};
      source.start();return true;
    }catch(_){return false;}
  }
  function pause(){paused=true;stopAll();}
  function resume(){paused=false;}
  function capture(value){capturing=!!value;if(capturing)stopAll();}
  if(typeof document!=="undefined") {
    hidden=!!document.hidden;
    for(const event of ["pointerdown","pointerup","keydown","click"])document.addEventListener(event,unlock,{capture:true,passive:true});
    document.addEventListener("click",e=>{
      if(e.target && e.target.closest && e.target.closest(".board-tool,.board-restart"))
        play("click",{level:.72});
    });
    document.addEventListener("visibilitychange",()=>{
      hidden=!!document.hidden;if(hidden)stopAll();
    });
  }
  warm(soundScenes.home);
  return {play,horn,crunch,setScene,pause,resume,unlock,stopAll,capture};
})();
function chime(note=440) {
  sound.play("bell",{rate:Math.max(.65,Math.min(1.55,note/440)),level:.8});
}
