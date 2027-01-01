// Exercise the same time, interpolation and body-frame code used by the browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('astronomy-engine'),THREE=require('three'),catalogue=require('./catalogue.cjs');
const bundled=require('./states/606.json');
const ctx=vm.createContext({
 Date,performance,THREE,catalogue,window:{Astronomy:A},document:{addEventListener(){}},
 objects:{planetx:{userData:{}}},samples:{606:bundled},selected:'earth'
});
vm.runInContext(['ephemeris.js','science.js','orbits.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n'),ctx);
const near=(value,expected,tolerance)=>assert(Math.abs(value-expected)<tolerance,`${value} vs ${expected}`);
const up=new THREE.Vector3(0,1,0);
for(const [ms,offset] of [
 [Date.UTC(1972,0),42.184],[Date.UTC(2000,0),64.184],[Date.UTC(2015,5,30),67.184],
 [Date.UTC(2015,6),68.184],[Date.UTC(2017,0),69.184],[Date.UTC(2027,0,20),69.184]
]){
 const utc=A.MakeTime(new Date(ms)),time=ctx.orbitEpoch(ms);
 near((time.tt-utc.ut)*86400,offset,.00003);
 // Compare the world-space centre of the longitude map with the location of
 // an equatorial observer on the Greenwich meridian.
 const earth=ctx.surfaceFrame('earth','Earth',time,utc);
 const prime=new THREE.Vector3(1,0,0).applyAxisAngle(up,earth.spin).applyMatrix4(earth.basis);
 const observer=ctx.ecliptic(A.ObserverVector(utc,new A.Observer(0,0,0),false)).normalize();
 near(prime.distanceTo(observer),0,1e-10);
 // The lunar near side should track Earth, allowing for libration.
 const moon=ctx.surfaceFrame('moon','Moon',time,utc),lib=A.Libration(time);
 const subEarth=ctx.ecliptic(A.GeoMoon(time)).negate().normalize()
  .applyMatrix4(moon.basis.clone().invert()).applyAxisAngle(up,-moon.spin);
 near(Math.atan2(-subEarth.z,subEarth.x)*180/Math.PI,lib.elon,.05);
 near(Math.asin(subEarth.y)*180/Math.PI,lib.elat,.05);
}
assert.equal(ctx.dynamicalJD(Date.UTC(2026,11,26,23,58,50,816)),2461401.5);
for(const [name,sense] of [['Venus',-1],['Uranus',-1],['Earth',1],['Mars',1]]){
 const frames=[0,1].map(hour=>{
  const ms=Date.UTC(2026,11,27,hour);
  return ctx.surfaceFrame(name.toLowerCase(),name,ctx.orbitEpoch(ms),A.MakeTime(new Date(ms)));
 });
 assert.equal(Math.sign(Math.sin(frames[1].spin-frames[0].spin)),sense);
}
// A table without a start field must not mask newer Horizons data.
assert.equal(ctx.seriesAt('titan',catalogue.titan,2461401.5),bundled);
assert.equal(ctx.seriesAt('titan',catalogue.titan,2461500.5),null);
// Endpoint with a fractional day step, without permitting extrapolation.
const short={v:bundled.v.slice(0,3),step:1/480,start:2461401.5};
assert.deepEqual(ctx.sampleJPL(short,short.start+2*short.step),short.v[2]);
assert.equal(ctx.sampleJPL(short,short.start+2*short.step+1e-8),null);
console.log('UTC conversion, Greenwich and lunar meridians, retrograde rotation and JPL windows passed');
