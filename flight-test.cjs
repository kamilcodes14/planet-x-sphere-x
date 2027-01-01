// Exercise the browser's real preset calculations with Three.js and no GPU.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const THREE=require('three');
const photos=require('./photo-data.cjs'), destinations=require('./flight/build.cjs').destinations();
assert.deepEqual(Object.keys(destinations).sort(),Object.keys(photos).sort());
const read=name=>fs.readFileSync('flight/'+name+'.js','utf8');
const flight=read('flight');
const ctx=vm.createContext({
 THREE,eye:new THREE.PerspectiveCamera(46,1,.0005,80),performance,
 controls:new Set(),pointers:new Map(),stars:true,matchMedia:()=>({matches:false}),
 $:()=>({querySelector:()=>({})}),document:{querySelectorAll:()=>[]},touch:{matches:false}
});
const uniforms=vm.runInContext(
 flight.slice(0,flight.indexOf('const $='))+
 read('volume')+'\nconst uniforms=volumeMaterial().uniforms;\n'+
 flight.slice(flight.indexOf('const depth='),flight.indexOf('function setObject'))+
 flight.slice(flight.indexOf('const discUp='),flight.indexOf('function navigate'))+
 'let yaw,pitch,inside,distance,zoomGoal,style,transition,dirty; uniforms',ctx);
assert.equal(uniforms.cloud.value.image.depth,64);
for(const [key,record] of Object.entries(destinations)){
 Object.assign(ctx,{key,record});
 assert(record.credit&&record.ly>0&&record.source.startsWith('https://'),key);
 const aspect=photos[key].aspect;
 const bounds=uniforms.halfSize.value.set(Math.min(1,aspect),Math.min(1,1/aspect),vm.runInContext('depth[record.model]',ctx));
 const volume=new THREE.Box3(bounds.clone().negate(),bounds.clone());
 for(ctx.eye.aspect of [390/844,1280/800]){
  for(const preset of ['front','tilt','edge','inside','inside']){
   ctx.preset(preset,true);
   const {pos,rotation}=vm.runInContext('transition',ctx);
   const interior=vm.runInContext('inside',ctx);
   assert.equal(volume.containsPoint(pos),interior,key+' '+preset);
   const forward=new THREE.Vector3(0,0,-1).applyQuaternion(rotation);
   assert(forward.dot(pos)<0,'camera faces into '+key);
   if(interior&&record.model<2){
    const up=new THREE.Vector3(0,1,0).applyQuaternion(rotation);
    assert(up.z>.95,'galaxy disc horizon '+key);
   }
   ctx.eye.position.copy(pos);ctx.eye.quaternion.copy(rotation);
  }
  assert(!vm.runInContext('inside',ctx),'exit flight '+key);
 }
}
console.log('3D volume, camera positions and flight controls passed for all nine destinations');
