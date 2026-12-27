const ui=elById, list=document.querySelector('.side-list'),details=ui('pxDetails'),initialVisibility=new Map(originalChildren.map(o=>[o,o.visible]));
let serial=37,group='',lastPaint=0,requestNo=0;
const skyColors=[0x89dfff,0xc0c7ff,0xffdfb0,0xff975f,0xcba3ff];
const miniGeo=new THREE.SphereGeometry(1,36,24),rockGeo=new THREE.IcosahedronGeometry(1,1);
function addVisual(k,d){
 let ob=new THREE.Group(),r=d.sky?5:d.g==='Moon'?.58:.8;
 if(d.sky){
  const tint=skyColors[serial%5];
  ob.position.copy(skyDir(d.sky[0],d.sky[1])).multiplyScalar(1120);
  if(d.g==='Exoplanet'){
   const mat=new THREE.MeshStandardMaterial({map:tex(256,128,rock([[26,38,52],[66,108,144],[195,176,142]],4,8)),emissive:tint,emissiveIntensity:.13});
   ob.add(new THREE.Mesh(miniGeo,mat));ob.children[0].scale.setScalar(r)
  }else{
   const glowDisc=glow(dot,tint,22);ob.add(glowDisc);
   if(d.g==='Galaxy'){glowDisc.scale.y=7;glowDisc.material.rotation=serial*1.71}
   else if(d.g==='Star'){const core=new THREE.Mesh(miniGeo,new THREE.MeshBasicMaterial({color:tint}));core.scale.setScalar(1.5);ob.add(core)}
  }
 }else if(d.g==='Mission'){
  ob.add(new THREE.Mesh(new THREE.BoxGeometry(1,.75,1),new THREE.MeshStandardMaterial({color:0xe8bc68,emissive:0x534022})),new THREE.Mesh(new THREE.BoxGeometry(4,.1,.75),new THREE.MeshStandardMaterial({color:0x3875b1,emissive:0x192b52})));
  ob.position.set(280,140,120);r=2;
 }else{
  const m=new THREE.Mesh(d.g==='Moon'?miniGeo:rockGeo,new THREE.MeshStandardMaterial({color:skyColors[serial%5],roughness:1,flatShading:d.g!=='Moon',emissive:0x17191d}));
  m.scale.setScalar(r);ob.add(m)
 }
 ob.name=k;ob.userData={r};objects[k]=ob;scene.add(ob);selectables.push(ob);d.added=true;
 info[k]=[d.g,d.n,d.sky?'Catalogue direction · illustrative appearance':'Illustrative model',d.parent||d.g,d.g];
 if(d.g!==group){group=d.g;const h=document.createElement('div');h.className='side-grp';h.textContent=group;list.append(h)}
 const b=document.createElement('button');b.className='si';b.dataset.body=k;
 for(const [cls,v] of [['n',++serial],['nm',d.n],['tg',d.parent||d.g]]){const span=document.createElement('span');span.className=cls;span.textContent=v;b.append(span)}
 b.title=d.n;b.onclick=()=>focus(k);list.append(b)
}
for(const [k,d] of entries){
 if(!objects[k])addVisual(k,d);
 backupScale[k]=objects[k].scale.clone();
 if(!d.sky&&d.g!=='Mission')ui('pxCompare').add(new Option(d.n,k))
}
ui('pxCompare').value='moon';
document.querySelector('.side-foot span').lastChild.textContent=' / '+serial;
function searchBodies(){
 const q=ui('findBody').value.toLowerCase().trim();
 for(const b of list.querySelectorAll('.si')){
  const d=catalogue[b.dataset.body];
  b.hidden=!!((q&&!((b.textContent+' '+(d?.n||'')+' '+(d?.g||'')).toLowerCase().includes(q)))||(physical&&(!d||d.sky||(d.g==='Mission'&&!pinned[b.dataset.body]))));
 }
 for(const h of list.querySelectorAll('.side-grp')){
  let show=false;for(let b=h.nextElementSibling;b&&!b.classList.contains('side-grp');b=b.nextElementSibling)if(b.classList.contains('si')&&!b.hidden)show=true;
  h.hidden=!show
 }
}
ui('findBody').oninput=searchBodies;
ui('findBody').onkeydown=e=>{if(e.key==='Enter')list.querySelector('.si:not([hidden])')?.click()};
const baseFocus=focus;
function zoom(k){
 const d=catalogue[k],o=objects[k];
 if(physical||d?.added){
  const dist=physical?Math.max((d?.r||50)*units/auKm*5,1e-7):o.userData.r*5;
  off.set(.3*dist,.4*dist,dist);
  if(physical){controls.target.copy(o.position);camera.position.copy(o.position).add(off);prev.copy(o.position);fly=0;controls.minDistance=dist*.21;camera.near=dist*.001;camera.updateProjectionMatrix()}
 }
}
focus=function(k){
 if(!objects[k]||(physical&&(!catalogue[k]||catalogue[k].sky)))return;
 tour=false;if(ui('pxCompare').value===k)ui('pxCompare').value=k==='earth'?'moon':'earth';requestNo++;ui('pxResult').textContent='';baseFocus(k);
 updateSystem();zoom(k);orbitPaths();lastPaint=0;
 if(!ui('pxLab').hidden)return;
 details.hidden=false;ui('pxMore').textContent='Data ▴';details.scrollTop=0;
 if(innerWidth<901)document.body.classList.add('side-off')
};
function resetScene(){ui('resetAngle').click();controls.minDistance=physical?.000001:1;camera.near=physical?.001:.1;camera.updateProjectionMatrix();if(physical)camera.position.set(10,330,485)}
function setView(){
 const mode=ui('viewType').value;
 physical=mode==='science';document.body.classList.toggle('true-scale',physical);
 for(const [o,vis] of initialVisibility)o.visible=vis;
 for(const [k,d] of entries)if(d.sky)objects[k].visible=!physical;
 if(physical&&(!catalogue[selected]||catalogue[selected].sky||catalogue[selected].g==='Mission'&&!pinned[selected]))select('earth');
 ui('pxLab').hidden=mode!=='lab';details.hidden=true;ui('pxMore').textContent='Data ▾';
 resetScene();searchBodies();updateSystem();orbitPaths();lastPaint=0
}
ui('viewType').onchange=setView;
ui('labExit').onclick=()=>{ui('viewType').value='explore';setView()};
ui('pxHome').onclick=()=>{resetScene();details.hidden=true;ui('pxMore').textContent='Data ▾'};
ui('pxMore').onclick=()=>{details.hidden=!details.hidden;ui('pxMore').textContent=details.hidden?'Data ▾':'Data ▴';lastPaint=0};
ui('pxClose').onclick=ui('pxMore').onclick;
function release(){snap=false;pinned={};requestNo++;ui('pxResult').textContent='';searchBodies();lastPaint=0}
ui('pxPlay').onclick=()=>{if(!running)release();running=!running;previousClock=performance.now();lastPaint=0};
ui('pxSpeed').onchange=()=>{release();rate=+ui('pxSpeed').value;running=true;previousClock=performance.now()};
function changeDate(value,play){
 if(!Number.isFinite(value)||value<Date.UTC(1900,0)||value>=Date.UTC(2100,0))return;
 release();sim=value;running=play;previousClock=performance.now();orbitPaths()
}
ui('pxDate').onchange=e=>changeDate(Date.parse(e.target.value+'Z'),false);
ui('pxNow').onclick=()=>{rate=1;ui('pxSpeed').value='1';changeDate(Date.now(),true)};
ui('pxLabels').onclick=()=>ui('lab').click();ui('pxPaths').onclick=()=>pathsOn=!pathsOn;
let tourTimer;
ui('pxTour').onclick=()=>{
 if(tourTimer){clearInterval(tourTimer);tourTimer=null;ui('pxTour').textContent='Tour';return}
 let j=0;const visit=()=>focus(['mars','jupiter','europa','saturn','neptune','pluto'][j++%6]);
 visit();tourTimer=setInterval(visit,12000);ui('pxTour').textContent='End tour'
};
const jplURL='https://ssd.jpl.nasa.gov/horizons/';
function source(d){
 if(!d)return 'https://science.nasa.gov/universe/';
 if(d.g==='Exoplanet')return 'https://exoplanetarchive.ipac.caltech.edu/overview/'+encodeURIComponent(d.n);
 if(d.g==='Star')return 'https://github.com/astronexus/HYG-Database';
 if(d.sky)return 'https://github.com/mattiaverga/OpenNGC';
 if(d.des)return 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='+encodeURIComponent(d.des);
 if(d.parent)return 'https://ssd.jpl.nasa.gov/sats/elem/';
 return jplURL
}
const fmt=(x,n=4)=>Number(x.toPrecision(n)).toLocaleString('en-US',{maximumSignificantDigits:n});
function model(k,d){
 if(pinned[k])return 'JPL Horizons · fixed epoch';
 if(!d)return k==='planetx'?'Hypothetical · unconfirmed':'Illustrative placement';
 if(d.sky)return 'Catalogue direction · model artwork';
 if(d.interpolated)return 'JPL Horizons · interpolated';
 if(d.g==='Mission')return 'Illustrative · no trajectory loaded';
 if(d.parent&&d.el&&![501,502,503,504].includes(d.id))return 'JPL mean elements · approximate phase';
 if(d.des)return 'JPL SBDB · two-body approximation';
 return 'Astronomy Engine · calculated'
}
function readings(k){
 const d=catalogue[k],v=localPos[k],lines=[model(k,d)];
 if(!d)return lines[0]+'\n'+(info[k]?.[2]||'');
 if(v){
  lines.push((d.parent?catalogue[d.parent].n:'Sun')+' distance  '+(d.parent?fmt(v.length()*auKm,7)+' km':fmt(v.length(),8)+' AU'));
  if(k!=='sun')lines.push('Solar flux  '+fmt(1361/positions[k].lengthSq())+' W/m²');
  lines.push('J2000 XYZ · AU\n'+[v.x,-v.z,v.y].map(x=>x.toPrecision(6)).join('  '))
 }
 if(d.r)lines.push('Radius  '+fmt(d.r,6)+' km');
 if(d.p)lines.push('Orbit  '+fmt(d.p,6)+' days');
 if(d.spin)lines.push('Spin  '+fmt(Math.abs(d.spin)*24,6)+' h'+(d.spin<0?' · retrograde':''));
 if(d.el)lines.push('a  '+fmt(d.el[0],6)+' AU   e  '+fmt(d.el[1],5));
 if(d.sky){
  lines.push('RA '+d.sky[0].toFixed(4)+'°   Dec '+d.sky[1].toFixed(4)+'°');
  lines.push(d.sky[2]?(d.er?'Host ':'')+'distance  '+fmt(d.sky[2]*3.26156)+' ly':'Distance unavailable · direction only');
  if(d.er)lines.push(d.year+' · '+d.method,'Radius  '+d.er+' R⊕   a  '+d.au+' AU','Host direction only · phase unknown');
  if(d.spec)lines.push('Spectrum  '+d.spec+'   V '+d.mag);
  if(d.const)lines.push(d.const+' · '+d.kind)
 }
 if(d.g==='Mission'&&!v)lines.push('Use JPL for date-specific coverage. No measured location is implied.');
 if(physical&&!d.r)lines.push('Position only · physical size unavailable');
 return lines.join('\n')
}
window.pxContext=()=>[info[selected]?.[1],new Date(sim).toISOString(),readings(selected),source(catalogue[selected])].join(' | ');
function research(q){
 const name=info[selected][1];details.hidden=true;ui('pxMore').textContent='Data ▾';
 window.dispatchEvent(new CustomEvent('planetx:body-selected',{detail:{name,prompt:q==='papers'?'Find research papers on '+name:q+' '+window.pxContext()+' Cite sources. Distinguish model estimates from observations.'}}))
}
ui('pxAsk').onclick=()=>research('Explain this target and its measurements.');
ui('pxPapers').onclick=()=>research('papers');
ui('pxGap').onclick=()=>research('Identify open research questions, uncertainties and testable hypotheses for');
ui('pxEvidence').onclick=()=>research('Review the evidence for the principal scientific claims about');
ui('pxExport').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({utc:new Date(sim),body:selected,record:catalogue[selected],model:model(selected,catalogue[selected]),source:source(catalogue[selected]),frame:'Ecliptic J2000, AU, relative to parent or Sun',xyz:localPos[selected]&&[localPos[selected].x,-localPos[selected].z,localPos[selected].y],horizons:pinned[selected]},null,2)],{type:'application/json'}));a.download=selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
ui('pxSnapshot').onclick=()=>{
 changeDate(Date.UTC(2026,11,26,23,58,50,816),false);snap=true;
 for(const [k,d] of entries)if(d.ref)pinned[k]=d.ref;
 updateSystem();searchBodies();if(follow)zoom(selected);
 ui('pxResult').textContent=Object.keys(pinned).length+' JPL states · 27 Dec 2026 00:00 TDB. Other targets retain their labelled models.'
};
ui('pxCheck').onclick=async()=>{
 const k=selected,d=catalogue[k],seq=++requestNo;if(!d?.id)return;
 running=false;lastPaint=0;const jd=snap?2461401.5:(sim>=Date.UTC(2017,0)&&sim<Date.UTC(2028,0)?sim/day+2440587.5+69.184/86400:A.MakeTime(new Date(sim)).tt+2451545);
 ui('pxResult').textContent='Checking JPL Horizons…';
 try{
  const r=await fetch('/api/vector?body='+encodeURIComponent(k)+'&jd='+jd.toFixed(8),{signal:AbortSignal.timeout(24000)}),x=await r.json();
  if(seq!==requestNo)return;if(!r.ok||!x.v)throw Error();
  const delta=localPos[k]?.distanceTo(new V(x.v[0],x.v[2],-x.v[1]));
  pinned[k]=x.v;updateSystem();if(follow)zoom(k);lastPaint=0;
  ui('pxResult').textContent=x.name+' · '+jd.toFixed(6)+' JD TDB'+(delta!=null?' · shift '+fmt(delta*auKm)+' km':'')+'. Resume to return to model.'
 }catch{if(seq===requestNo)ui('pxResult').textContent='No verified vector returned. Try the included JPL snapshot or a date inside mission coverage.'}
};
function drawHUD(){
 if(!ui('pxLab').hidden)drawExperiment();
 if(performance.now()-lastPaint<180&&lastPaint)return;lastPaint=performance.now();
 const d=catalogue[selected],time=new Date(sim).toISOString();
 if(document.activeElement!==ui('pxDate'))ui('pxDate').value=time.slice(0,16);
 ui('pxPlay').textContent=running?'Ⅱ':'▶';
 ui('pxHint').textContent=(physical?'True sizes & distances':'Compressed view')+' · '+time.slice(11,19)+' UTC · '+(info[selected]?.[1]||'')+(snap?' · JPL mix':'');
 if(details.hidden)return;
 ui('pxTitle').textContent=info[selected]?.[1];ui('pxNumbers').textContent=readings(selected);
 ui('pxSource').href=source(d);ui('pxCheck').disabled=!d?.id||d.id===10;
 const v=positions[selected],u=positions[ui('pxCompare').value];
 ui('pxDistance').textContent=v&&u?fmt(v.distanceTo(u)*auKm,7)+' km':'Unavailable';
}
function drawExperiment(){
 const [m,q,a,e,i]=['sunMass','labMass','labAxis','labE','labI'].map(id=>ui(id).valueAsNumber),c=ui('labCanvas').getContext('2d');
 c.clearRect(0,0,540,280);
 if(![m,q,a,e,i].every(Number.isFinite)||!Array.from(ui('pxLab').querySelectorAll('input')).every(x=>x.validity.valid)){ui('labRead').textContent='Enter values within the indicated limits.';return}
 const mu=1.32712440018e11*m+398600.4355*q,P=2*Math.PI*Math.sqrt((a*auKm)**3/mu)/86400;
 const t=performance.now()/15000%1,orbit={el:[a,e,i,0,0,0,0],p:P},v=kepler(orbit,t*P);
 c.strokeStyle='#79b9da';c.beginPath();
 for(let j=0;j<=240;j++){let f=2*Math.PI*j/240;c.lineTo(270+127*Math.cos(f),140+127*Math.sqrt(1-e*e)*Math.sin(f)*Math.cos(i*rad))}c.stroke();
 for(const [x,y,color,r] of [[270+127*e,140,'#ffd08b',7],[270+127*(v.x/a+e),140-127*v.z/a,'#91ebff',5]]){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 const dist=v.length()*auKm,speed=Math.sqrt(mu*(2/dist-1/(a*auKm)));
 ui('labRead').textContent='Period '+fmt(P/365.25,5)+' yr · '+fmt(v.length())+' AU\nSpeed '+fmt(speed)+' km/s · Escape '+fmt(Math.sqrt(2*mu/dist))+' km/s\nSpecific energy '+fmt(speed*speed/2-mu/dist)+' km²/s²\nAngular momentum '+fmt(Math.sqrt(mu*a*auKm*(1-e**2)))+' km²/s'
}
updateSystem();orbitPaths();
window.addEventListener('resize',()=>{if(innerWidth<901)document.body.classList.add('side-off')});
