// ── 像素画工具 ────────────────────────────────────────
function px(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(x,y,w,h); }

function drawRabbit(x,y,dir,frame){
  const hop=frame?2:0;
  sprite([2,1,0,1][dir],x+10,y+28-hop,25,40,dir===3);
}
function drawSheep(x,y,dir){
  const hop=Object.keys(KEYS).some(k=>k.startsWith('arrow')&&KEYS[k])?2*((tick>>3)%2):0;
  sprite(3,x+11,y+20-hop,32,29,!dir);
}
function drawBird(b){
  const ox=Math.floor(b.x), oy=Math.floor(b.y);
  if(ox<cam.x-20||ox>cam.x+cam.w+20||oy<cam.y-20||oy>cam.y+cam.h+20) return;
  const wing=b.wingF;
  // 翅膀（上下扇动）
  const wy=b.flying ? (wing<4?-3:-1) : 0;
  ctx.fillStyle=b.color;
  // 身体
  ctx.fillRect(ox+3,oy+3,8,5);
  // 头
  ctx.fillRect(ox+8,oy+1,5,5);
  // 嘴
  ctx.fillStyle='#f0a020';
  ctx.fillRect(b.flying?ox+13:ox+8,oy+3,3,2);
  // 翅膀
  if(b.flying){
    ctx.fillStyle=b.color;
    ctx.globalAlpha=0.8;
    ctx.fillRect(ox-2,oy+wy,6,4);
    ctx.fillRect(ox+10,oy+wy,6,4);
    ctx.globalAlpha=1;
  } else {
    // 折叠翅膀
    ctx.fillStyle=b.color; ctx.globalAlpha=0.7;
    ctx.fillRect(ox+2,oy+3,3,4);
    ctx.globalAlpha=1;
  }
  // 眼睛
  ctx.fillStyle='#fff';
  ctx.fillRect(ox+10,oy+2,2,2);
  ctx.fillStyle='#111';
  ctx.fillRect(ox+11,oy+2,1,1);
}

function drawBee(x,y,dir,tick){
  sprite(23,x+11,y+15+Math.sin(tick*.16)*2,17,14,!dir);
}

function drawCritter(c){
  if(c.type==='bee'){drawBee(c.x,c.y,c.dir,tick);return;}
  const swim=c.type==='dog'&&tileAt(c.x+10,c.y+16)===2;
  const id=c.type==='cat'?6:c.type==='chicken'?7:c.coat==='white'?5:4;
  const x=Math.round(c.x+11),y=Math.round(c.y+20);
  const hop=(tick>>4)%2;
  ctx.save();
  if(swim){ctx.beginPath();ctx.rect(x-19,y-32,38,29);ctx.clip();}
  if(c.coat==='black') ctx.filter='brightness(0.4)';
  sprite(id,x,y+(swim?6:0)-hop,id===7?21:26,id===7?21:24,!c.dir);
  ctx.restore();
  if(swim)px(x-11,y-4,22,2,'#c6faff');
}

function drawSeesaw(){
  const x=SEESAW.x, y=SEESAW.y;
  const tilt=SEESAW.active>0 ? Math.sin(tick*0.15)*9 : 0;
  ctx.save();
  ctx.translate(x+28,y+16);ctx.rotate(tilt*Math.PI/180);
  sprite(19,0,15,74,32);
  ctx.restore();
  if(!SEESAW.seated && dist(P.x+P.w/2,P.y+P.h,x+28,y+12)<34){
    drawBubble(x+28,y-2,'Space · Seesaw');
  }
}

function drawOctopus(){
  const x=OCTOPUS.x, y=OCTOPUS.y;
  const cx=x+42, cy=y+36;
  const spin=OCTOPUS.angle;
  sprite(16,cx,y+58,79,80);
  if(OCTOPUS.active>0) for(let i=0;i<4;i++){
    const a=spin+i*Math.PI/2;
    shine(Math.round(cx+Math.cos(a)*37),Math.round(cy+Math.sin(a)*19));
  }
  if(!OCTOPUS.seated && dist(P.x+P.w/2,P.y+P.h,cx,cy)<42 && OCTOPUS.cooldown<=0){
    drawBubble(cx,y+7,'Space · Spin');
  }
}

function drawTrampoline(){
  const x=TRAMPOLINE.x, y=TRAMPOLINE.y;
  const bounce=TRAMPOLINE.active>0 ? Math.sin(tick*0.32)*3 : 0;
  sprite(17,x+38,y+53+bounce,74,51);
  if(!TRAMPOLINE.seated && dist(P.x+P.w/2,P.y+P.h,x+38,y+34)<50 && TRAMPOLINE.cooldown<=0){
    drawBubble(x+38,y+15,'Space · Jump');
  }
}

function drawBubbleRide(){
  const x=BUBBLE_RIDE.x, y=BUBBLE_RIDE.y;
  sprite(18,x+44,y+47,56,55);
  const on=BUBBLE_RIDE.active>0 || (tick%90)<42;
  if(on){
    const colors=['rgba(210,245,255,0.58)','rgba(255,220,250,0.45)','rgba(255,246,166,0.42)'];
    for(let i=0;i<7;i++){
      const bx=x+8+i*9+Math.sin(tick*0.04+i)*4;
      const by=y+4+((tick*0.25+i*17)%34);
      ctx.strokeStyle=colors[i%colors.length];
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.arc(bx,by,3+(i%3),0,Math.PI*2);
      ctx.stroke();
    }
  }
  if(!BUBBLE_RIDE.seated && dist(P.x+P.w/2,P.y+P.h,x+37,y+29)<43 && BUBBLE_RIDE.cooldown<=0){
    drawBubble(x+37,y+5,'Space · Float');
  }
}

function drawPlayerBubbleShell(){
  if(!BUBBLE_RIDE.seated) return;
  const cx=P.x+P.w/2, cy=P.y+14;
  ctx.save();
  ctx.strokeStyle='rgba(210,245,255,0.78)';
  ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(cx,cy,22,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle='rgba(255,220,250,0.42)';
  ctx.beginPath(); ctx.arc(cx-4,cy-3,15,0,Math.PI*2); ctx.stroke();
  px(cx-10,cy-15,7,3,'rgba(255,255,255,0.52)');
  ctx.restore();
}

function drawSheepBubbleShell(){
  const s=SHEEP[0];
  if(s.rideMode!=='bubble' || !s.rideBubble) return;
  const cx=s.x+11, cy=s.y+10;
  ctx.save();
  ctx.strokeStyle='rgba(210,245,255,0.78)';
  ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(cx,cy,22,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle='rgba(255,220,250,0.42)';
  ctx.beginPath(); ctx.arc(cx-4,cy-3,15,0,Math.PI*2); ctx.stroke();
  px(cx-10,cy-15,7,3,'rgba(255,255,255,0.52)');
  ctx.restore();
}

function drawCampfire(){
  const x=CAMPFIRE.x, y=CAMPFIRE.y;
  sprite(20,x+14,y+22,35,32);
  for(let i=0;i<4;i++){
    const a=(tick+i*9)%36;
    px(Math.round(x+14+Math.sin(a*.16+i)*5),y+2-a,1,2,'#ffda71');
  }
}

function drawGrassPatchAt(x, y, eaten, tick){
  if(eaten)turf(Math.round(x)+9,Math.round(y)+14,true);
  else sprite(11,x+10,y+19,22,20);
}

function drawCarrot(c,tick){
  if(c.eaten)return;
  const bob=Math.round(Math.sin(tick*.06+c.x)*1.5);
  oval(Math.round(c.x)+10,Math.round(c.y)+22,6,2,'#6a3a2744');
  sprite(8,c.x+10,c.y+20+bob,16,19);
  if((tick+Math.floor(c.x))%70<13)shine(Math.round(c.x)+16,Math.round(c.y)+3);
}

function drawRabbitChew(rx, ry, dir, tick){
  if(P.chew<=0) return;
  const ox=Math.floor(rx), oy=Math.floor(ry);
  const blink=(tick>>3)%2;
  const mx = dir===3 ? ox+1 : dir===1 ? ox+18 : ox+10;
  const my = dir===0 ? oy+13 : oy+12;
  px(mx, my, 3,2, '#f08a24');
  if(blink) px(mx+(dir===3?-3:4), my+3, 2,2, '#ffd28a');
}

function drawFloat(f){
  const a=Math.max(0, f.life/70);
  ctx.globalAlpha=a;
  ctx.fillStyle=f.color;
  ctx.font='bold 11px Courier New';
  ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.strokeText(f.text,Math.floor(f.x),Math.floor(f.y));
  ctx.fillText(f.text, Math.floor(f.x), Math.floor(f.y));
  ctx.globalAlpha=1;
}

function drawPoop(p){
  const x=Math.floor(p.x), y=Math.floor(p.y);
  px(x+4,y+12,13,5,'#5b341c');
  px(x+6,y+8,9,6,'#744324');
  px(x+8,y+5,6,5,'#8a552e');
  px(x+11,y+4,3,2,'#a06a3c');
  px(x+4,y+17,14,2,'rgba(0,0,0,0.16)');
}

function drawEgg(e){
  const x=Math.floor(e.x), y=Math.floor(e.y);
  const bob=Math.sin(tick*0.05+e.x*0.02)|0;
  px(x+5,y+14,11,3,'rgba(0,0,0,0.14)');
  px(x+6,y+7+bob,10,10,'#f7f0d6');
  px(x+5,y+10+bob,12,7,'#eadfbf');
  px(x+8,y+8+bob,5,3,'#ffffff');
  px(x+7,y+15+bob,8,2,'#d8c8a0');
}


function drawHeart(x,y,c){
  const ox=Math.floor(x), oy=Math.floor(y);
  px(ox+1,oy,2,2,c);
  px(ox+5,oy,2,2,c);
  px(ox,oy+2,8,4,c);
  px(ox+1,oy+6,6,2,c);
  px(ox+3,oy+8,2,2,c);
}

function drawEffect(e){
  const a=Math.max(0, e.life/(e.type==='heart'?95:52));
  ctx.globalAlpha=a;
  if(e.type==='heart') drawHeart(e.x,e.y,e.color);
  else {
    px(e.x,e.y,3,3,e.color);
    px(e.x-e.vx*2,e.y-e.vy*2,2,2,'rgba(255,255,255,0.55)');
  }
  ctx.globalAlpha=1;
}

// ── 画石头 ─────────────────────────────────────────────
function drawStone(tx,ty){
  sprite(21,tx*T+12,ty*T+22,32,22);
}

function drawShopMenu(sheep){
  const p=sheep?SHEEP[0]:P, sel=sheep?SHOP.sheepCursor:SHOP.cursor;
  const x=Math.floor(VW/2)-178, y=Math.floor(VH/2)-175;
  const items=[
    ['Swim ring','Swim in ponds',10,10,drawMenuIconFloatie,p.hasFloatie],
    ['Fishing rod','Fish from shore',10,10,drawMenuIconFishRod,p.fishRod],
    ['Chicken','Lays eggs',20,10,(a,b)=>sprite(7,a+13,b+24,22,24)],
    ['Dog','50% night patrol',20,10,(a,b)=>sprite(4,a+13,b+24,26,24)],
    ['Bee','Makes honey',10,5,(a,b)=>sprite(23,a+13,b+24,25,22)],
    ['Car',sheep?'3× speed':'3× speed · X',40,20,drawMenuIconCar,p.hasCar],
    ['Sell fish','Stock '+p.fish,0,0,drawMenuIconSellFish],
    ['Sell honey','Stock '+P.honey,0,0,(a,b)=>sprite(15,a+13,b+24,24,24)]
  ];
  ctx.save();
  px(0,0,VW,VH,'#16102588');
  ctx.translate(x,y);
  block(0,0,356,350,'#ac5a24');block(3,3,350,344,'#f8a442');block(6,6,344,338,'#ffda91');
  function textAt(str,x,y,size=11,c='#662e19'){
    ctx.font='bold '+size+'px sans-serif';ctx.fillStyle=c;ctx.fillText(str,x,y);
  }
  textAt('Shop  ·  '+(sheep?'Sheep':'Bunny'),16,28,14);
  ctx.textAlign='right';
  textAt('Eggs '+P.eggs+'    Carrots '+P.carrots,338,27);
  ctx.textAlign='left';
  items.forEach(([title,sub,eggs,carrots,icon,owned],i)=>{
    const y=39+i*34;
    px(10,y,336,33,sel===i?'#fff3b3':i%2?'#efbb70':'#f5c97f');
    if(sel===i)px(10,y,5,33,'#cf4824');
    icon(19,y+4);
    textAt(title,51,y+21,12);textAt(sub,127,y+20,10,'#89502b');
    const cost=i===6?'1 fish → 5 eggs':i===7?'10 honey → 1 egg':eggs+' eggs + '+carrots+' carrots';
    const enough=i===6?p.fish>0:i===7?P.honey>=10:P.eggs>=eggs&&P.carrots>=carrots;
    ctx.textAlign='right';
    textAt(owned?'Owned':cost,338,y+21,10,owned||enough?'#326533':'#a3381f');
    ctx.textAlign='left';
  });
  ctx.textAlign='center';
  textAt((sheep?'↑ ↓  Select      Enter':'W S  Select      Space')+'  Confirm      Q  Exit',178,332);
  ctx.restore();
}

function drawFishMini(){
  const m=FISH_MINI;
  if(!m.active && m.resultT<=0) return;

  // 尺寸
  const BH=220, BW=52;      // 主水柱区
  const MX_OFF=BW+14;       // 捕获表 X 偏移
  const MW=18;               // 捕获表宽
  const PAD=36;              // 面板边距
  const panelW=BW+MW+MX_OFF+PAD*2-14;
  const panelH=BH+90;
  const px0=(VW-panelW)/2|0, py0=(VH-panelH)/2|0;
  const bx=px0+PAD, by=py0+54;

  // 整体背景面板
  ctx.fillStyle='rgba(4,12,30,0.82)'; ctx.fillRect(px0-4,py0-4,panelW+8,panelH+8);
  px(px0,py0,panelW,panelH,'#0d2240');
  px(px0+2,py0+2,panelW-4,panelH-4,'#132e52');
  px(px0+2,py0+2,panelW-4,3,'rgba(80,160,255,0.35)'); // 顶部高光

  // 标题
  const who=m.who==='rabbit'?'[ Space ]':'[ Enter ]';
  ctx.fillStyle='#7ad4ff'; ctx.font='bold 11px Courier New'; ctx.textAlign='center';
  ctx.fillText('Hold '+who+' to rise', px0+panelW/2, py0+22);
  ctx.fillStyle='rgba(80,160,255,0.2)';
  ctx.fillRect(px0+2,py0+28,panelW-4,1);
  ctx.textAlign='left';

  // 结果界面
  if(!m.active){
    const ok=m.result==='catch';
    ctx.save();
    const a=Math.min(1,m.resultT/30);
    ctx.globalAlpha=a;
    ctx.font='bold 22px Courier New'; ctx.textAlign='center';
    ctx.fillStyle=ok?'#40ff80':'#ff5050';
    ctx.fillText(ok?'Caught!':'Escaped!', px0+panelW/2, py0+panelH/2+8);
    if(ok){
      ctx.fillStyle='rgba(64,255,128,0.15)';
      ctx.fillRect(px0,py0,panelW,panelH);
    }
    ctx.restore();
    ctx.textAlign='left';
    return;
  }

  // ── 水柱区 ──────────────────────────────────────────
  // 深水渐变背景
  const grad=ctx.createLinearGradient(bx,by,bx,by+BH);
  grad.addColorStop(0,'#0e2d58');
  grad.addColorStop(1,'#071828');
  ctx.fillStyle=grad; ctx.fillRect(bx,by,BW,BH);

  // 水波纹
  for(let i=0;i<7;i++){
    const wy=by+14+i*28+(Math.sin(tick*0.03+i*0.8)*4|0);
    ctx.fillStyle=`rgba(80,160,240,${0.12+i%2*0.06})`;
    ctx.fillRect(bx+4,wy,BW-8,2);
  }

  // 气泡
  for(let i=0;i<4;i++){
    const bub_x=bx+8+(i*11+tick*0.15)%(BW-16);
    const bub_y=by+BH-8-((tick*0.4+i*55)%BH);
    ctx.fillStyle='rgba(180,230,255,0.25)';
    ctx.beginPath(); ctx.arc(bub_x,bub_y,2,0,Math.PI*2); ctx.fill();
  }

  // ── 绿色玩家条 ──────────────────────────────────────
  const pY=(by+m.barY*BH)|0, pH=Math.max(8,(m.barH*BH)|0);
  const inBar=m.fishY>=m.barY && m.fishY<=m.barY+m.barH;
  // 发光效果（在目标范围内时更亮）
  ctx.fillStyle=inBar?'rgba(60,230,80,0.80)':'rgba(60,200,60,0.55)';
  ctx.fillRect(bx,pY,BW,pH);
  // 顶边高光
  ctx.fillStyle=inBar?'#a0ffb0':'#60e070';
  ctx.fillRect(bx,pY,BW,3);
  // 底边阴影
  ctx.fillStyle='rgba(0,80,0,0.5)';
  ctx.fillRect(bx,pY+pH-2,BW,2);
  // 内部纹理横线
  ctx.fillStyle='rgba(255,255,255,0.08)';
  for(let y=pY+6;y<pY+pH-4;y+=5) ctx.fillRect(bx+3,y,BW-6,1);

  // ── 鱼图标 ──────────────────────────────────────────
  const fY=(by+m.fishY*BH)|0;
  const bob=(Math.sin(tick*0.14)*2)|0;
  const fishX=bx+BW/2;
  // 尾鳍
  ctx.fillStyle='#88ddff';
  ctx.beginPath();
  ctx.moveTo(fishX-14,fY+bob);
  ctx.lineTo(fishX-22,fY+bob-7);
  ctx.lineTo(fishX-22,fY+bob+7);
  ctx.closePath(); ctx.fill();
  // 身体
  ctx.fillStyle='#c0ecff';
  ctx.beginPath(); ctx.ellipse(fishX-4,fY+bob,13,7,0,0,Math.PI*2); ctx.fill();
  // 高光
  ctx.fillStyle='rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(fishX-6,fY+bob-3,5,3,0,0,Math.PI*2); ctx.fill();
  // 眼睛
  ctx.fillStyle='#0a0a1a';
  ctx.beginPath(); ctx.arc(fishX+5,fY+bob-1,3,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#ffffff';
  ctx.beginPath(); ctx.arc(fishX+6,fY+bob-2,1,0,Math.PI*2); ctx.fill();
  // 鱼鳞纹
  ctx.strokeStyle='rgba(100,200,240,0.4)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.arc(fishX-2,fY+bob,6,Math.PI*0.6,Math.PI*1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(fishX-8,fY+bob,5,Math.PI*0.5,Math.PI*1.4); ctx.stroke();

  // ── 水柱外框 ──────────────────────────────────────
  ctx.strokeStyle='#2a5888'; ctx.lineWidth=2;
  ctx.strokeRect(bx+1,by+1,BW-2,BH-2);

  // ── 捕获仪表 ────────────────────────────────────────
  const mx2=bx+MX_OFF;
  // 背景
  const mGrad=ctx.createLinearGradient(mx2,by,mx2,by+BH);
  mGrad.addColorStop(0,'#1a0808'); mGrad.addColorStop(1,'#0a0404');
  ctx.fillStyle=mGrad; ctx.fillRect(mx2,by,MW,BH);

  // 分段刻度
  for(let s=1;s<5;s++){
    ctx.fillStyle='rgba(255,255,255,0.12)';
    ctx.fillRect(mx2+2,by+(s/5*BH)|0,MW-4,1);
  }

  // 填充颜色（渐变：底红→中黄→顶绿）
  const fillH=(m.catchMeter*BH)|0;
  const fillY=(by+BH-fillH)|0;
  if(fillH>0){
    const mFill=ctx.createLinearGradient(mx2,fillY,mx2,fillY+fillH);
    mFill.addColorStop(0,'#60ff80');
    mFill.addColorStop(0.5,'#e8e040');
    mFill.addColorStop(1,'#ff4444');
    ctx.fillStyle=mFill; ctx.fillRect(mx2,fillY,MW,fillH);
    // 顶边高光
    ctx.fillStyle='rgba(255,255,255,0.5)'; ctx.fillRect(mx2,fillY,MW,2);
  }

  // 捕获表外框
  ctx.strokeStyle='#4a2828'; ctx.lineWidth=1.5;
  ctx.strokeRect(mx2+.5,by+.5,MW-1,BH-1);

  // 标签
  ctx.fillStyle='#80b8ff'; ctx.font='bold 8px Courier New'; ctx.textAlign='center';
  ctx.fillText('Catch', mx2+MW/2, by-8);
  // 百分比
  ctx.fillStyle='#ffe080'; ctx.font='bold 9px Courier New';
  ctx.fillText((m.catchMeter*100|0)+'%', mx2+MW/2, by+BH+14);
  ctx.textAlign='left';
}

function drawMenuIconFloatie(x, y){
  ctx.save(); ctx.lineWidth=5;
  for(let s=0;s<8;s++){
    const a1=(s/8)*Math.PI*2, a2=((s+1)/8)*Math.PI*2;
    ctx.strokeStyle=s%2===0?'#e84040':'#ffe060';
    ctx.beginPath(); ctx.arc(x+14,y+14,11,a1,a2); ctx.stroke();
  }
  ctx.restore();
}
function drawMenuIconCar(x, y){
  px(x+2,  y+12, 26,14, '#3a6ae8');
  px(x+2,  y+11, 26, 4, '#6a9aff');
  px(x+6,  y+14, 14, 8, '#c0e8f8');
  px(x+2,  y+9,  6,  2, '#ffe060');
  px(x+22, y+9,  6,  2, '#ffe060');
  px(x,    y+16, 5,  7, '#111'); px(x+1, y+17, 3,5, '#666');
  px(x+23, y+16, 5,  7, '#111'); px(x+24,y+17, 3,5, '#666');
}

function drawMenuIconFishRod(x, y){
  // 鱼竿杆
  ctx.save(); ctx.strokeStyle='#8a5a28'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x+4,y+28); ctx.lineTo(x+26,y+4); ctx.stroke();
  // 钓线
  ctx.strokeStyle='#aaaaaa'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x+26,y+4); ctx.lineTo(x+28,y+20); ctx.stroke();
  // 鱼钩
  ctx.strokeStyle='#888'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(x+28,y+21,3,0,Math.PI); ctx.stroke();
  // 装饰小鱼
  px(x+4, y+18, 12,6, '#60c8f0');
  px(x+4, y+19, 4, 4, '#40a8d0'); // 尾
  px(x+12,y+19, 2, 2, '#111');    // 眼
  ctx.restore();
}

function drawMenuIconSellFish(x, y){
  // 鱼
  px(x+2,  y+10, 18,10, '#60c8f0');
  px(x+2,  y+11, 5, 8,  '#40a8d0');
  px(x+14, y+12, 3, 3,  '#111');
  // 箭头 → 蛋
  ctx.fillStyle='#888'; ctx.font='bold 11px Courier New'; ctx.fillText('→',x+20,y+19);
  px(x+24, y+8, 8, 10, '#f7f0d6');
  px(x+23, y+11, 10, 7, '#eadfbf');
  px(x+26, y+9, 3,  3, '#ffffff');
}

function drawCar(rx, ry, dir){
  const ox=Math.floor(rx)-10, oy=Math.floor(ry)-4;
  const body='#3a6ae8', dark='#2248b0', shine='#6a9aff';
  const glass='#c0e8f8', wheel='#1a1a1a', rim='#888';
  const stripe='#ffe060';

  // 阴影
  ctx.fillStyle='rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(ox+20, oy+38, 24, 7, 0, 0, Math.PI*2); ctx.fill();

  if(dir===2||dir===0){ // 正面/背面
    // 车轮
    px(ox-1,  oy+12, 7, 10, wheel); px(ox,    oy+13, 5, 8,  rim);
    px(ox+35, oy+12, 7, 10, wheel); px(ox+36, oy+13, 5, 8,  rim);
    px(ox,    oy+26, 6, 8,  wheel); px(ox+1,  oy+27, 4, 6,  rim);
    px(ox+35, oy+26, 6, 8,  wheel); px(ox+36, oy+27, 4, 6,  rim);
    // 车身
    px(ox+3,  oy+10, 36, 24, dark);
    px(ox+4,  oy+9,  34, 24, body);
    px(ox+5,  oy+8,  32, 4, shine);
    // 赛车条纹
    px(ox+4,  oy+19, 34, 4, stripe);
    // 前/后挡风玻璃
    if(dir===2){
      px(ox+8,  oy+26, 26, 7, glass);
      px(ox+10, oy+27, 8,  3, '#fff');
      // 车头灯
      px(ox+6,  oy+31, 7,  3, '#ffe860');
      px(ox+29, oy+31, 7,  3, '#ffe860');
    } else {
      px(ox+8,  oy+10, 26, 8, glass);
      px(ox+10, oy+11, 8,  3, '#fff');
      // 尾灯
      px(ox+6,  oy+9,  7,  3, '#ff4444');
      px(ox+29, oy+9,  7,  3, '#ff4444');
    }
  } else { // 侧面 (dir 1=右, 3=左)
    const flip = dir===3;
    const bx = flip ? ox+6 : ox+2;
    // 车轮
    px(bx,     oy+20, 9, 12, wheel); px(bx+1,   oy+21, 7, 10, rim);
    px(bx+24,  oy+20, 9, 12, wheel); px(bx+25,  oy+21, 7, 10, rim);
    // 车身
    px(bx-1,   oy+8,  42, 22, dark);
    px(bx,     oy+7,  40, 22, body);
    px(bx+1,   oy+6,  38, 4,  shine);
    // 赛车条纹
    px(bx,     oy+17, 40, 4, stripe);
    // 侧窗
    const wx = flip ? bx+24 : bx+2;
    px(wx, oy+9,  14, 12, glass);
    px(wx+2, oy+10, 6, 4, '#fff');
    // 车头/尾灯
    if(!flip){
      px(bx+36, oy+8,  4, 8, '#ffe860'); // 车头（右）
      px(bx,    oy+8,  3, 6, '#ff4444'); // 尾灯（左）
    } else {
      px(bx,    oy+8,  4, 8, '#ffe860'); // 车头（左）
      px(bx+37, oy+8,  3, 6, '#ff4444'); // 尾灯（右）
    }
  }
}

// 画在兔子之后：盖住兔子腰部以下，让兔子"坐进"车里
function drawCarOverlay(rx, ry, dir){
  const ox=Math.floor(rx)-10, oy=Math.floor(ry)-4;
  const body='#3a6ae8', dark='#2248b0', shine='#6a9aff';
  const glass='#c0e8f8', stripe='#ffe060';

  if(dir===2||dir===0){
    // 覆盖 ry+20~ry+36（兔子腰/腿区域）
    px(ox+3, oy+24, 36, 12, dark);
    px(ox+4, oy+23, 34, 12, body);
    px(ox+4, oy+23, 34,  3, shine);
    px(ox+4, oy+26, 34,  3, stripe);
    // dir=2 挡风玻璃恰好在覆盖区内，重画
    if(dir===2){
      px(ox+8,  oy+26, 26, 7, glass);
      px(ox+10, oy+27,  8, 3, '#fff');
      px(ox+6,  oy+31,  7, 3, '#ffe860');
      px(ox+29, oy+31,  7, 3, '#ffe860');
    }
  } else {
    const flip=dir===3, bx=flip?ox+6:ox+2;
    // 侧面：覆盖 ry+22~ry+34
    px(bx-1, oy+26, 42, 10, dark);
    px(bx,   oy+25, 40, 10, body);
    px(bx+1, oy+25, 38,  3, shine);
    px(bx,   oy+27, 40,  3, stripe);
    // 重画车灯（可能被覆盖）
    if(!flip){ px(bx+36,oy+8,4,8,'#ffe860'); px(bx,oy+8,3,6,'#ff4444'); }
    else     { px(bx,oy+8,4,8,'#ffe860');    px(bx+37,oy+8,3,6,'#ff4444'); }
  }
}

function emitCarExhaust(){
  if(!P.moving) return;
  if(tick%4!==0) return;
  let ex=P.x+P.w/2, ey=P.y+P.h;
  if(P.dir===0){ ey=P.y+P.h+4; }
  else if(P.dir===2){ ey=P.y-6; }
  else if(P.dir===1){ ex=P.x-14; ey=P.y+18; }
  else { ex=P.x+P.w+14; ey=P.y+18; }
  const colors=['rgba(200,200,200,0.7)','rgba(180,180,220,0.5)','rgba(160,160,200,0.4)'];
  EFFECTS.push({
    type:'spark',
    x:ex+(Math.random()*6-3),
    y:ey+(Math.random()*4-2),
    vx:(Math.random()-0.5)*0.4,
    vy:-0.6-Math.random()*0.5,
    life:22+Math.random()*14|0,
    color:colors[Math.random()*colors.length|0],
  });
}

function drawRabbitFloatie(rx, ry){
  if(!P.hasFloatie) return;
  const onWater=tileAt(rx+10, ry+22)===2||tileAt(rx+14, ry+22)===2;
  if(!onWater) return;
  const cx=Math.floor(rx+P.w/2);
  const cy=Math.floor(ry+21);
  const bob=Math.sin(tick*0.15)|0;
  ctx.save();
  ctx.lineWidth=6;
  const sections=8;
  for(let i=0;i<sections;i++){
    const a1=(i/sections)*Math.PI*2, a2=((i+1)/sections)*Math.PI*2;
    ctx.strokeStyle=i%2===0?'#e84040':'#ffe060';
    ctx.beginPath(); ctx.arc(cx, cy+bob, 14, a1, a2); ctx.stroke();
  }
  // 水波涟漪
  ctx.strokeStyle='rgba(255,255,255,0.45)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(cx, cy+bob+3, 18, 5, 0, 0, Math.PI*2); ctx.stroke();
  // 高光
  ctx.strokeStyle='rgba(255,255,255,0.6)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(cx-4, cy+bob-7, 5, Math.PI*1.1, Math.PI*1.6); ctx.stroke();
  ctx.restore();
}

function drawBubble(bx, by, text){
  ctx.font="bold 10px sans-serif";
  const tw=Math.ceil(ctx.measureText(text).width)+12;
  const lx=bx-tw/2|0, ly=by-26;
  px(lx,ly,tw,17,'#ffffffee');
  // 边框
  ctx.strokeStyle='#7a5025'; ctx.lineWidth=1.5;
  ctx.strokeRect(lx+0.5,ly+0.5,tw-1,16);
  // 小箭头
  ctx.fillStyle='#ffffffee';
  ctx.beginPath(); ctx.moveTo(bx-4,ly+16); ctx.lineTo(bx+4,ly+16); ctx.lineTo(bx,ly+22); ctx.fill();
  ctx.strokeStyle='#7a5025'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(bx-4,ly+16); ctx.lineTo(bx,ly+22); ctx.lineTo(bx+4,ly+16);
  ctx.stroke();
  ctx.fillStyle='#3a2010';
  ctx.font="bold 10px sans-serif";
  ctx.fillText(text, lx+6, ly+12);
}

// ── HUD ──────────────────────────────────────────────


function farmTime(){
  const phase=(tick%DAY_CYCLE)/DAY_CYCLE;
  const minutes=Math.floor(phase*24*60);
  return {phase, hour:Math.floor(minutes/60), minute:minutes%60};
}

function nightAmount(){
  const {phase}=farmTime();
  return Math.min(1,Math.max(0,.42-Math.sin((phase-.25)*Math.PI*2)*1.6));
}
function drawDayNight(){
  const n=nightAmount();
  const warm=1-Math.abs(Math.sin((farmTime().phase-.25)*Math.PI*2));
  px(0,0,VW,VH,'rgba(255,133,51,'+warm**3*.23+')');
  px(0,0,VW,VH,'rgba(28,32,93,'+n*.59+')');
  if(n>0){
    for(const [a,b,r] of [[CAMPFIRE.x+14,CAMPFIRE.y+11,90],[264,257,64],[358,257,64],[568,255,79],[672,301,58],[456,267,53]]){
      const x=(a-Math.round(cam.x))*cam.zoom, y=(b-Math.round(cam.y))*cam.zoom;
      const g=ctx.createRadialGradient(x,y,4,x,y,r+Math.sin(tick*.1)*3);
      g.addColorStop(0,'rgba(255,218,97,'+.46*n+')');g.addColorStop(1,'rgba(255,143,32,0)');
      px(x-r-4,y-r-4,r*2+8,r*2+8,g);
    }
  }
  if(weather.rain||weather.snow||weather.season==='Summer')return;
  for(let i=0;i<66;i++){
    const x=(i*119+tick*.13)%WORLD_W-cam.x;
    const y=(i*77+tick*.07+Math.cos(tick*.025+i)*6)%WORLD_H-cam.y;
    ctx.globalAlpha=.5+Math.sin(tick*.05+i)*.48;
    px(x*cam.zoom|0,y*cam.zoom|0,2,2,'#fffbc1');
    if(n>.5) shine(x*cam.zoom|0,y*cam.zoom|0,'#fef77d');
  }
  ctx.globalAlpha=1;
}
function drawTag(p){
  const one=p===P, x=Math.round(p.x+11),y=Math.round(p.y-(one?48:32)-(weather.rain>=.15?15:0));
  const key=one?'Space':'Enter';
  const hint=nearbyCrop(p)?'Harvest':p.fishRod&&isNearWater(p.x,p.y,22,one?28:18)?'Fish':isAtShop(p)?'Shop':'';
  if(hint){drawBubble(x,y+18,key+' · '+hint);return;}
  if(one?bubT:p.bubT) {drawBubble(x,y+20,one?bubble:p.bubble);return;}
  // 一小枚像素三角标记，给角色周围留出空白。
  const v=y+13+Math.round(Math.sin(tick*.06));
  for(let i=0;i<6;i++)px(x-5+i,v+i,11-2*i,1,ink);
  for(let i=0;i<4;i++)px(x-3+i,v+1+i,7-2*i,1,one?'#ff8852':'#68d4ff');
}
function softShadow(cx, cy, rx, ry){
  ctx.fillStyle='rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.fill();
}

function drawVignette(){
  const g=ctx.createRadialGradient(VW/2,VH/2,VH*0.34,VW/2,VH/2,VH*0.8);
  g.addColorStop(0,'rgba(0,0,0,0)');
  g.addColorStop(1,'rgba(18,14,34,0.30)');
  ctx.fillStyle=g; ctx.fillRect(0,0,VW,VH);
}

function draw(){
  if(RACE.active){ drawRace(); return; }
  ctx.clearRect(0,0,VW,VH);
  ctx.save();
  ctx.scale(cam.zoom,cam.zoom);
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

  // 仅绘制相机可见范围内的格子
  const c0=Math.max(0,(cam.x/T|0)-1), c1=Math.min(COLS,((cam.x+cam.w)/T|0)+2);
  const r0=Math.max(0,(cam.y/T|0)-1), r1=Math.min(ROWS,((cam.y+cam.h)/T|0)+5);

  updateGround();
  ctx.drawImage(ground,0,0);
  for(let ty=r0;ty<Math.min(10,r1);ty++) for(let tx=c0;tx<c1;tx++){
    if(MAP[ty][tx]===4)drawTree(tx,ty);
  }
  drawBuildings();
  drawValleyMotion();
  crops.forEach(drawCrop);
  GRASS_PATCHES.forEach(g=>drawGrassPatchAt(g.x,g.y,g.eaten,tick));
  CARROTS.forEach(c=>drawCarrot(c,tick));
  POOPS.forEach(drawPoop);
  EGGS.forEach(drawEgg);
  drawCampfire();
  drawRainbow();
  drawFountain();
  drawSeesaw();
  drawOctopus();
  drawTrampoline();
  drawBubbleRide();

  drawRacePortal();

  // Y排序精灵列表
  const sprites=[];

  for(let ty=r0;ty<r1;ty++)
    for(let tx=c0;tx<c1;tx++)
      if(ty>=10 && MAP[ty][tx]===4)
        sprites.push({y:ty*T+20, draw:()=>drawTree(tx,ty)});

  for(const s of SHEEP)
    sprites.push({y:s.y+18, draw:()=>{
      softShadow(s.x+11, s.y+19, 11, 4);
      drawSheep(s.x,s.y,s.dir);
      drawUmbrella(s);
      drawSheepBubbleShell();
      // 羊的游泳圈
      if(s.hasFloatie && (tileAt(s.x+11,s.y+20)===2)){
        const cx=Math.floor(s.x+11), cy=Math.floor(s.y+20);
        const bob=Math.sin(tick*0.15)|0;
        ctx.save(); ctx.lineWidth=5;
        for(let i=0;i<8;i++){
          const a1=(i/8)*Math.PI*2, a2=((i+1)/8)*Math.PI*2;
          ctx.strokeStyle=i%2===0?'#e84040':'#ffe060';
          ctx.beginPath(); ctx.arc(cx,cy+bob,11,a1,a2); ctx.stroke();
        }
        ctx.restore();
      }
      // 娱乐设施提示
      if(!s.rideMode && !SHOP.sheepOpen){
        const sx=s.x+11, sy=s.y+10;
        if(!SEESAW.sheepSeated && SEESAW.cooldown<=0 && dist(sx,sy,SEESAW.x+28,SEESAW.y+12)<48)
          drawBubble(s.x+11,s.y-4,'Enter · Seesaw');
        else if(!TRAMPOLINE.sheepSeated && TRAMPOLINE.cooldown<=0 && dist(sx,sy,TRAMPOLINE.x+38,TRAMPOLINE.y+34)<56)
          drawBubble(s.x+11,s.y-4,'Enter · Jump');
        else if(!OCTOPUS.sheepSeated && OCTOPUS.cooldown<=0 && dist(sx,sy,OCTOPUS.x+42,OCTOPUS.y+36)<58)
          drawBubble(s.x+11,s.y-4,'Enter · Spin');
        else if(!BUBBLE_RIDE.sheepSeated && BUBBLE_RIDE.cooldown<=0 && dist(sx,sy,BUBBLE_RIDE.x+37,BUBBLE_RIDE.y+29)<56)
          drawBubble(s.x+11,s.y-4,'Enter · Float');
      }
    }});

  for(const b of BIRDS)
    sprites.push({y:b.y-8, draw:()=>drawBird(b)});

  for(const c of CRITTERS)if(!c.sheltered)
    sprites.push({y:c.y+(c.type==='bee'?12:18), draw:()=>{
      if(c.type!=='bee') softShadow(c.x+11, c.y+19, 10, 4);
      drawCritter(c);
      if(c.bubT>0) drawBubble(c.x+11, c.y+(c.type==='bee'?4:-6), c.bubble);
    }});

  sprites.push({
    y: P.y+P.h,
    draw:()=>{
      softShadow(P.x+P.w/2, P.y+P.h-1, P.carMode?22:10, P.carMode?8:4);
      if(P.carMode) drawCar(P.x, P.y, P.dir);
      drawRabbitFloatie(P.x, P.y);
      drawRabbit(P.x, P.y, P.dir, P.frame, true);
      drawRabbitChew(P.x, P.y, P.dir, tick);
      if(P.carMode) drawCarOverlay(P.x, P.y, P.dir);
      drawPlayerBubbleShell();
      drawUmbrella(P);

    }
  });

  sprites.sort((a,b)=>a.y-b.y);
  sprites.forEach(s=>s.draw());
  FLOATS.forEach(drawFloat);
  EFFECTS.forEach(drawEffect);

  ctx.restore();

  // 屏幕空间叠加层（不随相机滚动）
  drawDayNight();
  drawWeather();
  drawVignette();
  ctx.save();
  ctx.scale(cam.zoom,cam.zoom);
  ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
  drawRaceHint();
  drawTag(P);drawTag(SHEEP[0]);
  ctx.restore();
  if(SHOP.open||SHOP.sheepOpen)drawShopMenu(SHOP.sheepOpen);
  drawFishMini();
  syncUI();
  // 存档提示
  if(saveFlash>0){
    const a=Math.min(1, saveFlash/30);
    ctx.globalAlpha=a;
    px(VW/2-48, VH/2-14, 96, 22, 'rgba(20,14,34,0.75)');
    ctx.fillStyle='#ffe060'; ctx.font='bold 13px Courier New';
    ctx.textAlign='center'; ctx.fillText('Saved', VW/2, VH/2+3); ctx.textAlign='left';
    ctx.globalAlpha=1;
  }
}
