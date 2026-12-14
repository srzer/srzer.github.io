// 分屏共用一个 WebGL 上下文。无法创建上下文时保留原俯视赛道。
let circuit;
function mountCircuit(){
  const screen=el('track');
  try{
    if(!window.THREE)return;
    if(circuit)circuit.dispose();
    circuit=createCircuit(screen);
    if(circuit.lost())return;
    circuit.reset();
    screen.hidden=false;
  }catch(error){
    screen.hidden=true;
    console.warn('Using 2D mode',error);
  }
}

function createCircuit(screen){
  const renderer=new THREE.WebGLRenderer({canvas:screen,antialias:true,alpha:false});
  screen.onwebglcontextlost=()=>{screen.hidden=true;fitFarm();};
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.12,210);
  scene.background=new THREE.Color(0x78cef4);
  scene.fog=new THREE.FogExp2(0xbceafc,.009);
  scene.add(new THREE.HemisphereLight(0xfff9f2,0xc4c4fd,1.75));
  const sun=new THREE.DirectionalLight(0xffedcb,2.05);
  sun.position.set(-6,11,5);
  scene.add(sun);
  renderer.setScissorTest(true);

  const unit=12,half=TRACK_W/2/unit;
  const elevation=d=>3.8*Math.sin(d/41)+2.25*Math.cos(d/18);
  const slope=d=>(elevation(d+.1)-elevation(d-.1))*5;
  const center=d=>getTrackCurveAt(d*unit)/unit;
  const place=(obj,x,d,h=0)=>obj.position.set(center(d)+x,elevation(d)+h,-d);
  const red=0xef4934,white=0xfff9e1,navy=0x202a47,yellow=0xffce31;
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const cube=new THREE.BoxGeometry(), ball=new THREE.IcosahedronGeometry(1,0);
  const round=new THREE.SphereGeometry(1,14,10),tube=new THREE.CylinderGeometry(1,1,1,16);
  const cone=new THREE.ConeGeometry(1,1,9);
  // 把同一段风景的几何体合起来，让两台镜头复用顶点和材质。
  function model(build){
    const positions=[],normals=[],colors=[],indices=[];
    const matrix=new THREE.Matrix4(),nm=new THREE.Matrix3(),v=new THREE.Vector3();
    const color=new THREE.Color(),rotation=new THREE.Quaternion();
    function add(shape,c,x,y,z,w,h,l,rx=0,ry=0,rz=0){
      const start=positions.length/3;
      rotation.setFromEuler(new THREE.Euler(rx,ry,rz));
      matrix.compose(v.set(x,y,z),rotation,new THREE.Vector3(w,h,l));
      nm.getNormalMatrix(matrix);
      color.set(c);
      const {position,normal}=shape.attributes;
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(matrix);
        positions.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
        normals.push(v.x,v.y,v.z);
        colors.push(color.r,color.g,color.b);
      }
      const index=shape.index;
      if(index)for(const i of index.array)indices.push(i+start);
      else for(let i=0;i<position.count;i++)indices.push(i+start);
    }
    build(add);
    const geometry=new THREE.BufferGeometry();
    for(const [key,array] of [['position',positions],['normal',normals],['color',colors]])
      geometry.setAttribute(key,new THREE.Float32BufferAttribute(array,3));
    geometry.setIndex(indices);
    return new THREE.Mesh(geometry,material);
  }

  // 道路横截面包含草场、排水沟、红白路缘和护栏。
  function road(from,to){
    const pos=[],cols=[],idx=[];
    function strip(a,b,c1,c2,x1,x2,y1=0,y2=y1){
      const n=pos.length/3;
      for(const d of [a,b]) for(const [x,y,c] of [[x1,y1,c1],[x2,y2,c2]]){
        pos.push(center(d)+x,elevation(d)+y,-d);
        const rgb=new THREE.Color(c);
        cols.push(rgb.r,rgb.g,rgb.b);
      }
      idx.push(n,n+1,n+2,n+1,n+3,n+2);
    }
    for(let d=from;d<to;d++){
      const kerb=(d&2)?red:white;
      const asphalt=(d&4)?0x68667a:0x6a687c;
      for(const sign of [-1,1]){
        const edge=half*sign;
        strip(d,d+1,asphalt,0x534f69,0,edge);
        strip(d,d+1,white,white,edge-.36*sign,edge-.18*sign,.03);
        strip(d,d+1,kerb,kerb,edge,edge+.74*sign,.01,.15);
        strip(d,d+1,0x669834,0x9ada50,edge+.74*sign,sign*85,.13,2);
        strip(d,d+1,(d&4)?0x347fbb:white,(d&4)?0x347fbb:white,sign*10,sign*10,0,.84);
        strip(d,d+1,white,white,sign*10,sign*10.28,.84);
        if((d%7+7)%7<3)strip(d,d+1,0xc1bbba,0xc1bbba,sign*3.1,sign*3.22,.032);
      }
      if(d===22 || d===Math.floor(TRACK_LEN/unit)){
        for(let i=-9;i<9;i++)for(let j=0;j<2;j++){
          const col=(i+j)%2?white:navy;
          strip(d+j,d+j+1,col,col,i,i+1,.04);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    g.setIndex(idx);g.computeVertexNormals();
    return new THREE.Mesh(g,material);
  }
  const rand=randomStream(_INIT_SEED);
  const mills=[];
  function scenery(add,from){
    for(let d=from;d<from+48;d+=4){
      const cx=center(d),y=elevation(d),z=-d;
      for(const s of [-1,1]){
        const x=cx+s*(13+rand()*8);
        if(d%8===0){
          const h=3+rand()*4;
          add(cube,0x884533,x,y+1,z,.65,4,.65);
          add(ball,0x398848,x,y+h*.65,z,2.2,2.4,2.2);
          add(ball,d%24?0x73bd38:0xff9253,x,y+h,z,2.35,2.6,2.3);
          add(ball,0x5f9c3d,x,y+.2,z,3,.25,2);
          add(ball,0x91c942,cx+s*(11+rand()*2),y+.6,z,1.6,1.3,1.7);
        }
        if(d%16===0){
          add(cube,navy,cx+s*10.5,y+1.8,z,.14,4,.14);
          add(cube,s===1?red:yellow,cx+s*10.5,y+3.3,z-.85,.18,1.25,1.8);
          add(cube,white,cx+s*10.5,y+3.3,z-.5,.19,.4,1);
          add(ball,0x72b76c,cx+s*(42+rand()*25),y-5,z,20,17+rand()*27,23);
        }
        if(d%48===0){
          const xx=cx+s*26;
          add(cube,0xffce86,xx,y+2,z,9,7,8);
          add(cone,red,xx,y+7,z,7.8,5,7.8);
          for(const a of [-2,2])add(cube,0x547289,xx+a,y+3,z+4,1.5,2,.2);
          add(ball,white,xx+s*9,28+rand()*9,z,12,3,4);
          add(ball,white,xx+s*14,31+rand()*9,z,8,5,3);
        }
        const curve=getInstantCurve(d*unit);
        if(d%12===0&&s*curve<-.085){
          const q=cx+10*s;
          add(cube,navy,q,y+2,z,2,1.6,.25);
          for(const t of [-1,1])add(cube,yellow,q,y+2+t*.27,z+.15,1,.32,.1,0,0,t*s*.62);
        }
      }
    }
  }
  for(let d=-24;d<930;d+=48){
    scene.add(road(d,d+48),model(add=>scenery(add,d)));
  }
  for(const d of [42,242,532,745]){
    const s=d%4?1:-1;
    const tower=model(add=>{
      add(tube,0xffe5ae,0,4,0,3,11,3);
      add(cone,red,0,11,0,4,4,4);
      add(cube,navy,0,2,3,1.6,4,.2);
    });
    place(tower,s*18,d);scene.add(tower);
    const blades=model(add=>{
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        add(cube,0xfff1c2,Math.cos(a)*3.6,Math.sin(a)*3.6,0,7.2,.85,.15,0,0,a);
        add(cube,red,Math.cos(a)*6.6,Math.sin(a)*6.6,.1,1.1,1,.15,0,0,a);
      }
      add(round,red,0,0,.2,.8,.8,.6);
    });
    place(blades,s*18,d-3.4,9);scene.add(blades);mills.push(blades);
  }
  for(const d of [22,TRACK_LEN/unit]){
    const gate=model(add=>{
      for(const s of [-1,1]){
        add(cube,red,s*9,3.7,0,.9,8,1);
        for(let j=0;j<4;j++)add(cube,white,s*9,j+1,0,1,.5,1.03);
        add(round,yellow,s*9,9,0,.85,.85,.85);
      }
      add(cube,red,0,7.5,0,20,2.15,1);
      for(let i=-12;i<12;i++)for(let j=0;j<2;j++)add(cube,(i+j)%2?navy:white,(i+.5)*.8,7.1+j*.8,.51,.8,.8,.1);
      for(let i=-2;i<=2;i++)add(tube,yellow,i*1.05,6.05,0,.4,.55,.4,Math.PI/2);
    });
    place(gate,0,d);scene.add(gate);
  }
  for(let d=368;d<446;d+=4){
    const arch=model(add=>{
      for(const s of [-1,1]){
        add(cube,0x8b4934,s*10,4,0,.6,9,.8);
        add(cube,0xc77338,s*8,7,0,6,.55,.55,0,0,s*-.65);
        add(cube,yellow,s*9,5,0,.6,.6,1);
      }
      add(cube,0xa85733,0,8.8,0,22,.8,1);
    });
    place(arch,0,d);scene.add(arch);
  }
  for(const pad of RACE.pads){
    const boost=model(add=>{
      add(cube,0x10bbda,0,0,0,3.8,.045,4.4);
      for(const s of [-1,1])for(const z of [-1.45,0,1.45])add(cube,white,s*.81,.04,z,1.96,.04,.4,0,-s*.49);
    });
    place(boost,pad.x/unit,pad.y/unit,.12);
    boost.rotation.x=Math.atan(slope(pad.y/unit));
    scene.add(boost);
  }

  function kart(bunny){
    const body=bunny?0xe83235:0x1678ee,trim=bunny?yellow:0x66f6fd;
    const kart=new THREE.Group();
    const chassis=model(add=>{
      add(cube,navy,0,.32,0,1.9,.32,2.95);
      add(cube,body,0,.57,-.1,1.82,.49,2.82);
      add(cube,body,0,.7,-1.08,1.66,.37,.95,.18);
      add(cube,trim,0,.94,-1.08,.45,.05,.9,.18);
      add(cube,navy,0,.68,1.25,1.45,.48,.22);
      add(cube,trim,0,.42,1.47,2.2,.15,.18);
      add(cube,navy,0,.25,1.5,2.28,.14,.28);
      for(let j=-2;j<=2;j++)add(cube,0x535470,j*.13,.68,1.39,.05,.35,.12);
      for(const s of [-1,1]){
        add(cube,trim,s*.93,.47,0,.25,.22,1.25);
        add(cube,body,s*1.04,.69,0,.22,.23,1.22);
        add(cube,0xff260c,s*.57,.78,1.38,.4,.2,.12);
        add(cube,0xffae59,s*.57,.82,1.45,.28,.08,.04);
        add(cube,navy,s*.68,1.05,1.1,.12,.65,.18);
        add(cube,body,s*1.13,1.43,1.25,.1,.45,.56);
        add(tube,0x9685a4,s*.47,.48,1.62,.17,.49,.17,Math.PI/2);
        add(tube,navy,s*.47,.48,1.88,.13,.07,.13,Math.PI/2);
        for(const z of [-.99,1]){
          add(tube,0x1d1c2b,s*1.06,.46,z,.454,.54,.454,0,0,Math.PI/2);
          add(tube,0x9fa5b3,s*1.34,.46,z,.31,.05,.31,0,0,Math.PI/2);
          add(tube,trim,s*1.38,.46,z,.19,.06,.19,0,0,Math.PI/2);
        }
      }
      add(cube,body,0,1.38,1.25,2.22,.17,.54,-.08);
      add(cube,trim,0,1.46,1.37,2.22,.08,.13);
      for(let j=-3;j<=3;j++)add(cube,j%2?white:navy,j*.14,1.38,1.53,.14,.13,.04);
      add(round,body,0,1.14,0,.52,.57,.53);
      add(tube,trim,0,1.51,0,.56,.19,.56);
      add(round,bunny?white:0xffc287,0,2,0,.69,.62,.65);
      for(const s of [-1,1]){
        add(round,navy,s*.26,2,-.6,.075,.13,.075);
        add(round,white,s*.46,1.17,-.46,.2,.19,.34);
        if(bunny){
          add(round,white,s*.32,2.9,.08,.21,.74,.2,.15,0,-s*.18);
          add(round,0xff8d91,s*.33,2.91,.187,.124,.56,.12,.15,0,-s*.18);
        }else{
          for(let i=0;i<6;i++){
            const a=i*Math.PI/3;
            add(round,white,s*.32,2.21+Math.sin(a)*.32,.17+Math.cos(a)*.35,.39,.39,.34);
          }
          add(round,0xb26932,s*.72,2.06,.02,.31,.29,.32);
          add(round,0xfeb660,s*.76,2.09,.17,.23,.18,.2);
        }
      }
      if(bunny)add(tube,body,0,2.23,0,.665,.16,.665);
    });
    const flames=model(add=>{
      for(const s of [-1,1]){
        add(cone,0x47d9ff,s*.47,.48,.68,.2,1.45,.2,Math.PI/2);
        add(cone,white,s*.47,.48,.41,.23,.9,.23,Math.PI/2);
      }
    });
    flames.position.z=1.86;
    const shadow=model(add=>add(round,0x363447,0,.044,.08,1.5,.035,1.8));
    kart.add(chassis,shadow,flames);scene.add(kart);
    return r=>{
      place(kart,r.x/unit,r.y/unit);
      kart.rotation.x=Math.atan(slope(r.y/unit));
      kart.rotation.y=-Math.atan(roadSlope(r.y))*.6-r.steerX*(r.drift ? .23 : .092);
      chassis.rotation.z=r.steerX*.026;
      chassis.position.y=Math.sin(RACE.frame*.21)*.016;
      if(r.stunT)chassis.position.y+=Math.abs(Math.sin(r.stunT*.21))*.22;
      flames.visible=!!r.boost;flames.scale.z=1.2+Math.sin(RACE.frame*.66)*.28;
    };
  }
  const racers=[kart(true),kart(false)];
  const props={};
  for(const name of ['cone','stone','bale','dog','bee','cat','chicken']){
    props[name]=model(add=>{
      add(ball,0x484358,0,.03,0,1,.03,.85);
      if(name==='cone'){
        add(cube,red,0,.1,0,1.35,.2,1.35);
        add(cone,0xff4819,0,.94,0,.66,1.8,.66);
        add(tube,white,0,.9,0,.41,.32,.41);
      }else if(name==='stone')add(ball,0x918b97,0,.51,0,1.03,.85,.9);
      else if(name==='bale'){
        add(cube,0xf4a329,0,.6,0,1.95,1.28,1.45);
        for(const x of [-.55,.55])add(cube,0x984524,x,.61,0,.11,1.32,1.51);
      }else{
        const coat={dog:0xae552c,bee:yellow,cat:0x73708b,chicken:white}[name];
        const h=name==='bee'?1.3:.55;
        add(round,coat,0,h,0,.74,.44,.44);
        add(round,coat,.5,h+.41,0,.44,.44,.43);
        for(const s of [-1,1]){
          add(round,navy,.72,h+.42,s*.32,.08,.08,.08);
          if(name==='cat'||name==='dog')add(cone,coat,.41,h+.83,s*.24,.22,.42,.2);
          if(name==='bee')add(round,white,0,h+.35,s*.2,.22,.41,.1,0,0,s*.55);
          else add(cube,0x7a3e28,s*.37,.22,0,.2,.44,.42);
        }
        if(name==='chicken'){add(ball,red,.5,1.41,0,.19,.21,.15);add(ball,yellow,.96,.87,0,.19,.14,.13);}
      }
    });
  }
  const obstacles=new THREE.Group(),animals=new THREE.Group();
  scene.add(obstacles,animals);
  const reset=()=>{
    obstacles.clear();animals.clear();
    for(const obs of RACE.obstacles){
      const mesh=props[obs.type].clone();
      place(mesh,obs.x/unit,obs.y/unit);
      obstacles.add(mesh);
    }
  };
  const sparkGeo=new THREE.BufferGeometry();
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*256),3));
  const sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({color:0xffdf46,size:.18}));
  sparks.frustumCulled=false;
  scene.add(sparks);
  function render(){
    const scale=Math.min(devicePixelRatio,1.4,1800/innerWidth);
    const w=2*Math.floor(innerWidth*scale/2),h=Math.floor(innerHeight*scale);
    if(screen.width!==w||screen.height!==h) renderer.setSize(w,h,false);
    for(const m of mills)m.rotation.z=RACE.frame*.016;
    racers[0](RACE.r);racers[1](RACE.s);
    RACE.obstacles.forEach((o,i)=>obstacles.children[i].visible=!o.hit);
    for(const obj of [...animals.children])if(!RACE.crossers.includes(obj.userData.animal))animals.remove(obj);
    for(const a of RACE.crossers){
      if(!a.mesh){
        a.mesh=props[a.type].clone();a.mesh.userData.animal=a;
        a.mesh.rotation.y=a.dx<0?Math.PI:0;
        animals.add(a.mesh);
      }
      place(a.mesh,a.x/unit,a.y/unit,Math.abs(Math.sin(RACE.frame*.2))*.23);
      a.mesh.visible=!a.hit;
    }
    const attr=sparkGeo.attributes.position;
    const count=Math.min(RACE.sparks.length,attr.count);
    for(let i=0;i<count;i++){
      const p=RACE.sparks[i],d=p.y/unit;
      attr.setXYZ(i,center(d)+p.x/unit,elevation(d)+.6+Math.sin(p.life/44*Math.PI)*1.8,-d);
    }
    attr.needsUpdate=true;sparkGeo.setDrawRange(0,count);
    for(const [i,r] of [RACE.r,RACE.s].entries()){
      const d=r.y/unit,shake=RACE.shake*.008;
      const heading=Math.atan((center(d+9)-center(d-2))/11);
      const back=9.2+(r.boost ? .55 : 0),dx=Math.sin(heading),dz=Math.cos(heading);
      camera.position.set(center(d)+r.x/unit-back*dx+(rand()-.5)*shake,elevation(d)+5.1-slope(d)*back*dz,-d+back*dz);
      camera.lookAt(center(d)+r.x/unit+dx*7,elevation(d)+1.5+slope(d)*7*dz,-d-7*dz);
      camera.aspect=w/2/h;camera.fov=63+(r.boost?4:0);camera.updateProjectionMatrix();
      renderer.setViewport(i*w/2,0,w/2,h);renderer.setScissor(i*w/2,0,w/2,h);
      renderer.render(scene,camera);
    }
  }
  function dispose(){
    scene.traverse(obj=>obj.geometry?.dispose());
    material.dispose();
    sparks.material.dispose();
    renderer.dispose();
  }
  return {render,reset,dispose,lost:()=>renderer.getContext().isContextLost()};
}

function drawCircuit(){
  circuit.render();
  if(canvas.width!==VW*2){
    canvas.width=VW*2;canvas.height=VH*2;
  }
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,VW,VH);
  ctx.save();
  const half=VW/2;
  px(half-1,0,2,VH,'#fff3d4');
  const small=half<280;
  function label(text,x,y,size,color='#fff',align='left'){
    ctx.font='italic 900 '+size+'px sans-serif';ctx.textAlign=align;
    ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#22223c';ctx.strokeText(text,x,y);
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  for(const [i,r] of [RACE.r,RACE.s].entries()){
    const x=half*i,other=i?RACE.r:RACE.s;
    const c=i?'#61e2ff':'#ff7154';
    const rank=r.y===other.y?'':r.y<other.y?'2nd':'1st';
    label(rank,x+12,small?55:33,23,'#ffdb56');
    label(i?'P2  Sheep':'P1  Bunny',x+12,small?72:rank?51:24,12,c);
    label(Math.round(r.speed*18),x+15,VH-31,31);
    label('km/h',x+57,VH-31,10);
    const ready=1-r.boostCd/320;
    label(r.stunT?'Crash!':r.drift?'Drift '+Math.floor(100*r.drift/60)+'%':r.boost?'BOOST!':ready>=1?(i?'Enter':'Space')+' · Boost':'Charging',x+half-15,VH-39,13,r.boost||r.drift?'#ffef70':c,'right');
    px(x+half-100,VH-32,86,7,'#212238');
    px(x+half-99,VH-31,84*(r.boost?r.boost/100:ready),5,r.boost?'#fff479':c);
    px(x+13,VH-14,half-26,4,'#212238');
    px(x+13,VH-14,(half-26)*Math.min(1,r.y/TRACK_LEN),4,c);
    const bend=getInstantCurve(r.y+210);
    if(Math.abs(bend)>.106)label(bend>0?'›››':'‹‹‹',x+half/2,64,25,'#ffe360','center');
    if(RACE.state==='countdown'){
      label(Math.ceil(RACE.cdT/60),x+half/2,VH*.3,45,'#ffed73','center');
      label(i?'↑ Gas   ← → Steer   ↓ Brake':'W Gas   A D Steer   S Brake',x+half/2,VH-88,11,'white','center');
      label('Brake + steer to drift',x+half/2,VH-70,10,'#ffe778','center');
    }
  }
  const time=(RACE.time/60).toFixed(2)+' s';
  label(time,half-9,21,13,'white','right');
  if(RACE.state==='finished'){
    px(0,VH*.35,VW,VH*.29,'#191029ca');
    label((RACE.winner===1?'Bunny':'Sheep')+' wins!',half,VH*.5,31,'#ffdf6b','center');
    label('Returning to farm…',half,VH*.5+31,14,'white','center');
  }
  ctx.restore();
}
