// Inertial vectors are AU, ecliptic J2000. Only project() changes their scale.
const A=window.Astronomy,V=THREE.Vector3,auKm=149597870.7,rad=Math.PI/180,day=86400000,
 eqRot=A.Rotation_EQJ_ECL(),elById=id=>document.getElementById(id),entries=Object.entries(catalogue);
const speeds={};
let physical=false,sim=Date.now(),rate=1,previousClock=performance.now(),pinned={},snap=false,pathsOn=true;
const positions={},localPos={},tracks=[],units=10,axes={},originalChildren=scene.children.slice();
function stepClock(){
 const now=performance.now(),dt=Math.max(0,(now-previousClock)/1000);previousClock=now;
 if(running&&!document.hidden)sim+=dt*1000*rate;
 if(sim>Date.UTC(2099,11,31,23,59)||sim<Date.UTC(1900,0)){sim=Math.max(Date.UTC(1900,0),Math.min(Date.UTC(2099,11,31,23,59),sim));running=false}
 return Math.min(.1,dt)
}
document.addEventListener('visibilitychange',()=>previousClock=performance.now());
function xyz(v){return new V(v.x,v.z,-v.y)}
function ecliptic(v){return xyz(A.RotateVector(eqRot,v))}
function skyDir(ra,dec){return ecliptic(new A.Vector(Math.cos(ra*rad)*Math.cos(dec*rad),Math.sin(ra*rad)*Math.cos(dec*rad),Math.sin(dec*rad),A.MakeTime(new Date(0))))}
function kepler(d,jd){
 const [a,e,i,node,w,m,t0]=d.el;
 const M=((jd-t0)/d.p%1*2*Math.PI+m*rad+Math.PI*5)%(Math.PI*2)-Math.PI;
 let E=e>.8?(M<0?-Math.PI:Math.PI):M;
 for(let n=0;n<20;n++){let correction=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=correction;if(Math.abs(correction)<1e-13)break}
 const v=new V(a*(Math.cos(E)-e),0,-a*Math.sqrt(1-e*e)*Math.sin(E));
 v.applyAxisAngle(new V(0,1,0),w*rad).applyAxisAngle(new V(1,0,0),i*rad).applyAxisAngle(new V(0,1,0),node*rad);
 if(d.parent){
  const y=d.pole?skyDir(...d.pole):axes[d.parent].clone(),x=new V().crossVectors(skyDir(0,90),y).normalize(),z=new V().crossVectors(x,y);
  return x.multiplyScalar(v.x).addScaledVector(y,v.y).addScaledVector(z,v.z)
 }
 return v
}
function spread(r){return r<=1.55?82*r:127.1+63*Math.log(r/1.55)}
function project(v,d){
 if(physical)return v.clone().multiplyScalar(units);
 let r=v.length();if(!r)return new V();
 if(d.parent){let size=objects[d.parent].userData.r;return v.clone().setLength((d.parent==='saturn'?22:size+2)+Math.log1p(r*auKm/75000)*5)}
 return v.clone().setLength(spread(r))
}
function planet(d,t){return ecliptic(A.HelioVector(d.n,t))}
function orbitPaths(){
 for(const l of tracks) {scene.remove(l);l.geometry.dispose();l.material.dispose()} tracks.length=0;
 const when=new Date(sim);
 for(const [k,d] of entries){
  if(!d.p||d.sky||d.parent||!(d.g==='Solar'||k===selected))continue;
  const points=[];
  for(let j=0;j<=240;j++){
   const date=new Date(+when+d.p*day*j/240);
   let v=d.el?kepler(d,A.MakeTime(date).tt+2451545):planet(d,date);
   points.push(project(v,d))
  }
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({transparent:true,opacity:k===selected?.67:.36,color:k===selected?0x88e5ff:0x5882a6,depthWrite:false}));
  scene.add(l);tracks.push(l)
 }
}
const backupScale={},upVector=new V(0,1,0);
function updateSystem(){
 const time=A.MakeTime(new Date(sim)),jd=sim/day+2440587.5+69.184/86400,gal=A.JupiterMoons(time);
 orbitLines.forEach(l=>l.visible=false);tracks.forEach(l=>l.visible=pathsOn);
 for(const [k,d] of entries){
  const o=objects[k];if(!o||d.sky)continue;
  let v;
  if(d.g==='Solar'||k==='moon'){
   const axis=A.RotationAxis(d.n,time);axes[k]=ecliptic(axis.north).normalize();
   if(o.userData.tilt){o.userData.tilt.quaternion.setFromUnitVectors(upVector,axes[k]);o.userData.mesh.rotation.y=axis.spin%360*rad}
   if(k==='sun')o.userData.mesh.rotation.y=axis.spin%360*rad;
   v=k==='moon'?ecliptic(A.GeoMoon(time)):planet(d,time)
  }else if(d.g==='Mission'){v=null}
  else if(d.parent&&gal[k])v=ecliptic(gal[k]);
  else if(d.el)v=kepler(d,jd);
  const series=sampleJPL(samples[d.id],jd);d.interpolated=!!series;const fixed=pinned[k]||series;
  if(fixed)speeds[k]=Math.hypot(...fixed.slice(3))*auKm/86400;
  else if(d.el&&!d.parent)speeds[k]=Math.sqrt(1.32712440018e11/auKm*(2/v.length()-1/d.el[0]));
  else delete speeds[k];
  if(fixed)v=new V(fixed[0],fixed[2],-fixed[1]);
  if(!v){if(d.added)o.position.set(280,140,120);o.visible=!physical&&(!d.added||selected===k);delete positions[k];delete localPos[k];continue}
  localPos[k]=v;positions[k]=d.parent?positions[d.parent].clone().add(v):v;
  const knownSize=d.r&&o.userData.r;
  o.visible=!physical||!!knownSize;
  
  const factor=physical&&knownSize?units*d.r/(auKm*o.userData.r):1;
  o.scale.copy(backupScale[k]).multiplyScalar(factor);
  o.position.copy(project(v,d));if(d.parent){
   o.position.add(objects[d.parent].position);
   if(['io','europa','ganymede','callisto','titan','charon','enceladus','triton'].includes(k)){
    o.lookAt(objects[d.parent].position);if(o.userData.mesh)o.userData.mesh.rotation.y=0
   }
  }
 }
 if(!physical&&window.pxTail)window.pxTail(kepler(catalogue.halley,jd+.05).sub(localPos.halley).normalize());
 if(!physical){for(const [k,d] of entries)if(d.sky)objects[k].visible=!d.er||k===selected;}
 if(physical){
  for(const o of originalChildren)if(!o.isLight&&!catalogue[o.name]&&!o.isCamera)o.visible=false;
  for(const [k,o] of Object.entries(objects))if(!catalogue[k]||catalogue[k].sky)o.visible=false;
 }
 if(physical&&follow&&objects[follow]){
  let r=units*(catalogue[follow]?.r||50)/auKm;controls.minDistance=r*1.09;
  camera.near=Math.max(1e-11,Math.min(.01,camera.position.distanceTo(controls.target)*.001));camera.updateProjectionMatrix()
 }
}
