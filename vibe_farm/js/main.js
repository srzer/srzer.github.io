// ── 存档系统（纯本地文件，不使用任何浏览器存储）────────────────────
let saveFlash = 0;

function saveGame(){
  const extraDogs = CRITTERS.filter(c=>c.type==='dog').slice(2);
  const s = SHEEP[0];
  const save = {
    version:2, seed:_INIT_SEED, tick, sx:s.x, sy:s.y, crops:crops.map(c=>c.ready),
    px: P.x,   py: P.y,  pdir: P.dir,
    carrots:    P.carrots, eggs: P.eggs, honey: P.honey,
    fish:       P.fish,    fishRod: P.fishRod,
    hasFloatie: P.hasFloatie, hasCar: P.hasCar,
    extraChickens: Math.max(0, CRITTERS.filter(c=>c.type==='chicken').length - 2),
    extraDogs:  extraDogs.length, dogPatrols: extraDogs.map(c=>c.coat==='brown'),
    extraBees:  Math.max(0, CRITTERS.filter(c=>c.type==='bee').length - 2),
    sheepFloatie: s.hasFloatie, sheepCar: s.hasCar,
    sheepFishRod: s.fishRod,   sheepFish: s.fish,
  };
  const blob = new Blob([JSON.stringify(save, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vibefarm_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  saveFlash = 120;
  chime(660,880);
}

function applyLoadData(save){
  tick=save.tick;
  SHEEP[0].x=save.sx;
  SHEEP[0].y=save.sy;
  crops.forEach((c,i)=>c.ready=save.crops[i]);
  P.x = save.px  ?? P.x;
  P.y = save.py  ?? P.y;
  P.dir = save.pdir ?? 2;
  P.carrots    = save.carrots    || 0;
  P.eggs       = save.eggs       || 0;
  P.honey      = save.honey      || 0;
  P.fish       = save.fish       || 0;
  P.fishRod    = save.fishRod    || false;
  P.hasFloatie = save.hasFloatie || false;
  P.hasCar     = save.hasCar     || false;
  const s = SHEEP[0];
  s.hasFloatie = save.sheepFloatie || false;
  s.hasCar     = save.sheepCar     || false;
  s.fishRod    = save.sheepFishRod || false;
  s.fish       = save.sheepFish    || 0;
  // 移除所有购买的动物（原始 7 只：索引 0-6）
  while(CRITTERS.length > 7) CRITTERS.pop();
  // 恢复购买的狗
  const dogNames=['小黑','大毛','球球','旺财'];
  const dogPatrols = save.dogPatrols || [];
  for(let i=0; i<(save.extraDogs||0); i++){
    const patrol = dogPatrols[i] !== false;
    CRITTERS.push({
      type:'dog', name:dogNames[i%dogNames.length],
      coat: patrol?'brown':'white',
      x:NESTS.dog.x+(i%3-1)*T*2, y:NESTS.dog.y+T,
      dir:1, dx:0.35, dy:0, timer:60, talkT:50,
      bubble:'', bubT:0, step:0, poopEvery:550,
    });
  }
  // 恢复购买的蜜蜂
  for(let i=0; i<(save.extraBees||0); i++){
    CRITTERS.push({ type:'bee', name:'小蜜'+(i+3),
      x:GARDEN.x+Math.random()*GARDEN.w, y:GARDEN.y+Math.random()*GARDEN.h,
      dir:1, dx:0.55, dy:0.15, timer:30, talkT:60,
      bubble:'', bubT:0, phase:Math.random()*3, step:0 });
  }
  // 恢复购买的鸡
  const chickenNames=['花鸡','胖鸡','小黄鸡','懒鸡'];
  for(let i=0; i<(save.extraChickens||0); i++){
    CRITTERS.push({
      type:'chicken', name:chickenNames[i%chickenNames.length],
      x:NESTS.chicken.x+(i%3-1)*T*2, y:NESTS.chicken.y+T,
      dir:1, dx:0.26, dy:0, timer:90, talkT:70,
      bubble:'', bubT:0, step:0, poopEvery:600, eggEvery:500,
    });
  }
}

function loadSaveFile(){
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        // 编码为 base64 放入 URL hash，触发页面重载以还原地图种子
        const data=JSON.parse(ev.target.result);
        if(!validSave(data)) throw Error();
        location.hash=btoa(JSON.stringify(data));
        location.reload();
      } catch(err){
        setText('status','Invalid save file');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

// ── 主循环 ───────────────────────────────────────────
let tick=DAY_CYCLE*3/8;

// 两人走散时，逐渐扩大取景范围。界面保持原尺寸。
function updateCamera(snap=false){
  const s=SHEEP[0], follow=snap?1:.12;
  const zoom=Math.min(1,VW/Math.min(WORLD_W,Math.abs(P.x-s.x)+166),
                         VH/Math.min(WORLD_H,Math.abs(P.y-s.y)+168));
  cam.zoom+=(zoom-cam.zoom)*follow;
  if(Math.abs(cam.zoom-zoom)<.001)cam.zoom=zoom;
  cam.w=VW/cam.zoom;cam.h=VH/cam.zoom;
  function axis(a,b,span,size){
    if(span>=size)return (size-span)/2;
    const shift=Math.max(0,Math.abs(a-b)-span*.28);
    const target=a+Math.sign(b-a)*Math.min(Math.abs(b-a)/2,shift);
    return Math.max(0,Math.min(target-span/2,size-span));
  }
  cam.x+=(axis(P.x+10,s.x+11,cam.w,WORLD_W)-cam.x)*follow;
  cam.y+=(axis(P.y+14,s.y+10,cam.h,WORLD_H)-cam.y)*follow;
}

function update(){
  if(!RACE.active) tick++;
  checkRacePortal();
  if(RACE.active){
    updateRace();
    SPACE_HIT=false; SHEEP_ENTER_HIT=false; X_HIT=false; Q_HIT=false; TAB_HIT=false;
    return;
  }
  updateWeather();
  updateCamera();
  updateCarrots();
  updateEggs();
  updateGrass();
  updateFloats();
  updateEffects();
  updateCritters();
  updateBirds();
  const riding=[SEESAW,OCTOPUS,TRAMPOLINE,BUBBLE_RIDE];
  const seated=riding.some(ride=>ride.seated),sheepRiding=SHEEP[0].rideMode;
  updateSeesaw();
  updateOctopus();
  updateTrampoline();
  updateBubbleRide();
  updateShop();
  if(!SHOP.open && !SHOP.sheepOpen && !FISH_MINI.active){
    if(SPACE_HIT) harvest(P);
    if(SHEEP_ENTER_HIT) harvest(SHEEP[0]);
  }

  // X 键切换开/关车
  if(X_HIT && P.hasCar && !SEESAW.seated && !OCTOPUS.seated && !TRAMPOLINE.seated && !BUBBLE_RIDE.seated){
    P.carMode=!P.carMode;
    setBubble(P.carMode?'发动！呜呜呜！':'停车了~', 80);
  }

  let dx=0, dy=0;
  const pOx=P.x, pOy=P.y;
  const sp = P.carMode ? P.speed*3 : P.speed;
  if(!SEESAW.seated && !OCTOPUS.seated && !TRAMPOLINE.seated && !BUBBLE_RIDE.seated && !SHOP.open){
    if(KEYS['w']) { dy=-sp; P.dir=0; }
    if(KEYS['s']) { dy= sp; P.dir=2; }
    if(KEYS['a']) { dx=-sp; P.dir=3; }
    if(KEYS['d']) { dx= sp; P.dir=1; }
  }

  P.moving = dx!==0||dy!==0;
  if(dx && canMove(P.x+dx, P.y)) P.x+=dx;
  else if(dx && P.interactCd<=0 && blockedBySheep(P.x+dx,P.y)){
    setBubble('别挤咩~',70);
    const s=SHEEP[0]; s.bubble='咩？'; s.bubT=70;
    P.interactCd=120;
  }
  if(dy && canMove(P.x, P.y+dy)) P.y+=dy;
  else if(dy && P.interactCd<=0 && blockedBySheep(P.x,P.y+dy)){
    setBubble('贴贴！',70);
    const s=SHEEP[0]; s.bubble='咩咩'; s.bubT=70;
    P.interactCd=120;
  }
  P.x=Math.max(T, Math.min(P.x, (COLS-1)*T-P.w));
  P.y=Math.max(T, Math.min(P.y, (ROWS-1)*T-P.h));
  if(P.interactCd>0) P.interactCd--;
  const pAdv=dist(pOx,pOy,P.x,P.y);
  if(pAdv>0.05 && !SEESAW.seated && !OCTOPUS.seated && !TRAMPOLINE.seated && !BUBBLE_RIDE.seated){
    trackPoopStep(P, pAdv);
  }

  if(P.moving){ P.ft++; if(P.ft>10){P.ft=0;P.frame^=1;} }
  else { P.frame=0; }
  updateHeadEffect();
  updateSheepPlayer();
  if(seated&&!riding.some(ride=>ride.seated)) findLanding(P);
  if(sheepRiding&&!SHEEP[0].rideMode) findLanding(SHEEP[0]);
  // 玩家/羊推开动物（开车时推力更大）
  if(P.moving) pushCrittersByMover(P.x, P.y, P.w, P.h, P.carMode?18:4);
  const _s=SHEEP[0];
  if((_s.hasCar||Math.hypot(_s.dx,_s.dy)>0.1) && !_s.rideMode)
    pushCrittersByMover(_s.x, _s.y, 22, 18, _s.hasCar?14:3);

  if(tick%200===0 && Math.random()<0.45){
    const lines=weather.rain?['下雨啦！','听，雨声~']:weather.snow?['下雪啦！','好白呀']:BUBBLES;
    bubble=lines[Math.random()*lines.length|0];
    bubT=100;
  }
  if(bubT>0) bubT--;
  if(P.carMode) emitCarExhaust();
  if(saveFlash>0) saveFlash--;
  // 钓鱼小游戏更新（最先消费按键）
  updateFishMini();
  // 兔叽钓鱼触发
  if(P.fishRod && SPACE_HIT && !SHOP.open && !SEESAW.seated && !OCTOPUS.seated && !TRAMPOLINE.seated && !BUBBLE_RIDE.seated
     && isNearWater(P.x, P.y, P.w, P.h)){
    startFishing('rabbit');
    SPACE_HIT=false;
  }
  if(TAB_HIT) saveGame();
  SPACE_HIT=false;
  SHEEP_ENTER_HIT=false;
  X_HIT=false;
  Q_HIT=false;
  TAB_HIT=false;
}


(function initWorld(){
  const ents=[...CARROTS, ...GRASS_PATCHES, ...CRITTERS, ...SHEEP, P];
  for(const e of ents){
    let tries=0;
    while(tries<60 && (
      tileAt(e.x+10,e.y+16)===2 || tileAt(e.x+10,e.y+16)===4 ||
      tileAt(e.x+10,e.y+16)===7 || tileAt(e.x+10,e.y+16)===3)){
      const a=Math.random()*Math.PI*2, r=(tries/8+1)*T;
      e.x=Math.max(T,Math.min(e.x+Math.cos(a)*r, WORLD_W-2*T));
      e.y=Math.max(T,Math.min(e.y+Math.sin(a)*r, WORLD_H-2*T));
      tries++;
    }
  }

})();

initBirds();
if(_HASH_SAVE){
  applyLoadData(_HASH_SAVE);
  findLanding(P);
  findLanding(SHEEP[0]);
}
updateCamera(true);
updateWeather();

// 物理、道具冷却与昼夜周期均以每秒 60 步运行。
let previous=performance.now(),elapsed=0;
function loop(now){
  elapsed+=Math.min(100,now-previous);
  previous=now;
  if(!paused){
    while(elapsed>=1000/60){ update(); elapsed-=1000/60; }
    draw();
  }else elapsed=0;
  requestAnimationFrame(loop);
}
prepareFarm().then(()=>{
  if(bootFailed) return;
  draw();
  clearTimeout(retryTimer);
  window.removeEventListener('error',loadFailed,true);
  el('loading').hidden=true;
  previous=performance.now();
  requestAnimationFrame(loop);

  // Keep the 3D engine off the farm's startup path.
  const engine=document.createElement('script');
  engine.src='vendor/three.min.js';
  engine.onload=()=>{ if(RACE.active) mountCircuit(); };
  document.head.append(engine);
}).catch(error=>{
  loadFailed();
  console.error(error);
});
