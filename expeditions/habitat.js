// A walkable, conceptual field station. Distances are metres in a Y-up local
// frame. Each moving part is batched separately so it can be animated cheaply.
function makeHabitat(env){
 const {scene,id,low,addSpot,block,camera}=env,T=THREE,pi=Math.PI,H=pi/2,V=T.Vector3;
 const base=new T.Group(),rover=new T.Group(),gates=[],indicators={},wheels=[];
 scene.add(base,rover);
 const lunar=id==='moon',red=id==='mars', name=({moon:'ARTEMIS',mars:'ARES',mercury:'CALORIS',pluto:'TOMBAUGH',titan:'KRAKEN',europa:'CONAMARA',enceladus:'TIGER'})[id]||'OUTPOST';
 const title=name+'   /   01',accent=red?'#f1a43d':'#f47532';
 const stand={airlock:[0,6.1],hatch:[0,-2],command:[1.6,-4.2],lab:[-9.6,-4],greenhouse:[9.3,-4],oxygen:[8,-4.1],crew:[0,-12],medical:[0,-12],power:[14,9.3],antenna:[-15,4.3],rover:[-3.2,9]};
 const spot=(key,label,x,y,z)=>addSpot(key,label,x,y,z,key==='lander'?4.2:key==='rover'?3.5:3.2);
 let seed=928003;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // Reuse geometry and instance colours. A standard portion of each material
 // is baked in for fill from the station's diffuse light strips.
 const paint=new T.MeshStandardMaterial({roughness:.65,metalness:.18,emissive:0x030406});
 const lamp=new T.MeshBasicMaterial({toneMapped:false});
 const glass=new T.MeshBasicMaterial({color:0x355476,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 const white='#d8d7d0',pale='#a9b1b8',blue='#304457',steel='#73808c',dark='#303842',rubber='#161c22',black='#080e14',ochre='#c19154',teal='#179c9b',ice='#c8f4ff',warm='#ffeac3',orange='#ffac45',green='#78ffd3';
 const geom={b:new T.BoxGeometry(1,1,1),c:new T.CylinderGeometry(1,1,1,low?12:24),s:new T.SphereGeometry(1,low?10:18,low?7:12),p:new T.PlaneGeometry(1,1)};
 function batch(root){
  const groups=new Map();
  function push(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,mat=paint){
   const key=shape+'_'+mat.id;
   if(!groups.has(key))groups.set(key,{shape,mat,list:[]});
   const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
   const matrix=new T.Matrix4().compose(new V(x,y,z),q,new V(w,h,d));
   groups.get(key).list.push([matrix,new T.Color(color).convertSRGBToLinear()]);
  }
  function box(x,y,z,w,h,d,col,...args){push('b',x,y,z,w,h,d,col,...args)}
  function cyl(x,y,z,r,h,col,rx,ry,rz,mat){push('c',x,y,z,r,h,r,col,rx,ry,rz,mat)}
  function orb(x,y,z,w,h,d,col,...args){push('s',x,y,z,w,h,d,col,...args)}
  function glow(x,y,z,w,h,d,col,rx,ry,rz){box(x,y,z,w,h,d,col,rx,ry,rz,lamp)}
  function rod(x,y,z,X,Y,Z,r,col){
   const v=new V(X-x,Y-y,Z-z),len=v.length();
   cyl((x+X)/2,(y+Y)/2,(z+Z)/2,r,len,col,new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));
  }
  function finish(){
   for(const {shape,mat,list} of groups.values()){
    const mesh=new T.InstancedMesh(geom[shape],mat,list.length);
    list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    mesh.receiveShadow=mesh.castShadow=!mat.isMeshBasicMaterial;
    mesh.frustumCulled=false;root.add(mesh);
   }
  }
  return {box,cyl,orb,rod,glow,finish,push};
 }
 const main=batch(base),{box,cyl,orb,rod,glow}=main;
 function material(w,h,draw,lit=false){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  return lit?new T.MeshBasicMaterial({map}):new T.MeshStandardMaterial({map,roughness:.67,metalness:.12});
 }
 const cells=material(256,256,c=>{
  c.fillStyle='#141b2a';c.fillRect(0,0,256,256);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   c.fillStyle='hsl('+(224+rand()*10)+',40%,'+(19+rand()*17)+'%)';c.fillRect(i*32+1,j*32+1,30,30);
   c.fillStyle='#8c92a1';c.fillRect(i*32+16,j*32+1,1,30);
  }
 });
 const deck=material(256,256,c=>{
  c.fillStyle='#68757c';c.fillRect(0,0,256,256);c.fillStyle='#232c34';c.fillRect(0,0,256,4);c.fillRect(0,0,4,256);
  c.fillStyle='#36404b';for(let i=8;i<250;i+=8)c.fillRect(7,i,245,3);
  for(let i=12;i<256;i+=116){c.fillStyle='#808e92';c.fillRect(i-4,2,9,254);c.fillStyle='#333d48';c.fillRect(i-2,11,4,4);c.fillRect(i-2,239,4,4)}
 });
 const warning=material(512,64,c=>{
  c.fillStyle='#2a2827';c.fillRect(0,0,512,64);c.fillStyle='#eeac3a';c.transform(1,0,-.6,1,0,0);
  for(let x=0;x<565;x+=64)c.fillRect(x,0,32,64);
 });
 const foil=material(256,256,c=>{
  c.fillStyle='#be8a3c';c.fillRect(0,0,256,256);
  for(let i=0;i<1500;i++){
   const x=rand()*256,y=rand()*256;c.fillStyle='hsla('+(34+rand()*12)+',79%,'+(15+rand()*74)+'%,.46)';
   c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*30-15,y+rand()*50-25);c.lineTo(x+rand()*30-15,y+rand()*24-12);c.fill();
  }
 });
 function sign(text,x,y,z,w,h,ry=0,light=false){
  const mat=material(512,96,(c,W,L)=>{
   c.fillStyle=light?'#e6e7df':'#13212e';c.fillRect(0,0,W,L);
   c.fillStyle=accent;c.fillRect(0,0,14,L);
   c.fillStyle=light?'#17202b':'#d8ebf4';c.textAlign='center';c.textBaseline='middle';c.font='bold 48px sans-serif';c.fillText(text,261,51,459);
  },true);
  main.push('p',x,y,z,w,h,1,'#fff',0,ry,0,mat);
 }
 function screen(label,x,y,z,w,ry=0,kind=0){
  box(x,y,z,w*1.08,w*.69,.11,black,0,ry);
  const mat=material(512,320,(c,W,L)=>{
   c.fillStyle='#071822';c.fillRect(0,0,W,L);
   const a=kind%2?'#fcb268':'#6ddde9';
   c.fillStyle=a;c.fillRect(16,19,8,20);c.fillStyle='#e3ecf1';c.font='600 19px monospace';c.fillText(label,38,36,400);
   c.strokeStyle='#203946';c.lineWidth=1;
   for(let i=14;i<500;i+=22){c.beginPath();c.moveTo(i,56);c.lineTo(i,288);c.stroke()}
   for(let i=56;i<=296;i+=22){c.beginPath();c.moveTo(14,i);c.lineTo(498,i);c.stroke()}
   if(kind===0){
    c.strokeStyle=a;c.lineWidth=1.2;
    for(let j=-4;j<5;j++){c.beginPath();c.ellipse(151,172,Math.max(1,27*Math.abs(j)),108,.3,0,pi*2);c.stroke()}
    for(let j=-3;j<=3;j++){c.beginPath();c.ellipse(151+j*8,172-j*26,Math.sqrt(108*108-26*26*j*j),8,.3,0,2*pi);c.stroke()}
    c.strokeStyle='#ffba6d';c.lineWidth=3;c.beginPath();c.ellipse(151,172,145,39,-.58,0,pi*2);c.stroke();
   }else{
    for(let j=0;j<3;j++){
     c.strokeStyle=[a,'#cee6ed','#89dba4'][j];c.lineWidth=2;c.beginPath();
     for(let i=20;i<294;i++)c.lineTo(i,90+j*78+Math.sin(i*.067)*5+Math.sin(i*.08)*27*Math.pow(Math.cos(i*.048),14)+rand()*5);c.stroke();
    }
   }
   for(let j=0;j<10;j++){c.fillStyle='#517181';c.fillRect(327,72+j*21,150,4);c.fillStyle=j===4?'#fff':a;c.fillRect(327,72+j*21,25+j*9+rand()*27,4)}
  },true);
  main.push('p',x+.061*Math.sin(ry),y,z+.061*Math.cos(ry),w,w*.625,1,'#fff',0,ry,0,mat);
 }
 function status(key,x,y,z,ry=0){
  const led=new T.Mesh(geom.b,new T.MeshBasicMaterial({color:orange}));
  led.scale.set(.19,.036,.052);led.position.set(x,y,z);led.rotation.y=ry;base.add(led);indicators[key]=led;
 }
 // Pressure hulls with shared passageways, external ribs and liner panels.
 function room(x,z,w,d,h,ports,window=false){
  const left=x-w/2,right=x+w/2,front=z+d/2,back=z-d/2;
  function wall(ax,az,bx,bz){
   block(Math.min(ax,bx)-.115,Math.min(az,bz)-.115,Math.max(ax,bx)+.115,Math.max(az,bz)+.115);
   const W=Math.abs(bx-ax)+.23,D=Math.abs(bz-az)+.23,X=(ax+bx)/2,Z=(az+bz)/2;
   if(az===front&&bz===front&&window){
    box(X,.49,Z,W,.98,D,white);box(X,h-.48,Z,W,.96,D,white);
    box(X,(h-.96+.98)/2,Z,W,h-1.9,D*.22,'#fff',0,0,0,glass);
    for(let i=0;i<=4;i++){
     const xx=ax+(bx-ax)*i/4;
     box(xx,h/2,Z,.17,h-.14,.26,dark);
     box(xx,h/2,Z+.05,.108,h,.26,pale);
    }
    for(const Y of [.96,h-.95])box(X,Y,Z,W,.095,D+.09,dark);
   }else box(X,h/2,Z,W,h,D,white);
   for(const [Y,color,r] of [[.21,dark,.12],[.43,accent,.085],[h-.44,blue,.09],[h-.2,steel,.08]])box(X,Y,Z,W+.05,r,D+.05,color);
  }
  for(const [side,A,B,C,alongX] of [['n',left,right,back,true],['s',left,right,front,true],['w',back,front,left,false],['e',back,front,right,false]]){
   const seg=(a,b)=>alongX?wall(a,C,b,C):wall(C,a,C,b);
   if(!ports.includes(side)){seg(A,B);continue}
   const k=(A+B)/2;
   seg(A,k-1.26);seg(k+1.26,B);
   function trim(s,y,w,h,d,col,angle=0){
    if(alongX)box(k+s,y,C,w,h,d,col,0,0,angle);
    else box(C,y,k+s,w,h,d,col,0,-H,angle);
   }
   trim(0,(2.49+h)/2,2.7,h-2.49,.26,white);
   if(side==='s'||side==='w'||x===0&&z===-4){
    trim(0,2.54,2.65,.2,.37,blue);
    trim(0,2.415,1.63,.05,.42,ice);
    for(const i of [-1,1]){
     trim(i*1.19,1.26,.17,2.55,.37,blue);
     trim(i*1.09,1.18,.05,1.63,.39,accent);
     trim(i*.99,2.32,.18,.57,.37,blue,i*.78);
    }
   }
  }
  box(x,.005,z,w,.08,d,steel);
  for(let i=left+.5;i<right;i++)for(let j=back+.5;j<front;j++)box(i,.062,j,.991,.024,.991,'#fff',0,0,0,deck);
  box(x,h+.08,z,w+.38,.18,d+.38,dark);
  // Curved roof formed from intersecting pressure shells and structural straps.
  orb(x,h+.13,z,w*.53,.8,d*.53,white);
  for(let i=left+.41;i<right;i+=1.2){
   box(i,h-.08,z,.08,.26,d+.55,steel);
   box(i,h-.23,z,.025,.18,d-.2,blue);
  }
  for(const i of [-1,1]){
   const X=x+i*(w*.5-.6);
   for(const j of [-1,1])rod(X+j*.09,h-.31,back+.2,X+j*.09,h-.31,front-.2,.055,steel);
   box(X,h-.36,z,.36,.09,d-.3,dark);
   for(let j=back+1;j<front;j+=2)glow(X,h-.42,j,.19,.047,1.7,ice);
   if(!ports.includes('s'))rod(left,.69,front+.165,right,.69,front+.165,.044,pale);
  }
  for(let i=left;i<=right+.01;i+=2){
   if(ports.includes('s')&&Math.abs(i-x)<1.24)continue;
   box(i,h/2,front+.17,.14,h+.08,.18,pale);
   box(i,.26,front+.22,.24,.52,.28,steel);
   box(i,h-.46,front+.24,.15,.42,.15,dark);
   if(i!==x||!ports.includes('s'))glow(i,h-.51,front+.325,.09,.18,.06,ice);
  }
 }
 room(0,-4,8,8,3.65,'news');
 room(-8.5,-4,9,6,3.12,lunar?'en':'e',true);
 room(8.5,-4,9,6,3.12,'w',true);
 room(0,-12,6,8,3.13,'s');
 sign('02    /    FIELD LAB',-8.5,2.65,-.721,3.25,.53);
 sign('03    /    BIOSPHERE',8.5,2.65,-.721,3.25,.53);
 sign('04    /    CREW',0,2.88,-7.764,2.45,.42);
 // Command room cupola, micrometeoroid protection and external piping.
 cyl(0,4.46,-4,2.48,.34,steel);cyl(0,4.74,-4,2.29,.34,blue);
 cyl(0,5,-4,2.39,.18,white);orb(0,5.12,-4,2.18,.59,2.18,white);
 for(let i=0;i<24;i++){const a=i*pi/12;box(Math.sin(a)*2.3,4.78,-4+Math.cos(a)*2.3,.045,.4,.08,steel,0,a)}
 for(const x of [-11,-6,6,11]){
  box(x,3.66,-3.75,2,.58,2,steel);
  for(let j=0;j<14;j++)box(x-.92+.14*j,4,-3.75,.081,.3,2,pale);
  for(const Y of [3.84,3.99])rod(x,Y,-2.68,x,Y,-1,.064,dark);
  rod(x,3.88,-1,x,2.97,-.76,.075,dark);
 }
 for(const x of [-3.36,3.36]){
  for(let i=0;i<2;i++){
   const X=x+Math.sign(x)*i*.31;
   cyl(X,1.72,.26,.108,3.44,steel);
   for(let j=0;j<6;j++)cyl(X,.36+j*.5,.26,.124,.062,white);
  }
  box(x,2.26,.44,.6,.62,.3,blue);
  for(let j=-1;j<2;j++)glow(x+j*.15,2.28,.6,.09,.34,.02,ice);
 }
 // Airlock tunnel. One side cycles at a time, while the opposite side stays sealed.
 block(-1.81,-.14,1.81,3.57);
 for(let i=0;i<4;i++){
  const z=.41+i*.8;
  cyl(0,1.59,z,1.68,.81,white,H);
  cyl(0,1.59,z+.37,1.73,.09,i===2?accent:steel,H);
 }
 for(let j=0;j<2;j++){
  const z=j?-.17:3.41,s=j?-1:1;
  for(const [r,d,c] of [[1.68,0,blue],[1.53,.08,pale],[1.45,.117,dark],[1.38,.14,rubber]])cyl(0,1.42,z+d*s,r,.11,c,H);
  for(let i=0;i<28;i++){
   const a=pi*2*i/28;
   cyl(Math.sin(a)*1.58,1.42+Math.cos(a)*1.58,z+.069*s,.041,.048,black,H);
  }
  for(const sign of [-1,1]){
   const g=new T.Group();base.add(g);g.position.set(0,1.32,z+.26*s);gates.push({g,sign,key:j?'hatch':'airlock'});
   const leaf=batch(g);
   leaf.box(sign*.51,0,0,.998,2.39,.12,pale);
   leaf.box(sign*.475,.07,.07*s,.73,1.91,.06,white);
   leaf.box(sign*.51,.18,.13*s,.96,.25,.046,accent);
   leaf.box(sign*.25,.5,.13*s,.31,.3,.078,dark);
   leaf.box(sign*.25,.5,.18*s,.23,.22,.045,blue);
   for(let k=0;k<6;k++)leaf.box(sign*.47,-.68+k*.062,.13*s,.48,.026,.026,steel);
   leaf.finish();
   box(sign*1.12,1.34,z+.21*s,.245,2.31,.34,dark);
   glow(sign*1.11,1.37,z+.397*s,.061,1.64,.03,ice);
  }
  box(0,2.69,z+.29*s,2.18,.33,.26,dark);
  sign(j?'EVA    /    01':title,0,2.69,z+.428*s,1.93,.31,j?pi:0);
  main.push('p',0,.175,z+.391*s,2.1,.161,1,'#fff',0,j?pi:0,0,warning);
 }
 for(let j=0;j<7;j++){
  const z=4.04+.8*j;
  box(0,.067,z,2.35,.095,.778,'#fff',0,0,0,deck);
  for(const i of [-1,1]){
   box(i*1.1,.125,z,.049,.01,.76,accent);
   if(j%2===0)glow(i*1.17,.134,z,.066,.032,.19,warm);
  }
 }
 spot('airlock','Cycle airlock',0,1.54,3.64);
 spot('hatch','Suit up & exit',0,1.43,-.48);
 // Small interactive devices share one colour convention across modules.
 function rack(x,z,ry,type){
  const c=Math.cos(ry),s=Math.sin(ry),W=1.18;
  function cube(u,y,v,w,h,d,color,lamp=false){
   (lamp?glow:box)(x+u*c+v*s,y,z+v*c-u*s,w,h,d,color,0,ry);
  }
  cube(0,1.48,0,W,2.8,.61,blue);
  for(const i of [-1,1])cube(i*.536,1.46,.275,.084,2.68,.12,pale);
  for(let j=0;j<5;j++){
   const y=.456+j*.49;
   cube(0,y,.325,.92,.45,.071,j===3?steel:white);
   cube(.06,y+.102,.37,.68,.114,.028,rubber);
   if(type===1){
    for(let i=-2;i<3;i++)cube(i*.138,y+.102,.389,.11,.021,.012,i===1?orange:green,true);
   }else cube(.12,y+.073,.389,.47,.047,.025,steel);
   cube(-.3,y-.099,.369,.14,.031,.025,j%3===0?accent:blue);
  }
 }
 // Flight operations, communications console and instrument trolley.
 for(const i of [-1,1]){
  const X=2.68*i;
  block(X-1.18,-7.88,X+1.18,-6.46);
  box(X,.51,-7.23,2.17,.92,.99,blue);
  box(X,1,-7.12,2.38,.12,1.27,pale);
  box(X,1.066,-6.84,1.46,.029,.41,rubber);
  for(let j=-7;j<=7;j++)for(let k=0;k<3;k++)box(X+.085*j,1.087,-6.945+.095*k,.074,.021,.071,j===6&&k===1?accent:steel);
  for(let j=0;j<6;j++)glow(X+.86,1.09,-7.03+j*.078,.11,.03,.04,j===4?orange:green);
  for(let j=-1;j<2;j++)box(X+j*.73,.61,-6.71,.66,.6,.057,steel);
  box(X,1.53,-7.77,1.1,1.2,.12,dark);
  screen(i===1?'ORBIT   /   RELAY':'CREW   /   TELEMETRY',X,1.84,-7.6,2.07,0,i===1?0:1);
 }
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  rack(s*3.47,-1.12,-H*s,1);
  block(s===1?3:-3.9,-1.88,s===1?3.9:-3,-.48);
  box(s*2.72,.64,-.33,.95,1.1,.33,pale);
  sign(i?'03   /   BIO':'02   /   LAB',s*3.75,2.92,-4,2.16,.41,-s*H);
  for(const [w,d] of [[.05,4.6],[.014,4.24]]){
   const q=w<.02?1.22:1.11;
   box(s*q,.079,-4,w,.009,d,orange);
   box(s*2.62,.079,-4+s*q,2.76,.009,w,orange);
  }
 }
 for(let i=0;i<4;i++)glow(0,3.38,-.98-i*2,.48,.08,1.58,warm);
 status('command',2.06,1.18,-7.37);
 spot('command','Mission control',2,1.57,-6.48);
 // Geology clean bench, core samples, manipulator arm and microscope.
 block(-12.89,-6.88,-10.94,-1.17);
 if(lunar){block(-10.94,-6.86,-9.77,-5.82);block(-7.23,-6.86,-5.03,-5.82)}
 else block(-10.94,-6.86,-5.03,-5.82);
 box(-11.92,.51,-4,1.68,.93,5.47,blue);
 box(-11.91,1.02,-4,1.85,.13,5.5,white);
 for(let j=0;j<6;j++){
  const Z=-6.21+j*.88;
  box(-11.06,.56,Z,.06,.68,.803,pale);
  box(-11.011,.77,Z,.036,.045,.42,dark);
 }
 screen('SPECTROMETER',-12.61,1.9,-4.63,1.91,H,1);
 sign('CORE STORAGE',-12.79,2.58,-2.16,1.5,.26,H);
 rack(-6,-6.43,0,1);if(!lunar)rack(-7.35,-6.43,0,0);
 for(let j=0;j<(lunar?1:3);j++){
  const x=-10.37+j*.94;
  cyl(x,1.29,-6.39,.364,1.91,pale);orb(x,2.22,-6.39,.36,.22,.36,steel);
  for(const y of [.57,1.14,2.07])cyl(x,y,-6.39,.379,.084,j===1?accent:blue);
  cyl(x,2.46,-6.39,.096,.22,steel);
  rod(x,2.52,-6.39,x+.28,2.52,-6.66,.042,steel);
 }
 for(let j=0;j<8;j++){
  const x=-11.47-(j%2)*.26,z=-2.17+Math.floor(j/2)*.23;
  cyl(x,1.25,z,.09,.31,j%2?ochre:pale);cyl(x,1.23,z,.092,.136,white);cyl(x,1.43,z,.095,.071,j===0?accent:steel);
 }
 cyl(-11.62,1.136,-4,.34,.092,dark);cyl(-11.62,1.19,-4,.3,.046,steel);
 orb(-11.62,1.29,-4,.23,.121,.18,red?'#994c2e':'#5d5653',.2,.8,-.1);
 rod(-12.15,1.09,-3.68,-12.15,1.62,-3.68,.075,steel);
 rod(-12.15,1.62,-3.68,-11.62,1.79,-4,.089,white);
 cyl(-11.62,1.666,-4,.123,.3,rubber);cyl(-11.62,1.527,-4,.106,.045,ice,0,0,0,lamp);
 for(const y of [1.45,2.01,2.46]){
  box(-12.52,y,-2.1,.52,.058,1.5,pale);glow(-12.28,y-.038,-2.1,.041,.025,1.35,ice);
 }
 status('lab',-10.975,1.01,-4,H);
 spot('lab','Sample bench',-11,1.44,-4);
 // A cut-and-cover vault behind the field laboratory. The pressure floor
 // remains continuous with the lab, with excavated regolith piled overhead.
 const systems={},livePanels=[];
 function panel(key,x,y,z,w,ry,title,ready,running){
  const mat=material(512,256,()=>{},true),ctx=mat.map.image.getContext('2d');
  main.push('p',x,y,z,w,w/2,1,'#fff',0,ry,0,mat);
  let last=-1;
  livePanels.push(t=>{
   const on=systems[key],stage=on?1+Math.floor(4*t):0;
   if(stage===last)return;
   last=stage;
   ctx.fillStyle='#071421';ctx.fillRect(0,0,512,256);
   ctx.font='bold 23px monospace';ctx.fillStyle='#9cbbd2';ctx.fillText(title,24,44,460);
   ctx.fillStyle=on?'#86f1c8':'#ffc878';ctx.font='bold 39px monospace';ctx.fillText(on?running:ready,24,111,460);
   for(let j=0;j<32;j++){
    const level=on?12+57*(.5+.5*Math.sin(j*.31-t*4))**2:4;
    ctx.fillStyle=j%4?'#325569':'#7898a9';ctx.fillRect(25+j*14.6,215,8,7);
    ctx.fillStyle=on?'#78c9e1':'#535f6a';ctx.fillRect(25+j*14.6,205-level,8,level);
   }
   mat.map.needsUpdate=true
  })
 }
 if(lunar){
  room(-8.5,-12,9,10,3.51,'s');
  block(-16,-20,-13.05,-7.49);block(-3.95,-20,-3.21,-7.49);block(-13,-20,-4,-17.05);
  // Dress the buried roof with broken aggregate. The floor is not a
  // natural cave and no location for a real excavation is implied.
  const span=low?48:90,cover=new T.PlaneGeometry(1,1,span,span),pts=cover.attributes.position,colors=[];
  for(let j=0;j<pts.count;j++){
   const u=(j%(span+1))/span,v=Math.floor(j/(span+1))/span;
   const x=-16+12.79*u,z=-7.32-12.68*v;
   // The south edge joins the roof, never closing the tunnel into the lab.
   const edge=Math.min(1,(x+16)/2.4,(-3.21-x)/.65,(20+z)/2.6);
   const grain=rand()-.5,h=5.26+.14*Math.sin(x*2+z)+grain*.26-.99*Math.max(0,1-(-7.32-z)/1.14);
   const value=.22+.105*grain;
   pts.setXYZ(j,x,-.06+(h+.06)*Math.max(0,edge),z);
   colors.push(value,value,value*1.08)
  }
  cover.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  cover.computeVertexNormals();
  const berm=new T.Mesh(cover,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:T.DoubleSide}));
  berm.castShadow=berm.receiveShadow=true;base.add(berm);
  sign('05  /  ICE VAULT',-8.5,2.762,-6.81,2.27,.39);
  sign('02  /  FIELD LAB',-8.5,2.778,-7.18,2.27,.39,pi);
  sign('WATER  /  05',-8.5,2.73,-16.76,3.2,.43);
  block(-12.88,-16.85,-11.14,-8.2);block(-5.85,-16.85,-4.1,-8.2);
  block(-11.16,-16.85,-5.84,-14.94);
  // A vacuum oven, transfer pipe, cold trap and isolated storage bay.
  for(const s of [-1,1]){
   const X=-8.5+3.54*s;
   for(let i=0;i<5;i++){
    const z=-9-i*1.56;
    cyl(X,.24,z,.57,.34,dark);cyl(X,1.36,z,.525,1.88,s<0?steel:teal);
    orb(X,2.276,z,.52,.31,.52,pale);orb(X,.477,z,.52,.22,.52,pale);
    for(let b=0;b<3;b++)cyl(X,.66+b*.689,z,.543,.088,b===1?(s<0?accent:blue):white);
    cyl(X,2.58,z,.137,.213,steel);
    rod(X,2.64,z,X,2.64,z-1.57,.068,pale);
    box(X-s*.52,1.42,z,.11,.43,.49,rubber);
    for(let n=0;n<5;n++)glow(X-s*.58,1.27+n*.064,z,.02,.039,.28,n<3?(s>0?green:orange):steel);
   }
   for(let i=0;i<5;i++){
    const z=-8.37-i*1.7;
    box(-8.5,3.26,z,8.77,.16,.15,blue);
    glow(-8.5,3.155,z,3.56,.036,.11,warm);
    glow(-8.5+s*1.34,.08,z,.038,.009,1.47,s<0?orange:ice);
   }
   for(const x of [-8.5+s*1.69,-8.5+s*2.2])rod(x,3.01,-7.33,x,3.01,-16.37,.066,s<0?accent:steel);
   const x=-8.5+s*1.922;
   cyl(x,.44,-15.99,.78,.71,blue);cyl(x,1.51,-15.99,.657,1.44,steel);
   for(let i=0;i<9;i++)cyl(x,.862+i*.153,-15.99,.717,.063,s<0?ochre:teal);
   cyl(x,2.221,-15.99,.709,.19,white);
   orb(x,2.32,-15.99,.65,.242,.65,pale);
   rod(x,2.51,-15.99,x,2.83,-15.99,.103,rubber);
   rod(x,2.82,-15.99,-8.5,2.82,-15.99,.096,steel);
   sign(s<0?'01  /  OVEN':'02  /  TRAP',x,1.67,-15.24,1.21,.237);
  }
  box(-8.5,.55,-15.89,2.32,.98,1.56,blue);
  box(-8.5,1.06,-15.89,2.49,.08,1.64,white);
  box(-8.5,1.76,-16.04,2.238,1.14,.179,rubber);
  panel('vault',-8.5,1.76,-15.933,2.12,0,'VOLATILE RECOVERY','AWAITING CORE','FROST STORED');
  for(let n=0;n<14;n++)box(-9.33+n*.127,1.122,-15.374,.101,.037,.096,n===11?accent:dark);
  status('vault',-8.5,.82,-15.1,0);
  stand.vault=[-8.5,-12.1];
  spot('vault','Ice processing vault',-8.5,1.58,-15.03);
 }

 // Two decks of hydroponic trays and a recirculating water manifold.
 block(10.77,-6.8,12.96,-1.2);
 block(5.25,-6.92,10.77,-5.9);
 function planter(X,Z,side){
  const s=side?1:0;
  for(const h of [.42,1.38]){
   box(X,h,Z,side?1.39:4.37,.21,side?5.2:.74,pale);
   box(X,h+.128,Z,side?1.23:4.27,.075,side?5.04:.62,dark);
   for(let j=0;j<13;j++)for(let k=0;k<1+s;k++){
    const x=side?X-.32+k*.62:X-1.95+j*.327,z=side?Z-2.3+j*.38:Z;
    cyl(x,h+.24,z,.116,.19,blue);
    for(let a=0;a<6;a++){
     const ang=pi*a/3+rand()*.44;
     orb(x+.095*Math.sin(ang),h+.38+rand()*.17,z+.095*Math.cos(ang),.052+rand()*.042,.185,.026,['#8eb552','#3f8037','#82ad2b','#86c365','#5c9247','#2a6d34'][a],rand()+.46,ang,0);
    }
   }
   glow(X,h+.88,Z,side?.59:4.18,.043,side?5.08:.29,'#ffe4e1');
  }
  for(const i of [-1,1])for(const j of [-1,1])cyl(X+(side?.654:2.17)*i,1.2,Z+(side?2.49:.32)*j,.041,2.42,steel);
 }
 planter(11.72,-4,true);planter(7.96,-6.48,false);
 block(6,-2.25,9.99,-1.08);
 box(8,1.24,-1.56,3.95,2.34,.42,pale);
 box(8,1.38,-1.79,1.39,1.96,.31,dark);
 for(const i of [-1,1]){
  const x=8+i*1.33;
  cyl(x,1.27,-1.74,.34,1.77,i>0?steel:teal);
  for(const j of [-1,1]){
   orb(x,1.27+j*.87,-1.74,.34,.24,.34,pale);
   cyl(x,1.27+j*.58,-1.74,.353,.115,dark);
  }
  cyl(x,2.43,-1.74,.071,.17,dark);
  rod(x,2.5,-1.74,8,2.5,-1.74,.042,steel);
 }
 if(red){
  box(8,1.62,-2,1.28,.74,.112,black);
  panel('oxygen',8,1.62,-2.061,1.15,pi,'OXYGEN   /   ISRU','STANDBY','O₂ RECOVERED');
  // The flow indicator follows the actual completion flag.
  box(10.94,1.56,-4.01,.104,.633,1.158,rubber);
  panel('greenhouse',10.879,1.56,-4.01,1.066,-H,'HYDROPONICS','LIGHT SETUP','FLOW ACTIVE');
  for(const s of [-1,1]){
   const z=-4+s*.97;
   rod(10.877,.2,z,10.877,2.37,z,.043,blue);
   for(let i=0;i<7;i++){
    const y=.46+.278*i;
    cyl(10.877,y,z,.051,.046,steel);
   }
  }
  const canopy=new T.PointLight(0xffadc4,.46,4.9,1.4);
  canopy.position.set(10.88,2.66,-4);base.add(canopy);
  livePanels.push(t=>{canopy.intensity=systems.greenhouse?.98+.028*Math.sin(t*3):.46});
 }else screen('OXYGEN   /   O₂',8,1.62,-2,1.15,pi,1);
 sign(red?'CO₂    /    ISRU':'LIFE SUPPORT',8,2.23,-2.05,1.55,.27,pi);
 status('oxygen',8,.94,-2.02,pi);
 if(red)status('greenhouse',10.864,1.164,-4,-H);
 spot('oxygen',red?'Oxygen generator':'Life support',8,1.51,-2.14);
 spot('greenhouse','Hydroponics',10.95,1.55,-4);
 // Four stacked crew bunks and a compact treatment bay.
 block(-2.94,-15.89,-1.18,-9.33);block(1.21,-15.89,2.94,-9.33);
 for(let k=0;k<2;k++){
  const z=-13.58+2.75*k;
  for(const h of [.36,1.58]){
   box(-2.02,h,z,1.49,.12,2.71,dark);
   box(-2.02,h+.13,z,1.28,.14,2.44,pale);
   box(-2,h+.236,z+.392,1.2,.146,1.54,k?blue:teal);
   orb(-2.04,h+.247,z-.83,.52,.117,.319,white);
   glow(-2.78,h+.92,z,.11,.048,2.02,warm);
   rod(-1.3,h+.47,z-.53,-1.3,h+.47,z+1.2,.029,pale);
   for(let a=0;a<5;a++)box(-1.31,h+.578,z+.98-.08*a,.082,1.07,.065,steel);
  }
  for(const x of [-2.78,-1.32])for(const j of [-1,1])cyl(x,1.44,z+1.346*j,.054,2.88,pale);
 }
 box(2.07,.48,-12,1.17,.86,2.36,pale);box(2.07,.96,-12,1.31,.153,2.47,teal);
 box(2.04,1.167,-12.88,1.17,.21,.66,teal,.3);
 screen('VITALS   /   ECG',2.73,1.87,-12,1.39,-H,2);
 for(const z of [-14.16,-9.89])rack(2.38,z,-H,0);
 box(2.06,2.62,-12,1.36,.162,2.29,pale);glow(2.06,2.52,-12,.81,.042,2,ice);
 box(1.61,1.84,-13.77,.36,.098,.037,accent);box(1.61,1.84,-13.77,.09,.37,.04,accent);
 sign('CREW   /   04',0,1.68,-15.82,2.45,.37);
 spot('crew','Crew quarters',-1.58,1.35,-12);
 spot('medical','Medical bay',1.89,1.47,-12);
 // Solar array. The Cassegrain reflector above the communications pedestal
 // tracks slowly to keep it distinct from the thermal radiators.
 for(const X of [10.7,17.3]){
  const y=1.73,z=4.8,a=-.61;
  block(X-2.58,3.05,X+2.58,6.62);
  for(const i of [-1,1]){
   const x=X+i*1.62;
   cyl(x,.77,z,.095,1.54,pale);cyl(x,.16,z,.36,.31,dark);
   for(const j of [-1,1])rod(x,.49,z,x,y-j*.61,z+j,.053,steel);
  }
  box(X,y,z,5.23,.171,3.88,pale,a);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const x=X+(i-1)*1.723,v=(j-.5)*1.91;
   box(x,y+.11*Math.cos(a)-Math.sin(a)*v,z+v*Math.cos(a)+Math.sin(a)*.11,1.671,.052,1.84,'#fff',a,0,0,cells);
  }
 }
 block(13.23,5.13,14.77,6.81);
 box(14,.86,6.25,1.41,1.63,1,blue);
 box(14,.86,6.67,1.19,1.54,.23,pale);
 for(let j=0;j<6;j++)box(14,.234+j*.085,6.8,.78,.026,.03,dark);
 screen('BUS   /   PV',14,1.22,6.84,.89,0,2);
 status('power',14,.799,6.855);spot('power','Power distribution',14,1.42,6.93);
 const dish=new T.Group();base.add(dish);dish.position.set(-15,4.48,.11);dish.rotation.x=-.69;
 block(-16.8,-1.41,-13.87,1.87);
 cyl(-15,.45,0,1.29,.87,blue);cyl(-15,1.34,0,.68,1.44,pale);
 cyl(-15,3.11,0,.26,2.67,steel);
 for(const i of [-1,1]){
  rod(-15+i,.41,0,-15,3.54,0,.088,dark);
  box(-15+i*.62,3.82,0,.22,1.53,.35,pale);
 }
 box(-15,.92,1.39,1.25,1.78,.66,white);screen('S-BAND',-15,1.19,1.76,.94);
 status('antenna',-15,.76,1.75);spot('antenna','Relay antenna',-15,1.57,1.86);
 const bowlShape=Array.from({length:12},(_,i)=>new T.Vector2(.17+i*.153,(i/11)**2*.578));
 const bowl=new T.Mesh(new T.LatheGeometry(bowlShape,44),new T.MeshStandardMaterial({color:0xe0dfd8,side:T.DoubleSide,roughness:.5}));
 bowl.rotation.x=H;bowl.castShadow=true;dish.add(bowl);
 const receiver=batch(dish);
 receiver.cyl(0,0,-.18,.425,.64,steel,H);receiver.cyl(0,0,1.28,.147,.47,blue,H);
 for(let a=0;a<3;a++)receiver.rod(1.67*Math.sin(2*pi*a/3),1.67*Math.cos(2*pi*a/3),.49,0,0,1.4,.029,dark);
 receiver.finish();
 for(const [X,Z,h] of [[-9,-5,6.42],[8,-5,5.66],[-18,-8,9.68]]){
  const y=Z===-8?0:3.67;
  cyl(X,(h-y)*.5+y,Z,.073,h-y,steel);
  for(let j=0;j<4;j++){
   box(X,y+(h-y)*(j+.5)/5,Z,.58,.083,.19,j%2?white:accent);
  }
  for(const i of [-1,1])rod(X,h*.72,Z,X+i*1.46,y,Z-.41,.014,steel);
  cyl(X,h,Z,.082,.23,'#ff532b',0,0,0,lamp);
  if(!y)block(X-.23,Z-.23,X+.23,Z+.23);
 }
 // Circular service pad. The moving vehicle is rendered by makeShip.
 const {x:X,z:Z}=env.pad;
 stand.lander=[X,Z+7.35];
 block(X-3.81,Z-3.82,X+3.81,Z+3.82);
 cyl(X,.052,Z,6.7,.09,steel);
 cyl(X,.112,Z,5.83,.035,orange);
 cyl(X,.134,Z,5.73,.035,dark);
 for(let j=0;j<28;j++){
  const a=j*pi/14;
  glow(X+6.12*Math.sin(a),.128,Z+6.12*Math.cos(a),.33,.064,.086,j%4===0?orange:ice,0,a);
 }
 spot('lander','Kestrel 01',X,1.53,Z+5.6);
 // Six-wheel EVA vehicle. Front is local -Z. The driver sits behind
 // the forward rack. Wheel rotation follows the distance it has travelled.
 rover.position.set(-5.6,0,9);rover.rotation.y=-.42;
 const car=batch(rover);
 car.box(0,.74,0,1.81,.31,3.47,rubber);
 car.box(0,.923,0,1.93,.14,3.56,pale);
 car.box(0,1.068,1.11,2,.69,1.03,white);
 car.box(0,1.4,1.18,1.94,.094,.83,blue);
 car.box(0,1.086,1.63,1.91,.17,.055,accent);
 for(const x of [-.48,.48]){
  car.box(x,1.18,-.21,.786,.188,.81,steel);
  car.box(x,1.59,.127,.78,.861,.18,blue,.18);
  car.box(x,1.96,.147,.62,.34,.18,rubber,.18);
  car.box(x,1.63,.219,.51,.49,.098,white,.18);
  car.box(x,.875,-1.54,.91,.64,.47,pale);
  car.glow(x,1,-1.793,.51,.162,.037,ice);
  car.glow(x,1.066,1.675,.36,.117,.04,'#ff643f');
 }
 car.box(0,1.4,-1.189,1.65,.31,.36,blue,.42);
 car.glow(0,1.505,-.999,.83,.166,.061,ice,.42);
 for(const i of [-1,1]){
  const x=i*.931;
  car.rod(x,.945,.46,x,2.42,.54,.044,pale);
  car.rod(x,2.42,.54,x,2.42,-.66,.044,pale);
  car.rod(x,2.42,-.66,x,.953,-1.52,.044,pale);
  car.rod(x,.92,-1.1,x,1.48,-1.11,.045,accent);
  car.rod(x,1.48,-1.11,x,1.49,-.56,.046,accent);
  for(let j=-1;j<=1;j++){
   const z=j*1.38;
   car.rod(0,.66,z,1.17*i,.46,z,.081,steel);
   car.box(1.17*i,1.021,z,.595,.081,.71,white);
   for(const a of [-1,1])car.box(1.17*i,.94,z+a*.424,.586,.084,.334,pale,a*.51);
   const g=new T.Group();rover.add(g);g.position.set(1.17*i,.45,z);wheels.push(g);
   const wheel=batch(g);
   wheel.cyl(0,0,0,.446,.465,rubber,0,0,H);wheel.cyl(0,0,0,.353,.478,steel,0,0,H);
   wheel.cyl(0,0,0,.271,.492,dark,0,0,H);wheel.cyl(0,0,0,.157,.524,accent,0,0,H);
   for(let k=0;k<20;k++){
    const a=k*pi*.1;
    wheel.box(0,.444*Math.cos(a),.444*Math.sin(a),.47,.046,.064,dark,a);
   }
   wheel.finish();
  }
 }
 car.box(0,2.435,.04,2.013,.089,1.56,pale);
 car.box(0,2.497,.04,1.96,.039,1.51,'#fff',0,0,0,cells);
 car.rod(-.86,1.44,1.49,-.86,3.01,1.49,.029,pale);
 car.cyl(-.86,3.035,1.49,.091,.101,orange,0,0,0,lamp);
 car.finish();main.finish();
 // Soft contact shading under the chassis complements the moving solar shadow.
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const context=shade.getContext('2d'),fade=context.createRadialGradient(64,64,13,64,64,64);
 fade.addColorStop(0,'rgba(0,0,0,.8)');fade.addColorStop(.55,'rgba(0,0,0,.55)');fade.addColorStop(1,'transparent');
 context.fillStyle=fade;context.fillRect(0,0,128,128);
 const shadow=new T.Mesh(new T.PlaneGeometry(4.3,6),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
 shadow.rotation.x=-H;shadow.position.y=.009;rover.add(shadow);
 spot('rover','Rover',rover.position.x,1.841,rover.position.z);
 const suitLight=new T.PointLight(0xf6f8ff,1.8,10);
 const portLight=new T.PointLight(0xbddffd,1.91,8);
 portLight.position.set(0,3.42,5.8);
 base.add(suitLight,portLight);
 const previous=rover.position.clone();
 const inside=(x,z)=>(lunar&&x>=-13&&x<=-4&&z<=-7&&z>=-17)||(Math.abs(x)<=4&&z<0&&z>=-8)||(Math.abs(x)<=13&&z>=-7&&z<=-1)||(Math.abs(x)<=3&&z<-8&&z>=-16);
 function interact(key,on=true){
  systems[key]=on;
  if(indicators[key])indicators[key].material.color.set(on?green:orange);
  if(on)for(const door of gates)if(door.key===key)door.time=1.39;
 }
 function update(t,dt){
  const pos=camera.position,indoor=inside(pos.x,pos.z)&&pos.y<3.8;
  if(indoor)for(const refresh of livePanels)refresh(t);
  suitLight.position.set(pos.x,indoor?2.42:pos.y+.5,pos.z);
  suitLight.intensity=indoor?1.53:.34;
  for(const door of gates){
   door.time=Math.max(0,(door.time||0)-dt);
   door.g.position.x=door.sign*Math.min(1,door.time*2.86,(1.39-door.time)*2.86)*.94;
  }
  dish.rotation.order='YXZ';dish.rotation.y=.24*Math.sin(t*.085)+.33;
  const step=rover.position.clone().sub(previous).dot(new V(0,0,-1).applyQuaternion(rover.quaternion));
  for(const wheel of wheels)wheel.rotation.x-=step/.46;
  previous.copy(rover.position);
 }
 return {update,interact,rover,stand,inside};
}
