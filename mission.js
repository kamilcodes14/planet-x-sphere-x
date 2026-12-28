// The renderer exaggerates Earth-relative offsets only. Readouts stay in AU.
const missionCache=new Map(),requests=new Map();
let flightTrack=null,flightKey='',trackJD=0;
function missionSeries(k,d,jd){
 const series=samples[d.id];
 if(jd>=series.start&&jd<=series.start+series.step*(series.v.length-1))return series;
 const start=Math.floor(jd-.5)+.5,key=k+':'+start;
 if(missionCache.has(key))return missionCache.get(key);
 if((selected===k||Math.abs(sim-Date.now())<day)&&(!running||rate<=3600)&&Date.now()>(requests.get(k)||0)){
  requests.set(k,Date.now()+24000);
  const date=new Date((start-2440587.5)*day).toISOString().slice(0,10);
  d.loading=true;
  fetch('/api/mission?body='+k+'&date='+date,{signal:AbortSignal.timeout(22000)})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(s=>{
    if(s.id!==d.id||s.start!==start||s.center!==(d.parent?399:10)||!s.v?.length)throw Error();
    if(missionCache.size>=16)missionCache.delete(missionCache.keys().next().value);
    missionCache.set(key,s);requests.delete(k);
   }).catch(()=>requests.set(k,Date.now()+60000)).finally(()=>{d.loading=false;lastPaint=0})
 }
 return null
}
function missionPoint(k,v){
 if(k==='voyager1')return project(v,catalogue[k]);
 return v.clone().multiplyScalar(auKm*(k==='jwst'?30/1500000:8.4/7000))
}
function flightPath(jd){
 const k=selected,d=catalogue[k],s=d?.g==='Mission'&&pathsOn&&localPos[k]&&missionSeries(k,d,jd);
 if(!s||pinned[k]&&!snap){if(flightTrack)flightTrack.visible=false;return}
 const leo=s.step<1,webb=k==='jwst',key=k+'-'+s.start;
 if(!flightTrack||key!==flightKey||(leo&&Math.abs(jd-trackJD)>1/1440)){
  if(flightTrack){scene.remove(flightTrack);flightTrack.geometry.dispose();flightTrack.material.dispose()}
  flightKey=key;trackJD=jd;
  const span=leo?({spherex:97.7,hubble:94,iss:93}[k]/1440):s.step*(s.v.length-1);
  const a=Math.max(s.start,Math.min(jd-span/2,s.start+s.step*(s.v.length-1)-span));
  const points=[];
  for(let i=0;i<=192;i++){
   const epoch=a+span*i/192,r=sampleJPL(s,epoch);
   if(!r)continue;
   const v=new V(r[0],r[2],-r[1]);
   if(webb){
    // Display the halo in a frame that follows the Earth-Sun line.
    const earthAt=planet(catalogue.earth,A.AstroTime.FromTerrestrialTime(epoch-2451545));
    v.applyAxisAngle(upVector,Math.atan2(earthAt.z,earthAt.x))
   }
   points.push(missionPoint(k,v))
  }
  flightTrack=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({transparent:true,opacity:.65,color:0x88e5ff,depthWrite:false}));
  scene.add(flightTrack)
 }
 flightTrack.visible=true;
 if(d.parent)flightTrack.position.copy(objects.earth.position);
 if(webb)flightTrack.rotation.y=-Math.atan2(positions.earth.z,positions.earth.x)
}
