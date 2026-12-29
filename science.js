// Geometric J2000 ecliptic windows. Never extrapolate a table.
const recent=new Map(),retryAt=new Map();
function covers(s,jd){return s&&jd>=s.start&&jd<=s.start+(s.v.length-1)*s.step}
function seriesAt(k,d,jd){
 const b=samples[d.id];
 if(b&&(!b.start||covers(b,jd)))return b;
 const s=recent.get(k);
 if(covers(s,jd))return s;
 if(k===selected&&(d.des||d.g==='Moon')&&!d.loading&&(!running||rate<=3600)&&Date.now()>(retryAt.get(k)||0)){
  d.loading=true;
  fetch('/api/vector?window=1&body='+encodeURIComponent(k)+'&jd='+(Math.floor(jd-.5)+.5),{signal:AbortSignal.timeout(22500)})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{
    if(!covers(data,jd)||data.center!==(d.parent?catalogue[d.parent].id:10))throw Error();
    if(recent.size>=12)recent.delete(recent.keys().next().value);
    recent.set(k,data)
   }).catch(()=>retryAt.set(k,Date.now()+30000)).finally(()=>{d.loading=false;lastPaint=0})
 }
 return null
}
let selectedArc=null,arcTable=null,arcTime=0;
function traceBody(jd){
 const k=selected,d=catalogue[k],s=d&&(d.g==='Moon'||d.des)&&localPos[k]&&pathsOn&&seriesAt(k,d,jd);
 if(!s||pinned[k]&&!snap){if(selectedArc)selectedArc.visible=false;return}
 const start=s.start??2461375.5,span=Math.min(d.p,(s.v.length-1)*s.step);
 if(!selectedArc||s!==arcTable||Math.abs(jd-arcTime)>span/48){
  if(selectedArc){scene.remove(selectedArc);selectedArc.geometry.dispose();selectedArc.material.dispose()}
  const a=Math.max(start,Math.min(jd-span/2,start+(s.v.length-1)*s.step-span)),pts=[];
  for(let j=0;j<=240;j++){
   const r=sampleJPL(s,a+span*j/240);if(r)pts.push(project(new V(r[0],r[2],-r[1]),d))
  }
  selectedArc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x88e5ff,opacity:.65,transparent:true,depthWrite:false}));
  scene.add(selectedArc);arcTable=s;arcTime=jd
 }
 selectedArc.visible=true;
 if(d.parent)selectedArc.position.copy(objects[d.parent].position)
}
