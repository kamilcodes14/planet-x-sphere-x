const $=id=>document.getElementById(id),canvas=$('space');
const {objects,route,km,AU}=atlas,items=Object.values(objects);
const fly=createNavigator(THREE,atlas);
const motion=matchMedia('(prefers-reduced-motion:reduce)'),touch=matchMedia('(pointer:coarse)');
let dirty=true,cosmos,paused=false,auto=false,dwell=0,showNames=true;
const held=new Set(),pointers=new Map();
try{
 cosmos=createCosmos(canvas,atlas,fly,()=>dirty=true);
 cosmos.resize();
}catch(error){
 $('status').hidden=false;$('status').textContent=error.message;throw error;
}
const num=x=>Math.round(x).toLocaleString('en-US');
function unit(d){
 if(d<.05*AU)return num(d/km)+' km';
 if(d<.03)return (d/AU).toLocaleString('en-US',{maximumFractionDigits:2})+' AU';
 if(d>=1e6)return +(d/1e6).toPrecision(4)+' million ly';
 return d.toLocaleString('en-US',{maximumFractionDigits:d>100?0:2})+' ly';
}
function descriptor(o){
 if(o.id==='planetx')return 'Illustrative model';
 if(o.diameter)return num(o.diameter)+' km mean diameter';
 if(o.id==='solar')return 'Sun and eight planets';
 if(o.id==='milkyway')return 'Home of the Sun in the Orion Arm';
 if(o.id==='blackhole')return '4.297 million solar masses';
 return '≈ '+(o.ly>=100?unit(Math.round(o.ly)):unit(o.ly))+' from Earth';
}
const stamp=atlas.utc?atlas.utc.slice(0,19).replace('T',' ')+' UTC':'27 Dec 2026 · 00:00 TDB';
$('epoch').textContent='Solar System snapshot · '+stamp;
const categories={planetx:'Hypothetical planet',sun:'G-type star',earth:'Terrestrial planet',moon:'Natural satellite',mercury:'Terrestrial planet',mars:'Terrestrial planet',venus:'Terrestrial planet',jupiter:'Gas giant',saturn:'Gas giant',neptune:'Ice giant',uranus:'Ice giant',solar:'Planetary system',milkyway:'Barred spiral',blackhole:'Supermassive black hole',sirius:'Sirius A',alpha:'Sun-like star',vega:'A-type star',betelgeuse:'Red supergiant'};
const facts={
 planetx:'Planet X is a hypothesis. This invented world uses the original observatory artwork. Its size, orbit and location are illustrative.',
 earth:'Sunlight catches the cloud cover above the oceans. Orbit to the night side to find the lights of cities. The Moon’s average distance is about 60 Earth radii.',
 saturn:'Saturn’s rings are made largely of water ice. The dark Cassini Division separates the two main bright rings. Drag to see the ring plane edge-on.',
 solar:'Orbit lines approximate two-body paths from the positions and velocities at the displayed time. The Sun is about 30 astronomical units from Neptune.',
 milkyway:'The Sun is in the Orion Arm, about 27,000 light-years from the Galactic Centre. Look for the Sun marker to fly back to our star. The exterior uses an artist’s reconstruction.',
 blackhole:'Sagittarius A* lies about 27,000 light-years away. The model traces light in a non-rotating spacetime and simulates the Doppler shift of hot orbiting gas. The bright disk is illustrative.',
 andromeda:'The nearby Andromeda Galaxy is about 2.5 million light-years away. This reconstruction uses a GALEX ultraviolet mosaic to trace sites of young, hot stars.',
 whirlpool:'A spiral arm stretches toward NGC 5195, Whirlpool’s smaller companion. Look across the disk to see the dust lane and the central bulge.',
 sun:'This colourised surface illustrates activity on the Sun. It does not show present solar conditions.',
 orion:'Radiation from young stars in the Trapezium lights the Orion Nebula. Fly inside to explore the cavities and filaments of this stellar nursery.',
 crab:'The expanding remains of a supernova observed in 1054 surround a rapidly spinning pulsar.',
 redspider:'A hot dying star drives winds into two lobes of gas. Orbit to see the depth of the glowing shells.',
 trifid:'Dark dust lanes divide this cloud into its characteristic three lobes. Reflected starlight gives the nearby cloud its cooler blue colour.'
};
function mini(o){
 const a=document.createElement('i');
 a.className='mini'+(o.type==='world'?' mini-planet':'');
 if(o.id==='planetx')a.style.background='radial-gradient(at 30% 25%,#e0fbff,#728dde 53%,#121832)';
 else if(o.type==='world'||o.type==='cloud'){
  a.style.backgroundImage='url("icons/'+o.id+'.jpg")';
 }else{
  a.style.background=o.type==='lens'?'radial-gradient(#000 37%,#ffc36b 46%,#693318 56%,#110e11 75%)':o.type==='system'?'radial-gradient(#ffdc82 12%,#0c1729 20% 32%,#7293b5 36%,#081526 41% 54%,#8aaccd 59%,#0b1826 64%)':'radial-gradient(white,#'+(o.color||0x8ddcfe).toString(16)+' 32%,#253950 76%)';
 }
 return a;
}
function shortName(o){return o.name.replace(' Galaxy','').replace(' Nebula','')}
for(const id of route){
 const o=objects[id],b=document.createElement('button');b.dataset.id=id;
 b.append(mini(o),shortName(o));b.onclick=()=>visit(id);$('rail').append(b);
}
const buttons=new Map();
for(const o of items){
 const b=document.createElement('button');b.textContent=o.name;b.hidden=true;
 b.onclick=()=>visit(o.id);buttons.set(o,b);$('marks').append(b);
}
function library(){
 const query=$('query').value.toLowerCase().trim();
 const matches=items.filter(o=>[o.id,o.name,o.group,o.number,o.id==='saturn'?'rings ring dive':o.type==='minor'?'asteroid belt main belt':'',categories[o.id],o.type==='lens'?'black hole sagittarius a*':'',o.id==='milkyway'?'orion arm home':''].join(' ').toLowerCase().includes(query));
 $('choices').replaceChildren();
 for(const group of ['Solar System','Main belt','Stars','Milky Way','Nebulae','Galaxies']){
  const groupItems=matches.filter(o=>o.group===group);if(!groupItems.length)continue;
  const label=document.createElement('h3');label.textContent=group;$('choices').append(label);
  for(const o of groupItems){
   const b=document.createElement('button'),small=document.createElement('small');
   small.textContent=o.number||categories[o.id];b.append(mini(o),o.name,small);
   b.classList.toggle('active',o===fly.target);b.onclick=()=>visit(o.id,o.ring&&/ring/i.test(query)?'rings':'orbit');$('choices').append(b);
  }
 }
 if(!matches.length)$('choices').innerHTML='<p>No matching destinations</p>';
}
function panel(id){
 for(const el of document.querySelectorAll('.panel'))el.hidden=el.id!==id||!el.hidden;
 $('pick').setAttribute('aria-expanded',String(!$('library').hidden));
 if(!$('library').hidden){$('query').value='';library();$('library').scrollTop=0;$('query').focus()}
}
function refresh(){
 const o=fly.target,travel=fly.travel,active=travel||auto;
 $('title').textContent=o.name;
 $('expedition').textContent=o.type==='lens'||o.type==='star'||o.id==='sun'?'Start flyby':['moon','earth','mars','mercury','pluto','europa','titan','enceladus'].includes(o.id)?'Land now':o.id==='venus'?'Deploy probe':'Dock now';
 $('expedition').hidden=!(o.type==='star'||o.type==='lens'||o.type==='world');
 const ringView=fly.view==='rings';
 $('localFlight').hidden=!(o.ring||o.type==='minor'||o.id==='solar'||o.id==='mars'||o.id==='jupiter');
 $('localFlight').textContent=o.ring?(ringView?'Leave rings':'Fly through rings'):o.type==='minor'?'Next flyby':'Main belt';
 document.title=o.name+' · Planet X';
 $('eyebrow').textContent=travel?(paused?'Flight paused':'Approaching'):fly.free?'Free flight':o.group;
 $('meta').textContent=(categories[o.id]||o.number)+'  ·  '+descriptor(o);
 if(ringView)$('meta').textContent='A ring · Simulated ice particles · Co-orbiting camera';
 if(o.type==='minor')$('meta').textContent+=' · Illustrative relief';
 $('free').querySelector('span').textContent=fly.free?'Exit flight':o.type==='cloud'?'Fly inside':'Free flight';
 $('journey').querySelector('span').textContent=active?(paused?'Resume':auto?'Pause journey':'Pause flight'):'Start journey';
 $('playIcon').setAttribute('d',active&&!paused?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 4v16l14-8Z');
 $('steer').hidden=!fly.free;
 $('hint').textContent=fly.free?(touch.matches?'Drag to look · Hold arrows to fly':'WASD to move  ·  Q / E for height  ·  Shift for speed'):'';
 for(const b of $('rail').children){
  b.classList.toggle('active',b.dataset.id===o.id);
  if(b.dataset.id===o.id)b.scrollIntoView({inline:'center',block:'nearest',behavior:motion.matches?'instant':'smooth'});
 }
 $('factName').textContent=o.name;
 $('factText').textContent=facts[o.id]||(o.type==='cloud'?'This reconstruction uses the light in a telescope image to estimate where to place stars and gas. Depth and viewing angle are illustrative.':o.type==='star'?'The position comes from the stellar catalogue. Radius, colour and surface texture are approximate.':'The Sun lights this globe at the snapshot time. The map shows illustrative surface detail.');
 if(o.type==='minor')$('factText').textContent=o.name+' orbits the Sun between Mars and Jupiter. Its size and position are based on the catalogue. The relief and craters are procedural illustrations. Main-belt asteroids are generally millions of kilometres apart.';
 if(ringView)$('factText').textContent+=' The near view samples a small co-orbiting patch of the A ring. The individual particle positions, rotation rates and relative motions are illustrative. Use the flight controls to move among the particles.';
 $('angles').hidden=o.type!=='cloud';
 const notes=[];
 if(o.type==='minor')notes.push(o.referenceOnly?'Catalogue reference epoch · 27 Dec 2026 TDB':'Snapshot · '+stamp);
 if(o.type==='cloud')notes.push('3D reconstruction. Depth, field extent and individual star positions are approximate.');
 if(o.id==='orion')notes.push('The cluster parallax gives 414 ± 7 parsecs, about 1,350 light-years.');
 if(o.id==='betelgeuse')notes.push('This stellar model estimates 168 parsecs (−15 / +27). Other distance estimates differ.');
 if((o.type==='world'&&!o.hypothetical)||o.type==='system')notes.push('Snapshot · '+stamp);
 if(o.credit)notes.push(o.credit);
 $('sourceText').textContent=notes.join(' ');
 $('sourceLink').href=o.source||(o.type==='world'?'./PLANETS.md':'./SKY.md');
 $('telescope').hidden=!['cloud','lens'].includes(o.type)||o.id==='milkyway'||o.id==='andromeda';
 $('telescope').href='./#'+o.id;$('telescope').textContent=o.type==='lens'?'Observatory':'Telescope';
}
function updateLabels(){
 const p=fly.pos,solar=p.length()/AU,w=innerWidth,h=innerHeight;
 const close=['minor','world'].includes(fly.target.type)&&fly.target.range<fly.target.r*28;
 const marks=[];
 for(const [o,b] of buttons){
  b.hidden=true;
  if(close||!showNames||o.type==='system')continue;
  const d=o.range;
  const main=o===fly.target;
  // The selected object's name already appears in the flight controls.
  // Keep its image clear across portrait and landscape camera distances.
  if(main&&o.type==='cloud'&&d*Math.min(1,w/h)<o.r*5)continue;
  const inFrame=main&&(fly.travel||fly.free)&&d>o.r*8;
  const local=['minor','world'].includes(o.type)&&solar<140&&solar>.08&&d>o.r*1000&&d<Math.max(.01,solar*6)*AU;
  const stars=o.type==='star'&&p.length()>.018&&p.length()<250&&d>o.r*24;
  const home=o.id==='sun'&&p.length()>=140*AU&&p.length()<380000;
  const deep=o.type==='cloud'&&d>5*o.r&&p.length()>120&&d<Math.max(1200,4*p.length())&&(o.model<3||p.length()<30000);
  const core=o.id==='blackhole'&&p.length()>6500&&d>1&&d<320000;
  if(!inFrame&&!local&&!stars&&!home&&!deep&&!core)continue;
  const pos=o.pos.clone().sub(p).setLength(1).project(cosmos.camera);
  const x=(pos.x+1)*w/2,y=(1-pos.y)*h/2;
  if(pos.z>1||x<16||x>w-88||y<80||y>h-145)continue;
  marks.push({x,y,o,b,priority:main?0:home?1:core?2:3});
 }
 const shown=[];
 for(const {b,x,y,o,priority} of marks.sort((a,b)=>a.priority-b.priority)){
  if(shown.some(r=>Math.abs(r.x-x)<118&&Math.abs(r.y-y)<24))continue;
  b.style.left=x+'px';b.style.top=y+'px';b.hidden=false;b.classList.toggle('primary',priority<2);
  b.textContent=o.id==='sun'&&p.length()>3000?'Sun · Orion Arm':o.name;
  shown.push({x,y});
 }
}
let arrivalTarget=null;
function visit(id,view='orbit',guided=false,instant=false,arrive=false){
 const o=Object.hasOwn(objects,id)?objects[id]:objects.earth;
 arrivalTarget=arrive&&!instant&&!guided&&view==='orbit'&&o.type==='world'&&o.id!=='sun'&&Object.hasOwn(objects,id)?o:null;
 auto=guided;paused=false;dwell=0;dirty=true;held.clear();panel();
 cosmos.prepare(o);fly.move(o,view,instant||(!guided&&motion.matches));
 const routeId=view==='rings'?'rings':o.id;
 if(location.hash!=='#'+routeId)history.replaceState(null,'','#'+routeId);
 refresh();
}
function manual(){
 arrivalTarget=null;
 if(fly.travel){
  // Preserve the pose. Only use metre-scale controls once we reach the ring patch.
  if(fly.view==='rings'&&fly.pos.distanceTo(fly.target.ring.origin)>=km*.8){
   fly.view='orbit';
   history.replaceState(null,'','#'+fly.target.id);
  }
  fly.travel=null;fly.free=true;
  paused=auto=false;refresh();
 }
 if(paused||auto||fly.free!==!$('steer').hidden){
  paused=auto=false;refresh();
 }
 dirty=true;
}
function freeFlight(){
 if(fly.free){visit(fly.target.id,'orbit',false,false,false);return}
 if(fly.target.type==='cloud'){visit(fly.target.id,'inside');return}
 manual();fly.free=true;refresh();
}
function jump(by,guided=false){
 const i=route.indexOf(fly.target.id);
 visit(route[i<0?(by<0?route.length-1:0):(i+by+route.length)%route.length],'orbit',guided);
}
function play(){
 if(!fly.travel&&!auto){
  if(fly.target.id==='earth'&&!fly.free)jump(1,true);
  else visit('earth','orbit',true);
 }else{paused=!paused;dirty=true;refresh()}
}
$('localFlight').onclick=()=>{
 const o=fly.target;
 if(o.ring)return visit('saturn',fly.view==='rings'?'orbit':'rings',false,false,false);
 const belt=items.filter(i=>i.type==='minor');
 visit(belt[(belt.indexOf(o)+1)%belt.length].id);
};
$('expedition').onclick=()=>{
 const key=fly.target.id;
 if(window.parent!==window)window.parent.postMessage({type:'px:expedition',target:key,region:window.frameElement?.dataset.arrival===key?window.frameElement.dataset.region:''},location.origin);
 else location.href='./#expedition-'+({alpha:'hip71683',sirius:'hip32349',vega:'hip91262'}[key]||key);
};
$('pick').onclick=()=>panel('library');$('help').onclick=()=>panel('about');
$('detail').onclick=()=>panel('facts');
$('query').oninput=library;
$('query').onkeydown=e=>{if(e.key==='Enter')$('choices').querySelector('button')?.click()};
for(const b of document.querySelectorAll('.close'))b.onclick=()=>panel();
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>visit(fly.target.id,b.dataset.view,false,false,false);
$('names').onclick=()=>{showNames=!showNames;$('names').setAttribute('aria-pressed',showNames);dirty=true};
$('journey').onclick=play;$('free').onclick=freeFlight;
$('center').onclick=()=>visit(fly.target.id,'orbit',false,false,false);
$('prev').onclick=()=>jump(-1);$('next').onclick=()=>jump(1);
$('screen').hidden=!document.fullscreenEnabled;
$('screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
function dolly(by){manual();fly.zoom=THREE.MathUtils.clamp(fly.zoom+by,-4,4)}
$('plus').onclick=()=>dolly(-.62);$('minus').onclick=()=>dolly(.62);
canvas.addEventListener('wheel',e=>{e.preventDefault();dolly(THREE.MathUtils.clamp(e.deltaY*(e.deltaMode? .065:.0027),-.62,.62))},{passive:false});
canvas.onpointerdown=e=>{
 panel();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
};
canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);dirty=true};
canvas.onpointermove=e=>{
 const old=pointers.get(e.pointerId);if(!old)return;
 const next=new THREE.Vector2(e.clientX,e.clientY);
 if(pointers.size>1){
  const other=[...pointers.values()].find(p=>p!==old);
  dolly(Math.log(Math.max(1,old.distanceTo(other))/Math.max(1,next.distanceTo(other))));
 }else{
  manual();fly.turn((next.x-old.x)*.005,(next.y-old.y)*.005);
 }
 old.copy(next);
};
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);manual();held.add(b.dataset.key)};
 b.onlostpointercapture=()=>held.delete(b.dataset.key);
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Escape'){
  if(document.querySelector('.panel:not([hidden])')){e.preventDefault();panel()}
  else if(fly.travel||auto){e.preventDefault();manual()}
  else if(fly.free){e.preventDefault();visit(fly.target.id,'orbit',false,false,false)}
  return;
 }
 if(e.target.tagName==='INPUT')return;
 if(e.code==='Slash'){e.preventDefault();panel('library')}
 if(e.code==='ArrowRight')jump(1);
 if(e.code==='ArrowLeft')jump(-1);
 if(e.code==='Space'&&(fly.travel||auto||e.target.tagName!=='BUTTON')){e.preventDefault();if(!e.repeat)play()}
 if(e.code==='KeyL')$('names').click();
 if(e.code==='KeyR')$('center').click();
 if(e.code==='KeyF'&&!e.repeat)freeFlight();
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){
  manual();held.add(e.code);
  if(!fly.free&&!['KeyW','KeyS','ShiftLeft','ShiftRight'].includes(e.code)){fly.free=true;refresh()}
 }
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>{held.clear();pointers.clear()});
window.addEventListener('hashchange',()=>location.hash==='#rings'?visit('saturn','rings'):visit(location.hash.slice(1)));
window.addEventListener('resize',()=>{
 cosmos.resize();
 if(!fly.travel&&!fly.free&&fly.view==='orbit'&&Math.abs(fly.zoom)<.001)fly.move(fly.target,'orbit',true);
 dirty=true;
});
let last=0,lastRender=0,refine=false,anim=false,heavy=false;
function loop(t){
 requestAnimationFrame(loop);
 const dt=Math.min(.25,Math.max(.001,(t-last)*.001));last=t;
 const inTransit=!!fly.travel&&!paused;
 if(!paused&&(fly.travel||Math.abs(fly.zoom)>.00001)){
  fly.step(dt);dirty=true;
  if(inTransit&&!fly.travel){refresh();dwell=2.7}
 }
 if(arrivalTarget&&!fly.travel&&!paused&&fly.target===arrivalTarget){
  arrivalTarget=null;$('expedition').click();return
 }
 if(auto&&!paused&&!fly.travel){
  dwell-=dt;
  if(dwell<1.8&&route.indexOf(fly.target.id)<route.length-1)cosmos.prepare(objects[route[route.indexOf(fly.target.id)+1]]);
  if(dwell<=0){
   if(fly.target.id===route.at(-1)){auto=false;refresh()}
   else jump(1,true);
  }
 }
 const key=k=>Number(held.has(k));
 if(held.size){
  const d=dt*(key('ShiftLeft')||key('ShiftRight')?6.7:1);
  const z=key('KeyS')-key('KeyW');
  if(fly.free)fly.drive((key('KeyD')-key('KeyA'))*d,(key('KeyE')-key('KeyQ'))*d,z*d);
  else fly.zoom+=z*d*2.3;
  dirty=true;
 }
 const moving=!!(inTransit||held.size||pointers.size||Math.abs(fly.zoom)>.00001);
 if(!dirty&&!(refine&&!moving&&t-lastRender>175)&&!(anim&&!motion.matches&&t-lastRender>(cosmos.software?heavy?800:150:heavy?42:30)))return;
 dirty=false;
 const result=cosmos.render(t,moving,Math.min(.35,(t-lastRender)*.001));
 lastRender=t;refine=moving;anim=result.animate;heavy=result.heavy;
 if(result.settling)dirty=true;
 const target=fly.target;
 const failed=cosmos.clouds.get(target)?.failed;
 $('status').hidden=!failed;
 if(failed)$('status').textContent='This observation did not load. Refresh or choose another destination.';
 $('distance').textContent=target.hypothetical?'Hypothetical · scale unknown':
  (target.type==='cloud'?'Model centre ≈ '+unit(Number(target.range.toPrecision(3))):
   (target.type==='system'?'Camera to Sun  ':'Camera to centre  ')+unit(target.range));
 if(fly.view==='rings'&&!fly.travel){
  const {origin,normal}=target.ring;
  const height=fly.pos.clone().sub(origin).dot(normal)*1000/km;
  $('distance').textContent='Ring plane · '+Math.abs(height).toFixed(1)+' m '+(height>=0?'above':'below')
 }
 $('progress').style.width=(fly.travel?fly.travel.progress*100:0)+'%';
 updateLabels();
}
if(location.hash==='#rings')visit('saturn','rings',false,true,false);
else visit(location.hash.slice(1)||'earth','orbit',false,true);
requestAnimationFrame(loop);

// When launched from the observatory, close this view without navigating
// its parent. The telescope action explicitly selects the current object.
if(window.parent!==window){
 const send=(type,target)=>window.parent.postMessage({type,target},location.origin);
 const guide=$('flightGuide');guide.hidden=false;
 guide.onclick=()=>{
  const phase=fly.travel?'Approaching':fly.free?'Free flight target':'Orbit view';
  window.parent.postMessage({type:'px:guide',target:fly.target.id,phase,ring:fly.view==='rings'&&!fly.travel,facts:$('factText').textContent},location.origin);
 };
 document.querySelector('.leave').onclick=e=>{e.preventDefault();send('px:return')};
 $('telescope').onclick=e=>{e.preventDefault();send('px:return',fly.target.id)};
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.repeat&&!e.defaultPrevented&&e.target.tagName!=='INPUT')send('px:return');
 });
 requestAnimationFrame(()=>{
  send('px:flight-ready');
  const target=window.frameElement?.dataset.arrival;
  if(target==='rings')visit('saturn','rings');
  else if(target&&Object.hasOwn(objects,target))visit(target,'orbit',false,false,true);
 });
}
