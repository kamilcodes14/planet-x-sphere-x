// Inertial vectors are AU, ecliptic J2000. Only project() changes their scale.
const A=window.Astronomy,V=THREE.Vector3,auKm=149597870.7,rad=Math.PI/180,day=86400000,
 eqRot=A.Rotation_EQJ_ECL(),elById=id=>document.getElementById(id),entries=Object.entries(catalogue);
const speeds={};
let sim=Date.now(),rate=1,previousClock=performance.now(),pinned={},snap=false,pathsOn=true;
const positions={},localPos={},tracks=[],axes={};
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
function spread(r){return r<=1.55?82*r:127.1+63*Math.log(r/1.55)}
function project(v,d){

 let r=v.length();if(!r)return new V();
 if(d.parent){let size=objects[d.parent].userData.r;return v.clone().setLength((d.parent==='saturn'?22:size+2)+Math.log1p(r*auKm/75000)*5)}
 return v.clone().setLength(spread(r))
}
function planet(d,t){return ecliptic(A.HelioVector(d.n,t))}
function orbitPaths(){
 for(const l of tracks) {scene.remove(l);l.geometry.dispose();l.material.dispose()} tracks.length=0;
 const when=new Date(sim);
 for(const [k,d] of entries){
  if(!d.p||d.g!=='Solar')continue;
  const points=[];
  for(let j=0;j<=240;j++){
   const date=new Date(+when+d.p*day*j/240);
   let v=planet(d,date);
   points.push(project(v,d))
  }
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({transparent:true,opacity:k===selected?.67:.36,color:k===selected?0x88e5ff:0x5882a6,depthWrite:false}));
  scene.add(l);tracks.push(l)
 }
}
objects.planetx.userData.w=0;
const backupScale={},upVector=new V(0,1,0);
function updateSystem(){
 const time=A.MakeTime(new Date(sim)),jd=sim>=Date.UTC(2017,0)&&sim<Date.UTC(2028,0)?sim/day+2440587.5+69.184/86400:time.tt+2451545,gal=A.JupiterMoons(time);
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

  const mission=d.g==='Mission';
  const series=sampleJPL(mission?missionSeries(k,d,jd):seriesAt(k,d,jd),jd);d.interpolated=!!series;const fixed=pinned[k]||series;
  if(fixed)speeds[k]=Math.hypot(...fixed.slice(3))*auKm/86400;
  
  else delete speeds[k];
  if(fixed)v=new V(fixed[0],fixed[2],-fixed[1]);
  if(!v){
   o.visible=false;o.position.copy(d.parent?objects.earth.position:objects.sun.position);
   delete positions[k];delete localPos[k];continue
  }
  localPos[k]=v;positions[k]=d.parent?positions[d.parent].clone().add(v):v;
  o.visible=true;
  o.scale.copy(backupScale[k]);
  if(k==='jwst')o.quaternion.setFromUnitVectors(new V(0,-1,0),positions[k].clone().normalize().negate());
  o.position.copy(mission?missionPoint(k,v):project(v,d));if(d.parent){
   o.position.add(objects[d.parent].position);
   if(['io','europa','ganymede','callisto','titan','charon','enceladus','triton'].includes(k)){
    o.lookAt(objects[d.parent].position);if(o.userData.mesh)o.userData.mesh.rotation.y=0
   }
  }
 }
 if(localPos.voyager1)objects.voyager1.lookAt(objects.earth.position);
 flightPath(jd);
 traceBody(jd);
 const h=pinned.halley||sampleJPL(seriesAt('halley',catalogue.halley,jd),jd);
 if(window.pxTail)window.pxTail(h?new V(h[3],h[5],-h[4]).normalize():null);
 updateSky(jd);
}
