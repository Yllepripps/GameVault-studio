// Exercise recording, reversal, playback and WAV export with simulated audio devices.
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm"), assert=require("node:assert/strict");
class El {
  constructor(tag){this.tag=tag;this.nodeType=1;this.children=[];this.style={};this.events={};this.classList={add(){},toggle(){}};}
  append(...x){this.children.push(...x);}
  replaceChildren(...x){this.children=x;}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,f){(this.events[k]||=[]).push(f);}
  click(){for(const f of this.events.click||[])f({});if(this.onclick)this.onclick({});}
}
let tracksStopped=0, lastPlayer, exported;
class BufferMock {
  constructor(channels,length,rate){this.numberOfChannels=channels;this.length=length;this.sampleRate=rate;this.duration=length/rate;this.data=Array.from({length:channels},()=>new Float32Array(length));}
  getChannelData(ch){return this.data[ch];}
}
class AudioContext {
  constructor(){this.state="running";this.destination={};}
  createBuffer(c,n,r){return new BufferMock(c,n,r);}
  async decodeAudioData(){
    const b=new BufferMock(2,4,8000);b.data[0].set([.1,.2,.3,.4]);b.data[1].set([-.1,-.2,-.3,-.4]);return b;
  }
  async resume(){}
  async close(){this.state="closed";}
  addEventListener(){}
  createGain(){return {gain:{value:1},connect(){}};}
  createBufferSource(){lastPlayer={playbackRate:{value:1},connect(){},disconnect(){},start(){},stop(){}};return lastPlayer;}
}
class MediaRecorder {
  constructor(stream){this.stream=stream;this.state="inactive";this.mimeType="audio/webm";}
  start(){this.state="recording";}
  stop(){this.state="inactive";if(this.ondataavailable)this.ondataavailable({data:new Blob(["audio"])});if(this.onstop)this.onstop();}
}
const ctx={
  document:{documentElement:{dataset:{}},addEventListener(){},createElement:t=>new El(t),createTextNode:t=>({nodeType:3,text:t})},
  navigator:{mediaDevices:{async getUserMedia(){return {getTracks:()=>[{stop(){tracksStopped++;}}]};}}},
  Blob,ArrayBuffer,Float32Array,DataView,MediaRecorder,AudioContext,
  URL:{createObjectURL(blob){exported=blob;return "blob:test";},revokeObjectURL(){}},
  setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
  performance,localStorage:{getItem(){return null;},setItem(){}},console
};
ctx.window=ctx;vm.createContext(ctx);
// The runtime captures frame functions even though this test does not animate.
ctx.requestAnimationFrame=()=>1;ctx.cancelAnimationFrame=()=>{};
for(const f of ["games.js","audio-dsp.js","reverse.js","runtime.js","sound-files.js","sound.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ctx);
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
  const root=new El("section"), game=ctx.GAMES.find(g=>g.id==="reverse").mount(root);
  const [controls,status]=root.children, [record,play,reverse]=controls.children;
  assert.equal(play.disabled,true);
  record.click();await flush();assert.equal(record.disabled,false);
  record.click();await flush();assert.equal(play.disabled,false);
  play.click();await flush();
  assert.ok(Math.abs(lastPlayer.buffer.getChannelData(0)[0]-.1)<1e-6);
  reverse.click();await flush();
  const pad=960,reversedBuffer=lastPlayer.buffer;
  assert.equal(reversedBuffer.length,4+2*pad);
  assert.equal(reversedBuffer.getChannelData(0)[0],0);
  assert.ok(Math.abs(reversedBuffer.getChannelData(0)[pad]-.4)<1e-6);
  assert.ok(Math.abs(reversedBuffer.getChannelData(0)[pad+3]-.1)<1e-6);
  assert.ok(Math.abs(reversedBuffer.getChannelData(1)[pad]+.4)<1e-6);
  assert.equal(lastPlayer.playbackRate.value,.85);
  const [load,save,file]=game.settings;
  save.click();const bytes=new Uint8Array(await exported.arrayBuffer());
  assert.equal(Buffer.from(bytes.slice(0,4)).toString(),"RIFF");
  assert.equal(bytes.length,44+(4+2*pad)*2*2);
  record.click();await flush();game.pause();await flush();
  assert.ok(tracksStopped>=1,"The warm microphone is released on pause");
  game.destroy();console.log("Reverse audio lifecycle and WAV export passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
