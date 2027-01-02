// Kestrel EVA suit. Metres, sole plane Y=0, +Z forward. Each rigid
// assembly uses a single bone so the entire suit shares one indexed draw.
function makeAstronaut({low=false,accent=0xe8752e,number=1}={}){
 const T=THREE,V=T.Vector3,PI=Math.PI,H=PI/2,tau=2*PI;
 const root=new T.Group(),bones=[],P=[],N=[],C=[],I=[],B=[],W=[];
 root.name='Kestrel EVA '+number;
 const ice=0xedece4,cloth=0xd5d7d2,trim=0xb0b5b5,gray=0x67727b,metal=0x444e57,ink=0x212833,matte=0x0b111c,lamp=0xbdeeff;
 const radial=low?10:16,ball=new T.SphereGeometry(1,low?10:16,low?7:11);
 const cylinder=new T.CylinderGeometry(1,1,1,radial),cube=new T.BoxGeometry();
 const up=new V(0,1,0),v=new V(),q=new T.Quaternion(),m=new T.Matrix4(),n=new T.Matrix3(),color=new T.Color();
 function joint(p,x=0,y=0,z=0){
  const b=new T.Bone();b.position.set(x,y,z);b.index=bones.length;bones.push(b);
  if(p)p.add(b);
  b.bindOrigin=b.position.clone();
  if(p)b.bindOrigin.add(p.bindOrigin);
  return b
 }
 function add(b,g,c,x=0,y=0,z=0,w=1,h=1,d=1,rotation){
  const a=g.attributes,o=P.length/3;
  color.set(c).convertSRGBToLinear();
  q.identity();if(rotation?.isQuaternion)q.copy(rotation);else if(rotation)q.setFromEuler(new T.Euler(...rotation));
  m.compose(v.set(x,y,z).add(b.bindOrigin),q,up.clone().set(w,h,d));
  n.getNormalMatrix(m);
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(m); P.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyNormalMatrix(n);N.push(v.x,v.y,v.z);
   const shade=a.shade?a.shade.getX(i):1;
   C.push(color.r*shade,color.g*shade,color.b*shade);
   B.push(b.index,0,0,0);W.push(1,0,0,0);
  }
  const idx=g.index;
  for(let i=0;i<(idx?idx.count:a.position.count);i++)I.push(o+(idx?idx.getX(i):i));
 }
 const box=(b,c,x,y,z,w,h,d,r)=>add(b,cube,c,x,y,z,w,h,d,r);
 const orb=(b,c,x,y,z,w,h,d,r)=>add(b,ball,c,x,y,z,w,h,d,r);
 const cyl=(b,c,x,y,z,w,h,d=w,r)=>add(b,cylinder,c,x,y,z,w,h,d,r);
 function pipe(b,c,r,points){
  const path=new T.CatmullRomCurve3(points.map(a=>new V(...a)));
  add(b,new T.TubeGeometry(path,low?12:22,r,low?5:8),c);
 }
 // Tapered layers of fabric with asymmetric compression folds and cuffs.
 function layer(b,c,profile,wrinkle=0){
  const p=[],sh=[],idx=[];
  for(let j=0;j<profile.length;j++){
   const [y,w,d,z=0,ao=1]=profile[j];
   for(let i=0;i<radial;i++){
    const a=tau*i/radial;
    const wave=wrinkle*Math.sin(a*3+j*.32)*Math.cos(1.7*j);
    p.push(Math.sin(a)*(w+wave),y+.65*wave+wrinkle*2*Math.cos(a+j*.16),z+Math.cos(a)*(d+wave));
    sh.push(ao);
    if(!j)continue;
    const start=(j-1)*radial,k=start+i,l=start+(i+1)%radial;
    idx.push(k,l,k+radial,k+radial,l,l+radial);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('shade',new T.Float32BufferAttribute(sh,1));g.setIndex(idx);g.computeVertexNormals();
  add(b,g,c);
 }
 const hip=joint(null,0,.937,0),back=joint(hip,0,.04,0),head=joint(back,0,.632,.018);
 orb(hip,cloth,0,.005,0,.203,.157,.136);
 layer(back,cloth,[[-.014,.174,.127],[.07,.177,.128,0,.65],[.09,.196,.14],[.104,.183,.128,0,.59],[.138,.194,.137],[.165,.186,.13],[.22,.202,.146],[.385,.22,.144],[.463,.204,.121],[.512,.135,.108]],.003);
 // Pressure shell, waist bearings and tether fixtures.
 cyl(back,ink,0,.042,0,.189,.056,.139);
 cyl(back,gray,0,.059,0,.191,.008,.141);
 box(back,trim,0,.044,.14,.113,.05,.018);
 box(back,ink,0,.044,.151,.067,.026,.009);
 orb(back,ice,0,.361,0,.244,.166,.169);
 cyl(back,metal,0,.486,0,.154,.035,.138);
 cyl(back,accent,0,.508,0,.155,.013,.14);
 cyl(back,ink,0,.524,0,.151,.021,.137);
 // Life-support backpack, protective top and insulated waist hoses.
 box(back,gray,0,.267,-.194,.368,.501,.169);
 box(back,cloth,0,.269,-.225,.344,.534,.183);
 box(back,ice,0,.401,-.321,.328,.214,.023);
 box(back,trim,0,.221,-.32,.291,.112,.025);
 box(back,ink,0,.435,-.334,.241,.092,.006);
 for(let i=0;i<6;i++)box(back,gray,0,.399+i*.014,-.339,.228,.005,.004);
 box(back,accent,0,.33,-.336,.326,.037,.005);
 box(back,metal,0,.094,-.314,.32,.105,.027);
 for(let i=0;i<3;i++)box(back,trim,0,.06+i*.032,-.331,.305,.014,.008);
 cyl(back,gray,.119,.584,-.224,.006,.133);
 cyl(back,matte,.119,.661,-.224,.007,.039);
 cyl(back,accent,.119,.681,-.224,.007,.009);
 for(const s of [-1,1]){
  cyl(back,trim,s*.168,.255,-.238,.028,.466);
  cyl(back,gray,s*.168,.129,-.238,.03,.029);
  cyl(back,gray,s*.168,.372,-.238,.03,.029);
  box(back,ink,s*.159,.064,.068,.054,.083,.078);
  box(back,trim,s*.16,.069,.112,.051,.057,.026);
  box(back,gray,s*.145,.174,.104,.061,.274,.028,[0,0,-.093*s]);
  box(back,ice,s*.146,.346,.106,.062,.161,.034,[0,s*.21,.18*s]);
  pipe(back,metal,.018,[[s*.121,.143,.134],[s*.169,.067,.15],[s*.211,-.015,.112],[s*.241,-.026,.016],[s*.227,.019,-.116],[s*.152,.092,-.217]]);
  for(const [r,z,c] of [[.04,.129,metal],[.031,.149,ink],[.027,.164,s===1?accent:0x3588d6],[.017,.171,matte]])
   cyl(back,c,s*.113,.148,z,r,.018,r,[H,0,0]);
 }
 box(back,ink,0,.312,.152,.231,.198,.097);
 box(back,gray,0,.316,.189,.237,.179,.043);
 box(back,ice,0,.317,.213,.223,.16,.013);
 box(back,accent,0,.376,.222,.221,.018,.006);
 box(back,ink,-.03,.324,.223,.138,.058,.012);
 box(back,0x23647a,-.03,.324,.231,.117,.041,.008);
 box(back,lamp,-.046,.331,.235,.062,.005,.003);
 for(let j=0;j<4;j++)box(back,0x93ede4,-.071+j*.019,.315,.235,.011,.007,.003);
 for(const s of [-1,1])cyl(back,metal,.069,.322+s*.018,.22,.014,.03,.014,[H,0,0]);
 for(let j=0;j<5;j++)box(back,[ink,accent,gray,ink,ink][j],-.08+.04*j,.267,.224,.025,.017,.011);
 // Bubble helmet, neck seal and side communications units.
 orb(head,ice,0,0,-.008,.17,.176,.17);
 orb(head,ink,0,-.009,.036,.171,.146,.169);
 orb(head,metal,0,-.006,.049,.164,.14,.164);
 for(const s of [-1,1]){
  cyl(head,ink,.161*s,-.009,-.004,.069,.049,.069,[0,0,H]);
  cyl(head,trim,.184*s,-.009,-.004,.058,.011,.058,[0,0,H]);
  cyl(head,metal,.19*s,-.009,-.004,.027,.011,.027,[0,0,H]);
  cyl(head,accent,.194*s,-.009,-.004,.014,.01,.014,[0,0,H]);
  box(head,gray,.138*s,.081,.042,.063,.063,.083,[0,.29*s,.12*s]);
  for(const [z,r,c] of [[.084,.026,ink],[.1,.019,lamp]])cyl(head,c,.151*s,.08,z,r,.023,r,[H,.28*s,0]);
 }
 // An aluminized gold visor, lit from the scene's solar direction. The
 // crew shares one local environment probe. The reduced-detail path
 // shades a procedural horizon using the same Sun and ambient colour.
 const visor={
  lightDir:{value:new V(-.66,.6,.45).normalize()},air:{value:new T.Color(0,0,0)},
  panorama:{value:null},captured:{value:false},glint:{value:1}
 };
 const glass=new T.Mesh(new T.SphereGeometry(1,low?22:36,low?16:24),new T.ShaderMaterial({
  uniforms:visor,
  vertexShader:`varying vec3 n,v;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    v=-p.xyz; n=normalMatrix*normal;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec3 n,v;
   uniform samplerCube panorama;
   uniform bool captured;
   uniform vec3 lightDir,air;
   uniform float glint;
   void main(){
    vec3 N=normalize(n),V=normalize(v);
    vec3 r=reflect(-V,N)*mat3(viewMatrix);
    vec3 gold=vec3(1.,.59,.22);
    vec3 c;
    if(captured){
     vec3 env=textureCube(panorama,r).rgb;
     c=gold*pow(max(env,vec3(0.)),vec3(.455))*1.34+vec3(.024,.017,.009);
    }else{
     float h=r.y+.055*sin(9.*r.x+3.*r.z)+.02*sin(25.*r.x+23.*r.z)+.009*sin(57.*r.z);
     vec3 ground=gold*(.25+.55*exp(-abs(h)*4.1))+.054*cos(12.*r.z+16.*r.x);
     vec3 sky=mix(vec3(.17,.075,.047),vec3(.027,.018,.02),smoothstep(0.,.8,r.y))+air*gold;
     c=mix(ground,sky,smoothstep(-.025,.02,h));
     c+=vec3(1.,.85,.46)*.49*exp(-abs(h)*31.);
    }
    float sun=clamp(dot(r,lightDir),0.,1.);
    c+=vec3(1.,.87,.61)*glint*(pow(sun,37.)*.8+pow(sun,510.)*1.6);
    float rim=1.-clamp(dot(V,N),0.,1.);
    c+=gold*.52*rim*rim;
    gl_FragColor=vec4(c,1.);
   }`
 }));
 glass.scale.set(.158,.132,.154);glass.position.set(0,-.007,.071);head.add(glass);

 const sides=[];
 for(const s of [-1,1]){
  const thigh=joint(hip,s*.106,0,0),shin=joint(thigh,0,-.412,0),boot=joint(shin,0,-.412,0);
  const arm=joint(back,s*.236,.39,0),fore=joint(arm,0,-.289,0),hand=joint(fore,0,-.235,0);
  boot.name=s<0?'Left boot':'Right boot';
  hand.name=s<0?'Left glove':'Right glove';
  sides.push({s,thigh,shin,boot,arm,fore,hand});
  // Pressure garment and knee protection.
  layer(thigh,cloth,[[-.415,.078,.084],[-.343,.086,.077,0,.65],[-.321,.094,.091],[-.303,.083,.076,0,.52],[-.288,.097,.09],[-.264,.093,.088],[-.195,.1,.099],[-.108,.105,.112],[-.074,.094,.099,0,.7],[-.046,.111,.109],[-.006,.099,.105]],.004);
  cyl(thigh,metal,0,-.222,0,.102,.026,.101);
  cyl(thigh,trim,0,-.14,0,.105,.021,.113);
  box(thigh,trim,.066*s,-.194,.073,.087,.157,.065,[0,.74*s,0]);
  box(thigh,ice,.074*s,-.192,.079,.082,.154,.062,[0,.74*s,0]);
  box(thigh,gray,.096*s,-.159,.107,.084,.013,.014,[0,.74*s,0]);
  orb(shin,metal,0,0,-.004,.094,.11,.091);
  orb(shin,trim,0,-.013,.067,.09,.103,.049);
  orb(shin,ice,0,-.012,.084,.082,.089,.039);
  for(let i=0;i<3;i++)box(shin,gray,0,-.014+i*.016,.122,.091,.006,.004);
  layer(shin,cloth,[[-.358,.073,.067],[-.301,.079,.075],[-.281,.088,.073],[-.253,.073,.07,0,.6],[-.23,.086,.083],[-.146,.09,.087],[-.108,.081,.074,0,.71],[-.097,.092,.086],[-.08,.076,.075,0,.7],[-.066,.081,.084]],.003);
  cyl(shin,accent,0,-.219,0,.087,.034,.086);
  cyl(shin,ink,0,-.246,0,.084,.01,.079);
  // Broad pressure boots with dark tread and reinforced toes.
  cyl(boot,ink,0,.043,0,.084,.135,.085);
  cyl(boot,gray,0,.103,0,.087,.031,.089);
  cyl(boot,trim,0,.084,0,.088,.013,.091);
  orb(boot,trim,0,-.021,.029,.085,.081,.13);
  box(boot,metal,0,-.072,.058,.17,.045,.302);
  orb(boot,cloth,0,-.043,.111,.086,.055,.114);
  orb(boot,gray,0,-.066,.165,.084,.04,.073);
  for(let i=0;i<8;i++)box(boot,ink,0,-.104,-.076+.04*i,.172,.022,.028);
  // Hard shoulder joints under the flexible cover layer.
  orb(arm,metal,0,0,0,.11,.099,.11);
  orb(arm,ice,.013*s,-.046,0,.105,.114,.112);
  layer(arm,cloth,[[-.271,.067,.071],[-.227,.074,.076,0,.7],[-.21,.085,.09],[-.198,.072,.079,0,.66],[-.182,.083,.086],[-.159,.076,.077,0,.7],[-.135,.088,.089],[-.061,.093,.094]],.003);
  cyl(arm,accent,0,-.117,0,.094,.047,.1);
  cyl(arm,ink,0,-.144,0,.091,.011,.097);
  box(arm,ink,s*.098,-.053,0,.009,.064,.088);
  box(arm,accent,s*.105,-.043,0,.005,.017,.08);
  for(let j=0;j<number%4+1;j++)box(arm,lamp,s*.105,-.067,-.031+.018*j,.006,.009,.011);
  orb(fore,metal,0,0,0,.074,.074,.074);
  layer(fore,ice,[[-.193,.068,.071],[-.157,.075,.079],[-.141,.067,.069,0,.71],[-.125,.078,.076],[-.105,.071,.069,0,.68],[-.094,.079,.078],[-.064,.075,.073],[-.034,.079,.078],[-.023,.065,.065]],.0026);
  cyl(fore,ink,0,-.191,0,.077,.034);
  cyl(fore,s>0?accent:gray,0,-.21,0,.076,.015);
  cyl(fore,trim,0,-.225,0,.074,.016);
  if(s===1){
   box(fore,metal,.064,-.103,0,.051,.11,.101);
   box(fore,0x15394b,.092,-.103,0,.012,.087,.085);
   for(let j=0;j<3;j++)box(fore,lamp,.099,-.08-.023*j,.009,.003,.007,.053-j*.014);
  }
  orb(hand,cloth,0,-.045,.006,.05,.077,.065);
  for(let j=0;j<4;j++){
   const z=-.037+j*.029,len=[.036,.048,.054,.049][j];
   orb(hand,trim,0,-.089,z,.022,len,.018);
   orb(hand,metal,-s*.018,-.08-len,z+.003,.023,.028,.017,[0,0,-.72*s]);
  }
  orb(hand,cloth,-s*.035,-.056,.055,.026,.053,.029,[0,0,-.42*s]);
  orb(hand,metal,-s*.048,-.089,.067,.022,.026,.022);
 }
 const geometry=new T.BufferGeometry(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12,skinning:true});
 for(const [name,arr,size] of [['position',P,3],['normal',N,3],['color',C,3],['skinWeight',W,4]])geometry.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(B,4));geometry.setIndex(I);
 const suit=new T.SkinnedMesh(geometry,mat);
 root.add(suit);suit.add(hip);suit.bind(new T.Skeleton(bones));
 suit.frustumCulled=false;suit.castShadow=true;suit.receiveShadow=true;
 // Low-frequency contact darkening under both boots, independent of which
 // direction the (sometimes near-horizontal) Sun casts its shadow.
 const contact=new T.Mesh(new T.PlaneGeometry(.89,.58),new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  vertexShader:'varying vec2 coord; void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 coord;void main(){gl_FragColor=vec4(.002,.004,.007,.65*pow(max(0.,1.-dot(coord,coord)),2.));}'
 }));
 root.add(contact);
 function pose({t=0,walk=0,cycle=0,gesture='idle',look=0,slope=0,light=0,stride=1.14,
  airborne=false,storm=false,seated=false,driver=false,talking=false}={}){
  const ph=tau*cycle,amp=walk,breath=Math.sin(t*1.92+number*1.75),service=gesture==='service';
  const working=gesture==='work'||service,wave=gesture==='wave',lean=storm?.14:0;
  const pitch=Math.max(-.57,Math.min(.57,slope)),grade=Math.tan(pitch),ankle=.115/Math.cos(pitch);
  contact.visible=!seated&&!airborne;
  if(seated){
   // Seat cushion top at 1.274 m. The pelvis rests just above it and
   // both boots clear the 0.993 m footwell. Front of the rover is -Z.
   hip.position.set(0,1.426,0);
   back.rotation.set(driver?.108:.03,0,.007*breath);
   head.rotation.set((driver?.06:-.01)+.023*breath,(driver?.076:.34)*Math.sin(t*.84+number),0);
   for(const {s,thigh,shin,boot,arm,fore,hand} of sides){
    thigh.rotation.x=-1.767;shin.rotation.x=1.50;boot.rotation.x=.267;
    arm.rotation.set(driver?-1.045:-.305,0,s*(driver?.032:.09));
    fore.rotation.set(driver?-.39:-1.2,s*(driver?-.04:-.26),0);
    hand.rotation.set(driver?.19:-.10,0,-.18*s);
   }
   return
  }
  // As gravity falls a stride lasts longer and the boots spend a
  // smaller fraction of the cycle on the ground. The landing ramp uses
  // conservative steps (light = 0) irrespective of destination.
  const stance=.56-.173*light,travel=stride*stance;
  hip.position.y=.931+ankle-.115-amp*(.028+.018*Math.cos(ph*2-.35)+.14*Math.abs(grade));
  hip.position.y-=service?.202:lean*.18;
  hip.position.x=.023*amp*Math.sin(ph);
  back.rotation.set(.024+.013*breath+.064*amp+(service?.59:working?.26:lean),.1*amp*Math.cos(ph),.014*breath+.021*amp*Math.sin(ph));
  head.rotation.set((working?.32:storm?.135:-.025)+.022*breath+(talking?.041*Math.sin(8*t):0),look+.085*Math.sin(.89*t+number)-.55*back.rotation.y,-.02*breath);
  contact.rotation.x=-H-pitch;contact.position.set(0,.009+.025*grade,.025);
  let clearance=1;
  // Both boots must stay within reach, especially on the last step off a ramp.
  for(const side of sides){
   const u=((cycle+(side.s===1?.5:0))%1+1)%1,f=(u-stance)/(1-stance);
   const z=amp*travel*(u<stance?.5-u/stance:f*f*(3-2*f)-.5);
   side.z=z;
   side.swing=amp*(u<stance?0:Math.sin(PI*f));
   side.floor=ankle+(.128+.067*light)*side.swing+z*grade;
   clearance=Math.min(clearance,side.swing);
  }
  hip.position.y+=.146*clearance;
  for(const side of sides)hip.position.y=Math.min(hip.position.y,side.floor+Math.sqrt(.823**2-side.z**2));
  for(const {s,thigh,shin,boot,arm,fore,hand,z,swing,floor} of sides){
   if(airborne){
    thigh.rotation.x=-.43+s*.21;shin.rotation.x=.72-s*.14;boot.rotation.x=.02;
    arm.rotation.set(-.25,0,.71*s);fore.rotation.set(-.52,0,.05*s);hand.rotation.set(0,0,0);
    continue
   }
   const drop=hip.position.y-floor;
   const bend=Math.acos(Math.min(1,Math.hypot(drop,z)/.824));
   thigh.rotation.x=Math.atan2(-z,drop)-bend;
   shin.rotation.x=2*bend;
   boot.rotation.x=-thigh.rotation.x-shin.rotation.x-pitch+.24*swing;
   arm.rotation.set(.03+.022*breath+z*1.27,0,s*(.12+.022*breath));
   fore.rotation.set(-.225-.35*amp,0,0);
   hand.rotation.set(-.07,0,0);
   if(service){
    arm.rotation.set(-.44+.13*breath*s,-.08*s,.08*s);
    fore.rotation.set(-.45+.22*breath*s,-.16*s,0);hand.rotation.x=.15+.18*breath;
   }else if(working){
    arm.rotation.set(-.16+.13*breath*s,-.15*s,.105*s);
    fore.rotation.set(-1.19-.15*breath*s,-.25*s,0);
    hand.rotation.x=-.24+.15*breath;
   }else if(wave&&s===1){
    arm.rotation.set(-.44,-.21,1.12);
    fore.rotation.set(-.23,0,1.91+.31*Math.sin(4.5*t));
    hand.rotation.z=.21*Math.sin(4.5*t-.47);
   }
  }
 }
 pose();return {root,pose,visor};
}
