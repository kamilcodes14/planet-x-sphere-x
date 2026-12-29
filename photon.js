// In-scene light travel. Freeze the selected epoch, use physical radii vectors for
// timing and rendered surface positions for the visible part of the journey.
const lightTrip=(()=>{
 const launch=document.createElement('button'),panel=document.createElement('div');
 launch.id='lightLaunch';launch.textContent='☀ Photon';launch.title='Photon journey in 3D';
 ui('pxExplore').before(launch);
 panel.id='lightTrip';panel.hidden=true;
 panel.innerHTML='<div><strong>Sun →</strong><select aria-label="Photon destination"></select><button id="ltPlay">Pause</button><button id="ltAgain">Replay</button><button id="ltEnd" aria-label="Exit photon journey">✕</button></div><div id="ltTimes" role="group" aria-label="Photon playback time"><button value="fit" aria-pressed="true">12 s</button><button value="real" aria-pressed="false">Real time</button><button value="warp" aria-pressed="false">Hypothetical 100× c</button></div><input type="range" min="0" max="1000" value="0" aria-label="Light travel progress"><output></output><small>Fixed positions · Centre-to-centre time · 12 s playback</small>';
 ui('pxHint').after(panel);
 const slider=panel.querySelector('input'),status=panel.querySelector('output'),play=ui('ltPlay');
 const planets=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
 const menu=panel.querySelector('select'),note=panel.querySelector('small');
 menu.add(new Option('All planets','all'));
 const group=new THREE.Group();group.name='Solar photon journeys';scene.add(group);group.visible=false;
 const texture=radial(128,[[0,'white'],[.14,'white'],[.22,'#fff7bf'],[.36,'rgba(255,197,63,.6)'],[1,'rgba(255,157,23,0)']]);
 const cylinder=new THREE.CylinderGeometry(1,1,1,12);
 const routes=[...planets,'pluto','voyager1'].filter(k=>objects[k]&&catalogue[k]).map(k=>{
  const option=new Option(catalogue[k].n,k);menu.add(option);
  const spark=glow(texture,0xffffff,9);
  const beam=new THREE.Mesh(cylinder,new THREE.MeshBasicMaterial({color:0xffcb59,transparent:true,opacity:.85,depthWrite:false}));
  const guide=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffda94,transparent:true,opacity:.52}));
  group.add(beam,spark,guide);
  return {k,option,spark,beam,guide,a:new V(),b:new V(),axis:new V()}
 });
 let state,p,playing,stamp,seconds,active,multi;
 function frame(){
  const aspect=innerWidth/innerHeight,tan=Math.tan(camera.fov*Math.PI/360);
  let mid,back,distance;
  if(!multi){
   const {axis,k}=active[0],dest=objects[k].position;
   mid=sun.position.clone().lerp(dest,.44);
   back=new V().crossVectors(axis,new V(0,1,0)).normalize().add(new V(0,.44,0)).normalize();
   distance=Math.max(42,(sun.position.distanceTo(dest)*.5+24)/aspect)/tan
  }else{
   // Fit the entire system below the controls from a near-polar view.
   const bodies=[sun,...active.map(r=>objects[r.k])];
   const top=Math.min(.48,(panel.getBoundingClientRect().bottom+12)/innerHeight);
   distance=Infinity;
   for(let i=0;i<36;i++){
    const angle=i*Math.PI/36,right=new V(Math.cos(angle),0,Math.sin(angle));
    const eye=new V(-right.z*.12,1,right.x*.12).normalize(),up=new V().crossVectors(eye,right);
    const bounds=v=>{const lo=[],hi=[];for(const o of bodies){
     const x=o.position.dot(v),r=o.userData.r+17;lo.push(x-r);hi.push(x+r)
    }const l=Math.min(...lo),h=Math.max(...hi);return [(h+l)/2,(h-l)/2]};
    const [x,w]=bounds(right),[y,h]=bounds(up);
    const d=Math.max(w/aspect,h/(1-top))/tan+60;
    if(d<distance){distance=d;back=eye;mid=right.multiplyScalar(x).addScaledVector(up,y+top*d*tan)}
   }
  }
  controls.maxDistance=Math.max(state.limit,distance*1.4);
  controls.target.copy(mid);camera.position.copy(mid).addScaledVector(back,distance);controls.update()
 }
 let mode='fit';
 const curved=()=>multi&&mode==='fit';
 const fraction=()=>curved()?p*p:p;
 const duration=()=>mode==='fit'?12:mode==='real'?seconds:seconds/100;
 const modes=Array.from(ui('ltTimes').children);
 for(const button of modes)button.onclick=()=>{
  const at=fraction();
  mode=button.value;
  p=curved()?Math.sqrt(at):at;
  for(const b of modes)b.setAttribute('aria-pressed',String(b===button));
  stamp=performance.now();paint()
 };
 function paint(){
  const elapsed=seconds*fraction();
  const clock=elapsed/(mode==='warp'?100:1);
  const total=seconds/(mode==='warp'?100:1);
  note.textContent=mode==='fit'?'Fixed positions · Light travel shown in 12 s':mode==='real'?'Fixed positions · Light speed · 299,792.458 km/s':'Fixed positions · Fictional speed · 100× light speed';
  let arrived=0,next;
  for(const r of active){
   const {spark,beam,a,b}=r,f=Math.min(1,elapsed/r.seconds);
   spark.position.copy(a).lerp(b,f);
   beam.position.copy(a).lerp(spark.position,.5);beam.scale.y=a.distanceTo(spark.position);beam.visible=f>0;
   beam.material.opacity=multi&&f===1?.42:.9;
   spark.material.opacity=multi&&f===1?.55:1;
   if(f===1)arrived++;else if(!next||r.seconds<next.seconds)next=r
  }
  slider.value=Math.round(p*1000);play.textContent=playing?'Pause':'Play';
  status.textContent=multi?clock.toFixed(1)+' s · '+arrived+'/8 reached · '+(next?'Next '+catalogue[next.k].n:'Arrived'):
    (p===1?'Arrived · ':'')+clock.toFixed(1)+' / '+total.toFixed(1)+' s · '+Math.round(active[0].km).toLocaleString('en-US')+' km'
 }
 function choose(){
  multi=menu.value==='all';active=[];
  for(const r of routes){
   const {k,a,b,axis,beam,spark,guide}=r,o=objects[k];
   const show=!r.option.disabled&&(multi?planets.includes(k):k===menu.value);
   beam.visible=guide.visible=spark.visible=show;
   if(!show)continue;
   axis.subVectors(o.position,sun.position).normalize();
   a.copy(sun.position).addScaledVector(axis,sun.userData.r+.3);
   b.copy(o.position).addScaledVector(axis,-o.userData.r-.1);
   guide.geometry.setFromPoints([a,b]);guide.geometry.computeBoundingSphere();
   beam.quaternion.setFromUnitVectors(new V(0,1,0),axis);
   beam.scale.x=beam.scale.z=multi?.55:.15;
   spark.scale.setScalar(multi?17:9);
   r.km=positions[k].length()*auKm;r.seconds=r.km/299792.458;
   active.push(r)
  }
  seconds=Math.max(...active.map(r=>r.seconds));

  group.visible=true;p=0;playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  paint();frame();stamp=performance.now()
 }
 menu.onchange=choose;
 function update(){
  if(!state)return;
  const now=performance.now();
  if(playing&&!document.hidden){p=Math.min(1,p+(now-stamp)/(duration()*1000));if(p===1)playing=false;paint()}
  stamp=now
 }
 function end(){
  if(!state)return;
  group.visible=false;panel.hidden=true;launch.hidden=false;ui('pxHint').hidden=false;
  running=state.running;previousClock=performance.now();lastPaint=0;
  document.body.classList.toggle('side-off',state.closed);
  controls.maxDistance=state.limit;camera.position.copy(state.cam);controls.target.copy(state.target);follow=state.follow;fly=state.fly;
  if(follow)prev.copy(objects[follow].position);
  controls.update();state=null
 }
 function start(){
  if(state)end();
  if(tourTimer)ui('pxTour').click();
  if(landingActive||marsSurfaceMode||marsSurfaceTransition)resetScene();
  state={limit:controls.maxDistance,running,closed:document.body.classList.contains('side-off'),cam:camera.position.clone(),target:controls.target.clone(),follow,fly};
  running=false;follow=null;fly=0;tour=false;lastPaint=0;
  document.body.classList.add('side-off');details.hidden=true;ui('pxMore').textContent='Data ▾';
  panel.hidden=false;launch.hidden=true;ui('pxHint').hidden=true;
  for(const r of routes)r.option.disabled=!positions[r.k]||!objects[r.k].visible;
  menu.value='all';choose()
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
