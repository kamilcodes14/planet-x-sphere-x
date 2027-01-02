// Check the physical coordinate frame and camera paths without a WebGL context.
const assert=require('node:assert/strict'), THREE=require('three');
const catalogue=require('./catalogue.cjs');
const atlas=require('./universe/world.js')(THREE,catalogue,require('./flight/build.cjs').destinations());
const fly=require('./universe/travel.js')(THREE,atlas);
const {objects,route,AU,km}=atlas, all=Object.values(objects);
const forward=()=>new THREE.Vector3(0,0,-1).applyQuaternion(fly.rot);
const centered=o=>assert(forward().distanceTo(o.pos.clone().sub(fly.pos).normalize())<1e-6,o.id);
const close=(x,y,eps)=>assert(Math.abs(x-y)<eps,`${x} vs ${y}`);
close(AU/km,149597870.7,.001);
close(objects.earth.r/km,6371,.001);
assert.equal(objects.planetx.hypothetical,true);
assert.equal(objects.planetx.ref,undefined);
close(objects.moon.pos.distanceTo(objects.earth.pos)/km,363218,1);
close(objects.sirius.pos.length(),8.6,.02);
close(objects.andromeda.pos.length(),2500000,1);
close(objects.blackhole.pos.z,-27000,10);
close(objects.blackhole.r/km,12690000,1000);
assert(objects.blackhole.pos.equals(objects.milkyway.pos));
for(const id of route)assert(objects[id],id);
for(const o of all){
 assert(Number.isFinite(o.r)&&o.r>0);
 if(o.type==='world'&&o.ref&&o.id!=='moon'){
  close(o.pos.length()/AU,Math.hypot(...o.ref.slice(0,3)),1e-7);
 }
}
// Sample every pair, including routes back from galaxies to planets. Bound
// frame displacement as a fraction of the full flight at a fixed cadence.
for(const a of all)for(const b of all){
 fly.move(a,'orbit',true);
 const scale=Math.max(a.pos.distanceTo(b.pos),fly.pos.distanceTo(a.pos),fly.point(b).pos.distanceTo(b.pos));
 const duration=fly.move(b),name=a.id+' → '+b.id;
 for(let i=0;i<=180;i++){
  const pos=fly.pos.clone(),rot=fly.rot.clone();
  fly.step(i===0?0:duration/180+1e-10);
  assert(fly.pos.distanceTo(pos)<scale*(i ? 0.05 : 1e-7),name);
  assert(fly.rot.angleTo(rot)<.1,name);
  close(fly.rot.length(),1,1e-8);
 }
 assert.equal(fly.travel,null);
 centered(b);
}
fly.aspect=390/844;
for(const o of all){
 fly.move(o,'orbit',true);
 centered(o);
 if(o.type!=='cloud')continue;
 for(const view of ['front','side']){
  fly.move(o,view,true);
  centered(o);
 }
 fly.move(o,'inside',true);
 assert(fly.free&&fly.pos.distanceTo(o.pos)<o.r,o.id);
 const pos=fly.pos.clone();
 fly.turn(.18,-.06);
 assert(fly.pos.equals(pos));
 fly.drive(0,0,-.1);
 assert(fly.pos.clone().sub(pos).normalize().dot(forward())>.999);
 fly.move(o,'orbit',true);
 assert(!fly.free);
 centered(o);
}
console.log('Universe coordinates, '+all.length**2+' flight paths, portrait views and free flight passed');

// A flight launched from the observatory must retain the new epoch, the
// Moon's parent-relative origin, and the spin and pole of the source map.
const epoch={utc:'2008-07-28T12:04:00.000Z',states:{},stars:{}};
for(const o of all){
 if(o.type!=='world'||o.hypothetical)continue;
 epoch.states[o.id]={ref:catalogue[o.id].ref?.slice()||Array(6).fill(0),axis:[0,0,0,1],spin:1.2};
}
epoch.states.earth.ref[0]+=.08;
epoch.stars.hip32349=[1,0,0];
const view=require('./universe/world.js')(THREE,catalogue,require('./flight/build.cjs').destinations(),epoch);
assert.equal(view.utc,epoch.utc);
const nearVector=(a,b)=>close(a.distanceTo(b),0,1e-10);
nearVector(view.objects.earth.pos,atlas.orbital(epoch.states.earth.ref));
nearVector(view.objects.moon.pos.clone().sub(view.objects.earth.pos),atlas.orbital(catalogue.moon.ref));
nearVector(view.objects.sirius.pos,atlas.orbital([1,0,0]).multiplyScalar(3.26156/AU));
assert.equal(view.objects.earth.spin,1.2);
nearVector(new THREE.Vector3(0,1,0).applyQuaternion(view.objects.earth.axis),atlas.orbital([0,0,1]).normalize());
for(const o of Object.values(view.objects)){
 if(!o.axis||o.id==='sun')continue;
 const pose=require('./universe/travel.js')(THREE,view).point(o);
 assert(pose.pos.clone().sub(o.pos).dot(o.pos)<0,'Expected illuminated arrival at '+o.id);
}
console.log('Selected epoch, surface axes, parent frames and solar approach passed');

// Verify the local frame and its scale relative to the heliocentric atlas.
for(const a of [atlas,view]){
 const s=a.objects.saturn,{normal,radial,origin}=s.ring;
 close(normal.dot(radial),0,1e-10);
 const r=origin.distanceTo(s.pos)/km;
 assert(r>122000&&r<137000,'A ring distance from Saturn centre');
 const v=require('./universe/travel.js')(THREE,a);
 v.move(s,'rings',true);
 assert(v.free);
 close(v.pos.clone().sub(origin).dot(normal)*1000/km,9,.002);
 const start=v.pos.clone();v.drive(0,0,-1);
 close(v.pos.distanceTo(start)*1000/km,6,.002);
 v.move(s,'orbit',true);assert(!v.free);
 for(const key of ['ceres','sb20000002','sb20000004']){
  const o=a.objects[key];
  assert.equal(o.type,'minor');close(o.r/km,catalogue[key].r,.001);
  assert(o.pos.length()/AU>1.9&&o.pos.length()/AU<3.7);
 }
}
console.log('A ring elevation, metre-scale motion and main-belt sizes passed');
