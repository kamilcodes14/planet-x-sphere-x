// Cubic Hermite interpolation of JPL geometric ecliptic states in AU and AU/day.
// First sample: 2026-12-01 00:00 TDB. No extrapolation outside coverage.
function sampleJPL(series,jd){
 if(!series)return null;
 const {step,v}=series,w=(jd-2461375.5)/step;
 if(w<0||w>v.length-1)return null;
 const i=Math.min(Math.floor(w),v.length-2),a=v[i],b=v[i+1],x=w-i,t=x*x;
 return [0,1,2].map(j=>(2*x*t-3*t+1)*a[j]+(x*t-2*t+x)*step*a[j+3]+(3*t-2*x*t)*b[j]+(x*t-t)*step*b[j+3])
}
if(typeof module!=='undefined')module.exports=sampleJPL;
