const assert=require('node:assert/strict');
const fs=require('node:fs');
const {worlds}=require('./expeditions/model');
const {sites,create}=require('./expeditions/pilot');
const surfaces=['moon','mars','mercury','earth','titan','europa','enceladus','pluto','venus'];
assert.deepEqual(Object.keys(sites).sort(),surfaces.slice().sort());
for(const [key,w] of Object.entries(worlds)){
 const pilot=create(w.kind||key);
 assert.equal(!!pilot.orbitKm,surfaces.includes(key),key);
 if(!pilot.orbitKm)continue;
 if(w.g)assert.equal(w.g,pilot.g);
 const s=pilot.state;
 let priorFuel=s.fuel,priorHeight=s.h,sawChute=false,sawBurn=false;
 for(let i=0;i<3000&&!s.landed;i++){
  pilot.advance(1/60);
  sawChute ||= s.chute>0;
  sawBurn ||= s.thrust>0;
  assert.ok(!s.failed&&s.fuel>0&&s.fuel<=priorFuel,key);
  assert.ok(s.h<=priorHeight&&s.h>=0&&Number.isFinite(s.v),key);
  priorFuel=s.fuel;priorHeight=s.h;
 }
 assert.equal(sawChute,['mars','titan'].includes(key));
 assert.equal(sawBurn,key!=='venus');
 assert.equal(s.gear,1);
 assert.ok(s.landed&&s.h===0&&Math.abs(s.v)<(pilot.robot?8:2.4));
 // Low frame rates and fast-forward should give the same terminal speed.
 const fast=create(key).advance(60);
 assert.ok(fast.landed&&Math.abs(fast.v-s.v)<.035,key);
}
const high=create('mars',100,'olympus');
assert.ok(high.rho<create('mars').rho&&high.advance(60).landed);
const flight=create('moon');
flight.state.manual=true;
flight.advance(.55,{burn:true,x:1});
assert.ok(flight.state.v>create('moon').state.v&&flight.state.x>0);
flight.state.manual=false;
assert.ok(flight.advance(50).landed);
flight.reset().manual=true;
assert.match(flight.advance(60,{}).failed,/Impact/);
flight.reset().manual=true;
assert.match(flight.advance(10,{z:1}).failed,/corridor/);
assert.match(create('earth',.1).advance(1).failed,/Propellant/);
const html=fs.readFileSync('public/expeditions.html','utf8');
for(const [,id] of fs.readFileSync('expeditions/voyage.js','utf8').matchAll(/(?:\$|show|click|text)\('([A-Za-z]+)'/g)){
 assert.ok(html.includes('id="'+id+'"'),id);
}
console.log('All nine surface routes, trajectory checks, manual recovery and emergency cases passed');
