// Local metre frame, matching Kestrel's landing gear and the habitat.
// Retain the same crew, orders and animation state across camera changes.
function makePeople(env){
 const {low,scene,camera,id,renderer}=env,actors=new Map(),pi=Math.PI,V=THREE.Vector3;
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
 const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*sat(k);
 const colors=[0xf47c34,0x36bfc7,0xd2a357];
 const team=new Map(),speech=new Map();
 let previous,lastTime,cycle=0,facing,anchor=env.pad;
 let crew=[],elapsed=0,passenger=0;
 function hide(){
  for(const {root} of actors.values())root.visible=false;
  team.clear()
 }
 function speak(n,seconds=3){
  if(seconds>0)speech.set(n,seconds);else speech.delete(n)
 }
 function actor(n,suit,layer,x,y,z,yaw,pose){
  const key=suit?n:-n;
  if(!actors.has(key)){
   const create=suit?makeAstronaut:makeCrewmate;
   const person=create({low,number:n,accent:colors[n-1]});
   person.height=person.root.scale.y;
   actors.set(key,person);
  }
  const a=actors.get(key),root=a.root;
  if(root.parent!==layer)layer.add(root);
  root.visible=true;root.position.set(x,y,z);root.rotation.y=yaw;
  root.scale.y=a.height*(1-.12*(pose.duck||0));
  const speaking=speech.get(n)||0;
  if(speaking)speech.set(n,Math.max(0,speaking-Math.min(.12,Math.abs(pose.t-(a.last??pose.t)))));
  a.last=pose.t;
  a.pose({...pose,talking:speaking>0});
  return root.position
 }
 function cabin(bridge,eye,t,briefing){
  const x=eye.aspect<.9?-.32:-.65,z=.04;
  if(Math.hypot(eye.position.x-x,eye.position.z-z)<.58)return;
  actor(1,false,bridge,x,0,z,Math.atan2(eye.position.x-x,eye.position.z-z),{t,gesture:briefing?'wave':'idle',look:.055*Math.sin(t),attentive:true});
 }
 function passengers(bridge,t){
  for(const side of [-1,1]){
   const glance=Math.max(0,Math.cos(t*.81+side*1.89))**3;
   actor(side<0?1:2,false,bridge,1.33*side,0,-1.67,pi,{
    t,seated:true,look:side*(.14+.62*glance)
   });
  }
 }
 // One shared local probe. Capture a single face at a time, omit the
 // reflective suits, and reuse shadows. Mobile uses the local sky and Sun.
 let probe,face=0,lastCapture=-Infinity,lastStorm;
 function reflect(t,origin,storm=false){
  if(!origin||!renderer||!env.lights)return;
  const {sun,hemi}=env.lights;
  if(!low){
   if(!probe)probe=new THREE.CubeCamera(.18,30000,new THREE.WebGLCubeRenderTarget(96));
   if(!face&&(t<lastCapture||lastStorm!==storm||Math.abs(t-lastCapture)>2.8&&origin.distanceTo(probe.position)>4)){
    probe.position.copy(origin);probe.position.y+=1.57;probe.updateMatrixWorld(true);
    face=6;lastCapture=t;lastStorm=storm;
   }
   if(face){
    const original=renderer.getRenderTarget(),clear=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate;
    const visible=[];
    for(const {root} of actors.values())if(root.visible){root.visible=false;visible.push(root)}
    try{
     renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;
     renderer.setRenderTarget(probe.renderTarget,face-1);
     renderer.render(scene,probe.children[face-1]);face--;
    }finally{
     renderer.setRenderTarget(original);renderer.shadowMap.autoUpdate=shadows;renderer.autoClear=clear;
     for(const root of visible)root.visible=true;
    }
   }
  }
  for(const a of actors.values()){
   if(!a.visor||!a.root.visible)continue;
   const u=a.visor;
   u.lightDir.value.copy(sun.position).sub(sun.target.position).normalize();
   u.glint.value=sat(sun.intensity);
   u.air.value.copy(hemi.color).multiplyScalar((id==='mars'||id==='titan')?.32:.003);
   if(probe&&!face){u.panorama.value=probe.renderTarget.texture;u.captured.value=true}
  }
 }
 // The two specialists split off at the foot of the ramp. The player
 // walks further straight ahead, then turns back toward the spacecraft.
 function exit(layer,origin,clock,t,height,showPlayer=true){
  let lead;
  for(let n=1;n<=(showPlayer&&id!=='earth'?3:2);n++){
   const elapsed=clock-1.85-(n-1)*2.1;
   if(elapsed<0)continue;
   const player=n===3,side=player?0:n===1?1:-1,length=player?9.79:6.7;
   const d=Math.min(length,elapsed*1.04),r=sat(d/4.24),a=sat((d-4.24)/(length-4.24));
   const x=origin.x+side*1.52*a,z=origin.z+2.19+3.81*r+(player?5.55:1.94)*a;
   const y=THREE.MathUtils.lerp(origin.y+2.04-1.88*r,height(x,z),smooth((d-4.24)/.82));
   const yaw=player?pi*smooth((elapsed-8.83)/.88):side*.666*smooth(a*3)*(1-smooth((a-.68)*3))+.24*smooth((a-.73)*4);
   if(id==='earth'&&Math.hypot(camera.position.x-x,camera.position.z-z)<.5)continue;
   const feet=actor(n,id!=='earth',layer,x,y,z,yaw,{t,cycle:d/1.14,walk:1-smooth((d-length+.32)/.32),
    slope:-.458*(1-smooth((r-.92)/.08)),duck:1-smooth(d/.94),gesture:d===length&&n===1?'wave':'idle'});
   if(n===1)lead=feet;
  }
  if(id!=='earth')reflect(t,lead);
  return lead
 }
 // Use a capsule for picking. Skinned limbs move on the GPU.
 function pick(point){
  const cast=new THREE.Raycaster();
  cast.setFromCamera(point,camera);
  let closest=14,selected;
  for(const [n,feet] of team){
   const distance=camera.position.distanceTo(feet);
   if(distance>closest)continue;
   const ankle=feet.clone(),head=feet.clone();
   ankle.y+=.24;head.y+=1.54;
   if(cast.ray.distanceSqToSegment(ankle,head)<.34**2){closest=distance;selected=n}
  }
  return selected
 }
 function arrive(pad){
  anchor=pad.clone();previous=lastTime=facing=undefined;
  cycle=elapsed=passenger=0;
  crew=[1,2].map(n=>({n,x:anchor.x+(n===1?1:-1)*1.52,z:anchor.z+7.94,angle:.24,
   cycle:6.7/1.14,speed:0,order:'work',route:0,path:[],retry:0}));
 }
 const spawn=()=>[anchor.x,anchor.z+11.55,0,.035];
 function order(n,action){
  const a=crew[n-1];
  if(!a)return false;
  if(!action)return a.order;
  if(!['work','stay','follow'].includes(action))return false;
  a.order=action;a.route=2;a.path=[];a.retry=0;
  return true
 }
 // Route around the ship, airlocks and deployed equipment using the same
 // obstruction test as the player. Straight runs need no grid search.
 function detour(a,gx,gz,free){
  const step=.82,start={x:a.x,z:a.z,i:0,j:0,cost:0,score:0},open=[start],seen=new Set([0]);
  let best=start,near=Math.hypot(gx-a.x,gz-a.z);
  for(let trial=0;trial<450&&open.length;trial++){
   const q=open.pop(),d=Math.hypot(gx-q.x,gz-q.z);
   if(d<near){best=q;near=d}
   if(d<step)break;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const key=(q.i+i)*4096+q.j+j;
    if(seen.has(key))continue;
    const x=q.x+i*step,z=q.z+j*step;
    if(!free(x,z)||!free((x+q.x)/2,(z+q.z)/2))continue;
    seen.add(key);
    const cost=q.cost+step*(i*j?Math.SQRT2:1),score=cost+1.13*Math.hypot(x-gx,z-gz);
    let k=open.length;
    while(k&&open[k-1].score<score)k--;
    open.splice(k,0,{x,z,i:q.i+i,j:q.j+j,cost,score,parent:q});
   }
  }
  const path=[];
  for(let q=best;q.parent;q=q.parent)path.push(q);
  return path
 }
 function field({t,pos,yaw,pitch,lift,orb,base,blocked,mode,driving,follow,gravity=1.62,rover=base.rover,storm=false}){
  hide();
  const indoor=base.inside(pos.x,pos.z),dt=Math.min(.15,Math.max(0,t-(lastTime??t)));
  const dx=previous?pos.x-previous.x:0,dz=previous?pos.z-previous.z:0,step=Math.hypot(dx,dz);
  lastTime=t;(previous??=new V()).copy(pos);
  if(mode)return;
  function teammate(n,x,z,angle,pose){
   if(Math.hypot(pos.x-x,pos.z-z)<.58||Math.hypot(camera.position.x-x,camera.position.z-z)<.55)return;
   const feet=actor(n,!indoor,scene,x,orb||indoor?0:ground(x,z),z,angle,
    {t,look:.085*Math.sin(t*.76+n),...pose});
   team.set(n,feet);
  }
  if(indoor){
   const narrow=camera.aspect<.9;
   function attendant(n,x,z,angle){
    const d=Math.hypot(pos.x-x,pos.z-z),interest=d<(n===1?6:2.5);
    const head=turn(0,Math.atan2(pos.x-x,pos.z-z)-angle,1);
    const talk=(speech.get(n)||0)>0;
    const greet=n===1&&interest&&t%17<3.4;
    if(n===1&&interest)angle+=head*.78;
    teammate(n,x,z,angle,{gesture:greet?'wave':n===1||talk?'idle':'work',
     look:interest?THREE.MathUtils.clamp(head*(n===1?.22:1),-.7,.7):.12*Math.sin(t+n),attentive:interest});
   }
   if(orb){
    attendant(1,narrow?-.66:-1.16,1.93,0);
    attendant(2,narrow?.77:1.22,2.06,2.15);
   }else{
    attendant(1,narrow?.78:1.24,-5.1,0);
    attendant(2,-7.65,-4.64,-1.85);
    if(id==='moon')attendant(3,-10.7,-13.4,-2.45);
    else attendant(3,8.24,-5.46,2.74);
   }
   return
  }
  if(orb)return;
  if(!crew.length)arrive(env.pad);
  elapsed+=dt;
  // Gravity scales the characteristic time of a pendulum-like leg. Cap
  // the stride for suit clearance and use a longer airborne phase on ice.
  const light=1-sat(Math.sqrt(gravity/9.81)),stride=1.14+.47*light;
  const ground=(x,z)=>{
   const r=Math.hypot(x-env.pad.x,z-env.pad.z);
   return r<5.73?.154:r<6.7?.097:env.height(x,z)
  };
  const slope=(x,z,angle)=>{
   const u=.26*Math.sin(angle),v=.26*Math.cos(angle);
   return Math.atan2(ground(x+u,z+v)-ground(x-u,z-v),.52)
  };
  const free=(x,z)=>!blocked(x,z,false)&&!base.inside(x,z)&&
   !(Math.abs(x-anchor.x)<1.04&&z>anchor.z+3&&z<anchor.z+6.3);
  if(follow&&!driving&&Math.abs(pitch)<.84){
   // Sweep back from the player. Fall back to helmet view at a wall.
   let distance=0;
   for(let d=.3;d<=3.91;d+=.3){
    const x=pos.x+Math.sin(yaw)*d,z=pos.z+Math.cos(yaw)*d;
    if(blocked(x,z,false)||env.height(x,z)>pos.y+lift+1.35)break;
    distance=d;
   }
   if(distance>2.1){
    camera.position.x+=Math.sin(yaw)*distance;
    camera.position.z+=Math.cos(yaw)*distance;
    camera.position.y+=.58+distance*Math.sin(pitch)*-.52;
    camera.rotation.x=pitch*.65-.225;
    const walking=step>.00001&&step<1&&!lift;
    if(walking)cycle+=step/stride;
    const target=walking?Math.atan2(dx,dz):yaw+pi;
    facing=turn(facing??target,target,1-Math.exp(-dt*16));
    actor(3,true,scene,pos.x,ground(pos.x,pos.z)+lift,pos.z,facing,
     {t,walk:walking?1:0,cycle,light,stride,slope:slope(pos.x,pos.z,facing),airborne:lift>0,storm});
   }
  }
  // Kestrel rover has two seats. A companion already in the team gets
  // first choice. If both are on duty the nearest technician can ride.
  const car=rover.position,theta=rover.rotation.y,c=Math.cos(theta),s=Math.sin(theta);
  if(driving){
   if(!passenger)passenger=crew.find(a=>a.order==='follow')?.n||
    crew.find(a=>a.order==='work'&&Math.hypot(a.x-car.x,a.z-car.z)<4)?.n||-1;
   function seat(n,side){
    actor(n,true,scene,car.x+.48*side*c-.365*s,car.y,car.z-.365*c-.48*side*s,
     theta+pi,{t,seated:true,driver:n===3});
   }
   seat(3,-1);
   if(passenger>0)seat(passenger,1);
  }
  for(const a of crew){
   const {n}=a,side=n===1?1:-1,following=a.order==='follow',working=a.order==='work';
   if(driving&&passenger===n)continue;
   const fromPlayer=Math.hypot(pos.x-a.x,pos.z-a.z);
   if(passenger===n||following&&step>5&&fromPlayer>7){
    // Restore the companion beside the rover or with the player when
    // quick travel has moved the party to another research site.
    for(let i=0;i<12;i++){
     const q=(passenger===n?theta+.5*pi:yaw+side*1.8)+i*2.4;
     const x=pos.x+2.6*Math.sin(q),z=pos.z+2.6*Math.cos(q);
     if(free(x,z)){a.x=x;a.z=z;break}
    }
    a.path=[];a.speed=0;a.route=2;
   }
   let gx=a.x,gz=a.z,goalAngle=Math.atan2(pos.x-a.x,pos.z-a.z),gesture='idle';
   if(following&&!driving){
    // Stay in a staggered pair on either side, never in the camera boom.
    gx=pos.x+side*1.56*Math.cos(yaw)-1.85*Math.sin(yaw);
    gz=pos.z-side*1.56*Math.sin(yaw)-1.85*Math.cos(yaw);
    if(!free(gx,gz)){gx=pos.x;gz=pos.z}
   }else if(working){
    if(a.route<2){
     const path=n===1?[[9.25,28.92],[6.4,22.6]]:[[7.6,27.36],[2.55,19.5]];
     if(elapsed>(n===1?3.2:1.8)){
      [gx,gz]=path[a.route];
      if(Math.hypot(a.x-gx,a.z-gz)<.36)a.route++;
     }else if(n===1)gesture='wave';
    }else if(n===2&&!driving){
     gx=car.x+1.86*c;gz=car.z-1.86*s;
     goalAngle=theta-pi/2;gesture='service';
    }else{
     gx=n===1?1.38:-2.65;gz=n===1?6.64:7.55;
     gesture=n===1&&fromPlayer<5&&t%15<3?'wave':'work';
    }
   }
   let range=Math.hypot(gx-a.x,gz-a.z);
   if(a.path.length&&Math.hypot(a.path[0].x-gx,a.path[0].z-gz)>3)a.path=[];
   if(!a.path.length&&range>.5&&elapsed>a.retry){
    a.retry=elapsed+1;
    for(let i=.3;i<Math.min(range,9);i+=.35)if(!free(a.x+(gx-a.x)*i/range,a.z+(gz-a.z)*i/range)){
     a.path=detour(a,gx,gz,free);break
    }
   }
   if(a.path.length){
    const target=a.path[a.path.length-1];gx=target.x;gz=target.z;
    range=Math.hypot(gx-a.x,gz-a.z);if(range<.34)a.path.pop();
   }
   const limit=following?Math.min(4.65,1.55+range*.58):1.46-.32*light;
   const speed=Math.min(limit,Math.max(0,range-(following?.35:.06))*4);
   a.speed+=(speed-a.speed)*(1-Math.exp(-dt*10));
   const distance=Math.min(range,dt*a.speed),dir=Math.atan2(gx-a.x,gz-a.z);
   let traveled=0;
   if(distance>1e-5){
    const x=a.x+distance*Math.sin(dir),z=a.z+distance*Math.cos(dir);
    const other=crew[2-n],clear=Math.hypot(x-other.x,z-other.z)>.78||driving&&passenger===other.n;
    if(free(x,z)&&clear){
     a.x=x;a.z=z;a.cycle+=distance/stride;traveled=distance;
    }else if(!free(x,z))a.path=[];
   }
   const walk=sat(traveled/Math.max(1e-6,dt)*1.1);
   a.angle=turn(a.angle,walk>.1?dir:goalAngle,1-Math.exp(-dt*7));
   teammate(n,a.x,a.z,a.angle,{gesture:walk>.12?'idle':gesture,walk,cycle:a.cycle,
    slope:slope(a.x,a.z,a.angle),light,stride,storm});
  }
  if(!driving)passenger=0;
  reflect(t,pos,storm);
 }
 return {hide,cabin,passengers,exit,field,pick,order,arrive,spawn,speak}
}
