// Actors use the same local metre coordinates as the ship and base.
// Reuse the skeletons between camera cuts, including repeat landings.
function makePeople(env){
 const {low,scene,camera,id}=env,actors=new Map(),pi=Math.PI;
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
 const colors=[0xf47c34,0x36bfc7,0xd2a357];
 function hide(){for(const {root} of actors.values())root.visible=false}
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
  a.pose(pose);
  return root.position
 }
 function cabin(bridge,eye,t,briefing){
  const x=eye.aspect<.9?-.32:-.65,z=.04;
  if(Math.hypot(eye.position.x-x,eye.position.z-z)<.58)return;
  actor(1,false,bridge,x,0,z,Math.atan2(eye.position.x-x,eye.position.z-z),{t,gesture:briefing?'wave':'idle',look:.12*Math.sin(t)});
 }
 // Traverse the 4.24 m ramp with the same pitch and hinge as ship.js.
 // The crew stagger their exits and step to opposite sides of the foot.
 function exit(layer,anchor,clock,t,height){
  let lead;
  for(let n=1;n<=2;n++){
   const elapsed=clock-1.85-(n-1)*2.1;
   if(elapsed<0)continue;
   const side=n===1?1:-1,d=Math.min(6.7,elapsed*1.04),r=sat(d/4.24),a=sat((d-4.24)/2.46);
   const x=anchor.x+side*1.52*a,z=anchor.z+2.19+3.81*r+1.94*a;
   const y=THREE.MathUtils.lerp(anchor.y+2.04-1.88*r,height(x,z),smooth(a*3));
   const yaw=side*.666*smooth(a*3)*(1-smooth((a-.68)*3))+.24*smooth((a-.73)*4);
   if(id==='earth'&&Math.hypot(camera.position.x-x,camera.position.z-z)<.5)continue;
   const feet=actor(n,id!=='earth',layer,x,y,z,yaw,{t,cycle:d/1.14,walk:1-smooth((d-6.38)/.32),
    slope:-.458*(1-smooth((r-.92)/.08)),duck:1-smooth(d/.94),gesture:d===6.7&&n===1?'wave':'idle'});
   if(n===1)lead=feet;
  }
  return lead
 }
 // Use a capsule for picking. The visible skinned meshes are animated on
 // the GPU, so triangle raycasts against their rest poses would miss limbs.
 const team=new Map();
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
 let previous,cycle=0;
 function field({t,pos,yaw,pitch,lift,orb,base,blocked,mode,driving,follow}){
  hide();
  team.clear();
  const indoor=base.inside(pos.x,pos.z);
  const dx=previous?pos.x-previous.x:0,dz=previous?pos.z-previous.z:0,step=Math.hypot(dx,dz);
  previous=pos.clone();
  if(mode)return;
  function teammate(n,x,z,action,angle,stride){
   const range=Math.hypot(pos.x-x,pos.z-z);
   if(range<.65||Math.hypot(camera.position.x-x,camera.position.z-z)<.65)return;
   const engaged=range<8&&action==='wave';
   const feet=actor(n,!indoor,scene,x,orb||indoor?0:env.height(x,z),z,engaged?Math.atan2(pos.x-x,pos.z-z):angle,
    {t,gesture:engaged&&t%10<4.5?'wave':action==='work'?'work':'idle',look:.17*Math.sin(t*.76+n),...stride});
   team.set(n,feet);
  }
  if(orb){
   if(indoor){
    const narrow=camera.aspect<.9;
    teammate(1,narrow?-.66:-1.16,1.93,'wave',2.5);
    teammate(2,narrow?.77:1.22,2.06,'work',2.15);
   }
   return
  }
  if(indoor){
   teammate(1,camera.aspect<.9?.78:1.24,-5.1,'wave',1.9);
   teammate(2,-7.65,-4.64,'work',-1.85);
   teammate(3,8.24,-5.46,'work',2.74);
   return
  }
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
    if(walking)cycle+=step/1.14;
    const facing=walking?Math.atan2(dx,dz):yaw+pi;
    actor(3,true,scene,pos.x,pos.y+lift,pos.z,facing,{t,walk:walking?1:0,cycle});
   }
  }
  teammate(1,4.65,22.65,'wave',-2.86);
  // The second astronaut walks a short survey line between inspections.
  const half=t%28,back=half>=14,leg=half%14,u=sat((leg-5)/7),a=back?1-u:u;
  const walk=smooth((leg-4.8)/.35)*(1-smooth((leg-11.85)/.35));
  const angle=-.64+((back?.32:-2.82)+.64)*smooth(leg-4)*(1-smooth(leg-12));
  teammate(2,7.64-2.4*a,19.45-7*a,walk?'idle':'work',angle,{walk,cycle:u*6.49});
 }
 return {hide,cabin,exit,field,pick}
}
