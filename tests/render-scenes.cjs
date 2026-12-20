// Optional visual QA. Records Canvas 2D commands for the Pillow preview renderer.
// Run with: node tests/render-scenes.cjs <output-directory>
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const output=process.argv[2];if(!output)throw Error("Supply an output directory");
fs.mkdirSync(output,{recursive:true});
let serial=0;
class RecordingCanvas{
  constructor(){this.width=360;this.height=720;this.context=new RecordingContext(this);}
  getContext(){return this.context;}
  addEventListener(){} removeEventListener(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:360,height:720};}
}
class RecordingContext{
  constructor(canvas){
    this.canvas=canvas;this.commands=[];
    return new Proxy(this,{
      get:(o,k)=>k in o?o[k]:(...args)=>{o.commands.push([k,...args]);},
      set:(o,k,v)=>{o[k]=v;o.commands.push(["set",k,v?.gradient?{gradient:v.gradient}:v]);return true;}
    });
  }
  createLinearGradient(...args){
    const id=++serial;this.commands.push(["gradient",id,...args]);
    return {gradient:id,addColorStop:(at,color)=>this.commands.push(["stop",id,at,color])};
  }
  createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};}
  putImageData(image,x,y){this.commands.push(["pixels",image.width,image.height,Array.from(image.data),x,y]);}
  drawImage(canvas,...args){
    const last=canvas.context.commands.findLast(c=>c[0]==="pixels");
    this.commands.push(["image",canvas.width,canvas.height,last?[last]:[],...args]);
  }
}
const document={documentElement:{dataset:{theme:"dark"}},createElement:()=>new RecordingCanvas()};
let seed=9182;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const math=Object.create(Math);math.random=random;
const sandbox=vm.createContext({document,Math:math,console,Uint8ClampedArray,Float32Array,Uint8Array,Int8Array,Int32Array,Uint32Array,
  addEventListener(){},removeEventListener(){},sound:{play(){},horn(){},crunch(){}},celebrate(){}});
sandbox.window=sandbox;
for(const file of ["games.js","art.js","challenges.js","more-games.js","stack.js","pointers.js","sand.js","arcade-worlds.js"])
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),sandbox,{filename:file});
vm.runInContext("function gameLevel(){return 1;} canvasGame=(root,setup)=>setup(globalThis.previewContext,()=>({W:360,H:720}),globalThis.previewCanvas);",sandbox);
const scenes={
  snake(g){for(let i=0;i<32;i++)g.draw(.025,720);},
  nuts(g){g.pointer("pointerdown",60,200);g.draw(.3,720);g.pointer("pointerdown",180,200);g.draw(.35,720);},
  stack(g){for(let i=0;i<3;i++){for(let j=0;j<27;j++)g.draw(.025,720);g.pointer("pointerdown");g.draw(.025,720);}g.draw(.15,720);},
  sand(g){g.key({key:" "});for(let i=0;i<80;i++)g.draw(.025,720);g.key({key:"ArrowLeft"});g.key({key:" "});for(let i=0;i<40;i++)g.draw(.025,720);},
  hoops(g){for(let i=0;i<40;i++){if(i%19===0)g.pointer("pointerdown");g.draw(.025,720);}},
  tower(g){for(let i=0;i<30;i++)g.draw(.025,720);},
  fruit(g){for(const x of [90,230,110,190,155,255]){g.pointer("pointerdown",x,100);g.pointer("pointerup",x,100);for(let i=0;i<35;i++)g.draw(.025,720);}},
  ballrun(g){g.pointer("pointerdown",215,600);for(let i=0;i<25;i++)g.draw(.025,720);},
  colorwheel(g){g.pointer("pointerdown");for(let i=0;i<12;i++)g.draw(.025,720);},
  orbit(g){for(let i=0;i<12;i++)g.draw(.025,720);}
};
for(const [id,scene] of Object.entries(scenes)){
  const canvas=new RecordingCanvas();sandbox.previewCanvas=canvas;sandbox.previewContext=canvas.context;
  const game=sandbox.GAMES.find(g=>g.id===id).mount({});
  scene(game);
  // Keep the final frame only, starting at its full-surface background fill.
  const commands=canvas.context.commands;
  let start=0;
  for(let i=0;i<commands.length;i++)if(commands[i][0]==="fillRect"&&commands[i][1]===0&&commands[i][2]===0&&commands[i][3]===360&&commands[i][4]===720)start=i-2;
  // Earlier gradient definitions can be referenced by later style assignments.
  const prefix=commands.slice(0,start).filter(c=>c[0]==="gradient"||c[0]==="stop");
  fs.writeFileSync(path.join(output,id+".json"),JSON.stringify(prefix.concat(commands.slice(Math.max(0,start)))));
}
