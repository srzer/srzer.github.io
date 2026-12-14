const canvas = document.getElementById('c');
let ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const T = 24;            // tile size
const COLS=48, ROWS=34, WORLD_W=T*COLS, WORLD_H=T*ROWS;
let VW, VH;
function fitFarm(){
  const aspect=innerWidth/innerHeight;
  VH=Math.min(WORLD_H, Math.round(Math.max(444, 384/aspect)));
  VW=Math.min(WORLD_W, Math.max(384,Math.round(VH*aspect)));
  canvas.width=VW;
  canvas.height=VH;
  ctx.imageSmoothingEnabled=false;
  canvas.style.aspectRatio=VW+'/'+VH;
}
fitFarm();
window.addEventListener('resize',fitFarm);
const cam = {x:0,y:0,w:VW,h:VH,zoom:1};

// ── 可复用位置（生成地图前先定义，方便清出空地）──────
const GARDEN   = {x:31*T, y:2*T, w:7*T, h:4*T};
const GARDEN2  = {x:4*T,  y:28*T, w:7*T, h:4*T};
const GARDENS  = [GARDEN, GARDEN2]; // GARDEN3 在 ri2 定义后追加
const FOUNTAIN = {x:18*T, y:11*T, cycle:260, spray:90};
const SEESAW   = {x:7*T,  y:4.6*T, active:0, cooldown:0, guest:null, seated:false, sheepSeated:false, playT:0};
const OCTOPUS  = {x:24*T, y:4*T, active:0, cooldown:0, seated:false, sheepSeated:false, angle:0};
const TRAMPOLINE = {x:13*T, y:3*T, active:0, cooldown:0, seated:false, sheepSeated:false, phase:0};
const BUBBLE_RIDE = {x:39*T, y:8*T, active:0, cooldown:0, seated:false, sheepSeated:false, bubble:null};
const NPC_RIDE_SPOTS = [
  {name:'跷跷板', cx:SEESAW.x+50,     cy:SEESAW.y+8,       triggerR:130, playT:170, bubbles:['荡来荡去','好好玩！','嘿！哈！']},
  {name:'蹦蹦云', cx:TRAMPOLINE.x+52, cy:TRAMPOLINE.y+24,  triggerR:130, playT:150, bubbles:['蹦高啦！','嘻嘻！','好弹~']},
  {name:'章鱼机', cx:OCTOPUS.x+10,    cy:OCTOPUS.y+30,     triggerR:140, playT:190, bubbles:['旋转！','晕晕的','好刺激！']},
  {name:'泡泡机', cx:BUBBLE_RIDE.x+7, cy:BUBBLE_RIDE.y+34, triggerR:120, playT:160, bubbles:['泡泡！','好漂亮','好圆圆']},
];
const CAMPFIRE = {x:8*T, y:7*T};

// ── 从 URL hash 读取存档（loadSaveFile 重定向后注入，读完立即清除）──
function validSave(s){
  return s?.version===2 && ['seed','px','py','sx','sy','tick','carrots','eggs','fish','honey','extraDogs','extraChickens','extraBees'].every(k=>Number.isFinite(s[k])&&s[k]>=0)
    && s.extraDogs+s.extraBees+s.extraChickens<=1000 && s.px<WORLD_W && s.py<WORLD_H && s.sx<WORLD_W && s.sy<WORLD_H
    && Array.isArray(s.crops) && s.crops.length===65 && s.crops.every(Number.isFinite);
}
const _HASH_SAVE = (()=>{
  try{ const data=JSON.parse(atob(location.hash.slice(1))); if(validSave(data))return data; }
  catch(e){}
  return null;
})();
if(_HASH_SAVE) history.replaceState(null,'',location.pathname);

// ── 确定性随机（有存档则复用种子，保证地图与存档时一致）────────────
let _seed = (_HASH_SAVE ? _HASH_SAVE.seed : Date.now()) & 0x7fffffff;
const _INIT_SEED = _seed;
function rnd(){ _seed = (Math.imul(_seed,1103515245) + 12345) & 0x7fffffff; return _seed / 0x80000000; }
function ri(n){ return Math.floor(rnd()*n); }
function ri2(a,b){ return a + Math.floor(rnd()*(b-a+1)); }

// ── 随机化：每次刷新位置不同 ──────────────────────────
// 核心地标之间留出通道，其余地点按种子在各自区域变化。
const POND1 = {cx:25, cy:20, rx:ri2(4,5), ry:3};
const POND2 = {cx:ri2(40,42), cy:ri2(18,20), rx:ri2(2,4), ry:2};

const FIELD1 = {x:7, y:17, w:7, h:5};
const FIELD2 = {x:ri2(32,35), y:ri2(22,24), w:6, h:5};
const HOUSE = {x:10*T, y:10*T, w:6*T, h:2*T};
const NESTS = {
  dog:     {x:ri2(14,16)*T, y:ri2(25,27)*T},
  cat:     {x:ri2(33,35)*T, y:ri2(11,13)*T},
  chicken: {x:3*T, y:ri2(9,10)*T},
};
const GARDEN3 = {x:ri2(23,26)*T, y:ri2(27,28)*T, w:6*T, h:4*T};
GARDENS.push(GARDEN3);
const SHOP = {x:22*T, y:9*T, cursor:0, open:false, navCd:0, sheepOpen:false, sheepCursor:0};
const RACE_PORTAL = {x:28*T, y:14*T, r:46};

// ── 日夜周期 ─────────────────────────────────────────────
const DAY_CYCLE = 14400;
