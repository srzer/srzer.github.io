// 0=草 1=泥土 2=水 3=栅栏 4=树 5=花 6=木码头 7=石头 8=作物 9=路
const MAP = [];
for(let y=0;y<ROWS;y++) MAP.push(new Array(COLS).fill(0));

function inB(x,y){ return x>0 && y>0 && x<COLS-1 && y<ROWS-1; }
function setT(x,y,t){ if(inB(x,y)) MAP[y][x]=t; }
function rectT(x0,y0,w,h,t){ for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++) setT(x,y,t); }

// 有机形状的池塘
function pond(cx,cy,rx,ry){
  for(let y=cy-ry;y<=cy+ry;y++) for(let x=cx-rx;x<=cx+rx;x++){
    const dx=(x-cx)/rx, dy=(y-cy)/ry;
    if(dx*dx+dy*dy <= 1 + (rnd()-0.5)*0.22) setT(x,y,2);
  }
}

for(let x=0;x<COLS;x++){ MAP[0][x]=3; MAP[ROWS-1][x]=3; }
for(let y=0;y<ROWS;y++){ MAP[y][0]=3; MAP[y][COLS-1]=3; }
for(const p of [POND1,POND2]) pond(p.cx,p.cy,p.rx,p.ry);
for(const f of [FIELD1, FIELD2]) rectT(f.x,f.y,f.w,f.h,8);

// 主路、支路和木码头
rectT(2,14,36,2,9);
rectT(13,12,2,2,9);
rectT(16,7,1,7,9);
rectT(16,16,2,9,9);
rectT(17,24,8,1,9);
rectT(23,12,1,2,9);
rectT(23,16,1,2,9);
rectT(23,18,1,2,6);
rectT(30,6,1,8,9);
rectT(3,5,1,4,9);
rectT(6,7,1,7,9);
rectT(3,6,4,1,9);

function scatter(x,y,w,h,count,t){
  for(let i=0;i<count;i++){
    const a=x+ri(w), b=y+ri(h);
    if(MAP[b][a]===0) setT(a,b,t);
  }
}
for(const [x,y,w,h,count] of [
  [1,7,2,7,9],[7,9,2,2,2],[10,7,6,2,9],[17,7,8,2,12],[26,7,4,4,9],
  [1,17,5,7,15],[7,25,7,2,7],[18,21,2,3,2],[28,22,4,4,8],
  [39,11,7,5,19],[38,24,8,8,19],[12,30,10,3,9],[31,17,5,3,7],
  [1,1,45,1,20],[17,2,5,4,8],[42,2,4,7,15]
]) scatter(x,y,w,h,count,4);
for(const [x,y] of [[7,11],[17,9],[26,11],[29,12],[4,17],[15,20],[19,21],[30,18],[30,20],[21,22]]) setT(x,y,4);
scatter(1,19,5,8,5,7);
scatter(18,25,5,6,5,7);
scatter(31,16,15,5,6,7);
scatter(31,28,15,4,6,7);
scatter(1,1,46,32,110,5);

for(const g of GARDENS) rectT(g.x/T,g.y/T,g.w/T,g.h/T,0);
for(const n of [...Object.values(NESTS),SHOP]) rectT(n.x/T,n.y/T,3,4,0);
rectT(1,1,6,4,0);
rectT(7,4,3,3,0);
rectT(12,3,4,3,0);
rectT(7,7,3,2,0);
rectT(23,3,5,4,0);
rectT(38,8,4,3,0);
rectT(10,10,6,2,0);
rectT(17,11,3,2,0);
rectT(26,13,4,1,0);
rectT(23,6,4,2,0); // 旋转木马下车区

// 空地、幼苗、成熟期沿用同一个地块，收获后自动补种。
const crops = [];
for(const f of [FIELD1,FIELD2]){
  for(let j=0;j<f.h;j++) for(let i=0;i<f.w;i++){
    crops.push({x:(f.x+i)*T,y:(f.y+j)*T,kind:i<3?'carrot':i<5?'cabbage':'pumpkin',ready:0});
  }
}
function nearbyCrop(player){
  const x=player.x+11, y=player.y+(player===P?19:14);
  let best=null, range=23;
  for(const crop of crops){
    if(crop.ready>tick) continue;
    const d=dist(x,y,crop.x+12,crop.y+12);
    if(d<range){ best=crop; range=d; }
  }
  return best;
}
const GROW_TIME=3600;
function harvest(player){
  const crop=nearbyCrop(player);
  if(!crop) return;
  crop.ready=tick+GROW_TIME;
  // 用现有的萝卜货币结算所有农产品。
  P.carrots++;
  addFloat(crop.x+2,crop.y,'+1 Carrot','#ffed99');
  addHeartEffect(crop.x+12,crop.y+10);
  chime(640,920);
}
