// Expedition surfaces. Coordinates in metres, +X east, +Y zenith and −Z north.
// Public source records, projections and interpretation limits in TERRAIN.md.
// Normal irradiance before atmospheric absorption. For moons without
// ephemerides in Astronomy Engine use their planet's heliocentric distance.
// The inverse-square term is physical. The exposure adapts most of the way
// to local sunlight, keeping the view readable even in the outer system.
function expeditionSunlight(id,date,knownDistance,astro){
 const [body,mean]={
  earth:['Earth',1],moon:['Moon',1],mercury:['Mercury',.3871],venus:['Venus',.7233],
  mars:['Mars',1.5237],europa:['Jupiter',5.203],titan:['Saturn',9.537],
  enceladus:['Saturn',9.537],pluto:['Pluto',39.48]
 }[id]||['Earth',1];
 const distance=knownDistance||astro?.HelioDistance?.(body,date);
 const sunDistance=distance||mean,ratio=1/(sunDistance*sunDistance);
 const solarEstimate=!distance||['europa','titan','enceladus'].includes(id);
 return {sunDistance,solarEstimate,solarFlux:1361*ratio,exposure:ratio**-.895};
}
function makeTerrain(env){
 if(env.id==="earth"||env.id==="venus")return makeCoastalTerrain(env);
 const {scene,camera,renderer,id,site={},lights,low}=env;
 const T=THREE,V=T.Vector3,TAU=Math.PI*2,rad=TAU/360,AU=149597870.7;
 const moon=id==='moon',mars=id==='mars',mercury=id==='mercury',titan=id==='titan';
 const polar=mars&&site.id==='polar',ice=polar||['pluto','europa','enceladus'].includes(id);
 const worlds={
  moon:[0x77787c,0x151922,0x9da9c3,0x303348,1737400],
  mars:[polar?0xc9b9ac:0xaa7356,0xd99d72,0xf9c6a7,0xa46145,3396000],
  mercury:[0x93877b,0x191617,0xc4c4cd,0x392927,2439400],
  titan:[0xad794a,0xd3a05f,0xffc071,0x995136,2574730],
  europa:[0xc7c4bc,0x132034,0x9abdff,0x684c3e,1560800],
  enceladus:[0xc2d4dc,0x142137,0xb0dbff,0x6385a4,252100],
  pluto:[0xbfa899,0x324469,0xb0cffa,0x88604b,1188300]
 };
 const [groundTint,haze,skyLight,soilLight,radius]=worlds[id]||worlds.moon;
 const key=moon?'shackleton':mars?site.id:id;
 const relief=typeof pxRelief==='undefined'?{}:pxRelief;
 const grid=relief[key];
 function shorts(encoded){
  const raw=atob(encoded),v=new DataView(new ArrayBuffer(raw.length));
  for(let i=0;i<raw.length;i++)v.setUint8(i,raw.charCodeAt(i));
  return Int16Array.from({length:raw.length/2},(_,i)=>v.getInt16(i*2,true));
 }
 const heights=grid&&shorts(grid.h);
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 const blend=(a,b,u)=>a+(b-a)*u;
 const ease=x=>x*x*(3-2*x);
 const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)));
 const mix4=(a,b,c,d,x,z)=>blend(blend(a,b,x),blend(c,d,x),z);
 function reliefAt(x,z){
  if(!grid)return 0;
  const n=grid.n,w=n*2+1;
  x=clamp(x/grid.sx+n+grid.dx,0,2*n-1e-6);
  z=clamp(z/grid.sy+n+grid.dy,0,2*n-1e-6);
  const i=(x|0)+(z|0)*w;
  return mix4(heights[i],heights[i+1],heights[i+w],heights[i+w+1],x%1,z%1)*grid.unit;
 }
 const zero=reliefAt(0,0);
 // Deterministic refinement of unresolved terrain. This is shared by the
 // walker's collision function, the receiving surface, rocks and tracks.
 let seed=0x5f673714;
 for(const c of key)seed=(Math.imul(33,seed)^c.charCodeAt(0))>>>0;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const field=Float32Array.from({length:256*256},()=>rand()*2-1);
 function noise(x,z){
  const a=Math.floor(x),b=Math.floor(z),u=a&255,v=(a+1)&255,l=(b&255)<<8,m=((b+1)&255)<<8;
  return mix4(field[l+u],field[l+v],field[m+u],field[m+v],ease(x-a),ease(z-b));
 }
 const n=(x,z,s)=>noise(x/s+121.73,z/s+53.17);
 const craters=[];
 if(moon||mercury){
  for(let i=0;i<24;i++){
   const a=rand()*TAU,r=5+rand()**2*63,d=65+r+rand()*390;
   craters.push([Math.cos(a)*d,Math.sin(a)*d,1/r,r]);
  }
 }
 function height(x,z){
  const span=Math.max(Math.abs(x)-33,Math.abs(z)-30);
  if(span<=0)return 0;
  const r=Math.hypot(x,z),flat=smooth(0,20,span),amp=Math.min(1,span*.025);
  const roll=n(x,z,48),warp=n(x,z,130);
  let h=reliefAt(x,z)-zero;
  // The regional horizon follows a curved rather than planar datum.
  h-=r*r/(2*radius);
  if(!grid||moon){
   const k=moon?smooth(1400,2800,r):1;
   h+=k*(n(x,z,2600)*170+n(x,z,710)*70)*smooth(40,1800,span);
  }
  if(r<9800){
   const fade=1-smooth(2500,9800,r);
   let ridge=22*(1-Math.abs(n(x+warp*42,z,235)))-12;
   if(moon)ridge*=.16;
   else if(ice)ridge=11*Math.abs(Math.sin(x*.014+z*.029+roll*.19+warp*.54))**5-3;
   else if(titan)ridge=8*Math.sin(x*.02+z*.068+warp);
   else if(mars)ridge*=.72;
   h+=fade*(ridge*smooth(20,360,span)+amp*(roll*3.2+warp*5.3));
   if(span<650)h+=(1-smooth(340,650,span))*(n(x,z,19)*1.2+n(x,z,7)*.41+n(x,z,2.3)*.12+n(x,z,1.1)*.041);
  }
  if(r<610)for(const c of craters){
   const dx=(x-c[0])*c[2],dz=(z-c[1])*c[2],q=dx*dx+dz*dz;
   if(q<2.56)h+=c[3]*(.09*Math.exp(-12*(q-1)**2)-.32*Math.max(0,1-q));
  }
  return flat*h;
 }

 // The prime meridian is measured from the IAU pole's ascending node.
 // Convert J2000 equatorial vectors to a local tangent frame at the site.
 const astro=window.Astronomy,lat=(site.lat||0)*rad,lon=(site.lon||0)*rad;
 const vec=b=>new V(b.x,b.y,b.z);
 const epoch=new Date(env.utc||Date.now());
 const simName=moon?'Moon':mars?'Mars':mercury?'Mercury':'Pluto';
 const defaultSun=new V(-.7,.45,.6).normalize();
 function directions(date){
  if(!astro||!(mars||mercury||moon||id==='pluto'))return {date,sun:defaultSun,earth:null};
  const t=astro.MakeTime(date),axis=astro.RotationAxis(simName,t),pole=vec(axis.north).normalize();
  const prime=new V(-pole.y,pole.x,0).normalize().applyAxisAngle(pole,lon+axis.spin*rad);
  const zenith=prime.clone().multiplyScalar(Math.cos(lat)).addScaledVector(pole,Math.sin(lat));
  const east=pole.clone().cross(prime),north=zenith.clone().cross(east);
  const local=p=>new V(p.dot(east),p.dot(zenith),-p.dot(north));
  const observer=zenith.clone().multiplyScalar(radius/1000/AU);
  const sunVec=local(vec(astro.HelioVector(simName,t)).negate().sub(observer));
  const earth=moon?local(vec(astro.GeoMoon(t)).negate().sub(observer)):null;
  return {date,t,local,sun:sunVec.clone().normalize(),distance:sunVec.length(),earth};
 }
 let snapshot=directions(epoch);
 // Operate at a nearby lit time when needed. Never lift a planet to fake an
 // Earthrise or move the Sun independently from the astronomical clock.
 if(!env.exactTime&&(moon||mars||mercury)){
  const dt=moon?43200000:mars?1800000:5*86400000;
  const score=({sun,earth})=>{
   if(!moon)return Math.min(1,sun.y/(mercury?.05:.42));
   // A high Earth close to the Sun can present an almost dark disc.
   // Prefer a lit phase while keeping both bodies at the same epoch.
   const direction=earth.clone().normalize(),phase=(1-direction.dot(sun))/2;
   return Math.min(1,sun.y/.011)+Math.min(1,direction.y/.08)+Math.min(1,phase/.44);
  };
  for(let i=1;i<=(moon?170:mars?55:42)&&score(snapshot)<(moon?2.999:.999);i++){
   const trial=directions(new Date(+epoch+Math.ceil(i/2)*(i%2===0?-dt:dt)));
   if(score(trial)>score(snapshot))snapshot=trial;
  }
 }
 const sun=snapshot.sun,earth=snapshot.earth?.clone().normalize()||null;
 const meta={utc:snapshot.date.toISOString(),daylight:+snapshot.date!==+epoch,
  ...expeditionSunlight(id,snapshot.date,snapshot.distance,astro),
  dem:grid?(moon?'LRO · LOLA':'MGS · MOLA'):'Illustrative',elevation:grid?Math.round(zero):null,
  sunAltitude:Math.asin(sun.y)/rad,earthAltitude:earth?Math.asin(earth.y)/rad:null};
 env.meta=meta;
 const group=new T.Group();group.name='Expedition landscape';scene.add(group);
 // Low raking light at the lunar pole needs a longer shadow frustum.
 const keyLight=lights.sun,fill=lights.hemi;
 const night=sun.y<-.01;
 keyLight.position.copy(sun).multiplyScalar(72);
 if(keyLight.shadow){
  const cam=keyLight.shadow.camera;
  cam.far=Math.max(cam.far,178);cam.updateProjectionMatrix();
  keyLight.shadow.normalBias=.027;keyLight.shadow.bias=-.00017;
 }
 keyLight.color.set(mars?0xffe5ce:titan?0xffd896:0xfff5e9);
 fill.color.set(skyLight);fill.groundColor.set(soilLight);
 const incident=meta.solarFlux/1361*meta.exposure;
 // A diffuse amber sky dominates on Titan. Hard shadows and little
 // indirect fill are characteristic of an airless surface.
 const baseLight=night?0:incident*(titan?.39:moon?2.58:mercury?2.03:1.54);
 const baseFill=night?.29:(titan?1.45:moon||mercury?.46:ice?.63:.76)*Math.sqrt(incident);
 keyLight.intensity=baseLight;fill.intensity=baseFill;
 const fog0=titan?.0027:mars?.000224:id==='pluto'?.00015:0;
 scene.fog=new T.FogExp2(haze,fog0);
 const skyGroup=new T.Group();group.add(skyGroup);
 const textures=[];
 // A seamless multiscale grain map shared by sky, landing pad and boulders.
 function grain(){
  const size=low?256:512,bytes=new Uint8Array(size*size*4);
  for(let i=0;i<bytes.length;i+=4){
   const x=(i/4)%size/size,z=Math.floor(i/4/size)/size;
   const a=noise(x*256,z*256),b=noise(z*256,x*256),c=rand()-.5;
   bytes[i]=clamp(128+a*72+b*27+c*91,0,255);
   bytes[i+1]=(field[(((z*256)|0)<<8)+(x*256|0)]+1)*127;
   bytes[i+2]=clamp(128+94*noise(x*256,z*256)+31*c,0,255);
   bytes[i+3]=255;
  }
  const map=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  map.needsUpdate=true;textures.push(map);return map;
 }
 const dust=grain();
 // The packed grain map drives albedo, roughness and a millimetre-scale
 // height field. Evaluate the same relief derivatives for every light so
 // stones, wind ripples and ice seams catch grazing light at any azimuth.
 function surfaceMaterial(tint,stone){
  const albedo=new T.Color(tint).convertSRGBToLinear().multiplyScalar(ice?.74:mars?.67:1.14);
  const mat=new T.MeshStandardMaterial({
   color:albedo,vertexColors:true,metalness:0,roughness:ice?.68:.94,
   bumpMap:dust,bumpScale:stone?.0026:ice?.0036:.006
  });
  mat.defines={FIELD_STONE:Number(stone),FIELD_ICE:Number(ice),FIELD_SAND:Number(titan||mars&&!ice),FIELD_TITAN:Number(titan)};
  mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 fieldPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     fieldPoint=(instanceMatrix*vec4(position,1.)).xyz;
    #else
     fieldPoint=position;
    #endif
   `);
   s.fragmentShader='varying vec3 fieldPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 point=fieldPoint.xz;
    #if FIELD_STONE
     point+=fieldPoint.y*vec2(.62,-.83);
    #endif
    vec2 p=point/4.2;
    // Decorrelate octaves to suppress repeating square grain patterns.
    vec3 broad=texture2D(bumpMap,p*.0034).rgb;
    vec3 middle=texture2D(bumpMap,p*.022+vec2(.017,.006)*broad.rb).rgb;
    vec3 small=texture2D(bumpMap,mat2(.088,.124,-.124,.088)*p+vec2(.27,.83)).rgb;
    vec3 fine=texture2D(bumpMap,p+vec2(.35,.87)).rgb;
    float edge=1.-smoothstep(.028,.15,abs(middle.g-.42));
    float clear=1.-smoothstep(14.,48.,length(vViewPosition));
    float relief=.61*fine.r+1.16*small.g+1.62*middle.r;
    float grit=.38*(fine.r-.5)+.38*(small.g-.5)+.17*(middle.r-.5);
    float tint=.54*middle.b+.46*broad.g;
    float tone=.98+grit+.66*(tint-.5);
    #if FIELD_STONE
     float bed=sin(fieldPoint.y*46.+middle.g*3.1+point.x*4.3);
     float layer=smoothstep(.6,.95,bed);
     tone*=.86+.18*small.b-.18*layer;
     relief-=layer*1.25;
    #else
     #if FIELD_SAND
      // Wind-driven ripples, fading on compacted or rocky ground.
      float dune=smoothstep(.19,.73,broad.g+.17*middle.b);
      float phase=dot(point,vec2(7.2,24.7))+broad.r*21.+middle.g*1.94;
      float crest=pow(.5+.5*sin(phase),2.)*dune*clear;
      relief+=crest*1.53;
      tone+=.18*crest-.16*edge*(1.-dune);
      #if FIELD_TITAN
       tone*=.48+.95*broad.b;
      #else
       diffuseColor.rgb*=mix(vec3(.52,.58,.65),vec3(1.13,1.02,1.),smoothstep(.18,.68,tint));
      #endif
     #elif FIELD_ICE
      float vein=(1.-smoothstep(.006,.054,abs(middle.g+.065*small.r-.5)))*clear;
      relief-=vein*2.8;
      tone*=1.-.36*vein;
      diffuseColor.rgb*=mix(vec3(.75,.87,1.),vec3(1.,.95,.90),tint);
     #else
      float pit=1.-smoothstep(.01,.26,small.r+.16*(fine.r-.5));
      relief-=pit*1.6;
      tone-=.19*pit+.04*edge;
     #endif
     // Radial scouring beyond the edge of the 6.7 m hardstand.
     vec2 blast=point-vec2(14.,21.);
     float reach=length(blast);
     float ray=texture2D(bumpMap,blast/max(.1,reach)*.19+.002*middle.rg).r;
     float scour=(1.-smoothstep(6.7,12.+8.*ray,reach))*smoothstep(6.25,7.,reach);
     tone*=1.-(.26-.39*ray)*scour;
     relief*=1.-.48*scour;
    #endif
    diffuseColor.rgb*=max(.12,tone);
   `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=clamp(roughness+.19*(small.b-.5)+.18*(.5-middle.g),.35,1.);
   `).replace('#include <normal_fragment_maps>',`
    float micro=relief*bumpScale;
    normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(micro),dFdy(micro)),faceDirection);
   `);
  };
  return mat;
 }
 const groundMaterial=surfaceMaterial(groundTint,false);
 const extent=moon?7200:18000,half=low?116:194,w=2*half+1;
 const positions=new Float32Array(w*w*3),colors=new Float32Array(w*w*3),uvs=new Float32Array(w*w*2);
 const indices=(w*w<65535?new Uint16Array(half*half*24):new Uint32Array(half*half*24));
 const axis=Array.from({length:w},(_,i)=>{
  const u=(i-half)/half,r=Math.abs(u);
  return Math.sign(u)*(110*r+235*r**4+extent*r**11);
 });
 let ptr=0;
 for(let iz=0;iz<w;iz++)for(let ix=0;ix<w;ix++){
  const x=axis[ix],z=axis[iz],y=height(x,z),i=iz*w+ix;
  positions[i*3]=x;positions[i*3+1]=y;positions[i*3+2]=z;
  uvs[i*2]=x/4.2;uvs[i*2+1]=z/4.2;
  const m=n(x,z,3.8),p=n(x,z,28),r=n(x,z,12);
  let a=.89+.12*m+.135*p+.15*r+.12*n(x,z,96);
  let warm=0;
  if(mars&&!ice){
   a+=.07*Math.sin(y*1.84+p)+.063*Math.sin(y*4.01+p);
   warm=(p+r*.43)*.17;
  }else if(ice){
   const dark=1-smooth(0,.1,Math.abs(Math.sin((x+z*.3)*.15+p*.35+m*.085)));
   warm=dark*(id==='europa'?.52:.14);a-=.35*dark;
  }else if(titan)a+=.1*Math.sin(x+z*.36+r);
  if(ix>0&&iz>0){
   const dx=(y-positions[(i-1)*3+1])/(x-axis[ix-1]);
   const dz=(y-positions[(i-w)*3+1])/(z-axis[iz-1]);
   a*=.78+.22/(1+dx*dx+dz*dz);
  }
  // Approximate ambient occlusion on the graded pad under the modular
  // buildings and arrays. The directional shadow map supplies sun shadows.
  if(Math.abs(x)<27&&Math.abs(z)<25){
   const obscured=(cx,cz,w,d)=>1-smooth(0,2.8,Math.hypot(Math.max(0,Math.abs(x-cx)-w),Math.max(0,Math.abs(z-cz)-d)));
   a*=1-.76*Math.max(obscured(0,-4,13,3),obscured(0,-5,3.6,8),obscured(14,5,5,1),obscured(-15,.1,1.3,1.3),obscured(env.pad?.x??14,env.pad?.z??21,4,4));
  }
  colors[i*3]=a*(1+warm);colors[i*3+1]=a;colors[i*3+2]=a*(1-warm);
  if(ix<2*half&&iz<2*half){
   indices[ptr++]=i;indices[ptr++]=i+w;indices[ptr++]=i+1;
   indices[ptr++]=i+1;indices[ptr++]=i+w;indices[ptr++]=i+w+1;
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 geometry.setAttribute('uv',new T.BufferAttribute(uvs,2));
 geometry.setIndex(new T.BufferAttribute(indices,1));geometry.computeVertexNormals();
 const ground=new T.Mesh(geometry,groundMaterial);ground.receiveShadow=true;group.add(ground);

 // A field of irregular outcrops. Several base meshes vary the silhouette
 // and each stone has independent erosion, aspect, orientation and albedo.
 const phantom=new T.Object3D();
 const tint=new T.Color(),stonemat=surfaceMaterial(groundTint,true);
 for(let j=0;j<5;j++){
  const geo=new T.IcosahedronGeometry(1,j<3?0:1);
  const g=geo.attributes.position,c=new Float32Array(g.count*3);
  for(let i=0;i<g.count;i++){
   const x=g.getX(i),y=g.getY(i),z=g.getZ(i);
   const q=.92+.39*noise(x+j*37.125,z+y*2.3)+.11*Math.sin(8*y+2*x);
   g.setXYZ(i,x*q+.3*y,y*q,z*q);
   const v=.61+.28*clamp(y)+.13*n(x,z,.75);
   c.set([v,v*.97,v*.94],i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(c,3));
  geo.computeVertexNormals();
  const count=(j<3?low?750:1700:low?390:850);
  const rocks=new T.InstancedMesh(geo,stonemat,count);
  rocks.castShadow=j>=3;rocks.receiveShadow=true;rocks.frustumCulled=false;
  let done=0;
  for(let i=0;i<count;i++){
   const a=rand()*TAU,r=j<3?3+65*rand()**1.35:38+rand()**2*320;
   const x=Math.cos(a)*r,z=Math.sin(a)*r;
   // Keep the habitat and main ramp clear. Only tiny grit lies on the apron.
   if((Math.abs(x)<15&&z<8&&z>-21)||(Math.abs(x)<2&&z<15&&z>-21))continue;
   if(j>=3&&Math.abs(x)<35&&Math.abs(z)<32)continue;
   let s=j<3?.025+rand()**4*.15:.17+rand()**3*(1+r*.013);
   if(ice)s*=.72;
   if(Math.abs(x)<33&&Math.abs(z)<30)s*=.37;
   if(j>=3&&r<100)s*=.6;
   const v=s*(.34+rand()*.59);
   phantom.position.set(x,height(x,z)-v*.17,z);
   phantom.rotation.set(.65*(rand()-.5),rand()*TAU,.65*(rand()-.5));
   phantom.scale.set(s,v,s*(.45+rand()*.7));
   phantom.updateMatrix();rocks.setMatrixAt(done,phantom.matrix);
   const shade=.28+.88*rand();
   rocks.setColorAt(done++,tint.setRGB(shade,shade*(.92+rand()*.16),shade*(.92+rand()*.24)));
  }
  rocks.count=done;group.add(rocks);
 }
 // Treat the sky as infinitely distant. Use a tangent-space tangent to
 // preserve the solar angular diameter when the field of view changes.
 const skyU={
  sun:{value:sun},size:{value:.00465047/meta.sunDistance},
  grain:{value:dust},storm:{value:0},time:{value:0},air:{value:mars?1:titan?2:id==='pluto'?3:0},
  surface:{value:new T.Color(haze).convertSRGBToLinear()}
 };
 const skyShader=new T.ShaderMaterial({
  uniforms:skyU,defines:{SKY_STEPS:low?5:9},side:T.BackSide,depthWrite:false,depthTest:false,
  vertexShader:`
   varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   uniform vec3 sun,surface;
   uniform float time,size,storm;
   uniform int air;
   uniform sampler2D grain;
   varying vec3 dir;
   float layer(vec2 p){
    return texture2D(grain,p*.00390625).g;
   }
   // March through a stratified, drifting aerosol layer. The scale
   // heights set the falloff, but the density field is illustrative.
   vec3 scatter(vec3 sky,vec3 v,float daylight){
    if(v.y<-.025)return sky;
    bool titan=air==2;
    float scaleHeight=titan?20000.:11100.;
    float path=min(4.2,1./max(.12,v.y))/float(SKY_STEPS);
    vec3 stepV=v*path,point=cameraPosition/scaleHeight+.5*stepV;
    point.xz-=vec2(.00074,.00021)*time;
    vec3 scatterColor=titan?vec3(.77,.335,.061):vec3(.98,.635,.397);
    vec3 sum=vec3(0.);
    float phase=pow(max(dot(v,sun),0.),8.);
    float optical=titan?.67:.21+.83*storm;
    float transmission=1.;
    for(int j=0;j<SKY_STEPS;j++){
     float height=max(0.,point.y);
     vec3 m=point*vec3(6.,16.,6.);
     // Two decorrelated horizontal noise slices form a 3D field.
     vec2 p=m.xz+vec2(17.,33.)*floor(m.y);
     float sampleN=mix(layer(p),layer(p+vec2(17.,33.)),smoothstep(0.,1.,fract(m.y)));
     float rho=exp(-height)*(.32+1.41*sampleN);
     float lost=1.-exp(-rho*optical*path);
     float direct=.46*phase*daylight*exp(-rho*optical);
     sum+=transmission*lost*scatterColor*(.39+.18*height+direct);
     transmission*=1.-lost;
     point+=stepV;
    }
    return transmission*sky+sum;
   }
   void main(){
    vec3 v=normalize(dir);
    float dist=length(v-sun);
    float high=max(0.,v.y);
    float daylight=smoothstep(-.08,.055,sun.y);
    float nearSun=exp(-dist*3.2);
    vec3 rgb=vec3(.0013,.002,.0041);
    if(air==1||air==2){
     vec2 q=(v.xz+vec2(.017*time,.013*time))/(.12+high);
     float d=.1*time;
     float clouds=layer(q*3.+d)*.52+layer(q*8.-d*.3)*.29+layer(q*16.)*.13+layer(q*38.)*.06;
     clouds=mix(.5,clouds,smoothstep(.0,.066,high));
     float haze=exp(-high*3.8);
     vec3 zenith=air==1?vec3(.153,.087,.067):vec3(.39,.119,.019);
     vec3 sky=mix(zenith,surface,haze);
     sky+=vec3(.26,.151,.081)*nearSun;
     sky*=.9+.23*clouds;
     if(air==1)sky+=nearSun*nearSun*vec3(.16,.41,.71)*(1.-smoothstep(.02,.23,sun.y));
     sky=mix(sky,surface*(.48+.68*clouds),storm*.87);
     sky=scatter(sky,v,daylight);
     // Match the near-horizontal view to the same haze as distant ridges.
     sky=mix(surface,sky,smoothstep(.0,air==2?.29:.115,high));
     rgb=mix(rgb,sky,.076+.924*daylight);
    }else if(air==3){
     rgb+=surface*exp(-high*8.);
    }
    float glow=min(3.,size/max(.00004,dist));
    float disc=1.-smoothstep(size*.84,size*1.35,dist);
    if(air!=2)rgb+=vec3(1.,.92,.78)*(disc*3.+.72*glow*glow+.156*glow+.06*exp(-dist*19.))*(1.-.96*storm);
    gl_FragColor=vec4(rgb,1.);
    #include <encodings_fragment>
   }
  `
 });
 const sky=new T.Mesh(new T.SphereGeometry(160,36,20),skyShader);
 sky.frustumCulled=false;sky.renderOrder=-1000;skyGroup.add(sky);
 const atmosphere=mars||titan,skyRadius=9700;
 if(!atmosphere||night){
  const pts=[];
  for(let i=0;i<(low?1200:2800);i++){
   const a=rand()*TAU,y=rand(),r=Math.sqrt(1-y*y);
   // Stars must lie behind every opaque object, including sky globes.
   const d=skyRadius*2;
   pts.push(d*r*Math.cos(a),d*y,d*r*Math.sin(a));
  }
  const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const stars=new T.Points(shape,new T.PointsMaterial({size:1.15,sizeAttenuation:false,opacity:night?.66:.38,transparent:true,color:0xc6dcff,depthWrite:false,fog:false}));
  stars.renderOrder=-960;skyGroup.add(stars);
 }
 const linearTexture=url=>{
  const t=new T.TextureLoader().load(url);
  textures.push(t);
  return t;
 };
 function planet(name,direction,angularRadius){
  const isEarth=name==='earth';
  const uniforms={sun:{value:sun},surface:{value:linearTexture('./maps/'+name+'.jpg')}};
  if(isEarth)uniforms.clouds={value:linearTexture('./maps/clouds.jpg')};
  const globe=new T.Mesh(new T.SphereGeometry(1,72,40),new T.ShaderMaterial({
   uniforms,defines:isEarth?{EARTH:1}:{},
   vertexShader:`
    varying vec2 st;
    varying vec3 normalDir,viewVector;
    void main(){
     st=uv;normalDir=mat3(modelMatrix)*normal;
     vec4 p=modelMatrix*vec4(position,1.);
     viewVector=cameraPosition-p.xyz;
     gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:`
    uniform vec3 sun;
    uniform sampler2D surface;
    #ifdef EARTH
    uniform sampler2D clouds;
    #endif
    varying vec2 st;
    varying vec3 normalDir,viewVector;
    void main(){
     vec3 n=normalize(normalDir);
     float d=dot(n,sun);
     float edge=1.-max(0.,dot(n,normalize(viewVector)));
     vec3 l=texture2D(surface,st).rgb;
     #ifdef EARTH
      float cover=texture2D(clouds,st).r;
      l=mix(l*vec3(1.,1.14,1.49),vec3(1.15),cover);
      l+=vec3(.11,.4,.94)*pow(edge,2.);
     #endif
     vec3 rgb=pow(l,vec3(2.2))*(.011+1.51*pow(max(0.,d),.64));
     gl_FragColor=vec4(rgb,1.);
     #include <encodings_fragment>
    }`
  }));
  globe.position.copy(direction).multiplyScalar(skyRadius);
  globe.scale.setScalar(angularRadius*skyRadius);
  if(isEarth){
   const A=astro,t=snapshot.t;
   const eq=A.Rotation_EQD_EQJ(t);
   const axis=q=>snapshot.local(vec(A.RotateVector(eq,q))).normalize();
   const pole=axis(new A.Vector(0,0,1,t)),prime=axis(new A.Vector(1,0,0,t)).applyAxisAngle(pole,A.SiderealTime(t)*15*rad);
   globe.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(prime,pole,prime.clone().cross(pole)));
  }else{
   // Assume zero obliquity of the moon with respect to the planet.
   const pole=new V(0,Math.sin(lat),-Math.cos(lat));
   const prime=direction.clone().negate().projectOnPlane(pole).normalize();
   globe.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(prime,pole,prime.clone().cross(pole)));
  }
  skyGroup.add(globe);
 }
 if(earth)planet('earth',earth,6371/(snapshot.earth.length()*AU));
 // For synchronous rotation on a circular orbit, the planet is overhead
 // at 0° latitude, 0° longitude. Allow for parallax at each field site.
 // Titan's opaque haze keeps Saturn hidden in visible light.
 function primary(name,r,distance){
  const direction=new V(-Math.sin(lon),Math.cos(lat)*Math.cos(lon)-radius/1000/distance,Math.sin(lat)*Math.cos(lon));
  const size=r/(distance*direction.length());
  planet(name,direction.normalize(),size);
 }
 if(id==='europa')primary('jupiter',69911,671100);
 if(id==='enceladus')primary('saturn',58232,238020);
 if(mars&&snapshot.t){
  // The bundled dates all have TT − UTC = 69.184 s. As in ephemeris.js,
  // use TT as an approximation to TDB over this short interval.
  const jd=(+snapshot.date+69184)/86400000+2440587.5;
  meta.satellites=0;
  for(const [name,r] of [['phobos',11.08],['deimos',6.2]]){
   const t=relief[name];if(!t)continue;
   const rows=shorts(t.state);
   const count=rows.length/3;
   if(jd<t.start||jd>t.start+(count-1)*t.step)continue;
   // Linear interpolation cuts across Phobos' orbit by about 70 km.
   // Interpolate four neighbouring J2000 ecliptic samples instead.
   const offset=(jd-t.start)/t.step,first=clamp(Math.floor(offset)-1,0,count-4);
   const pos=new V(),x=offset-first;
   for(let i=0;i<4;i++){
    let weight=1;
    for(let j=0;j<4;j++)if(j!==i)weight*=(x-j)/(i-j);
    pos.addScaledVector(new V().fromArray(rows,3*(first+i)),weight);
   }
   const local=snapshot.local(pos.applyAxisAngle(new V(1,0,0),23.43928*rad));
   local.y-=(radius+zero)/1000;
   if(local.y<=0)continue;
   const shape=new T.DodecahedronGeometry(1,1);
   const mesh=new T.Mesh(shape,new T.MeshLambertMaterial({color:0x908373,fog:false}));
   mesh.scale.setScalar(skyRadius*r/local.length());
   mesh.position.copy(local).setLength(skyRadius);
   skyGroup.add(mesh);meta.satellites++;
  }
 }
 // Dust in suspension and streaking particles are only used on Mars.
 let storm=0,target=0,grains;
 if(mars){
  const p=[];
  for(let i=0;i<(low?850:2300);i++)p.push((rand()-.5)*45,(rand()-.5)*17,(rand()-.5)*45);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  grains=new T.Points(geo,new T.PointsMaterial({color:0xfbb381,size:.027,opacity:0,transparent:true,depthWrite:false}));
  grains.visible=false;group.add(grains);
 }
 function setStorm(on){target=mars&&on?1:0}
 function update(timeSec=0,dt=.016){
  skyGroup.position.copy(camera.position);
  skyU.time.value=timeSec;
  if(!mars)return;
  storm=blend(storm,target,1-Math.exp(-Math.min(.25,dt)*1.15));
  skyU.storm.value=storm;
  if(scene.fog)scene.fog.density=fog0+.030*storm;
  keyLight.intensity=baseLight*(1-.86*storm);
  fill.intensity=baseFill*(1-.28*storm);
  grains.visible=storm>.005;
  if(grains.visible){
   grains.material.opacity=.75*storm;
   grains.position.copy(camera.position);
   const pos=grains.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)pos.setX(i,((pos.getX(i)+22.5+dt*(9+(i%7)*1.3))%45)-22.5);
   pos.needsUpdate=true;
  }
 }
 function dispose(){
  scene.remove(group);
  const mats=new Set();
  group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)mats.add(o.material)});
  for(const m of mats)m.dispose();
  textures.forEach(t=>t.dispose());
 }
 update();
 return {height,update,setStorm,dispose,meta,sun,earth};
}
