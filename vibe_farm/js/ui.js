const el=id=>document.getElementById(id);
let paused=false, muted=false, audioContext;
function unlockSound(){
  if(!muted && window.AudioContext && !audioContext) audioContext=new AudioContext();
  if(!muted && audioContext?.state==='suspended') audioContext.resume();
}
function chime(...notes){
  const ac=audioContext;
  if(!ac||muted) return;
  notes.forEach((freq,i)=>{
    const tone=ac.createOscillator(),gain=ac.createGain(), t=ac.currentTime+i*.085;
    tone.frequency.value=freq; tone.type='triangle';
    gain.gain.setValueAtTime(.075,t);gain.gain.exponentialRampToValueAtTime(.001,t+.25);
    tone.connect(gain).connect(ac.destination);tone.start(t);tone.stop(t+.26);
  });
}
function icon(name){
  return paintSurface(24,24,()=>{
    switch(name){
      case 'sun':
        bevel(0,0,24,24,ink,4);bevel(1,1,22,22,'#69cfee',4);
        oval(11,10,7,7,'#fff4ae');oval(11,10,6,6,'#ffb724');oval(11,9,5,5,'#ffeb43');
        px(1,12,7,2,'#fff9da');px(16,8,7,2,'#fff9da');px(18,7,4,1,'#fff9da');
        for(let x=1;x<23;x++){
          const y=14+Math.floor(Math.sin(x*.3)*2);
          px(x,y,1,19-y,'#509642');px(x,Math.min(18,29-x),1,4,'#7cc637');
        }
        bevel(3,18,18,5,'#95be3f');px(4,18,14,1,'#d8e34c');break;
      case 'moon':
        bevel(0,0,24,24,ink,4);bevel(1,1,22,22,'#45537d',4);
        oval(11,12,7,8,'#ffda65');oval(14,9,6,7,'#45537d');shine(18,13);break;
      case 'Rain':case 'Storm':case 'Snow':case 'Cloudy':case 'Wind':{
        bevel(0,0,24,24,ink,4);bevel(1,1,22,22,name==='Storm'?'#484b7c':'#71b5db',4);
        const c=name==='Storm'?'#acb0d3':'#fffbf5';
        oval(7,10,4,3,c);oval(12,8,5,5,c);oval(17,10,4,3,c);
        px(5,12,15,2,'#d7dbeb');
        if(name==='Rain')for(let x=6;x<21;x+=6){px(x,15,2,3,'#efffff');px(x-1,18,1,2,'#efffff');}
        if(name==='Snow')for(let x=6;x<21;x+=6)shine(x,17,'#fff');
        if(name==='Storm'){px(11,11,4,5,'#ffce35');px(9,15,6,2,'#ffef6f');px(9,17,3,4,'#ffce35');}
        if(name==='Wind'){px(4,16,12,1,'white');px(10,19,9,1,'white');}
        break;
      }
      case 'carrot':
        for(let i=0;i<3;i++){oval(14+i*3,4+i*3,3,3,ink);oval(14+i*3,4+i*3,2,2,'#7aba35');}
        for(let i=0;i<15;i++){
          const a=3+i,b=20-i,r=Math.min(Math.ceil(i*.45)+1,17-i);
          px(a,b-r,2,r*2+1,ink);
        }
        for(let i=1;i<15;i++){
          const a=3+i,b=20-i,r=Math.min(Math.ceil(i*.45)-1,14-i);
          px(a,b-r,1,r*2+1,'#fa7622');px(a,b-r,1,2,'#ffbc38');
        }
        px(10,8,3,1,'#b84c26');px(9,14,3,1,'#b84c26');break;
      case 'egg':
        oval(12,13,8,9,ink);oval(12,9,6,7,ink);oval(12,13,7,8,'#e6a45d');oval(12,10,5,7,'#fff4cc');oval(11,13,6,6,'#fff4cc');px(8,9,2,5,'white');break;
      case 'honey':
        block(4,6,16,16,'#b85417');bevel(5,8,14,11,'#ffa60e');
        block(5,3,14,5,'#dc7430');px(6,4,11,1,'#ffda6e');px(5,8,14,3,'#ffd837');px(7,9,3,6,'#ffed71');px(15,9,2,4,'#ffd832');px(6,15,2,3,'#fffbc0');break;
      case 'fish':
        block(1,9,6,10,'#508bb9');oval(14,12,9,7,ink);oval(14,12,7,6,'#4898cc');oval(15,14,6,3,'#93e4e4');px(17,9,2,3,ink);px(9,6,5,2,'#70c8ed');px(8,11,4,3,'#346094');break;
      case 'flag':
        px(3,2,2,21,ink);block(4,3,18,14,ink);
        for(let i=0;i<4;i++)for(let j=0;j<3;j++)px(5+i*4,4+j*4,4,4,(i+j)%2?'#322634':'#fffbea');break;
      case 'sound':case 'mute':
        px(2,9,6,7,ink);
        for(let i=0;i<6;i++)px(6+i,9-i,1,7+i*2,ink);
        for(let i=-4;i<=4;i++){
          const d=Math.abs(i);
          if(name==='mute'){px(17+i,12+i,2,2,ink);px(17+i,12-i,2,2,ink);}
          else {px(16-Math.floor(d/3),12+i,2,2,ink);px(21-Math.floor(d/2),12+i*2,2,2,ink);}
        }
        break;
      case 'pause':for(let a of [5,14]) bevel(a,4,5,17,ink,1);break;
    }
  });
}
document.querySelectorAll('[data-icon]').forEach(node=>node.append(icon(node.dataset.icon)));
function setText(id,value){
  if(el(id).textContent!==String(value))el(id).textContent=value;
}
let clockIcon;
function syncUI(){
  const t=farmTime(),fmt=v=>String(v).padStart(2,'0');
  setText('day',weather.season+' · '+(1+Math.floor(tick/DAY_CYCLE)));
  setText('time',fmt(t.hour)+':'+fmt(t.minute));
  if(P.moving || tick%DAY_CYCLE>DAY_CYCLE*3/8+600) document.querySelector('footer').hidden=true;
  document.querySelector('.inventory').classList.toggle('up',(P.y-cam.y)*cam.zoom>VH-79||(SHEEP[0].y-cam.y)*cam.zoom>VH-79);
  el('farmUI').classList.toggle('shopping',SHOP.open||SHOP.sheepOpen||FISH_MINI.active);
  const sky=weather.type==='Clear'?(isNight()?'moon':'sun'):weather.type;
  if(clockIcon!==sky){
    clockIcon=sky;
    const node=document.querySelector('.clock i');
    node.replaceChildren(icon(sky));
    node.title=weather.type;
    node.setAttribute("aria-label",weather.type);
  }
  for(const key of ['carrots','eggs','honey','fish']) setText(key,P[key]+(key==='fish'?SHEEP[0].fish:0));
  el('raceBtn').disabled=SHOP.open||SHOP.sheepOpen||FISH_MINI.active;
}
function clearInput(){
  for(const key in KEYS) KEYS[key]=false;
  SPACE_HIT=SHEEP_ENTER_HIT=X_HIT=Q_HIT=TAB_HIT=false;
}
function togglePause(){
  clearInput();paused=!paused;
  el('shade').hidden=!paused;
  if(!paused) return;
  const race=RACE.active;
  el('backBtn').hidden=!race;
  el('saveBtn').hidden=el('loadBtn').hidden=race;
  setText('status','');
  const keys=race?
    [['','Bunny','Sheep'],['Accelerate','W','↑'],['Brake','S','↓'],['Steer','A / D','← / →'],['Boost','Space','Enter']]:
    [['','Bunny','Sheep'],['Move','WASD','Arrows'],['Interact','Space','Enter']];
  const guide=el('guide');
  guide.replaceChildren();
  const grid=document.createElement('div');
  grid.className='controls';
  for(const row of keys) for(const cell of row){
    const span=document.createElement('span');
    span.textContent=cell;
    grid.append(span);
  }
  guide.append(grid);
  function line(text){
    const p=document.createElement('p');
    p.textContent=text;
    guide.append(p);
  }
  if(race){
    line('Brake while steering to drift. Release to boost.');
  }else{
    for(const [i,p] of [P,SHEEP[0]].entries()){
      const gear=[p.hasFloatie&&'Float',p.fishRod&&'Rod',p.hasCar&&(i?'Car':'Car (X)'),p.fish&&'Fish × '+p.fish].filter(Boolean);
      if(gear.length)line((i?'Sheep':'Bunny')+' · '+gear.join(' · '));
    }
    if(POOPS.length)line('Droppings × '+POOPS.length);
  }
}
el('audioBtn').onclick=()=>{
  muted=!muted;el('audioBtn').querySelector('i').replaceChildren(icon(muted?'mute':'sound'));
  unlockSound();chime(620,830);
};
el('pauseBtn').onclick=el('resumeBtn').onclick=togglePause;
el('saveBtn').onclick=()=>{saveGame();setText('status','Saved');};
el('loadBtn').onclick=()=>loadSaveFile();
el('backBtn').onclick=()=>{endRace();togglePause();};
el('raceBtn').onclick=()=>{unlockSound();clearInput();startRace();};
window.addEventListener('blur',clearInput);
