// In-scene light travel. Freeze the selected epoch, use physical radii vectors for
// timing and rendered surface positions for the visible part of the journey.
const lightTrip=(()=>{
 const launch=document.createElement('button'),panel=document.createElement('div');
 launch.id='lightLaunch';launch.textContent='☀ Photon';launch.title='Photon journey in 3D';
 ui('pxExplore').before(launch);
 panel.id='lightTrip';panel.hidden=true;
 panel.innerHTML='<div><strong>Sun → Earth</strong><button id="ltPlay">Pause</button><button id="ltAgain">Replay</button><button id="ltEnd" aria-label="Exit photon journey">✕</button></div><input type="range" min="0" max="1000" value="0" aria-label="Light travel progress"><output></output><small>Fixed positions · Centre-to-centre time · 12 s playback</small>';
 ui('pxHint').after(panel);
 const slider=panel.querySelector('input'),status=panel.querySelector('output'),play=ui('ltPlay');
 const group=new THREE.Group();group.name='Sun to Earth light';scene.add(group);group.visible=false;
 const spark=glow(radial(128,[[0,'white'],[.14,'white'],[.22,'#fff7bf'],[.36,'rgba(255,197,63,.6)'],[1,'rgba(255,157,23,0)']]),0xffffff,9);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,1,12),new THREE.MeshBasicMaterial({color:0xffcb59,transparent:true,opacity:.85,depthWrite:false}));
 const guide=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffda94,transparent:true,opacity:.44}));
 group.add(beam,spark,guide);
 let state,p,playing,stamp,seconds,km;
 const a=new V(),b=new V(),axis=new V();
 function frame(){
  const mid=sun.position.clone().lerp(earth.position,.44),back=new V().crossVectors(axis,new V(0,1,0)).normalize().add(new V(0,.44,0)).normalize();
  const distance=Math.max(42,(sun.position.distanceTo(earth.position)*.5+24)*innerHeight/innerWidth)/Math.tan(camera.fov*Math.PI/360);
  controls.target.copy(mid);camera.position.copy(mid).addScaledVector(back,distance);controls.update()
 }
 function paint(){
  spark.position.copy(a).lerp(b,p);
  beam.position.copy(a).lerp(spark.position,.5);beam.scale.y=a.distanceTo(spark.position);beam.visible=p>0;
  slider.value=Math.round(p*1000);
  play.textContent=playing?'Pause':'Play';
  status.textContent=(p===1?'Arrived · ':'')+(p*seconds).toFixed(1)+' / '+seconds.toFixed(1)+' s · '+km.toLocaleString('en-US')+' km'
 }
 function update(){
  if(!state)return;
  const now=performance.now();
  if(playing&&!document.hidden){p=Math.min(1,p+(now-stamp)/12000);if(p===1)playing=false;paint()}
  stamp=now
 }
 function end(){
  if(!state)return;
  group.visible=false;panel.hidden=true;launch.hidden=false;ui('pxHint').hidden=false;
  running=state.running;previousClock=performance.now();lastPaint=0;
  document.body.classList.toggle('side-off',state.closed);
  camera.position.copy(state.cam);controls.target.copy(state.target);follow=state.follow;fly=state.fly;
  if(follow)prev.copy(objects[follow].position);
  controls.update();state=null
 }
 function start(){
  if(state)end();
  if(tourTimer)ui('pxTour').click();
  if(landingActive||marsSurfaceMode||marsSurfaceTransition)resetScene();
  state={running,closed:document.body.classList.contains('side-off'),cam:camera.position.clone(),target:controls.target.clone(),follow,fly};
  running=false;follow=null;fly=0;tour=false;lastPaint=0;
  document.body.classList.add('side-off');details.hidden=true;ui('pxMore').textContent='Data ▾';
  panel.hidden=false;launch.hidden=true;ui('pxHint').hidden=true;
  axis.subVectors(earth.position,sun.position).normalize();
  a.copy(sun.position).addScaledVector(axis,sun.userData.r+.3);
  b.copy(earth.position).addScaledVector(axis,-earth.userData.r-.1);
  guide.geometry.setFromPoints([a,b]);guide.geometry.computeBoundingSphere();
  beam.quaternion.setFromUnitVectors(new V(0,1,0),axis);
  const distance=positions.earth.length()*auKm;
  km=Math.round(distance);seconds=distance/299792.458;
  group.visible=true;frame();p=0;playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  stamp=performance.now();paint()
 }
 launch.onclick=start;ui('ltEnd').onclick=end;
 ui('ltAgain').onclick=()=>{frame();p=0;stamp=performance.now();playing=true;paint()};
 play.onclick=()=>{if(p===1)p=0;playing=!playing;stamp=performance.now();paint()};
 slider.oninput=()=>{playing=false;p=+slider.value/1000;paint()};
 document.addEventListener('visibilitychange',()=>stamp=performance.now());
 window.addEventListener('resize',()=>{if(state)frame()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')end()});
 document.addEventListener('click',e=>{if(state&&e.target.closest('#pxBar,#resetAngle,#planetLanding,[data-body]'))end()},true);
 const normalFocus=focus;focus=k=>{end();normalFocus(k)};
 return {start,update}
})();
