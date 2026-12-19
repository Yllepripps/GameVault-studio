"use strict";

// Original vector illustrations, drawn on a common 240 × 144 canvas.
const gameArt = {
  reverse: ['#69488c', `
    <circle cx="175" cy="68" r="52" fill="#58486f"/>
    <g transform="rotate(-12 158 72)" fill="none" stroke="#e4d7fa" stroke-width="5" stroke-linecap="round">
      <rect x="145" y="24" width="25" height="51" rx="13"/>
      <path d="M135 57v9a23 23 0 0 0 46 0v-9M158 89v17m-14 0h28"/>
    </g>
    <path d="M22 76h9l5-14 8 30 9-45 9 57 9-43 8 27 7-17h11l7-10 7 20 8-8h8" fill="none" stroke="#b899e6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="204" cy="27" r="4" fill="#b899e6"/>`],
  g2048: ['#a44e37', `
    <g transform="rotate(-8 120 72)">
      <rect x="53" y="12" width="134" height="120" rx="14" fill="#9a5945"/>
      <g fill="#f3a965"><rect x="62" y="21" width="48" height="48" rx="7"/><rect x="117" y="74" width="48" height="48" rx="7"/></g>
      <rect x="117" y="21" width="48" height="48" rx="7" fill="#e7794f"/>
      <rect x="62" y="74" width="48" height="48" rx="7" fill="#f6ce88"/>
      <g font-family="system-ui,sans-serif" font-weight="800" text-anchor="middle" fill="#643826" font-size="24"><text x="86" y="53">8</text><text x="141" y="53">16</text><text x="86" y="106">32</text><text x="141" y="106">8</text></g>
    </g>`],
  mines: ['#39747b', `
    <g transform="rotate(8 120 72)">
      <g fill="#657f88"><rect x="40" y="17" width="48" height="48" rx="5"/><rect x="94" y="17" width="48" height="48" rx="5"/><rect x="148" y="17" width="48" height="48" rx="5"/></g>
      <g fill="#a0b7bc"><rect x="40" y="71" width="48" height="48" rx="5"/><rect x="94" y="71" width="48" height="48" rx="5"/></g>
      <path d="M167 111V76l23 13-23 8" fill="#ef7863" stroke="#ef7863" stroke-width="4" stroke-linejoin="round"/>
      <text x="64" y="105" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="29" fill="#315c96">2</text>
      <text x="118" y="105" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="29" fill="#39745e">1</text>
    </g>`],
  memory: ['#855395', `
    <g transform="rotate(-15 93 70)"><rect x="55" y="19" width="72" height="104" rx="10" fill="#b396d0"/><rect x="63" y="27" width="56" height="88" rx="6" fill="#795d9b"/><path d="m91 43 20 28-20 28-20-28z" fill="#cdb7e5"/></g>
    <g transform="rotate(13 151 73)"><rect x="115" y="21" width="72" height="104" rx="10" fill="#ecd7bb"/><path d="m151 42 21 30-21 30-21-30z" fill="#d77e65"/></g>`],
  wordguess: ['#39805b', `
    <g transform="rotate(-5 120 72)">
      <g fill="#70a67c"><rect x="32" y="28" width="32" height="32" rx="5"/><rect x="70" y="28" width="32" height="32" rx="5"/><rect x="108" y="28" width="32" height="32" rx="5"/><rect x="146" y="28" width="32" height="32" rx="5"/><rect x="184" y="28" width="32" height="32" rx="5"/></g>
      <g font-family="system-ui" font-size="21" font-weight="800" fill="#e9f2d8" text-anchor="middle"><text x="48" y="51">W</text><text x="86" y="51">O</text><text x="124" y="51">R</text><text x="162" y="51">D</text><text x="200" y="51">S</text></g>
      <g fill="#557460"><rect x="32" y="67" width="32" height="32" rx="5"/><rect x="70" y="67" width="32" height="32" rx="5"/><rect x="108" y="67" width="32" height="32" rx="5"/><rect x="146" y="67" width="32" height="32" rx="5"/><rect x="184" y="67" width="32" height="32" rx="5"/></g>
    </g>`],
  connect4: ['#426ba1', `
    <g transform="rotate(7 120 72)"><rect x="36" y="20" width="168" height="108" rx="13" fill="#6584a4"/>
      ${Array.from({length: 21}, (_, i) => '<circle cx="'+(51+i%7*23)+'" cy="'+(38+Math.floor(i/7)*34)+'" r="9" fill="'+([8,15,16].includes(i)?'#edac58':[9,10,17,18].includes(i)?'#e77b67':'#426ba1')+'"/>').join('')}
    </g>`],
  simon: ['#486e94', `
    <g transform="translate(120 72) rotate(-18)">
      <path d="M-5-53A53 53 0 0 0-53-5h35A18 18 0 0 1-5-18Z" fill="#65b7cc"/>
      <path d="M5-53A53 53 0 0 1 53-5H18A18 18 0 0 0 5-18Z" fill="#e6b45e"/>
      <path d="M53 5A53 53 0 0 1 5 53V18A18 18 0 0 0 18 5Z" fill="#e27b70"/>
      <path d="M-53 5A53 53 0 0 0-5 53V18A18 18 0 0 1-18 5Z" fill="#84b67b"/>
    </g>`],
  reaction: ['#995337', `
    <circle cx="121" cy="78" r="48" fill="#a96c49"/><circle cx="121" cy="78" r="37" fill="#edb472"/>
    <path d="M119 46 96 81h22l-5 28 34-43h-25l9-20z" fill="#704333"/>
    <path d="M110 19h22m-11 0v10m38 9 8-8" stroke="#edb472" stroke-width="6" stroke-linecap="round"/>`],
  snake: ['#357b51', `
    <path d="M38 104h51q13 0 13-14V48q0-15 15-15h38q15 0 15 15v39q0 15 15 15h18" fill="none" stroke="#81bb80" stroke-width="20" stroke-linecap="round"/>
    <circle cx="202" cy="102" r="12" fill="#a6d69a"/><circle cx="205" cy="98" r="2.5" fill="#357b51"/>
    <circle cx="55" cy="48" r="8" fill="#e4856b"/>`],
  lights: ['#694b96', `
    <g transform="rotate(-9 120 72)">
    ${Array.from({length: 16}, (_, i) => '<rect x="'+(63+i%4*29)+'" y="'+(15+Math.floor(i/4)*29)+'" width="24" height="24" rx="5" fill="'+([1,4,5,6,9,10,14].includes(i)?'#c4a4ec':'#6d5b87')+'"/>').join('')}
    </g>`],
  orbit: ['#34788e', `
    <circle cx="120" cy="72" r="48" fill="none" stroke="#6b9aa9" stroke-width="3"/>
    <circle cx="120" cy="72" r="29" fill="none" stroke="#537d8e" stroke-width="2"/>
    <circle cx="120" cy="72" r="15" fill="#8fc2ce"/>
    <path d="M158 44a48 48 0 0 1 9 34" fill="none" stroke="#efb671" stroke-width="7" stroke-linecap="round"/>
    <circle cx="78" cy="49" r="9" fill="#e5d7b6"/>`]
};

function illustration(id) {
  const [background, drawing] = gameArt[id] || gameArt.orbit;
  const gid="card-light-"+id, pid="card-grain-"+id;
  const seed=[...id].reduce((n,c)=>n+c.charCodeAt(0),0);
  const accents=Array.from({length:5},(_,i)=>{
    const x=(seed*7+i*47)%224+8, y=(seed*3+i*31)%120+10;
    return '<path d="M'+x+' '+(y-3)+'q0 3 3 3-3 0-3 3 0-3-3-3 3 0 3-3Z"/>';
  }).join("");
  return '<svg viewBox="0 0 240 144" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
    '<defs><linearGradient id="'+gid+'" x2=".8" y2="1"><stop stop-color="'+background+'"/><stop offset=".48" stop-color="'+background+'"/><stop offset="1" stop-color="#18142b" stop-opacity=".85"/></linearGradient>'+
    '<pattern id="'+pid+'" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#fff" opacity=".13"/></pattern></defs>'+
    '<rect width="240" height="144" fill="'+background+'"/><rect width="240" height="144" fill="url(#'+gid+')"/>'+
    '<rect width="240" height="144" fill="url(#'+pid+')"/>'+
    '<g fill="none" stroke="#fff" opacity=".12"><circle cx="120" cy="77" r="59" stroke-width="2"/><circle cx="120" cy="77" r="66" stroke-dasharray="3 7"/></g>'+
    '<g fill="#fff1cb" opacity=".48">'+accents+'</g><g class="art-subject">'+drawing+'</g></svg>';
}
