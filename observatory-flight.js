// Keep the simulation, catalogue, tools, date and research session alive
// while the full-screen flight camera explores a much larger distance range.
const flightRoom=ui('pxFlightRoom');
let flightWindow=null;
const flightStars={hip32349:'sirius',hip71683:'alpha',hip91262:'vega'};
const flightKeys=new Set(['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','planetx','betelgeuse','blackhole','andromeda',...photoKeys]);
function flightTarget(k){
 if(flightKeys.has(k))return k;
 if(Object.hasOwn(flightStars,k))return flightStars[k];
 const parent=catalogue[k]?.parent;
 return flightKeys.has(parent)?parent:'solar';
}
function leaveFlight(target){
 if(!flightRoom.open)return;
 flightRoom.close();
 flightWindow=null;flightRoom.replaceChildren();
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
 const frame=document.createElement('iframe');
 frame.title='Planet X · Universe flight';
 frame.allow='fullscreen';frame.src='./universe.html#'+flightTarget(selected);
 const close=document.createElement('button');
 close.type='button';close.textContent='Back to observatory';close.onclick=()=>leaveFlight();
 flightRoom.replaceChildren(close,frame);flightRoom.showModal();
 flightWindow=frame.contentWindow;
 frame.addEventListener('load',()=>frame.focus(),{once:true});
}
for(const id of ['pxSkyTour','pxFlight'])ui(id).addEventListener('click',startFlight);
flightRoom.oncancel=e=>{e.preventDefault();leaveFlight()};
addEventListener('message',e=>{
 if(!flightWindow||e.origin!==location.origin||e.source!==flightWindow)return;
 if(e.data?.type==='px:flight-ready'){
  flightRoom.querySelector('button')?.remove();
  flightRoom.querySelector('iframe').focus();
 }else if(e.data?.type==='px:return')leaveFlight(e.data.target);
});
