function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
function createCosmos(canvas,atlas,fly,invalidate){
 const T=THREE,V=T.Vector3, {objects,AU}=atlas, smooth=T.MathUtils.smoothstep, clamp=T.MathUtils.clamp;
 const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!context)throw Error('WebGL 2 is needed to fly. You can still open the observatory.');
 const renderer=new T.WebGLRenderer({canvas,context}),info=context.getExtension('WEBGL_debug_renderer_info');
 const software=info&&/swiftshader|llvmpipe|softpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
 const mobile=matchMedia('(pointer:coarse)').matches;
 const camera=new T.PerspectiveCamera(46,1,.00003,2000),flat=new T.Camera();
 renderer.autoClear=false;renderer.setClearColor(0,0);
 const plane=new T.PlaneGeometry(2,2),loader=new T.TextureLoader(),list=Object.values(objects);
 const shaderQuad=(fragment,uniforms,extra={})=>{
  const mesh=new T.Mesh(plane,new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms,
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 uv0;\n'+fragment,...extra}));
  mesh.frustumCulled=false;return mesh;
 };
 const photo=loader.load('sky/sky2.jpg',invalidate);
 photo.wrapS=T.RepeatWrapping;
 const sky=shaderQuad(`
 uniform sampler2D sky;
 uniform mat3 basis;
 uniform vec2 fov;
 uniform float local,gain;
 void main(){
  vec3 v=basis*normalize(vec3((2.*uv0-1.)*fov,-1.));
  vec2 uv=vec2(.5+atan(v.x,-v.z)/6.283185,.5+asin(clamp(v.y,-1.,1.))/3.141593);
  vec3 rgb=texture2D(sky,uv).rgb;
  rgb=pow(rgb,vec3(1.45))*vec3(.59,.72,.93);
  vec3 bg=vec3(.003,.007,.016)+vec3(.005,.009,.016)*pow(1.-abs(v.y),4.);
  gl_FragColor=vec4(bg+rgb*gain*local,1.);
 }`,{sky:{value:photo},basis:{value:new T.Matrix3()},fov:{value:new T.Vector2()},gain:{value:1},local:{value:1}});
 const mist=new T.WebGLRenderTarget(2,2,{depthBuffer:false,stencilBuffer:false});
 const comp=shaderQuad(`
 uniform sampler2D cloud;
 uniform float strength;
 void main(){
  vec4 v=texture2D(cloud,uv0);
  gl_FragColor=vec4(max(v.rgb-vec3(.004,.009,.022),vec3(0.))*strength,(1.-v.a)*strength);
 }`,{cloud:{value:mist.texture},strength:{value:1}},{
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,transparent:true
 });
 let quad=null,exposure=1,quality=1,cacheTime=0,textureCount=0;
 const clouds=new Map();
 const starUniforms={pixel:{value:1},power:{value:1},dust:{value:mist.texture},viewport:{value:new T.Vector2()},attenuate:{value:0},nearby:{value:0}};
 const starMaterial=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending,uniforms:starUniforms,
  vertexShader:`
  attribute vec3 tint;
  attribute float size;
  uniform float pixel,power,nearby;
  varying vec3 light;
  varying float spikes,behind;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   float s=mix(1.,clamp(sqrt(1.4/max(.0001,-p.z)),.36,4.),nearby);
   float r=s*size;
   gl_PointSize=clamp(pixel*r,1.55,98.);
   spikes=smoothstep(9.,32.,r);
   behind=.66*smoothstep(.06,1.,-p.z);
   light=power*tint*min(s,2.)*smoothstep(.001,.022,-p.z);
  }`,
  fragmentShader:`
  uniform vec2 viewport;
  uniform sampler2D dust;
  uniform float attenuate;
  varying vec3 light;
  varying float spikes,behind;
  void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float r2=dot(p,p);
   float airy=exp(-r2*20.)+.099*exp(-r2*4.8);
   float rays=exp(-min(abs(p.x),abs(p.y))*74.)*exp(-r2*3.);
   float thru=1.;
   if(attenuate>0.)thru=mix(1.,texture2D(dust,gl_FragCoord.xy/viewport).a,attenuate*behind);
   gl_FragColor=vec4(light*thru*(airy+spikes*.28*rays),1.);
  }`
 });
 function population(build){
  const pos=[],colors=[],sizes=[];
  build((x,y,z,r,g,b,size)=>{pos.push(x,y,z);colors.push(r,g,b);sizes.push(size)});
  const g=new T.BufferGeometry();
  for(const [name,array,n] of [['position',pos,3],['tint',colors,3],['size',sizes,1]])g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  const points=new T.Points(g,starMaterial);points.frustumCulled=false;return points;
 }
 const stars=population(add=>{
  const r=rng(71128);
  for(let i=0;i<20200;i++){
   const h=2*r()-1,a=r()*6.283185,t=Math.sqrt(1-h*h),b=.18+.77*r()**2.3,f=r(),k=r()**8;
   add(t*Math.sin(a)*80,h*80,t*Math.cos(a)*80,(.56+.61*f)*b,.85*b,(1.27-.56*f)*b,1.44+4.6*k+12*k**38);
  }
 });
 // Moving among the stars reveals parallax at neighbourhood and Galactic scales.
 const neighbourhood=population(add=>{
  const r=rng(19121);
  for(let i=0;i<11000;i++){
   const h=2*r()-1,a=r()*6.283185,d=r()**1.7*82+.2,t=Math.sqrt(1-h*h),c=r()*.6+.17;
   add(d*t*Math.cos(a),d*h,d*t*Math.sin(a),c*.8,c,c*1.25,2+r()**6*5);
  }
 });
 // Faint particle shells give the intermediate scales a motion reference.
 // Keep the small bodies in the ecliptic and taper them before we leave.
 const belt=population(add=>{
  const r=rng(713);
  for(let j=0;j<4700;j++){
   const a=r()*Math.PI*2,dist=2.1+r()*.55+r()*.58;
   const x=atlas.orbital([Math.sin(a)*dist,Math.cos(a)*dist,(r()+r()-1)*.24]).divideScalar(AU);
   const l=.06+.62*r()**3;
   add(x.x,x.y,x.z,l,l*.95,l*.85,1.6+r()**5*2.6);
  }
 });
 const lamps={
  orion:[[-.106,.099,-.097],[-.342,.582,.025]],
  trifid:[[-.091,-.467,.188],[-.262,.187,-.213]],
  redspider:[[.077,-.012,-.016]],crab:[[.06,.04,.008]]
 };
 function clusters(o,image,bounds){
  const c=document.createElement('canvas');c.width=720;c.height=720;
  const ctx=c.getContext('2d');ctx.drawImage(image,0,0,720,720);
  const pixels=ctx.getImageData(0,0,720,720).data;
  const rand=rng(512+list.indexOf(o)*193),gauss=()=>rand()+rand()+rand()+rand()-2;
  const gal=o.model<3,spiral=o.model<2;
  return population(add=>{
   const count=gal?(software?260000:380000):38000;
   for(let i=0;i<count;i++){
    const u=rand(),v=rand(),a=u*2-1,b=1-2*v,r2=a*a+b*b;
    if(r2>1.055)continue;
    const j=4*((u*720|0)+(v*720|0)*720);
    const R=pixels[j]/255,G=pixels[j+1]/255,B=pixels[j+2]/255,L=Math.max(R,G,B);
    if(rand()>L*L*(o.id==='andromeda'?9:1.9)*(1-smooth(r2,.64,1.055)))continue;
    const x=a*bounds.x,y=b*bounds.y;
    let z;
    if(spiral){
     const comp=o.model===1&&x>.45;
     const r=Math.hypot(x-(o.model===1?(comp ? .69:-.225):0),y-(comp ? .215:0));
     const sigma=.033+.139*Math.exp(-r*r/.018);
     z=gauss()*sigma+.024*Math.sin(x*4)*b+(comp ? .11:0);
    }else if(o.model===2)z=gauss()*.51;
    else if(o.model===3)z=(rand()<.5?-1:1)*Math.sqrt(Math.max(0,.46-r2))*.78+.12*gauss();
    else if(o.model===4)z=gauss()*(.15+.3*Math.abs(x))-.22*x;
    else z=gauss()*.36+(o.model===5?-.2*Math.tanh(b*6):.22*Math.sin(3.6*a+b));
    const k=rand()**7,s=rand(),l=(gal ? .133:.32)*(.25+.85*rand()+k*1.27)/(L+.045);
    add(x,y,z,(R+.15*s)*l,(G+.12)*l,(B+.18*(1-s))*l,(gal?1.88:2.6)+k*(gal?3.1:4.85)+Math.pow(s,400)*13);
    // Luminous, cool clusters mark star-forming patches in the arms.
    if(spiral&&rand()<.008&&B>R*.87&&L>.31){
     for(let n=0;n<19;n++){
      const v=.002+rand()**3*.013,b=.1+.5*rand();
      add(x+gauss()*v,y+gauss()*v,z+gauss()*v,.56*b,.75*b,b,1.6+rand()**3*4.5);
     }
    }
   }
   for(const [x,y,z] of lamps[o.id]||[]){
    add(x,y,z,1.28,1.54,2.05,34);
    for(let i=0;i<48;i++){
     const v=.009+rand()**2*.038;
     add(x+gauss()*v,y+gauss()*v,z+gauss()*v,.45,.61,.94,2.5+rand()**6*10);
    }
   }
  });
 }
 function prepare(o){
  if(o.type==='minor'){
   if(!o.mesh){
    o.light=new V();o.mesh=makeMinorBody(o,software||mobile);worlds.add(o.mesh)
   }
   return
  }
  if(o.type==='world'){
   if(!o.mesh){
    o.light=new V(-.84,.39,.50);
    o.mesh=planets.make(o.id,{orbital:!!o.axis,lightDir:o.light});
    if(o.axis){
     o.mesh.quaternion.copy(o.axis);
     o.mesh.getObjectByName('surface').rotation.y=o.spin;
    }
    worlds.add(o.mesh);
   }
   return;
  }
  if(o.type!=='cloud'||clouds.has(o))return;
  const entry={time:++cacheTime};clouds.set(o,entry);
  loader.load(o.image,texture=>{
   let img=texture.image;
   if(o.id==='andromeda'){
    // Map the observed long and short axes of the inclined UV mosaic
    // into the model's disc plane before assigning stars their heights.
    const c=document.createElement('canvas');c.width=c.height=2304;
    const ctx=c.getContext('2d');ctx.translate(1152,1152);ctx.scale(1,3.06);ctx.rotate(-.91);
    ctx.filter='blur(2px)';ctx.drawImage(img,-.457*2304,-.49*2304,2304,2304);
    // Warm foreground stars in the UV mosaic are point sources, not
    // extended stellar columns. Exclude them from the inferred gas field.
    const frame=ctx.getImageData(0,0,c.width,c.height),pix=frame.data;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
     const j=(y*c.width+x)*4;
     if(pix[j]>pix[j+2]*1.15&&(x-1152)**2+(y-1152)**2>112**2){
      const weight=(pix[j+2]+1)/(pix[j]+1);
      pix[j]*=weight;pix[j+1]*=weight;pix[j+2]*=weight;
     }
    }
    ctx.putImageData(frame,0,0);
    img=c;texture.dispose();texture=new T.CanvasTexture(c);
   }
   const aspect=img.width/img.height;
   entry.bounds=new V(Math.min(1,aspect),Math.min(1,1/aspect),[.26,.35,.99,.94,.78,.92,.98][o.model]);
   entry.points=clusters(o,img,entry.bounds);
   entry.points.quaternion.copy(o.basis);
   entry.texture=texture;entry.born=performance.now();textureCount++;
   if(textureCount>4){
    const oldest=Array.from(clouds).filter(([k,v])=>k!==o&&k!==fly.target&&v.texture).sort((a,b)=>a[1].time-b[1].time)[0];
    if(oldest){
     oldest[1].texture.dispose();oldest[1].points.geometry.dispose();clouds.delete(oldest[0]);textureCount--;
    }
   }
   invalidate();
  },undefined,()=>{entry.failed=true;invalidate()});
 }
 const worlds=new T.Scene(),planets=createPlanets(invalidate);
 const orbits=new T.Scene();
 for(const id of ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']){
  const o=objects[id],p=o.pos.clone(),vel=atlas.orbital(o.ref.slice(3)),normal=p.clone().cross(vel).normalize();
  // Relative two-body elements include the orbiting planet's mass.
  const mu=(objects.sun.gm+o.gm)*86400**2*atlas.km**3;
  const ev=vel.clone().cross(p.clone().cross(vel)).divideScalar(mu).sub(p.clone().normalize());
  const focus=ev.clone().normalize(),e=ev.length(),l=p.clone().cross(vel).lengthSq()/mu;
  const points=[];
  for(let i=0;i<320;i++){
   const a=i/320*2*Math.PI;
   points.push(focus.clone().applyAxisAngle(normal,a).multiplyScalar(l/(1+e*Math.cos(a))/AU));
  }
  orbits.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x87b7d9,transparent:true,opacity:.4,depthWrite:false})));
 }
 function sunlike(o){
  const m=new T.Mesh(new T.SphereGeometry(1,64,40),new T.ShaderMaterial({
   uniforms:{color:{value:new T.Color(o.color)}},
   vertexShader:'varying vec3 n; varying vec3 pt; void main(){n=normalMatrix*normal;pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform vec3 color;varying vec3 n; varying vec3 pt;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float field(vec3 p){
    vec3 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),a.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),a.x),a.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),a.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),a.x),a.y),a.z);
   }
   void main(){float v=.28*field(pt*37.)+.49*field(pt*122.)+.23*field(pt*370.);
   float heat=.27+.65*pow(max(0.,n.z),.43)+.37*v;
   gl_FragColor=vec4(mix(color*heat,vec3(1.),smoothstep(.7,1.33,heat)*.9),1.);}`
  }));worlds.add(m);return m;
 }
 const glows=new T.Scene();
 const glowTexture=(()=>{
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [u,a] of [[0,1],[.026,.93],[.057,.48],[.115,.23],[.22,.091],[.56,.018],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return new T.CanvasTexture(c);
 })();
 for(const o of list){
  if(o.type==='system')continue;
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:o.color||(o.id==='sun'?0xffc483:o.type==='lens'?0xff9d65:0xc7ddff),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  o.glow=s;glows.add(s);
 }
 let lens=null,ringPatch;
 const buffer=new T.WebGLRenderTarget(2,2,{depthBuffer:true});
 const present=shaderQuad('uniform sampler2D frame; void main(){gl_FragColor=texture2D(frame,uv0);}',{frame:{value:buffer.texture}});
 function resize(){
  camera.aspect=fly.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,software?1:1.7));
  renderer.setSize(innerWidth,innerHeight,false);
 }
 function drawCloud(o,gain,moving,t){
  prepare(o);
  const e=clouds.get(o);if(!e?.texture)return false;
  e.time=++cacheTime;
  if(t-e.born<300)moving=true;
  gain*=smooth(t-e.born,0,300);
  if(!quad){
   quad=new T.Mesh(plane,volumeMaterial());quad.frustumCulled=false;
  }
  const u=quad.material.uniforms;
  const inv=o.basis.clone().invert();
  const axes=new T.Matrix4().makeRotationFromQuaternion(inv.clone().multiply(fly.rot));
  u.viewAxes.value.setFromMatrix4(axes);
  u.eye.value.copy(fly.pos).sub(o.pos).multiplyScalar(1/o.r).applyQuaternion(inv);
  u.model.value=o.model;u.halfSize.value.copy(e.bounds);u.photo.value=e.texture;
  u.exposure.value=o.exposure*exposure;
  u.fovScale.value.copy(sky.material.uniforms.fov.value);
  const speed=moving?(software ? .26:mobile ? .41:.58)*quality:1;
  const h=Math.ceil(Math.min(innerHeight*Math.min(devicePixelRatio,1.7),Math.sqrt((software?310000:1550000)/camera.aspect))*speed);
  mist.setSize(Math.ceil(h*camera.aspect),h);
  u.samples.value=moving?(software?28:54):(software?75:126);
  renderer.setRenderTarget(mist);renderer.render(quad,flat);
  renderer.setRenderTarget(null);
  comp.material.uniforms.strength.value=gain;
  renderer.render(comp,flat);
  e.points.position.copy(o.pos).sub(fly.pos).multiplyScalar(1/o.r);
  // r128 only updates matrixWorld automatically for a Scene root.
  e.points.updateMatrixWorld(true);
  starUniforms.power.value=gain*exposure;
  starUniforms.nearby.value=1;starUniforms.attenuate.value=1;
  renderer.render(e.points,camera);
  return t-e.born<315;
 }
 function render(t,moving,dt){
  const p=fly.pos,local=p.length(),solar=local/AU;
  camera.quaternion.copy(fly.rot);camera.updateMatrixWorld();
  if(moving&&dt>0)quality=clamp(quality*(dt>.046 ? .91:dt<.023?1.035:1),.56,1.12);
  else quality=1;
  // The same camera and scene remain live while rendering at reduced
  // resolution in motion. Restore native detail on the first settled frame.
  const ratio=Math.min(devicePixelRatio,software?1:1.7);
  const motionRatio=software?Math.min(.8,Math.sqrt(330000/(innerWidth*innerHeight))):mobile?1:1.25;
  const nextRatio=moving?Math.min(ratio,motionRatio):ratio;
  if(nextRatio!==renderer.getPixelRatio())renderer.setPixelRatio(nextRatio);
  const cloudsHere=[];
  let brightness=0;
  for(const o of list){
   const rel=o.pos.clone().sub(p),d=rel.length(),ratio=d/o.r;
   o.range=d;
   if(o.type==='system')continue;
   if(o.type==='cloud'){
    let gain=1-smooth(ratio,10,27);
    if(o.id==='milkyway')gain*=smooth(local,6700,17200)*smooth(d,250,3700);
    if(gain>.001)cloudsHere.push([o,gain]);
   }else if(o.type!=='lens'){
    const show=ratio<Math.min(innerHeight*2,1600);
    if(show&&!o.mesh){if(o.type==='star')o.mesh=sunlike(o);else prepare(o)}
    if(o.mesh){
     o.mesh.visible=show;
     // Normalising each sphere by the same factor as its centre preserves its
     // angular size, even when its true radius is below float precision.
     if(show){
      o.mesh.position.copy(rel).setLength(4);
      o.mesh.scale.setScalar(4/ratio);
      if(o.light&&o.id!=='sun'&&!o.hypothetical)
       o.light.copy(o.pos).negate().transformDirection(camera.matrixWorldInverse);
     }
    }
    if(o.type==='star'||o.id==='sun')brightness=Math.max(brightness,1-smooth(ratio,4,55));
   }
   const star=o.id==='sun'||o.type==='star';
   const scale=star?clamp((o.id==='sun'?7:12)/ratio,.032,3.6):o.type==='cloud'?clamp(1.8/ratio,.006,.4):.025;
   const alpha=star?(1-smooth(d,12,120))*(o.type==='star'?2.5:1):o.type==='cloud'?smooth(ratio,10,32)*(1-smooth(ratio,95,240)):smooth(ratio,220,980)*(1-smooth(ratio,100000,750000));
   const s=o.glow;
   s.visible=alpha>.001;
   if(s.visible){s.position.copy(rel).setLength(6);s.scale.setScalar(6*scale);s.material.opacity=alpha*(star?1:.77)}
  }
  const bh=objects.blackhole,dist=bh.range/bh.r,drawHole=dist<3000;
  const goal=1.05-.68*brightness-.52*(1-smooth(dist,20,120));
  exposure+=(goal-exposure)*(1-Math.exp(-dt*4.5));
  renderer.setRenderTarget(null);renderer.clear();
  const s=sky.material.uniforms;s.gain.value=exposure*.57;
  s.local.value=1-smooth(local,6700,16800);
  s.basis.value.setFromMatrix4(camera.matrixWorld);
  const tan=1/camera.projectionMatrix.elements[5];s.fov.value.set(tan*camera.aspect,tan);
  renderer.render(sky,flat);
  starUniforms.pixel.value=renderer.getPixelRatio();
  starUniforms.nearby.value=0;starUniforms.attenuate.value=0;starUniforms.power.value=exposure*.92;
  starUniforms.viewport.value.set(canvas.width,canvas.height);
  renderer.render(stars,camera);
  if(local<105){
   neighbourhood.position.copy(p).negate();neighbourhood.updateMatrixWorld(true);starUniforms.power.value=exposure*(1-smooth(local,46,105));
   renderer.render(neighbourhood,camera);
  }
  // Parallax at increasing distances, with no regeneration as the observer flies.
  for(const scale of [24,470]){
   const d=local/scale;
   if(d<.7||d>115)continue;
   neighbourhood.position.copy(p).multiplyScalar(-1/scale);
   neighbourhood.updateMatrixWorld(true);
   starUniforms.power.value=exposure*.86*smooth(d,.7,4)*(1-smooth(d,55,115));
   renderer.render(neighbourhood,camera);
  }
  let settling=false;
  for(const [o,g] of cloudsHere.sort((a,b)=>b[0].r-a[0].r)){
   settling=drawCloud(o,g,moving,t)||settling;
  }
  if(solar<310){
   orbits.position.copy(p).multiplyScalar(-1/AU);
   for(const l of orbits.children)l.material.opacity=.43*smooth(solar,1,4)*(1-smooth(solar,105,310))*(1-smooth(1/Math.max(1,fly.target.range/fly.target.r),.002,.052)*(fly.target.type==='world'?1:0));
   renderer.render(orbits,camera);
   if(solar<48){
    belt.position.copy(orbits.position);belt.updateMatrixWorld(true);
    starUniforms.nearby.value=0;starUniforms.attenuate.value=0;
    starUniforms.power.value=.9*smooth(solar,1.2,2.3)*(1-smooth(solar,14,48));
    renderer.render(belt,camera);
   }
  }
  renderer.render(glows,camera);
  planets.update(atlas.utc?0:t/1000,exposure);
  renderer.render(worlds,camera);
  const atRings=fly.view==='rings'&&fly.target===objects.saturn&&p.distanceTo(objects.saturn.ring.origin)<atlas.km*.8;
  if(atRings){
   if(!ringPatch)ringPatch=makeRingPatch(atlas,software||mobile);
   ringPatch(renderer,camera,p,t)
  }
  if(drawHole){
   if(!lens)lens=createLens();
   const h=Math.ceil(Math.min(canvas.height,Math.sqrt((software?(moving?68000:360000):moving?560000:1500000)/camera.aspect)));
   buffer.setSize(Math.ceil(h*camera.aspect),h);
   renderer.setRenderTarget(buffer);renderer.clear();
   lens.object.position.copy(bh.pos).sub(p).setLength(8);
   lens.object.scale.setScalar(8/dist);
   lens.update(t/1000,camera,renderer);renderer.render(lens.object,camera);
   renderer.setRenderTarget(null);
   present.material.transparent=true;present.material.premultipliedAlpha=true;
   renderer.render(present,flat);
  }
  return {settling:settling||Math.abs(exposure-goal)>.012,animate:atRings||drawHole||list.some(o=>o.mesh?.visible),heavy:!!cloudsHere.length||drawHole};
 }
 return {render,prepare,camera,resize,renderer,software,clouds};
}
