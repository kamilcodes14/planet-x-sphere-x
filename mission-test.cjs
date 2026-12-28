const assert=require('node:assert/strict'),sample=require('./ephemeris.js'),catalog=require('./catalog.json'),checks=require('./missions/checks.json');
for(const [k,d] of Object.entries(catalog)){
 if(d.g!=='Mission')continue;
 const s=require('./missions/'+k+'.json');
 assert.equal(d.parent,k==='voyager1'?undefined:'earth');
 assert.equal(sample(s,s.start-.001),null);
 assert.equal(sample(s,s.start+s.step*(s.v.length-1)+.001),null);
 for(const row of [[2461401.5,...d.ref],...checks[k]]){
  const diff=sample(s,row[0]).map((v,i)=>(v-row[i+1])*149597870.7);
  const km=Math.hypot(...diff.slice(0,3)),ms=Math.hypot(...diff.slice(3))/86.4;
  console.log(k,km.toFixed(5),'km',ms.toFixed(4),'m/s');
  assert(km<1 && ms<2);
 }
}
