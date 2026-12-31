// Exercise actual position conversion, catalogue projection, camera framing
// and legacy anchor independence without a browser or API connection.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('three'),blackHole=require('./black-hole.cjs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const [ra,dec,pc]=blackHole.record.sky;
assert(Math.abs(ra-15*(17+45/60+40.0409/3600))<1e-6);
assert(Math.abs(dec+29+28.118/3600)<1e-6);
assert(Math.abs(pc*3.26156-27000)<10);
const radiusKm=2*1.32712440018e11*blackHole.record.massSolar/299792.458**2;
assert(Math.abs(radiusKm-12690000)<1000);
const src=blackHole(['observatory-source/part-01.txt','orbits.js','interface.js','discovery.js'].map(read).join('\n'));
assert(!src.includes('bhPos.clone()'));
assert(src.includes('const PR=10,PP=originalSkyAnchor.clone()'));
assert(src.includes('const GP=originalSkyAnchor.clone()'));
assert(src.includes('const mf=originalSkyAnchor.clone()'));
const ctx=vm.createContext({
 Date,window:{Astronomy:require('astronomy-engine')},document:{getElementById(){}},THREE,
 catalogue:{blackhole:blackHole.record},off:new THREE.Vector3()
});
const orbits=read('orbits.js');
const equations=orbits.slice(0,orbits.indexOf('const speeds='))+
 orbits.slice(orbits.indexOf('function xyz('),orbits.indexOf('function spread('))+
 read('sky.js').match(/function skyRadius[^\n]+/)[0];
const center=vm.runInContext(equations+'\nskyDir('+ra+','+dec+').setLength(skyRadius('+pc+'))',ctx);
assert(center.distanceTo(new THREE.Vector3(-98.31,-175.76,1787.35))<.02);
assert(center.length()>Math.hypot(500,260,1150));
const source=read('black-hole.js');
vm.runInContext(source.slice(source.indexOf('const BH_RS'),source.indexOf('const bh='))+
 source.slice(source.indexOf('function frameBlackHole()'),source.indexOf("addEventListener('resize'")),ctx);
for(const [w,h] of [[390,844],[1280,800],[844,390]]){
 ctx.innerWidth=w;ctx.innerHeight=h;ctx.frameBlackHole();
 const distance=ctx.off.length(), Rs=vm.runInContext('BH_RS',ctx);
 const shadowRadius=Math.asin(Math.sqrt(1-Rs/distance)*2.598*Rs/distance);
 assert(shadowRadius<Math.atan(Math.tan(24*Math.PI/180)*Math.min(1,w/h)));
}
console.log('Sagittarius A* reference position, mass, scene anchors and framing passed');
