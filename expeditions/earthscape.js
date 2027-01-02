// Two concept landing sites in a local ENU tangent frame (+z south).
// The Florida shoreline and Venera-like basalt plates are procedural, not maps.
function makeCoastalTerrain(env){
 const {id,scene,lights,camera,low,site={}}=env,T=THREE,V=T.Vector3;
 const venus=id==='venus',root=new T.Group(),tau=Math.PI*2;
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
 const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)));
 const color=n=>new T.Color(n).convertSRGBToLinear();
 let seed=24738495;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const grid=Float32Array.from({length:65536},()=>2*rand()-1);
 function n(x,z,s=1){
  x=x/s+54.79;z=z/s+111.6;
  const a=Math.floor(x),b=Math.floor(z),u=ease(x-a),v=ease(z-b);
  const i=a&255,j=(a+1)&255,l=(b&255)<<8,m=((b+1)&255)<<8;
  return (1-v)*((1-u)*grid[l+i]+u*grid[l+j])+v*((1-u)*grid[m+i]+u*grid[m+j]);
 }
 const coast=z=>124+13*Math.sin(z*.011)+7*Math.cos(z*.021)+37*Math.sin(z*.003);
 const flat=(x,z)=>Math.max(Math.abs(x+41)-42,Math.abs(z+21)-45);
 const road=(x,z)=>Math.min(x<0?Math.abs(z):1e4,Math.abs(x+68));
 function height(x,z){
  const r=Math.hypot(x,z);
  if(r<14)return 0;
  if(venus){
   const folds=Math.max(0,Math.sin(.025*x+.016*z+n(x,z,90)*1.65))**5;
   return smooth(14,31,r)*(.105*n(x,z,1.4)+.35*n(x,z,5)+n(x,z,17)
    +smooth(18,125,r)*(4*n(x,z,53)+2.9*folds)
    +smooth(48,680,r)*(18*n(x,z,180)+22*folds+57*n(x,z,910))-r*r/12103600);
  }
  const d=x-coast(z),shelf=1-smooth(-38,28,d);
  const dunes=1.4*n(x,z,25)+.4*n(x,z,6)+.16*n(x,z,1.4);
  const rise=.84* Math.cos(z*.003+.4)+2*n(x,z,280)+dunes;
  const grade=Math.min(smooth(19,40,r),smooth(0,17,flat(x,z)),smooth(4,12,road(x,z)));
  return grade*(shelf*rise-5.5*smooth(-23,36,d)-4*smooth(15,120,d)
    -5.6*smooth(270,360,-x+48*n(x,z,120))*(1-smooth(750,1100,-x))-r*r/12742000);
 }
 const sea=-2.85,wet=(x,z)=>!venus&&height(x,z)<sea+.15;
 const epoch=new Date(env.utc||Date.now());
 let date=epoch,sun=new V(.74,.65,-.39).normalize();
 // Select a lit snapshot on Earth using observed solar coordinates.
 // On Venus diffuse illumination comes through an opaque cloud deck.
 if(!venus&&window.Astronomy){
  const A=window.Astronomy,loc=new A.Observer(site.lat??28.49,site.lon??-80.54,3);
  for(let i=0;i<50;i++){
   const d=new Date(+epoch+(i%2===0?1:-1)*Math.ceil(i/2)*1800000);
   const eq=A.Equator('Sun',d,loc,true,true),h=A.Horizon(d,loc,eq.ra,eq.dec,'');
   const a=h.azimuth*tau/360,b=h.altitude*tau/360;
   date=d;sun.set(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b));
   if(h.altitude>25)break;
  }
 }
 const meta=env.meta={utc:date.toISOString(),daylight:+date!==+epoch,dem:'Illustrative',
  ...expeditionSunlight(id,date,null,window.Astronomy),elevation:null,earthAltitude:null,sunAltitude:venus?null:Math.asin(sun.y)*360/tau};
 const haze=venus?0xe3a453:0xc2daea,density=venus?.00142:.00025;
 const previousFog=scene.fog;
 scene.fog=new T.FogExp2(haze,density);scene.add(root);
 const lamp=lights.sun,ambient=lights.hemi;
 const incident=meta.solarFlux/1361*meta.exposure;
 lamp.position.copy(sun).multiplyScalar(82);lamp.intensity=(venus?.25:1.91)*incident;
 lamp.color.setHex(venus?0xffad50:0xfff0d4);
 ambient.color.setHex(venus?0xffae59:0xb7d9ff);
 ambient.groundColor.setHex(venus?0xe29345:0xc4b398);
 ambient.intensity=(venus?1.23:.88)*Math.sqrt(incident);
 if(lamp.shadow){lamp.shadow.normalBias=.03;lamp.shadow.bias=-.00012}
 // Distance proxy from a Voronoi joint, sampled into the alpha channel
 // once. The tiling joints form a field of offset basalt slabs.
 function joints(x,z){
  x/=16;z/=16;
  let first=9,second=9;
  for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)for(let j=Math.floor(z)-1;j<=Math.floor(z)+1;j++){
   const k=(i&15)+16*(j&15),dx=x-i-.5-.38*grid[k],dz=z-j-.5-.38*grid[k+320];
   const d=dx*dx+dz*dz;
   if(d<first){second=first;first=d}else second=Math.min(d,second);
  }
  return 255*smooth(.002,.102,second-first);
 }
 const data=new Uint8Array(256*256*4);
 for(let i=0;i<65536;i++){
  const x=i%256,z=i>>8;
  data.set([128+125*grid[i],128+125*n(x,z,1),128+120*n(x,z,2),venus?joints(x,z):255],i*4);
 }
 const grain=new T.DataTexture(data,256,256,T.RGBAFormat);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;
 grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
 const uniforms={noiseTex:{value:grain},sunVec:{value:sun},time:{value:0},haze:{value:color(haze)}};
 const common=`
 uniform vec3 sunVec,haze;
 uniform float time;
 uniform sampler2D noiseTex;
 float sampleN(vec2 p){return texture2D(noiseTex,p/256.).r;}
 float billow(vec2 p){
  return .48*sampleN(p)+.26*sampleN(p*2.2)+.14*sampleN(p*4.6)+.08*sampleN(p*9.8)+.04*sampleN(p*21.);
 }`;
 const sky=new T.Mesh(new T.SphereGeometry(90,40,20),new T.ShaderMaterial({
  uniforms,defines:{VENUS_SKY:venus?1:0},side:T.BackSide,depthWrite:false,depthTest:false,
  vertexShader:`varying vec3 dir;void main(){
   dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:common+`
   varying vec3 dir;
   void main(){
    vec3 v=normalize(dir);
    float y=max(0.,v.y),d=distance(v,sunVec);
    vec2 uv=3.5*v.xz/(.115+y)+vec2(.009,.002)*time;
    vec3 sky;
    #if VENUS_SKY
     float cl=billow(uv*.23);
     sky=mix(haze,vec3(.57,.265,.058),1.-exp(-3.5*y));
     sky+=vec3(.16,.083,.03)*exp(-d*2.);
     sky*=.975+.05*cl;
    #else
     sky=mix(haze,vec3(.027,.17,.44),1.-exp(-3.8*y));
     float cl=billow(uv);
     float rim=billow(uv+.16*sunVec.xz);
     vec3 cloud=mix(vec3(.48,.58,.705),vec3(1.12,1.09,1.03),smoothstep(.19,.66,cl-rim+.41));
     sky=mix(sky,cloud,smoothstep(.517,.648,cl)*smoothstep(.025,.22,y));
     sky+=vec3(1.,.91,.72)*(.16*exp(-5.*d)+.005/(.006+d)+1.-smoothstep(.0035,.0056,d));
    #endif
    gl_FragColor=vec4(sky,1.);
    #include <encodings_fragment>
   }
  `
 }));
 sky.renderOrder=-1000;sky.frustumCulled=false;root.add(sky);

 // Dense mesh near the landing zone, grading into a curved horizon.
 const half=low?130:205,w=half*2+1,xyz=[],uv=[],tint=[],indices=[];
 const axis=Array.from({length:w},(_,i)=>{const x=i/half-1;return 66*x+205*x**5+14400*x**15});
 for(let iz=0;iz<w;iz++)for(let ix=0;ix<w;ix++){
  const x=axis[ix],z=axis[iz],i=ix+iz*w,y=height(x,z),d=x-coast(z);
  xyz.push(x,y,z);uv.push(x/3,z/3);
  const f=n(x,z,31),g=n(x,z,9),h=n(x,z,91),m=n(x,z,2.2);
  const a=.83+.18*f+.12*g+.13*h+.11*m;
  if(venus)tint.push(.295*a,.199*a,.113*a);
  else{
   const grass=color(0x334229).lerp(color(0x747936),clamp(.36+.35*f+.35*h+.22*g));
   grass.lerp(color(0xb4986d),smooth(-26,-10,d+m*2));
   grass.multiplyScalar(.94*a*(1-.38*smooth(-1.6,-3,y)));
   tint.push(grass.r,grass.g,grass.b);
  }
  if(ix<w-1&&iz<w-1)indices.push(i,i+w,i+1,i+w,i+w+1,i+1);
 }
 function geometry(pos,rgb){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return g;
 }
 const mesh=geometry(xyz,tint);mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 mesh.setIndex(indices);mesh.computeVertexNormals();
 const soilMat=new T.MeshPhongMaterial({vertexColors:true,bumpMap:grain,bumpScale:venus?.008:.002,specular:0x030303});
 soilMat.onBeforeCompile=s=>{
  if(!venus){
   s.vertexShader='varying vec3 seaPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    seaPosition=position;
    transformed.y=max(transformed.y,-2.85);
   `);
   Object.assign(s.uniforms,uniforms);
   s.fragmentShader='varying vec3 seaPosition;'+common+'\n'+s.fragmentShader.replace('#include <envmap_fragment>',`
    if(seaPosition.y< -2.85){
     vec3 w=vec3(seaPosition.x,-2.85,seaPosition.z);vec2 p=w.xz;
     float d=p.x-(124.+13.*sin(p.y*.011)+7.*cos(p.y*.021)+37.*sin(p.y*.003));
     vec3 v=normalize(cameraPosition-w);
     float a=sampleN(p*vec2(3.,.67)+vec2(time,0.));
     float b=sampleN(p*.99-vec2(.41,.17)*time);
     float c=billow(p*.021);
     float foam=pow(max(0.,sin(.91*d-.026*p.y+4.*b+1.05*time)),8.)*(1.-smoothstep(6.,51.,abs(d)));
     vec3 normal=normalize(vec3(.34*(a-.5),1.,.22*(b-.5)));
     vec3 water=mix(vec3(.044,.323,.34),vec3(.009,.084,.16),smoothstep(12.,248.,abs(d)+65.*c-22.));
     water*=.67+.51*c+.21*(a-.5);
     water=mix(water,haze,pow(1.-max(0.,dot(v,normal)),4.)*.77);
     water+=foam*vec3(.9,.91,.84)*a;
     water+=vec3(1.,.9,.73)*pow(max(0.,dot(v,reflect(-sunVec,normal))),141.);
     outgoingLight=water;
    }
    #include <envmap_fragment>
   `);
  }
  const earthPad=`
   vec2 pos=vUv*3.;
   float r=length(pos);
   vec2 sq=abs(fract(pos/3.)-.5);
   float seam=smoothstep(.494,.5,max(sq.x,sq.y));
   vec3 concrete=vec3(.32,.31,.29)*(.76+.29*b.g+.36*(a.b-.5))*(1.-.59*seam);
   vec3 paint=vec3(1.,.53,.07);
   float apron=max(step(r,17.),step(max(abs(pos.x+41.)-42.,abs(pos.y+18.)-32.),0.));
   diffuseColor.rgb=mix(diffuseColor.rgb,concrete,apron);
   float road=min(pos.x<0.?abs(pos.y):1.e5,abs(pos.x+68.));
   if(road<4.)diffuseColor.rgb=vec3(.082,.085,.095)*(a.g*.34+.83);
   if(road<.09||abs(road-3.8)<.11)diffuseColor.rgb=paint;
   float footDist=min(length(max(abs(pos+vec2(24.,19.))-vec2(3.2),vec2(0.))),length(max(abs(pos+vec2(48.,48.))-vec2(15.7,13.),vec2(0.))));
   footDist=min(footDist,length(vec2(pos.x+clamp(floor(-pos.x/8.+.625)*8.-1.,39.,55.),pos.y+16.))-3.2);
   diffuseColor.rgb*=.38+.62*smoothstep(.01,2.7,footDist);
   if(r<15.7){
    diffuseColor.rgb=concrete*(.28+.42*smoothstep(1.,14.,r));
    float theta=atan(pos.y,pos.x);
    if(abs(r-14.7)<.19||abs(r-13.9)<.11||abs(r-5.5)<.1||abs(r-10.8)<.21&&sin(24.*theta)>.11)diffuseColor.rgb=paint;
    if(abs(r-7.65)<.17||min(abs(pos.x),abs(pos.y))<.22&&r>8.&&r<13.)diffuseColor.rgb=vec3(.94);
    diffuseColor.rgb*=.72+.39*a.b;
   }
   diffuseColor.rgb*=.94+.32*(c.g-.5)+.57*(a.r-.5)+.24*(b.b-.5);`;
  const basalt=`
   float fault=texture2D(bumpMap,vUv*.22+vec2(.0046*a.g,.0082*b.r)).a;
   float strata=1.-fault;
   diffuseColor.rgb*=max(.12,.6+.48*b.g+.35*c.r+.54*(a.r-.5)-.53*strata);`;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 a=texture2D(bumpMap,vUv*.91).rgb;
    vec3 b=texture2D(bumpMap,vUv*.13).rgb;
    vec3 c=texture2D(bumpMap,vUv*.0068+.011*b.rg).rgb;
   `+(venus?basalt:earthPad));
 };
 soilMat.customProgramCacheKey=()=>id+'-field';
 const soil=new T.Mesh(mesh,soilMat);soil.receiveShadow=true;root.add(soil);
 const dummy=new T.Object3D();
 function place(shape,mat,count,fn,casts=false){
  const instances=new T.InstancedMesh(shape,mat,count);
  let used=0;
  for(let i=0;i<count;i++){
   dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
   const c=fn(i,dummy);
   if(!c)continue;
   dummy.updateMatrix();instances.setMatrixAt(used,dummy.matrix);instances.setColorAt(used++,c);
  }
  instances.count=used;instances.frustumCulled=false;
  instances.receiveShadow=true;instances.castShadow=casts;root.add(instances);
 }
 if(venus){
  // Fractured angular blocks with stepped bedding and dark basal surfaces.
  const material=new T.MeshLambertMaterial({vertexColors:true});
  for(let j=0;j<5;j++){
   const geom=j<3?new T.IcosahedronGeometry(1):new T.DodecahedronGeometry(1,0),p=geom.attributes.position,rgb=[];
   for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    const warp=.89+.24*n(x+.41*y,z+j,.6);
    p.setXYZ(k,x*warp+.34*y,.52*y+.26*Math.round(y*1.7)+.08*n(x,z,.43),z*warp);
    const m=(.49+.51*smooth(-.95,.88,y))*(1+.28*n(x,z,.35));
    rgb.push(m,m*.86,m*.72);
   }
   geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geom.computeVertexNormals();
   place(geom,material,j<3?(low?850:2200):(low?1050:2350),(_,o)=>{
    const a=tau*rand(),r=j<3?rand()**.7*39:16+rand()**1.5*200,x=r*Math.cos(a),z=r*Math.sin(a);
    if(r<6)return;
    const s=r<14?.02+.05*rand():j<3?.056+.65*rand()**3:.22+Math.min(2.8,r*.05)*rand()**2;
    o.scale.set(s*(.8+rand()),s*(.19+.38*rand()),s);
    o.position.set(x,height(x,z)-.03*s,z);
    o.rotation.set((rand()-.5)*.6,.22+rand()*1.23,(rand()-.5)*.41);
    return color(0xb39577).multiplyScalar(.35+.88*rand());
   },j>=3);
  }
 }else{
  // Sabal palms with arching fan fronds, understory and low dune scrub.
  function grows(x,z){
   return flat(x,z)>2&&Math.hypot(x,z)>21&&road(x,z)>5&&x<coast(z)-19&&!wet(x,z);
  }
  const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const leaves=[],greens=[],batches=[[],[]];
  function tri(a,b,c,q){leaves.push(...a,...b,...c);greens.push(q*.34,q,q*.13,q*.41,q*.83,q*.14,q*.86,q*1.5,q*.24)}
  for(let i=0;i<19;i++){
   const a=i*2.39996,u=Math.cos(a),v=Math.sin(a),len=1.75+rand()*1.53,h=1.1+rand()*2.8;
   for(let j=0;j<9;j++){
    const point=(t,w)=>[u*t*len+w*v,t*h-3.12*t*t+Math.abs(w)*.36,v*t*len-w*u];
    const t=j/9,k=(j+1)/9,w=Math.sin(Math.PI*(t+k)/2)*(.26+.18*rand());
    for(const sign of [-1,1]){
     const m=.079+.102*rand();
     const p=point(t,0),q=point(k,0),r=point(t+.06,w*sign),s=point(k+.04,w*.96*sign);
     tri(p,q,r,m);tri(q,r,s,m);
    }
   }
  }
  const tree=geometry(leaves,greens);tree.computeVertexNormals();
  const rigid=new T.MeshLambertMaterial(),box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12);
  const up=new V(0,1,0);
  function beam(x,y,z,X,Y,Z,r,c){
   const v=new V(X-x,Y-y,Z-z);
   batches[1].push([(x+X)/2,(y+Y)/2,(z+Z)/2,r,v.length(),r,c,new T.Quaternion().setFromUnitVectors(up,v.normalize())]);
  }
  place(tree,foliage,low?135:225,(i,o)=>{
   const a=rand()*tau,r=23+rand()**1.4*160,x=r*Math.sin(a),z=r*Math.cos(a);
   if(!grows(x,z))return;
   const y=height(x,z),h=4+rand()*6.8,d=rand()*1.4-.7;
   beam(x,y-.44,z,x+d,y+h,z,.12+rand()*.07,0x70553e);
   o.position.set(x+d,y+h,z);o.rotation.y=a;o.scale.setScalar(.67+.64*rand());
   return color(0xd9edda);
  },true);
  const shrub=new T.IcosahedronGeometry(1,0),p=shrub.attributes.position,tones=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),scale=1+.38*n(x+y,z,.53);
   p.setXYZ(i,x*scale,y*scale,z*scale);
   const g=.17+.85*smooth(-.55,.89,y)+.17*rand();
   tones.push(g*.91,g,g*.76);
  }
  shrub.computeVertexNormals();
  shrub.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  const brush=new T.MeshLambertMaterial({vertexColors:true});
  brush.onBeforeCompile=s=>{
   s.uniforms.bushGrain={value:grain};
   s.vertexShader='varying vec3 fieldPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
    fieldPos=(instanceMatrix*vec4(position,1.)).xyz;
    #include <project_vertex>
   `);
   s.fragmentShader='uniform sampler2D bushGrain; varying vec3 fieldPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 m=texture2D(bushGrain,(fieldPos.xz+fieldPos.y*vec2(.4,.7))*.066).rgb;
    diffuseColor.rgb*=.09+1.55*m.r*m.g+.5*m.b;
   `);
  };
  place(shrub,brush,low?5200:10200,(_,o)=>{
   const a=rand()*tau,r=19+rand()**1.7*270,x=r*Math.cos(a),z=r*Math.sin(a);
   if(!grows(x,z))return;
   const s=.25+rand()**2*Math.min(4.7,r*.03);
   o.position.set(x,height(x,z)+.04,z);
   o.scale.set(s*(1+rand()),s*.74,s);o.rotation.y=a;
   return color(0x48642a).lerp(color(0x829342),rand()).multiplyScalar(.46+.48*rand());
  });
  // Block the service buildings so walking through their walls is impossible.
  env.block?.(-27.7,-22.7,-20.3,-15.3);
  env.block?.(-58.3,-19.3,-35.7,-12.7);
  env.block?.(-63.6,-61.2,-32.4,-34.8);
  // Windward service tower, tanks, hangar and perimeter beacons.
  const steel=0x607381,white=0xebe9db,red=0xdf4a21,dark=0x293946,gold=0xfdad2e;
  const block=(...params)=>batches[0].push(params);
  for(let i=0;i<28;i++){
   const a=i*tau/28,x=16.38*Math.cos(a),z=16.38*Math.sin(a);
   if(Math.abs(z)<4&&x<0)continue;
   block(x,.13,z,.38,.25,.38,dark);block(x,.28,z,.28,.21,.28,gold);
  }
  for(const s of [-1,1])for(const q of [-1,1]){
   const x=-24+s*3,z=-19+q*3;
   beam(x,0,z,x,45,z,.35,white);
   beam(x,45,z,x,49,z,.13,red);
   for(let i=0;i<9;i++){
    const y=i*5,c=i===0||i===6||i===7?red:steel;
    beam(x,y,z,-24-s*3,y+5,z,.145,c);
    beam(x,y,z,x,y+5,-19-q*3,.145,c);
   }
  }
  for(let i=0;i<=9;i++){
   block(-24,i*5,-19,7.4,.45,7.4,i===6||i===7?red:white);
   for(const s of [-1,1]){
    block(-24,i*5+.85,-19+3.61*s,7.4,.09,.1,gold);
    block(-24+s*3.61,i*5+.85,-19,.1,.09,7.4,gold);
   }
  }
  block(-24,22,-19,2.28,44,2.6,steel);
  block(-24,46.5,-19,5,3.6,5,white);
  block(-24,46.8,-19,5.19,1.1,5.19,dark);
  beam(-24,48,-19,-24,62,-19,.113,white);
  beam(-24,59,-19,-24,62,-19,.129,red);
  for(const x of [-39,-47,-55]){
   beam(x,0,-16,x,12,-16,3.2,white);
   for(const y of [1,8,10,12])beam(x,y,-16,x,y+.36,-16,3.24,y===8?red:steel);
   beam(x,12,-16,x,14,-16,.35,steel);
  }
  block(-48,8,-48,31,16,26,white);
  block(-48,16,-48,31.6,.8,26.9,steel);
  block(-48,13.9,-48,31.25,1.25,26.34,red);
  for(let i=0;i<14;i++)block(-48,.46+.878*i,-34.95,19,.82,.2,i===9?dark:steel);
  for(let i=0;i<13;i++){
   const z=-60+i*2;
   block(-32.45,6,z,.23,11.85,.2,steel);
   if(i<12)block(-32.39,9.6,z+1,.29,1.8,1.84,dark);
  }
  for(const x of [-39,-47,-55]){
   beam(x,10.8,-12.57,x,.5,-12.57,.16,steel);
   beam(x,10.8,-16,x,10.8,-12.57,.16,steel);
   beam(x,.5,-12.57,x,.5,-10,.16,steel);
  }
  beam(-55,.5,-10,-25,.5,-10,.22,steel);
  for(const [j,list] of batches.entries()){
   place(j?tube:box,rigid,list.length,(i,o)=>{
    const [x,y,z,a,b,c,col,q]=list[i];o.position.set(x,y,z);o.scale.set(a,b,c);
    if(q)o.quaternion.copy(q);return color(col);
   },true);
  }
 }
 function update(t=0){sky.position.copy(camera.position);uniforms.time.value=t}
 function dispose(){
  scene.remove(root);
  if(scene.fog?.density===density)scene.fog=previousFog;
  const resources=new Set([grain]);
  root.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material)resources.add(m.material);if(m.isInstancedMesh)resources.add(m)});
  for(const r of resources)r.dispose?.();
 }
 update();
 return {height,update,dispose,meta,sun,earth:null,setStorm(){},wet};
}
