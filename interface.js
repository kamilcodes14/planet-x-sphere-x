const ui=elById, list=document.querySelector('.side-list'),details=ui('pxDetails');
let serial=37,group='',lastPaint=0,requestNo=0;
const skyColors=[0x89dfff,0xc0c7ff,0xffdfb0,0xff975f,0xcba3ff];
const iceMap=tex(512,256,rock([[51,59,71],[143,150,160],[232,240,247]],5,12)),stoneMap=tex(256,128,rock([[50,39,30],[130,115,100],[185,168,135]],5,17));
const miniGeo=new THREE.SphereGeometry(1,36,24),rockGeo=new THREE.IcosahedronGeometry(1,1);
function addVisual(k,d){
 let ob=new THREE.Group(),r=d.sky?5:d.g==='Moon'?.58:.8;
 if(d.sky){
  const tint=skyColors[serial%5];
  ob.position.copy(skyDir(d.sky[0],d.sky[1])).multiplyScalar(1120);
  if(d.g==='Exoplanet'){
   const mat=new THREE.MeshStandardMaterial({map:d.er>3?iceMap:stoneMap,color:tint,emissive:tint,emissiveIntensity:.15});
   ob.add(new THREE.Mesh(miniGeo,mat));ob.children[0].scale.setScalar(r)
  }else if(deepSky[k]){
   const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:dot.clone(),depthWrite:false}));
   marker.renderOrder=-5;ob.add(marker)
  }else{
   const glowDisc=glow(dot,tint,22);ob.add(glowDisc);
   if(d.g==='Star'){const core=new THREE.Mesh(miniGeo,new THREE.MeshBasicMaterial({color:tint}));core.scale.setScalar(1.5);ob.add(core)}
  }
 }else if(d.g==='Mission'){
  ob.add(new THREE.Mesh(new THREE.BoxGeometry(1,.75,1),new THREE.MeshStandardMaterial({color:0xe8bc68,emissive:0x534022})),new THREE.Mesh(new THREE.BoxGeometry(4,.1,.75),new THREE.MeshStandardMaterial({color:0x3875b1,emissive:0x192b52})));
  ob.position.set(280,140,120);r=2;
 }else{
  const ice=d.g==='Moon'||d.g==='Outer';
  const m=new THREE.Mesh(d.g==='Moon'?miniGeo:rockGeo,new THREE.MeshStandardMaterial({map:ice?iceMap:stoneMap,color:ice?0xdaedff:0xe8d4b9,roughness:1,flatShading:d.g!=='Moon',emissive:0x17191d}));
  m.scale.setScalar(r);ob.add(m)
 }
 ob.name=k;ob.userData={r};objects[k]=ob;scene.add(ob);selectables.push(ob);d.added=true;
 info[k]=[d.g,d.n,d.sky?'Catalogue direction · illustrative appearance':'Illustrative model',d.parent||d.g,d.g];
 if(galaxyRecords[k])info[k][2]=galaxyRecords[k].guide;
 if(d.g!==group&&!galaxyRecords[k]){group=d.g;const h=document.createElement('div');h.className='side-grp';h.textContent=group;list.append(h)}
 const b=document.createElement('button');b.className='si';b.dataset.body=k;
 for(const [cls,v] of [['n',++serial],['nm',d.n],['tg',d.parent||d.g]]){const span=document.createElement('span');span.className=cls;span.textContent=v;b.append(span)}
 b.title=d.n;b.onclick=()=>focus(k,true);
 if(galaxyRecords[k])list.querySelector('[data-body="trifid"]').previousElementSibling.before(b);
 else list.append(b)
}
for(const [k,d] of entries){
 if(!objects[k])addVisual(k,d);
 backupScale[k]=objects[k].scale.clone();
 ui('pxCompare').add(new Option(d.n,k))
}
initPhotos();
ui('pxCompare').value='moon';
document.querySelector('.side-foot span').lastChild.textContent=' / '+serial;
function searchBodies(){
 const q=ui('findBody').value.toLowerCase().trim();
 for(const b of list.querySelectorAll('.si')){
  const d=catalogue[b.dataset.body];
  b.hidden=!!q&&!(b.textContent+' '+(d?.n||'')+' '+(d?.g||'')).toLowerCase().includes(q);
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
 if(deepSky[k])return framePhoto(k);
 if(d?.g==='Mission'&&!localPos[k])off.set(8,10,30);
 if(d?.er){off.set(4,10,14);return}
 if(d?.added){
  const dist=o.userData.r*5;
  off.set(.3*dist,.4*dist,dist);
 }
}
focus=function(k){
 if(!objects[k])return;
 tour=false;if(ui('pxCompare').value===k)ui('pxCompare').value=k==='earth'?'moon':'earth';requestNo++;ui('pxResult').textContent='';baseFocus(k);
 ui("pxLens").hidden=true;
 const flightKey=flightTarget(k);
 ui('pxSkyTour').href='./universe.html#'+flightKey;
 if(deepSky[k])ui('pxFlight').href=ui('pxSkyTour').href;
 updateSystem();zoom(k);focusPhoto(k);orbitPaths();lastPaint=0;
 details.hidden=!!deepSky[k];ui('pxMore').textContent=details.hidden?'Data ▾':'Data ▴';details.scrollTop=0;
 ui('pxTitle').textContent=info[k][1];
 if(innerWidth<901)document.body.classList.add('side-off')
};
function resetScene(){ui('resetAngle').click();controls.minDistance=1;camera.near=.1;camera.updateProjectionMatrix()}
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
window.pxJulian=dynamicalJD;
const jplURL='https://ssd.jpl.nasa.gov/horizons/';
function source(d){
 if(!d)return 'https://science.nasa.gov/universe/';
 if(d.url)return d.url;
 if(d.g==='Exoplanet')return 'https://exoplanetarchive.ipac.caltech.edu/overview/'+encodeURIComponent(d.n);
 if(d.g==='Star')return 'https://github.com/astronexus/HYG-Database';
 if(d.sky)return 'https://github.com/mattiaverga/OpenNGC';
 if(d.des)return 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='+encodeURIComponent(d.des);
 if(d.g==='Mission')return jplURL;
 if(d.parent)return jplURL;
 return jplURL
}
const fmt=(x,n=4)=>Number(x.toPrecision(n)).toLocaleString('en-US',{maximumSignificantDigits:n});
function model(k,d){
 if(pinned[k])return 'JPL Horizons · fixed epoch';
 if(!d)return k==='planetx'?'Hypothetical · unconfirmed':'Illustrative placement';
 if(d.er)return 'NASA archive · model orbit';
 if(d.sky)return d.distanceMethod||(d.ly?'Estimated distance · catalogue direction':'Stellar catalogue · distance estimate');
 if(d.interpolated)return 'JPL Horizons · interpolated';
 if(d.g==='Mission')return d.loading?'Loading JPL Horizons…':'No trajectory for this time';
 if(!localPos[k]&&(d.des||d.g==='Moon'))return d.loading?'Loading JPL Horizons…':'No verified state · use Get JPL position';
 return 'Astronomy Engine · calculated'
}
function readings(k){
 const d=catalogue[k],v=localPos[k],lines=[model(k,d)];
 if(!d)return lines[0]+'\n'+(info[k]?.[2]||'');
 if(v){
  lines.push((d.parent?catalogue[d.parent].n:'Sun')+' distance  '+(d.parent?fmt(v.length()*auKm,7)+' km':fmt(v.length(),8)+' AU'));
  if(speeds[k])lines.push((d.parent?catalogue[d.parent].n:'Sun')+'-relative speed  '+fmt(speeds[k],6)+' km/s');
  if(k!=='sun')lines.push('Solar irradiance estimate  '+fmt(1361/positions[k].lengthSq())+' W/m²');
  lines.push((d.parent?catalogue[d.parent].n:'Sun')+'-relative ecliptic J2000 XYZ · AU\n'+[v.x,-v.z,v.y].map(x=>x.toPrecision(6)).join('  '))
 }
 if(d.r)lines.push((d.gm?'Mean radius  ':'Radius  ')+fmt(d.r,6)+' km'+(k==='eris'?' ± 6 km':''));
 if(d.gm&&d.r){
  const gm=d.gm;
  lines.push('Gravity at mean radius  '+fmt(1000*gm/d.r**2)+' m/s² · Escape '+fmt(Math.sqrt(2*gm/d.r))+' km/s')
 }
 if(d.p)lines.push('Orbital period  '+fmt(d.p,6)+' days');
 if(d.spin)lines.push('Spin  '+fmt(Math.abs(d.spin)*24,6)+' h'+(d.spin<0?' · retrograde':''));
 if(d.el)lines.push((d.des?'SBDB epoch JD '+d.el[6]:'Mean elements')+'\na  '+fmt(d.el[0],6)+' AU   e  '+fmt(d.el[1],5));
 if(d.sky){
  lines.push('Catalogue RA '+d.sky[0].toFixed(4)+'°   Dec '+d.sky[1].toFixed(4)+'°');
  lines.push(d.sky[2]?(d.er?'Host ':'')+'distance  '+fmt(d.sky[2]*3.26156)+' ly':'Distance unavailable · direction only');
  if(d.distanceErrorPc){
   const [lo,hi]=d.distanceErrorPc;
   lines.push('Estimate  '+d.sky[2]+(lo===hi?' ± '+lo:' −'+lo+' / +'+hi)+' pc');
  }
  if(deepSky[k]||k==='andromeda')lines.push('3D depth and star locations are reconstructed.');
  if(d.er)lines.push(d.year+' · '+d.method,(d.method==='Radial Velocity'?'Catalogue radius (may be inferred)  ':'Catalogue radius  ')+d.er+' R⊕   a  '+d.au+' AU','Host · '+d.host+(d.host==='Kepler-16'?' (binary barycentre)':''),
    (d.eccBound?'Eccentricity e '+(d.eccBound.type==='upper'?'<':'>')+' '+d.eccBound.value+' (archive limit) · illustrative e = '+d.modelEcc:'e '+(d.ecc??'assumed 0'))+' · inclination '+(d.inc==null?'assumed 90°':d.inc+'°'),
    d.eccBound?'Instantaneous separation unknown':'Model separation '+fmt(Math.hypot(...exoState(d,dynamicalJD(sim))),5)+' AU',
    d.eccBound?'Phase illustrative · orbit shape uncertain':'Phase · '+(d.peri!=null?'periastron estimate':d.transit!=null?'conjunction estimate':'illustrative'),
    'Node and relative display scale illustrative. No measured 3D position.');
  if(d.otherPc)lines.push('Published estimate · '+d.sky[2]+' pc'+(k==='hip102098'?' ± 66':' (photometric)'),'HYG alternative · '+fmt(d.otherPc)+' pc');
  if(d.pm)lines.push('Linear proper motion · J2000 reference');
  if(d.spec)lines.push('Spectrum  '+d.spec+'   V '+d.mag);
  if(d.const)lines.push(d.const+' · '+d.kind)
 }
 if(d.g==='Mission'){
  if(!v)lines.push('Spacecraft hidden until coordinates are available. Try Now, the JPL snapshot or a single JPL check.');
  else{
   if(d.parent&&k!=='jwst')lines.push('Height above mean Earth radius  '+fmt(v.length()*auKm-6371,5)+' km');
   lines.push(k==='jwst'?'Earth-relative · path rotates with the Sun–Earth line':d.parent?'Earth-relative · low Earth orbit':'Sun-relative · outbound trajectory');
   lines.push('Display distances compressed · model size and attitude illustrative')
  }
 }
 if(deepSky[k]?.ready)lines.push('Telescope image · illustrative scale',deepSky[k].credit);
 if(d.added&&!d.sky)lines.push('Illustrative geometry');
 return lines.join('\n')
}
window.pxContext=()=>[info[selected]?.[1],new Date(sim).toISOString(),readings(selected),source(catalogue[selected])].join(' | ');
function research(q){
 const name=info[selected][1];details.hidden=true;ui('pxMore').textContent='Data ▾';
 window.dispatchEvent(new CustomEvent('planetx:body-selected',{detail:{name,action:q==='papers'?'papers':q.startsWith('Identify')?'gap':q.startsWith('Review')?'evidence':'overview',prompt:q==='papers'?'Find research papers on '+name:q+' '+window.pxContext()+' Cite sources. Distinguish model estimates from observations.'}}))
}
ui('pxAsk').onclick=()=>research('Explain this target and its measurements.');
ui('pxPapers').onclick=()=>research('papers');
ui('pxGap').onclick=()=>research('Identify open research questions, uncertainties and testable hypotheses for');
ui('pxEvidence').onclick=()=>research('Review the evidence for the principal scientific claims about');
ui('pxExport').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({utc:new Date(sim),body:selected,record:catalogue[selected],model:model(selected,catalogue[selected]),source:source(catalogue[selected]),frame:catalogue[selected]?.sky?'Catalogue direction and distance in pc. Exoplanets use host coordinates.':'Ecliptic J2000, AU, relative to parent or Sun',xyz:localPos[selected]&&[localPos[selected].x,-localPos[selected].z,localPos[selected].y],horizons:pinned[selected]},null,2)],{type:'application/json'}));a.download=selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
ui('pxSnapshot').onclick=()=>{
 changeDate(Date.UTC(2026,11,26,23,58,50,816),false);snap=true;
 for(const [k,d] of entries)if(d.ref)pinned[k]=d.ref;
 updateSystem();searchBodies();if(follow)zoom(selected);
 ui('pxResult').textContent=Object.keys(pinned).length+' JPL states · 27 Dec 2026 00:00 TDB. Other targets retain their labelled models.'
};
ui('pxCheck').onclick=async()=>{
 const k=selected,d=catalogue[k],seq=++requestNo;if(!d?.id)return;
 running=false;lastPaint=0;const jd=snap?2461401.5:dynamicalJD(sim);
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
 if(performance.now()-lastPaint<180&&lastPaint)return;lastPaint=performance.now();
 const d=catalogue[selected],time=new Date(sim).toISOString();
 if(document.activeElement!==ui('pxDate'))ui('pxDate').value=time.slice(0,16);
 ui('pxPlay').setAttribute('aria-label',running?'Pause simulation':'Resume simulation');
 ui('pxHint').textContent='Compressed view'+' · '+time.slice(11,19)+' UTC · '+(info[selected]?.[1]||'')+(snap?' · JPL mix':'');
 const field=deepSky[follow],credit=ui('pxPhoto');
 credit.hidden=!field?.ready;
 if(!credit.hidden){
  credit.href=field.source||catalogue[follow].url;
  credit.textContent=field.credit==='ESO'?(follow==='triangulum'?'ESO · Paranal':'ESO · La Silla'):'Hubble · '+(follow==='redspider'?'ESA':'NASA / ESA');
  credit.title=field.credit;
 }
 if(details.hidden)return;
 ui('pxTitle').textContent=info[selected]?.[1];ui('pxNumbers').textContent=readings(selected);
 ui('pxSource').href=selected==='planetx'?'https://science.nasa.gov/solar-system/planet-x/':source(d);ui('pxCheck').disabled=!d?.id||d.id===10;
 ui('pxDistance').textContent=window.pxSeparation(selected,ui('pxCompare').value);
}
window.pxSeparation=(selected,other)=>{
 const d=catalogue[selected],v=positions[selected],u=positions[other];
 const pc=k=>skyVectors[k]||positions[k]?.clone().multiplyScalar(Math.PI/648000);
 const one=pc(selected),two=pc(other);
 return v&&u?fmt(v.distanceTo(u)*auKm,7)+' km':one&&two?
  (selected!==other&&d?.host&&d.host===catalogue[other]?.host?'Shared host · separation unknown':
   '≈ '+fmt(one.distanceTo(two)*3.26156,3)+' ly'+(d?.host||catalogue[other]?.host?' (host)':'')):'Unavailable';
}
updateSystem();orbitPaths();
window.addEventListener('resize',()=>{if(innerWidth<901)document.body.classList.add('side-off')});
// Prioritise the chosen body and suppress overlapping labels on small displays.
const targetTag=document.createElement('div');ui('labels').append(targetTag);
function distributeLabels(){
 const chosen=objects[selected],d=catalogue[selected];
 if(deepSky[follow] && labs[follow])labs[follow].style.display='none';
 targetTag.style.display='none';
 if(showLab&&chosen?.visible&&d?.added&&!(deepSky[selected]&&follow===selected)){
  const p=chosen.position.clone().project(camera);
  if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1){
   targetTag.textContent=info[selected][1];
   targetTag.style.display='block';targetTag.style.color='#94eaff';
   targetTag.style.transform='translate('+((p.x+1)*innerWidth/2)+'px,'+((1-p.y)*innerHeight/2-16)+'px) translateX(-50%)'
  }
 }
 const used=[];
 for(const tag of [targetTag,...Array.from(ui('labels').children).filter(x=>x!==targetTag)]){
  if(tag.style.display==='none')continue;
  const transform=tag.style.transform.match(/translate\(([-.\d]+)px,\s*([-.\d]+)px/);
  if(!transform)continue;
  const x=+transform[1],y=+transform[2],w=tag.textContent.length*3.8+4;
  const hide=used.some(a=>Math.abs(a.y-y)<15&&Math.abs(a.x-x)<a.w+w);
  tag.style.visibility=hide?'hidden':'visible';if(!hide)used.push({x,y,w})
 }
}

// Snapshot at submission so queued questions cannot silently switch objects.
window.pxTarget=(key=selected)=>{
 const d=catalogue[key],name=info[key]?.[1]||d?.n;
 return {key,name,d,guide:info[key]?.[2],time:new Date(sim).toISOString(),summary:readings(key),source:source(d),method:model(key,d)}
};
ui('pxIn').onclick=()=>zoomPhoto(.625);
ui('pxOut').onclick=()=>zoomPhoto(1.6);
ui('pxFit').onclick=()=>zoomPhoto(Infinity);

const photoKeys=Object.keys(deepSky);
function nextPhoto(step){
 const i=photoKeys.indexOf(follow);
 if(i>=0)focus(photoKeys[(i+step+photoKeys.length)%photoKeys.length]);
}
ui('pxPrevImage').onclick=()=>nextPhoto(-1);
ui('pxNextImage').onclick=()=>nextPhoto(1);
function openPhoto(){
 const key=location.hash.slice(1);
 if(Object.hasOwn(objects,key))focus(key);
}
window.addEventListener('hashchange',openPhoto);
