const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const sandbox=vm.createContext({Float32Array,Math,Promise,setTimeout});
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","audio-dsp.js"),"utf8"),sandbox);
const stretch=vm.runInContext("stretchSpeech",sandbox);
class BufferMock{
  constructor(ch,n,sr){this.numberOfChannels=ch;this.length=n;this.sampleRate=sr;this.data=Array.from({length:ch},()=>new Float32Array(n));}
  getChannelData(c){return this.data[c];}
}
const context={createBuffer:(...args)=>new BufferMock(...args)};
(async()=>{
  const sr=24000,input=new BufferMock(2,sr,sr);
  for(let i=0;i<sr;i++){
    const v=.65*Math.sin(2*Math.PI*220*i/sr)+.2*Math.sin(2*Math.PI*440*i/sr);
    input.data[0][i]=v;input.data[1][i]=-v;
  }
  assert.equal(await stretch(context,input,1),input);
  for(const rate of [.75,.9,1.1]){
    const output=await stretch(context,input,rate);
    assert.equal(output.length,Math.round(sr/rate));
    let crossings=0;
    for(let i=1;i<output.length;i++){
      assert.ok(Number.isFinite(output.data[0][i]));
      assert.ok(Math.abs(output.data[0][i]+output.data[1][i])<1e-6,"Stereo stays aligned");
      if(output.data[0][i-1]<=0&&output.data[0][i]>0)crossings++;
    }
    const hz=crossings/(output.length/sr);
    assert.ok(Math.abs(hz-220)<5,"Time stretch preserves pitch at "+rate+": "+hz);
    // The overlap-add must not leave silent holes (the old drifting version
    // could skip whole frames on some rates).
    const win=Math.round(sr*.02);
    for(let start=0;start+win<=output.length;start+=win){
      let energy=0;
      for(let i=start;i<start+win;i++)energy+=output.data[0][i]*output.data[0][i];
      assert.ok(Math.sqrt(energy/win)>.2,"No dropouts in stretched audio at "+rate);
    }
  }
  assert.equal(await stretch(context,input,.9,()=>false),null);
  console.log("Speech stretching preserves pitch, stereo and cancellation.");
})().catch(e=>{console.error(e);process.exitCode=1;});
