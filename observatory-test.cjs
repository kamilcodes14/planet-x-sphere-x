const fs=require('fs'),vm=require('vm'),T=require('three'),assert=require('node:assert/strict');
const objects={},info={};
const maps=new Map();
class Loader {
 load(url,success){
  if(!fs.existsSync('universe/'+url))throw Error('Missing '+url);
  const map=new T.Texture();
  maps.set(url,()=>{map.image={width:900};success(map)});
  return map;
 }
}
for(const id of ['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune','planetx']){
 const o=objects[id]=new T.Group();info[id]=['','',id];
 const tilt=new T.Group(),mesh=new T.Mesh(new T.SphereGeometry(4),new T.MeshBasicMaterial());
 o.userData={r:4,mesh};
 if(id!=='sun'){o.add(tilt);o.userData.tilt=tilt;tilt.add(mesh)}
 else o.add(mesh);
 mesh.rotation.y=Math.PI/3;
}
const ctx=vm.createContext({THREE:{...T,TextureLoader:Loader},objects,info});
const planets=vm.runInContext(fs.readFileSync('universe/planets.js','utf8')+'\n'+fs.readFileSync('observatory-planets.js','utf8')+'\nobservatoryPlanets',ctx);
// Simulate a delayed night map. The original Earth stays usable while
// other portraits finish decoding and gets replaced only as a unit.
const original=objects.earth.userData.mesh;
for(const [url,resolve] of maps)if(url!=='./maps/night.jpg')resolve();
assert.equal(objects.earth.userData.mesh,original);
assert.equal(objects.mars.userData.mesh.name,'surface');
maps.get('./maps/night.jpg')();
assert.equal(original.parent,null);
planets.update(123);
for(const [id,o] of Object.entries(objects)){
 const m=o.userData.mesh;
 assert(Math.abs(m.rotation.y-Math.PI/3)<1e-5);
 if(id==='planetx'){assert(m.name==='');continue}
 assert(m.name==='surface',id);
 assert(m.material.uniforms.time.value===123);
 assert(m.material.uniforms.speed.value===0);
 assert(m.getWorldScale(new T.Vector3()).x===4);
 if(id==='sun')continue;
 o.position.set(25,25,-80);
 const c=new T.PerspectiveCamera();
 c.rotation.set(.21,1,-.32);c.updateMatrixWorld();
 m.onBeforeRender(null,null,c);
 const dir=o.position.clone().normalize().negate().applyQuaternion(c.quaternion.clone().invert());
 assert(dir.distanceTo(m.material.uniforms.lightDir.value)<1e-5);
}
const meshes=[];
objects.saturn.traverse(c=>{if(c.isMesh)meshes.push(c)});
assert(meshes.some(m=>m.geometry.type==='RingGeometry'));
console.log('Observatory textures, lighting, spin, rings and fallback passed');

// Check that the observatory sends only valid destinations to the viewer.
const catalogue=require('./catalogue.cjs');
const fields=require('./flight/build.cjs').destinations();
const atlas=require('./universe/world.js')(T,catalogue,fields);
const bridge=vm.createContext({catalogue,photoKeys:Object.keys(fields),ui:()=>({addEventListener(){}}),addEventListener(){}});
const target=vm.runInContext(fs.readFileSync('observatory-flight.js','utf8')+'\nflightTarget',bridge);
for(const key of Object.keys(catalogue))assert(Object.hasOwn(atlas.objects,target(key)),key);
for(const [key,id] of Object.entries({spherex:'earth',titan:'saturn',planetx:'planetx',hip32349:'sirius',whirlpool:'whirlpool',pluto:'solar'})){
 assert.equal(target(key),id);
}
console.log('Observatory flight links passed');
