// Kestrel. Local metres, +Z aft. One batch per material per moving assembly.
// The descent vehicle and robot are fictional designs for the field simulator.
function makeShip(env){
 const {scene,id,low}=env,T=THREE,V=T.Vector3,PI=Math.PI,H=PI/2,TAU=2*PI;
 const robot=id==='venus',up=new V(0,1,0),root=new T.Group();
 root.name=robot?'Kestrel • atmospheric instrument':'Kestrel 01';
 scene.add(root);
 let seed=901;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const group=(parent,x=0,y=0,z=0,a=0)=>{
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;parent.add(g);return g;
 };
 const ivory=0xe5e6df,ash=0xa1aeba,steel=0x64747e,ink=0x20282f,black=0x0d131b,
  silver=0xc1c8ca,fire=0xef6324,ochre=0xf5a83a,teal=0x9ff8ff;
 const col=hex=>new T.Color(hex).convertSRGBToLinear();
 const paint=new T.MeshStandardMaterial({roughness:.56,metalness:.24,vertexColors:true,emissive:0x010203});
 const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 function texture(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);
  const map=new T.CanvasTexture(el);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return map;
 }
 const foilMap=texture(256,256,c=>{
  c.fillStyle='#aa631e';c.fillRect(0,0,256,256);
  for(let i=0;i<1400;i++){
   const x=random()*272-8,y=random()*320-32;
   c.fillStyle='hsla('+(27+20*random())+',78%,'+(24+64*random())+'%,.7)';
   c.beginPath();c.moveTo(x,y);c.lineTo(x-5+random()*19,y+random()*50);
   c.lineTo(x+random()*22,y+random()*30);c.fill();
  }
 });
 const foil=new T.MeshStandardMaterial({map:foilMap,metalness:.31,roughness:.48,vertexColors:true,bumpMap:foilMap,bumpScale:.018});
 const portMap=texture(512,256,(c,w,h)=>{
  const a=c.createLinearGradient(0,0,0,h);
  [[0,'#071822'],[.36,'#102e3f'],[.62,'#24566d'],[.68,'#92d4d5'],[.72,'#317484'],[.79,'#122632'],[1,'#030e19']].forEach(([k,v])=>a.addColorStop(k,v));
  c.fillStyle=a;c.fillRect(0,0,w,h);
  for(let i=0;i<4;i++){
   c.fillStyle='rgba(190,255,255,.09)';const x=60+i*130;
   c.beginPath();c.moveTo(x,0);c.lineTo(x+40,0);c.lineTo(x-60,h);c.lineTo(x-90,h);c.fill();
  }
  c.strokeStyle='#020d16';c.lineWidth=16;c.strokeRect(0,0,w,h);
  c.strokeStyle='#44727e';c.lineWidth=2;c.strokeRect(10,10,w-20,h-20);
 });
 const glass=new T.MeshBasicMaterial({map:portMap,vertexColors:true});
 const panelMap=texture(768,512,(c,w,h)=>{
  c.fillStyle='#edeee9';c.fillRect(0,0,w,h);
  for(let i=0;i<4800;i++){
   c.fillStyle='rgba(20,35,48,'+random()*.037+')';
   c.fillRect(random()*w,random()*h,random()*2,random()*22);
  }
  c.strokeStyle='#8b9294';c.lineWidth=4;c.strokeRect(1,1,w-2,h-2);
  c.lineWidth=2;
  for(const x of [0,76,690,768]){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
  for(const y of [24,48,379,490]){
   for(let j=0;j<11;j++){c.fillStyle='#505958';c.fillRect(25+j*71.3,y,4,4)}
  }
  c.fillStyle='#ee5c21';c.fillRect(0,55,w,29);c.fillRect(0,90,w,5);
  c.fillStyle='#193042';c.font='900 73px sans-serif';c.fillText('KESTREL',110,243);
  c.fillStyle='#eff1ee';c.fillRect(510,172,148,86);
  c.fillStyle='#263743';c.fillRect(510,172,148,86);c.fillStyle='#fff';c.fillText('01',540,243);
  c.fillStyle='#5e6767';c.font='bold 20px monospace';c.fillText('P L A N E T   X   /   E X P E D I T I O N S',113,306);
  c.fillStyle='#37444c';for(let i=0;i<37;i++)c.fillRect(110+i*4,398,random()*3+1,32);
  c.fillStyle='#b13317';c.fillRect(584,401,74,18);
  c.fillStyle='#697070';c.fillRect(563,427,95,3);c.fillRect(563,437,95,3);
 });
 const panel=new T.MeshStandardMaterial({map:panelMap,vertexColors:true,roughness:.57,metalness:.14});
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,low?10:18,low?8:12);
 const rings=new Map();
 function ring(ratio,n){
  const k=ratio+'_'+n;
  if(!rings.has(k))rings.set(k,new T.CylinderGeometry(ratio,1,1,n,1));
  return rings.get(k);
 }
 // Bake rigid geometry into a single indexed mesh, including surface colours.
 function batch(parent){
  const maps=new Map();
  function lists(m){
   if(!maps.has(m))maps.set(m,{positions:[],uv:[],indices:[],colors:[],normals:[]});
   return maps.get(m);
  }
  const v=new V(),q=new T.Quaternion(),matrix=new T.Matrix4(),normal=new T.Matrix3();
  function solid(geo,x,y,z,w,h,d,c,rot=0,m=paint){
   const dst=lists(m),start=dst.positions.length/3,color=col(c);
   q.identity();
   if(rot?.isQuaternion)q.copy(rot);
   else if(Array.isArray(rot))q.setFromEuler(new T.Euler(...rot,'YXZ'));
   else if(rot)q.setFromAxisAngle(new V(1,0,0),rot);
   matrix.compose(new V(x,y,z),q,new V(w,h,d));normal.getNormalMatrix(matrix);
   const a=geo.attributes;
   for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(matrix);dst.positions.push(v.x,v.y,v.z);
    v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize();dst.normals.push(v.x,v.y,v.z);
    dst.uv.push(a.uv.getX(i),a.uv.getY(i));dst.colors.push(color.r,color.g,color.b);
   }
   for(const idx of geo.index.array)dst.indices.push(idx+start);
  }
  const box=(...args)=>solid(cube,...args);
  const globe=(x,y,z,r,h,c,m=paint)=>solid(orb,x,y,z,r,h,r,c,0,m);
  const cyl=(x,y,z,r,h,c,rot=0,m=paint,top=r,n=low?12:20)=>solid(ring(top/r,n),x,y,z,r,h,r,c,rot,m);
  function rod(x,y,z,X,Y,Z,r,c,m=paint){
   const a=new V(X-x,Y-y,Z-z),len=a.length();
   cyl((x+X)/2,(y+Y)/2,(z+Z)/2,r,len,c,new T.Quaternion().setFromUnitVectors(up,a.normalize()),m,r,8);
  }
  // Quad vertices are ordered counterclockwise from the outside.
  function skin(a,b,c,d,color,m=paint){
   const dst=lists(m),start=dst.positions.length/3,tint=col(color);
   const n=new V().subVectors(b,a).cross(new V().subVectors(d,a)).normalize();
   for(const pt of [a,b,c,d]){
    dst.positions.push(pt.x,pt.y,pt.z);dst.normals.push(n.x,n.y,n.z);dst.colors.push(tint.r,tint.g,tint.b);
   }
   dst.uv.push(0,0,1,0,1,1,0,1);
   dst.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish(){
   for(const [material,d] of maps){
    const g=new T.BufferGeometry();
    for(const [k,a] of [['position',d.positions],['normal',d.normals],['color',d.colors],['uv',d.uv]])g.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));
    g.setIndex(d.indices);
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial;parent.add(mesh);
   }
   maps.clear();
  }
  return {box,cyl,globe,rod,skin,finish};
 }
 const fixed=batch(root),{box,cyl,rod,globe,skin}=fixed;
 const joints=[],bells=[];
 const gate=group(root,0,1.96,2.19),ramp=batch(gate);
 const cabinDoor=group(root,0,1.96,1.81),door=batch(cabinDoor);
 if(!robot){
  // Octagonal hull with broad front and side facets, insulated service skirt,
  // and a forward wrap-around canopy. Each course includes a recessed seam.
  const course=(i,y,r)=>new V(...[[.54*r,y,r],[r,y,.54*r],[r,y,-.54*r],[.54*r,y,-r],[-.54*r,y,-r],[-r,y,-.54*r],[-r,y,.54*r],[-.54*r,y,r]][(i+8)%8]);
  function band(y,r,Y,R,c){
   for(let i=0;i<8;i++){
    const a=course(i-1,y,r),b=course(i,y,r),d=course(i-1,Y,R),e=course(i,Y,R);
    // Leave a true aperture through the aft facet for the boarding tunnel.
    if(i===0&&y===1.95){
     plate(0,y,r,Y,R,ink,paint,0,.234);
     plate(0,y,r,Y,R,ink,paint,.766,1);
    }else skin(a,b,e,d,c);
   }
  }
  function plate(i,y,r,Y,R,c,m=paint,f=.02,g=.98){
   const a=course(i-1,y,r),b=course(i,y,r),d=course(i-1,Y,R),e=course(i,Y,R);
   skin(a.clone().lerp(b,f),a.clone().lerp(b,g),d.clone().lerp(e,g),d.clone().lerp(e,f),c,m);
  }
  const profile=[
   [1.35,1.68,black],[1.66,2.08,ink],[1.88,2.16,steel],[1.95,2.16,ink],
   [3.63,2.16,ink],[3.76,2.22,steel],[3.9,2.22,ink],[4.04,2.18,ash],
   [4.98,2.14,ivory],[5.12,2.09,fire],[5.22,2.09,black],
   [6.24,1.79,ink],[6.38,1.77,ivory],[6.95,1.24,ivory],[7.07,1.2,steel],
   [7.15,1.16,ink],[7.15,.01,ink]
  ];
  for(let i=1;i<profile.length;i++)band(...profile[i-1].slice(0,2),...profile[i]);
  cyl(0,1.36,0,1.85,.15,ink);
  for(let j=0;j<8;j++){
   if(j!==0)plate(j,1.99,2.172,3.59,2.172,0xffffff,j%2?foil:panel);
   if(j!==0)plate(j,4.06,2.194,4.95,2.153,j%2?0xc8ced2:ivory);
   if(j%2){
    for(let i=0;i<6;i++)plate(j,4.17+i*.12,2.21-i*.005,4.23+i*.12,2.207-i*.005,ink,paint,.25,.75);
   }
   if(j===0||j===4){
    for(const f of [.05,.51])plate(j,5.32,2.075,6.135,1.827,0xffffff,glass,f,f+.44);
   }else if(j===1||j===3||j===5||j===7)plate(j,5.32,2.075,6.135,1.827,0xffffff,glass,.065,.935);
   else plate(j,5.32,2.075,6.135,1.827,0xffffff,panel,.023,.977);
   const a=course(j,6.39,1.78),b=course(j,6.96,1.254);
   rod(a.x,a.y,a.z,b.x,b.y,b.z,.018,steel);
  }
  plate(0,4.06,2.197,4.95,2.15,0xffffff,panel,.17,.83);
  // Docking collar, laser altimeter and short antenna.
  for(const [y,r,h,c] of [[7.19,1.07,.13,steel],[7.34,.92,.18,black],[7.46,.98,.085,ash],[7.52,.8,.055,ink],[7.55,.68,.055,steel]])cyl(0,y,0,r,h,c);
  for(let j=0;j<12;j++)cyl(Math.sin(j*PI/6)*.907,7.511,Math.cos(j*PI/6)*.907,.029,.036,ivory);
  for(const s of [-1,1]){
   rod(s*.67,6.7,1.23,s*.67,7.88,1.23,.021,ash);
   cyl(s*.67,7.32,1.23,.052,.45,ivory);
   cyl(s*.67,7.92,1.23,.037,.11,fire);
   cyl(s*.67,8,1.23,.039,.06,0xff6045,0,luminous);
   // Outboard reaction control quads and insulation under the cowling.
   for(const k of [-1,1]){
    box(2.21*s,4.53,.85*k,.35,.91,.56,steel);
    box(2.31*s,4.56,.85*k,.27,.68,.55,ivory);
    for(const n of [-1,1]){
     cyl(2.443*s,4.56+.15*n,.85*k,.112,.092,ink,[0,0,H]);
     cyl(2.493*s,4.56+.15*n,.85*k,.078,.016,black,[0,0,H]);
    }
    cyl(2.23*s,5.075,.85*k,.12,.14,black,0,paint,.15);
    box(2.277*s,5.184,.85*k,.178,.038,.091,s<0?0xff4221:0x53ffb8,0,luminous);
    const x=s*2.42,z=k*.68;
    cyl(x,2.67,z,.496,1.67,0xffffff,0,foil);
    globe(x,3.505,z,.496,.355,0xffffff,foil);
    for(let j=0;j<4;j++)cyl(x,1.92+j*.489,z,.516,.063,j===2?fire:ink);
    box(s*2.90,2.73,z,.11,1.23,.53,ash);
    box(s*2.964,2.74,z,.028,1.14,.397,ivory);
    box(s*2.981,3.04,z,.014,.125,.39,fire);
    rod(s*2.76,2.09,z*.37,s*2.76,3.73,z*.37,.042,silver);
   }
   if(s>0)box(0,2.78,-2.199,1.87,1.38,.12,steel);
   for(let j=0;j<3;j++){
    const y=2.27+j*.503;
    box(.441*s,y,-2.277,.79,.43,.065,ivory);
    box(.441*s,y,-2.31,.64,.23,.036,ink);
    for(let i=-1;i<=1;i++)box(.442*s,y+i*.076,-2.34,.66,.022,.045,steel);
   }
   box(s*1.04,4.51,-2.19,.20,.41,.14,ink);
   for(let i=0;i<3;i++)cyl(s*1.04,4.40+i*.116,-2.27,.044,.04,teal,H,luminous);
  }
  // Rear boarding portal with recessed seal, sliding shutter and ramp.
  box(0,2.76,1.344,1.47,1.83,.06,black);
  box(0,2.807,1.393,.948,1.53,.064,steel);
  box(0,2.807,1.429,.878,1.445,.039,ink);
  cyl(0,2.95,1.485,.218,.119,ash,H);
  cyl(0,2.95,1.552,.184,.026,black,H);
  cyl(0,2.95,1.569,.153,.018,0x507675,H,luminous);
  box(0,3.448,1.468,.68,.043,.069,0xffe9bc,0,luminous);
  box(0,1.992,1.74,1.381,.155,.91,steel);
  for(let i=0;i<6;i++)box(0,2.068,1.413+i*.146,1.28,.023,.068,black);
  for(const s of [-1,1]){
   box(.694*s,2.77,1.721,.083,1.651,.92,ink);
   for(let i=0;i<3;i++){
    box(.634*s,2.767,1.456+i*.312,.073,1.571,.072,steel);
    box(.589*s,2.81,1.46+i*.312,.017,1.15,.028,0xffcd89,0,luminous);
   }
   box(.525*s,2.247,1.77,.091,.087,.83,ochre);
   box(.624*s,2.755,2.189,.157,1.654,.083,black);
  }
  for(const s of [-1,1]){
   box(s*.82,2.81,2.193,.15,1.75,.146,ivory);
   box(s*.82,2.81,2.272,.12,.71,.031,fire);
   box(s*.63,2.79,2.231,.04,1.51,.035,teal,0,luminous);
   box(s*.96,3.22,2.187,.14,.24,.12,ink);
   box(s*.96,3.27,2.256,.086,.046,.029,teal,0,luminous);
  }
  box(0,3.666,2.237,1.69,.103,.127,ash);
  box(0,3.608,2.25,1.205,.034,.064,0xffefc4,0,luminous);
  door.box(0,.816,.135,1.255,1.636,.083,ash);
  door.box(0,.816,.182,1.10,1.53,.026,ivory);
  door.cyl(0,1.027,.21,.316,.057,ink,H);
  door.cyl(0,1.027,.245,.253,.024,0x41616c,H);
  door.box(0,.208,.201,1.06,.195,.033,fire);
  door.finish();
  // Three telescoping sections retract to the portal sill during launch.
  ramp.box(0,0,2.117,1.47,.10,4.237,steel);
  for(let i=0;i<25;i++){
   const z=.103+i*.167;
   ramp.box(0,.057,z,1.34,.033,.148,i%8===0?ochre:ink);
   ramp.box(0,.071,z,1.33,.017,.042,ash);
  }
  for(const s of [-1,1]){
   ramp.box(.736*s,.034,2.116,.057,.18,4.23,ash);
   for(let i=0;i<8;i++)ramp.box(.736*s,.126,.25+i*.53,.048,.023,.23,i%2?ochre:teal,0,luminous);
  }
  ramp.finish();
  // Four independent cruciform leg assemblies. The footpads counter-rotate.
  for(let j=0;j<4;j++){
   const a=(j+.5)*H,x=Math.sin(a),z=Math.cos(a);
   const leg=group(root,2.43*x,2.97,2.43*z,a);
   const pivot=group(leg),shoe=group(pivot,0,-2.81,1.47);
   joints.push([pivot,shoe]);
   const gear=batch(pivot),pad=batch(shoe);
   gear.cyl(0,0,0,.174,.64,ink,[0,0,H]);
   gear.rod(0,0,0,0,-2.81,1.47,.107,silver);
   gear.rod(0,-.03,.016,0,-1.79,.936,.165,ink);
   gear.rod(0,-.07,.036,0,-1.49,.78,.14,ivory);
   gear.rod(0,-1.3,.68,0,-1.57,.82,.187,fire);
   gear.rod(0,-2.266,1.185,0,-2.77,1.45,.159,steel);
   for(const s of [-1,1]){
    gear.rod(.36*s,.015,0,.095*s,-2.29,1.188,.049,steel);
    gear.rod(.36*s,.015,0,.228*s,-1.047,.548,.073,ash);
    gear.rod(.33*s,-.485,.24,.026*s,-.485,.24,.031,ink);
   }
   pad.cyl(0,-.077,0,.355,.161,ink,0,paint,.299);
   pad.cyl(0,-.022,0,.32,.058,fire);
   pad.cyl(0,.049,0,.229,.105,steel,0,paint,.135);
   gear.finish();pad.finish();
  }
 }else{
  // Venus uses a shielded uncrewed pressure vessel and crushable landing ring.
  cyl(0,.17,0,1.25,.34,ink,0,paint,1.23,32);
  cyl(0,.30,0,1.27,.079,fire);cyl(0,.42,0,1,.162,steel);
  globe(0,1.21,0,.895,.90,0xffffff,foil);
  for(let j=0;j<12;j++){
   const a=j*PI/6,x=Math.sin(a),z=Math.cos(a);
   rod(.88*x,.43,.88*z,1.18*x,2.15,1.18*z,.045,ash);
   cyl(1.05*x,2.38,1.05*z,.069,.31,ink);
   cyl(1.05*x,2.54,1.05*z,.076,.025,ivory);
  }
  cyl(0,2.16,0,1.55,.13,ivory);cyl(0,2.24,0,1.56,.048,fire);
  cyl(0,2.28,0,1.395,.047,ink);
  globe(0,2.48,0,.72,.64,ivory);
  cyl(0,2.65,0,.73,.13,steel);
  for(const s of [-1,1]){
   box(1.04*s,1.08,0,.49,.64,.58,ivory);
   cyl(1.04*s,1.05,.33,.22,.12,ink,H);
   cyl(1.04*s,1.05,.395,.169,.055,0x275b6b,H);
   rod(.52*s,.41,0,1.03*s,.93,0,.097,ink);
  }
 }

 // Flight effects. Transparent hot gas fades out before it intersects the
 // ground. Windless sites get a ballistic spray instead of suspended haze.
 const flame=group(root),vacuum=!['earth','mars','venus','titan'].includes(id);
 const plumeMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},drive:{value:0},spread:{value:vacuum?1.0:.26}},
  vertexShader:`
   varying vec2 p;
   uniform float spread;
   void main(){
    p=uv;
    vec3 v=position;
    v.xz*=(1.+spread*pow(1.-p.y,1.2))*(.96+.054*cos(30.*p.y));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   varying vec2 p;uniform float time,drive,spread;
   void main(){
    float z=1.-p.y;
    float edge=sin(56.55*p.x+17.*z+sin(7.*time-17.*z));
    float ripple=.48*sin(36.*z-36.*time+edge*5.)+.18*sin(108.*z-33.*time+12.*edge);
    float mach=(1.-spread)*(.15+.71*pow(.5+.5*cos(30.*z+.33*edge),4.));
    vec3 c=mix(vec3(1.,.42,.09),vec3(.37,.76,1.),smoothstep(.35,.88,p.y));
    c+=vec3(.47,.26,.12)*(1.+ripple+mach)*p.y;
    gl_FragColor=vec4(c,pow(p.y,1.35)*drive*(.5+.33*ripple+.24*mach+.11*edge));
   }`
 });
 const glowMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [k,v] of [[0,1],[.16,.74],[.42,.25],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+v+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 });
 const glowMat=new T.SpriteMaterial({map:glowMap,color:0x83dcff,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 if(!robot){
  for(const s of [-1,1])for(const k of [-1,1]){
   const x=s*1.24,z=k*1.24;
   cyl(x,1.556,z,.517,.331,steel);
   cyl(x,1.225,z,.51,.45,ink,0,paint,.295);
   cyl(x,1,z,.539,.066,ash);
   cyl(x,.968,z,.475,.026,black);
   for(let j=0;j<5;j++)cyl(x,1.088+.064*j,z,.493-.031*j,.032,steel);
   const plume=new T.Mesh(new T.CylinderGeometry(.43,.19,1,20,14,true),plumeMat);
   plume.position.set(x,-.5,z);flame.add(plume);
   const halo=new T.Sprite(glowMat);halo.position.set(x,.85,z);halo.scale.set(2.37,2.37,1);
   root.add(halo);bells.push(halo);
  }
 }
 flame.position.y=.945;
 fixed.finish();
 // Blunt aeroshell, in place during the entry phase only. The tiled skirt
 // is jettisoned before parachute / powered descent.
 const shield=group(root),thermal=batch(shield);
 if(['earth','venus','mars','titan'].includes(id)){
  if(robot)shield.scale.setScalar(.53);
  thermal.cyl(0,.69,0,3.79,.56,ink,0,paint,3.91,64);
  thermal.cyl(0,1.139,0,3.91,.36,steel,0,paint,2.89,64);
  thermal.cyl(0,.962,0,3.938,.102,fire,0,paint,3.938,64);
  thermal.cyl(0,1.345,0,2.87,.141,black,0,paint,2.53,48);
  thermal.cyl(0,.24,0,2.03,.36,black,0,paint,3.82,64);
  thermal.cyl(0,.044,0,.53,.06,ink,0,paint,2.06,64);
  for(let i=0;i<32;i++){
   const a=i*TAU/32,x=Math.sin(a),z=Math.cos(a);
   thermal.rod(x*2.93,1.31,z*2.93,x*3.875,.977,z*3.875,.025,black);
   thermal.box(x*3.858,.686,z*3.858,.7,.424,.038,i%2?0x352d2c:0x26282d,[.21,a,0]);
  }
  thermal.finish();
 }
 // An incandescent bow shock wraps the blunt shield. The hottest layer
 // hugs the nose, while a streaked, transparent wake expands aft. Brightness
 // is illustrative; the timeline supplies a heat envelope, not a temperature.
 let entry;
 if(!vacuum){
  const noise=new Uint8Array(128*128);
  for(let i=0;i<noise.length;i++)noise[i]=random()*256;
  const turbulence=new T.DataTexture(noise,128,128,T.LuminanceFormat);
  turbulence.wrapS=turbulence.wrapT=T.RepeatWrapping;
  turbulence.magFilter=turbulence.minFilter=T.LinearFilter;turbulence.needsUpdate=true;
  entry=new T.Mesh(new T.CylinderGeometry(1,1,1,low?64:112,44,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{time:{value:0},heat:{value:0},noiseMap:{value:turbulence}},
   vertexShader:`
    varying vec2 st;
    varying float limb;
    uniform float heat,time;
    void main(){
     st=uv;
     vec2 dir=position.xz;
     float arc=min(1.,uv.y*8.)*1.57079633;
     float f=max(0.,uv.y-.125)/.875;
     float h=-.36+1.05*(1.-cos(arc))+f*16.;
     float phase=uv.x*6.283185;
     float turbulence=sin(phase*21.+13.*f-time*5.)+.55*sin(phase*41.-29.*f+time*3.);
     float r=4.14*sin(arc)+f*(2.82+heat+.4*turbulence);
     vec3 v=vec3(dir.x*r,h,dir.y*r);
     vec4 mv=modelViewMatrix*vec4(v,1.);
     vec3 n=normalMatrix*vec3(dir.x*sin(arc),-cos(arc)-.22*step(.001,f),dir.y*sin(arc));
     limb=1.-clamp(dot(normalize(n),normalize(-mv.xyz)),0.,1.);
     gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    varying vec2 st;
    varying float limb;
    uniform float heat,time;
    uniform sampler2D noiseMap;
    void main(){
     float f=max(0.,st.y-.125)/.875;
     vec2 p=vec2(st.x,f-.39*time);
     float w=texture2D(noiseMap,p*vec2(1.,.052)).r;
     float sheet=texture2D(noiseMap,p*vec2(3.,.19)+vec2(.011*w,.02)).r;
     float grain=texture2D(noiseMap,p*vec2(7.,.42)+.004*sheet).r;
     float ribbons=.56*w+.31*sheet+.13*grain;
     float streak=smoothstep(.42,.8,ribbons);
     float shock=exp(-f*17.);
     float front=1.-smoothstep(.085,.24,st.y);
     float edge=pow(limb,2.7);
     float reach=.08+.43*heat+.45*ribbons;
     float stream=(.04+.85*streak+.38*edge)*(1.-smoothstep(0.,reach,f));
     vec3 hot=mix(vec3(1.,.23,.045),vec3(1.,.91,.63),shock*(.35+.57*ribbons));
     vec3 trail=mix(vec3(1.,.20,.05),vec3(.45,.41,.88),smoothstep(.22,.83,f));
     vec3 flux=hot*shock*(.55+front+.82*edge)+trail*stream;
     gl_FragColor=vec4(flux,heat*(.88+.26*grain));
    }`
  }));
  entry.frustumCulled=false;entry.scale.setScalar(robot?.53:1);root.add(entry);
 }
 const shadow=new T.Mesh(new T.PlaneGeometry(robot?5:10,robot?5:10),new T.MeshBasicMaterial({
  map:glowMap,color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }));
 shadow.rotation.x=-H;root.add(shadow);
 const jetLight=new T.PointLight(0xffaf79,0,robot?5:11,2);
 jetLight.position.y=.73;root.add(jetLight);
 // Vented, striped canopy with a scalloped skirt and separate risers.
 let canopy;
 if(['mars','titan','earth','venus'].includes(id)){
  canopy=group(root,0,robot?2.47:7.31,0);
  const cloth=batch(canopy),sections=20,panels=4;
  function point(i,j){
   const a=TAU*i/(sections*panels),v=.126+1.333*j/12;
   const r=(8.9+.267*Math.sin(PI*(i%panels)/panels))*Math.sin(v);
   return new V(r*Math.sin(a),13+6*Math.cos(v),r*Math.cos(a));
  }
  for(let i=0;i<sections*panels;i++){
   if(i%panels===0){
    const p=point(i,12);
    cloth.rod(.05*p.x,0,.05*p.z,p.x,p.y,p.z,.019,ash);
   }
   for(let j=0;j<12;j++){
    const a=point(i,j+1),b=point(i+1,j+1),c=point(i+1,j),d=point(i,j);
    const tint=j===11||j===0?ink:j===9||Math.floor(i/panels)%2===0?fire:ivory;
    cloth.skin(a,b,c,d,tint);cloth.skin(b,a,d,c,tint);
   }
  }
  cloth.finish();
 }
 const spray=robot?null:makeLandingSpray(env,root,random);
 function update(t,dt,s){
  const {gear,ramp:open,chute,heat,alt,space}=s;
  const throttle=robot?0:s.thrust;
  for(const [leg,shoe] of joints){
   leg.rotation.x=-2.452*(1-gear);shoe.rotation.x=-leg.rotation.x;
  }
  gate.visible=!robot&&open>.01;gate.scale.z=Math.max(.01,open);
  gate.rotation.x=Math.atan2(1.88,3.81)*open;
  cabinDoor.scale.x=Math.max(.001,1-open*1.18);
  cabinDoor.position.x=.622*(1-cabinDoor.scale.x);
  cabinDoor.visible=!robot&&cabinDoor.scale.x>.01;
  if(canopy){
   canopy.visible=chute>.005;
   const scale=robot?.45:1;
   canopy.scale.set(chute*scale,Math.sqrt(chute)*scale,chute*scale);
   canopy.rotation.z=.043*Math.sin(1.92*t);canopy.rotation.x=.022*Math.sin(2.4*t);
  }
  const output=throttle*(.96+.04*Math.sin(47*t));
  flame.visible=output>.005;
  flame.scale.y=Math.max(.05,Math.min(space?1000:alt+.92,1+output*6));
  plumeMat.uniforms.time.value=t;plumeMat.uniforms.drive.value=Math.sqrt(output);
  glowMat.opacity=Math.sqrt(output);
  for(const sprite of bells)sprite.visible=flame.visible;
  const reentry=!!entry&&space&&heat>.005&&chute<.03&&gear<.1;
  shield.visible=reentry;
  if(entry){
   entry.visible=reentry;
   entry.material.uniforms.heat.value=heat;entry.material.uniforms.time.value=t;
  }
  jetLight.intensity=reentry?heat*9:output*3.7;
  shadow.visible=!space&&alt<8;shadow.position.y=.014-alt;
  shadow.material.opacity=.86*Math.max(0,1-alt/8);
  spray?.(dt,s);
 }
 update(0,0,{gear:1,ramp:0,chute:0,heat:0,thrust:0,space:false,dust:0,alt:0});
 return {root,update};
}

// The pad is solid. Most ejecta come from the regolith just beyond its
// edge, with a lighter film of particles blown off the deck itself. Speeds
// and grain sizes are visual parameters, not an erosion prediction.
function makeLandingSpray({id,site,low},root,random){
 const T=THREE,{g,rho}=KestrelPilot.create(id,100,site?.id);
 const capacity=low?960:2340,onEarth=id==='earth',air=rho>.0001;
 const path=new Float32Array(capacity*10),positions=new Float32Array(capacity*3);
 const data=new Float32Array(capacity*3),geometry=new T.BufferGeometry();
 const dynamic=array=>new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',dynamic(positions));
 geometry.setAttribute('grain',dynamic(data));
 const polar=id==='mars'&&site?.id==='polar',ice=polar||['europa','enceladus','pluto'].includes(id);
 const tint=ice?0xd2dfea:id==='mars'?0xe3a070:id==='titan'?0xc2864a:onEarth?0xd8c8ad:0xc9c5bf;
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{tone:{value:new T.Color(tint)},screen:{value:1}},
  vertexShader:`
   uniform float screen;
   attribute vec3 grain;
   varying vec2 weights;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*v;
    float diameter=grain.x*screen*projectionMatrix[1][1]/max(.06,-v.z);
    weights=vec2(grain.y*min(1.,diameter),grain.z);
    gl_PointSize=clamp(diameter,1.,105.);
   }`,
  fragmentShader:`
   varying vec2 weights;
   uniform vec3 tone;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    float edge=max(0.,1.-r);
    float mask=mix(smoothstep(.04,.7,edge),edge*edge*edge,weights.y);
    gl_FragColor=vec4(tone*(.93-.14*p.y),weights.x*mask);
   }`
 });
 const dust=new T.Points(geometry,mat),size=new T.Vector2();
 dust.name='Kestrel ejecta';dust.visible=false;dust.frustumCulled=false;root.add(dust);
 dust.onBeforeRender=renderer=>{mat.uniforms.screen.value=.5*renderer.getDrawingBufferSize(size).y};
 let count=0,pending=0;
 function emit(i,strength,dt){
  // A small amount of loose material on a prepared Earth launch pad.
  const deck=onEarth||random()<.22;
  const cloud=air&&random()<(rho<.01?.27:.56);
  const a=random()*Math.PI*2,dx=Math.sin(a),dz=Math.cos(a);
  const r=deck?1.7+random()*2.8:6.73+random()*1.1;
  const jet=(.84+.16*Math.cos(4*a+Math.PI))*Math.sqrt(strength);
  const speed=(cloud?4.5:7.4)*(1+random())*jet;
  const vy=(cloud?1.86:1.3)*(.36+random())*jet;
  const b=i*10;
  path[b]=r*dx;path[b+1]=r*dz;
  path[b+2]=speed*dx;path[b+3]=speed*dz;path[b+4]=vy;
  path[b+5]=-random()*dt;
  path[b+6]=cloud?1.9+random()*1.7:.039+random()**3*.082;
  path[b+7]=(deck?.67:1)*(cloud?.235:.90)*(.68+random()*.34);
  path[b+8]=cloud?1.15+random()*1.25:2*vy/g;
  path[b+9]=cloud?1:0;
 }
 function update(dt,s){
  if(s.space||s.alt>32||!g||(!dt&&s.ramp===1)){
   count=pending=0;dust.visible=false;return;
  }
  const pulse=Math.max(0,Math.min(1,s.thrust,s.dust));
  if(!count&&!pulse)return;
  dt=Math.min(.2,Math.max(0,dt));
  pending+=dt*capacity*pulse*(onEarth?.53:air?1.55:3);
  const extra=Math.min(capacity-count,Math.floor(pending));
  pending%=1;
  for(let i=0;i<extra;i++)emit(count++,pulse,dt);
  let live=0;
  for(let i=0;i<count;i++){
   const b=i*10;
   path[b+5]+=dt;
   const age=path[b+5],life=path[b+8],u=age/life;
   if(u>=1)continue;
   const cloud=path[b+9];
   const drag=cloud?.67+.53*Math.sqrt(rho):air?.42*Math.sqrt(rho):0;
   const range=drag?(1-Math.exp(-age*drag))/drag:age;
   // Coarse grains follow a gravity-limited arc, even on a low-g moon.
   // Fine atmospheric dust is advected in the turbulent wake.
   const h=cloud?path[b+4]*range+.42*u*u:age*(path[b+4]-.5*g*age);
   const dx=path[b]+range*path[b+2]+(cloud?age*.62:0);
   const dz=path[b+1]+range*path[b+3];
   const k=live*3;
   positions[k]=dx;positions[k+2]=dz;
   positions[k+1]=h+(onEarth?.03:dx*dx+dz*dz<45?.05:-.105);
   data[k]=path[b+6]*(cloud?.44+1.15*u:1);
   data[k+1]=path[b+7]*Math.min(1,10*u)*(1-u*u)*Math.max(0,Math.min(1,(24-Math.hypot(dx,dz))/6));
   data[k+2]=cloud;
   if(live!==i)path.copyWithin(live*10,b,b+10);
   live++;
  }
  count=live;dust.visible=count>0;dust.position.y=-s.alt;
  geometry.setDrawRange(0,count);
  geometry.attributes.position.needsUpdate=true;
  geometry.attributes.grain.needsUpdate=true;
 }
 return update
}
