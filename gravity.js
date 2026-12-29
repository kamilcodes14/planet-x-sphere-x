// Earth-local distances use the rendered globe's radius, independent of the solar map.
gravityTrip=(()=>{
 const launch=document.createElement('button'),panel=document.createElement('section');
 launch.id='gravityLaunch';launch.textContent='Gravity';ui('pxExplore').before(launch);
 panel.id='gTrip';panel.hidden=true;panel.setAttribute('aria-label','Gravity experiment');
 panel.innerHTML=`<div><strong>Earth · Gravity</strong><button id="gPlay">Pause</button><button id="gReplay">Replay</button><button id="gEnd" aria-label="Exit gravity experiment">✕</button></div>
 <div><select id="gAlt" aria-label="Launch altitude"><option value="629">629 km</option><option value="2000" selected>2,000 km</option><option value="6000">6,000 km</option></select><button id="gCirc">Circular</button><button id="gEsc">Escape</button><button id="gFall">Impact</button></div>
 <label>Launch <input type="range" id="gSpeed" min="3" max="13" step=".01" value="7.55"><b id="gValue"></b></label>
 <div><strong id="gKind"></strong><output id="gRead"></output></div>
 <input id="gTime" aria-label="Gravity replay position" type="range" min="0" max="1000" value="0">
 <small>Isolated Earth · No drag · Up to 3 hours in 16 s</small>`;
 ui('pxHint').after(panel);
 const alt=ui('gAlt'),speed=ui('gSpeed'),play=ui('gPlay'),time=ui('gTime');
 const group=new THREE.Group();group.name='Earth gravity experiment';group.visible=false;scene.add(group);
 const path=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0x65dcff,transparent:true,opacity:.66}));
 const trail=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffd37d}));
 const probe=glow(radial(128,[[0,'white'],[.17,'white'],[.32,'#ffcb59'],[1,'rgba(255,175,42,0)']]),0xffffff,1);
 group.add(path,trail,probe);
 let state,points,vertices,playing,stamp,p,kind,center,radius;
 function frame(){
  const top=Math.min(.6,(panel.getBoundingClientRect().bottom+10)/innerHeight);
  const tan=Math.tan(camera.fov*Math.PI/360);
  const distance=radius*(1+1.09/Math.min(innerWidth/innerHeight,1-top)/tan);
  const back=group.localToWorld(new V(0,-.26,1)).sub(group.position).normalize();
  const up=new V().crossVectors(back,new V().crossVectors(camera.up,back)).normalize();
  controls.target.copy(group.localToWorld(center.clone())).addScaledVector(up,top*distance*tan);
  camera.position.copy(controls.target).addScaledVector(back,distance);
  controls.maxDistance=Math.max(state.max,distance*1.5);controls.update()
 }
 function paint(){
  const elapsed=p*points.at(-1)[2];
  const i=Math.min(points.length-2,Math.floor(elapsed/20));
  const a=points[i],b=points[i+1],f=(elapsed-a[2])/(b[2]-a[2]);
  probe.position.copy(vertices[i]).lerp(vertices[i+1],f);
  trail.geometry.setDrawRange(0,Math.floor((i+f)*36/3)*3);
  time.value=Math.round(p*1000);play.textContent=playing?'Pause':p===1?'Start':'Play';
  ui('gKind').textContent=kind;
  ui('gRead').textContent=(elapsed/60).toFixed(1)+' min · '+Math.max(0,Math.round(a[3]+f*(b[3]-a[3])-6371)).toLocaleString('en-US')+' km alt.'
 }
 function restart(v=Number(speed.value)){
  const r=6371+Number(alt.value);
  speed.value=v;ui('gValue').textContent=v.toFixed(2)+' km/s';
  const result=flight(r,v);points=result.points;
  kind=points.at(-1)[3]<=6371?'Surface impact':v>=result.escape?'Escape':Math.abs(v-result.circular)<.006?'Near circular':'Bound orbit';
  const scale=earth.userData.r/6371;
  vertices=points.map(([x,y])=>new V(x*scale,y*scale,0));
  const box=new THREE.Box3().setFromPoints(vertices);
  for(const sign of [-1,1])box.expandByPoint(new V(sign*earth.userData.r,sign*earth.userData.r,0));
  center=box.getCenter(new V());radius=Math.max(earth.userData.r+center.length(),...vertices.map(q=>q.distanceTo(center)));
  // Match each ring of the tube to its integration sample, even near perigee.
  const curve=new THREE.CatmullRomCurve3(vertices);
  curve.getPointAt=(u,out)=>curve.getPoint(u,out);
  curve.getTangentAt=(u,out)=>curve.getTangent(u,out);
  for(const line of [path,trail]){
   line.geometry.dispose();line.geometry=new THREE.TubeGeometry(curve,vertices.length-1,radius*(line===trail?.006:.004),6,false)
  }
  probe.scale.setScalar(radius*.16);
  p=0;playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;paint();frame();stamp=performance.now()
 }
 function update(){
  if(!state)return;
  for(const o of scene.children){
   if(o.visible&&o!==earth&&o!==group&&!o.isLight&&!(o.isPoints&&o.material.sizeAttenuation===false)){
    state.masked.add(o);o.visible=false
   }
  }
  const now=performance.now();
  if(playing&&!document.hidden){p=Math.min(1,p+Math.max(0,now-stamp)/16000);if(p===1)playing=false;paint()}
  stamp=now
 }
 function end(){
  if(!state)return;
  group.visible=false;panel.hidden=true;launch.hidden=false;ui('pxHint').hidden=false;
  document.body.classList.toggle('side-off',state.closed);running=state.running;
  previousClock=performance.now();lastPaint=0;
  controls.minDistance=state.min;controls.maxDistance=state.max;
  camera.position.copy(state.cam);controls.target.copy(state.target);follow=state.follow;fly=state.fly;
  if(follow)prev.copy(objects[follow].position);
  for(const o of state.masked)o.visible=true;
  controls.update();state=null;updateSystem()
 }
 function start(){
  if(state)end();
  if(tourTimer)ui('pxTour').click();
  if(landingActive||marsSurfaceMode||marsSurfaceTransition)resetScene();
  state={min:controls.minDistance,max:controls.maxDistance,running,closed:document.body.classList.contains('side-off'),cam:camera.position.clone(),target:controls.target.clone(),follow,fly,
   masked:new Set()};
  running=false;follow=null;fly=0;tour=false;lastPaint=0;controls.minDistance=earth.userData.r*1.2;
  document.body.classList.add('side-off');details.hidden=true;ui('pxMore').textContent='Data ▾';
  panel.hidden=false;launch.hidden=true;ui('pxHint').hidden=true;
  group.position.copy(earth.position);group.visible=true;
  const normal=sun.position.clone().sub(earth.position).normalize(),right=new V().crossVectors(camera.up,normal).normalize();
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,new V().crossVectors(normal,right),normal));
  circular()
 }
 function circular(){restart(Math.sqrt(398600.435507/(6371+Number(alt.value))))}
 launch.onclick=start;ui('gEnd').onclick=end;ui('gCirc').onclick=circular;
 ui('gEsc').onclick=()=>restart(Math.ceil(100*Math.sqrt(2*398600.435507/(6371+Number(alt.value))))/100);
 ui('gFall').onclick=()=>restart(3);alt.onchange=()=>restart();speed.oninput=()=>restart();
 ui('gReplay').onclick=()=>{frame();p=0;stamp=performance.now();playing=true;paint()};
 play.onclick=()=>{if(p===1)p=0;playing=!playing;stamp=performance.now();paint()};
 time.oninput=()=>{playing=false;p=+time.value/1000;paint()};
 document.addEventListener('visibilitychange',()=>stamp=performance.now());
 window.addEventListener('resize',()=>{if(state)frame()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')end()});
 document.addEventListener('click',e=>{if(state&&e.target.closest('#pxBar,#resetAngle,#planetLanding,[data-body]'))end()},true);
 const normalFocus=focus;focus=k=>{end();normalFocus(k)};
 return {start,update}
})();
