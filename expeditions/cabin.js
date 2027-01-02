// Kestrel's pressure cabin, in metres. Render over the exterior after
// clearing only its depth buffer. There is no sky or opaque window glass.
function makeCabin({scene,camera,low}){
 const T=THREE,V=T.Vector3,H=Math.PI/2,Q=Math.PI/4;
 const spawn=[0,2.48,0],pilot=[0,-1.6,0];
 const spots={
  pilot:{label:'Flight deck',x:0,z:-1.6,yaw:0},
  lab:{label:'Sample lab',x:-.62,z:.63,yaw:H},
  crew:{label:'Crew quarters',x:.62,z:.63,yaw:-H},
  hatch:{label:'Airlock',x:0,z:1.81,yaw:Math.PI}
 };
 function inside(x,z){
  return z>=-2.31&&z<=2.76&&Math.abs(x)<(z<-1.794?.221:z<-.675?.64:z<-.47?1.06:z>1.76?.94:1.21);
 }
 const ice='#d5eef6',mint='#77f9d4',amber='#ffbc67',hot='#fe7740';
 const alloy='#aab6bd',pale='#d9d8d0',metal='#687884',slate='#344659',rubber='#17232e',black='#090e16',orange='#ed6c32';
 const hull=new T.MeshStandardMaterial({metalness:.21,roughness:.61});
 const light=new T.MeshBasicMaterial({toneMapped:false});
 const geometries={
  box:new T.BoxGeometry(1,1,1),
  ball:new T.SphereGeometry(1,low?10:18,low?7:12),
  round:new T.CylinderGeometry(1,1,1,low?16:32),
  ring:new T.TorusGeometry(1,.065,8,low?36:60),
  plane:new T.PlaneGeometry(1,1)
 };
 const batches=new Map(),up=new V(0,1,0);
 let seed=47;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function add(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,material=hull){
  const key=shape+'/'+material.id;
  if(!batches.has(key))batches.set(key,{geo:geometries[shape],material,items:[]});
  const q=rx.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
  const m=new T.Matrix4().compose(new V(x,y,z),q,new V(w,h,d));
  batches.get(key).items.push([m,new T.Color(color).convertSRGBToLinear()]);
 }
 function box(...a){add('box',...a)}
 function glow(x,y,z,w,h,d,color,rx,ry,rz){box(x,y,z,w,h,d,color,rx,ry,rz,light)}
 function disc(x,y,z,r,d,col,rx,ry,mat){add('round',x,y,z,r,d,r,col,rx,ry,0,mat)}
 function rod(a,b,r,col){
  const v=new V(...b).sub(new V(...a)),len=v.length(),p=new V(...a).lerp(new V(...b),.5);
  disc(p.x,p.y,p.z,r,len,col,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 }
 function wire(points,r,col){
  for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,col);
 }
 function texture(w,h,paint,dynamic=false){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');paint(c,w,h);
  const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
  if(dynamic){map.generateMipmaps=false;map.minFilter=T.LinearFilter}
  else map.anisotropy=4;
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  return {material,c,map};
 }
 function face(m,x,y,z,w,h,ry=0,rx=0){
  add('plane',x,y,z,w,h,1,'#fff',rx,ry,0,m);
 }
 function label(str,x,y,z,w,h,ry=0,bg='#121f2c',fg=ice){
  const a=texture(512,96,c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,96);c.fillStyle=orange;c.fillRect(0,0,12,96);
   c.fillStyle=fg;c.font='bold 49px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(str,259,50,455);
  });
  face(a.material,x,y,z,w,h,ry);
 }
 function text(c,str,x,y,size,color=ice,max=480){
  c.fillStyle=color;c.textAlign='left';c.font='bold '+size+'px monospace';c.fillText(str,x,y,max);
 }
 function line(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 // Mounted glass displays. Redraw only visible telemetry changes.
 const screens=[];
 function display(x,y,z,width,height,ry,rx,draw){
  const {c,material,map}=texture(512,256,()=>{},true);
  face(material,x,y,z,width,height,ry,rx);
  screens.push({c,map,draw});
 }
 function bezel(c,title,code){
  const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0b2433');g.addColorStop(1,'#07111a');
  c.fillStyle=g;c.fillRect(0,0,512,256);
  line(c,0,0,512,39,'#1c3443');line(c,0,0,8,39,amber);
  text(c,title,21,28,22);text(c,code,398,27,19,mint,95);
  for(let i=1;i<=11;i++)line(c,14+i*40,48,1,196,'#102b36');
  for(let i=1;i<=5;i++)line(c,12,43+i*36,488,1,'#102b36');
 }
 function metric(c,key,value,unit,x,y){
  text(c,key,x,y,17,'#89b3c8');text(c,value,x,y+49,48,ice,170);text(c,unit,x+176,y+47,18,mint);
 }
 function altitude(s){
  if(s.alt==null)return ['—',''];
  const a=Math.max(0,s.alt||0);return a>=1000?[(a/1000).toFixed(a<99999?2:0),'km']:[a.toFixed(1),'m'];
 }
 function primary(c,s){
  bezel(c,'FLIGHT DIRECTOR','KS / 01');
  const [alt,unit]=altitude(s);
  metric(c,'ALTITUDE',alt,unit,24,73);
  metric(c,'VERTICAL SPEED',s.velocity==null?'—':Number(s.velocity).toFixed(1),s.velocity==null?'':'m/s',274,73);
  line(c,23,149,466,2,'#34576a');
  text(c,String(s.name||'KESTREL').toUpperCase(),24,189,23,mint,450);
  text(c,String(s.phase||'STANDBY').toUpperCase(),24,232,33,amber,450);
 }
 function propellant(c,s){
  bezel(c,'PROPULSION','SYS  02');
  const f=T.MathUtils.clamp(Number(s.fuel)||0,0,100),color=f<20?hot:mint;
  c.lineWidth=19;
  for(let i=0;i<40;i++){
   const a=2.45+i*.113;c.beginPath();c.arc(137,161,84,a,a+.091);c.strokeStyle=i<f*.4?color:'#1c3748';c.stroke();
  }
  text(c,Math.round(f)+'%',87,171,40,ice,101);text(c,'FUEL',108,209,24,amber);
  line(c,257,66,2,155,'#315466');
  for(const [i,key] of ['MAIN','RCS','RESERVE'].entries()){
   const y=82+i*61;text(c,key,283,y,18);text(c,'PWR',432,y,17,mint);line(c,282,y+10,190,8,'#446171');
   line(c,282,y+10,190*f/100,8,color);
  }
 }
 function manifest(c,s){
  bezel(c,'SCIENCE LOCKER','LAB  02');
  text(c,String(s.samples||0).padStart(2,'0'),21,137,78,ice,139);text(c,'SAMPLES',25,180,23,amber);
  text(c,'IN STORAGE',25,213,18,mint);
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){
   const k=i+7*j,x=203+41*i,y=71+j*41;
   line(c,x-2,y-2,34,34,'#456575');line(c,x,y,30,30,k<s.samples?mint:'#132531');
   line(c,x+6,y+6,18,5,k<s.samples?'#257b78':'#233e49');
  }
 }
 // Black coaming, windshield ribs, overhead breaker rail and three MFDs.
 box(0,.56,-3.438,5.3,1.14,.36,slate);
 box(0,1.12,-3.26,5.18,.12,.18,rubber);
 box(0,1.181,-3.24,5.18,.024,.22,black);
 box(0,2.665,-3.36,5.3,.46,.33,rubber);
 box(0,2.424,-3.21,5.18,.08,.17,metal);
 box(0,2.436,-3.113,5.18,.047,.036,black);
 label('K E S T R E L    /    0 1',0,2.555,-3.182,1.03,.127);
 for(const side of [-1,1]){
  const k=side;
  for(const x of [1.54,2.39]){
   const tilt=k*(x>2?.26:.37),y=1.785;
   box(k*x,y,-3.37,.104,1.433,.16,rubber,0,0,tilt);
   box(k*x,y,-3.273,.052,1.388,.044,metal,0,0,tilt);
   for(let i=-3;i<=3;i++)disc(k*x-i*.16*Math.sin(tilt),y+i*.16*Math.cos(tilt),-3.247,.011,.018,black,H);
  }
  box(k*2.48,1.77,-3.39,.55,1.4,.15,rubber,0,0,k*.26);
  box(k*1.36,2.548,-3.162,1.48,.209,.082,slate);
  for(let j=0;j<17;j++){
   const x=k*(.687+j*.084);
   box(x,2.544,-3.105,.061,.103,.023,black);
   glow(x,2.565,-3.089,.033,.012,.009,j===1?hot:j%4===0?amber:ice);
   box(x,2.523,-3.081,.041,.035,.029,j%7?metal:orange,.27);
  }
 }
 for(const i of [-1,0,1]){
  const x=i*.975;
  box(x,.809,-3.214,.964,.752,.197,rubber);
  box(x,1.16,-3.221,.968,.082,.208,black);
  box(x,.923,-3.1,.947,.532,.061,slate,-.18);
  box(x,.923,-3.071,.913,.495,.047,black,-.18);
  display(x,.931,-3.044,.842,.423,0,-.18,i===0?primary:i<0?propellant:manifest);
  for(let j=-5;j<=5;j++){
   box(x+j*.078,.638,-3.007,.063,.046,.055,j===-4?orange:slate,-.5);
   glow(x+j*.078,.651,-2.976,.027,.006,.012,j===0?mint:ice);
  }
  for(let j=0;j<3;j++)glow(x-.37+j*.061,1.162,-3.112,.045,.012,.019,j===0?amber:mint);
 }
 for(const k of [-1,1]){
  box(k*1.94,.777,-3.067,.933,.705,.45,black);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   const x=k*(1.59+i*.115),y=.79+j*.126;
   box(x,y,-2.829,.091,.083,.036,slate);disc(x,y,-2.801,.028,.055,j?alloy:orange,H);
   glow(x,y+.051,-2.838,.05,.008,.018,i%4?ice:hot);
  }
  box(k*.718,.434,-2.457,.522,.83,.887,slate);
  box(k*.718,.861,-2.457,.53,.059,.899,rubber);
  for(let j=-2;j<=2;j++){
   box(k*.718+j*.079,.9,-2.525,.056,.02,.373,metal);
   box(k*.718+j*.079,.92,-2.525,.018,.021,.347,black);
   box(k*.718+j*.079,.934,-2.591+.084*Math.cos(j*4),.068,.045,.059,j===1?orange:alloy);
  }
  disc(k*.718,.914,-2.183,.113,.089,black);
  rod([k*.718,.95,-2.183],[k*.718,1.129,-2.145],.032,metal);
  box(k*.718,1.176,-2.133,.082,.185,.078,rubber,.32);
  box(k*.718,1.252,-2.097,.095,.041,.064,orange);
  // Two folding side stations flank the central flight director.
  const x=k*1.33;
  disc(x,.27,-1.623,.15,.507,metal);
  box(x,.483,-1.59,.725,.155,.77,rubber);
  box(x,.58,-1.577,.677,.135,.719,slate);
  box(x,1.053,-1.174,.728,1.14,.16,rubber,.141);
  box(x,1.057,-1.092,.591,.917,.096,metal,.141);
  box(x,1.087,-1.036,.339,.498,.034,slate,.141);
  for(let n=0;n<7;n++)box(x,.971+n*.034,-1.028+n*.0048,.259,.017,.04,rubber,.141);
  box(x,.852,-1.06,.303,.048,.037,orange,.141);
  for(const dx of [-.199,.199])for(const y of [.674,1.411]){
   disc(x+dx,y,-1.015+(y-1.05)*.141,.016,.033,black,H-.141);
  }
  box(x,1.603,-1.115,.52,.372,.22,slate,.125);
  box(x,1.582,-.975,.322,.151,.032,black);
  for(let j=-1;j<=1;j++)glow(x+j*.073,1.578,-.95,.047,.018,.016,j?mint:ice);
  for(const side of [-1,1]){
   box(x+side*.224,1.109,-1.037,.065,.74,.047,orange,.141);
   box(x+side*.373,.81,-1.56,.099,.107,.626,rubber);
  }
 }

 // Faceted pressure hull and ribbed deck. Rail spacing follows the shell.
 box(0,-.069,0,5.35,.116,7.1,rubber);
 box(0,2.917,0,5.4,.19,7.13,rubber);
 const deck=texture(384,384,c=>{
  const g=c.createLinearGradient(0,0,384,384);
  g.addColorStop(0,'#26323d');g.addColorStop(.5,'#465562');g.addColorStop(1,'#293945');
  c.fillStyle=g;c.fillRect(0,0,384,384);
  for(let j=0;j<4300;j++)line(c,rand()*384,rand()*384,rand()*7,1,rand()<.5?'#00000019':'#ffffff0c');
  c.strokeStyle='#172736';c.lineWidth=4;c.strokeRect(9,9,366,366);
  for(const x of [20,364])for(const y of [20,364]){
   line(c,x-5,y-5,10,10,'#111a21');line(c,x-3,y-4,7,3,'#8695a3');
  }
  for(let i=0;i<17;i++)line(c,40,42+18*i,304,5,'#101f2877');
 });
 for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
  face(deck.material,j,.001,i,.99,.99,0,-H);
 }
 for(const k of [-1,1]){
  box(k*2.68,1.4,0,.21,2.86,7.23,rubber);
  for(let j=-3;j<=3;j++){
   box(k*2.55,1.354,j,.158,1.84,.981,alloy);
   box(k*2.29,2.519,j,.22,.91,.982,pale,0,0,k*Q);
   box(k*2.34,.183,j,.183,.815,.981,metal,0,0,-k*Q);
   box(k*1.13,2.791,j,2.23,.116,.976,alloy);
   for(const z of [j-.375,j+.375]){
    box(k*2.269,2.401,z,.058,.571,.051,slate,0,0,k*Q);
    box(k*2.259,2.392,z,.067,.215,.023,rubber,0,0,k*Q);
   }
   box(k*1.816,2.694,j,.245,.158,.986,slate);
   glow(k*1.806,2.606,j,.155,.026,.846,ice);
   box(k*.425,2.736,j,.628,.027,.84,metal);
   for(let n=-2;n<=2;n++)box(k*.423,2.714,j+n*.11,.542,.044,.045,rubber);
   box(k*1.11,2.721,j,.554,.037,.916,pale);
   for(const span of [-1,1])disc(k*1.125,2.688,j+.366*span,.019,.029,slate);
   box(k*.667,.008,j,.109,.022,.991,black);
   glow(k*.667,.021,j,.026,.012,.864,k<0?mint:amber);
   box(k*.778,.007,j,.034,.016,.986,metal);
  }
  for(let j=0;j<=7;j++){
   box(k*1.115,2.682,j-3.5,2.2,.085,.055,slate);
   box(k*2.25,2.458,j-3.5,.209,.823,.057,slate,0,0,k*Q);
   box(k*2.48,1.355,j-3.5,.112,1.79,.061,slate);
  }
  for(let n=0;n<3;n++){
   const y=2.663-n*.071,x=k*(2.012+n*.071);
   rod([x,y,-3.1],[x,y,3.26],.034,[rubber,orange,metal][n]);
  }
  // Wall-mounted equipment at both ends.
  for(const z of [-2.098,2.643]){
   box(k*2.321,1.254,z,.366,1.93,1.35,slate);
   for(let j=0;j<2;j++){
    const Z=z-.321+j*.647;
    box(k*2.112,1.26,Z,.084,1.804,.621,pale);
    box(k*2.067,1.828,Z,.016,.103,.627,j===0?orange:slate);
    for(let n=0;n<4;n++)box(k*2.06,.569+.048*n,Z,.021,.022,.4,rubber);
    box(k*2.061,1.214,Z+.147,.023,.364,.12,metal);
    box(k*2.013,1.213,Z+.147,.082,.288,.036,rubber);
   }
  }
  for(const z of [-.754,1.889]){
   box(k*1.977,1.186,z,.886,2.371,.154,rubber);
   box(k*1.519,1.186,z,.104,2.356,.15,alloy);
   box(k*1.997,2.362,z,.916,.418,.162,slate,0,0,k*Q);
   wire([[k*1.51,.766,z],[k*1.409,.826,z],[k*1.409,1.945,z],[k*1.51,2.033,z]],.023,orange);
   for(const y of [.746,2.041])disc(k*1.453,y,z,.046,.117,black,0,0);
   glow(k*1.461,2.214,z,.031,.113,.118,k===-1?mint:amber);
  }
 }
 // Port laboratory. Isolated core containers and binocular microscope.
 box(-2.102,.423,.58,.933,.836,2.587,slate);
 box(-2.041,.852,.58,.998,.085,2.57,metal);
 box(-2.041,.903,.58,.991,.035,2.538,pale);
 box(-2.042,2.054,.58,.953,.424,2.574,rubber);
 glow(-1.943,1.831,.58,.388,.028,2.301,ice);
 label('02    /    SAMPLE LAB',-1.554,2.064,.58,1.682,.218,H);
 for(let j=0;j<5;j++){
  const z=-.401+j*.485;
  box(-1.603,.451,z,.065,.67,.459,j===4?orange:alloy);
  box(-1.56,.673,z,.056,.036,.283,rubber);
  box(-1.549,.508,z,.022,.122,.181,slate);
  glow(-1.533,.524,z,.024,.016,.087,mint);
 }
 box(-2.399,1.397,.523,.123,.922,2.411,rubber);
 box(-2.266,1.442,1.009,.194,.684,1.228,slate);
 box(-2.163,1.442,1.009,.108,.651,1.198,black);
 display(-2.099,1.442,1.009,1.112,.556,H,0,manifest);
 for(let j=0;j<4;j++){
  const z=.598+.241*j;
  disc(-1.977,.957,z,.1,.08,slate);
  disc(-1.977,1.061,z,.073,.17,metal);
  disc(-1.977,1.119,z,.074,.042,j%2?orange:slate);
  disc(-1.977,1.163,z,.081,.052,black);
  box(-1.899,1.044,z,.011,.056,.077,pale);
 }
 box(-1.822,.959,-.205,.412,.072,.441,rubber);
 box(-1.822,1.169,-.205,.309,.031,.371,metal);
 box(-1.822,1.198,-.205,.17,.015,.133,orange);
 box(-1.994,1.213,-.205,.082,.542,.141,alloy);
 box(-1.916,1.461,-.205,.237,.191,.193,ice);
 disc(-1.85,1.317,-.205,.057,.184,black);
 for(const z of [-.265,-.159]){
  rod([-1.86,1.527,z],[-1.674,1.672,z],.036,rubber);
  rod([-1.695,1.657,z],[-1.658,1.684,z],.049,metal);
 }
 for(let i=0;i<7;i++){
  box(-2.313,1.511,-.533+.113*i,.101,.408,.088,i%3?metal:orange);
  glow(-2.256,1.542,-.533+.113*i,.019,.071,.028,ice);
 }
 // Starboard sleeping pods with quilted liners, stowed harnesses and vents.
 box(2.038,2.192,.58,.961,.334,2.582,rubber);
 label('03    /    CREW',1.547,2.192,.58,1.357,.203,-H);
 for(let j=0;j<2;j++){
  const y=.18+.914*j;
  box(2.041,y,.58,.973,.116,2.558,metal);
  box(2.041,y+.107,.58,.907,.124,2.381,pale);
  box(2.409,y+.504,.58,.123,.724,2.477,slate);
  glow(2.337,y+.811,.58,.076,.043,2.126,'#ffd492');
  add('ball',2.028,y+.206,-.386,.372,.093,.237,ice);
  for(let i=0;i<11;i++){
   const Z=-.031+i*.155;
   add('ball',2.009,y+.201,Z,.426,.127,.148,i===1?orange:'#576b7b');
   box(2.312,y+.509,Z,.051,.525,.147,metal);
  }
  for(const z of [.288,1.218]){
   box(2.015,y+.336,z,.821,.024,.089,rubber);
   box(1.6,y+.211,z,.053,.245,.089,rubber);
   box(1.569,y+.203,z,.054,.099,.125,orange);
  }
  for(let i=0;i<5;i++)box(2.298,y+.44+i*.042,-.395,.045,.019,.331,rubber);
 }
 // Forward header and a pressure-sealed docking hatch at the stern.
 box(0,2.574,-.748,3.119,.258,.155,rubber);
 label('01    /    FLIGHT DECK',0,2.56,-.657,1.661,.185);
 for(const k of [-1,1]){
  glow(k*1.146,2.571,-.661,.46,.028,.027,mint);
  glow(k*1.146,2.571,-.833,.46,.028,.027,ice);
 }
 box(0,1.441,3.57,5.373,2.979,.191,slate);
 box(0,1.253,3.45,2.475,2.529,.111,alloy);
 box(0,1.26,3.358,2.269,2.411,.139,rubber);
 disc(0,1.168,3.255,1.056,.212,metal,H);
 disc(0,1.168,3.139,.94,.138,pale,H);
 for(const [r,y,z,col] of [[1.001,1.168,3.102,orange],[.866,1.168,3.055,rubber],[.393,1.345,3.017,slate],[.326,1.345,3.003,metal],[.297,1.345,2.989,rubber]]){
  add('ring',0,y,z,r,r,r,col);
 }
 disc(0,1.345,3.021,.314,.046,'#193147',H);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  box(.771*Math.sin(a),1.168+.771*Math.cos(a),3.041,.093,.114,.091,metal,0,0,-a);
  disc(.771*Math.sin(a),1.168+.771*Math.cos(a),2.988,.021,.043,black,H);
 }
 box(0,.719,2.997,.518,.128,.146,rubber);
 box(0,.719,2.907,.465,.066,.043,orange);
 label('04    /    AIRLOCK',0,2.471,3.236,1.737,.256,Math.PI);
 for(const k of [-1,1]){
  box(k*1.544,1.238,3.328,.499,2.259,.211,metal);
  for(let i=0;i<5;i++){
   const y=.389+i*.418;
   box(k*1.544,y,3.171,.406,.368,.161,rubber);
   for(let j=0;j<5;j++)box(k*1.544,y+.095-j*.049,3.074,.319,.026,.027,slate);
   glow(k*1.692,y+.126,3.054,.029,.011,.023,i%2?mint:amber);
  }
  glow(k*1.117,1.261,3.237,.034,1.527,.045,amber);
 }
 for(const {geo,material,items} of batches.values()){
  const instance=new T.InstancedMesh(geo,material,items.length);
  items.forEach(([matrix,col],i)=>{instance.setMatrixAt(i,matrix);instance.setColorAt(i,col)});
  instance.frustumCulled=false;scene.add(instance);
 }
 scene.add(new T.HemisphereLight(0xdaefff,0x718ca2,.77));
 const lamps=[[0,2.43,-2.04,0xc5e4ff,2.08,4.6],[-.58,2.344,.52,0xdaf2ff,1.68,4.8],[.81,2.416,1.904,0xffd1a2,1.8,4.5]];
 for(const [x,y,z,color,intensity,distance] of lamps){
  const bulb=new T.PointLight(color,intensity,distance,1.75);bulb.position.set(x,y,z);scene.add(bulb);
 }
 let latest=-Infinity;
 function update(t,dt,s={}){
  if(t-latest<.11&&t>=latest)return;
  latest=t;
  for(const {c,map,draw} of screens){draw(c,s);map.needsUpdate=true}
 }
 update(0,0,{});
 latest=-Infinity;
 return {inside,spots,update,pilot,spawn};
}
