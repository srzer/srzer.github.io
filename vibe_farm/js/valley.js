// 原创像素图块。静态纹理只在世界创建时绘制，动画层按帧叠加。
const ink='#583334', bark='#8c4c30', wood='#cb7941', straw='#ffce71';
function paintSurface(w,h,paint){
  const surface=document.createElement('canvas');
  surface.width=w; surface.height=h;
  const target=ctx;
  ctx=surface.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  try { paint(); } finally { ctx=target; }
  return surface;
}
function randomStream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function oval(x,y,w,h,color){
  for(let i=-h;i<=h;i++){
    const a=Math.round(Math.sqrt(1-i*i/((h+.35)**2))*w);
    px(x-a,y+i,2*a+1,1,color);
  }
}
function bevel(x,y,w,h,c,r=2){
  px(x+r,y,w-r*2,h,c);
  px(x,y+r,w,h-r*2,c);
}
function block(x,y,w,h,c,border=ink){
  bevel(x,y,w,h,border,1); px(x+1,y+1,w-2,h-2,c);
}
function shine(x,y,c='#fffbd1'){
  px(x-2,y,5,1,c); px(x,y-2,1,5,c);
}
function blossom(x,y,i){
  if(weather.season==='Winter'){
    oval(x,y+3,4,2,'#adc4e0');oval(x,y+1,4,2,'#fff');return;
  }
  const c=['#fffbe0','#ffd142','#ff8173','#f4c0ff','#ff5771'][i%5];
  px(x-1,y,2,5,'#338147'); px(x-3,y+2,3,2,'#559834'); px(x+1,y+1,2,2,'#488937');
  px(x-2,y,5,2,'#ae733e'); px(x-1,y-3,3,6,c); px(x-3,y-1,7,3,c);
  px(x-1,y-1,3,2,i%5===1?'#d66928':'#ffb52d'); px(x-1,y-2,1,1,'#fffbd5');
}
function turf(x,y,deep){
  if(weather.season==='Winter'){
    px(x-3,y,7,1,'#aecae6');px(x-2,y-1,5,1,'#fff');return;
  }
  if(weather.season==='Autumn'){
    px(x-3,y,7,1,'#bb7336');px(x-2,y-2,2,2,'#ffcc58');px(x+1,y-3,2,3,'#af6533');return;
  }
  px(x-3,y,7,1,deep?'#559841':'#84b53c');
  for(let k=-1;k<=1;k++){
    const h=k===0?4:2;
    px(x+2*k,y-h,2,h,deep?'#478f47':'#76b13e');
    px(x+3*k,y-h-1,2,1,deep?'#afd94d':'#d6ed62');
  }
}
function fence(x,y,width){
  const n=Math.ceil(width/48);
  for(let j=0;j<n;j++)sprite(22,x+(j+.5)*width/n,y+2,Math.round(width/n)+6,24);
}
function gardenFence(g,home){
  const {x,y,w,h}=g;
  const gap=home?16:12;
  for(const a of [x+5,x+w-6]){
    block(a-3,y+12,7,h-20,wood);
    px(a-2,y+12,2,h-20,straw);
    for(let j=26;j<h-12;j+=21) block(a-4,y+j,9,7,'#f5ae5b');
  }
  fence(x+5,y+14,w-11);
  if(!home) for(let i=0;i<6;i++) for(let j=0;j<3;j++){
    const u=x+22+Math.round(i*(w-44)/5), v=y+27+j*19;
    turf(u,v+5,true); blossom(u-4,v,i+j); blossom(u+3,v-4,i);
  }
  fence(x+5,y+h-2,w/2-gap-5);
  fence(x+w/2+gap,y+h-2,w/2-gap-6);
}

function makeGround(){
  const random=randomStream(_INIT_SEED);
  const tiles=MAP.map(row=>row.map(t=>t===6?2:t===2||t===9||t===8?t:0));
  const grass=palettes[weather.season];
  const winter=weather.season==='Winter', fall=weather.season==='Autumn';
  const flecks=winter?['#ffffffa3','#8aafde4a']:fall?['#ffda7266','#935a3038']:['#d3ec6766','#57974738'];
  for(let y=0;y<WORLD_H;y+=2) for(let x=0;x<WORLD_W;x+=2){
    const noise=Math.sin(x*.054+y*.035)+Math.cos(y*.097-x*.02)+Math.sin(x*.14+y*.16)*.45+random()*.7;
    px(x,y,2,2,grass[Math.max(0,Math.min(5,Math.floor(2.7+noise*.93)))]);
  }
  for(let i=0;i<18500;i++){
    const x=random()*WORLD_W|0,y=random()*WORLD_H|0;
    if(i%9===0) turf(x,y,i%3===0 && i%4===0);
    else if(i%17===0) {px(x,y,2,2,winter?'#fff':'#fff69b');px(x+3,y-3,2,2,winter?'#eaffff':'#ffe15d');}
    else px(x,y,1+(random()*5|0),1+(random()*2|0),flecks[i%2]);
  }
  // 通过邻格的加权覆盖率给道路、池塘切圆角。
  function weight(x,y,t){
    const u=Math.floor(x/T),v=Math.floor(y/T);
    const a=Math.max(0,Math.abs(x-u*T-12)-3)/18;
    const b=Math.max(0,Math.abs(y-v*T-12)-3)/18;
    const m=u+(x-u*T>12?1:-1), n=v+(y-v*T>12?1:-1);
    return (tiles[v]?.[u]===t)*(1-a)*(1-b)+(tiles[v]?.[m]===t)*a*(1-b)
        +(tiles[n]?.[u]===t)*(1-a)*b+(tiles[n]?.[m]===t)*a*b;
  }
  for(let y=0;y<WORLD_H;y+=2) for(let x=0;x<WORLD_W;x+=2){
    const wobble=.055*Math.sin(x*.34+y*.18)+random()*.09;
    const road=weight(x,y,9)+wobble, water=weight(x,y,2)+wobble;
    if(water>.24){
      const depth=weight(x,y-5,2);
      const c=water<.33?'#658e37':water<.43?'#c78146':water<.49?'#8b5539':water<.55?'#fff6b9'
        :depth<.38?'#247f96':depth<.56?'#2999ac':water<.75?'#82e2cc':water<.94?'#5bd6c5':
          Math.sin(x*.06+y*.075)+Math.sin(y*.16)>.48?'#3abaca':'#36b3c7';
      px(x,y,2,2,winter && water<.53?'#f5faff':c);
    } else if(road>.27){
      const c=road<.35?'#b7c750':road<.42?'#dbaa58':road<.5?'#eabb69':road<.68?'#efb261':'#f3bc69';
      px(x,y,2,2,winter?(road<.43?'#f7fcff':road<.62?'#c2bdc8':'#d6b491'):fall&&road<.35?'#df9948':c);
    } else if(weight(x,y,8)+wobble>.36) px(x,y,2,2,'#915037');
  }
  for(let i=0;i<24000;i++){
    const x=random()*WORLD_W|0,y=random()*WORLD_H|0;
    if(weight(x,y,9)>.44){
      if(i%10===0){
        const r=2+(random()*4|0);
        oval(x,y,r,2,'#db9c58'); oval(x,y-1,r,2,'#ffd48a');
      }else px(x,y,1+(random()*5|0),2,i%3?'#c57e4766':'#fff0ae99');
    }else if(weight(x,y,2)>.6){
      if(i%39===0&&!winter){
        oval(x,y+2,7,3,'#228f94'); oval(x,y,7,3,'#3da263'); oval(x-1,y-1,6,2,'#9ad651');
        px(x+2,y-1,6,1,'#48b9bf');
        if(i%2===0) {bevel(x-4,y-6,8,6,'#f379a1');px(x-2,y-7,4,5,'#ffd1d2');}
      }else px(x,y,2+(random()*7|0),1,'#a3f6dc59');
    }else if(weight(x,y,2)>.18 && i%3===0){
      turf(x,y,true);px(x+1,y-12,1,11,'#316b47');px(x,y-15,3,6,'#995237');
    }
  }
  for(const f of [FIELD1,FIELD2]){
    for(let j=0;j<f.h;j++){
      const x=f.x*T,y=(f.y+j)*T;
      bevel(x,y,f.w*T,21,'#b96537',4);
      bevel(x+1,y+1,f.w*T-2,15,'#d88242',4);
      px(x+4,y+2,f.w*T-8,2,'#ec9c50');
      for(let k=0;k<60;k++) px(x+4+(random()*(f.w*T-10)|0),y+2+(random()*18|0),3,2,k%2?'#a6543466':'#ffc36466');
    }
    fence(f.x*T,(f.y+f.h)*T+6,2*T);
    fence((f.x+f.w-2)*T,(f.y+f.h)*T+6,2*T);
  }
  sprite(24,23*T+12,20*T+4,41,60);
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){
    if(!winter && MAP[y][x]===0 && random()<.19){
      const n=1+(random()*3|0);
      for(let j=0;j<n;j++){
        const u=x*T+5+(random()*18|0), v=y*T+9+(random()*15|0);
        if(fall){px(u,v,4,2,'#cd542d');px(u+2,v-1,3,1,'#ffd248');}
        else sprite(11,u,v,14,14,j%2);
      }
    }
    if(MAP[y][x]===5){
      const i=random()*5|0;
      for(let j=0;j<5;j++) blossom(x*T+3+(random()*18|0),y*T+4+(random()*17|0),i+j%2);
    }
    if(MAP[y][x]===7) drawStone(x,y);
    if(MAP[y][x]===4){
      oval(x*T+18,y*T+16,29,10,winter?'#668abc59':'#25573e48');
      oval(x*T+15,y*T+17,18,7,winter?'#6483b655':'#25573e55');
    }
  }
  gardenFence({x:T,y:T,w:6*T,h:5*T},true);
  GARDENS.forEach(g=>gardenFence(g,false));
  fence(6,22,WORLD_W-12); fence(6,WORLD_H-5,WORLD_W-12);
  for(const x of [3,WORLD_W-20]){
    block(x,0,17,WORLD_H,wood);
    for(let y=4;y<WORLD_H;y+=22) block(x-1,y,19,12,straw);
  }
  for(const x of [7,15,21,24]) fence(x*T,13*T,2*T-8);
  for(let i=0;i<66;i++){
    const x=(i%2?224:350)+(random()*63|0),y=293+(random()*25|0);
    if(i%3) turf(x,y,true); else blossom(x,y-4,i);
  }
}

const landscape=document.getElementById('landscapeArt');
const animals=document.getElementById('animalArt');
const fair=document.getElementById('fairArt');
const seasonalArt=document.getElementById('seasonArt');
const valleyRects=[
  [2,2,174,143],[180,2,96,86],[280,2,98,88],
  [2,149,112,120],[118,149,82,120],[204,149,112,120],
  [2,273,40,28],[46,273,81,74],[131,273,80,75]
];
const spriteRects=[
  [2,2,25,40],[31,2,25,40],[60,2,25,40],[89,2,32,29],
  [2,46,26,24],[32,46,26,24],[62,46,26,24],[92,46,25,26],
  [2,76,19,22],[25,76,24,21],[53,76,24,21],[81,76,26,24],
  [2,104,61,61],[67,104,58,59],[129,104,25,28],[158,104,24,24]
];
const fairRects=[
  [2,2,79,80],[85,2,74,51],[163,2,56,55],
  [2,86,74,32],[80,86,35,32],[119,86,32,22],
  [2,122,60,28],[66,122,25,22],[95,122,41,60]
];
// 负编号引用场景图集，0–15 为动物与作物，16–24 为游乐场。
const spriteCache=new Map();
function sprite(index,x,y,w,h,flip=false){
  const key=index+':'+w+'x'+h;
  if(!spriteCache.has(key)){
    const seasonal=typeof index==='string';
    const src=seasonal?seasonalArt:index<0?landscape:index>=16?fair:animals;
    const rect=seasonal?seasonalRects[seasonSprites.indexOf(index)]
      :index<0?valleyRects[-index-1]:index>=16?fairRects[index-16]:spriteRects[index];
    const tile=paintSurface(w,h,()=>{
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='medium';
      ctx.drawImage(src,...rect,0,0,w,h);
    });
    spriteCache.set(key,tile);
  }
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if(flip)ctx.scale(-1,1);
  ctx.drawImage(spriteCache.get(key),-Math.floor(w/2),-h);
  ctx.restore();
}
function drawTree(tx,ty){
  const x=tx*T+12, y=ty*T+20;
  const id=(tx*17+ty*13)%11;
  const pine=id<5;
  const h=80+(tx*31+ty*17)%24;
  if([P,SHEEP[0]].some(p=>Math.abs(p.x+11-x)<38 && p.y+18<y && p.y>y-h-17)) ctx.globalAlpha=.43;
  sprite(treeSprite(id),x,y+3,Math.round(h*(pine ? .68 : .9)),h,id%2);
  ctx.globalAlpha=1;
}
function drawCrop(c){
  const x=c.x+12,y=c.y+18,wait=c.ready-tick;
  oval(x,y-1,10,3,'#65322077');
  if(wait>GROW_TIME*.78){px(x-2,y-3,4,3,'#ffde92');return;}
  if(wait>0){turf(x,y-3,true);if(wait<GROW_TIME*.45)turf(x+3,y-6,true);return;}
  const i=c.kind==='carrot'?8:c.kind==='cabbage'?9:10;
  sprite(i,x,y,i===8?19:24,i===8?22:21,(x+y)%7<3);
}
function drawFountain(){
  const x=FOUNTAIN.x+24,y=FOUNTAIN.y+19;
  sprite(13,x,y+15,58,59);
  if(tick%FOUNTAIN.cycle<FOUNTAIN.spray){
    for(let i=0;i<5;i++) {
      const t=(tick+i*6)%30;
      px(x+Math.round((i-2)*t*.22),y-37+Math.round(t*(t-23)*.1),2,3,'#bcf7ff');
    }
    if(tick%18===0)addFloat(x,y-45,'♪','#fff6ad');
  }
}
function drawRacePortal(){
  const {x,y}=RACE_PORTAL;
  sprite(12,x,y+2,61,61);
  ctx.fillStyle="#ffdf87";ctx.font='900 10px monospace';ctx.textAlign='center';
  ctx.fillText('RACE',x,y-25);ctx.textAlign='left';
}
function drawRaceHint(){
  const {x,y,r}=RACE_PORTAL;
  const a=dist(P.x+10,P.y+14,x,y)<r,b=dist(SHEEP[0].x+11,SHEEP[0].y+9,x,y)<r;
  if(a||b) drawBubble(x,y-54,a&&b?'Space · Race':'Both players needed');
}
function drawBuildings(){
  const winter=weather.season==='Winter';
  const buildings=[
    [winter?'snowHouse':-1,HOUSE.x+65,HOUSE.y+57,174,143],
    [winter?'snowShop':-2,SHOP.x+36,SHOP.y+74,96,86],
    [winter?'snowCoop':-3,NESTS.chicken.x+36,NESTS.chicken.y+76,98,88],
    [-8,NESTS.dog.x+36,NESTS.dog.y+73,81,74],
    [-9,NESTS.cat.x+36,NESTS.cat.y+73,80,75]
  ];
  for(const [id,x,y,w,h] of buildings){
    oval(x+4,y-4,Math.floor(w*.49),8,'#303b2d55');
    sprite(id,x,y,w,h);
  }
  for(const [x,y] of [[181,302],[391,294],[509,307],[664,262],[756,313],[128,441],[65,374],[487,459],[265,296],[414,535],[730,434]]){
    sprite(winter?'snowBush':-7,x,y,40,28,x%2);
  }
  sprite(14,217,305,25,28);
  sprite(14,775,166,25,28);
  sprite(14,103,771,25,28);
}
function drawValleyMotion(){
  for(let i=0;i<82;i++){
    const p=i%4?POND1:POND2;
    const x=(p.cx+.5)*T+Math.round(Math.sin(i*3.77)*p.rx*T*.83+Math.sin(tick*.03+i)*4);
    const y=(p.cy+.5)*T+Math.round(Math.cos(i*13)*p.ry*T*.85);
    if(tileAt(x,y)!==2)continue;
    if((tick+i*29)%110<12) shine(x,y);
    if((tick+i*79)%100<44) px(x,y,i%8+2,1,'#c7fff4');
  }
  for(let i=0;i<5;i++){
    const t=(tick+i*38)%190;
    ctx.globalAlpha=.55*(1-t/190);
    const r=3+Math.floor(t/25);
    oval(361+Math.floor(t*.12+Math.sin(t*.08)*3),168-Math.floor(t*.32),r,r,'#fff5db');
  }
  ctx.globalAlpha=1;
}
let ground,groundSeason;
function updateGround(){
  if(groundSeason===weather.season)return;
  ground=paintSurface(WORLD_W,WORLD_H,makeGround);
  groundSeason=weather.season;
}
async function prepareFarm(){
  const sheets=[landscape,animals,fair,seasonalArt];
  let loaded=0;
  await Promise.all(sheets.map(async sheet=>{
    await sheet.decode();
    loaded++;
    if(!bootFailed) setText('loadStatus', 'Loading '+loaded+'/'+sheets.length);
  }));
  updateGround();
}
