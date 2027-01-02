// Open field work within the current observatory so that returning preserves
// the date, camera, research history and anonymous SpaceMind session.
(()=>{
 const keys=new Set(['moon','mars','jupiter','earth','venus','saturn','mercury','uranus','neptune','pluto','europa','enceladus','titan','sun','blackhole','hip32349','hip71683','hip91262','betelgeuse']);
 keys.add('planetx');
 for(const [key,record] of Object.entries(catalogue))if(record.g==='Exoplanet')keys.add(key);
 const arrive=k=>keys.has(k)&&!['sun','hip32349','hip71683','hip91262','betelgeuse','blackhole'].includes(k);
 const route=()=>location.hash.slice(1).match(/^expedition-([a-z0-9]+)$/)?.[1];
 function openField(key,region=''){
  if(!keys.has(key))key='moon';
  const site=key==='mars'&&['jezero','olympus','gale','polar','valles'].includes(region)?'/'+region:'';
  mountFlight('./expeditions.html#'+key+site,'Planet X · Expeditions',{utc:new Date(sim).toISOString()});
 }
 const jump=()=>openField(keys.has(selected)?selected:'moon');
 ui('pxExpedition').onclick=jump;
 ui('pxVisit').onclick=jump;
 const selectFocus=focus;
 // Only explicit destination choices start an arrival. Returning to a
 // target or browsing data from a tour should preserve the orbital view.
 focus=function(k,visit=false){
  selectFocus(k);ui('pxVisit').hidden=!keys.has(k);
  if(visit&&arrive(k)&&!flightRoom.open)openField(k);
 };
 let legacy=false;
 for(const b of document.querySelectorAll('[data-lander]'))b.addEventListener('click',e=>{
  if(legacy)return;
  e.stopImmediatePropagation();openField(b.dataset.lander);
 },true);
 addEventListener('message',e=>{
  if(!flightWindow||e.origin!==location.origin||e.source!==flightWindow)return;
  let {type,target}=e.data||{};
  target=Object.keys(flightStars).find(k=>flightStars[k]===target)||target;
  if(type==='px:excursion'&&keys.has(e.data.from)&&['ceres','rings'].includes(target)){
   openUniverse(e.data.from,target);return
  }
  if(!keys.has(target))return;
  if(type==='px:expedition')openField(target,e.data.region);
  if(type==='px:transfer'){
   const {from,region}=e.data;
   if(!keys.has(from))return;
   // Transfers with a known solar-system position travel through the same
   // epoch as the observatory. Unknown locations use a direct scene change.
   if(from!==target&&arrive(target)&&flightKeys.has(target)&&flightTarget(from)!==target&&
      catalogue[from]?.g!=='Exoplanet'&&from!=='planetx'&&target!=='planetx')
    openUniverse(from,target,region);
   else openField(target,region);
  }
  if(type==='px:classic'&&['moon','mars','jupiter'].includes(target)){
   leaveFlight(target);
   legacy=true;try{ui(target+'Visit').click()}finally{legacy=false}
  }
  if(type==='px:orbit'){
   openUniverse(target);
  }
 });
 flightRoom.addEventListener('close',()=>{
  if(route()&&!flightRoom.open)history.replaceState(null,'',location.pathname+location.search);
 });
 function deepLink(){const k=route();if(keys.has(k))openField(k)}
 addEventListener('hashchange',deepLink);
 addEventListener('load',deepLink,{once:true});
})();
