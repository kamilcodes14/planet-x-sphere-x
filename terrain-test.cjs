// Verify physical inputs separately from display exposure and stylized effects.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('three'),astro=require('astronomy-engine'),KestrelPilot=require('./expeditions/pilot');
const source=name=>fs.readFileSync('expeditions/'+name+'.js','utf8');
const sunlight=vm.runInNewContext(source('terrain')+';expeditionSunlight');
const date=new Date('2026-12-26T23:58:50Z');
const proxy={titan:'Saturn',enceladus:'Saturn',europa:'Jupiter'};
for(const id of Object.keys(KestrelPilot.sites)){
 const {solarFlux,sunDistance,solarEstimate,exposure}=sunlight(id,date,null,astro);
 assert.equal(solarEstimate,Object.hasOwn(proxy,id));
 const actual=astro.HelioDistance(proxy[id]||id[0].toUpperCase()+id.slice(1),date);
 assert.equal(sunDistance,actual);
 assert(Math.abs(solarFlux*actual*actual-1361)<1e-8);
 assert.ok(exposure>0&&Number.isFinite(exposure));
}
assert.equal(sunlight('moon',date,2).solarFlux,1361/4);
assert.equal(sunlight('mars',date).solarEstimate,true);
const spray=vm.runInNewContext(source('ship')+';makeLandingSpray',{THREE,KestrelPilot});
function run(id,thrust){
 const root=new THREE.Group(),dustUpdate=spray({id,low:true},root,()=>.54);
 const dust=root.children[0],geo=dust.geometry;
 const step=(on,space=false)=>dustUpdate(.05,{space,dust:1,thrust:on?thrust:0,ramp:0,alt:.3});
 step(true);
 assert(dust.visible&&geo.drawRange.count>0);
 assert.equal(dust.position.y,-.3);
 const count=geo.drawRange.count;
 for(const a of Object.values(geo.attributes))assert(a.array.every(Number.isFinite));
 const cloud=geo.attributes.grain.getZ(0);
 const y=geo.attributes.position.getY(0);
 step(false);step(false);step(false);
 const h=geo.attributes.position.getY(0);
 step(false,true);
 assert(!dust.visible);
 step(false);assert(!dust.visible);
 return {count,cloud,rise:h-y}
}
assert(run('moon',1).count>run('moon',.3).count);
assert(run('enceladus',1).rise>run('mercury',1).rise);
for(const k of ['moon','pluto','europa','enceladus','mercury'])assert.equal(run(k,1).cloud,0);
for(const k of ['earth','titan','mars'])assert.equal(run(k,1).cloud,1);
console.log('Solar irradiance, exposure, ballistic spray and atmospheric dust passed');
