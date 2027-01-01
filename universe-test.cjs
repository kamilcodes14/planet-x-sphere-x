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
close(objects.blackhole.r/km,12690000,1);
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
