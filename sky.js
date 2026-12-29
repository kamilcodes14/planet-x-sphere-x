// Host-relative Kepler illustration. Archive elements rarely fix the full 3D orientation.
function exoState(d,jd){
 const e=d.modelEcc??d.ecc??0,w=(d.omega??0)*rad,i=(d.inc??90)*rad;
 let epoch=d.peri,M0=0;
 if(epoch==null&&d.transit!=null){
  const f=Math.PI/2-w,E=Math.atan2(Math.sqrt(1-e*e)*Math.sin(f),e+Math.cos(f));
  M0=E-e*Math.sin(E);epoch=d.transit
 }
 const M=M0+2*Math.PI*((jd-(epoch??2451545))/d.p%1);
 let E=M;
 for(let n=0;n<20;n++){
  const delta=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=delta;if(Math.abs(delta)<1e-13)break
 }
 const x=d.au*(Math.cos(E)-e),y=d.au*Math.sqrt(1-e*e)*Math.sin(E);
 const along=x*Math.sin(w)+y*Math.cos(w);
 return [x*Math.cos(w)-y*Math.sin(w),along*Math.cos(i),along*Math.sin(i)]
}
function skyRadius(pc){return 780+260*Math.log10(1+pc)}
function stellarDirection(d,jd){
 const [a,b]=d.sky,r=skyDir(a,b);
 if(!d.pm)return r;
 const fac=(jd-2451545)/365.25*rad/3600000;
 return r.addScaledVector(skyDir(a+90,0),d.pm[0]*fac).addScaledVector(skyDir(a,b+90),d.pm[1]*fac).normalize()
}
const exoAnchor=new THREE.Group();
exoAnchor.add(new THREE.Mesh(new THREE.SphereGeometry(1,28,16),new THREE.MeshBasicMaterial({color:0xffdfa0})),glow(dot,0xffc16b,5));
scene.add(exoAnchor);exoAnchor.visible=false;
let skyDay=null,shownHost=null,exoTracks=[];
const skyEntries=entries.filter(([,d])=>d.sky),skyVectors={};
function exoOffset(d,jd){
 const [x,y,z]=exoState(d,jd);
 return new V(x,y,z).multiplyScalar((10+16*Math.log10(1+100*d.au))/d.au)
}
function updateSky(jd){
 if(skyDay===null||Math.abs(jd-skyDay)>.1){
  skyDay=jd;
  for(const [k,d] of skyEntries){
   const n=stellarDirection(d,jd);
   skyVectors[k]=n.clone().multiplyScalar(d.sky[2]);
   if(!d.er)objects[k].position.copy(n).multiplyScalar(skyRadius(d.sky[2]))
  }
 }
 const chosen=catalogue[selected],host=chosen?.host;
 if(shownHost!==host){
  for(const l of exoTracks){scene.remove(l);l.geometry.dispose();l.material.dispose()}
  exoTracks=[];shownHost=host;exoAnchor.visible=!!host;
  if(host)exoAnchor.position.copy(skyVectors[selected]).setLength(skyRadius(chosen.sky[2]));
  for(const [k,d] of skyEntries)if(d.er){
   const o=objects[k];o.visible=!!host&&d.host===host;
   if(!o.visible)continue;
   const pts=Array.from({length:193},(_,i)=>exoOffset(d,jd+d.p*i/192));
   const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({transparent:true,opacity:.5,color:0x88e5ff,depthWrite:false}));
   l.position.copy(exoAnchor.position);l.userData.key=k;scene.add(l);exoTracks.push(l)
  }
 }
 for(const l of exoTracks){
  const k=l.userData.key,d=catalogue[k];l.visible=pathsOn;l.material.opacity=k===selected?.8:.25;
  objects[k].scale.setScalar(k===selected?.32:.085); // Keep adjacent worlds distinct at compressed distances.
  objects[k].position.copy(exoAnchor.position).add(exoOffset(d,jd))
 }
}
