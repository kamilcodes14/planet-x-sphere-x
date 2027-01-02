// Local field equipment, rover tracks and illustrative remote-sensing scenes.
// The instrument deployments and sub-ice morphology are mission concepts.
function makeActivities(env){
 const {scene,id,camera,low,height}=env,T=THREE,V=T.Vector3,pi=Math.PI,tau=2*pi;
 let seed=712249;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const up=new V(0,1,0),paint=new T.MeshStandardMaterial({metalness:.28,roughness:.56});
 const white=0xe4e2d7,steel=0x99a8b0,graphite=0x27333f,orange=0xee7924,black=0x141e28;
 const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(1,1,1,low?10:18)];
 function at(x,z){
  const g=new T.Group();g.position.set(x,height(x,z),z);scene.add(g);return g;
 }
 function parts(group){
  const batches=[[],[]];
  function part(kind,x,y,z,w,h,d,color,q=new T.Quaternion()){
   batches[kind].push([new T.Matrix4().compose(new V(x,y,z),q,new V(w,h,d)),new T.Color(color).convertSRGBToLinear()]);
  }
  function box(...a){part(0,...a)}
  function cyl(x,y,z,r,h,c){part(1,x,y,z,r,h,r,c)}
  function rod(x,y,z,X,Y,Z,r,c){
   const v=new V(X-x,Y-y,Z-z),h=v.length();
   part(1,(x+X)/2,(y+Y)/2,(z+Z)/2,r,h,r,c,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function mount(r,y){
   for(let i=0;i<3;i++){
    const x=Math.sin(i*tau/3)*r,z=-Math.cos(i*tau/3)*r;
    const h=height(x+group.position.x,z+group.position.z)-group.position.y;
    cyl(x,h+.035,z,.134,.078,graphite);cyl(x,h+.095,z,.081,.045,orange);
    rod(x,h+.1,z,0,y,0,.038,steel);rod(x*.76,(h+.1)*.76+y*.24,z*.76,0,y,0,.056,white);
    rod(x*.74,(h+.1)*.74+y*.26,z*.74,0,y*.5,0,.018,graphite);
   }
   cyl(0,y*.738,0,.051,y*.515,steel);cyl(0,y,0,.24,.14,graphite);cyl(0,y+.08,0,.24,.04,orange);
  }
  function finish(){
   batches.forEach((list,k)=>{
    if(!list.length)return;
    const m=new T.InstancedMesh(shapes[k],paint,list.length);
    list.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)});
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m);
   });
  }
  return {box,cyl,rod,mount,finish};
 }
 function indicator(group,x,y,z){
  const bulb=new T.Mesh(new T.SphereGeometry(.05,10,6),new T.MeshBasicMaterial({color:0xff6e14}));
  bulb.position.set(x,y,z);group.add(bulb);return bulb;
 }
 const sample=at(-31,-32),station=at(34,-21),carriage=new T.Group(),mast=new T.Group();
 sample.add(carriage);station.add(mast);
 const marker=indicator(sample,-1,2.05,0),beacon=indicator(mast,0,2.55,0);
 {
  const {box,cyl,mount,finish}=parts(sample);
  mount(.87,.72);
  // Twin feed rails and striped survey staff.
  for(const x of [-.16,.16])cyl(x,1.25,-.08,.026,1.31,steel);
  box(0,1.89,-.08,.45,.09,.14,graphite);
  box(0,1.34,-.205,.23,.98,.09,orange);
  for(let i=0;i<17;i++)box(0,.9+i*.053,-.149,.118,.018,.025,black);
  cyl(0,.39,0,.105,.13,steel);cyl(0,.07,0,.16,.11,graphite);
  cyl(-1,.985,0,.022,2.06,steel);
  for(let i=0;i<10;i++)cyl(-1,.55+i*.15,0,.029,.15,i%2?orange:white);
  box(-.83,1.76,0,.36,.205,.028,orange);box(-.81,1.76,.015,.23,.04,.005,black);
  box(.92,.194,-.1,.55,.385,.47,graphite);box(.92,.41,-.1,.57,.069,.48,orange);
  for(let i=0;i<4;i++)box(.92,.145+i*.055,.139,.4,.017,.015,steel);
  finish();
  const a=parts(carriage);
  a.cyl(0,.83,0,.061,1.09,steel);a.cyl(0,1.21,0,.112,.16,black);
  a.box(0,1.5,0,.421,.405,.39,white);a.cyl(0,1.73,0,.145,.083,graphite);
  a.box(0,1.43,.201,.425,.055,.023,orange);
  for(let i=0;i<6;i++)a.box(-.123+i*.049,1.585,.201,.024,.077,.015,graphite);
  a.finish();
 }
 {
  const {box,cyl,rod,mount,finish}=parts(station);
  mount(1.03,.96);
  cyl(0,1.28,0,.14,.48,white);
  box(0,1.29,.12,.44,.33,.18,graphite);box(0,1.3,.222,.345,.212,.035,orange);
  for(let i=0;i<5;i++)box(0,1.24+i*.034,.243,.26,.012,.012,black);
  cyl(0,1.547,0,.155,.067,orange);
  // Insulated sensor package in contact with the ground.
  cyl(-1.35,.111,.33,.241,.235,graphite);cyl(-1.35,.245,.33,.269,.07,white);
  cyl(-1.35,.294,.33,.16,.039,orange);box(-.945,.028,.33,.728,.035,.042,black);
  rod(-.585,.028,.33,-.85,.118,.49,.02,black);rod(-.85,.118,.49,-.18,1.03,.11,.02,black);
  finish();
  const a=parts(mast);
  a.cyl(0,1.99,0,.049,1.09,steel);
  a.box(0,2.08,0,1.02,.069,.078,white);
  a.cyl(.42,2.235,0,.081,.28,graphite);
  for(let i=0;i<5;i++)a.cyl(.42,2.156+i*.041,0,.13,.022,white);
  a.cyl(-.42,2.155,0,.134,.075,orange);
  for(let i=0;i<4;i++){
   const x=-.42+.104*Math.sin(i*pi/2),z=.104*Math.cos(i*pi/2);
   a.cyl(x,2.282,z,.014,.198,steel);a.cyl(x,2.394,z,.026,.055,black);
  }
  a.cyl(0,2.493,0,.068,.065,graphite);a.finish();
 }
 // Short ribbed impressions share one circular buffer. Fit each sole to
 // the local terrain tangent so tracks remain legible over shallow slopes.
 const tread=new T.BufferGeometry(),verts=[];
 for(let j=0;j<8;j++){
  const z=j/8-.5,w=j===0?.34:j===7?.4:.5;
  for(const sign of [-1,1]){
   const a=sign*.028,b=sign*w;
   verts.push(a,0,z,b,0,z+.035,b,0,z+.106,a,0,z,b,0,z+.106,a,0,z+.071);
  }
 }
 tread.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 const capacity=low?420:1152;
 const tracks=new T.InstancedMesh(tread,new T.MeshBasicMaterial({color:0x101921,side:T.DoubleSide,transparent:true,opacity:.39,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),capacity);
 tracks.count=0;tracks.frustumCulled=false;scene.add(tracks);
 const wet=(x,z)=>id==='titan'&&height(x,z)<-.18;
 let cursor=0,foot=1;
 function mark(x,z,yaw,driving){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  function stamp(dx){
   const X=x+c*dx,Z=z-s*dx;
   if(wet(X,Z))return;
   const slope=(u,v)=>(height(X+.2*u,Z+.2*v)-height(X-.2*u,Z-.2*v))/.4;
   const across=new V(c,slope(c,-s),-s).multiplyScalar(driving?.403:.138);
   const back=new V(s,slope(s,c),c).multiplyScalar(driving?.63:.32);
   const mat=new T.Matrix4().makeBasis(across,up,back).setPosition(X,height(X,Z)+.016,Z);
   tracks.setMatrixAt(cursor,mat);cursor=(cursor+1)%capacity;
   tracks.count=Math.min(capacity,tracks.count+1);tracks.instanceMatrix.needsUpdate=true;
  }
  if(driving){stamp(-1.17);stamp(1.17)}else{foot*=-1;stamp(.119*foot)}
 }
 const clock={value:0};
 // The remote camera can pan while the simulated track and its pressure
 // or altitude channels keep running. Release the pointer to hold the view.
 let activeFeed=false,pan=0,tilt=0,drag=null;
 function resetFeed(){
  activeFeed=false;pan=tilt=0;drag=null;
 }
 if(id==='titan'||id==='europa'){
  const stage=env.renderer.domElement;
  stage.addEventListener('pointerdown',e=>{
   if(activeFeed)drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  stage.addEventListener('pointermove',e=>{
   if(!activeFeed||!drag||drag.id!==e.pointerId)return;
   pan=T.MathUtils.clamp(pan-(e.clientX-drag.x)*.0047,-1.55,1.55);
   tilt=T.MathUtils.clamp(tilt-(e.clientY-drag.y)*.0047,-.62,.62);
   drag.x=e.clientX;drag.y=e.clientY;
  });
  stage.addEventListener('lostpointercapture',()=>{drag=null});
 }
 const scout=new T.Group(),rotors=[];
 if(id==='titan'){
  // Sketch smooth, weakly reflecting hydrocarbons at a common local level.
  const sea=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.ShaderMaterial({
   uniforms:{time:clock},vertexShader:[
    'varying vec3 world;',
    'void main(){world=(modelMatrix*vec4(position,1.)).xyz;',
    'gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}'
   ].join('\n'),fragmentShader:[
    'uniform float time;varying vec3 world;',
    'void main(){vec3 v=cameraPosition-world;float d=length(v);v=normalize(v);',
    'vec2 p=world.xz;float ripple=sin(dot(p,vec2(2.3,3.1))+time*.48)+.52*sin(dot(p,vec2(-1.7,5.6))+time*.71);',
    'vec3 n=normalize(vec3(.004*ripple,1.,.008*ripple));',
    'float f=.024+.976*pow(1.-clamp(dot(v,n),0.,1.),5.);',
    'vec3 haze=vec3(.645,.35,.115);vec3 water=mix(vec3(.026,.019,.007),haze,f);',
    'water+=vec3(.84,.53,.23)*pow(max(dot(reflect(-v,n),normalize(vec3(-.7,.45,.6))),0.),380.);',
    'gl_FragColor=vec4(mix(water,haze,smoothstep(100.,740.,d)),1.);',
    '#include <encodings_fragment>',
    '}'
   ].join('\n')
  }));
  sea.rotation.x=-pi/2;sea.position.y=-.18;scene.add(sea);
  // Illustrative four-rotor aerial mapper. Its centre follows the
  // straight 53 by 80 m ground track used by the flight instruments.
  scene.add(scout);scout.visible=false;
  const a=parts(scout);
  a.box(0,0,0,.67,.40,1.33,white);
  a.box(0,-.097,.09,.693,.124,1.38,orange);
  a.box(0,.178,.04,.583,.091,1.27,steel);
  a.box(0,-.222,0,.54,.10,1.09,graphite);
  a.cyl(0,.268,-.26,.148,.107,black);
  a.cyl(0,.338,-.26,.12,.036,white);
  a.cyl(0,-.321,-.41,.134,.196,white);
  a.cyl(0,-.43,-.41,.106,.034,black);
  a.box(0,.234,.31,.376,.029,.411,graphite);
  for(let k=0;k<9;k++)a.box(0,.252,.13+k*.043,.351,.016,.019,steel);
  for(let k=0;k<9;k++)a.box(-.237+k*.059,.063,.678,.029,.128,.039,black);
  const wing=new T.BoxGeometry(1.32,.017,.052),spoke=new T.MeshBasicMaterial({color:0x242d35,transparent:true,opacity:.46,depthWrite:false});
  const disc=new T.RingGeometry(.069,.669,32),blur=new T.MeshBasicMaterial({color:0x1f2731,transparent:true,opacity:.135,side:T.DoubleSide,depthWrite:false});
  for(const sign of [-1,1]){
   a.rod(sign*.44,-.51,-.66,sign*.44,-.51,.67,.039,black);
   a.rod(sign*.44,-.51,-.66,sign*.44,-.45,-.788,.038,steel);
   for(const side of [-1,1]){
    const x=1.14*sign,z=.873*side;
    a.rod(sign*.288,-.11,.33*side,sign*.44,-.51,.346*side,.031,steel);
    a.rod(sign*.282,.038,.44*side,x,.158,z,.073,graphite);
    a.rod(sign*.311,.01,.116*side,x,.131,z,.033,steel);
    a.rod(sign*.752,.108,.662*side,sign*.901,.129,.737*side,.077,orange);
    a.cyl(x,.155,z,.131,.168,white);
    a.cyl(x,.248,z,.113,.062,orange);a.cyl(x,.313,z,.068,.068,black);
    const rotor=new T.Mesh(wing,spoke);
    rotor.position.set(x,.299,z);rotor.userData.sign=side*sign;rotors.push(rotor);scout.add(rotor);
    const trail=new T.Mesh(disc,blur);trail.rotation.x=-pi/2;trail.position.copy(rotor.position);scout.add(trail);
    const tip=indicator(scout,x,.125,z+.117*side);
    tip.material.color.setHex(sign>0?0x61ffde:0xff3613);
   }
  }
  a.finish();
 }
 function fly(p,reset=false){
  if(id!=='titan')return;
  scout.visible=!reset;
  if(reset){resetFeed();return}
  activeFeed=true;
  const q=T.MathUtils.clamp(p,0,1),heading=Math.atan2(53,80);
  scout.position.set(-33-53*q,20+175*q,25-80*q);
  scout.rotation.set(-.066+.033*Math.sin(13*q),heading+.046*Math.sin(q*10),.04*Math.cos(q*14),'YXZ');
  for(const r of rotors)r.rotation.y=r.userData.sign*q*2*pi*94;
  // The camera is offset from the vehicle, so report the vehicle's altitude,
  // never the chase camera's. Roll the horizon only slightly in gusts.
  const back=heading+pan-.325*Math.cos(q*5.6),elevation=T.MathUtils.clamp(.285+.47*Math.sin(q*2.38)+tilt,.034,1.25);
  const distance=camera.aspect<.86?9:6.55;
  camera.position.set(Math.sin(back)*Math.cos(elevation),Math.sin(elevation),Math.cos(back)*Math.cos(elevation)).multiplyScalar(distance).add(scout.position);
  camera.lookAt(scout.position);camera.rotateX(.105);camera.rotateZ(.019*Math.sin(q*18));
 }
 if(id==='enceladus'){
  // The visible component is slow icy ejecta. Faster, escaping water vapour
  // is invisible. Clusters share a fracture and move ballistically.
  const data=[],motion=[];
  for(let i=0;i<(low?3400:9400);i++){
   const s=[-8,-3,0,1,6][i%5]+(rand()-.5)*1.1,x=-48+s,z=-52-s*.55;
   data.push(x,height(x,z),z);
   motion.push(rand(),(rand()-.56)*.75,3.4+rand()**2*3.7,(rand()-.5)*.62);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  g.setAttribute('motion',new T.Float32BufferAttribute(motion,4));
  const jets=new T.Points(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
   vertexShader:[
    'attribute vec4 motion;uniform float time;varying float opacity;',
    'void main(){float duration=2.*motion.z/.113;float u=fract(time/duration+motion.x);float age=u*duration;',
    'vec3 p=position+motion.yzw*age;p.y-=.0565*age*age;',
    'vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;',
    'gl_PointSize=clamp((540.+age*16.)/max(1.,-mv.z),1.,90.);',
    'opacity=.102*exp(-.06*age)*(1.-smoothstep(.09,.93,u))*smoothstep(0.,2.,-mv.z);}'
   ].join('\n'),fragmentShader:[
    'varying float opacity;void main(){float r=length(gl_PointCoord-.5);',
    'gl_FragColor=vec4(.63,.81,1.,opacity*(1.-smoothstep(0.,.5,r)));}'
   ].join('\n')
  }));
  jets.frustumCulled=false;scene.add(jets);
 }
 const ocean=id==='europa'?new T.Scene():null;
 const probe=new T.Group();
 if(ocean){
  // Only the probe lamps illuminate this speculative fissure. Depth is
  // relative to the ice-water interface; the ocean floor is far below.
  ocean.background=new T.Color(0x00050a);
  ocean.fog=new T.FogExp2(0x00050a,.062);
  ocean.add(probe);
  const flute=(u,v)=>Math.sin(3*u+v*.31)+.54*Math.sin(u*7-v*.77)+.26*Math.sin(24*u+v*1.52);
  const seg=low?92:150,rows=low?334:494;
  // Local scallops and projecting ledges are fictional ice structures
  // near a channel under the shell. Keep the central survey line clear.
  const ledges=Array.from({length:14},(_,i)=>({
   y:-4-9.8*i,angle:-pi/2+(i%2?-.78:.75)+.38*(rand()-.5),width:.38+rand()*.64
  }));
  const shell=new T.PlaneGeometry(1,1,seg,rows),pos=shell.attributes.position,colors=[];
  let firstGrain;
  for(let i=0;i<pos.count;i++){
   const column=i%(seg+1),angle=column*tau/seg,y=4-Math.floor(i/(seg+1))*165/rows;
   const fold=flute(angle,y),grain=column===seg?firstGrain:rand()-.5;
   if(!column)firstGrain=grain;
   const edge=ledges[Math.min(ledges.length-1,Math.max(0,Math.round((-y-4)/9.8)))];
   const seam=y-edge.y+.54*Math.sin(angle*4)+.27*fold;
   const shelf=Math.exp(-((seam*.72)**2)-3.2*(1-Math.cos(angle-edge.angle))/edge.width);
   const r=Math.max(3.65,8.8+1.76*fold+1.27*Math.sin(2*angle-y*.065)+grain*.42-4.8*shelf);
   const band=Math.sin(y*2.43+fold*.44+Math.sin(angle*4));
   const c=.52+.16*fold+.17*band+.16*grain;
   pos.setXYZ(i,r*Math.cos(angle),y+.17*fold,1.21*r*Math.sin(angle));
   colors.push(.28*c+shelf*.30,.74*c+shelf*.39,c+shelf*.34);
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shell.computeVertexNormals();
  // Frost and refrozen layers on the walls, varying at a finer scale than
  // the silhouette. Height variations modulate the lamps' grazing highlights.
  const frost=new Uint8Array(256*256*4);
  for(let i=0;i<65536;i++){
   const x=i%256,y=i>>8;
   const striation=Math.cos(tau*y/32+.8*Math.sin(tau*x/128)+.17*Math.sin(tau*x/32));
   const h=155+33*striation+57*Math.pow(Math.max(0,striation),15)+30*(rand()-.5);
   frost.set([h,h,h,255],i*4);
  }
  const layers=new T.DataTexture(frost,256,256,T.RGBAFormat);
  layers.wrapS=layers.wrapT=T.RepeatWrapping;
  layers.repeat.set(5,14);layers.magFilter=T.LinearFilter;layers.minFilter=T.LinearMipmapLinearFilter;
  layers.generateMipmaps=true;layers.needsUpdate=true;
  const ice=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,map:layers,bumpMap:layers,bumpScale:.023,shininess:25,specular:0x24485a});
  // The probe projects two parallel reference beams. Compute both spots
  // directly on visible ice in camera metres to avoid floating decals.
  ice.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
    #include <fog_fragment>
    vec2 hit=vec2(abs(vViewPosition.x)-.10,vViewPosition.y);
    float beam=clamp(.0054*vViewPosition.z,.024,.068);
    float d=length(hit)/beam;
    float fade=1.-smoothstep(15.,32.,vViewPosition.z);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.023,.007),fade*(1.-smoothstep(.65,1.28,d)));
    gl_FragColor.r+=fade*.62*exp(-d*.62);
   `);
  };
  ocean.add(new T.Mesh(shell,ice));
  const key=new T.SpotLight(0xe3faff,2.65,32,.68,.75,1);
  key.position.set(.42,.18,-.84);key.target.position.set(.12,.48,-8);
  // The second oblique light rakes across ridges and trapped inclusions.
  const sweep=new T.SpotLight(0x89cef7,2.1,24,.46,.87,1);
  sweep.position.set(-.47,.2,-.73);sweep.target.position.set(-3.9,-.23,-8);
  probe.add(sweep,sweep.target);
  const fill=new T.PointLight(0x6ad4ff,.58,15,1);
  fill.position.set(-.62,-.02,-.08);probe.add(key,key.target,fill);
  const a=parts(probe);
  for(const s of [-1,1]){
   // Pressure housing, tether and bumper guards in the near field.
   a.rod(.3*s,-.28,-.21,.49*s,-.51,-1.14,.058,orange);
   a.rod(.49*s,-.51,-1.14,.49*s,-.51,-1.38,.068,graphite);
   a.rod(.49*s,-.51,-1.38,.49*s,-.51,-1.41,.069,white);
   a.rod(.3*s,-.32,-.21,.34*s,-.6,-1.64,.019,steel);
   a.rod(.34*s,-.6,-1.64,.49*s,-.51,-1.34,.018,steel);
   a.rod(.41*s,-.365,-.72,.444*s,-.413,-.81,.062,black);
  }
  a.box(0,-.584,-.79,.833,.127,.117,graphite);
  for(const s of [-1,1]){
   a.rod(.1*s,-.578,-.86,.1*s,-.578,-1.021,.042,steel);
   a.rod(.1*s,-.578,-1.022,.1*s,-.578,-1.045,.044,orange);
  }
  a.finish();
  const snow=[];
  for(let i=0;i<(low?1300:3500);i++)snow.push((rand()-.5)*14,-150*rand(),(rand()-.5)*17);
  const dust=new T.BufferGeometry();
  dust.setAttribute('position',new T.Float32BufferAttribute(snow,3));
  ocean.add(new T.Points(dust,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{time:clock},blending:T.AdditiveBlending,
   vertexShader:`
    uniform float time;
    varying float intensity;
    void main(){
     vec3 pos=position;
     pos.x+=.14*sin(pos.z*2.7+time*.51);
     pos.y+=.095*cos(pos.x*1.3+time*.43);
     vec4 v=modelViewMatrix*vec4(pos,1.);
     float z=max(.1,-v.z);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(17./z,1.,8.);
     float beam=1.-smoothstep(.11,.97,length(v.xy)/z);
     intensity=(.14+.55*beam)*smoothstep(.2,.9,z)*exp(-.145*z);
    }`,
   fragmentShader:`
    varying float intensity;
    void main(){gl_FragColor=vec4(.7,.86,1.,intensity*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`
  })));
 }
 function dive(p){
  if(!ocean)return;
  if(p<=0){resetFeed();return}
  activeFeed=true;
  const q=Math.min(p,1),y=-120*q;
  camera.position.set(.94*Math.sin(q*11),y,.93*Math.sin(q*9));
  camera.lookAt(3.67*Math.cos(q*18),y-4.7-2.9*Math.cos(q*13),-10);
  camera.rotateY(pan);camera.rotateX(tilt);
  camera.rotateZ(.046*Math.cos(q*19));
  probe.position.copy(camera.position);
  probe.quaternion.copy(camera.quaternion);
 }
 let deployed=false,drilling=false;
 function deploy(on){
  deployed=!!on;
  beacon.material.color.setHex(deployed?0x30ffbb:0xfa6116);
 }
 function drill(on){
  drilling=!!on;marker.material.color.setHex(drilling?0x30ffbb:0xff6116);
 }
 function update(t,dt){
  clock.value=t;
  const k=1-Math.exp(-4*dt);
  mast.position.y+=((deployed?0:-.41)-mast.position.y)*k;
  carriage.position.y+=((drilling?-.281:0)-carriage.position.y)*k;
  beacon.visible=!deployed||t%1.4<1.08;
 }
 mast.position.y=-.41;
 return {update,mark,deploy,drill,dive,fly,ocean,wet};
}
