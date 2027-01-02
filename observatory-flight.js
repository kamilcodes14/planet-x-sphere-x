// Keep the simulation, catalogue, tools, date and research session alive
// while the full-screen flight camera explores a much larger distance range.
const flightRoom=ui('pxFlightRoom');
let flightWindow=null;
const flightStars={hip32349:'sirius',hip71683:'alpha',hip91262:'vega'};
const flightKeys=new Set(['ceres','sb20000002','sb20000004','sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','planetx','betelgeuse','blackhole','andromeda',...photoKeys]);
function flightTarget(k){
 if(flightKeys.has(k))return k;
 if(Object.hasOwn(flightStars,k))return flightStars[k];
 const parent=catalogue[k]?.parent;
 return flightKeys.has(parent)?parent:'solar';
}
// Freeze one epoch on entry. Transfer the physical vectors, never the
// compressed scene coordinates. Satellite positions stay parent-relative.
function flightEpoch(){
 const jd=dynamicalJD(sim),states={},stars={};
 const eclipticArray=v=>[v.x,-v.z,v.y];
 for(const k of ['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune']){
  const d=catalogue[k],o=objects[k],u=o.userData;
  const sample=pinned[k]||sampleJPL(seriesAt(k,d,jd),jd);
  let v=[0,0,0];
  if(sample)v=sample.slice(3);
  else if(k!=='sun'&&k!=='moon'){
   const s=A.HelioState(d.n,orbitEpoch(sim));
   v=eclipticArray(ecliptic(new A.Vector(s.vx,s.vy,s.vz,s.t)));
  }
  states[k]={ref:[...eclipticArray(localPos[k]),...v],
   axis:(u.tilt||o).quaternion.toArray(),spin:u.mesh.rotation.y};
 }
 for(const key of ['ceres','sb20000002','sb20000004']){
  if(localPos[key])states[key]={ref:eclipticArray(localPos[key])};
 }
 for(const key of [...Object.keys(flightStars),'betelgeuse']){
  stars[key]=eclipticArray(skyVectors[key]);
 }
 return {utc:new Date(sim).toISOString(),states,stars};
}
globalThis.pxReturnToBody=key=>{if(Object.hasOwn(objects,key))leaveFlight(key)};
function leaveFlight(target){
 if(!flightRoom.open)return;
 flightRoom.close();
 flightWindow=null;clearTimeout(flightFallback);flightRoom.replaceChildren();
 previousClock=performance.now();
 if(target){
  const k=Object.keys(flightStars).find(key=>flightStars[key]===target)||target;
  if(Object.hasOwn(objects,k))focus(k);
 }
}
function startFlight(e){
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(flightRoom.open)return;
 openUniverse(selected);
}
function openUniverse(from,arrival='',region=''){
 updateSystem();
 mountFlight('./universe.html#'+flightTarget(from),'Planet X · Universe flight',
  {epoch:JSON.stringify(flightEpoch()),arrival,region});
}
// Keep the outgoing view in the compositor until its replacement has
// produced a frame. Removing the old iframe releases its WebGL context.
let flightFallback;
function mountFlight(src,title,data){
 window.dispatchEvent(new Event('px:depart'));
 const frame=document.createElement('iframe');
 frame.title=title;frame.allow='fullscreen; microphone';frame.src=src;
 Object.assign(frame.dataset,data);
 const old=flightRoom.querySelector('iframe.current');
 for(const item of flightRoom.querySelectorAll('iframe,button'))if(item!==old)item.remove();
 if(old){
  old.className='leaving';old.inert=true;
  frame.className='current warming';
 }else frame.className='current';
 const close=document.createElement('button');
 close.type='button';close.textContent='Back to observatory';close.onclick=()=>leaveFlight();
 if(old)close.hidden=true;
 flightRoom.append(close,frame);
 if(!flightRoom.open)flightRoom.showModal();
 flightWindow=frame.contentWindow;
 clearTimeout(flightFallback);
 flightFallback=setTimeout(()=>{
  if(flightWindow!==frame.contentWindow)return;
  // Expose the child's diagnostic or retry UI if WebGL fails to start.
  old?.remove();frame.classList.remove('warming');close.hidden=false;
 },16000);
}
function revealFlight(){
 const frame=flightRoom.querySelector('iframe.current');
 if(!frame)return;
 clearTimeout(flightFallback);
 flightRoom.querySelector('button')?.remove();
 const old=flightRoom.querySelector('iframe.leaving');
 frame.classList.remove('warming');frame.focus();
 if(old)setTimeout(()=>old.remove(),520);
}
for(const id of ['pxSkyTour','pxFlight'])ui(id).addEventListener('click',startFlight);
flightRoom.oncancel=e=>{e.preventDefault();leaveFlight()};
addEventListener('message',e=>{
 if(!flightWindow||e.origin!==location.origin||e.source!==flightWindow)return;
 if(e.data?.type==='px:guide'&&flightRoom.querySelector('iframe.current')?.src.includes('/universe.html')){
  const {target,phase,facts,ring}=e.data;
  const key=Object.keys(flightStars).find(k=>flightStars[k]===target)||target;
  if(!flightKeys.has(key)&&!['solar','milkyway','hip32349','hip71683','hip91262'].includes(key))return;
  window.dispatchEvent(new CustomEvent('px:flight-guide',{detail:{key,phase,facts,ring}}));
 }else if(e.data?.type==='px:flight-ready'){
  revealFlight();
 }else if(e.data?.type==='px:return')leaveFlight(e.data.target);
});
