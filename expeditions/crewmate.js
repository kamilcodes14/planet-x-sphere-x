// Flight crew in local +Z. Geometry is batched once per joint so moving
// a limb or blinking does not require geometry uploads or skinning.
function makeCrewmate({low,accent=0xe8752e,number=1}={}){
 const T=THREE,V=T.Vector3,pi=Math.PI,H=pi/2,idx=(Math.max(1,Math.trunc(number))-1)%3;
 const [skin,blush,lip,hair,shine,suit,fold,pocket,iris]=[
  [0xca8c69,0xae624d,0x934a41,0x382520,0x674334,0x385776,0x253a52,0x496886,0x603e27],
  [0x995b43,0x773d34,0x692f30,0x211b1a,0x463637,0x47606a,0x293a46,0x61777f,0x493028],
  [0xf1ba95,0xce8169,0xad5d56,0x753d27,0xa45c37,0x3c506e,0x1e304a,0x556a89,0x486c77]
 ][idx];
 const black=0x101621,dark=0x192332,light=0xe7e8dd,steel=0x93a5ae,boot=0x283039;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.035});
 const root=new T.Group(),batches=new Map(),unit=new V(0,1,0);
 root.name='Kestrel crew '+number;
 const group=(parent,x=0,y=0,z=0)=>{
  const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node
 };
 const body=group(root,0,.912,0),chest=group(body,0,.11),head=group(chest,0,.48,.012),eyes=group(head,0,.104,.083);
 const sph=new T.SphereGeometry(1,low?10:16,low?7:10),rect=new T.BoxGeometry(1,1,1);
 const rod=new T.CylinderGeometry(1,1,1,low?6:9,1,true),point=new V(),normal=new V(),matrix=new T.Matrix4(),nm=new T.Matrix3();
 function shape(node,g,c,x=0,y=0,z=0,a=1,b=1,d=1,q=new T.Quaternion()){
  if(!batches.has(node))batches.set(node,{pos:[],norm:[],col:[],idx:[]});
  const out=batches.get(node),k=out.pos.length/3,color=new T.Color(c).convertSRGBToLinear();
  matrix.compose(point.set(x,y,z),q,normal.set(a,b,d));nm.getNormalMatrix(matrix);
  for(let j=0;j<g.attributes.position.count;j++){
   point.fromBufferAttribute(g.attributes.position,j).applyMatrix4(matrix);
   normal.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(nm);
   out.pos.push(point.x,point.y,point.z);out.norm.push(normal.x,normal.y,normal.z);out.col.push(color.r,color.g,color.b)
  }
  for(const i of g.index.array)out.idx.push(k+i);
 }
 const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 function ball(n,c,x,y,z,w,h,d,rz=0,rx=0){shape(n,sph,c,x,y,z,w,h,d,Q(rx,0,rz))}
 function box(n,c,x,y,z,w,h,d,rz=0,ry=0){shape(n,rect,c,x,y,z,w,h,d,Q(0,ry,rz))}
 function seam(n,c,r,ps){
  for(let j=1;j<ps.length;j++){
   const a=new V(...ps[j-1]),v=new V(...ps[j]).sub(a),l=v.length();a.addScaledVector(v,.5);
   shape(n,rod,c,a.x,a.y,a.z,r,l,r,new T.Quaternion().setFromUnitVectors(unit,v.normalize()));
  }
 }
 // Each cross section specifies height, horizontal and sagittal radii,
 // and optional forward offset. X/Z contours face outward at angle zero.
 function form(node,c,rows,alter,steps=low?12:18){
  const verts=[],indices=[];
  for(let j=0;j<rows.length;j++){
   const [y,w,d,z=0]=rows[j];
   for(let i=0;i<steps;i++){
    const a=2*pi*i/steps,k=j*steps+i,l=j*steps+(i+1)%steps;
    const p=[w*Math.sin(a),y,z+d*Math.cos(a)];
    if(alter)alter(p,a,j);verts.push(...p);
    if(j)indices.push(k-steps,l-steps,k,l-steps,l,k);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
  shape(node,g,c)
 }
 // A complete tapered head with jaw, cheekbones, brow and eye sockets.
 ball(head,skin,0,.022,-.009,.050,.085,.051);
 const jaw=idx===1?1.08:.96;
 form(head,skin,[
  [-.009,.002,.006,.043],[-.004,.03,.036,.042],[.008,.046*jaw,.052,.034],
  [.023,.055*jaw,.067,.020],[.043,.062*jaw,.075,.013],[.068,.069,.084,.004],
  [.083,.073,.088,.001],[.104,.072,.088,-.001],[.12,.074,.09,-.001],
  [.14,.075,.089,-.005],[.17,.072,.086,-.009],[.197,.056,.067,-.011],
  [.217,.028,.041,-.011],[.222,0,0,-.01]
 ],p=>{
  if(p[2]<.025)return;
  const x=Math.abs(p[0]),y=p[1],gauss=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2));
  p[2]+=.005*gauss(.038,.082,.018,.02)-.005*gauss(.031,.105,.022,.01)+.002*gauss(.029,.121,.025,.009);
 },32);
 form(head,skin,[[.054,.002,.007,.083],[.061,.013,.015,.087],[.066,.012,.018,.092],[.074,.010,.016,.091],[.096,.008,.011,.087],[.122,.010,.007,.084],[.132,0,0,.08]]);
 // Articulate the lips and eyebrows without rebuilding the face.
 // The cadence is illustrative, not a transcription of a voice.
 const mouth=group(head,0,.037,.089),opening=group(mouth),lower=group(mouth),brows=group(head);
 mouth.name='Mouth';opening.name='Lip aperture';brows.name='Brows';
 ball(opening,0x371b20,0,-.004,.0008,.020,.006,.0022);
 ball(opening,0xe3d9c9,0,-.001,.002,.013,.0017,.001);
 ball(lower,lip,0,-.003,.0004,.018,.0038,.0028);
 for(const s of [-1,1]){
  ball(mouth,lip,.009*s,.002,0,.012,.0028,.0024,.15*s);
  seam(mouth,0x532a27,.0011,[[0,0,.002],[s*.015,.001,.0005],[s*.024,.004,-.004]]);
  ball(head,skin,.01*s,.063,.092,.008,.005,.008);
  ball(head,blush,.008*s,.060,.098,.003,.0017,.002);
  ball(head,skin,s*.072,.082,-.001,.012,.024,.014,-s*.15);
  ball(head,blush,s*.079,.083,.004,.006,.016,.008);
  ball(head,dark,s*.08,.088,.006,.008,.011,.008);
  ball(head,steel,s*.085,.088,.008,.004,.006,.006);
  const eye=group(eyes,.031*s,0,-.003);eye.rotation.y=.4*s;
  // The eyelids close independently of the brow arch.
  ball(eye,0xe5dad0,0,-.001,-.004,.015,.0055,.005);
  ball(eye,iris,0,0,0,.0056,.0055,.0019);
  ball(eye,0x1d191b,0,0,.0013,.0028,.0036,.001);
  ball(eye,0xfaffff,-.0016,.0012,.0021,.0013,.0012,.0007);
  seam(eye,hair,.0012,[[-s*.014,-.002,-.001],[-s*.006,.003,.0006],[s*.004,.004,.0002],[s*.015,0,-.001]]);
  seam(brows,hair,.0027,[[s*.015,.118,.089],[s*.028,.122,.085],[s*.04,.123,.078],[s*.052,.119,.068]]);
 }
 // Swept hairline, short curls or a tied-back bun.
 const cut=idx===1?.006:.012;
 function hairline(a){return .146-.098*(1-Math.cos(a))*.55+.012*Math.cos(2*a+.5)+.012*Math.sin(3*a)}
 const cap=[[.005,.049,.060,-.004],[0,.078,.094,-.006],[.13,.082,.1,-.007],[.42,.083,.098,-.009],[.69,.078,.089,-.009],[.87,.061,.071,-.009],[.965,.032,.037,-.009],[1,0,0,-.009]];
 function crown(p,a){const y=hairline(a);p[1]=y+(.222+cut-y)*p[1]}
 form(head,hair,cap,crown,32);
 for(let j=0;j<24;j++){
  const a=2*pi*j/24,sy=Math.sin(a),cz=Math.cos(a);
  if(idx===1){
   ball(head,j%3?hair:0x34251f,.068*sy,Math.max(.114,hairline(a))+.009,.084*cz-.007,.018,.016,.019);
   ball(head,hair,.052*sy,.201,.06*cz-.009,.019,.023,.019);
  }else{
   seam(head,j%3?hair:shine,.0012,cap.slice(2,-1).map(([f,w,d,z])=>{
    const u=a-.23*f,p=[w*Math.sin(u),f,d*Math.cos(u)+z];crown(p,u);return p;
   }));
  }
 }
 if(idx!==1){
  ball(head,hair,0,.133,-.093,.053,.051,.047);
  ball(head,shine,0,.125,-.102,.049,.038,.039);
  for(const s of [-1,1])ball(head,hair,.066*s,.131,.030,.009,.035,.022,.09*s);
 }else{
  // Beard follows the chin, jaw and sideburns.
  form(head,hair,[[-.011,0,0,.043],[-.007,.032,.039,.042],[.006,.053,.060,.03],
   [.021,.067,.073,.017],[.026,.071,.078,.012]],(p,a,j)=>{
    if(j<3)return;
    const h=Math.pow(Math.abs(Math.sin(a)),4);
    p[1]+=(j===3?.018:.056)*h;
    p[0]*=1+.095*h;p[2]+=.006*h;
   },32);
  for(const s of [-1,1])ball(head,hair,s*.011,.046,.087,.015,.004,.003,-s*.12);
 }
 // Flight coverall. Fabric panels, centre zip, shoulder tape and pockets.
 form(chest,suit,[[-.08,.137,.098],[-.01,.143,.102],[.03,.135,.098],[.076,.14,.103],[.13,.149,.106],[.2,.17,.115],[.258,.177,.123],[.33,.186,.123],[.37,.199,.111],[.413,.182,.086],[.446,.092,.071],[.45,.061,.054]],(p,a,j)=>{
  if(j<6)p[1]+=.006*Math.sin(a*4+j*2);
 });
 form(chest,fold,[[.424,.084,.077],[.442,.079,.068],[.468,.072,.061],[.468,.054,.053]]);
 form(chest,accent,[[.457,.076,.064],[.464,.074,.064]]);
 seam(chest,black,.005,[[0,-.012,.102],[0,.19,.115],[0,.28,.125],[0,.33,.125],[0,.436,.076]]);
 box(chest,steel,0,.316,.131,.008,.03,.006);
 for(const s of [-1,1]){
  box(chest,pocket,.09*s,.232,.1,.093,.077,.012,0,s*.29);
  box(chest,fold,.09*s,.265,.111,.099,.015,.009,0,s*.29);
  box(chest,light,.09*s,.266,.117,.071,.004,.004,0,s*.29);
  seam(chest,fold,.008,[[s*.11,.09,.075],[s*.129,.34,.092],[s*.15,.402,.06],[s*.16,.42,0],[s*.14,.38,-.078],[s*.11,.14,-.077]]);
  seam(chest,accent,.007,[[s*.045,.365,.113],[s*.12,.352,.094],[s*.187,.353,.065]]);
 }
 box(chest,black,-.078,.318,.112,.099,.035,.012,0,-.28);
 for(let j=0;j<8;j++)box(chest,light,-.113+j*.009,.319,.107+j*.0026,.005,j%3?.013:.008,.003);
 ball(chest,accent,.074,.316,.115,.032,.032,.008);
 ball(chest,dark,.074,.316,.118,.025,.025,.007);
 box(chest,light,.074,.316,.127,.035,.006,.003,.58);
 ball(chest,light,.075,.316,.126,.009,.009,.003);
 ball(body,suit,0,.013,0,.163,.117,.111);
 form(body,dark,[[.061,.164,.111],[.111,.154,.111]]);
 box(body,steel,0,.085,.114,.076,.042,.009);
 box(body,black,0,.085,.119,.043,.025,.006);
 const joints=[];
 for(const s of [-1,1]){
  const thigh=group(body,.091*s),calf=group(thigh,0,-.417),foot=group(calf,0,-.408);
  foot.name=s<0?'Left shoe':'Right shoe';
  const arm=group(chest,.196*s,.351),forearm=group(arm,0,-.276),hand=group(forearm,0,-.233);
  joints.push({s,thigh,calf,foot,arm,forearm,hand});
  form(thigh,suit,[[-.444,.061,.056],[-.39,.07,.066],[-.365,.077,.075],[-.338,.073,.074],[-.29,.077,.077],[-.15,.091,.105],[-.06,.093,.109],[.018,.088,.092],[.055,.067,.077]]);
  box(thigh,fold,.082*s,-.16,.01,.028,.137,.117);
  box(thigh,pocket,.092*s,-.163,.013,.021,.122,.113);
  box(thigh,fold,.102*s,-.123,.012,.007,.039,.119);
  box(thigh,accent,.107*s,-.123,.012,.005,.012,.087);
  ball(thigh,fold,0,-.409,.008,.073,.079,.076);
  ball(thigh,pocket,0,-.404,.063,.056,.069,.029);
  form(calf,suit,[[-.385,.058,.065],[-.31,.061,.064],[-.294,.067,.067],[-.274,.057,.061],[-.18,.063,.084,-.012],[-.122,.071,.084,-.014],[-.05,.065,.066],[0,.068,.063]]);
  form(calf,dark,[[-.377,.067,.078],[-.28,.066,.077],[-.269,.062,.073]]);
  form(calf,accent,[[-.29,.067,.078],[-.277,.067,.077]]);
  ball(foot,boot,0,-.016,.038,.067,.063,.131);
  ball(foot,black,0,-.046,.101,.066,.027,.069);
  box(foot,black,0,-.07,.038,.129,.028,.238);
  box(foot,boot,0,-.04,.022,.133,.041,.202);
  for(let j=0;j<4;j++)box(foot,black,0,.035-j*.009,.054+j*.014,.093,.008,.013);
  ball(arm,suit,0,0,0,.069,.067,.076);
  form(arm,suit,[[-.28,.049,.048],[-.257,.055,.055],[-.238,.051,.057],[-.211,.06,.059],[-.139,.064,.07],[-.053,.069,.073],[0,.068,.071],[.035,.043,.055]]);
  form(arm,accent,[[-.059,.071,.075],[-.031,.071,.075]]);
  box(arm,dark,.057*s,-.123,.004,.02,.09,.089);
  box(arm,accent,.069*s,-.105,.004,.004,.022,.071);
  box(arm,light,.069*s,-.124,.004,.004,.014,.071);
  ball(forearm,suit,0,0,0,.054,.055,.055);
  form(forearm,suit,[[-.22,.039,.036],[-.19,.041,.042],[-.18,.048,.046],[-.166,.043,.042],[-.087,.052,.061],[-.054,.056,.062],[0,.051,.055]]);
  form(forearm,fold,[[-.235,.038,.039],[-.195,.044,.046],[-.185,.044,.046]]);
  if(s===-1){
   box(forearm,black,-.036,-.2,0,.023,.052,.063);
   box(forearm,0xabf5f8,-.05,-.2,0,.008,.028,.038);
  }
  // The neutral palm faces inward. Turn the wrist for the wave.
  ball(hand,skin,0,-.035,0,.026,.056,.043);
  for(let j=0;j<4;j++){
   const z=.028-.018*j;
   ball(hand,skin,-.006*s,-.095+Math.abs(j-1)*.006,z,.010,.042,.011,-.19*s);
   ball(hand,skin,-.019*s,-.126+Math.abs(j-1)*.011,z,.009,.020,.010,-.57*s);
  }
  ball(hand,skin,-.019*s,-.051,.038,.014,.039,.016,-.39*s,-.4);
 }
 for(const [parent,b] of batches){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
  g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
  g.setIndex(b.idx);
  const mesh=new T.Mesh(g,mat);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 }
 batches.clear();
 const height=[.995,1.033,.978][idx];
 root.scale.set(height,height,height);
 function pose({t=0,walk=0,cycle=0,gesture='idle',look=0,talking=false,attentive=false,slope=0,seated=false}={}){
  const phase=cycle*pi*2,step=Math.sin(phase),breath=Math.sin(2.55*t+idx),wave=gesture==='wave',work=gesture==='work';
  const blink=(t+.871*number)%4.14;
  eyes.scale.y=1-.965*Math.max(0,1-Math.abs(blink-.13)/.096);
  const pulse=talking?Math.max(0,.43+.26*Math.sin(25.8*t)+.19*Math.sin(36*t+idx)+.17*Math.sin(6*t)):0;
  const nod=talking?.048*Math.sin(7.2*t+idx):0;
  opening.scale.y=.06+pulse;lower.position.y=-.0082*pulse;
  mouth.scale.x=1-.18*pulse+(wave?.075:0);
  brows.position.y=(attentive?.00185:0)+.003*pulse+(wave?.0022:0);
  brows.rotation.z=attentive?.019*Math.sin(t*.92+number):0;
  head.rotation.set((work?.28:.03*breath)+nod-(attentive?.021:0),look+(attentive?.018:.052)*Math.sin(.98*t+idx),.026*Math.sin(1.3*t),'YXZ');
  head.position.y=.48+.0018*breath;
  body.position.x=.018*Math.sin(phase+.6)*walk;
  body.rotation.y=-.085*step*walk;
  chest.rotation.set(.041*walk+.025*Number(work)+.005*breath,.155*step*walk,.009*breath-.017*step*walk);
  if(seated){
   // Pressure seat, cushion top at 0.647 m. Keep the pelvis on the
   // same support as suit size varies. Hands rest just above the lap.
   const side=idx===0?-1:1;
   body.position.set(0,.647/height+.103,0);
   chest.rotation.set(.19+.016*breath,.1*side,-.135*side);
   head.rotation.x+=.043;
   for(const {s,thigh,calf,foot,arm,forearm,hand} of joints){
    thigh.rotation.x=-1.47;calf.rotation.x=1.25;foot.rotation.x=.22;
    arm.rotation.set(-.10,0,.146*s);
    forearm.rotation.set(-1.18,-s*.23,-s*.34);
    hand.rotation.set(.19,s*.18,-s*.18);
   }
   return
  }
  // Anchor the stance foot on the ramp. When the hatch is low, the
  // compressed height of the figure changes the slope in local space.
  const grade=Math.tan(slope)*height/root.scale.y,pitch=Math.atan(grade);
  const stance=.56,travel=1.14*stance/height,ankle=.084/Math.cos(pitch);
  if(grade)body.rotation.y=0;
  body.position.y=.823+ankle-walk*(.035+.019*Math.cos(phase*2)+.15*Math.abs(grade));
  for(const joint of joints){
   const u=(cycle+(joint.s===1?.5:0))%1,f=(u-stance)/(1-stance);
   joint.z=walk*travel*(u<stance?.5-u/stance:f*f*(3-2*f)-.5);
   joint.lift=u<stance?0:Math.sin(pi*f)*walk;
   joint.floor=ankle+joint.z*grade+.113*joint.lift;
   body.position.y=Math.min(body.position.y,joint.floor+Math.sqrt(.824**2-joint.z**2));
  }
  for(const {s,thigh,calf,foot,arm,forearm,hand,z,lift,floor} of joints){
   const swing=z*2/travel,drop=body.position.y-floor;
   const bend=Math.acos(T.MathUtils.clamp((drop*drop+z*z-.417**2-.408**2)/(2*.417*.408),-1,1));
   thigh.rotation.x=Math.atan2(-z,drop)-Math.atan2(.408*Math.sin(bend),.417+.408*Math.cos(bend));
   calf.rotation.x=bend;foot.rotation.x=-thigh.rotation.x-bend-pitch+.19*lift;
   const greeting=wave&&s===1;
   arm.rotation.set(work?-.58:greeting?-.23:.39*swing+.018*breath,0,
    s*(greeting?1.23:work?.28:.094+.015*Math.sin(1.71*t+idx)),'ZXY');
   forearm.rotation.set(greeting?-.28:work?-1:-.21-Math.max(0,-swing)*.21,0,greeting?1.75+.22*Math.sin(t*6):work?-s*.29:0,'ZXY');
   hand.rotation.set(0,greeting?H:work?s*.27:0,greeting?.16*Math.sin(t*6):0);
   if(talking&&!greeting&&!work&&s===1){
    arm.rotation.x=-.22+.056*breath;arm.rotation.z=.24;
    forearm.rotation.set(-1.19+nod*3,-.23,-.06);
    hand.rotation.set(.17+nod,.72,.28);
   }
  }
 }
 pose();
 return {root,pose};
}
