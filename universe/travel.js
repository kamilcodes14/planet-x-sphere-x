// A single camera, with coordinates and radii in ly. Guided flights back
// away on a logarithmic scale, bridge open space then approach the next
// body on a logarithmic scale. Orbit and free flight share this same pose.
function createNavigator(THREE,atlas){
 const {objects,km,AU}=atlas, V=THREE.Vector3,Q=THREE.Quaternion, clamp=THREE.MathUtils.clamp;
 const up=new V(0,1,0),z=new V(0,0,1),zero=new V();
 const state={pos:new V(),rot:new Q(),target:objects.earth,travel:null,free:false,aspect:1.5};
 const look=(direction,vertical=up)=>new Q().setFromRotationMatrix(new THREE.Matrix4().lookAt(direction,zero,vertical));
 const logmix=(a,b,t)=>a*Math.pow(b/a,t);
 const ease=x=>x*x*(3-2*x);
 function minimum(o){return o.type==='lens'?3.65*o.r:o.type==='system'?objects.sun.r*1.05:o.type==='cloud'?o.r*.00001:o.r*1.046}
 function point(o,view='orbit'){
  const portrait=Math.min(1,state.aspect/.93),galaxy=o.type==='cloud'&&o.model<2;
  let d=o.r*3.55/portrait, dir=new V(.25,.155,1),vertical=up.clone();
  if(view==='rings'&&o.ring){
   const {origin,normal,radial}=o.ring;
   const dir=radial.clone().applyAxisAngle(normal,-.19).addScaledVector(normal,.115);
   return {pos:origin.clone().addScaledVector(normal,.009*km),rot:look(dir,normal)};
  }
  if(o.id==='earth')dir.set(-.69,.21,1);
  if(o.id==='sun')d*=1.13;
  if(o.id==='saturn'){dir.set(-.22,.295,1);d=5.25*o.r/Math.min(1,state.aspect/1.36)}
  // Approach from a sunlit phase. Looking around the globe then reveals
  // the terminator while the Sun and the planet's pole stay fixed.
  if((o.type==='world'||o.type==='minor')&&!o.hypothetical&&o.id!=='sun'){
   if(o.axis)vertical.applyQuaternion(o.axis);
   dir.copy(o.pos).negate().normalize().applyAxisAngle(vertical,o.type==='minor'?1.03:.65);
   if(o.id==='saturn'){
    const side=dir.dot(vertical)<0?-1:1;
    dir.addScaledVector(vertical,side*.32-dir.dot(vertical)).normalize();
   }
  }
  if(o.type==='lens'){dir.set(.06,.27,1);d=o.r*Math.max(18,12/state.aspect)}
  if(o.type==='system'){
   dir.copy(atlas.orbital([0,-.53,1]));vertical.copy(atlas.orbital([0,1,.53])).normalize();
  }
  if(o.type==='cloud'){
   const height=o.id==='trifid'?1:o.id==='whirlpool'||o.id==='redspider'||o.id==='sombrero' ? .75:.95;
   d=o.r*2.97*Math.max(height,(o.id==='trifid' ? .72:1.1)/state.aspect);
   dir.set(.15,.12,1);
   if(galaxy)dir.set(-.26,.48,1);
   if(o.id==='milkyway')dir.set(-.28,-.6,1);
   if(o.id==='andromeda')dir.set(-.18,1.04,1);
   if(o.model===2)dir.set(.07,.05,1);
   if(view==='front')dir.set(0,0,1);
   if(view==='side')dir.copy(galaxy||o.model===2?new V(.08,1,.085):new V(1,.05,.035));
   if(view==='inside'){
    const p=new V(.17,-.07,.14),to=new V();
    if(galaxy){p.set(.24,-.4,.036);vertical.set(0,0,1)}
    if(o.id==='milkyway')p.copy(objects.earth.pos).sub(o.pos).multiplyScalar(1/o.r).applyQuaternion(o.basis.clone().invert()).add(new V(0,0,.032));
    if(o.id==='whirlpool'){p.set(.095,-.395,.036);to.set(-.22,0,0)}
    if(o.model===2)p.set(.3,.015,.12);
    if(o.id==='trifid'){p.set(-.12,-.11,.2);to.set(.01,.025,0)}
    if(o.id==='crab'){p.set(.12,-.32,.27);to.set(-.55,.17,-.032)}
    if(o.id==='redspider')p.set(.37,.03,.14);
    return {pos:p.clone().applyQuaternion(o.basis).multiplyScalar(o.r).add(o.pos),rot:look(p.sub(to),vertical).premultiply(o.basis)};
   }
   dir.applyQuaternion(o.basis);vertical.applyQuaternion(o.basis);
  }
  return {pos:dir.clone().normalize().multiplyScalar(d).add(o.pos),rot:look(dir,vertical)};
 }
 function move(o,view='orbit',instant=false){
  const a=state.pos.clone(),b=point(o,view),qa=state.rot.clone(),qb=b.rot;
  const start=state.target,wasFree=state.free;
  let p=start.pos.clone(),q=o.pos.clone(),d0=p.distanceTo(a),d1=q.distanceTo(b.pos),span=p.distanceTo(q);
  const direct=span<1e-11||span<.001*Math.min(d0,d1);
  // When leaving free flight, resume from the exact current view.
  const from=a.clone().sub(p).normalize(),to=b.pos.clone().sub(q).normalize();
  if(!from.lengthSq())from.copy(z);
  const lead=Math.max(d0,span*.23),trail=Math.max(d1,span*.23);
  const l0=Math.max(.08,Math.log(lead/Math.max(d0,1e-18))),l1=Math.max(.08,Math.log(trail/d1));
  const duration=direct?clamp(1.35+Math.abs(Math.log(d1/Math.max(d0,1e-18)))*.28,1.4,7):clamp(2.1+(l0+l1)*.28,3.2,11);
  state.target=o;state.free=view==='inside'||view==='rings';state.view=view;state.zoom=0;
  state.travel={elapsed:0,duration,view,start,progress:0,pose(u){
   if(u===1){state.pos.copy(b.pos);state.rot.copy(qb);return}
   if(direct){
    const k=ease(u),d=logmix(Math.max(1e-18,d0),d1,k);
    const swing=new Q().setFromUnitVectors(from,to);
    state.pos.copy(from).applyQuaternion(new Q().slerp(swing,k)).multiplyScalar(d).add(p.clone().lerp(q,k));
    state.rot.copy(qa).slerp(qb,k);
    if(!wasFree&&!state.free&&view!=='orbit'){
     const correction=new Q().setFromUnitVectors(z.clone().applyQuaternion(state.rot),state.pos.clone().sub(q).normalize());
     state.rot.premultiply(correction);
    }
   }else{
    const w0=.15+.4*l0/(l0+l1),w1=.15+.4*l1/(l0+l1);
    const k=clamp((u-w0)/.30,0,1);
    if(u<w0)state.pos.copy(from).multiplyScalar(logmix(Math.max(d0,1e-18),lead,ease(u/w0))).add(p);
    else if(u>1-w1)state.pos.copy(to).multiplyScalar(logmix(trail,d1,ease((u-1+w1)/w1))).add(q);
    else{
     const mid=p.clone().lerp(q,.5).addScaledVector(up,span*.19);
     const t=ease(k);
     state.pos.copy(p).addScaledVector(from,lead).lerp(mid,t).lerp(mid.lerp(q.clone().addScaledVector(to,trail),t),t);
    }
    state.rot.copy(qa).slerp(qb,ease(clamp((u-w0+.055)/.41,0,1)));
   }
  }};
  if(instant)step(duration);
  return duration;
 }
 function safe(){
  for(const o of Object.values(objects)){
   if(o.type==='cloud'||o.type==='system')continue;
   const r=minimum(o),d=state.pos.distanceTo(o.pos);
   if(d<r)state.pos.sub(o.pos).normalize().multiplyScalar(r).add(o.pos);
  }
 }
 function step(dt){
  const trip=state.travel;
  if(trip){
   trip.elapsed+=dt;
   trip.progress=clamp(trip.elapsed/trip.duration,0,1);
   trip.pose(trip.progress);
   if(trip.progress>=1)state.travel=null;
   safe();
  }else if(Math.abs(state.zoom)>.00001){
   const n=state.zoom*(1-Math.exp(-12*dt));state.zoom-=n;
   if(state.free)drive(0,0,n);
   else{
    const o=state.target,v=state.pos.sub(o.pos);
    v.setLength(clamp(v.length()*Math.exp(n),minimum(o),360e6)).add(o.pos);
    safe();
   }
  }
 }
 function velocity(){
  // A few metres per second relative to the ring material, independent
  // of the much larger common orbital velocity.
  if(state.view==='rings'&&state.free)return .006*km;
  let scale=Infinity;
  for(const o of Object.values(objects)){
   if(o.type==='system')continue;
   const d=state.pos.distanceTo(o.pos);
   scale=Math.min(scale,Math.max(d,o.r*(o.type==='cloud' ? .55:1)));
  }
  return Math.max(1e-10,.42*scale);
 }
 function drive(x,y,z){
  state.pos.add(new V(x,y,z).multiplyScalar(velocity()).applyQuaternion(state.rot));safe();
 }
 function turn(x,y){
  const change=new Q().setFromEuler(new THREE.Euler(-y,-x,0,'YXZ'));
  if(!state.free){
   const delta=change.clone().premultiply(state.rot).multiply(state.rot.clone().invert());
   state.pos.sub(state.target.pos).applyQuaternion(delta).add(state.target.pos);
  }
  state.rot.multiply(change).normalize();safe();
 }
 return Object.assign(state,{move,point,step,turn,drive,velocity,minimum});
}
if(typeof module!=='undefined')module.exports=createNavigator;
