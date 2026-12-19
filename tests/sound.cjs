const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,".."), read=f=>fs.readFileSync(path.join(root,f),"utf8");
let now=0,starts=0,stops=0;
const gains=[];
class Param {
  constructor(){this.value=1;}
  setValueAtTime(v){this.value=v;}
  linearRampToValueAtTime(v){this.value=v;}
  setTargetAtTime(v){this.value=v;}
  exponentialRampToValueAtTime(v){this.value=v;}
  cancelScheduledValues(){}
}
class Node {
  constructor(){this.gain=new Param();this.playbackRate=new Param();this.pan=new Param();}
  connect(){return this;} disconnect(){} start(){starts++;} stop(){stops++;}
}
class AudioContext {
  constructor(){this.state="running";this.currentTime=1;this.sampleRate=44100;this.destination={};}
  addEventListener(){}
  resume(){this.state="running";return Promise.resolve();}
  createGain(){const n=new Node();gains.push(n);return n;}
  createBufferSource(){return new Node();}
  createStereoPanner(){return new Node();}
  createOscillator(){const n=new Node();n.frequency=new Param();n.setPeriodicWave=()=>{};return n;}
  createPeriodicWave(){return {};}
  async decodeAudioData(){return {duration:.1,numberOfChannels:1,getChannelData:()=>new Float32Array([0,.4,-.3])};}
}
const ctx={
  AudioContext,performance:{now:()=>now},document:{documentElement:{dataset:{}},addEventListener(){}},
  localStorage:{getItem(){return null;},setItem(){}},
  setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:()=>1,cancelAnimationFrame(){},
  fetch:async file=>{
    const b=fs.readFileSync(path.join(root,file));
    return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
  }
};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ["runtime.js","sound-files.js","sound.js"])vm.runInContext(read(f),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx), flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
  run('sound.setScene("nuts"); sound.unlock()');await flush();await flush();
  assert.equal(run('sound.play("metal")'),true);
  assert.equal(starts,1);
  assert.equal(run('sound.play("metal")'),false,"Rapid repeats are throttled");
  now+=100;
  assert.equal(run('sound.play("metalHit",{pan:.5})'),true);
  run("sound.pause()");assert.ok(stops>=2);
  now+=200;assert.equal(run('sound.play("wood")'),false);
  run("sound.resume(); setVolume(0)");
  assert.equal(gains[1].gain.value,0);assert.equal(run('sound.play("metal")'),false);
  run("setVolume(.5)");assert.equal(gains[1].gain.value,.5);
  assert.equal(run('sound.play("metal")'),true);
  run("sound.capture(true)");now+=200;
  assert.equal(run('sound.play("click",{ui:true})'),false,"Recording stays silent");
  run("sound.capture(false)");
  assert.equal(run('sound.play("click")'),true);
  now+=500;
  const beforeHorn=starts;
  assert.equal(run("sound.horn()"),true);
  assert.equal(starts-beforeHorn,3,"Horn plays three soft notes");
  assert.equal(run("sound.horn()"),false,"Horn is throttled");
  run("sound.pause()");now+=500;
  assert.equal(run("sound.horn()"),false,"Horn respects pause");
  console.log("Sound decoding, variation, throttling, pause and volume passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
