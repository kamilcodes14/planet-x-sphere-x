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
function orbitEpoch(utc){return A.AstroTime.FromTerrestrialTime(dynamicalJD(utc)-2451545)}
function orbitPaths(){
 for(const l of tracks) {scene.remove(l);l.geometry.dispose();l.material.dispose()} tracks.length=0;
 const when=new Date(sim);
 for(const [k,d] of entries){
  if(!d.p||d.g!=='Solar')continue;
  const points=[];
  for(let j=0;j<=240;j++){
   const date=orbitEpoch(+when+d.p*day*j/240);
   const v=planet(d,date);
   points.push(project(v,d))
  }
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({transparent:true,opacity:k===selected?.67:.36,color:k===selected?0x88e5ff:0x5882a6,depthWrite:false}));
  scene.add(l);tracks.push(l)
 }
}
objects.planetx.userData.w=0;
const backupScale={},upVector=new V(0,1,0);
// The centre column of a longitude map (+X) is the prime meridian.
// A simple pole alignment loses the zero point for the IAU W angle.
function surfaceFrame(k,body,time,utc){
 const earth=k==='earth',t=earth?utc:time;
 const axis=A.RotationAxis(body,t),north=ecliptic(axis.north).normalize();
 // W starts at the ascending node on the J2000 equator. Its signed rate
 // already handles retrograde bodies. Earth uses the equinox of date and
 // apparent Greenwich sidereal time, approximating UT1 with UTC.
 const ref=earth
  ?A.RotateVector(A.Rotation_EQD_EQJ(t),new A.Vector(1,0,0,t))
  :new A.Vector(-axis.north.y,axis.north.x,0,t);
 const start=ecliptic(ref).normalize(),west=new V().crossVectors(start,north).normalize();
 const basis=new THREE.Matrix4().makeBasis(start,north,west);
 return {basis,north,spin:((earth?15*A.SiderealTime(t):axis.spin)%360)*rad};
}
function updateSystem(){
 const jd=dynamicalJD(sim),time=A.AstroTime.FromTerrestrialTime(jd-2451545);
 const utc=A.MakeTime(new Date(sim)),gal=A.JupiterMoons(time);
 orbitLines.forEach(l=>l.visible=false);tracks.forEach(l=>l.visible=pathsOn);
 for(const [k,d] of entries){
  const o=objects[k];if(!o||d.sky)continue;
  let v;
  if(d.g==='Solar'||k==='moon'){
   const frame=surfaceFrame(k,d.n,time,utc);axes[k]=frame.north;
   (o.userData.tilt||o).quaternion.setFromRotationMatrix(frame.basis);
   o.userData.mesh.rotation.y=frame.spin;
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
