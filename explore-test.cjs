const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const catalog=require('./catalogue.cjs'),tracks=require('./tracks.json'),read=f=>fs.readFileSync(f,'utf8');
const ctx=vm.createContext({catalogue:catalog,document:{querySelectorAll:()=>[...Object.keys(catalog),'planetx','pulsar'].map(body=>({dataset:{body},querySelector:()=>({textContent:body})}))}});
vm.runInContext(read('discovery.js')+'\n'+read('explore.js').split('const lab=')[0]+'\nglobalThis.a=apollo',ctx);
const records=ctx.discoveryEvents();
assert.equal(records.length,196);assert.equal(new Set(records.map(x=>x.key)).size,records.length);
for(const [i,r] of records.entries()){
 assert(r.name&&r.note&&typeof r.year==='number');
 if(i)assert(r.year>=records[i-1].year);
}
for(const [k,v] of Object.entries({'Sagittarius A*':1974,'Pluto':1930,'Webb':2021,'Io':1610,'Moon':0,'SPHEREx':2025,
 'Triangulum':1764,'Pinwheel':1781,'Sombrero':1781,'NGC 1300':1835}))assert.equal(records.find(x=>x.name===k).year,v);
for(const [k,t] of Object.entries(tracks)){
 assert(t.v.length>200);assert(t.step>0);assert(t.id<0);
 for(const v of t.v)assert(v.length===3&&v.every(Number.isFinite));
 assert(Math.abs(Math.hypot(...t.v[0])-1)<.05);
 console.log(k,t.v.length,'samples',t.start,new Date(Date.parse(t.start)+86400000*t.step*(t.v.length-1)).toISOString().slice(0,10));
}
for(const [i,q] of ctx.a.entries())if(i)assert(q[0]>ctx.a[i-1][0]&&q[1]>ctx.a[i-1][1]);
for(const r of [7000,8371,12371]){
 const mu=398600.435507,v=Math.sqrt(mu/r),result=ctx.flight(r,v);
 assert(result.points.every(q=>Math.abs(q[3]-r)<.1));
 const impact=ctx.flight(r,3).points.at(-1);
 assert.equal(impact[3],6371);assert(Math.abs(Math.hypot(impact[0],impact[1])-6371)<1e-7);
 assert(impact[2]>0&&impact[2]<10800);
 assert(ctx.flight(r,v*1.1).points.at(-1)[3]>6371);
 const esc=ctx.flight(r,13);assert(esc.points.at(-1)[3]>r*4);
 for(const p of esc.points)assert(Math.abs(p[4]**2/2-mu/p[3]-(13**2/2-mu/r))<.003);
}
assert(Math.abs(149597870.7/299792.458-499.00478)<.00001);
console.log(records.length,'events, archive tracks, Apollo ranges, gravity and light travel checks passed');
// The first animation timestamp can predate the event handler that started playback.
const tickSource=read('explore.js').split('function tick(now){')[1].split('function start(run)')[0];
const clock=vm.createContext({lab:{open:true},playing:true,progress:0,previous:1000,duration:24,requestAnimationFrame(){},draw(){}});
vm.runInContext('function tick(now){'+tickSource+';tick(988)',clock);
assert.equal(clock.progress,0);
vm.runInContext('tick(1100)',clock);assert(clock.progress>0&&clock.progress<1);
