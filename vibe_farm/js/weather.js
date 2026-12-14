// 每个游戏日换季，每三小时一段天气。只依赖地图种子和农场时钟。
const seasons = ['Spring','Summer','Autumn','Winter'];
const weatherSlots = [
  ['Clear','Cloudy','Clear','Clear','Rain','Clear','Cloudy','Clear'],
  ['Clear','Clear','Cloudy','Clear','Storm','Clear','Clear','Clear'],
  ['Cloudy','Rain','Clear','Wind','Clear','Wind','Cloudy','Clear'],
  ['Snow','Clear','Cloudy','Snow','Clear','Snow','Cloudy','Snow']
];
const slotLength = DAY_CYCLE/8;
function forecast(slot){
  const day=Math.floor(slot/8), hour=slot%8;
  const season=day%4;
  const chance=randomStream(_INIT_SEED ^ Math.imul(day+1,0x9e3779b1));
  // 第一年的春日从晴天开始，午后有一场阵雨。
  if(day>0 && hour===3 && season<2 && chance()<.4)return 'Cloudy';
  if(hour===1 && chance()<.5)return season===3?'Snow':'Rain';
  if(season===2 && hour===4 && chance()<.5)return 'Rain';
  if(season===3 && hour===5 && chance()<.5)return 'Clear';
  return weatherSlots[season][hour];
}
const weather = {slot:-1};
function updateWeather(){
  const slot=Math.floor(tick/slotLength);
  if(weather.slot!==slot){
    weather.slot=slot;
    weather.season=seasons[Math.floor(tick/DAY_CYCLE)%4];
    weather.type=forecast(slot);
    weather.previous=slot?forecast(slot-1):weather.type;
    weather.next=forecast(slot+1);
  }
  const {type,previous,next}=weather;
  const t=tick%slotLength;
  const fade=Math.min(1,previous===type?1:t/120,next===type?1:(slotLength-t)/120);
  weather.rain=type==='Rain'||type==='Storm'?fade:0;
  weather.snow=type==='Snow'?fade:0;
  weather.storm=type==='Storm';
  weather.cloud=fade*({Rain:.19,Storm:.33,Cloudy:.12,Snow:.08}[type]||0);
  weather.rainbow=type==='Clear' && (previous==='Rain'||previous==='Storm') && !isNight()
    ? Math.max(0, Math.min(1,t/120,(850-t)/180)):0;
}

const seasonalArt=new Image();
seasonalArt.src='art/seasons.png';
const seasonalRects=[
  [0,10,446,390],[452,37,390,363],[855,33,399,374],
  [0,422,418,421],[418,421,416,422],[834,423,420,421],
  [0,859,419,388],[449,847,352,399],[820,895,434,332]
];
const palettes={
  Spring:['#739739','#80aa39','#90b73c','#99bf43','#a3c646','#accd4c'],
  Summer:['#408547','#479947','#53a944','#64b548','#74be47','#83ca48'],
  Autumn:['#b76b3b','#c37d3b','#d18d3f','#dd9e44','#e7ad51','#edb958'],
  Winter:['#b5ccef','#c0d6f5','#cbe0f8','#d3e6fa','#deeffc','#e7f5ff']
};
function treeSprite(id){
  const pine=id<5;
  switch(weather.season){
    case 'Spring': if(id>=5&&id<=7)return 'cherry';break;
    case 'Autumn': if(!pine)return id%2?'maple':'gold';break;
    case 'Winter': return pine?'snowPine':'snowOak';
  }
  return pine?-5:id>8?-6:-4;
}
const seasonSprites=['snowHouse','snowShop','snowCoop','cherry','gold','maple','snowOak','snowPine','snowBush'];

function drawUmbrella(p){
  const bunny=p===P;
  if(weather.rain<.15 || (bunny ? P.carMode||SEESAW.seated||TRAMPOLINE.seated||OCTOPUS.seated||BUBBLE_RIDE.seated : p.rideMode))return;
  const x=Math.round(p.x+11),y=Math.round(p.y-(bunny?12:9));
  const [edge,shade,base,light]=bunny?['#70303c','#b32b43','#eb5053','#ff9270']:['#213957','#206c9e','#3f9dd3','#81d6ed'];
  block(x+10,y-3,3,bunny?32:26,'#d7b781');
  px(x-1,y-16,3,5,edge);
  for(let i=-20;i<=20;i++){
    const h=Math.round(12*Math.sqrt(1-(i/21)**2));
    const low=Math.round(2*Math.cos(i*Math.PI/7));
    px(x+i,y-h,1,h+low+1,edge);
    if(Math.abs(i)===20)continue;
    px(x+i,y-h+1,1,h+low-2,Math.abs(i)<7?base:shade);
    const top=Math.round(h*.75);
    px(x+i,y-h+1,1,top,Math.abs(i)<7?light:base);
  }
  px(x-11,y-8,4,1,'#ffeec6');px(x-8,y-9,2,1,'#ffeec6');
}

// 雨停后喷泉上方出现一道彩虹。
function drawRainbow(){
  if(!weather.rainbow)return;
  const x=FOUNTAIN.x+24,y=FOUNTAIN.y+9;
  ctx.save();
  ctx.globalAlpha=.8*weather.rainbow;
  for(const [i,color] of ['#ff7684','#ffad5d','#ffed89','#91e688','#78dbfa','#959bff','#dc9afd'].entries()){
    const r=52-i*2;
    for(let j=0;j<=128;j++){
      const a=j*Math.PI/128;
      px(x+Math.round(Math.cos(a)*r),y-Math.round(Math.sin(a)*r),2,2,color);
    }
  }
  for(const side of [-1,1]){
    const u=x+side*46;
    oval(u,y,9,4,'#d3f5ff');oval(u+2,y-3,5,4,'#fff9e9');
    shine(u-3,y-9-Math.round(Math.sin(tick*.07)*3));
  }
  ctx.restore();
}

function drawWeather(){
  const {type,season,rain,snow,cloud,storm}=weather;
  ctx.save();
  if(cloud)px(0,0,VW,VH,'rgba(35,49,94,'+cloud+')');
  if(storm && rain===1){
    const t=tick%437;
    if(t<26)px(0,0,VW,VH,'rgba(212,230,255,'+(.18*Math.sin(t*Math.PI/26))+')');
  }
  const wind=type==='Wind'?1.6:.32;
  // 在世界坐标里漂动，视口移动时和树丛一起滚动。
  ctx.scale(cam.zoom,cam.zoom);
  ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
  if(season==='Spring'||season==='Autumn'){
    const fall=season==='Autumn';
    const colors=fall?['#ff9532','#e2471f','#ffdd5e']:['#ffd9e1','#ff9fae','#fff1e3'];
    ctx.globalAlpha=.93-rain*.7;
    for(let i=0;i<(fall?145:100);i++){
      const t=tick+i*1741;
      const x=Math.floor((i*383+tick*(wind+(i%5)*.036)+18*Math.cos(t*.017)+30)%WORLD_W);
      const y=Math.floor((i*251+tick*(.22+i%4*.06)+9*Math.sin(t*.02)+10)%WORLD_H);
      const width=1+Math.round((fall?3:2)*Math.abs(Math.sin(t*.045)));
      px(x,y,width,2,colors[i%3]);px(x+width-1,y-1,2,1,colors[(i+1)%3]);
      if(fall)px(x-1,y+1,2,1,'#923623');
    }
  }
  if(season==='Summer' && nightAmount()>.1 && !rain){
    for(let i=0;i<142;i++){
      const x=(i*709)%WORLD_W+Math.round(14*Math.cos(tick*.012+i));
      const y=(i*263)%WORLD_H+Math.round(10*Math.sin(tick*.024+i*4));
      ctx.globalAlpha=nightAmount()*(.52+.47*Math.cos(tick*.045+i*31));
      oval(x,y,6,6,'#eeff4829');oval(x,y,3,3,'#dcff5966');
      px(x-1,y-1,2,2,'#fffca7');
    }
  }
  ctx.restore();
  if(!rain&&!snow)return;
  ctx.save();
  const count=Math.round(VW*VH/1700*(storm?1.7:1));
  for(let i=0;i<count;i++){
    const t=tick+i*71;
    if(rain){
      const x=VW-((i*197+tick*(storm?2.6:1.15))%VW|0);
      const y=(i*313+tick*(4+i%3*.73))%VH|0;
      ctx.globalAlpha=rain*(.28+(i%4)*.09);
      for(let j=0;j<3;j++)px(x-j*(storm?2:1),y+j*3,1,3,'#ccefff');
      const age=t%48;
      if(age<9){
        const u=(i*317+Math.floor(t/48)*139)%VW,v=(i*147+Math.floor(t/48)*73)%VH;
        px(u,v,age,1,'#e0faff');px(u-1,v-2,1,1,'#fff');px(u+age,v-2,1,1,'#fff');
      }
    }else{
      const x=Math.floor((i*137+tick*.29+Math.sin(t*.025)*12+16)%VW);
      const y=Math.floor((i*83+tick*(.51+i%4*.27))%VH);
      ctx.globalAlpha=snow*(.5+.16*(i%4));
      if(i%9===0)shine(x,y,'#fff');
      else px(x,y,i%3+1,i%3+1,'#fff');
    }
  }
  ctx.restore();
}

// 从所有屋门向外搜索，动物共用避雨路线，不需要逐帧寻路。
let shelters;
function shelterRoutes(){
  const routes=new Map(),queue=[];
  function visit(x,y,next){
    const id=y*COLS+x;
    if(!inB(x,y)||routes.has(id)||critterSolid(x*T+1,y*T-4))return;
    const point={x:x*T+1,y:y*T-4,next};
    routes.set(id,point);
    queue.push([x,y,point]);
  }
  for(const n of [...Object.values(NESTS),SHOP])visit(n.x/T+1,n.y/T+3,null);
  visit(13,12,null);
  for(const [x,y,p] of queue){
    visit(x+1,y,p); visit(x-1,y,p);
    visit(x,y+1,p); visit(x,y-1,p);
  }
  return routes;
}

function seekShelter(c){
  if(c.type==='bee'||c.mode==='seesaw'||c.mode==='buryPoop')return false;
  if(!weather.storm){
    if(c.sheltered||c.shelterTarget){
      c.sheltered=false;c.shelterTarget=null;
      c.timer=0;c.bubble='雨停啦！';c.bubT=75;
    }
    return false;
  }
  if(c.sheltered)return true;
  if(!shelters)shelters=shelterRoutes();
  const x=Math.floor((c.x+11)/T),y=Math.floor((c.y+16)/T);
  const here=shelters.get(y*COLS+x);
  if(!here)return false;
  if(!c.shelterTarget){
    c.mode='';c.targetPoop=null;c.rideSpot=null;
    c.shelterTarget=here;
    c.bubble='快躲雨！';c.bubT=90;
  }
  if(c.bubT>0)c.bubT--;
  const target=c.shelterTarget;
  const d=dist(c.x,c.y,target.x,target.y);
  if(d<1){
    c.shelterTarget=target.next;
    if(!target.next)c.sheltered=true;
    return true;
  }
  const dx=(target.x-c.x)/d,dy=(target.y-c.y)/d;
  if(critterSolid(c.x+dx,c.y+dy)){
    c.shelterTarget=null;
    return false;
  }
  if(Math.abs(dx)>.05)c.dir=dx>0?1:0;
  c.x+=dx;c.y+=dy;
  return true;
}
