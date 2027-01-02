// First-person expedition client. A scene has one local Cartesian frame, in
// metres. Mission timers and values below are training scenarios.
(()=>{
const $=id=>document.getElementById(id),show=(id,v)=>$(id).hidden=!v;
const {sites,profile,temp,siteOf}=FieldScience,worlds={...FieldScience.worlds,...RemoteWorlds};
const [hash,region]=location.hash.slice(1).split('/');
const key=Object.hasOwn(worlds,hash)?hash:'moon',w=worlds[key],orb=w.orbital;
const id=w.kind||key,site=siteOf(w,key==='moon'?'shackleton':key==='mars'&&(!Object.hasOwn(sites,region)||region==='shackleton')?'jezero':key==='mars'?region:key);
const host=window.parent!==window&&window.frameElement?.id!==undefined;
const notifyHost=(type,target=key)=>{if(host)parent.postMessage({type,target},location.origin)};
function leave(){if(host)notifyHost('px:return');else location.href='./#'+key}
$('back').onclick=$('exit').onclick=leave;
$('launchName').textContent=w.zone;
document.title=w.zone+' · Planet X';
const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>';
const fmt=n=>Math.round(n).toLocaleString('en-US');
const clock=d=>new Date(d).toISOString().slice(0,19).replace('T',' ')+' UTC';
const V=THREE.Vector3,clamp=THREE.MathUtils.clamp;
const stage=$('stage'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.04,30000);
const utc=new Date(window.frameElement?.dataset.utc||Date.now());
const sun=new THREE.DirectionalLight(0xfff5df,1.3),hemi=new THREE.HemisphereLight(0xd8eafa,0xb8a8a0,.6);
const spots={},walls=[],pos=new V(0,0,orb?4.4:19),held=new Set(),stick={x:0,y:0};
const addSpot=(k,label,x,y,z,reach)=>{
 const el=document.createElement('button');el.className='mark';el.hidden=true;
 const span=document.createElement('span');el.append(span,document.createElement('i'));
 $('markers').append(el);el.onclick=()=>approach(k);
 spots[k]={k,label,p:new V(x,y,z),el,span,reach};
};
const block=(x,z,X,Z,on)=>walls.push({x,z,X,Z,on});
const storage='px-expedition-3/'+key+'/'+site.id;
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const copilot=makeCopilot({get,save,toast});
let survival=get('px-survival')===true;
const empty=()=>({done:[],notes:[],oxygen:100,charge:100,dose:0,elapsed:0,failure:false});
let state=get(storage)||empty();
const done=k=>state.done.includes(k);
const storeState=()=>save(storage,state);
addEventListener('pagehide',storeState);
const tasks=orb?[
 ['scan','Scan '+w.name],['shield','Activate shielding'],['probe',w.station],['repair','Service the exterior array']
]:[
 ['sample',w.station],['station','Deploy field instruments'],['lab','Analyze the sample'],['power','Restore array power'],
 ['oxygen',id==='mars'?'Produce oxygen':'Check life support'],['antenna','Send the survey report']
];
if(id==='mars')tasks.splice(4,0,['greenhouse','Tune the grow lights']);
if(id==='moon')tasks.splice(3,0,['vault','Extract water from the lunar core']);
const next=()=>tasks.find(([k])=>!done(k));
let yaw=0,pitch=orb?.11:.04,up=0,lift=0,speed=0,t=0,driving=false,storm=false,mode='',lock=false,pin='',nearby='',progress=0,paused=false;
let zoomed=false;
let voyage,renderer,land,base,fx,env,low,view,blankTimer,roverYaw=0,history=[],pending=false,walked=0,selectedPanel='';
const live=()=>!mode&&!lock&&$('sheet').hidden;
function toast(s,ms=3300){clearTimeout(blankTimer);$('notice').textContent=s;show('notice',true);blankTimer=setTimeout(()=>show('notice',false),ms)}
function transfer(text,fn){
 if(lock)return;
 lock=true;held.clear();close();$('blackout').textContent=text;
 show('blackout',true);setTimeout(()=>{fn();lock=false;show('blackout',false);renderHUD()},560);
}
function setView(x,z,angle=0,tilt=.03){
 magnify(false);
 pos.set(x,0,z);yaw=angle;pitch=tilt;speed=up=lift=0;
}
function aim(p){yaw=Math.atan2(pos.x-p.x,pos.z-p.z);pitch=clamp(Math.atan2(p.y-pos.y-1.66,Math.hypot(pos.x-p.x,pos.z-p.z)),-.6,.6)}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<620?76:65;camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.6,Math.sqrt((low?550000:2300000)/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
}
function init(){
 renderer=new THREE.WebGLRenderer({canvas:stage,antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.outputEncoding=THREE.sRGBEncoding;
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 low=innerWidth<750||!!(ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 sun.position.set(-28,21,17);sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048);
 Object.assign(sun.shadow.camera,{near:.2,far:500,left:-36,right:36,top:36,bottom:-36});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00009;sun.shadow.normalBias=.026;
 scene.add(sun,hemi,sun.target);resize();addEventListener('resize',resize);
 env={scene,camera,renderer,id,site,utc,low,pad:new V(14,.154,21),lights:{sun,hemi},addSpot,block,height:()=>0};
 env.people=makePeople(env);
 if(orb){base=makeOrbital(env)}
 else{
  land=makeTerrain(env);env.height=land.height;
  base=makeHabitat(env);fx=makeActivities(env);
  addSpot('sample',w.station,-31,env.height(-31,-32)+1.45,-32,4);
  addSpot('station','Field instruments',34,env.height(34,-21)+1.65,-21,4);
  Object.assign(base.stand,{sample:[-31,-29.8],station:[34,-18.8]});
  block(-31.7,-32.7,-30.3,-31.3);block(33.3,-21.7,34.7,-20.3);
  roverYaw=base.rover.rotation.y;
 }
 for(const k of state.done)base.interact(k,true);
 fx?.deploy(done('station'));fx?.drill(done('sample'));
 voyage=makeVoyage(env,{w,key,base,land,fx,$,show,held,stick,close,sheet,p,row,primary,datum,h,toast,get,save,transfer,icon,host,link,regions,destinations,
  fly:()=>voyage.depart(()=>notifyHost('px:orbit'),'3D flight'),
  follow:()=>follow,
  callout:message=>copilot.callout(message),
  forgetSurveys:forgetReplies,
  rest:()=>{state.oxygen=100;storeState()},
  returnToField:()=>{
   pin='';driving=false;mode='';stage.focus();
   if(orb)setView(0,4.4,0,.11);
   else setView(...env.people.spawn());
   pos.y=env.height(pos.x,pos.z);
   renderHUD();
  }
 });
 configure();inputs();renderHUD();
 step(0);
 show('loader',false);requestAnimationFrame(()=>notifyHost('px:flight-ready'));
}
function configure(){
 $('world').textContent=w.name;
 $('mode').classList.toggle('danger',survival);$('mode').querySelector('span').textContent=survival?'Survival':'Explore';
 $('worlds').onclick=destinations;$('help').onclick=()=>voyage.active()?voyage.guide():help();$('mode').onclick=rules;
 $('mapButton').onclick=()=>voyage.active()?voyage.menu():navigation();$('log').onclick=()=>voyage.active()?voyage.manifest():journal();$('mind').onclick=assistant;
 $('close').onclick=$('curtain').onclick=close;
 $('classic').textContent=orb?'Emergency escape':'Original lander';
 show('classic',host&&['mars','moon','jupiter'].includes(key));$('classic').onclick=()=>notifyHost('px:classic');
 show('flight',host);
 $('flight').onclick=()=>voyage.depart(()=>notifyHost('px:orbit'),'3D flight');
 $('main').onclick=action;$('objective').onclick=()=>mode?probeHelp():approach(pin||next()?.[0]);
 $('shipButton').onclick=()=>{
  if(mode)return toast('Finish the instrument run before boarding.');
  if(survival&&!orb&&nearby!=='lander')return approach('lander');
  driving=false;voyage.board()
 };
 $('jump').onclick=jump;
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Full screen unavailable'));
 show('full',document.fullscreenEnabled);
 $('camera').onclick=()=>{
  draw();stage.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');
  a.download='Planet-X-'+key+'-'+Date.now()+'.jpg';a.href=URL.createObjectURL(blob);
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)},'image/jpeg',.95);
 };
 $('secondary').onclick=()=>{
  if(mode)return finishProbe(false);
  if(driving){exitRover();return}
  if(id==='mars')toggleStorm();
  else if(id==='moon')lookEarth();
  else if(orb)approach('probe');
  else if(['europa','titan'].includes(id))startProbe();
  else approach('rover');
 };
}
function complete(k,note){
 if(!done(k))state.done.push(k);
 state.notes=state.notes.filter(n=>n.label!==spots[k]?.label);
 state.notes.unshift({text:note,label:spots[k]?.label||k,at:Math.round(state.elapsed)});
 if(pin===k)pin='';
 if(k==='station')fx?.deploy(true);
 if(k==='sample')fx?.drill(true);
 base.interact(k,true);voyage?.collect(k,note);storeState();renderHUD();
}
function meters(p){return Math.hypot(p.x-pos.x,p.z-pos.z)}
function blocked(x,z,car=driving){
 if(orb?(Math.abs(x)>5.2||z<-.5||z>14.7||(z>7.7&&Math.abs(x)>1.45)):Math.hypot(x,z)>320)return true;
 if(fx?.wet(x,z))return true;
 const r=car?1.65:.22;
 if(!orb&&!car&&Math.hypot(x-base.rover.position.x,z-base.rover.position.z)<1.72)return true;
 return walls.some(b=>x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r&&(!b.on||b.on()));
}
function nearest(){
 const indoor=base.inside(pos.x,pos.z);
 let best=Infinity,k='';
 for(const s of Object.values(spots)){
  s.d=meters(s.p);
  s.hidden=orb?(s.k==='repair'&&indoor||s.k!=='airlock'&&s.k!=='repair'&&!indoor):
    indoor!==['hatch','lab','greenhouse','command','crew','medical','oxygen','vault'].includes(s.k);
  if(s.hidden||s.d>s.reach||driving&&!['sample','station','antenna','power','lander'].includes(s.k))continue;
  const dot=(pos.x-s.p.x)*Math.sin(yaw)+(pos.z-s.p.z)*Math.cos(yaw);
  const score=s.d-(dot/Math.max(.01,s.d))*1.15-(pin===s.k?1.3:0);
  if(score<best){best=score;k=s.k}
 }
 nearby=k;
}
function labels(){
 const list=[],edge=innerWidth<640?54:86;
 for(const s of Object.values(spots)){
  s.el.hidden=true;
  if(s.hidden||mode||driving&&s.k==='rover'||s.k===nearby)continue;
  // Far markers behind the habitat belong on the map, not over the windows.
  if(!orb&&s.d>30&&s.k!==pin&&pos.z>4&&s.p.z<0)continue;
  const p=s.p.clone().project(camera);
  if(p.z<0||p.z>1||p.x<-1||p.x>1)continue;
  const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
  if(x<edge||x>innerWidth-edge||y<innerHeight*.21||y>innerHeight*.73)continue;
  list.push({x,y,s,rank:s.k===pin?-10:s.k===nearby?-8:s.k===next()?.[0]?-5:s.d})
 }
 const shown=[];
 for(const a of list.sort((a,b)=>a.rank-b.rank)){
  if(shown.length>=(innerWidth<680?2:4)||shown.some(p=>Math.abs(p.x-a.x)<164&&Math.abs(p.y-a.y)<57))continue;
  const {s,x,y}=a;
  s.el.hidden=false;s.el.style.left=x+'px';s.el.style.top=y+'px';s.el.classList.toggle('pinned',s.k===pin||s.k===next()?.[0]);
  s.span.textContent=s.label+(s.d>4?'  ·  '+fmt(s.d)+' m':'');
  shown.push(a);
 }
}
function values(rows){
 const v=$('values');
 const tag=JSON.stringify(rows);if(v.dataset.tag===tag)return;v.dataset.tag=tag;
 v.replaceChildren(...rows.map(([k,x])=>{const el=document.createElement('div');const a=document.createElement('b'),b=document.createElement('span');a.textContent=x;b.textContent=k;el.append(a,b);return el}));
}
const actions={vault:'Extract ice',hatch:'Suit up & exit',probe:'Deploy probe',scan:id==='jupiter'?'Sound storm':'Scan spectrum',shield:'Raise shield',airlock:'Enter base',antenna:'Use relay',lander:'Board lander',station:'Deploy sensors',sample:'Collect sample',lab:'Analyze sample',rover:'Drive rover',repair:'Repair array'};
const scanName={remote:'Start survey',blackhole:'Run clock test',earth:'Start Earth scan',sun:'Launch solar probe',star:'Scan starlight',venus:'Launch aerostat',europa:'Launch sub',titan:'Fly drone'};
function renderHUD(){
 if(!base||voyage?.active())return;
 nearest();
 const indoor=base.inside(pos.x,pos.z);
 const focus=spots[pin]||spots[next()?.[0]],alert=survival&&(state.oxygen<18||state.charge<15||state.dose>80||state.failure);
 const title=mode?w.station:driving?'Surface rover':!indoor&&orb?'Exterior array':indoor&&!orb?(nearby&&nearby!=='hatch'?spots[nearby].label:'Habitat'):w.zone;
 $('base').textContent=title;
 $('area').textContent=mode?'Simulated telemetry':orb?(indoor?'Observation deck':'Tethered EVA')+'  /  '+w.name:site.name+'  /  '+(indoor?'Pressurized':'Surface');
 const desired=focus?focus.label+'  ·  '+fmt(focus.d)+' m':'Survey complete · View mission';
 $('objective').innerHTML=icon(mode?'wave':'pin')+(mode?(paused?'Paused · ':rate>1?'Receiving 4× · ':'Receiving · ')+Math.round(progress*100)+'%':desired);
 $('location').textContent=mode?'Remote instruments':survival?'Survival · simulated':orb?'Orbital simulation':(land.meta.dem+'  /  '+(land.meta.daylight?'Daylight view':'Field view'));
 const o=Math.ceil(state.oxygen),c=Math.ceil(state.charge);
 values(mode?profile(id,progress):survival?[['Suit O₂',o+'%'],['Power',c+'%'],['Exposure',Math.round(state.dose)+'%']]:
  orb?[['Shield',done('shield')?'ON':'OFF'],['Array',done('repair')?'Online':'Standby'],['Link',done('probe')?'Saved':'Ready']]:
  [['Gravity',w.g+' m/s²'],[indoor?'Habitat':'Model T',indoor?'294 K':temp[id]+' K'],driving?['Speed',Math.round(Math.abs(speed)*3.6)+' km/h']:['Suit O₂','∞']]);
 $('count').textContent=tasks.filter(([k])=>done(k)).length+'/'+tasks.length;
 const btn=mode?(paused?'Resume':'Pause'):driving&&!nearby?'Exit rover':nearby==='airlock'&&orb?(indoor?'Go on EVA':'Re-enter station'):
   nearby==='probe'?(scanName[id]||'Launch probe'):nearby?actions[nearby]||spots[nearby].label:orb?(id==='remote'?'Go to telescope':'Go to probe'):indoor?'Navigate':'Enter base';
 if($('main').dataset.action!==btn){$('main').dataset.action=btn;$('main').innerHTML=btn+icon('arrow')}
 const other=mode?'Abort':driving?'Exit rover':id==='mars'?(storm?'Clear storm':'Dust storm'):id==='moon'?(zoomed?'Leave 5× view':'Find Earth'):orb?(id==='remote'?'Survey deck':'Probe deck'):scanName[id]||'Drive rover';
 show('secondary',other!==btn&&!(id==='moon'&&indoor)&&!(orb&&nearby==='probe'&&!mode));$('secondary').textContent=other;
 show('personView',!voyage.active()&&!orb&&!mode&&!driving&&!indoor&&!zoomed);
 $('personView').textContent=follow?'Helmet':'Follow';
 show('jumpControls',!orb&&!mode&&!driving&&!indoor);show('stick',!mode);
 const deg=Math.round((-yaw*180/Math.PI%360+360)%360)%360;
 $('heading').textContent=orb?'DECK 01':(['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+'  '+String(deg).padStart(3,'0')+'°');
 document.body.classList.toggle('warning',!!(alert||storm||mode&&progress>.85));
 labels();
}
function approach(k,force=false){
 if(!k)return journal();
 if(mode)return toast('Finish or abort the instrument run first.');
 const s=spots[k];if(!s)return;
 nearest();
 if(!force&&nearby===k){close();return action()}
 if(survival){
  magnify(false);close();pin=k;aim(s.p);renderHUD();
  return toast('Waypoint set · '+s.label+' · '+Math.round(s.d)+' m. Move with WASD or the stick.');
 }
 const target=base.stand[k];if(!target)return;
 let [x,z]=target;
 if(k==='rover'){
  [x,z]=exitPosition();
 }
 if(orb&&k==='airlock'&&!base.inside(pos.x,pos.z))z=10;
 transfer('Moving to '+s.label,()=>{
  driving=false;setView(x,z);pos.y=env.height(x,z);pin=k;aim(s.p);
 });
}
function airlock(){
 const leaving=base.inside(pos.x,pos.z);
 base.interact(orb?'airlock':leaving?'hatch':'airlock',true);
 transfer(leaving?'Suit sealed · depressurizing':'Sealing outer door · repressurizing',()=>{
  setView(0,orb?(leaving?9.9:6.5):(leaving?5.7:-1.83),leaving?Math.PI:0);
  if(orb)base.interact('airlock',false);
  pin='';if(!leaving)state.oxygen=100;
 });
}
function exitPosition(){
 const p=base.rover.position;
 for(let i=0;i<10;i++){
  const angle=roverYaw+i*2.399,x=p.x+Math.cos(angle)*2.65,z=p.z-Math.sin(angle)*2.65;
  if(!blocked(x,z,false))return [x,z]
 }
 return [0,8]
}
function exitRover(){
 const [x,z]=exitPosition();driving=false;setView(x,z,roverYaw);
 renderHUD();toast('On foot · Use Navigate to locate the rover');
}
function action(){
 if(lock)return;
 if(mode){paused=!paused;renderHUD();return}
 nearest();
 if(!nearby){
  if(driving)return exitRover();
  if(orb)return approach('probe',true);
  if(base.inside(pos.x,pos.z))return navigation();
  if(survival)return approach('airlock',true);
  return airlock()
 }
 const k=nearby;pin='';
 if(k==='airlock'||k==='hatch')return airlock();
 if(k==='rover'){
  magnify(false);driving=true;pos.copy(base.rover.position);yaw=roverYaw=base.rover.rotation.y;pitch=-.21;lift=up=speed=0;
  renderHUD();toast('Drive with WASD or the stick · Drag to look');return
 }
 if(k==='probe')return startProbe();
 if(k==='lander'){driving=false;return voyage.board()}
 work(k);
}
function magnify(on){
 zoomed=on;camera.zoom=on?5:1;camera.updateProjectionMatrix();
}
function lookEarth(){
 if(zoomed){magnify(false);renderHUD();return}
 if(base.inside(pos.x,pos.z))return toast('Exit through the airlock for a clear view.');
 if(!land.earth||land.meta.earthAltitude<0)return toast('Earth is below the local horizon at this time.');
 if(!survival&&!driving){setView(0,-27);pos.y=env.height(0,-27)}
 yaw=Math.atan2(-land.earth.x,-land.earth.z);pitch=Math.asin(land.earth.y);magnify(true);renderHUD();
 toast((survival||driving?'Move north past the base · ':'')+'Earth · '+land.meta.earthAltitude.toFixed(1)+'° above the level horizon. Terrain can obscure it.');
}
function toggleStorm(){
 storm=!storm;land.setStorm(storm);renderHUD();
 toast(storm?'Dust storm · reduced visibility and solar generation':'Storm ending · sunlight returning');
}
function jump(){
 if(live()&&!driving&&!orb&&!base.inside(pos.x,pos.z)&&!lift&&!up)up=2;
}
function crewBriefing(n){
 const role=['','Flight commander','Science officer','Habitat engineer'][n];
 const surface=!orb&&!base.inside(pos.x,pos.z);
 const task=n===1?next()?.[0]:n===2?(orb?'probe':base.inside(pos.x,pos.z)?'lab':'sample'):id==='moon'?'vault':'oxygen';
 sheet(role,w.name+' · Kestrel crew');
 if(n===1){
  p(task?'Our next objective is “'+next()[1]+'”. I can mark the location for you.':'All objectives are complete. Your field records are in the mission log.');
 }else if(n===2){
  p(orb?w.brief:done('sample')?w.scan:'We need a sample before we can run the analysis. '+w.brief);
 }else if(id==='moon')p('The regolith above the vault provides shielding. We heat the core and collect water vapour in a cold trap. Check the analysis before extraction.');
 else p('We monitor the air supply inside the habitat. You can check the life support equipment in the greenhouse.');
 if(surface&&n<=2){
  const order=env.people.order(n);
  for(const [key,label,detail] of [['follow','Follow me','Accompany me on this traverse'],['stay','Wait here','Hold position'],['work','Resume duties','Return to the survey']]){
   if(order!==key)row(label,detail,()=>{
    if(env.people.order(n,key)){
     close();
     const reply=key==='follow'?'I’ll follow you.':key==='stay'?'Holding position.':'Returning to the survey.';
     toast(role+' · '+reply);env.people.speak(n,2);copilot.callout(reply)
    }
   });
  }
 }
 const target=task==='lab'&&!done('sample')?'sample':task;
 if(target&&spots[target])primary('Locate '+spots[target].label,()=>{close();approach(target,true)});
 else primary('Mission log',journal);
 if(copilot.voiceAvailable)row('Listen to briefing','Read aloud on this device',()=>{
  const text=body.querySelector('p')?.textContent;
  if(text){close();env.people.speak(n,text.length/14);copilot.say(text)}
 },'sound');
 row('Ask SpaceMind','Discuss the mission and research',assistant,'sound');
}
function inputs(){
 let drag=null;
 stage.onpointerdown=e=>{stage.focus();stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,startX:e.clientX,startY:e.clientY}};
 stage.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||!live())return;
  if(voyage.active()){voyage.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
  yaw-=(e.clientX-drag.x)*.0048;pitch=clamp(pitch-(e.clientY-drag.y)*.0045,-1.4,1.42);
  drag.x=e.clientX;drag.y=e.clientY;
 };
 stage.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId||!live()||voyage.active()||driving)return;
  if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6)return;
  const r=stage.getBoundingClientRect();
  const n=env.people.pick({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height});
  if(n)crewBriefing(n);
 };
 stage.onlostpointercapture=()=>drag=null;
 const pad=$('stick');
 function steer(e){
  if(!pad.hasPointerCapture(e.pointerId))return;
  const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  const m=Math.max(26,Math.hypot(x,y));stick.x=x/m;stick.y=y/m;
  pad.firstChild.style.transform='translate('+stick.x*24+'px,'+stick.y*24+'px)';
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e)};pad.onpointermove=steer;
 pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstChild.style.transform=''};
 addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   e.preventDefault();
   if(!$('sheet').hidden)return close();
   if(mode)return finishProbe(false);
   if(driving)return exitRover();
   return leave()
  }
  if(e.ctrlKey||e.metaKey||e.altKey||!$('sheet').hidden)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  held.add(e.code);if(e.repeat)return;
  if(e.code==='KeyP')return assistant('What am I looking at?');
  if(voyage.active())return voyage.keypress(e.code);
  if(e.code==='KeyV'&&!$('personView').hidden)$('personView').click();
  if(e.code==='KeyE')action();if(e.code==='Space')jump();
  if(e.code==='KeyM')navigation();if(e.code==='KeyL')journal();if(e.code==='KeyH')help();
 });
 addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>held.clear());
}
function move(dt){
 const down=k=>Number(held.has(k));
 let x=down('KeyD')-down('KeyA')+stick.x,z=down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown')-stick.y;
 const turn=down('ArrowLeft')-down('ArrowRight');
 yaw+=turn*dt*1.65;
 let dx,dz;
 if(driving){
  const angle=(turn-x)*dt*1.4;roverYaw+=angle;yaw+=angle-turn*dt*1.65;
  speed+=((survival&&state.charge<=0?0:clamp(z,-.6,1)*8)-speed)*(1-Math.exp(-dt*2.8));
  dx=-Math.sin(roverYaw)*speed*dt;dz=-Math.cos(roverYaw)*speed*dt;
 }else{
  const k=(down('ShiftLeft')?4.6:2.5)*dt/Math.max(1,Math.hypot(x,z));
  dx=(Math.cos(yaw)*x-Math.sin(yaw)*z)*k;dz=(-Math.sin(yaw)*x-Math.cos(yaw)*z)*k;
 }
 const old=pos.clone();
 if(!blocked(pos.x+dx,pos.z))pos.x+=dx;
 if(!blocked(pos.x,pos.z+dz))pos.z+=dz;
 pos.y=env.height(pos.x,pos.z);
 if(!orb){
  if(lift||up){
   lift+=up*dt-.5*w.g*dt*dt;up-=w.g*dt;
   if(lift<=0)lift=up=0;
  }
  const meters=old.distanceTo(pos);walked+=meters;
  if(driving){
   const car=base.rover;car.position.copy(pos);car.rotation.y=roverYaw;
   spots.rover.p.copy(pos);spots.rover.p.y+=1.84;
   if(meters<.001)speed*=.75;
  }
  if(walked>.6&&!lift&&!base.inside(pos.x,pos.z)){walked=0;fx.mark(pos.x,pos.z,driving?roverYaw:yaw,driving)}
 }
}
function survivalTick(dt){
 if(!survival)return;
 const exposed=!base.inside(pos.x,pos.z);
 state.elapsed+=dt;
 const {oxygen,charge,dose}=state;
 if(exposed)state.oxygen=Math.max(0,state.oxygen-dt*.16);
 state.charge=Math.max(0,state.charge-dt*(driving?.56:storm?.18:.045));
 state.dose=Math.min(100,state.dose+dt*(exposed?.095:orb&&!done('shield')?.026:0));
 if(state.elapsed>=75&&!state.failure&&!done(orb?'repair':'power')){
  state.failure=true;const notice=orb?'Array fault · repair the exterior array':'Power fault · repair the distribution panel';toast(notice);copilot.callout(notice);
 }
 if(state.failure)state.charge=Math.max(0,state.charge-dt*.2);
 if(oxygen>=25&&state.oxygen<25)copilot.callout('Suit oxygen below 25 percent. Return through the airlock.');
 else if(dose<=80&&state.dose>80)copilot.callout('Exposure above 80 percent. Seek shelter.');
 else if(charge>=20&&state.charge<20)copilot.callout('Power below 20 percent. Check the array.');
 if(state.dose>=100||state.oxygen<=0||state.charge<=0){
  state.dose=0;state.charge=state.oxygen=100;state.failure=false;state.elapsed=0;mode='';driving=false;progress=0;base.setProbe?.(0);fx?.dive(0);fx?.fly(0,true);
  setView(0,orb?4.4:-2);storeState();
  sheet('Rescue complete','Survival training');p('A reserve limit was reached. The safety system returned you to shelter and replenished your emergency supplies. Your survey data was retained.');primary('Resume mission',close);
 }
}
let follow=get('px-field-camera')!=='helmet';
$('personView').onclick=()=>{
 follow=!follow;save('px-field-camera',follow?'follow':'helmet');renderHUD()
};
function positionCamera(){
 camera.position.copy(pos);
 camera.position.y+=1.64+lift;
 camera.rotation.order='YXZ';
 camera.rotation.set(pitch,yaw,0);
 if(driving){
  camera.position.y+=2.48;
  camera.position.x+=7.1*Math.sin(yaw);camera.position.z+=7.1*Math.cos(yaw);
  camera.position.y=Math.max(camera.position.y,env.height(camera.position.x,camera.position.z)+1.5);
 }
 view=scene;
 if(mode&&orb){
  camera.position.set(0,1.79,2.43);camera.rotation.set(.19,0,0);base.setProbe(Math.max(.002,progress));
 }else if(mode&&id==='europa'){
  fx.dive(progress||.001);view=fx.ocean;
 }else if(mode&&id==='titan'){
  fx.fly(progress);
 }
 env.people.field({t,pos,yaw,pitch,lift,orb,base,blocked,mode,driving,storm,gravity:w.g,rover:base.rover,follow:follow&&!zoomed});
 camera.updateMatrixWorld();
}
function draw(){if(voyage?.active())voyage.draw(0);else renderer.render(view||scene,camera)}
let last=0,hud=0,autoSave=0;
function step(now){
 const frameTime=last?Math.min(.55,(now-last)*.001):.016;
 const dt=Math.min(.12,frameTime);
 last=now;
 if(document.hidden||!$('sheet').hidden){requestAnimationFrame(step);return}
 if(voyage.active()){
  if(!lock){voyage.advance(frameTime);if(voyage.active())voyage.draw(dt)}
  requestAnimationFrame(step);return
 }
 if(!lock){
  t+=dt;
  if(!mode)move(dt);
  else if(!paused){
   progress+=dt*rate/32;
   if(progress>=1){progress=1;finishProbe(true)}
  }
  survivalTick(dt);
 }
 positionCamera();land?.update(t,dt);base.update(t,dt);fx?.update(t,dt);
 draw();
 if(t-hud>.11||!hud){renderHUD();hud=t}
 if(t-autoSave>5){storeState();autoSave=t}
 requestAnimationFrame(step);
}

// All text coming from research providers is inserted as plain text.
const body=$('content');
function node(tag,text,cls='',parent=body){
 const el=document.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;parent.append(el);return el;
}
const p=text=>node('p',text),h=text=>node('h3',text);
function link(label,url){
 if(!/^https?:|^\.\//.test(url))return;
 const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
}
function datum(label,val){const el=node('div',label,'datum');node('b',val,'',el)}
function primary(label,fn){const b=node('button',label,'primary');b.onclick=fn;return b}
function row(title,detail,fn,ico='arrow',art){
 const b=node('button',null,'row');b.onclick=fn;
 if(art){
  if(['moon','mars','jupiter','saturn','venus','earth','mercury','sun','neptune','uranus'].includes(art)){
   const img=node('img',null,'',b);img.alt='';img.src='./icons/'+art+'.jpg';
  }else{
   const dot=node('i',null,'sphere',b);
   if(art==='blackhole')dot.style.background='radial-gradient(#020304 33%,#ffbf72 39%,#93441c 43%,#14101b 64%)';
   if(worlds[art]?.kind==='star')dot.style.background='radial-gradient(#fff,#a3ccff 25%,#19243e 62%,transparent)';
  }
 }
 const copy=node('div',null,'',b);node('strong',title,'',copy);if(detail)node('span',detail,'',copy);
 b.insertAdjacentHTML('beforeend',icon(ico));return b;
}
function sheet(title,caption){
 if(selectedPanel==='SpaceMind'&&title!=='SpaceMind')copilot.stop();
 document.body.classList.toggle('withMind',title==='SpaceMind');
 selectedPanel=title;held.clear();show('notice',false);show('sheet',true);show('curtain',true);
 $('title').textContent=title;$('caption').textContent=caption;
 body.replaceChildren();body.scrollTop=0;
}
function close(){
 if($('sheet').hidden)return;
 if(selectedPanel==='SpaceMind')copilot.stop();
 document.body.classList.remove('withMind');
 selectedPanel='';show('sheet',false);show('curtain',false);held.clear();stage.focus();renderHUD();
}
function switchWorld(k,site){
 storeState();
 const dest=k+(site?'/'+site:'');
 if(location.hash==='#'+dest){close();return}
 close();
 if(!host){location.replace(location.pathname+'#'+dest);return}
 voyage.depart(()=>{
  storeState();
  parent.postMessage({type:'px:transfer',from:key,target:k,region:site||''},location.origin);
 },worlds[k].name);
}
addEventListener('hashchange',()=>location.reload());
function destinations(){
 sheet('Expeditions','Planet X · '+Object.keys(worlds).length+' destinations');
 if(host)row('Explore the universe','Ring flights, main belt, stars and galaxies',()=>$('flight').click(),'planet');
 if(voyage.active())row('Flight plan','Kestrel · Descent and docking controls',voyage.menu,'map');
 if(key==='mars')row('Change landing site',site.name+' · 5 regions',regions,'map');
 for(const [label,keys] of [
  ['Featured missions',['moon','mars','jupiter']],['Surface research',['mercury','europa','titan','enceladus','pluto']],
  ['Planetary missions',['earth','venus','saturn','uranus','neptune','planetx']],['Solar and stellar studies',['sun','hip32349','hip71683','hip91262','betelgeuse','blackhole']]
 ]){
  h(label);
  for(const k of keys)row(worlds[k].name,worlds[k].zone+' · '+worlds[k].station,()=>k===key&&k!=='mars'?close():k==='mars'?regions():switchWorld(k),k===key?'check':'arrow',k).classList.toggle('sel',k===key);
 }
 if(host){
  h('Close flybys');
  for(const [target,name,label] of [['rings','Saturn’s rings','Fly among simulated ice fragments'],['ceres','Main asteroid belt','Ceres, Pallas and Vesta']]){
   row(name,label,()=>{storeState();voyage.depart(()=>parent.postMessage({type:'px:excursion',from:key,target},location.origin),name)},'planet')
  }
 }
 row('Exoplanets',Object.keys(remoteCatalogue).length+' worlds · Orbital surveys',()=>{
  sheet('Exoplanets','Artist impressions · Simulated observatories');
  row('All expeditions','Return to destinations',destinations);
  for(const k of Object.keys(remoteCatalogue))row(worlds[k].name,remoteCatalogue[k].method+' · Spectral survey',()=>switchWorld(k),k===key?'check':'arrow');
 });
}
function regions(){
 sheet('Mars','Accelerated lander transfer');
 p('Choose a region to begin a new traverse. Survey records stay with their landing site.');
 for(const [k,[name,lat,lon,desc]] of Object.entries(sites)){
  if(k==='shackleton')continue;
  row(name,desc+'  '+Math.abs(lat)+'°'+(lat<0?'S':'N')+'  '+lon+'°E',()=>switchWorld('mars',k),k===site.id?'check':'pin');
 }
}
function navigation(){
 sheet(orb?'Station map':'Field map',w.zone);
 if(mode){p('Stop the remote feed to resume moving through the station.');primary('Back to instruments',close);return}
 const map=node('canvas',null,'');map.id='chart';map.width=680;map.height=340;
 const ctx=map.getContext('2d'),scale=orb?17:4,cz=orb?7:-3;
 const point=(x,z)=>[340+x*scale,170+(z-cz)*scale];
 ctx.strokeStyle='#263440';ctx.lineWidth=1;
 for(let i=0;i<700;i+=34){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,340);ctx.moveTo(0,i);ctx.lineTo(680,i);ctx.stroke()}
 ctx.fillStyle='#526678';
 for(const b of walls)ctx.fillRect(...point(b.x,b.z),Math.max((b.X-b.x)*scale,2),Math.max((b.Z-b.z)*scale,2));
 for(const s of Object.values(spots)){
  const [x,z]=point(s.p.x,s.p.z);ctx.beginPath();ctx.arc(x,z,5,0,Math.PI*2);
  ctx.fillStyle=done(s.k)?'#78efb5':'#ffd996';ctx.fill();
 }
 const [x,y]=point(pos.x,pos.z);
 ctx.fillStyle='#b2eaff';ctx.font='20px monospace';ctx.fillText(orb?'01  /  DECK':'N ↑     '+(Math.abs(x-340)>329||Math.abs(y-170)>164?'YOU ARE OFF MAP':'YOU · BLUE'),21,34);
 ctx.translate(x,y);ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,11);ctx.lineTo(0,6);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();
 p(survival?'Set a waypoint, then walk or drive to it. Use the airlock to cross the pressure boundary.':'Select a point for quick travel. Walk with WASD or use the on-screen stick.');
 if(!orb&&!mode&&!base.inside(pos.x,pos.z)){
  row('Flight commander','Crew orders and mission objective',()=>crewBriefing(1));
  row('Science officer','Fieldwork and survey briefing',()=>crewBriefing(2));
 }
 if(key==='mars')row('Landing sites','Travel between five Martian regions',regions,'map');
 if(driving)row('Exit rover','Continue on foot',()=>{exitRover();close()});
 const order=orb?['probe','scan','shield','airlock','repair']:['airlock','rover','sample','station','lab','vault','command','greenhouse','oxygen','medical','crew','power','antenna','lander','hatch'];
 for(const k of order){
  const s=spots[k];if(!s)continue;
  row(s.label,fmt(meters(s.p))+' m'+(done(k)?' · Complete':''),()=>{if(nearby===k){close();action()}else approach(k,true)},done(k)?'check':'pin');
 }
 if(!survival)row('Reset position','Return to starting view',()=>{driving=false;setView(0,orb?4.4:19,0,orb?.11:.04);close()});
}
function journal(){
 sheet(w.station,'Mission log · '+w.name);p(w.brief);if(key==='mars')p(site.description);
 for(const [k,label] of tasks)row(label,done(k)?'Complete':spots[k].label+' · '+fmt(meters(spots[k].p))+' m',()=>approach(k),done(k)?'check':'pin');
 if(state.notes.length){
  h('Recorded observations');
  for(const n of state.notes){node('strong',n.label);p(n.text)}
  row('Restart survey','Clear progress for this site only',()=>{
   sheet('Restart this survey?','Confirm reset');p('Your observations and task progress at '+site.name+' will be cleared.');
   primary('Restart',()=>{state=empty();storeState();location.reload()});row('Cancel','',journal);
  });
 }
 h('Science notes');
 p(w.scan);
 if(!orb){
  datum('Reference gravity',w.g+' m/s²');datum('Field centre',Math.abs(site.lat)+(site.lat<0?'° S, ':'° N, ')+site.lon+'° E');datum('Elevation source',land.meta.dem);
  datum('Scene time',clock(land.meta.utc));
  if(land.meta.solarFlux){
   datum('Sun distance',land.meta.sunDistance.toFixed(3)+' AU');
   datum('Sunlight above atmosphere','≈ '+land.meta.solarFlux.toPrecision(3)+' W/m²');
   p('Solar irradiance is for a surface facing the Sun, before atmospheric losses. Camera exposure adapts to the available light.'+(land.meta.solarEstimate?' The distance uses an orbital estimate.':''));
  }
  if(land.meta.elevation!=null)datum('Regional elevation',fmt(land.meta.elevation)+' m');
  if(land.meta.daylight)p('A nearby daylight time is used to keep this field site visible. The observatory clock is unchanged.');
 }
 if(['jupiter','saturn','uranus','neptune'].includes(id))p('The probe model uses a simple dry adiabat for an ideal gas. Temperature scales with pressure raised to the power 2/7. Winds, signal loss and the time scale are illustrative.');
 if(id==='europa')p('The probe begins at the imagined underside of the ice shell. Its depth is measured from that interface. No probe has reached this ocean.');
 if(id==='blackhole')p('The clock model assumes a static observer and zero spin. The glowing disc is an illustration of gravitational lensing.');
 p('Measurements in the mission log are simulations. Facilities, vehicles and missions are concepts. Reference values come from published observations.');
 link(w.name+' · Reference',w.source);link('Terrain, sky and mission assumptions','./TERRAIN.md');
}
function help(){
 sheet('Field guide','Controls & science');
 p('Drag the scene to look around. Use WASD or arrow keys to move, Shift to run and Space to jump outside. E operates the nearest control. Press M for the map or L for your mission log. Escape closes a panel or exits.');
 p('Select a crew member for a mission briefing. Outside you can ask the crew to follow, wait or resume work. At a surface base, use Helmet or Follow (V) to switch camera views while walking outside.');
 p('Open the blue SpaceMind orb to ask a question or press P for a description of the current view. Enable spoken guidance for flight callouts. Voice input depends on browser support. Close the panel to stop listening and resume the simulation.');
 p('On touch screens, drag the left stick to move and swipe the landscape to look around. Tap a marker to travel or interact.');
 row('Board Kestrel','Return to the ship and depart',()=>{close();$('shipButton').click()});
 row('Mission archive','Review samples from all destinations',voyage.manifest,'book');
 row('Navigate','Locate equipment and facilities',navigation,'map');
 row('Mission log','Objectives, measurements and sources',journal,'book');
 row('Exploration and survival','Change your training settings',rules,'wave');
 row('Save a photo','Capture the 3D view without controls',()=>$('camera').click(),'pic');
 if(!$('classic').hidden)row($('classic').textContent,'Launch the original mission',()=>$('classic').click());
 if(!$('flight').hidden)row('3D flight','Leave for the continuous universe',()=>$('flight').click());
 link('Science and limitations','./TERRAIN.md');
}
function rules(){
 sheet('Mission mode',w.zone);
 row('Explore','Unlimited suit air and power. Quick travel to any waypoint.',()=>change(false),survival?'arrow':'check').classList.toggle('sel',!survival);
 row('Survival','Manage suit oxygen, electrical reserves, exposure and equipment failures. Travel on foot or by rover.',()=>change(true),survival?'check':'arrow').classList.toggle('sel',survival);
 p('Survival uses accelerated training limits. Exposure is a game meter, not a physical radiation dose. Enter shelter for oxygen. Service the power array and use medical or shielding equipment to reduce exposure. A safety rescue returns you to shelter if reserves run out.');
 function change(v){survival=v;save('px-survival',v);configure();close();toast(v?'Survival training active':'Exploration mode active')}
}
let rate=1;
function probeHelp(){
 sheet(w.station,'Instrument feed · simulation');p(w.brief);
 profile(id,progress).forEach(r=>datum(...r));
 if(id==='titan'||id==='europa')p('Drag the feed to pan and tilt.'+(id==='europa'?' The two red laser beams are parallel and 20 cm apart. Their apparent spacing changes with the angle of the ice.':''));
 p('Readings follow an illustrative profile during a 32-second accelerated run. These are simulated instruments, not live observations.');
 primary(rate===1?'Accelerate to 4×':'Return to 1×',()=>{rate=rate===1?4:1;paused=false;close()});
 row('Return to feed','',close);
}
function startProbe(){
 if(mode)return;
 if(survival&&orb&&!done('shield')){close();pin='shield';toast('Enable the radiation shield at the starboard console first.');return}
 close();rate=1;mode='survey';paused=false;progress=0;
 toast(orb?'Remote feed connected · telemetry simulated':id==='titan'?'Aerial scout launched':'Conceptual submersible · inferred ocean');
 renderHUD();
}
function finishProbe(ok){
 const log=profile(id,progress).map(([k,v])=>k+' '+v).join(' · ');
 mode='';paused=false;base.setProbe?.(0);fx?.dive(0);fx?.fly(0,true);
 if(!ok){toast('Run aborted · controls restored');renderHUD();return}
 const loss=['jupiter','saturn','neptune','uranus'].includes(id);
 const message=loss?'Probe contact lost at the scenario limit. The station received the final packet.':'Instrument run complete. The recorded profile is a simulation.';
 complete(orb?'probe':'sample',message+' '+log);
 sheet(loss?'End of transmission':'Profile recorded',w.station);
 p(message);profile(id,progress).forEach(r=>datum(...r));p(w.scan);
 primary(orb?'Return to station':'Return to surface',close);row('Read mission log','Review all readings',journal,'book');
}

const labNote={
 olympus:'The iron-bearing minerals in this sample fit a basaltic lava flow. The great width of Olympus Mons reflects many successive flows.',
 gale:'Fine mudstone and clay minerals fit the deposition of sediment in a lake. These rocks can preserve evidence of past environments.',
 polar:'The core contains water ice and thin dust layers. Seasonal carbon dioxide frost can cover the much thicker water ice cap.',
 valles:'Hydrated sulfates in the model sample suggest a history involving water. Several formation processes can produce these minerals.'
}[site.id]||w.lab;
function delay(){
 const time=new Date(land.meta.utc);
 const body={europa:'Jupiter',titan:'Saturn',enceladus:'Saturn'}[id]||w.name;
 const d=id==='moon'?Astronomy.GeoMoon(time):Astronomy.GeoVector(body,time,false);
 const seconds=Math.hypot(d.x,d.y,d.z)*499.00478;
 return seconds<60?seconds.toFixed(2)+' s':(seconds/60).toFixed(1)+' min';
}
function work(k){
 const name=spots[k].label;
 sheet(name,w.name+' · Training simulation');
 function run(verb,note,apply){
  primary(verb,()=>{
   apply?.();complete(k,note);
   sheet(name,'Recorded · '+w.name);p(note);
   const n=next();
   primary(n?'Next · '+n[1]:'Review mission log',()=>approach(n?.[0]));
   row('Back to the scene','',close);row('Ask SpaceMind','Discuss your findings',assistant,'sound');
  });
 }
 if(fieldOperation(k,{id,base,fx,state,storm,survival,sheet,node,p,row,datum,h,complete,close,primary,done,approach,run,storeState,journal,next,assistant}))return;
 if(k==='lander'){
  p('Kestrel is on standby. Board through the rear airlock to return to orbit.');
  primary('Review the mission',journal);return
 }
 if(k==='command'||k==='antenna'){
  datum('Site',site.name);datum('Scene time',clock(land.meta.utc));datum('One-way light time ≈',delay());
  p('Approximate centre-to-centre signal delay to Earth. For outer planet moons the parent planet stands in for its satellite.');
  if(k==='command'){primary('Select waypoint',navigation);row('Mission records',w.station,journal);return}
  const missing=tasks.find(([task])=>task!=='antenna'&&!done(task));
  if(missing){p('Complete the survey before sending the data.');primary(missing[1],()=>approach(missing[0]));return}
  return run('Transmit report','Packet sent to Earth. Estimated one-way travel time '+delay()+'.')
 }
 if(k==='sample'){
  p(site.description);p(w.brief);
  if(id==='titan'||id==='europa'){primary(scanName[id],startProbe);return}
  if(id==='moon'){datum('Reference · epithermal','100 counts/s');datum('Target · epithermal','72 counts/s')}
  if(id==='mars')datum('Region',site.name);
  return run(id==='moon'?'Drill and seal core':id==='enceladus'?'Capture plume grains':'Collect specimen',w.scan+' Sample sealed for analysis.')
 }
 if(k==='station'){
  datum('Gravity',w.g+' m/s²');datum('Model temperature',temp[id]+' K');
  datum('Elevation model',land.meta.dem);
  p(id==='mars'?'Deploy the weather mast. Trigger a local dust storm from the field controls to test the solar supply.':'Deploy the environmental monitor and record the local conditions.');
  return run('Deploy instruments','Environmental monitor online. Reference gravity '+w.g+' m/s². Scenario temperature '+temp[id]+' K.')
 }
 if(k==='lab'){
  if(!done('sample')){p('The sample chamber is empty. Visit the survey site to collect material or remote readings.');primary('Locate survey site',()=>approach('sample'));return}
  p(w.scan);
  if(id==='moon'){
   h('What does a lower neutron count suggest?');
   row('Confirmed ice deposit','',()=>toastLab('Hydrogen can be bound in several compounds. An additional measurement is needed.'));
   row('Possible hydrogen enrichment','',()=>{sheet('Thermal analysis','Sealed lunar sample');p('Heat the core and analyse the gas released into the chamber.');run('Heat the core',labNote)});
   function toastLab(text){if(!body.querySelector('.answer'))node('p',text,'answer')}
   return
  }
  return run(id==='mars'?'Run mineral analysis':'Analyze composition',labNote)
 }
 if(k==='shield'||k==='medical'||k==='crew'){
  datum('Training exposure',Math.round(state.dose)+'%');
  p('Shelter reduces future exposure. Resetting the training meter represents a new crew shift. Absorbed radiation cannot be undone.');
  return run(k==='shield'?'Deploy shield':k==='crew'?'Change crew shift':'Run medical check',k==='shield'?'Protective shielding active. Interior exposure reduced.':'Crew checked and relieved. A new shift is on duty.',()=>{state.dose=0})
 }
 if(k==='greenhouse'){
  p('Plants grow here under controlled light and pressure. Condensed water returns to the hydroponics reservoir.');
  datum('Air temperature','294 K');datum('Nutrient loop',done(k)?'Circulating':'Standby');
  return run('Circulate nutrients','Hydroponics pump online. A controlled environment protects the plants from exterior conditions.')
 }
 if(k==='oxygen'){
  datum('Suit oxygen',survival?Math.ceil(state.oxygen)+'%':'Unlimited');
  p(id==='mars'?'Like the MOXIE experiment on Perseverance, this unit uses high-temperature electrolysis to split carbon dioxide. The resulting oxygen needs purification and storage.':'Test the pressure regulator, remove carbon dioxide from cabin air and recharge the suit from oxygen tanks.');
  if(id==='mars')datum('Reaction','2 CO₂ → 2 CO + O₂');
  return run(id==='mars'?'Run oxygen generator':'Refill suit','Pressure check passed. Suit oxygen replenished from storage.',()=>{state.oxygen=100})
 }
 if(k==='repair'||k==='power'){
  datum('Power reserve',Math.ceil(state.charge)+'%');datum('Main circuit',state.failure?'Fault':done(k)?'Online':'Standby');
  if(storm)p('Dust is reducing the available sunlight. The reserve pack can bridge a short interruption.');
  return run('Switch to spare circuit','Backup circuit online. A spare battery restored full reserves.',()=>{state.failure=false;state.charge=100})
 }
 if(k==='scan'){
  p(w.brief);
  if(id==='star'||id==='sun'){
   const T={hip32349:9900,hip71683:5790,hip91262:9600,betelgeuse:3500,sun:5772}[key];
   datum('Approx. effective T',T+' K');datum('Peak per wavelength',Math.round(2897772/T)+' nm');
   const chart=node('canvas');chart.id='sample';chart.width=640;chart.height=156;
   const c=chart.getContext('2d');
   c.fillStyle='#283856';c.fillRect(150,0,150,156);
   c.strokeStyle='#ffda91';c.lineWidth=3;c.beginPath();
   const intensity=nm=>1/(nm**5*Math.expm1(14387769/(nm*T)));
   for(let x=0;x<640;x++)c.lineTo(x,151-137*intensity(100+2*x)/intensity(2897772/T));
   c.stroke();node('p','Ideal blackbody model from 100 to 1,380 nm. The shaded band covers 400–700 nm.','foot');
  }
  return run('Run remote scan',w.scan)
 }
}

function forgetReplies(){
 history=[];
 if(host)parent.pxForgetField?.(key)
}
function assistant(prompt){
 const flying=voyage.active(),indoors=base.inside(pos.x,pos.z);
 const tr=(en,hi,mix)=>copilot.lang==='hi'?hi:copilot.lang==='hinglish'?mix:en;
 sheet('SpaceMind',w.name+' · '+(flying?'Flight':'Field')+' simulation paused');
 $('mind').dataset.state=pending?'busy':'';
 const form=node('form'),input=node('input',null,'',form),submit=node('button','↑','',form);
 input.placeholder='Ask about '+w.name+'…';input.maxLength=500;input.required=true;
 input.setAttribute('aria-label','Question');submit.setAttribute('aria-label','Ask SpaceMind');
 form.onsubmit=e=>{e.preventDefault();ask(input.value.trim())};
 copilot.controls(node,body,input,ask,pending);
 const reading=mode?profile(id,progress):[];
 const status=flying?voyage.status():survival?'Suit oxygen '+Math.ceil(state.oxygen)+'%, power '+Math.ceil(state.charge)+'%, training exposure '+Math.round(state.dose)+'%.'+(state.failure?' Power fault detected.':''):'Explore mode has unlimited oxygen and power.';
 const warning=flying?null:fieldWarning({storm,driving,mode,survival,state,orb,indoors,shield:done('shield')});
 const target=next(),goal=target&&spots[target[0]];
 const sceneGuide=()=>explainFieldView({camera,spots,w,mode,orb,indoors,storm,driving,site,
  view:flying?voyage.describe():'',crew:flying||mode?null:env.people.pick({x:0,y:0}),profile:reading,
  earthAltitude:!flying&&zoomed?land?.meta?.earthAltitude:null});
 const context=[w.zone,site.name,status,mode?reading.map(pair=>pair.join(' ')).join(', '):'',
  warning?.message,'Next objective '+(target?.[1]||'none'),state.notes[0]?.text,w.brief].join(' ');
 function offer(title,text,action,fn){
  const card=node('div',null,'offer');
  node('strong',title,'',card);node('p',text,'',card);
  if(action)node('button',action,'',card).onclick=fn
 }
 function answer(item){
  node('strong',item.q);
  const result=node('p',item.answer,'answer');result.setAttribute('role','status');
  for(const [i,c] of (item.citations||[]).entries())link('['+(i+1)+'] '+(c.source_file||c.title||'Source'),c.url);
  if(item.move&&!mode&&!flying&&spots[item.move])waypoint(item.move);
  if(item.visit&&!mode){
   const dest=item.visit;
   row(dest.key==='mars'&&!dest.site?'Choose Mars landing site':'Visit '+dest.name,'Optional trip · '+worlds[dest.key].zone,
    ()=>dest.key==='mars'&&!dest.site?regions():switchWorld(dest.key,dest.site),'planet');
  }
  if(item.label)node('p',[item.label,...(item.warnings||[])].join(' '),'foot');
  if(copilot.voiceAvailable)node('button','Listen to answer','replyButton').onclick=()=>copilot.say(item.answer)
 }
 function waypoint(k){
  row('Locate '+spots[k].label,'Mark a waypoint without moving',()=>{pin=k;close();toast('Waypoint set · '+spots[k].label)},'pin')
 }
 if(pending){
  input.disabled=submit.disabled=true;
  node('p','Checking research sources…').setAttribute('role','status')
 }else if(history.length)answer(history[0]);
 else if(flying)offer('Flight brief',voyage.instructions(),'Review telemetry',()=>ask('Check flight status'));
 else if(warning)offer(mode?'Instrument feed':'Field conditions',warning.message,'Review status',()=>ask(mode?'Read my instruments':'Check my suit'));
 else if(goal)offer('Suggested mission',target[1]+' · '+fmt(meters(goal.p))+' m away. '+(target[0]==='sample'?w.brief:''),'Show next step',()=>ask('What should I do next?'));
 else offer('Survey complete','Review your measurements or continue exploring.','Review discoveries',()=>ask('Review my discoveries'));
 const suggestions=['What am I looking at?','What should I do next?',flying?'Check flight status':mode?'Read my instruments':'Check my suit'];
 if(!flying)suggestions.push(orb?'Explain this observation':'Analyze my sample');
 const question={moon:'What evidence did LCROSS find for lunar ice?',mars:'How does MOXIE make oxygen?',jupiter:'Can we land on Jupiter?',europa:'What evidence supports an ocean beneath Europa’s ice?'}[key];
 if(question&&host)suggestions.push(question);
 suggestions.push('Review my discoveries');
 if(!pending){
  h('Ask SpaceMind');
  for(const q of suggestions)row(q,'',()=>ask(q),'sound').classList.add('promptChip');
  if(history.length>1){
   const previous=node('details');node('summary','Earlier questions · '+(history.length-1),'',previous);
   for(const item of history.slice(1)){node('strong',item.q,'',previous);node('p',item.answer,'answer',previous)}
  }
  row('Mission archive','Local survey records and privacy controls',voyage.manifest,'book');
  if(history.length)row('Clear local replies','Remove this panel’s recent questions and answers',()=>{copilot.stop();forgetReplies();assistant()},'x');
 }
 if(!host)link('Open in observatory for research','./#expedition-'+key);
 else node('p','Field guidance is simulated. Research questions use online SpaceMind. Check generated answers against the linked sources.','foot');
 if(typeof prompt==='string')ask(prompt);
 async function ask(q,spoken=false){
  if(!q||pending)return '';
  if(!spoken)copilot.stop();
  const kind=fieldPromptKind(q),destination=fieldDestination(q,worlds,sites);
  const field=(answer,move)=>({answer,move,label:'Mission guidance · simulation'});
  const previous=history[0];
  let result;
  if(destination){
   const same=destination.key===key&&(!destination.site||destination.site===site.id);
   const msg=same?tr('You are already here.','आप अभी यहीं हैं।','Aap pehle se yahin hain.'):
    mode?tr('End the instrument run before travelling.','यात्रा से पहले उपकरण का काम पूरा करें।','Travel se pehle instrument run band karein.'):
    tr('Select the visit below to travel. Nothing launches until you choose it.','यात्रा शुरू करने के लिए नीचे दिए गए विकल्प को चुनें।','Travel shuru karne ke liye neeche visit select karein.');
   result={...field(destination.name+' · '+msg),visit:!same&&!mode?destination:null}
  }else if(kind==='view'){
   result={label:'View guide · simulation',...sceneGuide()};
   if(copilot.lang==='hi'||copilot.lang==='hinglish'){
    const spot=spots[result.move];
    result.answer=spot?tr('सामने '+spot.label+' है, लगभग '+Math.round(spot.d)+' मीटर दूर।','Saamne '+spot.label+' hai, kareeb '+Math.round(spot.d)+' metre door.'):
     tr('आप '+w.name+' का सिमुलेशन देख रहे हैं। ','Aap '+w.name+' ka simulation dekh rahe hain. ')+result.answer
   }
  }else if(kind==='archive')result=field(copilot.recall());
  else if(flying&&['flight','safety'].includes(kind))result=field(status);
  else if(kind==='next'){
   if(flying)result=field(voyage.instructions());
   else if(warning)result=field(warning.message,warning.move);
   else if(goal){
    const hint={
     sample:w.brief,station:'Deploy the sensor package to record local conditions.',lab:'Run the collected sample through the analysis bench.',
     vault:'Heat a split of the lunar core and adjust recovery to measure the simulated water yield.',
     power:'Check the array and bring power back online.',oxygen:id==='mars'?'Run the electrolyser to convert carbon dioxide into oxygen.':'Check habitat life support.',
     antenna:'Use the relay to transmit your findings.',greenhouse:'Adjust light intensity and duration to reach the daily target.',
     scan:w.brief,probe:w.brief,shield:'Raise the radiation shield before operating the remote instruments.',
     repair:'Suit up and pass through the airlock to reach the exterior array.'
    }[goal.k]||target[1]+'.';
    const distance=fmt(meters(goal.p));
    result=field(tr(hint+' '+goal.label+' is '+distance+' m away.','अगला काम '+target[1]+' है। '+goal.label+' यहाँ से '+distance+' मीटर दूर है।','Agla kaam '+target[1]+' hai. '+goal.label+' yahan se '+distance+' metre door hai.'),goal.k)
   }
   else result=field(tr('Survey complete. Your results are in the mission log.','सर्वे पूरा हुआ। नतीजे मिशन लॉग में हैं।','Survey complete hai. Results mission log mein hain.'))
  }else if(kind==='safety')result=field(status+' '+(warning?.message||'No active training alerts.'),warning?.move);
  else if(mode&&/instrument|telemetry|my reading/i.test(q))result=field(reading.map(r=>r.join(' ')).join(' · ')+'. '+w.scan);
  else if(!orb&&!flying&&/my (rock|core|sample)|analy[sz]e (the )?sample/i.test(q))result=done('lab')?field(labNote):done('sample')?field(w.scan+' Use the sample bench to finish the analysis.','lab'):field(w.brief,'sample');
  else if(/explain this observation/i.test(q))result={...field(w.scan),citations:[{source_file:w.name,url:w.source}]};
  else if(!flying&&/^(find|locate|go to|where is|take me to) /i.test(q)){
   const dest=Object.keys(spots).find(k=>[k,spots[k].label.toLowerCase()].some(s=>q.toLowerCase().includes(s)));
   if(dest)result=field(spots[dest].label+' is '+fmt(meters(spots[dest].p))+' m away.',dest)
  }else if(!flying&&previous?.move&&spots[previous.move]&&/^(?:where is it|how (?:far|close)|show me|locate it|take me there)/i.test(q)){
   const dest=spots[previous.move];
   result=field(dest.label+' is '+fmt(meters(dest.p))+' m away. You can mark it below.',dest.k)
  }
  if(!result&&kind==='gravity'&&!orb){
   const g=w.g+' m/s²',fraction=(w.g/9.80665*100).toFixed(1)+'%';
   result={answer:tr('Reference surface gravity is '+g+', about '+fraction+' of standard Earth gravity. Local terrain and rotation can change the actual value.',
    'सतह का गुरुत्व त्वरण लगभग '+g+' है, यानी पृथ्वी के मानक गुरुत्व का '+fraction+'।',
    'Surface gravity lagbhag '+g+' hai, Earth ki standard gravity ka '+fraction+'.'),label:'Approximate surface gravity',citations:[{source_file:w.name,url:w.source}]};
  }
  if(!result){
   pending=true;assistant();
   try{
    result=await parent.pxFieldAsk(key,q,context);
    if(!result?.answer)throw Error('No response')
   }catch{
    result={answer:tr('Research is unavailable right now. You can still ask for mission guidance or check the reference below.','अभी ऑनलाइन शोध उपलब्ध नहीं है। आप मिशन के बारे में पूछ सकते हैं।','Online research abhi available nahi hai. Mission ke baare mein pooch sakte hain.'),citations:[{source_file:w.name,url:w.source}]}
   }finally{pending=false}
  }
  history.unshift({q,...result});history.length=Math.min(6,history.length);
  if(selectedPanel==='SpaceMind'){
   assistant();
   if(!spoken)copilot.callout(result.answer);
   else if(!window.CompanionVoice)copilot.say(result.answer)
  }else $('mind').dataset.state='reply';
  return result.answer
 }
}
requestAnimationFrame(()=>{
 try{init()}
 catch(err){
  console.error(err);
  $('loading').textContent='Unable to start the 3D scene. Check that WebGL is enabled and reload.';
 }
});
})();
