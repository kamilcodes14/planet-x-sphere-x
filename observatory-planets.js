// Keep each catalogue group, its orbit, hit testing, labels, landing mode
// and Astronomy Engine pole/spin. Only replace the visible surface once
// all maps for that body have decoded. A failed map keeps the old globe.
const observatoryPlanets=(()=>{
 const pending=new Map();
 const planets=createPlanets(()=>{
  for(const [key,{portrait,surface,required}] of pending){
   if(!required.every(t=>t.image?.width))continue;
   const object=objects[key],u=object.userData,parent=u.tilt||object;
   surface.rotation.copy(u.mesh.rotation);
   for(const child of [...parent.children]){
    if(!(child.isMesh||child.isSprite))continue;
    parent.remove(child);
    child.geometry.dispose();
    // The old materials and their procedural canvas maps are per-body.
    const material=child.material;
    material.map?.dispose();
    for(const uniform of Object.values(material.uniforms||{})){
     if(uniform.value?.isTexture)uniform.value.dispose();
    }
    material.dispose();
   }
   u.mesh=surface;
   delete u.cl;
   delete u.am;
   parent.add(portrait);
   pending.delete(key);
  }
 });
 const bodies=['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'];
 for(const key of bodies){
  const object=objects[key],lightDir=new THREE.Vector3();
  const portrait=planets.make(key,{orbital:true,lightDir});
  portrait.scale.setScalar(object.userData.r);
  const surface=portrait.getObjectByName('surface');
  const required=Object.values(surface.material.uniforms).map(u=>u.value).filter(t=>t.isTexture);
  if(key!=='sun'){
   // Use world positions and the current view transform, including when
   // simulation time is paused and the user is orbiting the camera.
   portrait.traverse(child=>{
    if(child.isMesh)child.onBeforeRender=(_r,_s,view)=>{
     lightDir.subVectors(objects.sun.position,object.position).transformDirection(view.matrixWorldInverse);
    };
   });
  }
  pending.set(key,{portrait,surface,required});
 }
 info.earth[2]='Our home world. Day and night mosaics from NASA show surface detail, clouds and city lights. The weather is illustrative.';
 info.moon[2]='Earth’s only natural satellite. Its surface map comes from NASA’s Lunar Reconnaissance Orbiter.';
 return planets;
})();
