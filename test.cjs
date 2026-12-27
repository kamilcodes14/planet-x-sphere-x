const assert=require('node:assert/strict'),A=require('astronomy-engine'),catalog=require('./catalog.json');
const epoch=A.AstroTime.FromTerrestrialTime(2461401.5-2451545);
for(const d of Object.values(catalog)){
 if(d.ref)assert(d.ref.length===6&&d.ref.every(Number.isFinite));
 if(d.el)assert(d.el.every(Number.isFinite)&&d.el[1]<1&&d.p>0);
 if(d.g!=='Solar'||!d.ref)continue;
 const v=A.RotateVector(A.Rotation_EQJ_ECL(),A.HelioVector(d.n,epoch));
 const diff=Math.hypot(...d.ref.slice(0,3).map((x,i)=>x-[v.x,v.y,v.z][i]));
 console.log(d.n,'offset in km',Math.round(diff*149597870.7));assert(diff/v.Length()<1e-4);
}
const sampleJPL=require('./ephemeris.js');
for (const d of Object.values(catalog)){
 if(!require('fs').existsSync('./states/'+d.id+'.json'))continue;
 const series=require('./states/'+d.id+'.json');
 assert.equal(sampleJPL(series,2461375),null);
 const v=sampleJPL(series,2461401.5);
 const delta=Math.hypot(...v.map((x,i)=>x-d.ref[i]))*149597870.7;
 console.log(d.n,'JPL reference difference km',delta);assert(delta<0.01)
}
