const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const vm=require("node:vm");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const sw=read("sw.js"), assets=[...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
for(const a of assets) assert.ok(fs.existsSync(path.join(root,a)), "Missing cached asset "+a);
const html=read("index.html");
for(const m of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(assets.includes("./"+m[1]), "Uncached script "+m[1]);
const manifest=JSON.parse(read("manifest.webmanifest"));
for(const icon of manifest.icons){
  assert.ok(assets.includes("./"+icon.src), "Uncached icon "+icon.src);
  if(icon.type==="image/png"){
    const bytes=fs.readFileSync(path.join(root,icon.src)),size=Number(icon.sizes.split("x")[0]);
    assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
  }
}
assert.ok(assets.includes("./Fredoka.ttf"));
const sandbox=vm.createContext({});
vm.runInContext(read("sound-files.js"),sandbox);
const audioFiles=vm.runInContext("SOUND_ASSETS",sandbox);
for(const a of audioFiles){
  const b=fs.readFileSync(path.join(root,a));
  assert.ok(["OggS","RIFF"].includes(b.subarray(0,4).toString()),"Invalid audio "+a);
}
assert.ok(sw.includes("...SOUND_ASSETS"),"Audio must be cached offline");
console.log("Offline assets and Android icons passed.");
