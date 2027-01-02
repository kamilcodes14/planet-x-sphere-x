// Optical background and rendezvous geometry, rendered separately from the
// metre-scale spacecraft. Local manoeuvres do not move the distant horizon.
function makeApproach({id,low,renderer},station){
 const T=THREE,sky=new T.Scene(),space=new T.Scene(),view=new T.PerspectiveCamera(59,1,.1,30000);
 const sun=new T.DirectionalLight(0xfff1db,2.3),rim=new T.DirectionalLight(0x8dcaff,1.42);
 sun.position.set(-4,6,-3);rim.position.set(5,1,4);
 space.add(sun,rim,new T.HemisphereLight(0xc0d4fa,0x918071,.77));
 const planets=createPlanets(()=>{});
 let globe;
 const pane=station.panorama?.clone();
 if(pane)sky.add(pane);
 else{
  const milky=new T.TextureLoader().load('./sky/sky2.jpg');
  sky.add(new T.Mesh(new T.SphereGeometry(17000,48,30),new T.MeshBasicMaterial({map:milky,color:0x181d25,side:T.BackSide,depthWrite:false})));
  if(['mars','moon','mercury'].includes(id))globe=planets.make(id);
  else{
   // Procedural ice provinces and methane haze. Neither the colours nor
   // these continent-like markings form a georeferenced map.
   const tint={europa:[.87,.78,.64],titan:[1,.64,.22],enceladus:[.81,.91,.98],pluto:[.79,.66,.57]}[id];
   globe=new T.Mesh(new T.SphereGeometry(1,96,64),new T.ShaderMaterial({
    defines:{[id.toUpperCase()]:1},uniforms:{tint:{value:new T.Vector3(...tint)}},
    vertexShader:'varying vec3 N,P,V; void main(){P=position;N=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);V=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader:`
     varying vec3 N,P,V;
     uniform vec3 tint;
     float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
     float noise(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
      return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
        mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z);
     }
     void main(){
      vec3 n=normalize(N),sun=normalize(vec3(-.7,.83,.58));
      float d=dot(n,sun),mu=max(0.,dot(n,normalize(V))),f=noise(P*6.);
      float band=noise(P*23.+f)*.46+.27*noise(P*57.)+.17*noise(P*121.)+.1*noise(P*320.);
      vec3 base=tint*(.66+.38*band+.2*f);
      float haze=.02;
      #ifdef TITAN
       float belts=.05*sin(19.*P.y+f*.38)+.012*sin(69.*P.y)+.035*band;
       base=tint*(.92+belts);haze=.8;
      #elif defined(PLUTO)
       base=mix(vec3(.33,.17,.11),base,smoothstep(.13,.6,f+.3*band));
      #else
       // Intersecting broad lineae, softened to avoid subpixel flicker.
       float split=abs(sin(21.*P.z+3.5*f+1.6*P.x+.17*band));
       float crossLine=abs(sin(29.*P.x+7.*P.y+3.*noise(P*4.2)));
       float lines=.83*(1.-smoothstep(.005,.09,split))+.38*(1.-smoothstep(.012,.12,crossLine));
       base=mix(base,vec3(.33,.19,.14),lines*.62);
       #ifdef ENCELADUS
        base=mix(base,tint,.62);
       #endif
      #endif
      vec3 c=base*(.018+1.04*pow(max(0.,d),.46));
      c=mix(c,vec3(.22,.47,.69),haze*pow(1.-mu,3.)*smoothstep(-.3,.6,d));
      gl_FragColor=vec4(c,1.);
     }`
   }));
  }
  sky.add(globe);
 }
 const dock=new T.Group();space.add(dock);
 if(pane){
  const material=(c,lit=false)=>lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.53,metalness:.36});
  const pale=material(0xc7cbd1),ink=material(0x303a47),gold=material(0xe29940),cells=material(0x224681),led=material(0x78d3f1,true);
  const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);dock.add(o);return o};
  function box(x,y,z,w,h,d,m){return add(new T.BoxGeometry(w,h,d),m,x,y,z)}
  const can=(x,y,z,r,len,m)=>{const o=add(new T.CylinderGeometry(r,r,len,32),m,x,y,z);o.rotation.x=Math.PI/2;return o};
  can(0,0,-7,4.4,9,pale);
  can(0,0,-2.4,3.75,.9,ink);can(0,0,-1,2.9,2,gold);can(0,0,0,2.51,.4,ink);
  can(0,0,.29,1.5,.2,pale);can(0,0,.44,1.28,.18,ink);
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   box(2.18*Math.sin(a),2.18*Math.cos(a),.23,.42,.13,.08,i%2?led:pale).rotation.z=-a;
  }
  box(0,0,-8,57,.82,.82,pale);box(0,0,-8,1.42,27,1.42,pale);
  for(const sign of [-1,1]){
   can(0,sign*10,-8,3.25,8,pale);can(0,sign*10,-3.9,2.88,.39,ink);
   for(let j=0;j<3;j++){
    const x=sign*(11+7*j);
    for(const side of [-1,1]){
     box(x,side*5.8,-8,6.5,10.1,.21,cells);
     for(let k=0;k<5;k++)box(x,side*(1+k*2.32),-7.86,6.55,.05,.04,pale);
    }
    box(x,0,-7.79,.09,22,.08,pale);
   }
   can(sign*6,0,-5,2.13,10,pale);can(sign*6,0,0,2.2,.38,gold);
   can(sign*6,0,.28,1.94,.31,ink);can(sign*6,0,.47,1.6,.1,led);
  }
 }
 function backdrop(t,aspect,push,arc,inside){
  view.aspect=aspect;view.fov=(aspect<.9?70:55)-push*22;view.updateProjectionMatrix();
  if(pane){
   view.rotation.set(-.018,arc+(inside?0:-.075),0);
   pane.material.uniforms.t.value=t;
  }else{
   view.rotation.set(.02,arc,0);
   globe.position.set((inside?0:-.29)*Math.min(1,aspect)*1000,-440-200*push,-1000);
   globe.scale.setScalar(782+200*push);globe.rotation.y=t*.001;
   planets.update(t*.08);
  }
  renderer.render(sky,view);renderer.autoClear=false;renderer.clearDepth();
 }
 // Only render both scales during the short transition. The vehicle
 // stays in a single metre-scale pass in front of both moving backgrounds.
 let surface,plane,screen;
 function nearField(layer,camera,weight){
  if(!surface){
   surface=new T.WebGLRenderTarget(1,1,{encoding:T.sRGBEncoding,depthBuffer:true});
   plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:surface.texture,depthTest:false,depthWrite:false,transparent:true
   }));
   screen=new T.OrthographicCamera(-1,1,1,-1,0,2);
   plane.position.z=-1;
  }
  const canvas=renderer.domElement,scale=Math.min(1,Math.sqrt((low?320000:1550000)/(canvas.width*canvas.height)));
  surface.setSize(Math.max(1,Math.round(canvas.width*scale)),Math.max(1,Math.round(canvas.height*scale)));
  renderer.setRenderTarget(surface);renderer.autoClear=true;
  renderer.render(layer,camera);
  renderer.setRenderTarget(null);renderer.autoClear=false;
  plane.material.opacity=weight;
  renderer.render(plane,screen);renderer.clearDepth();
 }
 return {space,dock,backdrop,nearField};
}
