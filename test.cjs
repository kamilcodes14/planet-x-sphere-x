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
