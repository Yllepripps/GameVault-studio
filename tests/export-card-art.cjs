// Export the original card scenes for the optional Pillow visual check.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const folder=process.argv[2];if(!folder)throw Error("Supply an output directory");
fs.mkdirSync(folder,{recursive:true});
const ctx=vm.createContext({});ctx.window=ctx;
for(const file of ["games.js","art.js","challenges.js","more-games.js","table-games.js","duel-games.js","arcade-worlds.js","card-art.js"]){
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
}
for(const g of ctx.GAMES){
  const [base,drawing]=vm.runInContext("gameArt",ctx)[g.id];
  fs.writeFileSync(path.join(folder,g.id+".svg"),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 144">'+
    '<rect width="240" height="144" fill="'+base+'"/>'+drawing+'</svg>');
}
