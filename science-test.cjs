const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const catalog=require('./catalogue.cjs'),tables=require('./tables.cjs'),sample=require('./ephemeris.js');
const ctx=vm.createContext({rad:Math.PI/180});
vm.runInContext(fs.readFileSync('sky.js','utf8').split('function skyRadius')[0],ctx);
const count={};let worst=0;
for(const [key,d] of Object.entries(catalog)){
 if(d.sky){
  const [a,b,r]=d.sky;
  assert(a>=0&&a<360&&Math.abs(b)<=90&&r>0,key);
  if(d.g==='Galaxy'){
   assert(d.sky.every(Number.isFinite)&&d.ly>0&&Math.abs(r*3.26156/d.ly-1)<1e-4,key);
   assert.equal(new URL(d.url).protocol,'https:',key);
  }
  if(d.er){
   assert(d.host&&d.p>0&&d.au>0&&(d.ecc??0)>=0&&(d.ecc??0)<1);
   const xyz=ctx.exoState(d,2461401.5),later=ctx.exoState(d,2461401.5+d.p);
   assert(Math.hypot(...xyz.map((x,i)=>x-later[i]))<1e-7,key);
   const e=d.modelEcc??d.ecc??0;
   const limits={exo15:.043,exo16:.05,exo18:.47,exo22:.04,exo26:.72};
   if(key in limits){
    assert.equal(d.ecc,null);
    assert.deepEqual(d.eccBound,{type:key==='exo22'?'lower':'upper',value:limits[key]});
    assert(key==='exo22'?e>limits[key]:e<limits[key]);
   }
   for(let j=0;j<128;j++){
   const radius=Math.hypot(...ctx.exoState(d,2461401.5+d.p*j/128));
   assert(radius>=d.au*(1-e)-1e-10&&radius<=d.au*(1+e)+1e-10,key)}
  }
 }else if(key!=='sun'){
  let s=tables[d.id];
  if(!s)s=d.g==='Mission'?require('./missions/'+key+'.json'):require('./states/'+d.id+'.json');
  let r=sample(s,2461401.5);
  assert(r&&r.every(Number.isFinite),key);
  const delta=Math.hypot(...r.slice(0,3).map((x,i)=>x-d.ref[i]))*149597870.7;
  worst=Math.max(worst,delta);assert(delta<.05,key);
  const start=s.start??2461375.5;
  assert.equal(sample(s,start-1e-4),null);assert.equal(sample(s,start+s.step*(s.v.length-1)+1e-4),null);
  for(let j=0;j<s.v.length-1;j++)assert(sample(s,start+(j+.5)*s.step).every(Number.isFinite),key)
 }
 count[d.g]=(count[d.g]||0)+1
}
assert.equal(Object.keys(tables).length,87);assert.equal(Object.keys(catalog).length,194);assert.equal(count.Exoplanet,40);
assert.equal(count.Galaxy,6);
console.log('Reference epoch max offset (km)',worst,count)

// DE440 uses separate entries for each body and its system barycentre.
for(const key of ['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','pluto']){
 const {gm,r}=catalog[key];
 assert(Number.isFinite(gm)&&gm>0&&r>0,key);
}
for(const [key,g] of [['earth',9.8203],['moon',1.624],['pluto',.6158]]){
 const {gm,r}=catalog[key];
 assert(Math.abs(1000*gm/r**2-g)<.001,key);
}
for(const [key,pc,lo,hi] of [['orion',414,7,7],['betelgeuse',168,15,27]]){
 const d=catalog[key];
 assert.equal(d.sky[2],pc);
 assert.equal(d.ly,Math.round(pc*3.26156));
 assert.deepEqual(d.distanceErrorPc,[lo,hi]);
}
console.log('Individual gravitational parameters and distance estimates passed');
