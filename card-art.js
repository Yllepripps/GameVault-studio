"use strict";

// Small, original illustrations of the games. The same palette and lighting
// are used across the collection, while each scene follows its own board.
(()=>{
  const palettes={
    reverse:["#7950a1","#b990ed","#f4a6b9","#54c9dd"],
    g2048:["#b35b37","#f3ab49","#ffcf73","#e76b42"],
    mines:["#326e68","#73bd72","#a9d887","#ef7858"],
    memory:["#7550a4","#b69ae5","#f3c983","#ed83a8"],
    wordguess:["#397c58","#58b67b","#eebc48","#7896a0"],
    connect4:["#365fa1","#669ff1","#f56b67","#f4c754"],
    simon:["#416284","#ec5b62","#f6c347","#49c87b","#438ff0"],
    reaction:["#ad5537","#ffb14d","#ffd77b","#f66b54"],
    snake:["#307a4b","#f0c63e","#ffdf6e","#e45745"],
    lights:["#69429c","#a978e8","#ffda65","#59417f"],
    orbit:["#286d8b","#57cbd8","#f6a63e","#80aaf6"],
    nuts:["#574077","#ed6559","#f6be3d","#4799ed","#52c782"],
    petdoku:["#5e5183","#b2d89e","#e8a9c1","#91cbe2","#e9cb74"],
    pointers:["#35485e","#8dc4e4","#c9dfef","#55d791"],
    colorwheel:["#544285","#ef638e","#f4b84d","#52c6a1","#8477ee"],
    stack:["#35637a","#f27b9a","#f4b95d","#62cbb2","#8398f2"],
    sand:["#54418b","#f3ac43","#e9699a","#5acbdb","#a082ed"],
    hoops:["#535ca1","#f5a141","#ffe195","#d1ddff"],
    tower:["#65458a","#e97ca2","#f2aa43","#53c3b4","#e65e62"],
    fruit:["#834566","#e9564f","#f0a43c","#8fbe52","#9566d4"],
    ballrun:["#2c6872","#4bb5a0","#f3b35d","#a68af0","#e46f58"],
    ttt:["#605095","#6fcaf4","#f4c258","#8e76c4"],
    dots:["#326d76","#68c7c0","#f3bb5b","#4193b6"],
    territory:["#79523a","#6ac1e7","#edb14d","#ac7853"],
    hex:["#345f83","#6cc6ee","#f0bc55","#567d9d"],
    reversi:["#3a7350","#70c395","#f3c55d","#6bbced"],
    paddle:["#3b5279","#62c8ee","#f5b954","#ee8d65"]
  };
  const esc=n=>String(n);
  function shade(hex,amount){
    const n=parseInt(hex.slice(1),16),base=[n>>16,(n>>8)&255,n&255];
    return "#"+base.map(v=>Math.round(amount>0?v+(255-v)*amount:v*(1+amount)).toString(16).padStart(2,"0")).join("");
  }
  function scene(id,draw){
    const p=palettes[id],prefix="ill-"+id+"-";
    const fill=i=>"url(#"+prefix+i+")";
    const defs=p.slice(1).map((c,i)=>'<linearGradient id="'+prefix+(i+1)+'" x1="0" y1="0" x2=".8" y2="1">'+
      '<stop stop-color="'+shade(c,.38)+'"/><stop offset=".43" stop-color="'+c+'"/><stop offset="1" stop-color="'+shade(c,-.29)+'"/></linearGradient>').join("");
    const rect=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+(typeof c==="number"?fill(c):c)+'"/>';
    const ellipse=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+(typeof c==="number"?fill(c):c)+'"/>';
    const path=(d,c,stroke="",w=1)=>'<path d="'+d+'" fill="'+(typeof c==="number"?fill(c):c)+'"'+
      (stroke?' stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"':"")+'/>';
    const line=(d,c,w)=>path(d,"none",c,w);
    const text=(x,y,s,size,c="#fff2ca")=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Fredoka,system-ui" font-weight="700" font-size="'+size+'" fill="'+c+'">'+esc(s)+'</text>';
    const group=(t,body)=>'<g transform="'+t+'">'+body+'</g>';
    const disc=(x,y,r,c)=>ellipse(x+2,y+5,r,r*.9,"#241c3d66")+ellipse(x,y+3,r,r*.9,shade(p[c],-.35))+
      ellipse(x,y,r,r*.9,c)+ellipse(x-r*.28,y-r*.42,r*.42,r*.13,"#ffffff55");
    const cube=(x,y,w,h,d,c)=>{
      const top=path("M"+x+" "+y+"l"+d+" "+(-d*.52)+"h"+w+"l"+(-d)+" "+(d*.52)+"Z",c);
      return path("M"+x+" "+y+"h"+w+"v"+h+"h"+(-w)+"Z",shade(p[c],-.14))+
        path("M"+(x+w)+" "+y+"l"+d+" "+(-d*.52)+"v"+h+"l"+(-d)+" "+(d*.52)+"Z",shade(p[c],-.40))+
        top+line("M"+x+" "+y+"h"+w,shade(p[c],.42),1.5);
    };
    const ring=(x,y,rx,ry,c,w=12)=>ellipse(x,y+4,rx+w*.45,ry+w*.45,"#261d3d44")+
      '<ellipse cx="'+x+'" cy="'+(y+3)+'" rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+shade(p[c],-.4)+'" stroke-width="'+w+'"/>'+
      '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="none" stroke="'+fill(c)+'" stroke-width="'+w+'"/>'+
      '<path d="M'+(x-rx*.8)+' '+(y-ry*.55)+' Q'+x+' '+(y-ry*1.35)+' '+(x+rx*.72)+' '+(y-ry*.65)+'" fill="none" stroke="#ffffff70" stroke-width="2" stroke-linecap="round"/>';
    const nut=(x,y,r,c)=>{
      const pts=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4+Math.PI/8)*r,y+Math.sin(i*Math.PI/4+Math.PI/8)*r*.48]);
      const poly=(ps,col)=>path("M"+ps.map(v=>v.join(" ")).join("L")+"Z",col);
      let out="";
      for(let i=0;i<8;i++){const a=pts[i],b=pts[(i+1)%8];if((a[1]+b[1])/2>=y)
        out+=poly([a,b,[b[0],b[1]+r*.42],[a[0],a[1]+r*.42]],shade(p[c],-.28-(i%3)*.07));}
      return out+poly(pts,c)+ellipse(x,y,r*.33,r*.16,"#47344e")+ellipse(x-2,y-2,r*.20,r*.07,"#ffffff50");
    };
    const pet=(i,x,y,w)=>'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" viewBox="0 0 100 96">'+petArt(i).replace(/^<svg[^>]*>|<\/svg>$/g,"")+'</svg>';
    const art=draw({p,fill,rect,ellipse,path,line,text,group,disc,cube,ring,nut,pet});
    gameArt[id]=[p[0],"<defs>"+defs+"</defs>"+art];
  }
  scene("reverse",({rect,ellipse,line,group})=>
    line("M24 79h10l6-18 8 37 10-53 9 59 9-44 8 28 8-14h14","#a986d4",4)+
    group("rotate(-10 163 71)",rect(143,20,39,65,19,"#402858")+rect(146,17,33,63,16,1)+
      line("M153 35h18m-18 8h18m-18 8h18","#fff0d3",2)+
      line("M135 54v10a28 28 0 0 0 56 0V54m-28 38v17m-16 0h32","#f0d7fa",5)));
  scene("g2048",({rect,text,group})=>group("rotate(-8 120 72)",
    rect(49,12,142,120,14,"#7f3e32")+rect(49,9,142,120,14,3)+
    [[58,18,1,2],[125,18,3,4],[58,74,2,8],[125,74,1,16]].map(([x,y,c,n])=>
      rect(x,y+3,57,49,7,"#813e2d")+rect(x,y,57,47,7,c)+text(x+28.5,y+31,n,25,"#713c2d")).join("")));
  scene("mines",({rect,text,group,path,line,disc})=>group("rotate(7 120 72)",
    Array.from({length:12},(_,i)=>{const x=43+i%4*39,y=18+Math.floor(i/4)*36;
      return rect(x,y+4,35,32,5,"#385d40")+rect(x,y,35,31,5,i<5?1:2)+(i===5?text(x+17,y+23,2,22,"#325c9d"):"");}).join("")+
    line("M141 94V67","#f5e1b5",3)+path("M141 67l20 8-20 8Z",3)+disc(201,105,10,3)));
  scene("memory",({group,rect,pet})=>
    group("rotate(-14 92 70)",rect(49,18,77,108,11,"#553a77")+rect(49,14,77,108,11,1)+pet(0,57,30,61))+
    group("rotate(13 150 73)",rect(114,20,77,108,11,"#553a77")+rect(114,16,77,108,11,2)+pet(2,122,32,61)));
  scene("wordguess",({rect,text,group})=>group("rotate(-5 120 72)",
    ["WORD","PLAY"].map((word,row)=>[...word].map((c,i)=>{
      const x=42+i*40,y=19+row*52;
      return rect(x,y+4,35,44,6,"#315740")+rect(x,y,35,43,6,row?2:1)+text(x+17.5,y+29,c,24,"#284f36");
    }).join("")).join("")));
  scene("connect4",({rect,disc,group})=>group("rotate(6 120 72)",
    rect(32,21,176,107,13,"#254377")+rect(32,16,176,107,13,1)+
    Array.from({length:18},(_,i)=>disc(48+i%6*29,35+Math.floor(i/6)*34,11,
      [7,12,13,14].includes(i)?2:[8,9,15,16,17].includes(i)?3:0||1)).join("").replaceAll("url(#ill-connect4-1)","#416da9")));
  scene("simon",({ellipse,ring,path,disc,p})=>{
    let s=ellipse(120,76,62,55,"#293446")+ellipse(120,70,62,55,"#333c50");
    const pts=(r,a)=>[120+Math.cos(a)*r,70+Math.sin(a)*r*.88];
    for(let i=0;i<4;i++){const a=-Math.PI/2+i*Math.PI/2+.035,b=a+Math.PI/2-.07;
      s+=path("M"+pts(55,a).join(" ")+" A55 48.4 0 0 1 "+pts(55,b).join(" ")+" L"+pts(22,b).join(" ")+
        " A22 19.36 0 0 0 "+pts(22,a).join(" ")+"Z",i+1);}
    return s+disc(120,70,18,1)+ellipse(120,70,11,9,"#434255");
  });
  scene("reaction",({disc,rect,path,line})=>disc(120,76,49,1)+rect(108,11,24,12,5,2)+
    line("M120 23v10m35-4 9-8","#ffd77b",5)+path("M123 42 94 82h23l-5 28 36-45h-25l10-23Z",3));
  scene("snake",({line,ellipse,group,path,disc})=>
    line("M39 107h43q15 0 15-17V48q0-15 17-15h35q15 0 15 16v39q0 17 17 17h17","#79601f",22)+
    line("M39 103h43q15 0 15-17V48q0-15 17-15h35q15 0 15 16v39q0 17 17 17h17","#f4cd42",18)+
    line("M40 99h42q11 0 11-13V48q0-19 20-19h36","#ffe37c",3)+
    ellipse(200,103,15,12,1)+ellipse(204,97,5,5,"#fff4c9")+ellipse(205,96,2,3,"#3d3929")+
    disc(53,45,9,3)+line("M53 37q2-6 7-7","#658b45",3));
  scene("lights",({rect,ellipse,line,group})=>group("rotate(-7 120 72)",
    rect(49,12,142,119,13,"#432c70")+rect(49,8,142,119,13,1)+
    Array.from({length:12},(_,i)=>{const x=56+i%4*34,y=15+Math.floor(i/4)*37,on=[1,4,5,8,9].includes(i);
      return rect(x,y,30,32,6,on?2:3)+ellipse(x+15,y+14,8,9,on?"#fff1a1":"#765c9c")+
        line("M"+(x+10)+" "+(y+25)+"h10",on?"#b47a2c":"#503b72",2);
    }).join("")));
  scene("orbit",({ring,disc,path})=>ring(120,72,48,48,1,7)+
    path("M120 24a48 48 0 0 1 43 27","none","#ffc15b",9)+disc(79,48,10,3));
  scene("nuts",({nut,rect,ellipse,group})=>
    [61,120,179].map((x,i)=>ellipse(x,119,28,8,"#32234366")+ellipse(x,114,27,9,"#a7a4bc")+
      rect(x-5,25,10,87,4,"#c1c4d2")+
      Array.from({length:13},(_,j)=>rect(x-5,29+j*6,10,2,1,"#81899f")).join("")+
      [0,1,2].map(j=>nut(x,99-j*17,23,i+1)).join("")).join(""));
  scene("petdoku",({rect,pet,group})=>group("rotate(-6 120 72)",
    rect(48,13,144,117,12,"#5a4776")+
    Array.from({length:16},(_,i)=>rect(53+i%4*34,17+Math.floor(i/4)*27,33,26,3,[1,1,2,3,1,4,2,3,4,4,2,3,2,4,3,3][i])).join("")+
    pet(0,55,18,29)+pet(2,123,45,29)+pet(5,89,72,29)+pet(7,157,99,29)));
  scene("pointers",({rect,line,group})=>group("rotate(-5 120 72)",
    rect(46,8,148,128,12,"#293d53")+rect(46,5,148,128,12,1)+
    ["M57 30h25V17h20l-7-6m7 6-7 6","M60 42h34v37h-21v25l-8-7m8 7 8-7",
      "M112 16v39h25V29l-7 7m7-7 7 7","M106 119V91h27v19h20l-7 7m7-7-7-7",
      "M180 20v40h-21V44l-7 7m7-7 7 7","M179 74h-15v25h17v18l-7-7m7 7 7-7",
      "M54 56h9V38h13l-6-5m6 5-6 5","M100 67h12V34h10l-5-5m5 5-5 5",
      "M141 67h12v16h-9l5-5m-5 5 5 5","M60 112h31V88l-5 6m5-6 5 6",
      "M100 103V76h31V61l-5 5m5-5 5 5","M190 66h-6V33l-5 5m5-5 5 5"].map(d=>line(d,"#304d69",4)+line(d,"#e1f1f8",2)).join("")));
  scene("colorwheel",({path,disc,ring})=>{
    let s=ring(120,72,49,49,1,15);
    for(let i=0;i<4;i++){
      const a=-Math.PI/2+i*Math.PI/2,b=a+Math.PI/2;
      const p=t=>[120+Math.cos(t)*48,72+Math.sin(t)*48];
      s+=path("M"+p(a).join(" ")+" A48 48 0 0 1 "+p(b).join(" "),"none",palettes.colorwheel[i+1],15);
    }
    return s+disc(153,35,11,2);
  });
  scene("stack",({path,line})=>{
    const iso=(x,y,s,c)=>{
      const col=palettes.stack[c],top=[[x,y-s*.48],[x+s,y],[x,y+s*.48],[x-s,y]];
      const poly=(ps,v)=>path("M"+ps.map(p=>p.join(" ")).join("L")+"Z",v);
      return poly([top[3],top[2],[x,y+s*1.35],[x-s,y+s*.87]],shade(col,-.18))+
        poly([top[2],top[1],[x+s,y+s*.87],[x,y+s*1.35]],shade(col,-.40))+
        poly(top,c)+line("M"+top[3].join(" ")+"L"+top[0].join(" ")+"L"+top[1].join(" "),shade(col,.4),1.5);
    };
    return iso(117,106,48,3)+iso(117,77,43,1)+iso(117,50,37,2)+iso(131,27,30,4);
  });
  scene("sand",({rect,group})=>{
    let s=rect(41,10,158,124,11,"#3c306d");
    for(let y=0;y<7;y++)for(let x=0;x<10;x++){
      const color=y<2&&x>2&&x<7||y>=4&&((x+y)%5<3)?(x+y)%4+1:0;
      if(color)for(let k=0;k<12;k++){
        const px=48+x*14+(k%4)*3.2,py=17+y*16+Math.floor(k/4)*4.5;
        s+=rect(px,py,3.2,4,1,color);
      }
    }return s;
  });
  scene("hoops",({ring,disc,line,group})=>
    group("rotate(28 160 72)",ring(160,72,21,48,1,11))+
    line("M57 71q-15-17-25-10 5 13 25 20m34-10q15-17 25-10-5 13-25 20","#d8e6ff",6)+disc(74,76,19,1));
  scene("tower",({rect,ring,disc,group})=>rect(112,6,16,132,7,"#c2a9dd")+
    [38,72,106].map((y,i)=>ring(120,y,60,15,i+1,13)).join("")+disc(139,42,10,2));
  scene("fruit",({disc,ellipse,line,group})=>
    disc(75,91,30,1)+disc(133,99,25,2)+disc(162,53,24,3)+
    line("M74 63q0-9 5-13m82-22q2-9 10-12","#6a7041",4)+ellipse(85,53,11,4,3)+ellipse(172,23,11,4,3)+
    [0,1,2,3,4].map(i=>disc(188+i%2*8,83+Math.floor(i/2)*8,7,4)).join(""));
  scene("ballrun",({path,cube,disc,line})=>
    path("M91 11h57l56 123H34Z",1)+line("M104 15 76 132m33-117 47 117","#b2e2bd",2)+
    cube(111,51,21,14,9,2)+cube(64,91,26,20,12,2)+disc(132,105,18,3)+disc(150,66,5,2));
  scene("ttt",({rect,line,group,ellipse})=>group("rotate(-6 120 72)",
    rect(51,11,138,121,12,3)+line("M95 19v103m45-103v103M59 51h122M59 90h122","#503875",4)+
    line("M65 27l20 17m0-17L65 44m43 52 21 18m0-18-21 18","#80d5f7",7)+
    '<ellipse cx="160" cy="72" rx="13" ry="12" fill="none" stroke="#ffd270" stroke-width="6"/>'));
  scene("dots",({line,disc,rect,group})=>group("rotate(-5 120 72)",
    rect(48,11,144,119,12,"#235760")+
    line("M66 31h52v39h52M66 31v77h52m0-38v38h52V31h-52","#f5c46e",5)+
    [66,118,170].flatMap(x=>[31,70,108].map(y=>disc(x,y,5,1))).join("")));
  scene("territory",({rect,group})=>group("rotate(-6 120 72)",
    rect(48,10,144,121,10,"#563d30")+
    Array.from({length:25},(_,i)=>rect(54+i%5*26,16+Math.floor(i/5)*22,23,19,4,
      i%5<2?1:i%5>2?2:3)).join("")));
  scene("hex",({path,group})=>group("translate(55 14) rotate(-5 60 55)",
    Array.from({length:20},(_,i)=>{const x=i%5*23+Math.floor(i/5)*10,y=Math.floor(i/5)*20;
      return path("M"+(x+11)+" "+y+"l11 6v12l-11 6-11-6v-12Z",i%5<2?1:i%5>2?2:3);}).join("")));
  scene("reversi",({rect,disc,group})=>group("rotate(-7 120 72)",
    rect(48,11,144,120,11,"#28593d")+
    Array.from({length:16},(_,i)=>rect(54+i%4*33,16+Math.floor(i/4)*28,30,25,4,1)+
      (i>3&&i<14?disc(69+i%4*33,28+Math.floor(i/4)*28,10,i%3?2:3):"")).join("")));
  scene("paddle",({path,rect,line,disc})=>
    path("M78 11h85l38 122H39Z",1)+line("M57 76h127","#a3d8df",2)+
    rect(94,24,54,10,5,2)+rect(80,107,75,12,6,1)+disc(132,66,11,3));
})();
