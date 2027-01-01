// Effective UTC dates of TAI−UTC = 10, 11, ... 37 s from IERS Bulletin C.
// https://hpiers.obspm.fr/iers/bul/bulc/Leap_Second.dat
// JS timestamps cannot represent 23:59:60. Use TT as a TDB approximation
// (periodic difference < 2 ms) and assume no further leap through 2027.
const atomicTimeSteps=[
 197201,197207,197301,197401,197501,197601,197701,197801,197901,198001,
 198107,198207,198307,198507,198801,199001,199101,199207,199307,199407,
 199601,199707,199901,200601,200901,201207,201507,201701
].map(ym=>Date.UTC(Math.floor(ym/100),ym%100-1));
function dynamicalJD(utcMs){
 if(utcMs>=atomicTimeSteps[0]&&utcMs<Date.UTC(2028,0)){
  let index=atomicTimeSteps.length-1;
  while(utcMs<atomicTimeSteps[index])index--;
  return (utcMs+1000*(32.184+10+index))/86400000+2440587.5;
 }
 // Use Astronomy Engine's historical/projected ΔT model outside this span.
 return A.MakeTime(new Date(utcMs)).tt+2451545;
}
// Geometric J2000 ecliptic states in AU and AU/day. No extrapolation.
const bundledJPLStart=2461375.5;
function covers(series,jd){
 if(!series||!Number.isFinite(jd)||!(series.step>0)||!series.v||series.v.length<2)return false;
 const start=series.start??bundledJPLStart;
 return jd>=start&&jd<=start+(series.v.length-1)*series.step;
}
function sampleJPL(series,jd){
 if(!covers(series,jd))return null;
 const {step,v,start=bundledJPLStart}=series,w=(jd-start)/step;
 // Test endpoints in JD before dividing by a small fractional step.
 if(jd===start+(v.length-1)*step)return v[v.length-1].slice();
 const i=Math.min(Math.floor(w),v.length-2),a=v[i],b=v[i+1],x=w-i,t=x*x;
 const p=[0,1,2].map(j=>(2*x*t-3*t+1)*a[j]+(x*t-2*t+x)*step*a[j+3]+(3*t-2*x*t)*b[j]+(x*t-t)*step*b[j+3]);
 const velocity=[0,1,2].map(j=>6*(t-x)*(a[j]-b[j])/step+(3*t-4*x+1)*a[j+3]+(3*t-2*x)*b[j+3]);
 return p.concat(velocity)
}
if(typeof module!=='undefined')module.exports=sampleJPL;
