// Shared by the flight viewer and the ephemeris-driven observatory.
// All distances in a portrait are expressed in equatorial radii.
function createPlanets(invalidate){
 const globe=new THREE.SphereGeometry(1,128,80);
 const loader=new THREE.TextureLoader(),maps=new Map(),time={value:0},gain={value:1};
 function texture(name){
  if(!maps.has(name)){
   const map=loader.load('./maps/'+name+'.jpg',()=>invalidate(),undefined,()=>invalidate());
   map.wrapS=THREE.RepeatWrapping;
   map.anisotropy=4;
   maps.set(name,map);
  }
  return {value:maps.get(name)};
 }
 // Orientation around the line of sight, pole tilt, starting longitude,
 // visual rotation rate in turns / second and polar to equatorial radius.
 const poses={
  planetx:[-.36,.17,.25,.0015,1],
  sun:[-.12,0,.1,.0007,1],
  earth:[-.21,.13,.332,.0015,.997],
  moon:[-.06,.03,.249,.0004,1],
  mercury:[.03,0,.05,.0005,1],
  venus:[-.03,.1,.03,-.001,1],
  mars:[-.24,.09,.28,.0011,.995],
  jupiter:[-.12,.04,.118,.002,.935],
  saturn:[-.26,.24,.23,.002,.903],
  uranus:[1.28,.15,.1,-.001,.977],
  neptune:[-.3,.08,.13,.001,.983]
 };
 const vertex=`
  varying vec3 N,V,P,L;
  varying vec2 tex;
  uniform float polar;
  uniform vec3 lightDir;
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    N=normalMatrix*normal;
    V=-mv.xyz;
    P=position*vec3(1.,polar,1.);
    tex=uv;
    // Camera-space key light expressed in the ring frame.
    L=vec3(dot(normalize(modelViewMatrix[0].xyz),lightDir),
           dot(normalize(modelViewMatrix[1].xyz),lightDir),
           dot(normalize(modelViewMatrix[2].xyz),lightDir));
    gl_Position=projectionMatrix*mv;
  }`;
 const common=`
  varying vec3 N,V,P,L;
  varying vec2 tex;
  uniform float gain,time;
  uniform vec3 lightDir;
 `;
 const bands=`
  float band(float r,float a,float b,float blur){
   return smoothstep(a-blur,a+blur,r)*(1.-smoothstep(b-blur,b+blur,r));
  }
  // C, B and A rings, the Cassini Division and the Encke gap.
  float density(float r,float blur){
   float c=band(r,1.236,1.526,blur)*(.24+.11*cos(94.*r));
   float b=band(r,1.526,1.951,blur)*(.9+.09*cos(27.*r)+.06*sin(83.*r));
   float a=band(r,2.025,2.269,blur)*(.70+.08*cos(36.*r));
   return clamp(c+b+a-.50*band(r,2.206,2.216,blur)+.20*band(r,2.322,2.329,blur),0.,1.);
  }`;
 const ringFragment=common+bands+`
  void main(){
   float r=length(P.xz);
   float alpha=density(r,.004);
   vec3 sun=normalize(L);
   vec3 ray=P+max(0.,-dot(P,sun))*sun;
   float visibility=smoothstep(.96,1.02,length(ray*vec3(1.,1.105,1.)));
   float grain=sin(r*113.)*.043+sin(r*368.)*.038+sin(r*850.)*.026;
   float intensity=.70+.29*alpha+grain+.06*sin(r*41.);
   vec3 tint=mix(vec3(.75,.68,.56),vec3(.99,.95,.88),.5+.5*sin(r*15.));
   gl_FragColor=vec4(gain*tint*intensity*mix(.11,1.,visibility),alpha);
  }`;
 const surface=common+bands+`
  uniform sampler2D surfaceMap,clouds,night;
  uniform float offset,speed;
  void main(){
   vec3 n=normalize(N),v=normalize(V),sun=normalize(lightDir);
   float mu=max(0.,dot(n,v)),d=dot(n,sun);
   float angle=pow(1.-mu,2.);
   vec2 st=tex+vec2(offset-time*speed,0.);
   vec3 albedo=texture2D(surfaceMap,st).rgb;
   float day=smoothstep(-.07,.06,d);
   float illumination=.037+1.12*pow(max(0.,d),.48);
   vec3 color;
   #ifdef SUN
    float granules=dot(albedo,vec3(.3,.6,.1));
    float heat=clamp((granules-.70)*3.3,.0,1.);
    color=mix(vec3(.76,.17,.025),vec3(1.18,.91,.6),heat)*(.69+.42*sqrt(mu));
   #elif defined(EARTH)
    float ocean=smoothstep(.015,.085,albedo.b-albedo.r)*smoothstep(.015,.08,albedo.b-albedo.g);
    vec2 drift=st-vec2(time*.00013,0.);
    float shade=texture2D(clouds,drift+vec2(-.0013,.0011)).r;
    float cloud=texture2D(clouds,drift).r;
    vec3 daylight=albedo*vec3(1.16,1.14,1.13)+vec3(.015,.06,.12)*ocean;
    daylight*=1.-.38*shade;
    float specular=max(0.,dot(n,normalize(sun+v)));
    daylight+=vec3(.92,.95,1.)*ocean*(.64*pow(specular,100.)+.23*pow(specular,22.));
    daylight=mix(daylight,vec3(1.03,1.04,1.05),min(1.,cloud*1.2));
    float diffuse=1.12*pow(max(0.,d),.42);
    vec3 dusk=mix(vec3(1.,.61,.36),vec3(1.),smoothstep(.0,.23,d));
    color=daylight*(dusk*diffuse+.031);
    vec3 nocturnal=texture2D(night,st).rgb;
    float lamps=max(0.,nocturnal.r-.096);
    color+=(1.-smoothstep(-.29,.035,d))*(1.-.63*cloud)*
      (nocturnal*vec3(.1,.14,.32)+vec3(1.8,1.22,.60)*pow(lamps,.85));
    color+=vec3(.08,.32,.8)*smoothstep(-.26,.25,d)*(.084+.77*angle);
    color+=vec3(.48,.73,1.)*pow(1.-mu,9.)*smoothstep(-.22,.47,d);
   #else
    #ifdef MOON
     albedo*=1.28;
    #elif defined(MERCURY)
     albedo*=vec3(1.24,1.19,1.13);
    #elif defined(MARS)
     albedo*=vec3(1.18,.97,.86);
    #elif defined(JUPITER)
     albedo=mix(vec3(dot(albedo,vec3(.32,.53,.15))),albedo,1.56);
     albedo=(albedo-.75)*1.42+.66;
    #elif defined(SATURN)
     // Cast a ray toward the Sun and intersect Saturn's equatorial plane.
     float t=-P.y/(abs(L.y)<.001?.001:L.y);
     float shadow=density(length(P.xz+t*L.xz),.012)*step(0.,t);
     illumination*=1.-.68*shadow;
     albedo=(albedo-.78)*1.5+.78;
    #elif defined(URANUS)
     float y=P.y;
     albedo+=.016*sin(43.*y)+smoothstep(.2,.8,y)*.075;
    #elif defined(VENUS)
     float y=tex.y+.04*sin(12.5664*st.x+11.*tex.y);
     albedo*=vec3(1.,1.015,1.11)*(1.+.028*sin(y*31.));
    #elif defined(NEPTUNE)
     albedo*=vec3(.97,1.24,1.47);
    #endif
    color=albedo*illumination;
    #if !defined(MOON) && !defined(MERCURY)
     color+=vec3(.33,.42,.55)*angle*day*.34;
    #endif
   #endif
   #ifdef SUN
    gl_FragColor=vec4(max(.96,gain)*color,1.);
   #else
    gl_FragColor=vec4(gain*color,1.);
   #endif
  }`;
 const halo=common+`
  uniform float radius;
  uniform vec3 hue;
  void main(){
   vec3 n=normalize(N);
   // The ray's closest approach to the centre, in equatorial radii.
   float v=dot(n,normalize(V));
   float h=max(0.,radius*sqrt(max(0.,1.-v*v))-1.);
   #ifdef SUN
    float strength=(.43*exp(-h*13.)+.18*exp(-h*3.8))*(1.-smoothstep(.4,1.,h));
   #else
    float lit=smoothstep(-.28,.48,dot(n,normalize(lightDir)));
    float strength=(.51*exp(-h*160.)+.19*exp(-h*48.))*lit;
   #endif
   gl_FragColor=vec4(hue*max(.85,gain),strength);
  }`;
 function make(key,{orbital=false,lightDir=new THREE.Vector3(-.84,.39,.50)}={}){
  const [roll,tilt,offset,speed,polar]=poses[key];
  const root=new THREE.Group(),axis=new THREE.Group();
  if(!orbital)axis.rotation.set(tilt,0,roll,'ZXY');
  root.add(axis);
  // The observatory supplies the polar axis, rotation angle and actual solar
  // direction. The flight viewer uses its own steady portrait light.
  const uniforms={time,gain,lightDir:{value:lightDir},offset:{value:offset},speed:{value:orbital?0:speed},polar:{value:polar}};
  const defines={[key.toUpperCase()]:1};
  function mesh(geometry,fragmentShader,data,options={}){
   const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms:{...uniforms,...data},defines,...options});
   const object=new THREE.Mesh(geometry,material);
   axis.add(object);
   return object;
  }
  const mapsForGlobe={surfaceMap:key==='planetx'?{value:planetXMap()}:texture(key)};
  if(key==='earth'){
   mapsForGlobe.clouds=texture('clouds');
   mapsForGlobe.night=texture('night');
  }
  const body=mesh(globe,surface,mapsForGlobe);
  body.name='surface';
  body.scale.y=polar;
  if(key==='sun'||key==='earth'){
   const radius=key==='sun'?2:1.092;
   const hue=key==='sun'?new THREE.Color(1,.50,.14):new THREE.Color(.19,.49,1.);
   const glow=mesh(globe,halo,{radius:{value:radius},hue:{value:hue}},
     {side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
   glow.scale.set(radius,radius*polar,radius);
   glow.raycast=()=>{};
  }
  if(key==='saturn'){
   const rings=new THREE.RingGeometry(1.225,2.336,256).rotateX(-Math.PI/2);
   mesh(rings,ringFragment,{}, {side:THREE.DoubleSide,transparent:true,depthWrite:false});
  }
  return root;
 }
 function update(timeSeconds,exposure=1){
  time.value=timeSeconds;
  gain.value=exposure;
 }
 return {make,update};
}
