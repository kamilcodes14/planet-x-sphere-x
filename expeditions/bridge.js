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
 // Browsing never starts an expedition. The same explicit action is used
 // on a data card and in a SpaceMind suggestion.
 const labels={moon:'Visit Artemis Base',mars:'Explore Jezero Crater',earth:'Land on Earth',mercury:'Visit Mercury',venus:'Deploy the Venus probe',
  jupiter:'Visit Jupiter station',saturn:'Dock at Saturn',neptune:'Dock at Neptune',uranus:'Dock at Uranus',europa:'Explore Europa’s ice',titan:'Visit Titan',enceladus:'Visit Enceladus',pluto:'Visit Pluto',
  blackhole:'Observe Sagittarius A*',planetx:'Visit hypothetical Planet X'};
 window.pxOffer=k=>labels[k]||(keys.has(k)?(arrive(k)?'Survey from orbit':'Start a flyby'):flightKeys.has(k)?'Explore in 3D':'');
 window.pxVisitBody=k=>{
  if(flightRoom.open&&!flightRoom.querySelector('iframe.current[src*="universe.html"]'))return;
  if(keys.has(k))openField(k);
  else if(flightKeys.has(k))openUniverse(k);
 };
 ui('pxVisit').onclick=()=>window.pxVisitBody(selected);
 const updateOffer=k=>{
  const offer=window.pxOffer(k);
  ui('pxVisit').hidden=!offer;
  ui('pxVisit').textContent=offer+'  →';
  const d=catalogue[k];
  ui('pxSummary').textContent=k==='planetx'?'Hypothetical · illustrative model':
   (d?.g==='Exoplanet'?'Exoplanet · artist’s model':d?.r?'Radius · '+d.r.toLocaleString('en-US')+' km':d?.ly?'Estimated distance · '+d.ly.toLocaleString('en-US')+' ly':d?.g||'');
  brief(!!offer);
 };
 function brief(on){
  details.classList.toggle('brief',on);
  ui('pxReadout').textContent=on?'More data':'Less data';
  ui('pxReadout').setAttribute('aria-expanded',String(!on));
 }
 ui('pxReadout').onclick=()=>brief(!details.classList.contains('brief'));
 ui('pxMore').addEventListener('click',()=>{if(!details.hidden)brief(false)});
 const selectFocus=focus;
 focus=function(k){
  if(!objects[k])return;
  selectFocus(k);updateOffer(k);
  window.dispatchEvent(new CustomEvent('px:focus',{detail:k}));
 };
 updateOffer('earth');
 const box=ui('pxDrawer'),tools=ui('pxTools');
 for(const id of ['pxSpeed','pxDate','pxNow','pxHome','lightLaunch','gravityLaunch'])if(ui(id))box.append(ui(id));
 function drawer(open){box.hidden=!open;tools.setAttribute('aria-expanded',String(open))}
 tools.onclick=()=>drawer(box.hidden);
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!tools.contains(e.target))drawer(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)});
 box.addEventListener('click',e=>{if(e.target.closest('button'))drawer(false)});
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
