const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,".."),events={},cached=new Map();
const cache={
  async addAll(files){
    for(const f of files){
      assert.ok(fs.existsSync(path.join(root,f)),"Missing offline file: "+f);
      cached.set(f,true);
    }
  },
  async match(request){return cached.get(request.url)||null;},
  async put(request,response){cached.set(request.url,response);}
};
const self={
  location:{origin:"https://arcade.test"},
  addEventListener:(name,fn)=>{events[name]=fn;},
  skipWaiting:async()=>{},clients:{claim:async()=>{}}
};
const ctx=vm.createContext({
  self,URL,
  caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},
  fetch:async()=>{throw Error("Offline");}
});
ctx.importScripts=file=>vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),ctx);
vm.runInContext(fs.readFileSync(path.join(root,"sw.js"),"utf8"),ctx);
(async()=>{
  let install;
  events.install({waitUntil:p=>{install=p;}});
  await install;
  const file=vm.runInContext("SOUND_ASSETS[0]",ctx);
  assert.ok(cached.has(file));
  const request={method:"GET",url:"https://arcade.test/audio/back_001.wav"};
  const stored={offline:true};cached.set(request.url,stored);
  let response;
  events.fetch({request,respondWith:p=>{response=p;}});
  assert.equal(await response,stored);
  console.log("Service worker installation and offline audio cache passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
