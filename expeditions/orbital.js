// Expedition observation deck. Distances in the walkable cabin are metres.
// The panorama is an instrument display. The view, storm dynamics and probe
// sequence are illustrations, not spacecraft telemetry or an orbit prediction.
function makeOrbital(env){
 const {scene,camera,renderer,site,low,lights,block,addSpot}=env;
 const T=THREE,V=T.Vector3, PI=Math.PI;
 const gas=['jupiter','saturn','neptune','uranus','venus'];
 const id=[...gas,'earth','sun','blackhole','remote'].includes(env.id)?env.id:'star';
 const stellar=id==='sun'||id==='star',hole=id==='blackhole';
 const bulk=new T.Group();scene.add(bulk);
 const cold=['earth','neptune','uranus'].includes(id);
 const reflect=cold?0x81ccff:stellar?0xffa053:0xffdcac;
 lights.sun.position.set(-8,7,-13);
 lights.sun.color.setHex(reflect);
 lights.sun.intensity=1.15;
 lights.hemi.color.setHex(0xacbed1);
 lights.hemi.groundColor.setHex(0x5f738d);
 lights.hemi.intensity=.85;
 let seed=11583,progress=0,clock=0,door=0;
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const activity={};
 const loader=new T.TextureLoader();
 const image=path=>{
  const t=loader.load(path);
  t.wrapS=T.RepeatWrapping;
  return t;
 };
 const starfield=image('./sky/sky2.jpg');
 const remote=id==='remote';
 const surface=remote?starfield:image('./maps/'+(stellar||hole?'sun':id)+'.jpg');
 const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>random()*256),256,256,T.RGBAFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
 const skyUniforms={
  t:{value:0},p:{value:0},sky:{value:starfield},globe:{value:surface},
  noiseMap:{value:noise},clouds:{value:id==='earth'?image('./maps/clouds.jpg'):noise},
  night:{value:id==='earth'?image('./maps/night.jpg'):noise},lensImage:{value:noise},
  spectral:{value:new V(1,.72,.4)}
 };
 if(remote||id==='jupiter'){
  // Pair each red texel with the next depth slice in green so a single
  // filtered lookup supplies both halves of the 3D interpolation.
  const pixels=noise.image.data;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   pixels[4*(y*256+x)+1]=pixels[4*(((y+17)%256)*256+(x+37)%256)];
  }
 }
 if(remote){
  // The catalogue size only guides the choice of illustration. None of
  // these palettes, bands, angles or textures are measured properties.
  const key=site.id;
  const hash=Array.from(key).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
  const palettes=[
   [[.19,.115,.11],[.98,.66,.39]],[[.065,.13,.21],[.64,.81,.91]],
   [[.135,.145,.18],[.93,.78,.63]],[[.095,.19,.24],[.59,.84,.8]],
   [[.17,.105,.09],[.88,.52,.36]],[[.165,.12,.19],[.85,.69,.6]]
  ];
  const [dark,bright]=palettes[key==='planetx'?1:hash%palettes.length];
  skyUniforms.remoteDark={value:new V(...dark)};
  skyUniforms.remoteBright={value:new V(...bright)};
  skyUniforms.remoteSeed={value:(hash%10007)/10007};
  skyUniforms.banded={value:key==='planetx'||remoteCatalogue[key]?.er>2};
 }
 if(id==='star'){
  const kind=String(site?.name||'')+' '+String(env.id);
  skyUniforms.spectral.value.set(...(/sirius|vega|hip32349|hip91262/i.test(kind)?[.57,.83,1.17]:
   /betelgeuse|red (dwarf|giant)|proxima|ross 128/i.test(kind)?[1.03,.58,.31]:[1,.89,.70]));
 }
 // The ray tracer is costly, so integrate its static sky view just once.
 // A tiny observer translation on deck is negligible at Galactic scales.
 let lens=null;
 if(hole&&typeof createLens==='function'){
  const cam=new T.PerspectiveCamera(60,1.55,.01,120),frame=new T.Scene();
  const bh=createLens();frame.add(bh.object);bh.object.position.set(0,0,-16);
  const map=new T.WebGLRenderTarget(low?620:1240,low?400:800);
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  const colour=renderer.getClearColor(new T.Color()).clone();
  renderer.setRenderTarget(map);renderer.setClearColor(0,0);renderer.clear();
  bh.update(3,cam,renderer);renderer.render(frame,cam);
  renderer.setRenderTarget(old);renderer.setClearColor(colour,alpha);
  const shader=bh.object.children[0].material;
  shader.uniforms.uNoise.value.dispose();shader.uniforms.uSky.value.dispose();
  shader.dispose();bh.object.children[0].geometry.dispose();
  lens=map;skyUniforms.lensImage.value=map.texture;
 }
 const panorama=new T.Mesh(new T.SphereGeometry(12000,40,28),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
  defines:{[id.toUpperCase()]:1,STEPS:low?6:12,LENS_MAP:lens?1:0},
  vertexShader:`
   varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
  `,
  fragmentShader:`
   varying vec3 ray;
   uniform float t,p;
   uniform sampler2D sky,globe,noiseMap,clouds,night,lensImage;
   uniform vec3 spectral;
   const float PI=3.14159265359;
   float sat(float x){return clamp(x,0.,1.);}
   float noise(vec2 uv){
    vec2 i=floor(uv),f=fract(uv);
    return texture2D(noiseMap,(i+f*f*(3.-2.*f)+.5)/256.).r;
   }
   float fbm(vec2 uv){
    mat2 r=mat2(1.58,1.29,-1.29,1.58);
    return .53*noise(uv)+.27*noise(r*uv)+.135*noise(r*r*uv)+.065*noise(r*r*r*uv);
   }
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   #if defined(REMOTE) || defined(JUPITER)
    // Interpolate adjacent slices of the repeating noise atlas in 3D.
    // Evaluating on the sphere avoids longitude seams and polar stretching.
    float volume(vec3 v){
     vec3 i=floor(v),f=fract(v);
     f=f*f*(3.-2.*f);
     vec2 uv=i.xy+f.xy+vec2(37.,17.)*i.z;
     vec2 slices=texture2D(noiseMap,(uv+.5)/256.).rg;
     return mix(slices.r,slices.g,f.z);
    }
    float textureField(vec3 v){
     return .51*volume(v)+.27*volume(v*2.09)+.14*volume(v*4.27)+.08*volume(v*8.39);
    }
   #endif
   #ifdef REMOTE
    uniform vec3 remoteDark,remoteBright;
    uniform float remoteSeed;
    uniform bool banded;
    vec3 illustration(vec3 v){
     v.xz=rot(remoteSeed*6.28+.22*p)*v.xz;
     vec3 offset=vec3(49.,91.,137.)*remoteSeed;
     vec3 r=v*3.4+offset;
     vec3 warp=vec3(textureField(r),textureField(r.zxy),textureField(r.yzx))-.5;
     float detail=textureField((r+warp)*8.);
     float fleck=volume(r*62.);
     float height=textureField(r+warp*1.25);
     float level=height+.26*(detail-.5)+.08*(fleck-.5);
     if(banded){
      float lat=v.y+.12*warp.y+.028*(detail-.5);
      float lanes=fbm(vec2(lat*11.,remoteSeed*92.));
      float wisps=fbm(vec2(lat*90.,v.x*3.+v.z+remoteSeed*56.));
      level=.66*lanes+.34*wisps+.22*(level-.5);
     }
     vec3 base=mix(remoteDark,remoteBright,smoothstep(.23,.73,level));
     float veil=textureField(r.zxy*1.93+warp*1.54)+.42*(detail-.5);
     return mix(base,vec3(.94,.94,.92),.72*smoothstep(.58,.87,veil));
    }
   #endif
   float ring(float x){
    float w=.003;
    float b=(.82+.09*sin(35.*x)+.05*sin(157.*x)+.04*sin(424.*x));
    float a=(.57+.14*sin(35.*x)-.06*cos(96.*x));
    float c=.24+.098*sin(65.*x);
    return b*smoothstep(1.52,1.53,x)*(1.-smoothstep(1.94,1.95,x))+
     a*smoothstep(2.02,2.03,x)*(1.-smoothstep(2.264,2.271,x))*(.55+.45*smoothstep(.003,.008,abs(x-2.206)))+
     c*smoothstep(1.24,1.25,x)*(1.-smoothstep(1.51,1.54,x))+.14*(1.-smoothstep(0.,w,abs(x-2.321)));
   }
   float flash(float sec){
    float a=mod(sec,5.32);
    return exp(-25.*a)+.36*exp(-30.*abs(a-.18));
   }
   #ifdef JUPITER
    // The instrument view combines visible-light clouds and a conceptual
    // electrical channel. The bolts, speeds and cloud depths are synthetic.
    float discharge(vec2 v,float n){
     float jag=fbm(vec2(n*21.,v.y*14.))-.5;
     float core=v.x+.19*jag+.062*sin(v.y*5.4+n);
     float ray=exp(-abs(core)*198.)+.23*exp(-abs(core)*22.);
     float split=abs(v.y+.08);
     float fork=core+.42*split+.057*(noise(vec2(v.y*73.,n))-.5);
     ray+=.54*exp(-abs(fork)*268.)*(1.-smoothstep(.0,.52,split))*step(v.y,-.08);
     return ray*(1.-smoothstep(.12,.82,abs(v.y)));
    }
    vec3 jovianClouds(vec2 q,float u){
     vec2 current=q*vec2(5.,9.)+vec2(.15*t,-u*9.);
     float eddy=fbm(current);
     float detail=fbm(4.1*current+3.45*eddy);
     vec3 ray=normalize(vec3(q+.064*(vec2(eddy,detail)-.5),-1.));
     float seq=floor((t+1.2)/5.8),accent=sin(seq*47.18);
     vec2 origin=vec2(.24*accent,.16+.07*cos(seq*8.7));
     float pulse=mod(t+1.2,5.8)-1.65;
     float spark=exp(-abs(pulse)*7.)+.42*exp(-abs(pulse-.21)*10.);
     float radius=length(q-origin);
     float bolt=discharge(q-origin,seq);
     vec3 drift=vec3(.036*t+u*3.4,-u*13.,t*.039);
     // Darken the background as overhead opacity rises. Integrate
     // scattered light from near to far, with pressure increasing down.
     vec3 sky=mix(vec3(.88,.66,.48),vec3(.21,.18,.20),u);
     vec3 scatter=vec3(0.);
     float trans=1.,electric=0.;
     for(int i=0;i<STEPS;i++){
      float l=(float(i)+.55)/float(STEPS);
      vec3 v=ray*(.38+6.4*l)+drift;
      v*=1.54;
      v.y*=1.8;
      v.x+=.48*sin(v.y+v.z*.43)+.13*sin(4.*v.y+t*.31);
      float coarse=volume(v*.81),body=volume(v*1.88+coarse),fibre=volume(v*5.33+body);
      float density=smoothstep(.39,.72,coarse*.49+body*.34+fibre*.17);
      float shadow=volume(v*.81+vec3(-.13,.28,-.09));
      float shade=clamp(.4+2.2*(coarse-shadow)+.42*body+.21*(fibre-.5),.04,1.);
      float opacity=1.-exp(-density*6.6/float(STEPS));
      vec3 tint=mix(vec3(.38,.27,.215),vec3(1.,.907,.774),shade);
      vec3 source=tint*(1.-.59*u)*(.36+.95*shade);
      float glow=exp(-3.6*radius-6.*abs(l-.49));
      scatter+=trans*opacity*source;
      electric+=trans*opacity*glow;
      trans*=1.-opacity;
     }
     vec3 cloud=(scatter+trans*sky)*(.63+.42*eddy+.34*detail);
     vec3 arc=vec3(.57,.77,1.)*spark*(4.55*electric+(.88+1.3*trans)*bolt);
     return cloud+arc;
    }
   #endif
   // Virtual probe descent. Integrate successive moving layers of cloud
   // towards the instrument and attenuate the light from deeper layers.
   vec3 descent(vec2 q,float u){
    float alpha=0.,bright=0.,dist=0.;
    float travel=t*.06+u*8.,f=flash(t+1.5);
    vec2 wind=vec2(t*.047,t*.021);
    vec2 column=q+vec2(.22,-.05)*sin(t*.42);
    column.x+=.042*(fbm(vec2(column.y*26.,floor(t*9.)))-.5);
    float arc=exp(-abs(column.x)*245.)+.35*exp(-abs(column.x)*22.);
    vec3 light=vec3(.8,.63,.46);
    #if defined(NEPTUNE) || defined(URANUS)
     light=vec3(.34,.66,.88);
    #elif defined(VENUS)
     light=vec3(.98,.78,.31); f=0.;
    #endif
    for(int i=0;i<STEPS;i++){
     float depth=(float(i)+.53)/float(STEPS);
     vec2 st=q*(2.+depth*5.);
     st.y*=1.8;
     st+=vec2(depth*1.4+travel,depth*3.4)+wind;
     st+=vec2(noise(st*.96),noise(st*.63))*.84;
     float shape=fbm(st*1.54);
     float d=smoothstep(.24+.1*(1.-u),.82,shape)*6./float(STEPS);
     float luminance=.19+sat(.4+1.65*(shape-.46))*1.36;
     float visibility=(1.-alpha)*d;
     bright+=visibility*luminance;
     dist+=visibility*depth;
     alpha+=visibility;
    }
    vec3 air=light*(bright+.46*dist)*(.94-.68*u);
    vec3 electric=vec3(.54,.69,1.)*f*(arc*1.5+bright*exp(-4.*length(column)));
    return air+electric;
   }
   void main(){
    vec3 rd=normalize(ray);
    vec2 skyUV=vec2(.5+atan(rd.x,-rd.z)/(2.*PI),.5+asin(rd.y)/PI);
    vec3 c=texture2D(sky,skyUV).rgb;
    c=pow(c,vec3(1.52))*vec3(.44,.53,.66)+vec3(.003,.006,.012);
    if(rd.z<-.01){
     vec2 q=rd.xy/(-rd.z);
     float fade=smoothstep(.46,.81,-rd.z);
     #ifdef BLACKHOLE
      vec2 st=(q-vec2(0.,.021))/(1.+p*.88);
      #if LENS_MAP == 1
       vec2 uv=st*vec2(.5587,.866)+.5;
       if(abs(uv.x-.5)<.5&&abs(uv.y-.5)<.5){
        vec4 a=texture2D(lensImage,uv);
        float blend=(1.-smoothstep(.40,.50,max(abs(uv.x-.5),abs(uv.y-.5))));
        c=mix(c,a.rgb+c*(1.-a.a),blend);
       }
      #else
       float radius=length(st);
       c*=smoothstep(.15,.16,radius);
       c+=vec3(1.,.56,.18)*exp(-42.*abs(radius-.165));
      #endif
     #else
      float growth=smoothstep(0.,.58,p);
      vec2 local=q-vec2(.022,.10);
      float radius=.326;
      float polar=1.;
      float roll=.136,tilt=.045;
      // Sidereal spin in turns per second. The axis roll already represents
      // most of the axial tilt of Uranus in this orientation.
      float longitude=.5,rate=1./57800.;
      #ifdef SATURN
       radius=.268; polar=.903; roll=.26; tilt=.31; rate=1./38400.;
      #elif defined(JUPITER)
       // Track the southern storm belt as the probe closes in.
       float approach=smoothstep(0.,.31,p);
       polar=.935; tilt=mix(-.135,-.37,approach);
       longitude=mix(.39,.359,approach); rate=1./35730.;
      #elif defined(URANUS)
       polar=.977; roll=1.43; tilt=.2; rate=-1./62064.;
      #elif defined(NEPTUNE)
       polar=.983;
      #elif defined(EARTH)
       longitude=.47;rate=1./86164.;
      #elif defined(VENUS)
       rate=-1./21000000.;
      #elif defined(SUN) || defined(STAR)
       rate=1./2200000.;
      #endif
      #if defined(SUN) || defined(STAR)
       radius=.276+.32*p;
      #elif defined(REMOTE)
       roll=(remoteSeed-.5)*1.1;
       radius*=1.+.78*smoothstep(0.,1.,p);
      #elif defined(EARTH)
       radius*=1.+1.6*growth;
      #else
       radius*=1.+growth*3.35;
      #endif
      // Analytic oblate spheroid in a rectilinear local window projection.
      vec2 pt=rot(-roll)*local/radius;
      vec3 sun=normalize(vec3(-.89,.43,.63)),axis=vec3(0.,cos(tilt),sin(tilt));
      sun.xy=rot(-roll)*sun.xy;
      // Keep subsolar latitude inside each planet's seasonal range even
      // when the camera pitches toward a pole or rolls around the planet.
      #if defined(JUPITER) || defined(SATURN) || defined(VENUS)
       float elevation=.04;
       #ifdef SATURN
        elevation=.29;
       #endif
       sun=normalize(sun-axis*dot(axis,sun))*cos(elevation)+axis*sin(elevation);
      #endif
      vec3 ro=vec3(pt,0.);
      float factor=1./(polar*polar)-1.;
      float a=1.+factor*axis.z*axis.z,b=dot(axis,ro)*axis.z*factor;
      float det=b*b-a*(dot(ro,ro)+factor*dot(axis,ro)*dot(axis,ro)-1.);
      float dist=length(pt),z=(-b+sqrt(max(det,0.)))/a;
      vec3 surf=vec3(pt,z),normal=normalize(surf+axis*factor*dot(axis,surf));
      float facing=clamp(dot(normal,sun),0.,1.);
      float edge=sqrt(max(det,0.));
      vec3 xyz=surf;xyz.yz=rot(-tilt)*xyz.yz;xyz.y/=polar;
      vec2 st=vec2(longitude+atan(xyz.x,xyz.z)/(2.*PI)-t*rate,.5+asin(clamp(xyz.y,-1.,1.))/PI);
      vec3 raw=texture2D(globe,st).rgb;
      vec3 world=raw;
      float light=.046+1.10*sqrt(facing);
      vec3 haze=vec3(.44,.64,.92);
      #if defined(SUN) || defined(STAR)
       // Coarse convection cells on the supergiant. Stellar colours and
       // corona brightness are the instrument's illustrative rendering.
       bool largeCells=spectral.g<.65;
       float granules=fbm(xyz.xy*(largeCells?3.7:70.)+vec2(t*.032,0.));
       float plasma=largeCells?.5+.95*granules:(.68+.57*granules)*pow(raw.r,1.7);
       world=spectral*plasma*(.63+.61*edge);
       float az=atan(pt.y,pt.x);
       vec2 band=vec2(cos(az),sin(az));
       float limb=max(0.,dist-1.);
       float plume=fbm(band*4.+t*.009);
       float bend=(plume-.5)*limb;
       float stream=fbm(rot(bend)*band*19.+vec2(t*.025,limb*1.45));
       float halo=.13*exp(-2.8*limb)+.46*exp(-16.*limb);
       halo+=(.16+.66*stream*stream)*plume*exp(-limb*(7.-5.*plume));
       c+=spectral*halo;
      #else
       #ifdef JUPITER
        world=(mix(vec3(dot(raw,vec3(.30,.58,.12))),raw,1.56)-.75)*1.54+.62;
        world+=vec3(.026,.008,.0);
        // UV polar emission represented in false colour.
        float aurora=.6+.4*sin(74.*xyz.x+3.*sin(t));
        float line=abs(length(xyz.xz)-.33-.022*sin(13.*xyz.x+t*.46));
        vec3 aur=vec3(.055,.53,.88)*aurora*exp(-line*47.)*smoothstep(.75,.92,abs(xyz.y));
        float zap=flash(t+2.7)*exp(-33.*length(pt-vec2(.68,.24)));
       #elif defined(SATURN)
        world=(raw-.78)*1.57+.78;
        float h=-dot(axis,surf)/dot(sun,axis);
        light*=1.-.76*step(.0,h)*ring(length(surf+h*sun));
       #elif defined(EARTH)
        float ocean=smoothstep(.035,.11,raw.b-raw.r);
        world*=vec3(1.17,1.12,1.21);
        world+=ocean*vec3(.92,.88,.75)*pow(max(.0,dot(normal,normalize(sun+vec3(0,0,1)))),145.);
        world=mix(world,vec3(1.),sat(texture2D(clouds,st).r*1.27));
        haze=vec3(.08,.36,1.);
       #elif defined(REMOTE)
        if(det>-.005)world=illustration(xyz);
        haze=remoteBright*.63;
       #elif defined(NEPTUNE)
        // The source mosaic has strong blue contrast. Reduce it toward
        // the pale blue-green appearance in visible light.
        world=vec3(.52,.74,.83)+(raw-vec3(.29,.43,.54))*.82;
       #endif
       world=max(world,vec3(.018))*light;
       #ifdef JUPITER
        world+=aur+zap*vec3(.55,.69,.96);
       #elif defined(EARTH)
        world+=max(.0,texture2D(night,st).r-.16)*vec3(1.,.59,.24)*(1.-smoothstep(.0,.28,facing));
       #endif
       float lit=smoothstep(-.20,.19,dot(sun,normal));
       world+=haze*lit*pow(1.-sat(edge),3.)*.39;
       c+=haze*lit*exp(-abs(det)*57.)*.29;
      #endif
      c=mix(c,world,smoothstep(-.005,.004,det));
      #ifdef SATURN
       float rz=-pt.y*axis.y/axis.z;
       vec3 ringPoint=vec3(pt,rz);
       float optical=ring(length(ringPoint));
       float solar=smoothstep(.95,1.03,length(ringPoint+sun*max(0.,-dot(sun,ringPoint))));
       if(det<.0||rz>z)c=mix(c,vec3(.97,.886,.75)*(.073+.94*solar),optical);
      #endif
      #if !defined(EARTH) && !defined(SUN) && !defined(STAR) && !defined(REMOTE)
       if(p>.29){
        float u=smoothstep(.29,.72,p);
        #ifdef JUPITER
         c=mix(c,jovianClouds(q,p),u*fade);
        #else
         c=mix(c,descent(q,p),u*fade);
        #endif
       }
      #endif
     #endif
    }
    gl_FragColor=vec4(c,1.);
   }
  `
 }));
 panorama.frustumCulled=false;panorama.renderOrder=-30;scene.add(panorama);

 // Hardware is built in local metres, then instanced by material to keep
 // draw calls independent of fastener, switch and slat counts.
 const coloured=hex=>new T.Color(hex).convertSRGBToLinear();
 const paint=(hex,rough=.55,metal=.24)=>new T.MeshStandardMaterial({color:coloured(hex),roughness:rough,metalness:metal});
 const glow=hex=>new T.MeshBasicMaterial({color:coloured(hex)});
 const shell=paint(0x43505b),rim=paint(0x81929c,.38,.54),graphite=paint(0x242e3a),ivory=paint(0xb9c6c9),rubber=paint(0x0c141e,.73,.04);
 const brass=paint(0xe28c44,.38,.3),raw=paint(0x333943),steel=paint(0x9eadbb,.33,.63);
 const amber=glow(0xffb449),white=glow(0xd2f7ff),pool=glow(0x74dbff),mint=glow(0x54f2c9),red=glow(0xff6441);
 const cube=new T.BoxGeometry(),batches=new Map();
 const matScratch=new T.Object3D();
 function box(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,parent=bulk){
  matScratch.position.set(x,y,z);matScratch.scale.set(w,h,d);matScratch.rotation.set(rx,ry,rz,'YXZ');
  matScratch.updateMatrix();
  if(!batches.has(parent))batches.set(parent,new Map());
  const byMaterial=batches.get(parent);
  if(!byMaterial.has(m))byMaterial.set(m,[]);
  byMaterial.get(m).push(matScratch.matrix.clone());
 }
 function finish(){
  for(const [parent,byMaterial] of batches)for(const [m,transforms] of byMaterial){
   const mesh=new T.InstancedMesh(cube,m,transforms.length);
   transforms.forEach((a,i)=>mesh.setMatrixAt(i,a));
   mesh.frustumCulled=false;
   mesh.receiveShadow=!low&&!m.isMeshBasicMaterial;
   parent.add(mesh);
  }
  batches.clear();
 }
 function group(x,y,z,angle=0,parent=bulk){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=angle;parent.add(o);return o;
 }
 function lamp(x,y,z,c,i,d){
  const light=new T.PointLight(c,i,d,2);light.position.set(x,y,z);bulk.add(light);return light;
 }
 if(!low){
  lamp(-3,3.5,2,0x95ddff,1.1,6);
  lamp(3,3.5,2,0xffc693,.98,6);
 }
 const cabin=lamp(0,3.2,4.9,0xc4eaff,1.6,8);
 function sheet(w,h,draw){
  const tex=document.createElement('canvas');tex.width=w;tex.height=h;
  draw(tex.getContext('2d'),w,h);
  const map=new T.CanvasTexture(tex);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return map;
 }
 function pane(map,w,h,x,y,z,rx=0,ry=0,parent=bulk){
  const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  screen.position.set(x,y,z);screen.rotation.set(rx,ry,0,'YXZ');parent.add(screen);return screen;
 }
 const glowMap=sheet(256,256,(c,w,h)=>{
  const g=c.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'#ffffff');g.addColorStop(.12,'#ffffff70');g.addColorStop(.48,'#ffffff20');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,w,h);
 });
 function flare(x,y,z,sx,sy,col,opacity){
  const sp=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:col,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));
  sp.position.set(x,y,z);sp.scale.set(sx,sy,1);bulk.add(sp);return sp;
 }
 const floorTexture=sheet(512,512,c=>{
  c.fillStyle='#121a22';c.fillRect(0,0,512,512);
  c.fillStyle='#4a535c';c.fillRect(3,3,506,506);
  c.fillStyle='#3f4c58';c.fillRect(8,8,497,497);
  c.fillStyle='#34404c';c.fillRect(20,24,472,464);
  c.fillStyle='#161e27';c.fillRect(32,36,448,440);
  for(let j=0;j<14;j++)for(let i=0;i<7;i++){
   const x=38+i*63,y=41+j*31;
   c.fillStyle='#424d55';c.fillRect(x,y,56,26);
   c.fillStyle='#293641';c.fillRect(x,y+5,56,22);
  }
  for(const x of [16,496])for(const y of [16,496]){
   c.fillStyle='#121c26';c.beginPath();c.arc(x,y,6,0,PI*2);c.fill();
  }
  for(let i=0;i<13000;i++){
   c.fillStyle=random()>.5?'#0000001f':'#fff2';c.fillRect(random()*512,random()*512,1,1);
  }
 });
 floorTexture.wrapS=floorTexture.wrapT=T.RepeatWrapping;floorTexture.repeat.set(7,6);
 const floorMesh=new T.Mesh(new T.PlaneGeometry(10.4,9.2),new T.MeshStandardMaterial({
  map:floorTexture,bumpMap:floorTexture,bumpScale:.027,roughness:.64,metalness:.32}));
 floorMesh.rotation.x=-PI/2;floorMesh.position.set(0,0,3.5);floorMesh.receiveShadow=true;bulk.add(floorMesh);
 box(rubber,0,-.2,3.5,10.6,.36,9.26);
 box(graphite,0,4.96,3.5,10.6,.22,9.26);
 // Continuous chamfered glazing, gasket and inner pressure frames.
 box(rubber,0,.215,-.99,10.5,.48,.32);
 box(shell,0,.45,-.914,10.3,.126,.48);
 box(rim,0,.512,-.777,10.32,.038,.19);
 box(rubber,0,4.68,-.94,10.44,.43,.34);
 for(const side of [-1,1]){
  const sign=side;
  for(const z of [-.98,1.75,4.58,7.72]){
   const top=z===-.98;
   box(graphite,side*4.925,2.38,z,.48,4.72,.28);
   box(shell,side*4.85,2.37,z+.16,.37,4.68,.12);
   box(rim,side*4.72,2.36,z+.235,.068,4.67,.04);
   box(graphite,side*4.27,4.18,z,.46,2.25,.51,0,0,-side*-PI/4);
   box(shell,side*4.25,4.18,z+.22,.32,2.12,.16,0,0,side*PI/4);
   box(steel,side*3.99,3.999,z+.31,.041,1.965,.056,0,0,side*PI/4);
   for(let j=0;j<5;j++)box(rubber,side*(4.72-j*.24),3.76+j*.24,z+.313,.16,.06,.05,0,0,side*PI/4);
   if(top){
    box(shell,side*4.237,.53,z,.34,2.13,.48,0,0,-side*PI/4);
    box(rubber,side*4.825,3.2,z,.82,2.45,.36);
   }
  }
  for(let i=0;i<3;i++){
   const z=.36+2.9*i;
   box(shell,side*5.02,.52,z,.36,1.07,2.87);
   box(rim,side*4.84,1.038,z,.18,.057,2.87);
   box(graphite,side*4.915,3.99,z,.38,1.52,2.87);
   box(pool,side*4.705,3.298,z,.04,.028,2.33);
   box(graphite,side*4.801,.51,z,.083,.74,2.27);
   for(let j=0;j<7;j++)box(rubber,side*4.756,.223+j*.094,z,.06,.052,2.12);
   for(const d of [-1,1])box(brass,side*4.72,.52,z+d*1.08,.12,.74,.045);
  }
  // Guide strips and cable trenches around the central passage.
  for(const x of [.96,3.99]){
   box(rubber,side*x,.009,3.48,.235,.025,9.03);
   box(steel,side*(x+.14),.021,3.48,.018,.014,9.02);
   box(amber,side*(x-.14),.021,3.48,.018,.014,9.02);
   for(let j=0;j<42;j++)box(shell,side*x,.025,-.87+j*.209,.175,.036,.066);
   for(let j=0;j<7;j++)box(pool,side*x,.044,-.57+j*1.29,.094,.012,.40);
  }
  for(let j=0;j<5;j++){
   const z=j*1.76;
   box(shell,side*1.95,4.72,z,3.84,.26,1.69);
   box(rubber,side*2.78,4.56,z,.34,.08,1.58);
   box(white,side*2.78,4.51,z,.17,.04,1.49);
   box(graphite,side*1.05,4.55,z,1.42,.115,1.59);
   box(rim,side*1.05,4.515,z,1.01,.12,1.54);
   for(let k=0;k<6;k++)box(steel,side*4.32,3.95-k*.084,z,.068,.066,1.89);
  }
  // Front-window latch, service crossbars and handholds.
  box(rubber,side*3.51,2.59,-1.018,.104,4.13,.21,0,0,side*-.145);
  box(rim,side*3.55,2.59,-.908,.018,4.13,.017,0,0,side*-.145);
  for(let j=0;j<4;j++)box(shell,side*(3.31+j*.123),1.13+j*.83,-.886,.165,.092,.055,0,0,side*-.145);
  box(shell,side*4.13,2.78,-.81,.11,.86,.19);
  box(brass,side*4.13,2.78,-.594,.055,.65,.055);
  for(const y of [2.47,3.09])box(brass,side*4.13,y,-.687,.055,.058,.23);
  flare(3.82*side,3.51,-.65,1.26,.82,0x7cdcff,.24);
 }
 for(const z of [-.89,1.75,4.58,7.72]){
  box(graphite,0,4.59,z,7.65,.49,.44);
  box(shell,0,4.535,z+.248,7.59,.296,.118);
  box(steel,0,4.351,z+.301,7.27,.025,.022);
  for(let j=0;j<7;j++)box(rubber,0,4.456+j*.034,z+.31,5.85,.021,.031);
  for(const side of [-1,1])box(white,side*3.35,4.549,z+.316,.55,.081,.041);
 }
 // One high-resolution instrument atlas for each of the three control desks.
 const displays=[];
 function screenTexture(channel,accent,heading,subtitle){
  let last='';
  const map=sheet(768,354,()=>{});
  const ctx=map.image.getContext('2d');
  displays.push(now=>{
   const active=activity[channel],level=channel==='probe'?progress:active?1:0;
   const mark=channel==='probe'?Math.floor(progress*100):!!active;
   const index=mark+'-'+Math.floor(now/1.7);
   if(index===last)return;
   last=index;
   const c=ctx;
   c.fillStyle='#030a13';c.fillRect(0,0,768,354);
   c.fillStyle=accent;c.fillRect(0,0,768,5);
   c.font='bold 20px monospace';c.fillText('PX   /   '+heading,24,40);
   c.fillStyle='#b1c4cd';c.fillText('SIM',695,40);
   c.fillStyle='#e2f3fd';c.font='bold 30px sans-serif';c.fillText(subtitle,24,87,680);
   c.strokeStyle='#263f4e';c.lineWidth=1;
   for(let k=0;k<17;k++){c.beginPath();c.moveTo(25+k*25,115);c.lineTo(25+k*25,302);c.stroke()}
   for(let k=0;k<8;k++){c.beginPath();c.moveTo(25,115+k*26);c.lineTo(425,115+k*26);c.stroke()}
   c.strokeStyle=accent;c.lineWidth=3;c.beginPath();
   for(let k=0;k<400;k++){
    const pulse=Math.pow(Math.max(0,Math.cos(.024*k+level*4.2)),10);
    c.lineTo(25+k,230+36*Math.sin(k*.025+now*.52)-54*pulse+11*Math.sin(k*.34)+4*Math.cos(k*9.1));
   }
   c.stroke();c.fillStyle=accent;
   c.font='bold 17px monospace';c.fillText('CHANNEL  /  '+(channel==='probe'&&level>0?'RECEIVING':'READY'),24,332);
   const cx=603,cy=205;
   c.lineWidth=2;c.strokeStyle='#2e465b';
   for(const r of [75,85,101]){c.beginPath();c.arc(cx,cy,r,0,2*PI);c.stroke()}
   c.lineWidth=8;c.strokeStyle=accent;c.beginPath();c.arc(cx,cy,85,-PI*.5,-PI*.5+PI*2*(level||.025));c.stroke();
   c.fillStyle='#cee7f3';c.font='bold 31px monospace';
   c.textAlign='center';c.fillText(channel==='probe'?(level>0?mark+'%':'IDLE'):active?'ON':'ARMED',cx,cy+11);c.textAlign='start';
   map.needsUpdate=true;
  });
  return map;
 }
 const panelData=[
  ['scan',-3,1.37,.28,'#6bd8fc','OPTICS','Spectrometer'],
  ['probe',0,.7,0,'#f8bc7e',remote?"ARTIST'S IMPRESSION":'TELEMETRY',(site?.name||id).toUpperCase()],
  ['shield',3,1.37,-.28,'#7ee9ca','SYSTEMS','Radiation shield']
 ];
 for(const [key,x,z,angle,accent,heading,sub] of panelData){
  const middle=!x,base=group(x,0,z,angle),y=middle?.945:1.37;
  const part=(...args)=>{while(args.length<10)args.push(0);box(...args,base)};
  part(rubber,0,.156,0,1.74,.31,1.04);
  part(graphite,0,.54,0,1.45,.75,.82);
  part(shell,0,.44,.405,1.36,.57,.073);
  for(let j=0;j<6;j++)part(rubber,0,.242+j*.068,.449,.85,.035,.015);
  for(const d of [-1,1]){
   part(rim,d*.69,.53,.39,.12,.83,.13);
   part(brass,d*.69,.53,.462,.06,.27,.025);
  }
  const desk=group(0,y,0,0,base);
  desk.rotation.x=middle?-1.04:-.49;
  const item=(...args)=>{while(args.length<10)args.push(0);box(...args,desk)};
  item(rubber,0,0,0,1.91,.86,.17);
  item(shell,0,0,.076,1.835,.813,.094);
  item(graphite,-.14,0,.113,1.416,.718,.061);
  item(steel,0,.391,.12,1.75,.017,.013);
  const tex=screenTexture(key,accent,heading,sub);
  pane(tex,1.333,.618,-.14,0,.15,0,0,desk);
  for(let i=0;i<6;i++){
   for(let j=0;j<2;j++)item(i<3&&j===1?(middle?amber:mint):rim,.646+j*.125,.293-i*.107,.134,.099,.065,.04);
  }
  if(!middle){
   part(graphite,0,.94,.421,1.78,.117,.633,-.085);
   part(rubber,0,.992,.46,1.48,.083,.447,-.085);
   for(let j=0;j<4;j++)for(let i=0;i<15;i++){
    const lit=j===0&&i%5<2?pool:i===14?amber:rim;
    part(lit,(i-7)*.095,1.053-j*.009,.307+j*.103,.068,.037,.065,-.085);
   }
  }
  for(const side of [-1,1]){
   item(rubber,side*.945,0,.049,.128,.804,.176);
   item(rim,side*.993,0,.122,.038,.751,.045);
   item(middle?amber:pool,side*.948,.177,.145,.032,.29,.025);
  }
 }

 // A real opening through the aft bulkhead into a railed equipment bay.
 const doors=[];
 for(const side of [-1,1]){
  box(shell,side*3.02,2.45,8,4.06,4.9,.42);
  box(graphite,side*3.06,2.58,7.75,3.42,3.87,.14);
  box(steel,side*1.05,1.29,8,.14,2.58,.68);
  box(brass,side*1.16,1.26,7.637,.088,2.41,.064);
  box(mint,side*1.075,1.88,7.625,.049,.72,.07);
  for(let j=0;j<3;j++){
   const x=side*(1.96+j*1.04);
   box(rubber,x,2.02,7.626,.976,3.27,.16);
   box(ivory,x,2.02,7.52,.875,3.13,.06);
   box(raw,x,1.36,7.467,.775,1.4,.07);
   for(let i=0;i<3;i++){
    box(steel,x,1+i*.35,7.418,.71,.278,.046);
    box(rubber,x,1+i*.35,7.388,.36,.115,.071);
   }
   box(graphite,x,2.456,7.479,.666,.39,.044);
   for(let i=0;i<4;i++)box(rim,x,2.31+i*.093,7.448,.485,.032,.022);
   box(brass,x,3.27,7.472,.725,.104,.04);
  }
  const half=group(side*.487,0,8);doors.push(half);
  box(graphite,0,1.28,0,.991,2.56,.141,0,0,0,half);
  for(const face of [-1,1]){
   box(ivory,0,1.28,face*.082,.877,2.43,.028,0,0,0,half);
   box(graphite,-side*.087,1.304,face*.105,.537,2.13,.04,0,0,0,half);
   box(steel,-side*.085,1.03,face*.139,.417,1.33,.03,0,0,0,half);
   box(brass,-side*.087,1.55,face*.156,.415,.084,.021,0,0,0,half);
   for(let j=0;j<6;j++)box(rubber,-side*.082,.55+j*.076,face*.158,.35,.041,.016,0,0,0,half);
  }
 }
 box(shell,0,3.713,8,2.12,2.404,.62);
 box(graphite,0,2.85,8,2.51,.65,.88);
 box(white,0,2.545,8,1.62,.052,1.02);
 const airLabel=sheet(512,100,(c,w,h)=>{
  c.fillStyle='#142131';c.fillRect(0,0,w,h);
  c.fillStyle='#d8ebff';c.font='bold 49px monospace';c.fillText('EVA   03',36,65);
  c.fillStyle='#e7a44b';for(let i=0;i<5;i++){c.fillRect(344+i*26,27,14,44)}
 });
 for(const side of [-1,1])pane(airLabel,2.03,.391,0,2.86,8+side*.447,0,side===1?0:PI);
 box(graphite,0,-.167,11.67,3.62,.31,7.78);
 for(let j=0;j<29;j++)box(shell,0,-.02,8.21+j*.252,3.51,.052,.215);
 for(const sign of [-1,1]){
  box(brass,sign*1.72,1.07,11.87,.075,.082,7.23);
  box(steel,sign*1.72,.52,11.87,.068,.069,7.23);
  box(white,sign*1.492,.012,11.87,.029,.048,7.24);
  for(let i=0;i<6;i++){
   const z=8.46+i*1.38;
   box(rim,sign*1.72,.53,z,.073,1.07,.091);
   box(rubber,sign*1.72,.1,z,.16,.22,.17);
  }
  // Photovoltaic wings with individual strings of cells and bus bars.
  box(steel,sign*6.18,.8,14.55,11.5,.18,.19);
  for(let i=0;i<5;i++){
   const x=sign*(3.03+2.05*i);
   box(rim,x,.98,14.53,1.976,4.84,.104);
   box(rubber,x,.98,14.452,1.871,4.756,.059);
   for(let j=0;j<13;j++)for(let col=0;col<4;col++){
    box(j%2?graphite:raw,x+(col-1.5)*.45,-1.136+j*.35,14.402,.425,.324,.053);
    box(pool,x+(col-1.5)*.45,-1.14+j*.35,14.371,.005,.32,.007);
   }
  }
 }
 box(brass,0,1.057,15.2,3.48,.069,.063);
 box(graphite,0,.8,14.27,1.56,1.6,.87);
 box(ivory,0,.98,13.784,1.31,1.093,.177);
 box(rubber,0,1.077,13.669,1.04,.73,.074);
 for(let i=0;i<4;i++){
  box(rim,0,.819+.173*i,13.623,.864,.141,.058);
  box(amber,.274,.82+.173*i,13.58,.169,.07,.048);
 }
 const warning=glow(0xff5e23);
 box(warning,0,1.62,14.122,.68,.093,.169);
 const beacon=flare(0,1.69,14.07,1.35,.63,0xff8a53,.74);
 const visor=glow(0xfabd71);
 box(visor,0,4.264,-.681,1.35,.021,.024);
 // A narrow strip shows when the observation window receives probe imagery.
 const videoLabel=sheet(768,72,(c,w,h)=>{
  c.fillStyle='#0c121b';c.fillRect(0,0,w,h);
  c.fillStyle='#f2ac66';c.font='bold 32px monospace';
  const label=remote?(site.id==='planetx'?'HYPOTHETICAL PLANET':"ARTIST'S IMPRESSION"):'REMOTE   /   SIMULATED FEED';
  c.fillText(label,86,47);
  c.fillRect(36,22,21,24);
 });
 const video=pane(videoLabel,2.3,.215,0,4.14,-.76);
 video.visible=remote;
 finish();
 const stand={probe:[0,2.45],scan:[-3,3],shield:[3,3],airlock:[0,6.5],repair:[0,12]};
 addSpot('probe',remote?'Spectral survey':gas.includes(id)?'Probe uplink':'Observation deck',0,1.35,.94,4.8);
 addSpot('scan','Spectrometer',-3,1.52,1.49,2.65);
 addSpot('shield','Radiation shield',3,1.52,1.49,2.65);
 addSpot('airlock','EVA airlock',0,1.51,8,2.79);
 addSpot('repair','Service array',0,1.69,13.6,2.6);
 block(-6,-2,6,-.63);block(-1.05,.05,1.05,1.29);
 for(const sign of [-1,1]){
  const wall=(l,a,r,b)=>block(sign<0?-r:l,a,sign<0?-l:r,b);
  wall(4.52,-1,7,8.55);wall(1.91,.52,4.075,2.224);
  wall(.941,7.4,5.4,8.39);wall(1.59,8,5.85,16);
 }
 block(-1.02,7.77,1.02,8.23,()=>door<.88);
 block(-2,14.94,2,16);block(-.831,13.55,.831,14.8);
 const inside=(x,z)=>z<=8.19;
 function interact(key,on){
  activity[key]=!!on;
  if(key==='repair')warning.color.copy(on?mint.color:red.color);
  if(key==='shield')visor.color.copy(on?mint.color:amber.color);
 }
 function setProbe(v){
  progress=Math.max(0,Math.min(1,Number(v)||0));
  skyUniforms.p.value=progress;
  video.visible=remote||progress>0;
 }
 function update(timeSec,dt){
  clock=timeSec;
  skyUniforms.t.value=clock;
  const step=dt*1.72;
  door=Math.max(0,Math.min(1,door+(activity.airlock?step:-step)));
  const ease=door*door*(3-2*door);
  doors[0].position.x=-.49-1.05*ease;
  doors[1].position.x=.49+1.05*ease;
  beacon.material.opacity=activity.repair?0:.12+.57*Math.max(0,Math.cos(clock*5.3));
  cabin.color.setHex(activity.shield?0x81ffda:0xade4fd);
  cabin.intensity=1.48+.1*progress;
  if(id==='jupiter'&&progress>.29){
   const phase=(clock+1.2)%5.8-1.65;
   const flash=Math.exp(-Math.abs(phase)*7)+.42*Math.exp(-Math.abs(phase-.21)*10);
   cabin.intensity+=Math.min(1,(progress-.29)/.43)*.65*flash;
  }
  for(const draw of displays)draw(clock);
 }
 update(0,0);
 return {panorama,update,setProbe,inside,interact,stand,dispose(){lens?.dispose()}};
}
