'use strict';
function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const $=id=>document.getElementById(id);
const canvas=$('universe'), keys=Object.keys(flightData), tau=2*Math.PI;
let generation=0, key, record, inside=false, transition, stars, last=0, dirty=true, finalFrame=false;
let yaw=0, pitch=0, distance=3, zoomGoal=3, style='tilt';
const eye=new THREE.PerspectiveCamera(46,1,.0005,80);
const controls=new Set(), pointers=new Map();
// Leave the original telescope view reachable even on devices without WebGL 2.
const context=canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance'});
if(!context){
 $('photo').href='./#'+(keys.includes(location.hash.slice(1))?location.hash.slice(1):'whirlpool');
 $('notice').textContent='3D flight needs WebGL 2. Open Telescope to explore the original images.';
 throw Error('WebGL 2 required');
}
const renderer=new THREE.WebGLRenderer({canvas,context});
const gl=renderer.getContext(), debugInfo=gl.getExtension('WEBGL_debug_renderer_info');
const touch=matchMedia('(pointer: coarse)');
const software=debugInfo&&/swiftshader|llvmpipe|softpipe/i.test(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
const projection=new THREE.Camera(), plane=new THREE.PlaneGeometry(2,2);
const volume=volumeMaterial(), uniforms=volume.uniforms;
const quad=new THREE.Mesh(plane,volume);quad.frustumCulled=false;
const surface=new THREE.WebGLRenderTarget(2,2,{depthBuffer:false,stencilBuffer:false});
// Screen-space composite. Never transform the ray-marched image a second
// time with the flight camera used to draw the embedded stars.
const background=new THREE.Mesh(plane,new THREE.ShaderMaterial({
 uniforms:{volumeImage:{value:surface.texture}},depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'uniform sampler2D volumeImage; varying vec2 coord; void main(){gl_FragColor=texture2D(volumeImage,coord);}'
}));
background.frustumCulled=false;background.renderOrder=-10;
const scene=new THREE.Scene();scene.add(background);
const starMaterial=new THREE.ShaderMaterial({
 transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,
 uniforms:{pixel:{value:1},medium:{value:surface.texture},viewport:{value:new THREE.Vector2()}},
 vertexShader:`
 attribute vec3 tint;
 attribute float size;
 uniform float pixel;
 varying vec3 light;
 varying float diffraction,obscuration;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  float magnify=clamp(1.45/max(-p.z,.001),.48,12.);
  bool farStar=size<0.;
  float radius=abs(size)*(farStar?1.:sqrt(magnify));
  float fade=farStar?1.:smoothstep(.001,.038,-p.z);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(pixel*radius,1.5,76.);
  diffraction=smoothstep(6.,18.,radius);
  obscuration=farStar?1.:.56*smoothstep(.08,.62,-p.z);
  light=tint*fade*(farStar ? .82:clamp(sqrt(magnify),.64,2.));
 }`,
 fragmentShader:`
 uniform vec2 viewport;
 uniform sampler2D medium;
 varying vec3 light;
 varying float diffraction,obscuration;
 void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  float spikes=exp(-min(abs(p.x),abs(p.y))*54.)*exp(-r*4.);
  float profile=exp(-r*17.)+.12*exp(-r*4.)+diffraction*.32*spikes;
  // Background stars see the full column. Attenuation of stars
  // embedded in the gas is a depth-weighted approximation.
  float transmittance=texture2D(medium,gl_FragCoord.xy/viewport).a;
  gl_FragColor=vec4(light*profile*mix(1.,transmittance,obscuration),1.);
 }`
});
function starCloud(image,model,bounds){
 const rand=rng(1903+keys.indexOf(key)*107);
 const positions=[],tints=[],sizes=[];
 function star(x,y,z,r,g,b,s){
  positions.push(x,y,z);tints.push(r,g,b);sizes.push(s);
 }
 const gauss=()=>rand()+rand()+rand()+rand()-2;
 // The outer star field stays in world space during the flight.
 for(let i=0;i<13800;i++){
  const a=rand()*tau,t=rand()*2-1,s=Math.sqrt(1-t*t),d=9+rand()*15;
  const k=rand()**6,b=.2+.66*rand(),cool=rand();
  star(d*s*Math.cos(a),d*t,d*s*Math.sin(a),b*(.52+cool*.6),b*.84,b*(1.2-cool*.45),-(1.6+4.5*k+8*k**20));
 }
 const c=document.createElement('canvas');c.width=700;c.height=700;
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0,700,700);
 const pixels=ctx.getImageData(0,0,700,700).data;
 const galaxy=model<=2;
 for(let i=0;i<(galaxy?345000:34000);i++){
  const u=rand(),v=rand(),a=u*2-1,b=1-2*v,r2=a*a+b*b;
  if(r2>1.06)continue;
  const j=4*((u*700|0)+(v*700|0)*700);
  const R=pixels[j]/255,G=pixels[j+1]/255,B=pixels[j+2]/255,L=Math.max(R,G,B);
  if(rand()>L*L*1.8*(1-Math.max(0,r2-.68)*2.5))continue;
  const x=a*bounds.x,y=b*bounds.y;
  let z;
  if(galaxy){
   const companion=model===1&&x>.45;
   const r=Math.hypot(x-(model===1?(companion ? .69:-.225):0),y-(companion ? .215:0));
   const sigma=.032+.14*Math.exp(-r*r/.018);
   z=model===2?gauss()*.51:gauss()*sigma+.024*Math.sin(x*4)*b+(companion ? .11:0);
  }else if(model===3){
   z=(rand()<.5?-1:1)*Math.sqrt(Math.max(0,.46-r2))*.78+.12*gauss();
  }else if(model===4){
   z=gauss()*(.15+.3*Math.abs(x))-.22*x;
  }else z=gauss()*.36+(model===5?-.2*Math.tanh(b*6):.22*Math.sin(3.6*a+b));
  const flash=rand()**7,s=rand();
  const light=(galaxy ? .125:.32)*(.28+.77*rand()+flash*1.2);
  const strength=light/(L+.045);
  star(x,y,z,(R+.14*s)*strength,(G+.12)*strength,(B+.21*(1-s))*strength,
       (galaxy?1.85:2.5)+flash*(galaxy?3.:4.8)+Math.pow(s,400)*13.);
 }
 const geom=new THREE.BufferGeometry();
 for(const [name,array,n] of [['position',positions,3],['tint',tints,3],['size',sizes,1]])geom.setAttribute(name,new THREE.Float32BufferAttribute(array,n));
 const points=new THREE.Points(geom,starMaterial);points.frustumCulled=false;return points;
}

function formatLightYears(ly){return (ly>=1e6?(ly/1e6)+' million':ly.toLocaleString('en-US'))+' light-years'}
const depth=[.26,.35,.99,.94,.78,.92,.98];
function setObject(){
 const id=location.hash.slice(1);
 key=keys.includes(id)?id:'whirlpool';
 record=flightData[key];
 const {label,number,ly,source,credit,model}=record;
 document.title=label+' · Planet X';
 $('title').textContent=label;
 $('meta').textContent=number+'  ·  ≈ '+formatLightYears(ly);
 $('photo').href='./#'+key;
 $('credit').href=source;
 $('credit').textContent=record.telescope+' · '+(credit==='ESO'?'ESO':key==='redspider'?'ESA':'NASA / ESA');
 $('fullcredit').textContent='Image credit — '+credit;
 for(const a of $('library').children)a.classList.toggle('active',a.hash==='#'+key);
 $('notice').hidden=false;
 $('notice').textContent='Building the 3D view…';
 if(stars){scene.remove(stars);stars.geometry.dispose();stars=null}
 if(uniforms.photo.value){uniforms.photo.value.dispose();uniforms.photo.value=null}
 clearMotion();
 setPanels();
 const chosen=++generation;
 new THREE.TextureLoader().load('deep-sky/'+key+'.jpg',texture=>{
  if(chosen!==generation){texture.dispose();return}
  const aspect=texture.image.width/texture.image.height;
  uniforms.halfSize.value.set(Math.min(1,aspect),Math.min(1,1/aspect),depth[model]);
  uniforms.photo.value=texture;uniforms.model.value=model;
  uniforms.exposure.value=record.exposure||1.6;
  stars=starCloud(texture.image,model,uniforms.halfSize.value);scene.add(stars);
  preset('tilt',true);
  $('notice').hidden=true;
 },undefined,()=>{if(generation===chosen)$('notice').textContent='Image unavailable. Choose another object or try Telescope.'});
}

// In a spiral galaxy the local horizon is the disc, with +Z pointing up.
const discUp=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);
function orientation(){
 const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch,yaw,0,'YXZ'));
 return inside&&record.model<=1?q.premultiply(discUp):q;
}
function atAngles(a,p,d){
 return new THREE.Vector3(Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)).multiplyScalar(d)
}
function outsideDistance(){
 const b=uniforms.halfSize.value;
 return 2.96*Math.max(b.x/(eye.aspect*.85),b.y,.77)
}
function setHint(){
 $('hint').textContent=inside?(touch.matches?'Drag to look · Hold arrows to fly':'Drag to look · WASD to fly · Q / E for height'):'Drag to orbit · Scroll or pinch to zoom';
 $('steer').hidden=!inside;
 $('enter').querySelector('span').textContent=inside?'Exit flight':'Fly inside';
 for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('on',b.dataset.view===style);
}
function preset(name,now=false){
 const initial=eye.position.clone(),size=outsideDistance();
 if(!stars)return;
 if(name==='inside'&&inside)name='tilt';
 inside=name==='inside';style=name;
 clearMotion();
 const disc=record.model<2, edge=record.model===2;
 if(name==='front'){yaw=0;pitch=0}
 if(name==='tilt'){yaw=disc?-.18:edge ? .13:.23;pitch=disc ? .49:edge ? .045:.105}
 if(name==='edge'){yaw=edge ? .08:disc?-.08:Math.PI*.5;pitch=edge||disc?1.47:.04}
 distance=zoomGoal=size*(name==='edge'&&disc ? .87:1);
 let pos=atAngles(yaw,pitch,distance);
 if(inside){
  pos=disc?new THREE.Vector3(.24,-.4,.03):new THREE.Vector3(.17,-.07,.14);
  const target=new THREE.Vector3();
  if(key==='whirlpool'){pos.set(.095,-.395,.036);target.set(-.22,0,0)}
  if(edge)pos.set(.3,.015,.12);
  if(key==='trifid'){pos.set(-.12,-.11,.2);target.set(.01,.025,0)}
  if(key==='crab'){pos.set(.12,-.32,.27);target.set(-.55,.17,-.032)}
  if(key==='redspider')pos.set(.37,.03,.14);
  const view=pos.clone().sub(target).normalize();
  if(disc)view.applyQuaternion(discUp.clone().invert());
  yaw=Math.atan2(view.x,view.z);pitch=Math.asin(view.y);
 }
 const rotation=orientation();
 transition={start:performance.now(),duration:now||matchMedia('(prefers-reduced-motion: reduce)').matches?0:inside?1850:1100,
  initial,pos,rot0:eye.quaternion.clone(),rotation};
 setHint();dirty=true;
}
function clearMotion(){controls.clear();pointers.clear();transition=null}
function navigate(i){location.hash=keys[(keys.indexOf(key)+keys.length+i)%keys.length]}
function setPanels(id){
 for(const [panel,button] of [['library','choose'],['note','about']]){
  $(panel).hidden=id!==panel||!$(panel).hidden;
  $(button).setAttribute('aria-expanded',String(!$(panel).hidden));
 }
}
for(const [id,entry] of Object.entries(flightData)){
 const a=document.createElement('a');a.href='#'+id;
 a.innerHTML='<img alt="" src="deep-sky/preview/'+id+'.jpg">'+entry.label+'<span>'+entry.number+'</span>';
 a.onclick=()=>setPanels();
 $('library').append(a);
}
$('choose').onclick=()=>setPanels('library');$('about').onclick=()=>setPanels('note');
$('next').onclick=()=>navigate(1);$('prev').onclick=()=>navigate(-1);
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>preset(b.dataset.view);
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);controls.add(b.dataset.key)};
 b.onlostpointercapture=()=>controls.delete(b.dataset.key);
}
window.addEventListener('hashchange',setObject);
window.addEventListener('blur',()=>{controls.clear();pointers.clear()});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Escape'){
  if(!$('library').hidden||!$('note').hidden)setPanels();
  else if(inside)preset('tilt');
  else location.href='./#'+key;
 }else if(e.code==='ArrowRight')navigate(1);
 else if(e.code==='ArrowLeft')navigate(-1);
 else controls.add(e.code);
});
window.addEventListener('keyup',e=>controls.delete(e.code));
function dolly(by){
 if(!stars||transition)return;
 if(inside){eye.translateZ(by*.15);eye.position.clampLength(0,3.4)}
 else zoomGoal=Math.min(outsideDistance()*2.4,Math.max(.045,zoomGoal*Math.exp(by)));
 dirty=true;
}
canvas.addEventListener('wheel',e=>{e.preventDefault();dolly(Math.max(-.36,Math.min(.36,e.deltaY*.0014)))},{passive:false});
canvas.onpointerdown=e=>{
 setPanels();canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
 const current=pointers.get(e.pointerId);
 if(!current||transition)return;
 const next=new THREE.Vector2(e.clientX,e.clientY);
 if(pointers.size===2){
  const other=[...pointers.values()].find(o=>o!==current);
  dolly(Math.log(Math.max(1,other.distanceTo(current))/Math.max(1,other.distanceTo(next))));
 }else{
  yaw-=(next.x-current.x)*.005;
  pitch=THREE.MathUtils.clamp(pitch+(next.y-current.y)*.005,-1.564,1.564);
  if(!inside&&style!=='orbit'){style='orbit';setHint()}
  dirty=true;
 }
 current.copy(next)
};
function resize(){
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight,false);
 starMaterial.uniforms.pixel.value=renderer.getPixelRatio();
 renderer.getDrawingBufferSize(starMaterial.uniforms.viewport.value);
 if(stars&&!inside)preset(style==='orbit'?'tilt':style,true);
 dirty=true;
}
window.addEventListener('resize',resize);
function renderCloud(preview){
 const aspect=eye.aspect, speed=preview?(software ? .24:touch.matches ? .41:.56):1;
 const h=Math.ceil(Math.min(canvas.height,Math.sqrt((software?780000:1630000)/aspect))*speed);
 surface.setSize(Math.ceil(h*aspect),h);
 uniforms.viewAxes.value.setFromMatrix4(eye.matrixWorld);
 uniforms.eye.value.copy(eye.position);
 uniforms.samples.value=preview?(software?36:60):128;
 const f=Math.tan(eye.fov*Math.PI/360);
 uniforms.fovScale.value.set(aspect*f,f);
 renderer.setRenderTarget(surface);renderer.render(quad,projection);
 renderer.setRenderTarget(null);renderer.render(scene,eye);
}
let stable=0;
function frame(t){
 requestAnimationFrame(frame);
 const dt=Math.max(0,Math.min(.08,(t-last)*.001));last=t;
 if(!stars||(!dirty&&!finalFrame&&!transition&&!controls.size&&Math.abs(distance-zoomGoal)<=.0002))return;
 const changingView=!!transition;
 if(transition){
  const tr=transition,u=tr.duration?THREE.MathUtils.clamp((t-tr.start)/tr.duration,0,1):1;
  const k=u*u*(3-2*u);
  eye.position.lerpVectors(tr.initial,tr.pos,k);
  eye.quaternion.copy(tr.rot0).slerp(tr.rotation,k);
  if(u===1)transition=null;
  dirty=true;
 }else{
  eye.quaternion.copy(orientation());
  const held=k=>Number(controls.has(k));
  const dz=held('KeyS')-held('KeyW');
  if(inside){
   const dx=held('KeyD')-held('KeyA'),dy=held('KeyE')-held('KeyQ');
   if(dx||dy||dz){
    const d=dt*(held('ShiftLeft') ? .58:.14);
    eye.translateX(d*dx);eye.translateY(d*dy);eye.translateZ(d*dz);
    eye.position.clampLength(0,3.4);dirty=true;
   }
  }else{
   if(dz)dolly(dz*dt*1.2);
   if(Math.abs(distance-zoomGoal)>.0002){
    distance+=(zoomGoal-distance)*(1-Math.exp(-13*dt));dirty=true;
   }
   eye.position.copy(atAngles(yaw,pitch,distance));
  }
 }
 if(dirty){
  eye.updateMatrixWorld();
  const preview=changingView||!!pointers.size||controls.size>0||Math.abs(distance-zoomGoal)>.0002;
  renderCloud(preview);
  dirty=false;finalFrame=preview;stable=t;
 }else if(finalFrame&&t-stable>145){
  renderCloud(false);finalFrame=false;
 }
}
resize();setObject();requestAnimationFrame(frame);
