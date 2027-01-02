const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {profile,sites,siteOf,worlds,temp}=require('./expeditions/model.js');
const catalogue=require('./catalogue.cjs');
const read=file=>fs.readFileSync(file,'utf8');
const grids=vm.runInNewContext(read('expeditions/terrain/relief.js')+';pxRelief');
const close=(a,b,tolerance)=>assert(Math.abs(a-b)<=tolerance,a+' differs from '+b);
const number=(id,x,channel)=>parseFloat(Object.fromEntries(profile(id,x))[channel]);
const bridge=read('expeditions/bridge.js');
assert.equal(Object.keys(worlds).length,19);
assert.equal(Object.values(worlds).filter(w=>w.orbital).length,12);
for(const [key,w] of Object.entries(worlds)){
 assert.ok(catalogue[key],key);
 assert.ok(bridge.includes("'"+key+"'"));
 assert.ok(w.source.startsWith('https://'));
 if(!w.orbital){
  assert.ok(w.g>0&&temp[key]>0);
  const {gm,r}=catalogue[key];
  if(gm)close(w.g,1000*gm/r**2,.01);
  const s=siteOf(w,key==='moon'?'shackleton':key==='mars'?'jezero':key);
  assert.ok(Math.abs(s.lat)<=90&&s.lon>=0&&s.lon<360);
  if(!['titan','europa'].includes(key))continue;
 }
 for(const i of [-.1,0,.3,.75,1,2]){
  const data=profile(w.kind||key,i);
  assert.equal(data.length,3);
  for(const [,value] of data)assert.doesNotMatch(value,/undefined|NaN|Infinity/);
 }
}
for(const k of Object.keys(sites)){
 const grid=grids[k];
 assert.equal(Buffer.from(grid.h,'base64').length,2*(2*grid.n+1)**2);
 assert.ok(grid.sx>0&&grid.sy>0);
}
for(const [k,T,end] of [['jupiter',165,22],['saturn',135,8],['uranus',76,6],['neptune',72,8]]){
 close(number(k,0,'Pressure'),.5,.001);
 close(number(k,1,'Pressure'),end,.001);
 close(number(k,Math.log(2)/Math.log(2*end),'Temperature'),T,.5);
}
close(number('sun',1,'Relative flux'),(45/10)**2,.051);
close(number('blackhole',1,'Clock ratio'),Math.sqrt(2/3),.00051);
close(number('europa',1,'Depth'),120,0);
close(number('titan',1,'Track'),Math.hypot(53,80),.5);
const html=read('public/expeditions.html');
for(const [,id] of read('expeditions/field.js').matchAll(/(?:\$|show)\('([A-Za-z]+)'/g)){
 assert.ok(html.includes('id="'+id+'"'),id);
}
new vm.Script(read('public/expeditions.js'));
console.log('Expedition routes, controls, field data, gravity, pressure, solar flux and clocks passed');
