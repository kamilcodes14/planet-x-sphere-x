// Geometric J2000 ecliptic states in AU and AU/day. No extrapolation.
function sampleJPL(series,jd){
 if(!series)return null;
 const {step,v,start=2461375.5}=series,w=(jd-start)/step;
 if(w<0||w>v.length-1)return null;
 const i=Math.min(Math.floor(w),v.length-2),a=v[i],b=v[i+1],x=w-i,t=x*x;
 const p=[0,1,2].map(j=>(2*x*t-3*t+1)*a[j]+(x*t-2*t+x)*step*a[j+3]+(3*t-2*x*t)*b[j]+(x*t-t)*step*b[j+3]);
 const velocity=[0,1,2].map(j=>6*(t-x)*(a[j]-b[j])/step+(3*t-4*x+1)*a[j+3]+(3*t-2*x)*b[j+3]);
 return p.concat(velocity)
}
if(typeof module!=='undefined')module.exports=sampleJPL;
